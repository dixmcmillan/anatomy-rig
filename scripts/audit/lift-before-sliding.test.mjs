import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { slipReader } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const TOUCH = 0.006, mm = x => (x*1000).toFixed(1) + " mm";

async function play(id, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [t, half] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    check({ t, half, skin, at, where: id + " at " + t.toFixed(3) + " s" });
  }
}

// A hand or foot that leaves the floor goes up before it goes anywhere, and comes down onto its place.
// Each row: clip, the parts that lift, and how far each slid on the floor before the repair.
for (const [id, parts, was] of [
  ["balancing-hip-dip", ["foot_R", "foot_L"], "53 and 43 mm"],
  ["soft-knee-march", ["foot_R", "foot_L"], "25 mm"],
  ["high-plank-shoulder-taps", ["hand_R", "hand_L"], "35 mm"],
])
  test(id + " lifts " + parts.join(" and ") + " off the floor without a slide (was " + was + ")", async t => {
    const seen = parts.map(() => ({ slide: 0, low: Infinity, high: -Infinity, down: false }));
    await play(id, ({ skin }) => parts.forEach((name, i) => {
      const s = seen[i], { points } = skin.groups[name];
      s.reader ??= slipReader(points, p => p.y);
      const low = Math.min(...points.map(p => p.y));
      s.low = Math.min(s.low, low);
      s.high = Math.max(s.high, low);
      if (low > TOUCH) return s.down = false;
      if (!s.down) s.reader.reset();
      s.down = true;
      s.slide = Math.max(s.slide, s.reader.read().slip);
    }));
    for (const [i, s] of seen.entries()) {
      t.diagnostic(parts[i] + " slides " + mm(s.slide) + ", lowest " + mm(s.low) + ", highest " + mm(s.high));
      assert.ok(s.slide < 0.008, parts[i] + " slides " + mm(s.slide));
      assert.ok(s.low > -0.003, parts[i] + " goes " + mm(s.low) + " into the floor");
      assert.ok(s.high > 0.02, parts[i] + " still lifts");
    }
  });

// The shin used to untwist in one frame when the foot's pin let go, with the knee bent to 90°.
test("seated-hip-ir-liftoff moves the right foot without a one-frame jump", async t => {
  const path = [];
  await play("seated-hip-ir-liftoff", ({ t, half, at }) => {
    if (half !== null && half % 2 === 0) path.push([t, at("toe_1_02_R")]);
  });
  const steps = path.slice(1).map(([, p], i) => p.distanceTo(path[i][1]));
  const jolts = steps.slice(1).map((s, i) => Math.abs(s - steps[i]));
  t.diagnostic("largest step in one frame " + mm(Math.max(...steps)) + ", largest change between frames " + mm(Math.max(...jolts)));
  assert.ok(Math.max(...jolts) < 0.004, "changes speed by " + mm(Math.max(...jolts)) + " in one frame at " + path[jolts.indexOf(Math.max(...jolts)) + 1][0].toFixed(3) + " s");
});
