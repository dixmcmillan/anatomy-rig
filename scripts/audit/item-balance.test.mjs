import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, slipReader } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Every key, frame and half frame. `off` is how far the centre of mass is
// outside the skin on the floor. Held items are ignored. All sizes are mm.
async function* poses(id) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const mass = massReader(clip.scene), com = new Vector3();
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3()).multiplyScalar(1000);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const base = skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p);
    yield { t, off: outsideHull(base, mass(com))*1000, groups: skin.groups, bone, end: t === entry.duration_s };
  }
}

// Net travel of a part while it stays on the floor.
function planted() {
  const readers = {};
  return part => {
    const slip = (readers[part.name] ??= slipReader(part.points, p => p.y)).read();
    return { low: slip.low*1000, slip: slip.slip*1000 };
  };
}

test("the single-leg carry keeps the hips over the standing foot", async () => {
  const floor = planted();
  for await (const { t, off, groups, bone } of poses("banded-single-leg-carry-hip-thrust")) {
    const at = " at " + t + " s", { low, slip } = floor(groups.foot_R);
    assert.equal(off, 0, off + " off balance" + at);
    assert.ok(Math.abs(bone("pelvis").x - bone("hindfoot_R").x) < 20, "hips beside the foot" + at);
    assert.ok(Math.abs(low) < 2 && slip < 1, "right foot moves" + at);
    assert.ok(groups.foot_L.low > 0.03, "left foot touches down" + at);
  }
});

test("the kneeling roll-up rests its shins, feet and low hands and stays balanced", async () => {
  const floor = planted();
  let highest = 0;
  for await (const { t, off, groups, bone, end } of poses("kneeling-downdog-roll-up")) {
    const at = " at " + t + " s";
    assert.equal(off, 0, off + " off balance" + at);
    for (const side of ["L", "R"]) {
      for (const part of [groups["shin_" + side], groups["foot_" + side]]) {
        const { low, slip } = floor(part);
        assert.ok(Math.abs(low) < 2 && slip < 3, part.name + " " + low + " up, moved " + slip + at);
      }
      // The hands carry weight until the hips have moved back over the shins.
      const hand = groups["hand_" + side].low*1000;
      assert.ok(hand > -2, "hand in the floor" + at);
      if (t <= 0.45 || end) assert.ok(hand < 2, "hand " + hand + " up" + at);
    }
    if (t <= 0.45) {
      const { slip } = floor(groups.hand_L);
      assert.ok(slip < 3, "hand slides " + slip + at);
    }
    highest = Math.max(highest, bone("head").y);
  }
  assert.ok(highest > 1000, "never comes up tall");
});
