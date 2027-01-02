import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

// Lowest skin of each part above the floor in mm, at every key, frame and half frame.
async function lows(id, parts) {
  const entry = entries.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const range = Object.fromEntries(parts.map(name => [name, { min: Infinity, max: -Infinity, bones: new Set() }]));
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const name of parts) {
      const { low, bottom } = skin.groups[name], r = range[name];
      r.min = Math.min(r.min, 1000*low);
      r.max = Math.max(r.max, 1000*low);
      r.bones.add(bottom.bone);
    }
  }
  return range;
}

// Both hands hung 56 to 59 mm above the floor for the whole clip.
test("long-sitting-block-hover rests its fingertips on the floor", async t => {
  const range = await lows("long-sitting-block-hover", ["hand_L", "hand_R"]);
  for (const [name, { min, max, bones }] of Object.entries(range)) {
    t.diagnostic(`${name} ${min.toFixed(1)} mm to ${max.toFixed(1)} mm`);
    assert.ok(min > -2 && max < 2, `${name} is ${min.toFixed(1)} to ${max.toFixed(1)} mm from the floor`);
    // Fingertips, not a flat palm: the arms hang and only the last finger joints reach the floor.
    for (const bone of bones) assert.match(bone, /_03_[LR]$/, `${name} rests on ${bone}`);
  }
});

// The crossed feet hung 48 and 36 mm above the floor for the whole clip.
test("seated-shoulder-extension-pails-rails rests both crossed feet on the floor", async t => {
  const range = await lows("seated-shoulder-extension-pails-rails", ["foot_L", "foot_R", "shin_L", "shin_R"]);
  for (const name of ["foot_L", "foot_R"]) {
    const { min, max } = range[name];
    t.diagnostic(`${name} ${min.toFixed(1)} mm to ${max.toFixed(1)} mm`);
    assert.ok(min > -2 && max < 2, `${name} is ${min.toFixed(1)} to ${max.toFixed(1)} mm from the floor`);
  }
  // The legs stay crossed: the shins ride clear of the floor on the feet.
  for (const name of ["shin_L", "shin_R"]) assert.ok(range[name].min > 10, `${name} lies on the floor`);
});
