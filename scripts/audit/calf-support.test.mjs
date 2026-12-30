import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

async function sample(id, check) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const viewer = equipment(entry, clip);
  const crossing = dumbbellIntersection(clip.mesh, skin);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    check({ t, entry, bone, viewer, crossing, groups: skin.groups });
  }
}

test("seated calf raise carries each dumbbell above its moving knee without cutting the thigh", async () => {
  await sample("alternating-loaded-seated-calf-raise", ({ t, bone, viewer, crossing, groups }) => {
    const weights = viewer.accessoryBindings.find(b => b.spec.kind === "dumbbell").objs;
    for (const [i, side] of ["L", "R"].entries()) {
      const pieces = weights[i].children.map(convex);
      const hand = groups["hand_" + side];
      const at = side + " at " + t;
      assert.equal(crossing(pieces, hand), null, "dumbbell through skin " + at);
      assert.ok(pieces[0].distance(hand.points) < 0.002, "grip " + at);
      const delta = weights[i].getWorldPosition(new Vector3()).sub(bone("shin_" + side));
      assert.ok(Math.hypot(delta.x, delta.z) < 0.02, "over knee " + at);
      assert.ok(pieces[1].distance(groups["shin_" + side].points) < 0.012, "near thigh " + at);
      assert.ok(Math.abs(groups["foot_" + side].low) < 0.003, "foot " + at);
    }
  });
});

test("supported calf raise keeps the left sole on the step while the right heel rises", async () => {
  let start, pelvis, heel;
  await sample("supported-kettlebell-calf-raise", ({ t, entry, bone, groups }) => {
    const { position_m: [x, y, z], size_m: [w, d, h] } = entry.apparatus[0];
    const { low, box } = groups.foot_L;
    assert.ok(Math.abs(low - z - h) < 0.002, "step contact at " + t);
    assert.ok(box.min.x > x - w / 2 && box.max.x < x + w / 2 &&
      box.min.z > -y - d / 2 && box.max.z < -y + d / 2, "inside step at " + t);
    start ??= bone("hindfoot_L");
    assert.ok(start.distanceTo(bone("hindfoot_L")) < 0.004, "sliding at " + t);
    assert.ok(Math.abs(groups.foot_R.low) < 0.002, "stance at " + t);
    pelvis ??= bone("pelvis").y;
    heel ??= bone("hindfoot_R").y;
    if (t >= 1.3 && t <= 2) {
      assert.ok(bone("hindfoot_R").y - heel > 0.04, "heel rise at " + t);
      assert.ok(bone("pelvis").y - pelvis > 0.035, "body rise at " + t);
    }
  });
});
