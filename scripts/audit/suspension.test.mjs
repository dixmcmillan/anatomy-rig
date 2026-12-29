import assert from "node:assert/strict";
import test from "node:test";
import { scanMotion } from "./scan.mjs";

// A shorter rep can hide a length error. Require visible travel as well as
// a fixed reach. The scan measures deformed skin at frames and half-frames.
const drills = [
  // Motion, moving landmark, minimum vertical travel in mm
  ["kneeling-suspension-triceps-extension", "hand_R", 140],
  ["suspension-alligator", "hand_R", 800],
  ["suspension-horse-squat", "sit_bones", 220],
  ["suspension-hover-squat", "sit_bones", 140],
  ["suspension-iron-angels", "hand_R", 230],
  ["suspension-lat-pull", "head", 300],
  ["suspension-overhead-push-up", "hand_R", 240],
  ["suspension-single-arm-lat-pull", "head", 300],
  ["suspension-snow-angels", "hand_R", 1000],
];

for (const [id, part, travel] of drills) {
  test(`${id} keeps the grips attached and the straps taut through the rep`, async () => {
    const { peaks, events, columns, trace } = await scanMotion(id);
    const sides = id === "suspension-single-arm-lat-pull" ? ["R"] : ["L", "R"];
    for (const side of sides) {
      const length = peaks["strap:strap_" + side];
      assert.ok(length.value < 5, `${side} strap changed by ${length.value} mm at ${length.t} s`);
      assert.ok(peaks["grip:trx/hand_" + side].value < 2, side + " grip");
    }
    assert.deepEqual(events.filter(e => ["shaft", "support", "slide", "jump", "velocity", "seam"].includes(e.kind)), []);
    const heights = trace.map(row => row[columns.indexOf(part)]);
    assert.ok(Math.max(...heights) - Math.min(...heights) > travel, part + " travel");
    if (id === "suspension-alligator") {
      const difference = trace.map(row => row[columns.indexOf("hand_R")] - row[columns.indexOf("hand_L")]);
      assert.ok(Math.max(...difference) > 800 && Math.min(...difference) < -800, "alternate high hand");
    }
  });
}
