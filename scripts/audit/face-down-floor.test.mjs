import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { boxDistance } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const always = () => true;

// One setup for every face-down floor clip: hips, thighs and the tops of the
// feet down, and the forehead on a folded towel with the neck neutral.
//
// The compiler puts the lowest vertex of the whole body on the floor, so the
// nose or chest alone can hide floating hips. Measure each part by itself.
// The skin does not squash, so the thigh touches first and the hips stay a few
// millimetres up. `head` names the support when it is not the towel.
// `headDown` is when the head rests, and `rightFootDown` when that foot does.
// `during` limits the check to the face-down part of a roll, where the neck may
// bend or turn to reach the floor. `hips` is how far up the hips may stay, in mm.
for (const [id, { head = "towel", headDown = always, rightFootDown = always, during, hips = 6 } = {}] of [
  ["prone-abduction-hover"],
  ["prone-triceps-pulse-extension"],
  ["prone-block-swimmer"],
  ["prone-shoulder-abduction-pails"],
  ["weighted-prone-shoulder-hover", { head: "hand" }],
  ["prone-shoulder-er-lift-off"],
  ["prone-bilateral-swimmer"],
  ["prone-y-raise"],
  ["prone-t-raise"],
  ["prone-w-raise"],
  ["prone-i-raise"],
  // The head leaves its support with the chest or the neck, then returns.
  ["prone-chest-lift", { headDown: t => t === 0 || t === 6 }],
  ["prone-neck-extension-to-neutral", { head: "floor", headDown: t => t === 0 || t === 6 }],
  ["prone-femoral-nerve-glide", { rightFootDown: t => t === 0 || t === 4 }],
  ["prone-press-up", { headDown: t => t === 0 || t === 5.25, hips: 9 }],
  ["supine-to-prone-segmental-roll", { head: "floor", during: t => t >= 5.625 && t <= 6.375, hips: 9 }],
  ["leg-led-segmental-roll", { head: "floor", during: t => t >= 5.75 && t <= 6.75, hips: 9 }],
]) {
  test(id + " rests the hips, thighs and feet on the floor and the forehead on its support", async () => {
    const entry = entries.find(m => m.id === id);
    const { mesh, scene, action, mixer } = await loadClip(entry);
    const skin = skinReader(mesh), rest = mesh.geometry.attributes.position;
    // Split the trunk from the thigh by standing height, so the front of the
    // hips counts as pelvis whichever bone moves that skin.
    const pick = (pattern, low = -Infinity, high = Infinity) => skin.vertices.filter(v =>
      pattern.test(v.bone) && rest.getY(v.i) > low && rest.getY(v.i) < high).map(v => v.p);
    const lowest = points => points.reduce((a, b) => a.y < b.y ? a : b);
    const parts = { pelvis: [pick(/^(pelvis|thigh|spine_lumbar)/, 0.84, 0.98), hips] };
    for (const side of ["L", "R"]) {
      parts["thigh_"+side] = [pick(new RegExp(`^thigh.*_${side}$`), 0.58, 0.84), 3];
      parts["foot_"+side] = [pick(new RegExp(`^(hindfoot|midfoot|forefoot|toe).*_${side}$`)), 7];
    }
    const skull = pick(/^head$/), face = skin.vertices.filter(v => v.bone === "head" && Math.abs(rest.getX(v.i)) < 0.045);
    const nose = face.reduce((a, b) => rest.getZ(a.i) > rest.getZ(b.i) ? a : b).p;
    const towel = entry.apparatus?.find(a => a.id === "head_towel");
    let box;
    if (towel) {
      const [x, y, z] = towel.position_m, [width, depth, height] = towel.size_m;
      box = new Box3(new Vector3(x-width/2, z, -y-depth/2), new Vector3(x+width/2, z+height, -y+depth/2));
    }
    const times = timeline(entry).map(([t]) => t).filter(during ?? always);
    assert.ok(times.length);
    for (const t of times) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
      for (const group of skin.parts)
        assert.ok(group.low > -0.002, `${group.name} below the floor at ${t} s`);
      for (const [name, [points, limit]] of Object.entries(parts)) {
        if (name === "foot_R" && !rightFootDown(t)) continue;
        const mm = 1000 * lowest(points).y;
        assert.ok(mm < limit, `${name} ${mm.toFixed(1)} mm above the floor at ${t} s`);
      }
      // A 5 mm gap clears the nose with the forehead flat on the floor.
      const clear = 1000 * nose.y;
      assert.ok(clear > (head === "floor" ? 4 : 18), `nose ${clear.toFixed(1)} mm above the floor at ${t} s`);
      if (box) {
        const gap = 1000 * Math.min(...skull.map(p => boxDistance(p, box)));
        assert.ok(gap > -3, `head ${-gap.toFixed(1)} mm into the towel at ${t} s`);
        if (headDown(t)) assert.ok(gap < 1, `head ${gap.toFixed(1)} mm off the towel at ${t} s`);
      } else if (head === "floor") {
        if (headDown(t)) assert.ok(lowest(skull).y < 0.002, `forehead off the floor at ${t} s`);
      } else {
        // self-contact.test.mjs measures this contact to the skin triangles.
        const hand = skin.groups.hand_L;
        assert.ok(hand.low < 0.002, `support hand off the floor at ${t} s`);
        const gap = 1000 * hand.points.reduce((least, a) =>
          skull.reduce((near, b) => Math.min(near, a.distanceTo(b)), least), Infinity);
        assert.ok(gap < 6, `forehead ${gap.toFixed(1)} mm from the hand at ${t} s`);
      }
    }
    assert.equal(Boolean(towel), head === "towel");
  });

  if (!during) test(id + " keeps the neck near neutral while the head rests", () => {
    const { keyframes } = JSON.parse(readFileSync("motions/" + id + ".json"));
    for (const { t, dofs } of keyframes) {
      // The neck lift is the exercise: it starts bent and ends at neutral.
      const resting = headDown(t);
      if (head === "floor" ? resting : !resting) continue;
      const turn = Object.entries(dofs).filter(([name]) => /^(neck|head)_/.test(name));
      const flexion = turn.filter(([name]) => name.endsWith("flexion")).reduce((sum, [, degrees]) => sum + degrees, 0);
      assert.ok(Math.abs(flexion) <= 2, `neck ${flexion} degrees at ${t} s`);
      assert.ok(turn.every(([name, degrees]) => !/rotation|lateral/.test(name) || !degrees), `head turned at ${t} s`);
    }
  });
}
