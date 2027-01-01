import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// Kneeling clips pin a shin to the bare floor. Seated clips fold the leg under
// a resting pelvis, and a knee on a pad keeps its own fitted height.
const padded = ["bench-shoulder-flexion-pails-rails", "half-kneeling-dowel-paddle"];
const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const kneeling = entries.flatMap(entry => {
  const source = JSON.parse(readFileSync(`motions/${entry.id}.json`));
  const pins = source.keyframes.map(k => k.floor_pins ?? source.floor_pins ?? []);
  const sides = ["L", "R"].filter(s => pins.every(p => p.includes("shin_" + s)));
  const seated = pins.flat().includes("sit_bones");
  return sides.length && !seated && !padded.includes(entry.id) ? [{ entry, sides }] : [];
});

test("the library has kneeling clips to check", () => assert.ok(kneeling.length >= 20));

// The toes used to hang 29 to 46 mm up and the foot 42 to 64 mm.
for (const { entry, sides } of kneeling) test(entry.id + " rests the shins and feet", async () => {
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const pick = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  const parts = sides.flatMap(s => [
    ["shin_" + s, pick(RegExp(`^(shin|patella|thigh_twist)_${s}$`)), -3, 3],
    ["toes_" + s, pick(RegExp(`^toe_.*_${s}$`)), -3, 3],
    // The ankle stops at 50 degrees, which leaves a small arch above the toes.
    ["foot_" + s, pick(RegExp(`^(midfoot|forefoot)_${s}$`)), -3, 25],
  ]);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const [name, points, low, high] of parts) {
      const mm = 1000 * Math.min(...points.map(p => p.y));
      assert.ok(mm > low && mm < high, `${name} is ${mm.toFixed(1)} mm from the floor at ${t} s`);
    }
  }
});
