import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { massReader, outsideHull } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

// Largest change in speed of any point on the body between two baked frames,
// in mm/s. Each limit covers the whole clip, so a fix cannot move the jolt.
// The slow forms, the sweep and the get-up keep some quicker steps elsewhere,
// so the key that used to jolt has its own limit.
for (const [id, limit, leads = [], leadLimit] of [
  ["banded-v-steps", 300],
  ["bench-sit-to-stand", 350],
  ["cloud-hands", 450, [0.6], 400],
  ["dumbbell-suitcase-march", 450],
  ["eight-direction-star-excursion", 350],
  // The whole drill is brisk. Only the stop in the middle of the lift was a fault.
  ["floor-get-up", 1200, [3.1, 3.167, 3.233], 500],
  ["hip-flexion-twist-bridge", 150],
  ["hip-hinge-reverse-lunge", 300],
  ["kettlebell-goblet-squat", 100],
  ["kickstand-kettlebell-deadlift", 350],
  ["kickstand-hip-hinge", 150],
  ["lateral-ape-step", 550, [3], 350],
  ["modified-90-90-liftoff-rollover", 550],
  ["pilates-double-leg-stretch", 350],
  ["pilates-saw", 350],
  ["pilates-single-straight-leg-stretch", 350],
  ["prone-press-up", 150],
  ["quadruped-bench-shoulder-stretch", 100],
  ["repulse-monkey", 600, [4.2, 4.92], 400],
  ["seated-knee-cars", 200],
  ["seated-shin-grab-stretch", 350],
  ["separate-heaven-and-earth", 350],
  ["standing-hamstring-sweep", 450],
  ["standing-overhead-shelf-reach", 350],
  ["supine-lumbar-rolls", 200],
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

// The lift used to slow almost to nothing partway up, then start again.
// It now stands from 3.367 to 5.333 s.
test("kickstand-kettlebell-deadlift stands up in one move", async () => {
  const entry = entries.find(m => m.id === "kickstand-kettlebell-deadlift");
  const clip = await loadClip(entry), head = clip.scene.getObjectByName("head");
  const at = t => {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    return head.getWorldPosition(head.position.clone());
  };
  for (let frame = 105; frame < 147; frame++) {
    const speed = 1000 * entry.fps * at((frame + 1) / entry.fps).distanceTo(at(frame / entry.fps));
    assert.ok(speed > 200, `slows to ${speed.toFixed(0)} mm/s at ${(frame / entry.fps).toFixed(2)} s`);
  }
});

// Every key used to ease to a stop, so each rock halted at 1.1 and 3.1 s. It now
// slows only where it turns around, at 2.1 s and where the loop restarts.
test("supine-lumbar-rolls rocks back and forward in one move each", async () => {
  const entry = entries.find(m => m.id === "supine-lumbar-rolls");
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const at = frame => {
    clip.action.time = frame / entry.fps;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    return skin.vertices.map(v => v.p.clone());
  };
  for (const [from, to] of [[0.4, 1.7], [2.5, 3.8]]) {
    let a = at(Math.round(from * entry.fps));
    for (let frame = Math.round(from * entry.fps); frame < to * entry.fps; frame++) {
      const b = at(frame + 1);
      const speed = 1000 * entry.fps * Math.max(...b.map((p, i) => p.distanceTo(a[i])));
      assert.ok(speed > 400, `slows to ${speed.toFixed(0)} mm/s at ${(frame / entry.fps).toFixed(2)} s`);
      a = b;
    }
  }
});

// The seat used to rise with the weight 139 mm behind the hand and feet.
test("tripod-get-up leans over the hand and feet before the seat leaves the floor", async () => {
  const entry = entries.find(m => m.id === "tripod-get-up");
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const mass = massReader(clip.scene), com = skin.vertices[0].p.clone();
  let lifted = 0;
  for (let frame = 0; frame <= 68; frame++) {
    clip.action.time = frame / entry.fps;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    if (skin.groups.sit_bones.low < 0.005) continue;
    lifted++;
    mass(com);
    const base = skin.vertices.filter(v => v.p.y < 0.015 && v.group.name !== "sit_bones").map(v => v.p);
    const off = 1000 * outsideHull(base, com);
    assert.ok(off < 10, `weight ${off.toFixed(0)} mm outside at ${(frame / entry.fps).toFixed(2)} s`);
  }
  assert.ok(lifted > 40, "the seat lifts");
});

// The hands crossed between grips in a third to two thirds of a second, at up
// to 2.3 m/s. They now have longer, and the head still eases in and out.
// The get-up rushed back to the floor at up to 3.3 m/s, against 1.8 on the way up.
for (const [id, limit, what] of [
  ["seated-shin-grab-stretch", 1.2, "moves both hands between grips without a flick"],
  ["floor-get-up", 2.1, "comes down about as steadily as it goes up"],
]) test(`${id} ${what}`, async () => {
  const entry = entries.find(m => m.id === id);
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const at = frame => {
    clip.action.time = frame / entry.fps;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    return skin.vertices.map(v => v.p.clone());
  };
  let a = at(0);
  for (let frame = 0; frame < entry.duration_s * entry.fps; frame++) {
    const b = at(frame + 1);
    const speed = entry.fps * Math.max(...b.map((p, i) => p.distanceTo(a[i])));
    assert.ok(speed < limit, `moves at ${speed.toFixed(2)} m/s at ${(frame / entry.fps).toFixed(2)} s`);
    a = b;
  }
});
