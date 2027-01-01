import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { scan } from "./arm-depth.mjs";
import { loadClip } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const find = id => entries.find(m => m.id === id);

// Joint positions in metres. The figure faces +Z and its left side is +X.
async function joints(id) {
  const entry = find(id);
  const { scene, mixer, action } = await loadClip(entry);
  const at = t => {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    return name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  };
  return { at, times: timeline(entry).map(([t]) => t) };
}

for (const id of [
  "standing-stick-thoracic-opener",
  "club-eccentric-pronation",
  "single-leg-diagonal-arm-sweep",
]) test(id + " keeps both whole arms out of the body", async () => {
  const entry = find(id);
  const { source, target, mm, t } = await scan(entry, { distalTrunk: true, midArm: true, times: timeline(entry).map(([t]) => t) });
  assert.ok(mm < 5, `${source} ${mm} mm inside ${target} at ${t} s`);
});

for (const id of ["standing-stick-thoracic-opener", "club-eccentric-pronation"])
  test(id + " lets the free left arm hang from the shoulder", async () => {
    const { at, times } = await joints(id);
    for (const t of times) {
      const joint = at(t);
      const shoulder = joint("upper_arm_L");
      const arm = joint("hand_L").sub(shoulder);
      const tilt = arm.angleTo(new Vector3(0, -1, 0)) * 180 / Math.PI;
      assert.ok(tilt < 25, `arm ${tilt} degrees from hanging at ${t} s`);
      assert.ok(arm.length() > 0.45, `elbow folded at ${t} s`);
      assert.ok(joint("forearm_L").x > shoulder.x, `elbow drawn in at ${t} s`);
    }
  });

test("the diagonal sweep starts and ends with a relaxed upper arm and the hand across the waist", async () => {
  const { at } = await joints("single-leg-diagonal-arm-sweep");
  for (const t of [0, 5]) {
    const joint = at(t);
    const shoulder = joint("upper_arm_L"), elbow = joint("forearm_L"), hand = joint("hand_L");
    assert.ok(elbow.x - shoulder.x > 0.02, `elbow drawn in at ${t} s`);
    assert.ok(shoulder.y - elbow.y > 0.18, `elbow lifted at ${t} s`);
    assert.ok(hand.x < 0.03, `wrist short of the midline at ${t} s`);
    assert.ok(shoulder.y - hand.y > 0.18, `hand above the waist at ${t} s`);
  }
  const joint = at(2);
  const reach = joint("hand_L").sub(joint("upper_arm_L"));
  assert.ok(reach.x > 0.3 && reach.y > 0.1, "the hand sweeps up and out");
});
