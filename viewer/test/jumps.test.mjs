import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const low = read("motions/low-two-foot-jump-to-stick.json");
const squat = read("motions/squat-jump-to-stick.json");
const phase = (motion, label) => motion.keyframes.find(k => k.label === label);

test("two-foot describes the jump without filtering for foot exercises", async () => {
  const vite = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  try {
    const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
    const entries = [low, squat, read("motions/two-leg-snap-down-to-stick.json")].map(indexMovement);
    for (const [query, motion] of [["low two-foot jump", low], ["two foot jump", low], ["jump squat", squat]]) {
      assert.equal(search(entries, query).results[0]?.entry.motion.id, motion.id, query);
    }
  } finally {
    await vite.close();
  }
});

test("the squat jump pauses in a deeper load and sticks a deeper landing", () => {
  const pause = phase(squat, "Pause");
  const push = phase(squat, "Push off");
  assert.ok(push.t - pause.t >= 0.5);
  assert.deepEqual(pause.dofs, push.dofs);
  for (const side of ["L", "R"]) {
    const knee = "knee_flexion_" + side;
    assert.ok(push.dofs[knee] > phase(low, "Push off").dofs[knee] + 20);
    assert.ok(phase(squat, "Stick").dofs[knee] > phase(low, "Stick").dofs[knee] + 10);
  }
});

for (const motion of [low, squat]) {
  const { id, fps, keyframes, duration_s: duration } = motion;
  const launch = phase(motion, "Flight"), land = phase(motion, "Land"), hold = phase(motion, "Stick");
  const push = phase(motion, "Push off"), apex = (launch.t + land.t) / 2;
  // Three frames on each side of the arc roll between flat feet and toe support.
  const flat = t => t <= launch.t - 3 / fps || t >= land.t + 3 / fps;
  const rise = t => 9.81 / 2 * (t - launch.t) * (land.t - t);

  test(id + " releases before heel rise, flies in a fixed shape and stops bent", () => {
    assert.equal(motion.loop, false);
    assert.equal(fps, 24);
    assert.equal(motion.ground_contact, "none");
    assert.equal(land.t - launch.t, 0.25);
    for (const k of keyframes) {
      assert.deepEqual(k.floor_pins ?? motion.floor_pins, flat(k.t) ? ["foot_L", "foot_R"] : []);
      assert.deepEqual(k.surface_pins ?? motion.surface_pins ?? [], []);
    }
    const arc = keyframes.filter(k => launch.t <= k.t && k.t <= land.t);
    assert.equal(arc.length, 7);
    for (const [i, k] of arc.entries()) {
      assert.ok(Math.abs(k.t - launch.t - i / fps) < 1e-6);
      assert.deepEqual(k.dofs, launch.dofs);
      assert.deepEqual(k.pelvis_offset_m.slice(0, 2), launch.pelvis_offset_m.slice(0, 2));
      assert.ok(Math.abs(k.pelvis_offset_m[2] - launch.pelvis_offset_m[2] - rise(k.t)) < 1e-6);
    }
    assert.ok(duration - hold.t >= 2);
    assert.ok(hold.dofs.knee_flexion_L > 40 && hold.dofs.knee_flexion_R > 40);
    for (const k of keyframes.filter(k => k.t >= hold.t)) assert.deepEqual(k.dofs, hold.dofs);
  });

  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked" : " live") + " tracks both contact patches between frames", {
      skip: !existsSync(file) && "run make build for skinned figures",
    }, async () => {
      const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
      const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
      const anchors = solver?.captureAnchors(motion);
      const mixer = new AnimationMixer(scene);
      if (baked) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
      const mesh = scene.getObjectByName("AnatomyFigure");
      const bone = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      scene.updateMatrixWorld(true);
      const feet = ["L", "R"].map(side => {
        const ankle = bone("hindfoot_" + side);
        const skin = [];
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          const p = mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld);
          if (p.y < 0.11 && p.x * ankle.x > 0) skin.push({ i, p, heel: p.z <= ankle.z });
        }
        return { side, skin };
      });
      let previous, finish;
      for (let frame = 0; frame <= duration * fps; frame += 0.25) {
        const t = frame / fps;
        if (solver) solver.applyMotionAt(motion, anchors, t);
        else mixer.setTime(t);
        scene.updateMatrixWorld(true);
        const pelvis = bone("pelvis");
        if (t > push.t && t <= apex) assert.ok(pelvis.y > previous.y, "push-off at " + t);
        if (t > apex) assert.ok(pelvis.y <= previous.y + 1e-6, "rebound at " + t);
        if (t >= hold.t) {
          finish ??= pelvis;
          assert.ok(pelvis.distanceTo(finish) < 1e-5, "hold at " + t);
        }
        previous = pelvis;
        for (const { side, skin } of feet) {
          const where = side + " at " + t;
          let floor = Infinity, heel = Infinity;
          for (const v of skin) {
            mesh.getVertexPosition(v.i, v.p).applyMatrix4(mesh.matrixWorld);
            if (!frame) v.start = v.p.clone();
            floor = Math.min(floor, v.p.y);
            if (v.heel) heel = Math.min(heel, v.p.y);
          }
          if (t > launch.t && t < land.t) {
            // The straight segments between 24 Hz samples miss the parabola by up to 2.13 mm.
            const tolerance = Number.isInteger(frame) ? 1e-5 : 0.00213;
            assert.ok(floor > 0 && Math.abs(floor - rise(t)) < tolerance, "flight " + where);
            continue;
          }
          assert.ok(floor > -0.002 && floor < 1e-5, "support " + where);
          if (t === launch.t || t === land.t) assert.ok(heel > 0.05, "toe pivot " + where);
          if (flat(t)) assert.ok(heel < 0.002, "heel down " + where);
          // The active patch moves from sole to forefoot. Compare each vertex with its own start.
          for (const { p, start } of skin) {
            if (p.y <= floor + 0.002) assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.002, "slip " + where);
          }
        }
      }
    });
  }
}
