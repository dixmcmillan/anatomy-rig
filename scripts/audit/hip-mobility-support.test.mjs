import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

async function sample(id) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const points = name => skin.vertices.filter(v => v.bone === name).map(v => v.p);
  function* frames() {
    for (const [t] of timeline(entry)) {
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      yield t;
    }
  }
  return { entry, clip, groups: skin.groups, bone, points, frames };
}

const lowest = points => points.reduce((a, b) => a.y < b.y ? a : b);

for (const id of ["long-sitting-hip-rotations", "seated-hip-adduction-abduction", "seated-hip-ir-er"]) {
  test(id + " braces on both hands and the left heel while the right foot stays free", async () => {
    const { entry, clip, groups, points, bone, frames } = await sample(id);
    let pad;
    if (id !== "long-sitting-hip-rotations") {
      const viewer = equipment(entry, clip);
      viewer.updateProps();
      viewer.propGroup.updateMatrixWorld(true);
      pad = new Box3().setFromObject(viewer.apparatusGroup.children[0].children[0]);
    }
    const top = pad?.max.y ?? 0;
    const heel = points("hindfoot_L");
    const fingers = ["L", "R"].flatMap(side => (pad ? ["middle", "ring"] : ["index", "middle"])
      .map(digit => points(digit + "_03_" + side)));
    let contacts, knee;
    for (const t of frames()) {
      // Track the same fingertips. A finger below the top but outside the
      // cushion cannot brace the body, even if it touches the vertical edge.
      contacts ??= fingers.map(tip => {
        const p = lowest(tip);
        return { p, start: p.clone() };
      });
      for (const { p, start } of contacts) {
        assert.ok(Math.abs(p.y - top) < 0.003, "finger height at " + t);
        if (pad) assert.ok(p.x > pad.min.x && p.x < pad.max.x && p.z > pad.min.z && p.z < pad.max.z,
          "finger off bench at " + t);
        assert.ok(p.distanceTo(start) < 0.004, "hand moved at " + t);
      }
      for (const hand of [groups.hand_L, groups.hand_R]) {
        assert.ok(hand.low > top - 0.003, "hand below support at " + t);
        assert.equal(insideCount(hand, groups.sit_bones), 0, "hand inside hip at " + t);
      }
      assert.ok(Math.abs(groups.sit_bones.low - top) < 0.003, "seat at " + t);
      assert.ok(Math.abs(lowest(heel).y) < 0.003 && groups.foot_R.low > 0.14, "feet at " + t);
      const right = bone("shin_R");
      knee ??= right;
      if (id === "seated-hip-adduction-abduction") {
        if (t === 1.6) assert.ok(right.x > knee.x + 0.08, "draw in");
        if (t === 4.3) assert.ok(right.x < knee.x - 0.14, "open");
      } else {
        assert.ok(right.distanceTo(knee) < 0.003, "steady knee at " + t);
        const reach = bone("hindfoot_R").x - knee.x;
        if (t === (pad ? 1.6 : 1.5)) assert.ok(reach > 0.18, "inward swing");
        if (t === (pad ? 4.3 : 4.4)) assert.ok(reach < -0.18, "outward swing");
      }
    }
  });
}

test("side-lying rotation keeps the lower leg and hip down under a steady left knee", async () => {
  const { groups, points, bone, frames } = await sample("side-lying-hip-internal-rotation");
  const shin = points("shin_R");
  let knee, ankle;
  for (const t of frames()) {
    for (const part of [groups.arm_R, groups.elbow_R, groups.foot_R])
      assert.ok(Math.abs(part.low) < 0.003, part.name + " support at " + t);
    // The trunk slopes down from the shoulder, so the hip settles a little higher.
    assert.ok(groups.sit_bones.low < 0.0125, "hip at " + t);
    assert.ok(Math.abs(lowest(shin).y) < 0.003, "lower shin at " + t);
    const upper = bone("shin_L"), lower = bone("shin_R");
    knee ??= upper;
    assert.ok(upper.distanceTo(knee) < 0.001, "upper knee moved at " + t);
    assert.ok(upper.y > lower.y && Math.hypot(upper.x - lower.x, upper.z - lower.z) < 0.005,
      "knees unstacked at " + t);
    assert.equal(insideCount(groups.shin_L, groups.shin_R) + insideCount(groups.shin_R, groups.shin_L), 0,
      "legs cross at " + t);
    const y = bone("hindfoot_L").y;
    ankle ??= y;
    if (t >= 1.4 && t <= 2) assert.ok(y - ankle > 0.28, "left ankle lift at " + t);
    if (t === 3.8) assert.ok(Math.abs(y - ankle) < 0.001, "return");
  }
});
