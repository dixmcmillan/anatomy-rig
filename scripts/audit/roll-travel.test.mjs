import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { slipReader } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// The body used to turn in place, so 123 mm of skin slid over one spot.
test("supine-lumbar-rolls travels along the floor as it rolls and returns to its start", async () => {
  const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === "supine-lumbar-rolls");
  const clip = await loadClip(entry), skin = skinReader(clip.mesh), pelvis = clip.scene.getObjectByName("pelvis");
  const all = skin.vertices.map(v => v.p);
  // All the skin as one contact, then each part from touchdown to lift-off.
  const contacts = [{ name: "body", points: all }, ...skin.parts].map(({ name, points }) => ({ name, points, ...slipReader(points, p => p.y) }));
  const samples = timeline(entry), travel = new Map();
  let first;
  for (const [t] of samples) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const c of contacts) {
      const low = 1000*Math.min(...c.points.map(p => p.y));
      if (c.name === "body") assert.ok(Math.abs(low) < 1, `lowest skin ${low.toFixed(1)} mm from the floor at ${t} s`);
      if (low > 6) { c.reset(); continue; }
      const slid = 1000*c.read().slip;
      assert.ok(slid < 6, `${c.name} slid ${slid.toFixed(1)} mm by ${t} s`);
    }
    first ??= all.map(p => p.clone());
    travel.set(t, 1000*pelvis.getWorldPosition(new Vector3()).z);
  }
  const back = travel.get(0) - travel.get(2.1);
  assert.ok(back > 130 && back < 165, `hips travel ${back.toFixed(0)} mm back`);
  const seam = 1000*Math.max(...all.map((p, i) => p.distanceTo(first[i])));
  assert.ok(seam < 0.5, `skin jumps ${seam.toFixed(1)} mm at the loop`);
});

// The seat used to slide 66 mm between two planted heels. Now the hips roll
// forward, so the long legs carry the heels along the floor and back.
test("pilates-roll-up rolls forward on its seat with the heels resting on the floor", async () => {
  const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === "pilates-roll-up");
  const clip = await loadClip(entry), skin = skinReader(clip.mesh), hip = clip.scene.getObjectByName("thigh_L");
  const all = skin.vertices.map(v => v.p), seat = skin.groups.sit_bones.points, slip = slipReader(seat, p => p.y);
  const heels = ["L", "R"].map(side => skin.vertices.filter(v => v.bone === "hindfoot_" + side).map(v => v.p));
  const travel = new Map();
  let first;
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const [name, points] of [["seat", seat], ["left heel", heels[0]], ["right heel", heels[1]]]) {
      const low = 1000*Math.min(...points.map(p => p.y));
      assert.ok(Math.abs(low) < 1, `${name} ${low.toFixed(1)} mm from the floor at ${t} s`);
    }
    const slid = 1000*slip.read().slip;
    assert.ok(slid < 5, `seat slid ${slid.toFixed(1)} mm by ${t} s`);
    first ??= all.map(p => p.clone());
    travel.set(t, 1000*hip.getWorldPosition(new Vector3()).z);
  }
  const forward = travel.get(3.625) - travel.get(0);
  assert.ok(forward > 70 && forward < 95, `hips travel ${forward.toFixed(0)} mm forward`);
  const seam = 1000*Math.max(...all.map((p, i) => p.distanceTo(first[i])));
  assert.ok(seam < 0.5, `skin jumps ${seam.toFixed(1)} mm at the loop`);
});
