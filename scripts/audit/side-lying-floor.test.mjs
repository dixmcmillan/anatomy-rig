import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

// One setup for every side-lying floor clip: the head on two stacked blocks,
// a straight spine and the lower shoulder down. The trunk then slopes a few
// degrees and leaves the hip up to about 12 mm off the floor.
//
// The compiler puts the lowest vertex of the whole body on the floor, so one
// grounded foot or arm can hide a floating hip. Measure each part by itself.
// `legLifts` is when the lower leg itself leaves the floor to work.
// `turns` marks the clip that rotates the ribs, which side bends the spine.
for (const [id, { legLifts = [Infinity, Infinity], turns } = {}] of [
  ["pilates-side-kick-front-and-back"],
  ["side-lying-adduction-extension"],
  ["side-lying-bent-knee-abduction"],
  ["side-lying-clamshell"],
  ["side-lying-external-rotation"],
  ["side-lying-hip-capsular-car"],
  ["side-lying-hip-internal-rotation"],
  ["side-lying-hip-ir-isometric"],
  ["side-lying-lateral-leg-raise"],
  ["side-lying-open-book", { turns: true }],
  ["side-lying-sciatic-knee-glide"],
  ["side-lying-shoulder-clock"],
  ["side-supported-hip-extension-adduction", { legLifts: [1.2, 5.6] }],
  ["side-supported-hip-flexion", { legLifts: [1.2, 5.6] }],
  ["sleeper-shoulder-ir-pails-rails"],
]) {
  test(id + " rests the head on the blocks and the lower shoulder, hip and thigh on the floor", async () => {
    const entry = entries.find(m => m.id === id);
    const { mesh, scene, action, mixer } = await loadClip(entry);
    const skin = skinReader(mesh);
    const pick = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
    const lowest = points => points.reduce((a, b) => a.y < b.y ? a : b);
    const parts = {
      hip: [pick(/^(pelvis|thigh_R)$/), 12.5],
      shoulder: [pick(/^(upper_arm|clavicle|scapula)_R$/), 5],
      thigh: [pick(/^(thigh_twist|patella)_R$/), 12],
    };
    const head = pick(/^head$/);
    const block = entry.apparatus.find(a => a.id === "head_block_2");
    const [x, y, z] = block.position_m, [width, depth, height] = block.size_m;
    for (const [t] of timeline(entry)) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
      for (const group of skin.parts)
        assert.ok(group.low > -0.002, `${group.name} below the floor at ${t} s`);
      for (const [name, [points, limit]] of Object.entries(parts)) {
        if (name === "thigh" && t > legLifts[0] && t < legLifts[1]) continue;
        const mm = 1000 * lowest(points).y;
        assert.ok(mm < limit, `${name} ${mm.toFixed(1)} mm above the floor at ${t} s`);
      }
      const p = lowest(head), gap = 1000 * (p.y - z - height);
      assert.ok(Math.abs(gap) < 3, `head ${gap.toFixed(1)} mm from the block at ${t} s`);
      assert.ok(Math.abs(p.x - x) < width / 2 && Math.abs(p.z + y) < depth / 2, `head off the block at ${t} s`);
    }
  });

  test(id + " keeps the spine straight", () => {
    const { keyframes } = JSON.parse(readFileSync("motions/" + id + ".json"));
    for (const { t, dofs } of turns ? keyframes.filter((_, i) => !i || i === keyframes.length - 1) : keyframes) {
      const bend = region => Math.abs(Object.entries(dofs)
        .filter(([name]) => name.startsWith(region) && name.includes("lateral_flexion"))
        .reduce((sum, [, degrees]) => sum + degrees, 0));
      for (const [region, limit] of [["lumbar", 3], ["thoracic", 3], ["neck", 12]])
        assert.ok(bend(region) <= limit, `${region} side bend ${bend(region)} degrees at ${t} s`);
    }
  });
}
