import assert from "node:assert/strict";
import test from "node:test";
import { scanMotion } from "./scan.mjs";

for (const id of [
  "wall-sit-hamstring-tuck", "seated-block-calf-raise", "mini-wipers",
  "single-leg-heel-dig-bridge", "supine-hamstring-activation", "knees-up-cross-crunch",
  "heel-dig-with-block",
]) {
  test(id + " holds the block against both knees throughout the rep", async () => {
    const { checked, unknown, peaks, columns, trace } = await scanMotion(id);
    const block = checked.find(key => key.startsWith("box:yoga_block"))?.split(":")[1];
    assert.ok(block, "missing rigid block");
    assert.deepEqual(unknown.filter(key => key.includes(block)), [], "unmeasured block contact");

    // The maximum signed gap catches a release. The deepest vertex catches
    // a block buried in either leg, even when the other knee stays in contact.
    for (const side of ["L", "R"]) {
      const gap = peaks[`attachment:${block}/shin_${side}`];
      assert.ok(gap && gap.value < 2, `${side} knee gap ${gap?.value} mm at ${gap?.t} s`);
    }
    const depth = peaks["box:" + block]?.value ?? 0;
    assert.ok(depth < 2, `block depth ${depth} mm`);

    const heights = part => trace.map(row => row[columns.indexOf(part)]);
    if (id === "wall-sit-hamstring-tuck" || id === "seated-block-calf-raise") {
      for (const foot of ["foot_L", "foot_R"])
        assert.ok(heights(foot).every(y => Math.abs(y) < 3), foot + " stays grounded");
      if (id === "seated-block-calf-raise")
        assert.ok(heights("sit_bones").every(y => Math.abs(y - 440) < 2), "bench support");
    }
    const single = id === "single-leg-heel-dig-bridge";
    if (single || id === "supine-hamstring-activation") {
      for (const side of ["L", "R"]) {
        const foot = heights("foot_" + side);
        if (single && side === "R") assert.ok(Math.min(...foot) > 500, "free foot stays raised");
        else assert.ok(foot.every(y => Math.abs(y - 417) < 2), side + " foot stays on the bench");
      }
      const seat = heights("sit_bones");
      assert.ok(Math.max(...seat) - seat[0] > (single ? 55 : 85), "pelvis rolls up");
    }
  });
}
