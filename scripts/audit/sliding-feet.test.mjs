import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { slipReader } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const STILL = 0.001, height = p => p.y;

// When each foot is in the air, in seconds. It is planted the rest of the time.
const swings = {
  "suitcase-carry": { L: [[0.934, 1.634], [2.8, 3.634]], R: [[1.8, 2.634], [3.8, 4.4667]] },
  "side-step-squat": { L: [[2.55, 3], [3.25, 3.9]], R: [[0.2, 0.8], [5.6, 6.05]] },
};

// World metres, +X to the figure's left, +Z forward.
async function play(id, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    check(t, skin, at, id + " at " + t.toFixed(3));
  }
}
const inAir = (id, side, t) => swings[id][side].some(([a, b]) => t > a + 1e-4 && t < b - 1e-4);

for (const id of Object.keys(swings)) {
  test(id + " keeps each planted foot still", async t => {
    const plants = {}, peak = { L: 0, R: 0 };
    await play(id, (time, skin, at, where) => {
      for (const side of ["L", "R"]) {
        const foot = skin.groups["foot_" + side];
        assert.ok(foot.low > -STILL, where + " floor " + side);
        if (inAir(id, side, time)) { delete plants[side]; continue; }
        assert.ok(foot.low < STILL, where + " hover " + side);
        // A heel or toe rolls in the carry, so follow whichever skin is touching.
        plants[side] ??= slipReader(foot.points, height);
        const { slip } = plants[side].read();
        peak[side] = Math.max(peak[side], slip);
      }
    });
    t.diagnostic(JSON.stringify(peak, (k, v) => typeof v === "number" ? +(v*1000).toFixed(2) + " mm" : v));
    for (const side of ["L", "R"]) assert.ok(peak[side] < STILL, side + " slides " + peak[side]*1000 + " mm");
  });

  test(id + " plants one foot while the other steps", async () => {
    const stance = {}, steps = new Set();
    await play(id, (time, skin, at, where) => {
      for (const [side, other] of [["L", "R"], ["R", "L"]]) {
        const swing = swings[id][side].find(([a, b]) => time > a + 0.05 && time < b - 0.05);
        if (!swing) { delete stance[side]; continue; }
        steps.add(side + swing[0]);
        assert.ok(skin.groups["foot_" + side].low > 0.004, where + " lifts " + side);
        assert.ok(Math.abs(skin.groups["foot_" + other].low) < STILL, where + " stands on " + other);
        stance[side] ??= slipReader(skin.groups["foot_" + other].points, height);
        assert.ok(stance[side].read().slip < STILL, where + " slides on " + other);
      }
    });
    assert.equal(steps.size, swings[id].L.length + swings[id].R.length);
  });
}

test("suitcase-carry travels forward with a level, upright trunk", async () => {
  let start, last;
  await play("suitcase-carry", (time, skin, at, where) => {
    const pelvis = at("pelvis");
    start ??= pelvis;
    if (last) assert.ok(pelvis.z > last.z - 1e-5 && (time < 1 || time > 4.6 || pelvis.z > last.z), where + " forward");
    assert.ok(Math.abs(at("head").x - pelvis.x) < 0.01, where + " side lean");
    assert.ok(Math.abs(at("upper_arm_L").y - at("upper_arm_R").y) < 0.002, where + " shoulders");
    last = pelvis;
  });
  assert.ok(last.z - start.z > 1, "travel " + (last.z - start.z));
});

test("suitcase-carry starts and finishes standing still with the feet level", async () => {
  const pose = [], first = [], rate = 60;
  await play("suitcase-carry", (time, skin, at, where) => {
    // Every vertex, so a late arm or weight counts too.
    const now = skin.vertices.map(v => v.p.clone());
    const standing = time < 0.44 || time >= 5;
    if (standing) {
      assert.ok(Math.abs(at("hindfoot_L").z - at("hindfoot_R").z) < STILL, where + " feet level");
      assert.ok(Math.abs(at("pelvis").x - (at("hindfoot_L").x + at("hindfoot_R").x)/2) < STILL, where + " weight between the feet");
    }
    if (pose.length) {
      const [before, held] = pose.at(-1);
      const fastest = Math.max(...now.map((p, i) => p.distanceTo(before[i])))*rate;
      if (standing && held) assert.ok(fastest < 0.001, where + " holds still, " + fastest + " m/s");
      // Ease out of one hold and into the other. The first and last steps are the check, not the swing.
      if (time > 0.45 && time < 0.52 || time > 4.92 && time < 5.02) assert.ok(fastest < 0.15, where + " jerks, " + fastest + " m/s");
    } else first.push(...now);
    pose.push([now, standing]);
    if (pose.length > 2) pose.shift();
  });
  const end = pose.at(-1)[0], moved = end[0].clone().sub(first[0]);
  assert.ok(end.every((p, i) => p.clone().sub(moved).distanceTo(first[i]) < STILL), "finishes in the opening pose");
  assert.ok(moved.z > 1.5, "one pass " + moved.z);
});

test("suitcase-carry shifts over the standing foot before the first and last lifts", async () => {
  const seen = [];
  await play("suitcase-carry", (time, skin, at) => {
    for (const [lift, stance] of [[0.934, "R"], [3.8, "L"]]) {
      if (Math.abs(time - (lift + 0.1)) > 1/120) continue;
      seen.push(stance);
      const gap = Math.abs(at("pelvis").x - at("hindfoot_" + stance).x);
      assert.ok(gap < 0.05, stance + " is " + gap*1000 + " mm from under the pelvis");
    }
  });
  assert.deepEqual([...new Set(seen)], ["R", "L"]);
});

test("side-step-squat widens, squats on both feet and returns to its starting place", async () => {
  const width = at => at("hindfoot_L").x - at("hindfoot_R").x;
  let start, end;
  await play("side-step-squat", (time, skin, at, where) => {
    if (!time) start = [at("hindfoot_L"), at("hindfoot_R")];
    if (time >= 0.8 && time <= 2.55 || time >= 3.9 && time <= 5.6)
      assert.ok(Math.abs(width(at) - 0.45) < STILL, where + " wide stance " + width(at));
    if (time === 3.05) assert.ok(Math.abs(width(at) - 0.23) < STILL, where + " close stance " + width(at));
    end = [at("hindfoot_L"), at("hindfoot_R")];
  });
  for (const i of [0, 1]) assert.ok(end[i].distanceTo(start[i]) < STILL, "foot returns");
});
