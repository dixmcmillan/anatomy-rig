import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { scan } from "./arm-depth.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// Three clips whose hands stay put while the elbows used to fall inside the chest.
const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const find = id => entries.find(m => m.id === id);

// Limits in mm. The crossed arm rests on the chest by design, so it keeps a light press.
for (const [id, limit] of [
  ["supported-hinge-rotation-reach", 1],
  ["single-hip-step-bridge", 5],
  ["pilates-single-straight-leg-stretch", 1],
]) test(id + " keeps both upper arms out of the chest at every half frame", async () => {
  const entry = find(id), times = timeline(entry).map(([t]) => t);
  const { source, target, mm, t } = await scan(entry, { distalTrunk: true, midArm: true, times });
  assert.ok(mm < limit, `${source} ${mm} mm inside ${target} at ${t} s`);
});

// Visit every half frame with the skin points whose main bone matches each pattern.
async function visit(id, patterns, check) {
  const entry = find(id), { mesh, scene, mixer, action } = await loadClip(entry), skin = skinReader(mesh);
  const patches = patterns.map(pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p));
  for (const points of patches) assert.ok(points.length);
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    check(t, ...patches);
  }
}

const hand = side => new RegExp(`^(hand|palm.*|thumb.*|index.*|middle.*|ring.*|pinky.*)_${side}$`);

// Closest pair of skin points in mm. Touching skins read a few mm, the mesh spacing.
function apart(a, b) {
  let best = Infinity;
  for (const p of a) for (const q of b) best = Math.min(best, p.distanceToSquared(q));
  return 1000 * Math.sqrt(best);
}

test("the supported hinge keeps both hands flat on the bench", async () => {
  const id = "supported-hinge-rotation-reach";
  const top = JSON.parse(readFileSync(`motions/${id}.json`)).apparatus[0].size_m[2];
  const planted = [];
  await visit(id, [hand("L"), hand("R")], (t, ...hands) => hands.forEach((points, i) => {
    const low = 1000 * (Math.min(...points.map(p => p.y)) - top);
    assert.ok(Math.abs(low) < 1, `hand ${i} is ${low} mm from the bench at ${t} s`);
    // Follow the skin that touches the bench at the start. The wrist crease bends with the elbow.
    planted[i] ??= points.filter(p => p.y < top + 0.003).map(p => ({ p, start: p.clone() }));
    assert.ok(planted[i].length > 10);
    const slide = 1000 * Math.max(...planted[i].map(({ p, start }) => p.distanceTo(start)));
    assert.ok(slide < 2, `hand ${i} slid ${slide} mm by ${t} s`);
  }));
});

test("the step bridge keeps each hand on the opposite upper arm", async () => {
  await visit("single-hip-step-bridge",
    [hand("L"), /^upper_arm.*_R$/, hand("R"), /^upper_arm.*_L$/, /^forearm.*_R$/, /^(thoracic|lumbar|clavicle|scapula)/],
    (t, left, rightArm, right, leftArm, forearm, chest) => {
      assert.ok(apart(left, rightArm) < 5, `left hand off the right arm at ${t} s`);
      assert.ok(apart(right, leftArm) < 5, `right hand off the left arm at ${t} s`);
      // Lifting the crossed arms away would also clear the chest.
      assert.ok(apart(forearm, chest) < 15, `crossed arms float above the chest at ${t} s`);
    });
});

test("the leg stretch keeps both hands on the raised calf through each pause", async () => {
  await visit("pilates-single-straight-leg-stretch", [hand("L"), hand("R"), /^shin_L$/, /^shin_R$/],
    (t, left, right, shinL, shinR) => {
      const calf = t <= 0.25 || t >= 4.25 ? shinR : t >= 2 && t <= 2.5 ? shinL : null;
      if (!calf) return;
      assert.ok(apart(left, calf) < 5, `left hand off the calf at ${t} s`);
      assert.ok(apart(right, calf) < 5, `right hand off the calf at ${t} s`);
    });
});
