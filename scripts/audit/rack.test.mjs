import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const boxOf = object => new Box3().setFromObject(object, true);
// Rack parts are square to the world, so their bounds are their shape.
const apart = (a, b) => new Vector3(
  Math.max(a.min.x - b.max.x, b.min.x - a.max.x, 0),
  Math.max(a.min.y - b.max.y, b.min.y - a.max.y, 0),
  Math.max(a.min.z - b.max.z, b.min.z - a.max.z, 0)).length();

// All distances are in metres. RACK_LOG=1 prints the closest approach of each.
for (const id of ["barbell-front-squat", "barbell-back-squat", "barbell-bench-press",
  "incline-barbell-bench-press", "overhead-press"]) {
  test(id + " stays clear of a rack that never moves", async () => {
    const entry = motions.find(m => m.id === id);
    const clip = await loadClip(entry);
    const skin = skinReader(clip.mesh);
    const viewer = equipment(entry, clip);
    const crossing = dumbbellIntersection(clip.mesh, skin);
    const least = {};
    const note = (name, gap) => { least[name] = Math.min(least[name] ?? Infinity, gap); };
    let solids, boxes, rails, bench, lowest = Infinity;
    for (const [t] of timeline(entry)) {
      const at = id + " at " + t;
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      viewer.updateProps();
      viewer.propGroup.updateMatrixWorld(true);
      const groups = viewer.apparatusGroup.children;
      if (!t) {
        const parts = groups.filter((_, i) => entry.apparatus[i].id.startsWith("rack_")).flatMap(g => g.children);
        solids = parts.map(convex);
        boxes = parts.map(boxOf);
        rails = groups.filter((_, i) => entry.apparatus[i].id.startsWith("rack_safety")).map(g => boxOf(g.children[0]));
        bench = groups.filter((_, i) => !entry.apparatus[i].id.startsWith("rack_")).flatMap(g => g.children).map(boxOf);
        assert.equal(rails.length, 2);
        assert.deepEqual(viewer.getProps().filter(p => /rack/i.test(p.id)).map(p => p.label), ["Rack"]);
        assert.ok(boxes.every(box => box.min.y > -0.001), "through the floor");
        for (const piece of bench) for (const box of boxes) note("bench", apart(piece, box));
      }
      assert.deepEqual(groups.filter((_, i) => entry.apparatus[i].id.startsWith("rack_"))
        .flatMap(g => g.children).map(boxOf), boxes, "rack moved " + at);
      assert.equal(crossing(solids), null, "skin through the rack " + at);
      for (const solid of solids) {
        note("body", solid.distance(skin.vertices.map(v => v.p), false, least.body));
        note("feet", solid.distance([...skin.groups.foot_L.points, ...skin.groups.foot_R.points], false, least.feet));
      }
      const [shaft, ...collars] = viewer.barbellGroup.children.filter(o => o.isMesh);
      const bar = boxOf(shaft);
      lowest = Math.min(lowest, bar.min.y);
      for (const box of boxes) {
        if (!rails.includes(box)) note("shaft", apart(bar, box));
        for (const end of [...collars, ...viewer.barbellPlates.children]) note("collars and plates", apart(boxOf(end), box));
      }
    }
    // The safeties sit just under the lowest bar, close enough to catch it.
    for (const rail of rails) {
      const gap = lowest - rail.max.y;
      assert.ok(gap > 0.015 && gap < 0.04, "safety height " + gap);
      note("lowest bar to safety", gap);
    }
    if (process.env.RACK_LOG) console.log(id, Object.fromEntries(Object.entries(least).map(([k, v]) => [k, +(v * 1000).toFixed(1)])));
    assert.ok(least.body > 0.02, "body " + least.body);
    assert.ok(least.feet > 0.05, "feet " + least.feet);
    assert.ok(least.shaft > 0.02, "shaft " + least.shaft);
    assert.ok(least["collars and plates"] > 0.02, "collars " + least["collars and plates"]);
    if (bench.length) assert.ok(least.bench > 0.02, "bench " + least.bench);
  });
}
