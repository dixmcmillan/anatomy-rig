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

// Each of these left a still pose at full speed, over 900 mm/s in one frame.
// Check both ends of the segment, so an easing cannot trade a sudden start
// for a sudden stop. Start and end are the key times in seconds.
for (const [id, start, end] of [
  ["double-yoga-block-pike-fold", 0, 2],
  ["suitcase-step-and-balance", 0, 1.6],
  ["kickstand-kettlebell-deadlift", 3.367, 3.967],
  ["pilates-saw", 10, 11],
  ["warrior-ii-to-reverse-warrior", 1.5833, 2.125],
  ["kettlebell-goblet-squat", 2.3, 4.2],
]) test(`${id} starts gently at ${start} s`, async () => {
  const { entry: { fps, duration_s }, skin, pose } = await open(id);
  const last = Math.round(duration_s * fps);
  // Baked frames, wrapping across the loop.
  const read = frame => {
    pose((frame + last) % last / fps);
    return skin.vertices.map(v => v.p.clone());
  };
  for (const key of [start, end]) for (const frame of [-1, 0, 1].map(i => Math.round(key * fps) + i)) {
    const [a, b, c] = [frame - 1, frame, frame + 1].map(read);
    const change = 1000 * fps * Math.max(...b.map((p, i) =>
      Math.hypot(a[i].x - 2*p.x + c[i].x, a[i].y - 2*p.y + c[i].y, a[i].z - 2*p.z + c[i].z)));
    assert.ok(change < 350, `speed changes by ${change.toFixed(0)} mm/s at ${(frame / fps).toFixed(3)} s`);
  }
});

// These broke inside a move as well as at a key: an elbow snapped as the palm
// landed, and an arm stopped dead on its way down. Check every baked frame.
for (const [id, start, end] of [
  ["double-yoga-block-pike-fold", 0, 2],
  ["double-yoga-block-pike-fold", 3.2, 5.2],
  ["warrior-ii-to-reverse-warrior", 4.5, 5.5417],
  ["warrior-ii-to-reverse-warrior", 5.5417, 6.75],
]) test(`${id} moves without a jolt from ${start} to ${end} s`, async () => {
  const { entry: { fps, duration_s }, skin, pose } = await open(id);
  const last = Math.round(duration_s * fps), frames = [];
  for (let frame = Math.round(start * fps) - 1; frame <= Math.round(end * fps) + 1; frame++) {
    pose((frame + last) % last / fps);
    frames.push(skin.vertices.map(v => v.p.clone()));
    if (frames.length < 3) continue;
    const [a, b, c] = frames.slice(-3);
    const change = 1000 * fps * Math.max(...b.map((p, i) =>
      Math.hypot(a[i].x - 2*p.x + c[i].x, a[i].y - 2*p.y + c[i].y, a[i].z - 2*p.z + c[i].z)));
    assert.ok(change < 350, `speed changes by ${change.toFixed(0)} mm/s at ${((frame - 1) / fps).toFixed(3)} s`);
    frames.shift();
  }
});
