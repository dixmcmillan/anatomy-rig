import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { balancePoses, slipReader } from "./drift.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const entry = id => motions.find(m => m.id === id);
const joint = (scene, name) => scene.getObjectByName(name).getWorldPosition(new Vector3());
// Degrees back from upright, seen from the side. +Z is forward.
const lean = (low, high) => Math.atan2(low.z - high.z, high.y - low.y)*180/Math.PI;

// Both tests read every key, frame and half frame and count each dumbbell at
// its nominal mass. Sizes are mm.
test("tall-kneeling-dumbbell-overhead-raise leans back from the knees in one line", async () => {
  for await (const { t, off, kg, scene } of balancePoses(entry("tall-kneeling-dumbbell-overhead-raise"))) {
    const at = " at " + t + " s";
    assert.equal(kg, 16, "dumbbells counted" + at);
    assert.equal(off, 0, off + " off balance" + at);
    const thighs = lean(joint(scene, "shin_L"), joint(scene, "thigh_L"));
    const trunk = lean(joint(scene, "pelvis"), joint(scene, "head"));
    assert.ok(Math.abs(thighs - 11) < 1, "thighs lean " + thighs + "°" + at);
    assert.ok(Math.abs(trunk - thighs) < 1, "trunk leans " + trunk + "° on thighs at " + thighs + "°" + at);
  }
});

for (const id of ["bulgarian-split-squat", "bulgarian-split-squat-one-dumbbell", "bulgarian-split-squat-two-dumbbells"])
  test(id + " stands over its front foot with both feet where they were", async () => {
    const hips = [Infinity, -Infinity];
    let front;
    for await (const { t, off, scene, skin } of balancePoses(entry(id))) {
      const at = " at " + t + " s";
      front ??= slipReader(skin.groups.foot_L.points, p => p.y);
      const { low, slip } = front.read();
      assert.ok(off < 12, off + " off balance" + at);
      assert.ok(Math.abs(low) < 0.002 && slip < 0.002, "front foot is " + low*1000 + " up and has moved " + slip*1000 + at);
      const ankle = joint(scene, "hindfoot_L").x, width = (ankle - joint(scene, "hindfoot_R").x)*1000;
      assert.ok(Math.abs(width - 287) < 2, "ankles are " + width + " apart" + at);
      const beside = (joint(scene, "thigh_L").x - ankle)*1000;
      assert.ok(Math.abs(beside) < 12, "front hip is " + beside + " beside its ankle" + at);
      const x = joint(scene, "pelvis").x*1000;
      hips[0] = Math.min(hips[0], x);
      hips[1] = Math.max(hips[1], x);
    }
    assert.ok(hips[1] - hips[0] < 8, "hips sway " + (hips[1] - hips[0]) + " sideways through the rep");
  });
