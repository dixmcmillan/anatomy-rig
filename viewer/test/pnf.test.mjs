import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const base = new URL("dist/base-figure.glb", root);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const hamstring = read("motions/self-resisted-hamstring-hold-relax.json");
const calf = read("motions/calf-hold-relax-at-a-wall.json");

test("hold-relax turns off the effort before the supported limb moves", () => {
  for (const [motion, muscle, joint] of [
    [hamstring, "hamstrings_R", "knee_flexion_R"],
    [calf, "calves_R", "ankle_dorsiflexion_R"],
  ]) {
    const keys = motion.keyframes;
    const index = keys.findIndex(k => k.active_muscles.primary.includes(muscle));
    assert.ok(index > 0, motion.id);
    const [hold, release, move, next] = keys.slice(index);
    assert.ok(hold.t < release.t && release.t < move.t);
    assert.deepEqual(hold.dofs, release.dofs);
    assert.deepEqual(release.dofs, move.dofs);
    assert.notEqual(next.dofs[joint], move.dofs[joint]);
    for (const key of keys.filter(k => k !== hold)) {
      assert.ok(![...key.active_muscles.primary, ...key.active_muscles.secondary].includes(muscle));
    }
  }
});

test("PNF hand paths, stance and resistance contacts hold through each loop", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex } = mesh.geometry.attributes;
  const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
  const patch = pattern => skin.filter((_, i) => pattern.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
  const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const hands = ["L", "R"].map(s => patch(new RegExp("^(hand|thumb|index|middle|ring|pinky).*_" + s + "$")));
  const heels = [patch(/^hindfoot_L$/), patch(/^hindfoot_R$/)];
  const toes = [patch(/^toe.*_L$/), patch(/^toe.*_R$/)];

  function sample(motion, supports, check) {
    const anchors = solver.captureAnchors(motion);
    const planted = [];
    for (let frame = 0; frame <= motion.duration_s * motion.fps; frame++) {
      const t = frame / motion.fps;
      const where = motion.id + " at " + t;
      solver.applyMotionAt(motion, anchors, t);
      skin.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
      if (!frame) for (const group of supports) {
        const point = group.reduce((a, b) => a.y < b.y ? a : b);
        planted.push([point, point.clone()]);
      }
      for (const [point, start] of planted) {
        assert.ok(Math.abs(point.y) < 0.003 && point.distanceTo(start) < 0.003, where + " support");
      }
      check(t, where);
    }
  }

  for (const direction of ["chop", "lift"]) {
    const motion = read("motions/half-kneeling-diagonal-" + direction + ".json");
    const turn = motion.duration_s / 2;
    sample(motion, [heels[0], ...toes, patch(/^shin_R$/)], (t, where) => {
      assert.ok(Math.abs(at("upper_arm_L").z - at("upper_arm_R").z) < 0.05, where + " square shoulders");
      for (const side of ["L", "R"]) {
        const hand = at("middle_01_" + side);
        const across = at("pinky_01_" + side).sub(at("index_01_" + side));
        const palm = across.cross(hand.clone().sub(at("hand_" + side))).normalize();
        assert.ok((side === "L" ? palm.y : -palm.y) < -0.7, where + " palms down");
        if (t === 0 || t === turn || t === motion.duration_s) {
          const high = (direction === "chop") !== (t === turn);
          assert.ok(high ? hand.x > 0.1 && hand.y > 1 : hand.x < -0.1 && hand.y < 0.75, where + " diagonal");
        }
      }
    });
  }

  const thigh = patch(/^thigh.*_R$/);
  sample(hamstring, [heels[0], patch(/^spine_lumbar_lower$/)], (_, where) => {
    for (const hand of hands) {
      assert.ok(hand.some(p => thigh.some(q => p.distanceToSquared(q) < 0.005 ** 2)), where + " thigh contact");
    }
  });

  const [wall] = calf.apparatus;
  const face = -wall.position_m[1] - wall.size_m[1] / 2;
  sample(calf, [...heels, ...toes], (_, where) => {
    for (const hand of hands) assert.ok(hand.some(p => Math.abs(p.z - face) < 0.002), where + " wall contact");
    assert.ok(skin.every(p => p.z < face + 0.001), where + " wall clearance");
  });
});
