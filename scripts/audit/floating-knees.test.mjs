import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

async function open(id) {
  const entry = entries.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  return { entry, clip, skin, pose(t) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
  } };
}

// A pinned shin used to stop 18 to 20 mm up when the other foot was planted.
for (const [id, down, front] of [
  ["half-kneeling-ankle-rock", "R", "L"],
  ["half-kneeling-hip-extension-pails-rails", "R", "L"],
  ["half-kneeling-ankle-dorsiflexion-pails-rails", "L", "R"],
  ["half-kneeling-pole-shoulder-opener", "R", "L"],
]) test(id + " rests the knee, shin and rear foot on the floor", async () => {
  const { entry, clip, skin, pose } = await open(id);
  const pick = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  const shin = pick(new RegExp(`^shin_${down}$`)), joint = new Vector3();
  const rear = pick(new RegExp(`^(hindfoot|midfoot|forefoot|toe_.*)_${down}$`));
  const heel = pick(new RegExp(`^hindfoot_${front}$`)), toes = pick(new RegExp(`^toe_.*_${front}$`));
  let knee, sole, planted;
  for (const [t] of timeline(entry)) {
    pose(t);
    // The top of the shin, where the weight of a kneeling figure goes.
    clip.scene.getObjectByName("shin_" + down).getWorldPosition(joint);
    knee ??= shin.filter(p => p.distanceTo(joint) < 0.1);
    for (const [name, points] of Object.entries({ knee, shin, rear, heel, toes })) {
      const mm = 1000 * Math.min(...points.map(p => p.y));
      assert.ok(Math.abs(mm) < 3, `${name} ${mm.toFixed(1)} mm from the floor at ${t} s`);
    }
    sole ??= [...heel, ...toes].filter(p => p.y < 0.01);
    planted ??= sole.map(p => p.clone());
    const moved = 1000 * Math.max(...sole.map((p, i) => p.distanceTo(planted[i])));
    assert.ok(moved < 1, `front foot moved ${moved.toFixed(1)} mm by ${t} s`);
  }
});
