import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip, skinReader } from "./geometry.mjs";
import { limits, sliding, timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Measure the exported skin independently of which pins were authored.
// World metres, +X to the figure's left, +Z forward.
async function sample(id, check) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const feet = { L: skin.groups.foot_L, R: skin.groups.foot_R };
  let start, origin;
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const at = id + " at " + t;
    if (!t) { start = skin.vertices.map(v => v.p.clone()); origin = bone("pelvis"); }
    if (t === entry.duration_s) {
      // The carry ends in its opening pose, further on.
      const moved = bone("pelvis").sub(origin);
      if (entry.loop) moved.set(0, 0, 0);
      assert.ok(skin.vertices.every(v => v.p.distanceTo(start[v.i].add(moved)) < 0.001), "loop seam " + at);
    }
    assert.ok(Math.abs(Math.min(feet.L.low, feet.R.low)) < 0.002, "floor " + at);
    check(t, feet, bone, at);
  }
}

for (const id of ["banded-v-steps", "banded-farmer-side-steps"]) {
  test(id + " lifts the moving foot and keeps both plants through lowering", async () => {
    const steps = [
      [0, 0.85, "R"], [2.05, 3.05, "L"],
      [3.05, 3.95, "L"], [5.1, 6.1, "R"],
    ];
    const plants = {};
    let from, top;
    await sample(id, (t, feet, bone, at) => {
      const pelvis = bone("pelvis");
      for (const side of ["L", "R"]) {
        const foot = feet[side];
        // Also cover the edges of the swing, while the pin is blending.
        const drift = sliding(foot, t, true);
        if (drift !== undefined) assert.ok(drift * 1000 < limits.slide, side + " scuff " + at);
        const swing = steps.find(([a, b, s]) => t > a && t < b && side === s);
        if (swing) {
          delete plants[side];
          const [a, b] = swing;
          if (Math.abs(t - (a + b) / 2) < 0.04) {
            assert.ok(foot.low > 0.03, side + " clearance " + at);
            const stance = bone(side === "R" ? "hindfoot_L" : "hindfoot_R");
            assert.ok(Math.abs(pelvis.x - stance.x) < 0.10, "weight shift " + at);
          }
        } else {
          // Follow the original patch, so a new low point cannot hide a slide.
          plants[side] ??= foot.points.filter(p => Math.abs(p.y) < 0.004).map(p => [p, p.clone()]);
          const patch = plants[side];
          assert.ok(patch.length >= 3 && patch.every(([p, q]) => p.distanceTo(q) < 0.005),
            side + " planted " + at);
        }
      }
      for (const [a, b, side] of steps) {
        if (t === a) from = bone("hindfoot_" + side);
        if (t !== b) continue;
        const step = bone("hindfoot_" + side).sub(from);
        const opening = a === 0 || a === 3.05;
        assert.ok((a < 3.05 ? -step.x : step.x) > 0.20, "lateral step " + at);
        if (id === "banded-v-steps")
          assert.ok((opening ? -step.z : step.z) > 0.10, "diagonal " + at);
        else assert.ok(Math.abs(step.z) < 0.02, "side step " + at);
        if (opening) top = pelvis.y;
      }
      if (t === 2.05 || t === 5.1) assert.ok(top - pelvis.y > 0.025, "lower " + at);
    });
  });
}

// The standing knee used to snap back 33 mm as the other foot left the floor.
test("banded-farmer-side-steps keeps the standing knee from snapping back", async () => {
  const swings = [[0, 0.85, "L"], [3.05, 3.95, "R"]];
  let front;
  await sample("banded-farmer-side-steps", (t, feet, bone, at) => {
    const swing = swings.find(([a, b]) => t >= a && t < b);
    if (!swing) return;
    const { z } = bone("shin_" + swing[2]);
    if (t === swing[0]) front = [];
    front.push([t, z]);
    // Within a fifth of a second, so the slow straightening is not counted.
    front = front.filter(([u]) => t - u <= 0.2);
    const back = 1000 * (Math.max(...front.map(([, x]) => x)) - z);
    assert.ok(back < 15, `knee moves back ${back.toFixed(0)} mm ` + at);
  });
});

test("suitcase carry transfers support before each trailing foot swings forward", async () => {
  const previous = {};
  // The steady walk sits between a standing start and finish, which
  // sliding-feet.test.mjs covers.
  const from = 1.7;
  await sample("suitcase-carry", (time, feet, bone, at) => {
    const t = time - from;
    if (t < 0 || t > 2) return;
    for (const [side, offset] of [["R", 0], ["L", 1]]) {
      const phase = (t + offset) % 2;
      const { points, low } = feet[side];
      if (phase >= 0.2 && phase <= 0.8) assert.ok(low > 0.015, side + " swing " + at);
      if (phase >= 0.95 || phase <= 0.08) assert.ok(low < 0.003, side + " support " + at);
      if (Math.abs(phase - 0.5) < 1e-6) {
        const stance = bone(side === "R" ? "hindfoot_L" : "hindfoot_R");
        assert.ok(Math.abs(bone("pelvis").x - stance.x) < 0.06, "weight shift " + at);
      }
      // A rolling toe may leave contact, but cannot be driven forward
      // along the floor. sliding-feet.test.mjs checks the plants themselves.
      previous[side] ??= points.map(p => p.clone());
      points.forEach((p, i) => {
        const q = previous[side][i];
        if (Math.max(p.y, q.y) <= 0.006)
          assert.ok(p.z - q.z < 0.001, side + " grounded forward travel " + at);
        q.copy(p);
      });
    }
  });
});
