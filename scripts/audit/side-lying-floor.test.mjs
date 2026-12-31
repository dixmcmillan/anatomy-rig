import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

// The compiler puts the lowest vertex of the whole body on the floor, so one
// grounded foot or arm can hide a floating hip. Measure each part by itself.
// The optional window is when the lower leg itself leaves the floor to work.
for (const [id, legLifts = [Infinity, Infinity]] of [
  ["side-lying-adduction-extension"],
  ["side-lying-bent-knee-abduction"],
  ["side-lying-hip-ir-isometric"],
  ["side-lying-lateral-leg-raise"],
  ["sleeper-shoulder-ir-pails-rails"],
  ["side-supported-hip-extension-adduction", [1.2, 5.6]],
  ["side-supported-hip-flexion", [1.2, 5.6]],
]) test(id + " rests the lower shoulder, hip and thigh on the floor", async () => {
  const entry = entries.find(m => m.id === id);
  const { mesh, scene, action, mixer } = await loadClip(entry);
  const skin = skinReader(mesh);
  const pick = pattern => skin.vertices.filter(v => pattern.test(v.bone));
  const parts = {
    hip: pick(/^(pelvis|thigh_R)$/),
    shoulder: pick(/^(upper_arm|clavicle|scapula)_R$/),
    thigh: pick(/^(thigh_twist|patella)_R$/),
  };
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    for (const group of skin.parts)
      assert.ok(group.low > -0.002, `${group.name} below the floor at ${t} s`);
    for (const [name, vertices] of Object.entries(parts)) {
      if (name === "thigh" && t > legLifts[0] && t < legLifts[1]) continue;
      const mm = 1000 * vertices.reduce((low, v) => Math.min(low, v.p.y), Infinity);
      assert.ok(mm < 7, `${name} ${mm.toFixed(1)} mm above the floor at ${t} s`);
    }
  }
});
