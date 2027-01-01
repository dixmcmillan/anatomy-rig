import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3 } from "../../viewer/node_modules/three/build/three.module.js";
import { freeWeightReader } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

function grip(skin, side) {
  const hand = skin.groups["hand_" + side];
  const patches = [/^(hand|palm)_/, /^thumb_/, /^index_/, /^middle_/, /^ring_/, /^pinky_/].map(pattern => {
    const points = skin.vertices.filter(v => v.group === hand && pattern.test(v.bone)).map(v => v.p);
    const set = new Set(points);
    return { pattern, points, faces: hand.faces.filter(face => face.every(p => set.has(p))), box: new Box3() };
  });
  return (handle, at) => {
    for (const patch of patches) {
      const gap = handle.distance(patch.points);
      assert.ok(gap >= 0 && gap < 0.001, side + " " + patch.pattern + " gap " + gap + " m at " + at);
      patch.box.setFromPoints(patch.points);
    }
    // A narrower grip must not push the thumb through the index or crowd the pinky.
    for (let i = 1; i < patches.length - 1; i++) {
      const a = patches[i], b = patches[i+1];
      assert.equal(insideCount(a, b) + insideCount(b, a), 0, side + " fingers at " + at);
    }
  };
}

for (const id of [
  "alternating-loaded-hip-hinges",
  "banded-farmer-side-steps",
  "banded-single-leg-carry-hip-thrust",
  "bench-fly-stretch-rotations",
  "bench-passive-external-rotation",
  "dumbbell-calf-raise",
  "dumbbell-hammer-curl",
  "dumbbell-lateral-raise",
  "dumbbell-scaption-hold",
  "dumbbell-split-squat-slow-lowering",
  "dumbbell-stiff-leg-deadlift",
  "dumbbell-suitcase-march",
  "eccentric-dumbbell-radial-deviation",
  "eccentric-dumbbell-wrist-extension",
  "eccentric-dumbbell-wrist-flexion",
  "floor-half-angel-fly",
  "floor-press-hover",
  "floor-press-hover-abduction",
  "hammer-curl-midpoint-hold",
  "head-tilt-shoulder-roll",
  "heel-supported-dumbbell-pullover",
  "kickstand-dumbbell-hinge",
  "incline-dumbbell-bench-press",
  "knees-up-cross-crunch",
  "lateral-kickstand-squat",
  "offset-dead-bug-leg-reach",
  "offset-dumbbell-front-squat",
  "pelvic-roll-up-fly",
  "prone-triceps-pulse-extension",
  "quadruped-dumbbell-shoulder-extension",
  "seated-dumbbell-shoulder-press",
  "seated-dumbbell-triceps-extension",
  "seated-loaded-hip-flexion",
  "seated-upright-shoulder-rotation",
  "side-step-squat",
  "single-arm-dumbbell-row",
  "single-arm-floor-fly",
  "slow-dumbbell-triceps-kickback",
  "split-stance-row-to-high-abduction",
  "standing-half-angel-lift",
  "suitcase-hip-hinge",
  "sumo-wall-sit-hip-thrust",
  "supported-single-leg-dumbbell-rdl",
  "tall-kneeling-dumbbell-overhead-raise",
  "wall-sit-hinge-fly",
  "weighted-prone-shoulder-hover",
  "wide-to-supinated-floor-press",
]) {
  test(id + " wraps each handle without crossing the collars or heads", async () => {
    const entry = motions.find(m => m.id === id);
    const clip = await loadClip(entry);
    const skin = skinReader(clip.mesh);
    const readWeights = freeWeightReader(entry, clip);
    const crosses = dumbbellIntersection(clip.mesh, skin);
    const { attach } = entry.accessories.find(a => a.kind === "dumbbell");
    const hands = attach === "both_hands" ? ["L", "R"] : [attach.slice(-1)];
    const checks = hands.map(side => grip(skin, side));
    for (const [t] of timeline(entry)) {
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      const weights = readWeights();
      assert.equal(weights.length, hands.length);
      const bounds = weights.map(({ pieces }) => {
        const box = new Box3();
        for (const piece of pieces) box.expandByObject(piece, true);
        return box;
      });
      for (const box of bounds) assert.ok(box.min.y > 0, "weight through floor at " + t);
      if (bounds.length === 2)
        assert.ok(!bounds[0].intersectsBox(bounds[1]), "weights meet at " + t);
      for (const [i, weight] of weights.entries()) {
        assert.deepEqual(weight.hands, [hands[i]]);
        const pieces = weight.pieces.map(convex);
        assert.equal(pieces.length, 5);
        // Include the holding hand even for the handle itself.
        assert.equal(crosses(pieces), null, hands[i] + " dumbbell through skin at " + t);
        checks[i](pieces[0], t);
      }
    }
  });
}
