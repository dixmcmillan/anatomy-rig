import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, slipReader } from "./drift.mjs";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Only the forefoot is left to stand on once the heel is up, so the weight has
// to be over it at every key, frame and half frame. Held weights are ignored.
for (const [id, feet] of Object.entries({
  "bent-knee-single-leg-heel-lowering": ["R"], "single-leg-calf-isometric": ["R"], "supported-kettlebell-calf-raise": ["R"],
  "bent-knee-soleus-raise": ["L", "R"], "dumbbell-calf-raise": ["L", "R"], "footwork-toe-articulation": ["L", "R"],
})) {
  test(id + " keeps the weight over the part of the foot that is down", async () => {
    const entry = motions.find(m => m.id === id);
    const clip = await loadClip(entry), skin = skinReader(clip.mesh), mass = massReader(clip.scene), com = new Vector3();
    const planted = feet.map(s => skin.groups["foot_" + s]);
    const slips = planted.map(foot => slipReader(foot.points, p => p.y));
    const viewer = equipment(entry, clip);
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const step = viewer.apparatusGroup.children[0]?.children[0], box = step && convex(step);
    for (const [t] of timeline(entry)) {
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      mass(com);
      const off = outsideHull(skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p), com);
      assert.equal(off, 0, off*1000 + " mm off balance at " + t);
      for (const slip of slips) {
        const { slip: moved, low } = slip.read();
        // Doming the arch draws the toes back 7 mm by itself.
        assert.ok(moved < (id.startsWith("footwork") ? 0.01 : 0.007), moved*1000 + " mm slide at " + t);
        assert.ok(Math.abs(low) < 0.005, low*1000 + " mm off the floor at " + t);
      }
      if (box) assert.ok(box.distance(planted[0].points) > 0.01, "standing foot near the step at " + t);
    }
  });
}
