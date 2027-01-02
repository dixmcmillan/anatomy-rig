import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const hands = ["hand_L", "hand_R"];
const bar = { pullup_bar: hands };
// The forearm lies on its pad while the hand holds the upright grip in front of it.
const pads = {
  tower_grip_left: ["hand_L"], tower_grip_right: ["hand_R"],
  tower_arm_pad_left: ["elbow_L"], tower_arm_pad_right: ["elbow_R"], tower_back_pad: ["trunk"],
};
// Which skin regions rest on which part.
const clips = {
  "chin-up": bar, "hanging-straight-leg-raise": bar,
  "neutral-grip-pull-up": { tower_neutral_left: ["hand_L"], tower_neutral_right: ["hand_R"] },
  "parallel-bar-dip": { tower_dip_left: ["hand_L"], tower_dip_right: ["hand_R"] },
  "supported-knee-raise": pads, "supported-straight-leg-raise": pads,
  "handle-push-up": { tower_pushup_left: ["hand_L"], tower_pushup_right: ["hand_R"] },
};

// All distances are in metres. TOWER_LOG=1 prints the extremes of each clip.
for (const [id, holds] of Object.entries(clips)) {
  test(id + " stays on a power tower that never moves", async () => {
    const entry = motions.find(m => m.id === id);
    const clip = await loadClip(entry);
    const skin = skinReader(clip.mesh);
    const viewer = equipment(entry, clip);
    const resting = new Set(Object.values(holds).flat());
    const free = skin.parts.filter(g => !resting.has(g.name)).flatMap(g => g.points);
    const feet = [...skin.groups.foot_L.points, ...skin.groups.foot_R.points];
    const most = {};
    const note = (name, low, high = low) => {
      const m = most[name] ??= [Infinity, -Infinity];
      m[0] = Math.min(m[0], low);
      m[1] = Math.max(m[1], high);
    };
    let solids, placed, start;
    for (const [t] of timeline(entry)) {
      const at = id + " at " + t;
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      viewer.updateProps();
      viewer.propGroup.updateMatrixWorld(true);
      const groups = viewer.apparatusGroup.children;
      const meshes = groups.map(g => g.children.filter(o => o.isMesh));
      const where = meshes.flat().map(m => m.matrixWorld.toArray());
      if (!t) {
        assert.deepEqual(viewer.getProps().map(p => p.label), ["Power tower"]);
        assert.equal(groups.length, 14);
        assert.ok(meshes.flat().every(m => new Box3().setFromObject(m, true).min.y > -0.001), "through the floor");
        solids = meshes.map(list => list.map(convex));
        placed = where;
        start = hands.map(h => viewer.getHandBasis(h.slice(-1)).palmCenter.clone());
      }
      assert.deepEqual(where, placed, "tower moved " + at);
      for (const [i, part] of entry.apparatus.entries()) {
        for (const solid of solids[i]) note("body", solid.distance(free, false, most.body?.[0]));
        // The rest of a resting hand, forearm or back stays out of every other part too.
        for (const [other, regions] of Object.entries(holds)) {
          if (other === part.id) continue;
          for (const r of regions) for (const solid of solids[i]) note("other parts", solid.distance(skin.groups[r].points, false, most["other parts"]?.[0]));
        }
        for (const region of holds[part.id] ?? []) {
          const gap = Math.min(...solids[i].map(solid => solid.distance(skin.groups[region].points)));
          note(region.replace(/_[LR]$/, "") + " on " + part.id.replace(/_(left|right)$/, ""), gap);
        }
      }
      for (const [i, h] of hands.entries()) {
        if (resting.has(h)) note("hand travel", start[i].distanceTo(viewer.getHandBasis(h.slice(-1)).palmCenter));
      }
      note("feet", Math.min(...feet.map(p => p.y)));
    }
    if (process.env.TOWER_LOG) console.log(id, Object.fromEntries(Object.entries(most).map(([k, v]) => [k, v.map(x => +(x * 1000).toFixed(1))])));
    assert.ok(most.body[0] > 0.02, "body " + most.body[0]);
    assert.ok(most["other parts"][0] > 0.02, "resting limb against another part " + most["other parts"][0]);
    for (const [name, [low, high]] of Object.entries(most)) {
      if (name.includes(" on ")) assert.ok(low > -0.003 && high < 0.004, name + " " + low + " to " + high);
    }
    assert.ok(most["hand travel"][1] < 0.002, "hands moved " + most["hand travel"][1]);
    const [low, high] = most.feet;
    if (entry.equipment.includes("floor")) assert.ok(low > -0.002 && high < 0.004, "toes on the floor " + low + " to " + high);
    else assert.ok(low > 0.05, "feet " + low);
  });
}
