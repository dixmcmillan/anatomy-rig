import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { balancePoses, slipReader } from "./drift.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Every key, frame and half frame, with each dumbbell counted at its nominal
// mass. The split stance is one foot wide, so the reaching arm may carry the
// weight a little past its edge. Sizes are mm.
for (const [id, limit] of [["dumbbell-bent-over-row", 1], ["split-stance-row-to-high-abduction", 20]]) {
  test(id + " keeps the body and its dumbbells over planted feet", async () => {
    let feet;
    for await (const { t, off, body, kg, skin } of balancePoses(motions.find(m => m.id === id))) {
      const at = " at " + t + " s";
      feet ??= ["L", "R"].map(side => slipReader(skin.groups["foot_" + side].points, p => p.y));
      assert.ok(kg >= 8, "no dumbbell counted" + at);
      assert.ok(off < limit, off + " off balance" + at);
      assert.equal(body, 0, "the body alone is " + body + " off balance" + at);
      for (const foot of feet) {
        const { low, slip } = foot.read();
        assert.ok(Math.abs(low) < 0.002 && slip < 0.002, "a foot is " + low*1000 + " up and has moved " + slip*1000 + at);
      }
    }
  });
}
