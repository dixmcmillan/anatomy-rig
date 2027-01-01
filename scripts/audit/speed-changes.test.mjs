import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

// Largest change in speed of any point on the body between two baked frames,
// in mm/s. Each limit covers the whole clip, so a fix cannot move the jolt.
// The slow forms, the sweep and the get-up keep some quicker steps elsewhere,
// so the key that used to jolt has its own limit.
for (const [id, limit, leads = [], leadLimit] of [
  ["bench-sit-to-stand", 350],
  ["cloud-hands", 450, [0.6], 400],
  ["eight-direction-star-excursion", 350],
  ["kickstand-kettlebell-deadlift", 350],
  ["lateral-ape-step", 550, [3], 350],
  ["pilates-double-leg-stretch", 350],
  ["pilates-saw", 350],
  ["pilates-single-straight-leg-stretch", 350],
  ["quadruped-bench-shoulder-stretch", 100],
  ["repulse-monkey", 600, [4.2, 4.92], 400],
  ["seated-knee-cars", 200],
  ["separate-heaven-and-earth", 350],
  ["standing-hamstring-sweep", 450],
  ["standing-overhead-shelf-reach", 350],
  ["supine-to-prone-segmental-roll", 350],
  ["turkish-get-up", 550],
]) test(`${id} changes speed without a jolt`, async () => {
  const entry = entries.find(m => m.id === id), { fps, duration_s, loop } = entry;
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const last = Math.round(duration_s * fps), near = leads.map(t => Math.round(t * fps));
  const read = frame => {
    // Wrap across the loop. A clip that plays once starts and ends still.
    const wrapped = loop ? (frame + last) % last : Math.max(0, Math.min(last, frame));
    clip.action.time = wrapped / fps;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    return skin.vertices.map(v => v.p.clone());
  };
  let a = read(-1), b = read(0);
  for (let frame = 0; frame <= last; frame++) {
    const c = read(frame + 1);
    const change = 1000 * fps * Math.max(...b.map((p, i) =>
      Math.hypot(a[i].x - 2*p.x + c[i].x, a[i].y - 2*p.y + c[i].y, a[i].z - 2*p.z + c[i].z)));
    const max = near.some(f => Math.abs(frame - f) <= 1) ? leadLimit : limit;
    assert.ok(change < max, `speed changes by ${change.toFixed(0)} mm/s at ${(frame / fps).toFixed(3)} s`);
    [a, b] = [b, c];
  }
});

// The lift used to slow almost to nothing at 2.4 s, then start again.
test("kickstand-kettlebell-deadlift stands up in one move", async () => {
  const entry = entries.find(m => m.id === "kickstand-kettlebell-deadlift");
  const clip = await loadClip(entry), head = clip.scene.getObjectByName("head");
  const at = t => {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    return head.getWorldPosition(head.position.clone());
  };
  for (let frame = 60; frame < 84; frame++) {
    const speed = 1000 * entry.fps * at((frame + 1) / entry.fps).distanceTo(at(frame / entry.fps));
    assert.ok(speed > 300, `slows to ${speed.toFixed(0)} mm/s at ${(frame / entry.fps).toFixed(2)} s`);
  }
});
