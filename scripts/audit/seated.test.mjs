import assert from "node:assert/strict";
import test from "node:test";
import { scanMotion } from "./scan.mjs";

for (const id of ["modified-90-90-liftoff-rollover", "shin-box-switch"]) {
  test(id + " clears the floor during both turns, including half frames", async () => {
    const { events, trace, columns } = await scanMotion(id);
    assert.deepEqual(events.filter(e => ["jump", "floor", "hover", "seam"].includes(e.kind)), []);
    const height = (time, part) =>
      trace.find(row => Math.abs(row[0] - time) < 1e-6)[columns.indexOf(part)];
    if (id === "shin-box-switch") {
      assert.ok(height(3.4, "sit_bones") > 200, "rise out of the seated turn");
    } else {
      for (const [side, time] of [["R", 1.6], ["L", 6.2]]) {
        const hand = columns.indexOf("hand_" + side);
        assert.ok(trace.every(row => Math.abs(row[hand]) < 3), "planted palm " + side);
        assert.ok(height(time, "foot_" + side) > 80, "rear foot lift " + side);
      }
    }
  });
}
