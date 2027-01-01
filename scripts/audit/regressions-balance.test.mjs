import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, slipReader, supportSkin, surfaceDistance } from "./drift.mjs";
import { freeWeightReader } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const mm = x => (x*1000).toFixed(1) + " mm";

// World metres, +X to the figure's left, +Z forward.
async function play(id, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const ready = check(entry, clip, skin);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    ready({ t, at, where: id + " at " + t.toFixed(3) + " s" });
  }
}

test("suspension-leg-swing stands over its planted foot under the anchor", async t => {
  let beside = 0, clear = Infinity, sway = 0;
  await play("suspension-leg-swing", (entry, clip, skin) => {
    const mass = massReader(clip.scene), com = new Vector3(), all = skin.vertices.map(v => v.p);
    const slip = slipReader(skin.groups.foot_L.points, p => p.y);
    return ({ at, where }) => {
      // The straps steady the figure. Only the standing foot holds it up.
      beside = Math.max(beside, outsideHull(supportSkin(all, [], []).base, mass(com)));
      assert.ok(Math.abs(skin.groups.foot_L.low) < 0.003 && slip.read().slip < 0.003, where + " standing foot");
      clear = Math.min(clear, skin.groups.foot_R.low);
      sway = Math.max(sway, Math.abs(at("pelvis").x));
    };
  });
  t.diagnostic("weight beside the foot " + mm(beside) + ", free foot clears " + mm(clear) + ", pelvis off centre " + mm(sway));
  assert.ok(beside < 0.005, "weight sits " + mm(beside) + " beside the standing foot");
  assert.ok(clear > 0.01, "free foot passes " + mm(clear) + " above the floor");
  assert.ok(sway < 0.005, "pelvis drifts " + mm(sway) + " from under the anchor");
});

test("kettlebell-windmill-to-block rests the fingertips on the block through the hold", async t => {
  const touch = [Infinity, -Infinity];
  let deepest = 0, high = 0;
  await play("kettlebell-windmill-to-block", (entry, clip, skin) => {
    const onBlock = surfaceDistance(entry.apparatus.find(a => a.kind === "yoga_block"));
    const hand = skin.groups.hand_L.points, all = skin.vertices.map(v => v.p);
    return ({ t, where }) => {
      const gap = Math.min(...hand.map(onBlock));
      deepest = Math.max(deepest, -Math.min(...all.map(onBlock)));
      high = Math.max(high, gap);
      if (t < 2.83 || t > 3.51) return;
      touch[0] = Math.min(touch[0], gap);
      touch[1] = Math.max(touch[1], gap);
      assert.ok(gap > -0.001 && gap < 0.003, where + " fingertips are " + mm(gap) + " from the block");
    };
  });
  t.diagnostic("fingertips " + touch.map(mm).join(" to ") + " from the block, deepest skin " + mm(deepest));
  assert.ok(deepest < 0.001, "skin sinks " + mm(deepest) + " into the block");
  assert.ok(high > 0.4, "the hand starts and ends away from the block");
});

const original = "bulgarian-split-squat";
for (const [id, count] of [["bulgarian-split-squat-one-dumbbell", 1], ["bulgarian-split-squat-two-dumbbells", 2]])
  test(id + " hangs " + count + " dumbbell" + (count > 1 ? "s" : "") + " clear of the body and bench on the same squat", async t => {
    const bare = await loadClip(motions.find(m => m.id === original));
    const body = ["pelvis", "spine_thoracic_upper", "head", "shin_L", "shin_R", "hindfoot_L", "hindfoot_R"];
    let near = Infinity, swing = 0;
    await play(id, (entry, clip, skin) => {
      const crossing = dumbbellIntersection(clip.mesh, skin), read = freeWeightReader(entry, clip);
      const { position_m: [x, y, z], size_m: [w, d, h] } = entry.apparatus[0];
      const bench = new Box3().setFromCenterAndSize(new Vector3(x, z + h/2, -y), new Vector3(w, h, d));
      const rest = skin.vertices.filter(v => !/^(hand|palm|thumb|index|middle|ring|pinky|forearm)/.test(v.bone)).map(v => v.p);
      return ({ t, at, where }) => {
        bare.action.time = t;
        bare.mixer.update(0);
        bare.scene.updateMatrixWorld(true);
        for (const name of body) {
          const moved = at(name).distanceTo(bare.scene.getObjectByName(name).getWorldPosition(new Vector3()));
          assert.ok(moved < 0.001, where + " " + name + " is " + mm(moved) + " from the unloaded squat");
        }
        const loads = read();
        assert.equal(loads.length, count);
        for (const { pieces, hands: [side] } of loads) {
          const shapes = pieces.map(convex), hand = skin.groups["hand_" + side];
          assert.equal(crossing(shapes, hand), null, where + " " + side + " dumbbell through skin");
          for (const shape of shapes) {
            assert.ok(shape.bounds.min.y > 0.1 && !shape.bounds.intersectsBox(bench), where + " " + side + " dumbbell");
            near = Math.min(near, shape.distance(rest));
          }
          for (const digit of ["thumb", "index", "middle", "ring", "pinky"]) {
            const points = skin.vertices.filter(v => v.bone.startsWith(digit) && v.bone.endsWith(side)).map(v => v.p);
            assert.ok(Math.abs(shapes[0].distance(points)) < 0.004, where + " " + side + " grip");
          }
          // A hanging weight stays under its shoulder from the side.
          swing = Math.max(swing, Math.abs(at("hand_" + side).z - at("upper_arm_" + side).z));
        }
      };
    });
    t.diagnostic("nearest to the body " + mm(near) + ", hand ahead of or behind its shoulder " + mm(swing));
    assert.ok(near > 0.03, "dumbbell passes " + mm(near) + " from the body");
    assert.ok(swing < 0.02, "loaded hand swings " + mm(swing) + " from under its shoulder");
  });
