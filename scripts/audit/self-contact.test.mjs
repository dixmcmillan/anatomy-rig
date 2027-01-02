import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Quaternion, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { scan } from "./arm-depth.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

async function clip(id) {
  const entry = entries.find(m => m.id === id);
  const { mesh, scene, mixer, action } = await loadClip(entry);
  const skin = skinReader(mesh);
  const points = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  function* frames() {
    for (const [t] of timeline(entry)) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
      yield t;
    }
  }
  return { groups: skin.groups, vertices: skin.vertices, mesh, points, scene, frames };
}

// Signed vertex-to-triangle distance for the contact patch, in millimetres.
// Positive distances beyond 2 mm are irrelevant to a touch. Keep every
// vertex inside the target box so deeper crossings still fail.
function gap(points, target) {
  const bounds = target.box.clone().expandByScalar(0.002);
  const probes = points.filter(p => bounds.containsPoint(p)).map(p => ({ p, distance: Infinity }));
  const face = new Box3(), triangle = new Triangle(), closest = new Vector3(), normal = new Vector3();
  for (const vertices of target.faces) {
    face.setFromPoints(vertices);
    triangle.set(...vertices);
    triangle.getNormal(normal);
    for (const probe of probes) {
      const { p, distance } = probe;
      if (face.distanceToPoint(p) >= Math.abs(distance)) continue;
      triangle.closestPointToPoint(p, closest);
      const d = p.distanceTo(closest);
      if (d < Math.abs(distance)) probe.distance = closest.sub(p).dot(normal) > 0 ? -d : d;
    }
  }
  return 1000 * Math.min(...probes.map(v => v.distance));
}

test("both hands keep the bell and clear the inner thighs through the backswing", async () => {
  const id = "kettlebell-swing";
  const { peaks } = await scanMotion(id);
  const { groups, frames } = await clip(id);
  for (const side of ["L", "R"]) {
    const hand = "hand_" + side;
    assert.equal(peaks["body:" + hand + "/shin_" + side].value, 0);
    assert.ok(peaks["grip:kettlebell0/" + hand].value < 2, side + " grip");
    assert.ok(peaks["support:foot_" + side].value < 3, side + " sole");
  }
  for (const t of frames()) {
    for (const side of ["L", "R"]) {
      const hand = groups["hand_" + side];
      assert.ok(gap(hand.points, groups["shin_" + side]) > 1, `${side} thigh clearance at ${t} s`);
      if (t === 0 || t === 1.8) assert.ok(hand.low < 0.6, side + " backswing");
      if (t === 0.9) assert.ok(hand.low > 1.3, side + " float");
    }
  }
});

test("the bridge stacks the forefeet without losing the forearm and knee support", async () => {
  const { groups, points, scene, frames } = await clip("kneeling-side-bridge");
  const left = points(/^(midfoot|forefoot|toe.*)_L$/);
  const right = points(/^(midfoot|forefoot|toe.*)_R$/);
  const pelvis = scene.getObjectByName("pelvis");
  let start;
  for (const t of frames()) {
    const stack = Math.min(gap(left, groups.foot_R), gap(right, groups.foot_L));
    assert.ok(Math.abs(stack) < 2, `forefeet at ${t} s, ${stack} mm`);
    for (const part of [groups.elbow_R, groups.shin_R, groups.foot_R])
      assert.ok(Math.abs(part.low) < 0.003, `${part.name} support at ${t} s`);
    const height = pelvis.getWorldPosition(new Vector3()).y;
    start ??= height;
    if (t >= 1.5 && t <= 4) assert.ok(height - start > 0.06, "hip lift");
  }
});

// Blocks hold the head in side lying, so nothing on the lower arm may reach
// it. The sleeper clip works that arm in the air in front of the face.
for (const id of [
  "pilates-side-kick-front-and-back",
  "side-lying-adduction-extension",
  "side-lying-bent-knee-abduction",
  "side-lying-clamshell",
  "side-lying-external-rotation",
  "side-lying-hip-capsular-car",
  "side-lying-hip-internal-rotation",
  "side-lying-hip-ir-isometric",
  "side-lying-lateral-leg-raise",
  "side-lying-open-book",
  "side-lying-sciatic-knee-glide",
  "side-lying-shoulder-clock",
  "side-supported-hip-extension-adduction",
  "side-supported-hip-flexion",
  "sleeper-shoulder-ir-pails-rails",
]) test(id + " keeps the lower arm on the floor and out of the head", async () => {
  const { groups, points, frames } = await clip(id);
  const { head, arm_R, elbow_R, hand_R } = groups;
  const forearm = points(/^forearm(_twist)?_R$/);
  for (const t of frames()) {
    for (const part of [arm_R, elbow_R, hand_R]) {
      assert.equal(insideCount(part, head), 0, `${part.name} inside head at ${t} s`);
      assert.equal(insideCount(head, part), 0, `head inside ${part.name} at ${t} s`);
      assert.ok(part.low > -0.002, `${part.name} below floor at ${t} s`);
    }
    assert.ok(gap(forearm, head) > 2, `forearm clearance at ${t} s`);
    const down = id.startsWith("sleeper") ? [elbow_R] : [elbow_R, hand_R];
    for (const part of down)
      assert.ok(Math.abs(part.low) < 0.004, `${part.name} support at ${t} s, ${part.low * 1000} mm`);
  }
});

// The hip spans two regions, so test against the whole body except that arm.
for (const [id, sides, start, end] of [
  ["kickstand-hip-hinge", ["L", "R"], 0, 6.133],
  ["seated-shin-grab-stretch", ["L"], 1.2, 2.6],
  ["kickstand-ball-squeeze-hinge", ["R"], 0, 6.133],
  ["kickstand-dumbbell-hinge", ["R"], 0, 6.133],
  ["wall-reach-hip-hinge", ["L", "R"], 0, 6],
  ["kneeling-side-bridge", ["L"], 0, 5.5],
  ["standing-lumbar-extension", ["L", "R"], 0, 5],
  ["side-lying-adduction-extension", ["L"], 0, 4.4],
  ["side-lying-bent-knee-abduction", ["L"], 0, 3.8],
  ["side-lying-clamshell", ["L"], 0, 5],
  ["side-lying-hip-capsular-car", ["L"], 0, 6.3],
  ["side-lying-hip-internal-rotation", ["L"], 0, 3.8],
  ["side-lying-hip-ir-isometric", ["L"], 0, 5.6],
  ["side-lying-lateral-leg-raise", ["L"], 0, 3.8],
  ["side-lying-sciatic-knee-glide", ["L"], 0, 4],
  ["side-supported-hip-extension-adduction", ["L"], 0, 5.6],
  ["side-supported-hip-flexion", ["L"], 0, 5.6],
]) {
  test(id + " rests the hand on the hip without sinking in", async () => {
    const { vertices, mesh, frames } = await clip(id);
    const index = mesh.geometry.index.array;
    const hands = sides.map(side => {
      const arm = new RegExp("^(arm|elbow|hand)_" + side);
      const body = [];
      for (let i = 0; i < index.length; i += 3) {
        const face = [0, 1, 2].map(j => vertices[index[i + j]]);
        if (!face.some(v => arm.test(v.group.name))) body.push(face.map(v => v.p));
      }
      const skin = vertices.filter(v => v.group.name === "hand_" + side);
      return {
        side, body, all: skin.map(v => v.p),
        palm: skin.filter(v => /^(hand|palm_pinky)_/.test(v.bone)).map(v => v.p),
        fingers: skin.filter(v => /^(index|middle|ring|pinky)_/.test(v.bone)).map(v => v.p),
      };
    });
    const near = new Box3(), face = new Box3();
    let frame = 0;
    for (const t of frames()) {
      if (frame++ % 4) continue;
      for (const { side, body, all, palm, fingers } of hands) {
        near.setFromPoints(all).expandByScalar(0.03);
        const target = { box: near, faces: body.filter(points => face.setFromPoints(points).intersectsBox(near)) };
        // Resting skin overlaps by a few millimetres. A sunk hand buries hundreds of vertices.
        const hand = new Box3().setFromPoints(all);
        const buried = insideCount({ points: all, box: hand }, { box: near, faces: body });
        assert.ok(buried < 40, `${buried} vertices of the ${side} hand buried at ${t} s`);
        if (t < start || t > end) continue;
        assert.ok(gap(palm, target) < 2.5, `${side} palm off the hip at ${t} s`);
        assert.ok(gap(fingers, target) < 2.5, `${side} fingers off the hip at ${t} s`);
      }
    }
  });
}

// One hand guides, stops or rests on the other arm. List the spans where the
// palm side of the left hand must touch that arm, or the named region.
for (const [id, holds, support] of [
  ["cross-body-shoulder-adduction-pails-rails", [[0, 10]]],
  ["single-hip-step-bridge", [[0, 5.2]]],
  ["wrist-deviation-lift-offs", [[0, 0], [3.5, 3.5], [7, 7]]],
  ["sleeper-shoulder-ir-pails-rails", [[0, 10]]],
  ["wrist-flexion-pails-rails", [[0, 10]]],
  ["wrist-extension-passive-range-hold", [[0, 1.5], [7, 7]]],
  ["forearm-pronation-pails-rails", [[0, 10]]],
  ["single-knee-to-chest", [[0, 5]], "shin_R"],
  ["forearm-supination-pails-rails", [[0, 10]]],
]) test(id + " keeps each hand and forearm out of the other arm", async () => {
  const { groups, vertices, mesh, frames } = await clip(id);
  const index = mesh.geometry.index.array;
  const arms = ["L", "R"].map(side => {
    const own = new RegExp("^(upper_arm|forearm|hand|palm|thumb|index|middle|ring|pinky).*_" + side + "$");
    const skin = vertices.filter(v => own.test(v.bone));
    const faces = [];
    for (let i = 0; i < index.length; i += 3) {
      const face = [0, 1, 2].map(j => vertices[index[i + j]]);
      if (face.every(v => own.test(v.bone))) faces.push(face.map(v => v.p));
    }
    return {
      side, faces, box: new Box3(),
      all: skin.map(v => v.p),
      probes: skin.filter(v => !v.bone.startsWith("upper_arm")).map(v => v.p),
    };
  });
  const { normal } = mesh.geometry.attributes;
  // In the bind pose the left palm faces the body, toward -X.
  const palm = vertices.filter(v => v.group.name === "hand_L" && normal.getX(v.i) < -0.4).map(v => v.p);
  const near = new Box3(), face = new Box3();
  let frame = 0, last;
  for (const t of frames()) {
    if (frame++ % 4) continue;
    // Skip the still frames of a hold.
    const pose = arms.map(arm => arm.probes[0].toArray() + "," + arm.probes.at(-1).toArray()).join();
    if (pose === last) continue;
    last = pose;
    for (const arm of arms) arm.box.setFromPoints(arm.all);
    for (const [arm, other] of [arms, arms.toReversed()]) {
      const enclosed = [];
      insideCount({ points: arm.probes, box: arm.box }, other, p => enclosed.push(p));
      const depth = enclosed.length ? -gap(enclosed, other) : 0;
      assert.ok(depth < 5, `${arm.side} hand or forearm ${depth} mm into the other arm at ${t} s`);
    }
    if (!holds.some(([start, end]) => t >= start && t <= end)) continue;
    const target = groups[support] ?? arms[1];
    near.setFromPoints(palm).expandByScalar(0.002);
    const faces = target.faces.filter(points => face.setFromPoints(points).intersectsBox(near));
    assert.ok(gap(palm, { box: target.box, faces }) < 2, `left hand lost contact at ${t} s`);
  }
});

for (const id of [
  "tibial-internal-rotation-pails-rails",
  "tibial-external-rotation-pails-rails",
  "seated-hip-ir-liftoff",
  "seated-hip-adduction-abduction",
  "shin-box-switch",
  "supine-lumbar-rolls",
]) test(id + " keeps both arms on or outside the skin", async () => {
  const entry = entries.find(m => m.id === id);
  const { source, target, mm, t } = await scan(entry, { times: timeline(entry).map(([t]) => t) });
  assert.ok(mm < 5, `${source} ${mm} mm inside ${target} at ${t} s`);
});

// These arms rest or swing beside the trunk, so include the upper arm below
// the armpit as well. Count the mid-arm too: without it the swing could sink
// 29 mm there before failing.
for (const id of [
  "suspension-single-arm-lat-pull",
  "one-arm-kettlebell-swing",
  "banded-horizontal-abduction-rails",
  "split-stance-lateral-band-row",
  "standing-banded-shoulder-distraction",
  "bench-braced-side-bend",
  "inferior-shoulder-self-mobilization",
  "behind-back-shoulder-ir-lift-off",
  "worlds-greatest-stretch",
  "side-lying-shoulder-clock",
  "shoulder-car",
  "brush-knee",
  "part-the-wild-horses-mane",
]) test(id + " keeps both arms out of the trunk and legs", async () => {
  const entry = entries.find(m => m.id === id);
  const { source, target, mm, t } = await scan(entry, { distalTrunk: true, midArm: true, times: timeline(entry).map(([t]) => t) });
  // The raised pressing arm in brush-knee folds the skin at the front of the armpit.
  const limit = id === "brush-knee" ? 10 : 5;
  assert.ok(mm < limit, `${source} ${mm} mm inside ${target} at ${t} s`);
});

test("the shoulder clock keeps the top fingertips resting in one place on the floor", async () => {
  const { groups, scene, frames } = await clip("side-lying-shoulder-clock");
  const wrist = () => scene.getObjectByName("hand_L").getWorldPosition(new Vector3());
  let start;
  for (const t of frames()) {
    start ??= wrist();
    assert.ok(Math.abs(groups.hand_L.low) < 0.007, `fingertips ${groups.hand_L.low * 1000} mm from the floor at ${t} s`);
    assert.ok(wrist().distanceTo(start) < 0.04, `hand moved at ${t} s`);
  }
});

test("the lunge drops and lifts the elbow inside the lead leg, touching the instep", async () => {
  const { groups, points, scene, frames } = await clip("worlds-greatest-stretch");
  const joint = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const tip = points(/^(forearm|upper_arm_twist)_L$/);
  for (const t of frames()) {
    // The left side is +X. The elbow must not swing around the outside of the knee.
    if (t <= 3.05)
      assert.ok(joint("shin_L").x - joint("forearm_L").x > 0.04, `elbow outside the lead leg at ${t} s`);
    if (t >= 1.4 && t <= 2.4) assert.ok(gap(tip, groups.foot_L) < 2, `elbow off the instep at ${t} s`);
  }
});

test("the lunge starts and ends with the left palm on the floor and never under it", async () => {
  const { points, frames } = await clip("worlds-greatest-stretch");
  const hand = points(/^(hand|palm_pinky|thumb_\d+|index_\d+|middle_\d+|ring_\d+|pinky_\d+)_L$/);
  for (const t of frames()) {
    const low = 1000 * Math.min(...hand.map(p => p.y));
    assert.ok(low > -1, `left hand ${low} mm under the floor at ${t} s`);
    if (t === 0 || t === 6.4) assert.ok(low < 1, `left hand ${low} mm off the floor at ${t} s`);
    if (t >= 0.8 && t <= 5.6) assert.ok(low > 30, `left hand only ${low} mm up at ${t} s`);
  }
});

test("the lift-off starts with the back of the hand on the low back", async () => {
  const { groups, points, frames } = await clip("behind-back-shoulder-ir-lift-off");
  const hand = points(/^(hand|palm.*)_R$/);
  for (const t of frames()) {
    const d = gap(hand, groups.trunk);
    if (t === 0 || t === 5) assert.ok(d < 2, `hand off the back at ${t} s`);
    if (t >= 1.5 && t <= 3) assert.equal(d, Infinity, `hand still on the back at ${t} s`);
  }
});

for (const side of ["internal", "external"]) {
  const id = `tibial-${side}-rotation-pails-rails`;
  test(id + " keeps the guiding palm and fingers on the turning shin", async () => {
    const { groups, points, frames } = await clip(id);
    const palm = points(/^(hand|palm_pinky)_R$/), fingers = points(/^(index|middle)_03_R$/);
    for (const t of frames()) {
      for (const [name, part] of Object.entries({ palm, fingers })) {
        const d = gap(part, groups.shin_R);
        assert.ok(d < 2, `${name} ${d} mm off the shin at ${t} s`);
      }
    }
  });
}

// The free left hand hung 35 mm above the floor beside the thigh.
for (const side of ["internal", "external"]) {
  const id = `tibial-${side}-rotation-pails-rails`;
  test(id + " rests the free left hand on the left thigh", async () => {
    const { groups, points, frames } = await clip(id);
    const heel = points(/^hand_L$/), fingers = points(/^(middle|ring)_03_L$/);
    // The thigh's skin is split between the seat and the knee groups.
    const thigh = [groups.sit_bones, groups.shin_L];
    const against = part => Math.min(...thigh.map(target => gap(part, target)));
    for (const t of frames()) {
      for (const [name, part] of Object.entries({ heel, fingers })) {
        const d = against(part);
        assert.ok(Math.abs(d) < 3, `${name} of the hand ${d} mm from the thigh at ${t} s`);
      }
      const deepest = against(groups.hand_L.points);
      assert.ok(deepest > -2, `hand ${-deepest} mm inside the thigh at ${t} s`);
    }
  });
}

test("the supine sciatic glide keeps the left heel down while the right knee moves", async () => {
  const { groups, points, frames } = await clip("supine-sciatic-knee-glide");
  const heel = points(/^hindfoot_L$/);
  for (const t of frames()) {
    assert.ok(Math.abs(Math.min(...heel.map(p => p.y))) < 0.002, `left heel at ${t} s`);
    for (const part of [groups.head, groups.hand_L, groups.hand_R])
      assert.ok(Math.abs(part.low) < 0.002, `${part.name} support at ${t} s`);
  }
});

test("the forehead rests on the left hand while the loaded arm sweeps clear", async () => {
  const { groups, points, frames } = await clip("weighted-prone-shoulder-hover");
  const { hand_L, head, hand_R, elbow_R } = groups;
  const palm = points(/^hand_L$/), thumb = points(/^thumb.*_L$/);
  for (const t of frames()) {
    assert.equal(insideCount(hand_L, head), 0, `buried hand at ${t} s`);
    assert.ok(gap(thumb, head) > -1, `thumb clearance at ${t} s`);
    assert.ok(Math.abs(gap(palm, head)) < 2 && Math.abs(hand_L.low) < 0.002, `forehead support at ${t} s`);
    for (const part of [hand_R, elbow_R])
      assert.ok(!part.box.intersectsBox(head.box) && !part.box.intersectsBox(hand_L.box), `sweep at ${t} s`);
  }
});

for (const [movement, degrees] of [["lateral-flexion", 14], ["rotation", 24]]) {
  const id = "seated-cervical-" + movement + "-pails-rails";
  test(id + " keeps two fingertips on the temple through the hold and return", async () => {
    const { groups, points, scene, frames } = await clip(id);
    const index = points(/^index_03_R$/), middle = points(/^middle_03_R$/);
    const skull = scene.getObjectByName("head");
    const initial = new Quaternion(), current = new Quaternion();
    for (const t of frames()) {
      assert.equal(insideCount(groups.hand_R, groups.head), 0, `buried hand at ${t} s`);
      for (const finger of [index, middle])
        assert.ok(Math.abs(gap(finger, groups.head)) < 2, `fingertip contact at ${t} s`);
      if (t === 0) skull.getWorldQuaternion(initial);
      if (t >= 2 && t <= 8) {
        const angle = initial.angleTo(skull.getWorldQuaternion(current)) * 180 / Math.PI;
        assert.ok(Math.abs(angle - degrees) < 0.1, `head range at ${t} s`);
      }
    }
  });
}
