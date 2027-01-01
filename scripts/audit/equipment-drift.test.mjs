import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { solid } from "./solids.mjs";

const read = path => JSON.parse(readFileSync(path));
const { motions } = read("dist/motions/manifest.json");

// Pose the baked clip and the viewer's own equipment at every half frame.
async function visit(id, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry);
  const skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    check({ t, skin, viewer, bag: viewer.accessoryBindings?.[0]?.objs[0] });
  }
}
const spread = values => Math.max(...values) - Math.min(...values);

test("the scapular circle ball keeps its size with both palms on it", async () => {
  const sizes = [];
  await visit("standing-ball-scapular-cars", ({ t, skin, bag: ball }) => {
    const shell = solid(ball.children[0], "stability_ball");
    sizes.push(2000 * ball.scale.x);
    for (const side of ["L", "R"]) {
      const palm = skin.vertices.filter(v => v.bone === "hand_" + side).map(v => v.p);
      const gap = 1000 * shell.distance(palm);
      assert.ok(Math.abs(gap) < 3, `palm ${side} ${gap} mm from the ball at ${t} s`);
      // The fingers and thumb lie along the curve too.
      const deep = 1000 * shell.distance(skin.groups["hand_" + side].points);
      assert.ok(deep > -4, `hand ${side} ${-deep} mm inside the ball at ${t} s`);
    }
  });
  assert.ok(spread(sizes) < 1, `the diameter changes by ${spread(sizes)} mm`);
});
