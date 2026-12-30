import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { freeWeightReader } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const position = obj => obj.getWorldPosition(new Vector3());

async function sample(id, check) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const bone = name => position(clip.scene.getObjectByName(name));
  function bend(side) {
    const shoulder = bone("upper_arm_" + side);
    const elbow = bone("forearm_" + side);
    const wrist = bone("hand_" + side);
    return wrist.sub(elbow).angleTo(elbow.sub(shoulder)) * 180 / Math.PI;
  }
  const weights = entry.accessories && freeWeightReader(entry, clip);
  const crossing = weights && dumbbellIntersection(clip.mesh, skin);
  const thighs = skin.vertices.filter(v => v.bone.startsWith("thigh")).map(v => v.p);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const centers = {};
    for (const { pieces, hands: [side] } of weights?.() ?? []) {
      assert.equal(pieces.length, 5);
      const shapes = pieces.map(convex);
      const hand = skin.groups["hand_" + side];
      for (const shape of shapes)
        assert.ok(shape.distance(thighs, false, 0.005) > 0.004, side + " thigh clearance at " + t);
      assert.equal(crossing(shapes, hand), null, side + " dumbbell at " + t);
      assert.ok(shapes[0].distance(hand.points) < 0.002, side + " grip at " + t);
      centers[side] = position(pieces[0]);
    }
    check({ entry, t, bone, bend, centers, g: skin.groups, vertices: skin.vertices });
  }
}

for (const id of ["seated-external-rotation-curl", "zero-curl-external-rotation"]) {
  test(id + " clears both thighs through the turn and seam", async () => {
    const top = {};
    await sample(id, ({ t, centers, g }) => {
      for (const s of ["L", "R"]) {
        assert.ok(Math.abs(g["foot_" + s].low) < 0.002);
        const p = centers[s];
        if (t === 1.2) top[s] = p;
        if (t === 2.7) assert.ok(Math.abs(p.x) > Math.abs(top[s].x) + 0.15);
        if (t === 5.6) assert.ok(p.y < top[s].y - 0.2);
      }
    });
  });
}

for (const id of ["dumbbell-arm-bar-roll", "supine-serratus-punch"]) {
  test(id + " reaches without losing floor support", async () => {
    const roll = id === "dumbbell-arm-bar-roll";
    let start;
    await sample(id, ({ t, bone, bend, centers, g }) => {
      for (const part of [g.head, g.trunk, g.sit_bones, g.foot_L, g.foot_R])
        assert.ok(Math.abs(part.low) < 0.004, part.name + " at " + t);
      const left = bone("upper_arm_L"), right = bone("upper_arm_R");
      start ??= { left, right, weight: centers.R };
      assert.ok(bend("R") < 13);
      if (roll) {
        const p = centers.R;
        assert.ok(Math.hypot(p.x - right.x, p.z - right.z) < 0.012, "off shoulder at " + t);
        assert.ok(Math.hypot(p.x - start.weight.x, p.z - start.weight.z) < 0.015);
        if (t >= 1.4 && t <= 2) {
          assert.ok(left.y < start.left.y - 0.015 && right.y > start.right.y + 0.08);
          assert.ok(p.y > start.weight.y + 0.08);
        }
      } else if (t === 2) {
        assert.ok(left.y > start.left.y + 0.05 && right.y > start.right.y + 0.05);
        assert.ok(bend("L") < 10);
      }
    });
  });
}

for (const id of ["one-arm-kneeling-scapular-push-up", "quadruped-scapular-push-up"]) {
  test(id + " lifts the chest over long arms and planted palms", async () => {
    const one = id.startsWith("one-arm");
    const wrists = {};
    const contacts = {};
    let start;
    await sample(id, ({ entry, t, bone, bend, g, vertices }) => {
      const chest = bone("spine_thoracic_upper").y;
      start ??= chest;
      if (t === 2) assert.ok(chest > start + 0.055);
      for (const s of ["L", "R"]) {
        assert.ok(Math.abs(g["shin_" + s].low) < 0.002);
        if (one && s === "R") {
          assert.ok(bend(s) > 120 && g.hand_R.low > 0.2);
          assert.equal(insideCount(g.elbow_R, g.trunk), 0);
          continue;
        }
        const wrist = bone("hand_" + s);
        wrists[s] ??= wrist;
        assert.ok(wrist.distanceTo(wrists[s]) < 0.001);
        assert.ok(bend(s) < 16, s + " elbow at " + t);
        const hand = g["hand_" + s];
        const pad = entry.apparatus?.[0];
        // A low fingertip alone can hide a floating palm.
        contacts[s] ??= [/^(hand|palm)/, /^thumb/, /^(index|middle|ring|pinky)/].map(
          part => vertices.filter(v => v.group === hand && part.test(v.bone)).map(v => v.p));
        for (const points of contacts[s]) {
          const gap = Math.min(...points.map(p => p.y)) - (pad?.size_m[2] ?? 0);
          assert.ok(gap >= -0.0001 && gap < 0.001, s + " hand gap " + gap + " at " + t);
        }
        if (one) {
          const [x, z] = pad.position_m, [w, d] = pad.size_m;
          for (const p of hand.points)
            assert.ok(Math.abs(p.x - x) < w / 2 && Math.abs(p.z + z) < d / 2);
        }
      }
    });
  });
}

test("supported rotation keeps the elbow on the pad through the reset", async () => {
  let start;
  await sample("bench-external-rotation-eccentric", ({ entry, t, bone, g }) => {
    const pad = entry.apparatus.find(a => a.id === "support");
    const [x, z, y] = pad.position_m, [w, d, h] = pad.size_m;
    const elbow = bone("forearm_R");
    start ??= elbow;
    assert.ok(elbow.distanceTo(start) < 0.006);
    const overPad = g.elbow_R.points.filter(p => Math.abs(p.x - x) < w / 2 && Math.abs(p.z + z) < d / 2);
    const gap = Math.min(...overPad.map(p => p.y)) - y - h;
    assert.ok(gap >= -0.0001 && gap < 0.003, "elbow gap " + gap + " at " + t);
  });
});
