import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const parts = {
  head: /^head/,
  "upper back": /^(scapula|spine_thoracic_upper)/,
  ribs: /^spine_thoracic_(mid|lower)/,
  seat: /^pelvis$/,
  "left hand": /^(hand|palm|thumb|index|middle|ring|pinky).*_L$/,
  "right hand": /^(hand|palm|thumb|index|middle|ring|pinky).*_R$/,
  "left heel": /^hindfoot_L$/,
  "right heel": /^hindfoot_R$/,
};

// Lowest skin of each part in mm, and how far the centre of mass is outside
// everything that touches, at every half frame.
async function poses(id) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const mass = massReader(clip.scene), centre = new Vector3();
  const groups = Object.entries(parts).map(([name, own]) => {
    const points = skin.vertices.filter(v => own.test(v.bone)).map(v => v.p);
    assert.ok(points.length, name);
    return [name, points];
  });
  return timeline(entry).map(([t]) => {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const low = Object.fromEntries(groups.map(([name, points]) => [name, 1000*Math.min(...points.map(p => p.y))]));
    const base = skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p);
    return { t, low, off: 1000*outsideHull(base, mass(centre)) };
  });
}

function down({ t, low }, ...names) {
  for (const name of names)
    assert.ok(low[name] > -1 && low[name] < 4, `${name} ${low[name].toFixed(1)} mm from the floor at ${t} s`);
}

// The head used to carry the whole body while the low back arched.
for (const [id, hands, top] of [
  ["reverse-crunch", ["left hand", "right hand"], 2],
  ["pelvic-roll-up-fly", [], 1.4],
]) test(id + " curls the hips up over a resting head, shoulder blades and ribs", async () => {
  const all = await poses(id);
  for (const pose of all) down(pose, "head", "upper back", "ribs", ...hands);
  down(all[0], "seat");
  const { low } = all.find(({ t }) => t === top);
  assert.ok(low.seat > 50, `seat only ${low.seat.toFixed(1)} mm up at the top`);
});

test("reverse-crunch keeps its weight over the back and arms", async () => {
  for (const { t, off } of await poses("reverse-crunch")) assert.ok(off < 5, `${off.toFixed(0)} mm off balance at ${t} s`);
});

test("supine-lumbar-rolls starts and ends on the seat and both heels", async () => {
  const all = await poses("supine-lumbar-rolls");
  for (const pose of [all[0], all.at(-1)]) {
    down(pose, "seat", "left heel", "right heel");
    assert.ok(pose.off < 5, `${pose.off.toFixed(0)} mm off balance at ${pose.t} s`);
  }
});

// The head and arms used to hang in the air while the knees swung.
test("mini-wipers rests the head, ribs and both hands while the knees sweep", async () => {
  for (const pose of await poses("mini-wipers")) {
    down(pose, "head", "ribs", "left hand", "right hand");
    assert.ok(pose.off < 1, `${pose.off.toFixed(0)} mm off balance at ${pose.t} s`);
  }
});
