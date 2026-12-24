import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
// Swing windows in seconds, with the pad in contact at both endpoints.
const drills = [
  { id: "boxing-step-and-drag", swing: { L: [0.56, 0.92], R: [1.04, 1.4] } },
  { id: "boxing-jab", punch: "L" },
  { id: "boxing-rear-cross", punch: "R" },
  { id: "boxing-lead-foot-pivot", swing: { R: [0.68, 1.24] } },
].map(drill => ({ ...drill, motion: read("motions/" + drill.id + ".json") }));

test("shadowboxing starts and finishes in the same left-lead guard", () => {
  const guard = drills[0].motion.keyframes[0].dofs;
  for (const { motion, punch } of drills) {
    const keys = motion.keyframes;
    assert.deepEqual(keys[0].dofs, guard);
    assert.deepEqual(keys.at(-1).dofs, guard);
    assert.ok(keys.every(k => k.dofs.hand_fist_L >= 90 && k.dofs.hand_fist_R >= 90));
    assert.equal(motion.loop, Boolean(punch));
    const end = keys.at(-1);
    const match = punch ? keys[0] : keys.at(-2);
    assert.deepEqual(end.pelvis_offset_m, match.pelvis_offset_m);
    if (!punch) {
      assert.deepEqual(end.dofs, match.dofs);
      assert.ok(end.t - match.t >= 0.4);
    }
    if (motion.id === "boxing-lead-foot-pivot") {
      assert.equal(keys[0].heading_deg, 0);
      assert.equal(end.heading_deg, -45);
      assert.ok(keys.every((k, i) => !i || k.heading_deg <= keys[i - 1].heading_deg));
    }
  }
});

async function sample(motion, file, baked) {
  const bytes = Uint8Array.from(readFileSync(file));
  const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer, "");
  const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
  const anchors = solver?.captureAnchors(motion);
  const mixer = new AnimationMixer(scene);
  if (baked) {
    const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
  }
  const mesh = scene.getObjectByName("AnatomyFigure");
  const bone = name => mesh.skeleton.getBoneByName(name).getWorldPosition(new Vector3());
  const { skinIndex } = mesh.geometry.attributes;
  const group = pattern => Array.from({ length: skinIndex.count }, (_, i) => i)
    .filter(i => pattern.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
  const point = new Vector3();
  const skin = i => mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
  function track(side) {
    const sole = group(new RegExp("^(.*foot|toe.*)_" + side + "$"));
    const heel = group(new RegExp("^hindfoot_" + side + "$"));
    const fingers = group(new RegExp("^(thumb|index|middle|ring|pinky).*_" + side + "$"));
    let contact;
    return () => {
      // Follow the same pad of skin under the first toe joint, even as the heel swings.
      if (contact === undefined) {
        const ball = bone("toe_1_01_" + side).setY(0);
        contact = sole.filter(i => skin(i).y < 0.0012)
          .sort((a, b) => skin(a).distanceTo(ball) - skin(b).distanceTo(ball))[0];
        assert.ok(contact !== undefined && skin(contact).distanceTo(ball) < 0.015);
      }
      const fist = new Vector3();
      for (const i of fingers) fist.add(skin(i));
      return {
        fist: fist.divideScalar(fingers.length), pad: skin(contact).clone(),
        low: Math.min(...sole.map(i => skin(i).y)), heel: Math.min(...heel.map(i => skin(i).y)),
      };
    };
  }
  const left = track("L"), right = track("R");
  const yaw = name => {
    const axis = bone(name + "_L").sub(bone(name + "_R"));
    return Math.atan2(-axis.z, axis.x) * 180 / Math.PI;
  };
  // Include half frames to catch drift between contacts in the exported animation.
  return Array.from({ length: Math.round(motion.duration_s * motion.fps * 2) + 1 }, (_, i) => {
    const t = i / (2 * motion.fps);
    if (baked) mixer.setTime(t);
    else solver.applyMotionAt(motion, anchors, t);
    scene.updateMatrixWorld(true);
    return { t, L: left(), R: right(), head: bone("head"), hips: yaw("thigh"), shoulders: yaw("upper_arm") };
  });
}

for (const { motion, punch, swing } of drills) {
  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + motion.id + ".glb" : "dist/base-figure.glb", root);
    test(motion.id + (baked ? " baked" : " live") + " guard, trajectory and support", {
      skip: !existsSync(file) && "run make build for mesh checks",
    }, async () => {
      const frames = await sample(motion, file, baked);
      const start = frames[0], end = frames.at(-1);
      const step = motion.id === "boxing-step-and-drag";
      const planted = {};
      for (const [i, f] of frames.entries()) {
        for (const s of ["L", "R"]) {
          const { low, pad, fist } = f[s];
          const where = s + " at " + f.t;
          assert.ok(low > -0.001 && Math.min(f.L.low, f.R.low) < 0.002, "floor " + where);
          const window = swing?.[s];
          if (window && f.t > window[0] && f.t < window[1]) delete planted[s];
          else {
            planted[s] ??= pad;
            assert.ok(pad.y < 0.002 && pad.distanceTo(planted[s]) < 0.002, "contact " + where);
          }
          assert.ok(Math.abs(fist.y - f.head.y) < 0.065, "fist height " + where);
          const distance = fist.distanceTo(f.head);
          assert.ok(distance > 0.15 && (s === punch || distance < 0.29), "guard " + where);
          if (i) {
            assert.ok(fist.distanceTo(frames[i - 1][s].fist) < 0.035, "hand jump " + where);
            assert.ok(pad.distanceTo(frames[i - 1][s].pad) < 0.025, "foot jump " + where);
          }
        }
        if (step) {
          const gap = f.L.pad.clone().sub(f.R.pad);
          assert.ok(gap.x > 0.25 && gap.x < 0.27 && gap.z > 0.33 && gap.z < 0.51);
        }
      }
      if (step) {
        for (const s of ["L", "R"]) assert.ok(Math.abs(end[s].pad.z - start[s].pad.z - 0.16) < 0.002);
        assert.ok(frames.some(f => f.L.low > 0.015 && f.R.low < 0.002));
        assert.ok(frames.some(f => f.R.low > 0.006 && f.L.pad.z > end.L.pad.z - 0.002));
      } else if (motion.id === "boxing-lead-foot-pivot") {
        assert.ok(Math.abs(end.hips - start.hips + 45) < 0.1);
        assert.ok(frames.some(f => f.L.heel > 0.025 && f.R.low > 0.025));
        assert.ok(end.R.pad.x - start.R.pad.x > 0.3);
      } else {
        const reach = frames.reduce((a, b) => a[punch].fist.z > b[punch].fist.z ? a : b);
        const from = start[punch].fist, to = reach[punch].fist;
        assert.ok(to.z - from.z > 0.45 && Math.abs(to.x) < 0.05);
        for (const [i, f] of frames.entries()) {
          const p = f[punch].fist;
          const progress = (p.z - from.z) / (to.z - from.z);
          assert.ok(p.distanceTo(from.clone().lerp(to, progress)) < 0.025, "straight punch at " + f.t);
          if (i) {
            const direction = f.t <= reach.t ? 1 : -1;
            assert.ok(direction * (p.z - frames[i - 1][punch].fist.z) > -0.001, "reversal at " + f.t);
          }
        }
        for (const s of ["L", "R"]) assert.ok(end[s].fist.distanceTo(start[s].fist) < 0.001);
        if (punch === "R") {
          const hips = frames.find(f => f.hips > 0);
          const shoulders = frames.find(f => f.shoulders > 0);
          assert.ok(hips && shoulders && hips.t < shoulders.t && shoulders.t < reach.t);
          assert.ok(reach.R.heel - start.R.heel > 0.02 && reach.L.heel < 0.002);
          assert.ok(reach.L.fist.z - reach.head.z < 0.16);
        }
      }
    });
  }
}
