import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { measureSupports } from "./support-intent.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Each listed side stays planted for the whole clip. The other hand can
// reach, carry equipment or leave the floor during a transfer.
for (const [id, sides] of Object.entries({
  "oblique-sit-with-reach": "R",
  "beast-to-loaded-beast": "LR",
  "bear-sit-through": "R",
  "tripod-weight-transfer": "R",
  "crab-reach": "R",
  "modified-90-90-liftoff-rollover": "LR",
  "quadruped-knee-hover": "LR",
  "push-up": "LR",
  "pike-push-up": "LR",
  "double-push-up": "LR",
  "gluteal-foam-roll": "R",
  "prone-press-up": "LR",
  "quadruped-internal-rotation-bias-lateral-hip-distraction": "LR",
  "quadruped-rock-back-inferior-posterior-pull": "LR",
  "quadruped-rock-back-lateral-hip-distraction": "LR",
  "loaded-bird-dog": "L",
  "quadruped-scapular-push-up": "LR",
  "slider-mountain-climbers": "LR",
})) {
  test(id + " keeps the supporting palm on the floor between keys", async () => {
    const entry = motions.find(m => m.id === id);
    const palms = {}, anchors = {};
    let highestLeftHand = 0;
    await measureSupports(entry, [], (t, { groups, vertices }, scene) => {
      // When hands are the only pins, changing wrist height can also
      // move the pelvis, sinking the feet or knees into the floor.
      for (const part of ["foot_L", "foot_R", "shin_L", "shin_R"])
        assert.ok(groups[part].low > -0.004, part + " below floor at " + t);
      if (id === "bear-sit-through") {
        highestLeftHand = Math.max(highestLeftHand, groups.hand_L.low);
        assert.ok(groups.foot_L.low < 0.005, "left foot lifted at " + t);
      }
      if (id === "beast-to-loaded-beast")
        assert.ok(Math.min(groups.shin_L.low, groups.shin_R.low) > 0.02, "lost hover at " + t);
      for (const side of sides) {
        const hand = "hand_" + side;
        const at = hand + " at " + t + " s";
        // Exclude fingers and the mobile pinky edge. A single low point
        // cannot establish a patch of skin under the palm.
        palms[side] ??= vertices.filter(v => v.bone === hand);
        const patch = palms[side].filter(v => Math.abs(v.p.y) < 0.005);
        assert.ok(patch.some(a => patch.some(b => a.p.distanceTo(b.p) > 0.03)), "palm patch " + at);
        assert.ok(groups[hand].low > -0.002, "hand below floor " + at);
        const wrist = scene.getObjectByName(hand).getWorldPosition(new Vector3());
        anchors[side] ??= wrist;
        assert.ok(wrist.distanceTo(anchors[side]) < 0.003, "wrist drift " + at);
      }
    });
    if (id === "bear-sit-through") assert.ok(highestLeftHand > 0.5, "left hand never releases");
  });
}
