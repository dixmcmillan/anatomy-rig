import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// These clips used to balance on the seat with the whole rib cage in the air.
const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const parts = {
  "low back": /^spine_lumbar/,
  ribs: /^(spine_thoracic|scapula)/,
  seat: /^pelvis$/,
  shoulders: /^(spine_thoracic_upper|scapula)/,
  head: /^head$/,
  "left heel": /^hindfoot_L$/,
  "left hand": /^(hand|palm|thumb|index|middle|ring|pinky).*_L$/,
  "right hand": /^(hand|palm|thumb|index|middle|ring|pinky).*_R$/,
};

// Visit every key, frame and half frame with the lowest skin of each part in
// mm, and how far the centre of mass is outside everything that touches.
async function visit(id, check) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const mass = massReader(clip.scene), centre = new Vector3();
  const groups = Object.entries(parts).map(([name, own]) => {
    const points = skin.vertices.filter(v => own.test(v.bone)).map(v => v.p);
    assert.ok(points.length, name);
    return [name, points];
  });
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const low = Object.fromEntries(groups.map(([name, points]) => [name, 1000*Math.min(...points.map(p => p.y))]));
    const base = skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p);
    const off = 1000*outsideHull(base, mass(centre));
    const within = (name, least, most) => assert.ok(low[name] > least && low[name] < most,
      `${name} ${low[name].toFixed(1)} mm from the floor at ${t} s`);
    within("low back", -1, 4);
    within("ribs", -1, 10);
    within("seat", -1, 15);
    assert.ok(off < 5, `${off.toFixed(0)} mm off balance at ${t} s`);
    check(within);
  }
}

for (const id of ["hollow-ankle-taps", "pilates-double-leg-stretch", "pilates-single-straight-leg-stretch", "pilates-hundred"])
  test(id + " rests on the low back and lower ribs with the shoulders and head lifted", () => visit(id, within => {
    within("shoulders", 45, 110);
    within("head", 200, 300);
    if (id === "pilates-hundred") for (const hand of ["left hand", "right hand"]) within(hand, 40, 125);
  }));

test("self-resisted-hamstring-hold-relax rests on the low back and ribs with the shoulders slightly raised",
  () => visit("self-resisted-hamstring-hold-relax", within => {
    within("shoulders", 15, 40);
    within("head", 100, 160);
    within("left heel", -1, 4);
  }));

test("supine-straight-knee-hip-flexion-pails-rails lies flat with the head and shoulders down",
  () => visit("supine-straight-knee-hip-flexion-pails-rails", within => {
    within("shoulders", -1, 4);
    within("head", -1, 4);
    within("left hand", -1, 5);
    within("left heel", -1, 12);
  }));
