import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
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
  const points = {};
  for (const { bone, p } of skin.vertices) (points[bone] ??= []).push(p);
  const crossing = entry.accessories?.some(a => a.kind === "dumbbell") && dumbbellIntersection(clip.mesh, skin);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    check({ t, entry, bone, viewer, crossing, points, groups: skin.groups });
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

const low = points => Math.min(...points.map(p => p.y));
const benchTop = viewer => new Box3().setFromObject(viewer.apparatusGroup.children[0].children[0]);

test("rear foot press keeps fingertips on the bench and releases the trailing toes", async () => {
  const starts = new Map();
  await sample("rear-foot-plantarflexion-press", ({ t, viewer, groups, points }) => {
    const top = benchTop(viewer);
    for (const side of ["L", "R"]) {
      assert.ok(groups["hand_" + side].low >= top.max.y - 0.002, "hand through bench at " + t);
      for (const finger of ["middle", "ring"]) {
        const tip = points[finger + "_03_" + side];
        const p = tip.reduce((a, b) => a.y < b.y ? a : b);
        if (!t) starts.set(p, p.clone());
        assert.ok(p.x > top.min.x && p.x < top.max.x && p.z > top.min.z && p.z < top.max.z &&
          Math.abs(p.y - top.max.y) < 0.002, finger + " " + side + " off bench at " + t);
      }
    }
    for (const [p, start] of starts)
      assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.005, "fingertip drift at " + t);
    assert.ok(Math.abs(groups.foot_L.low) < 0.002, "stance at " + t);
    assert.ok(groups.foot_R.low > -0.001 && low(points.hindfoot_R) > 0.09, "trailing foot at " + t);
    if (t >= 1.6 && t <= 3.4) assert.ok(low(points.toe_2_02_R) < 0.001, "toe press at " + t);
    if (t === 0 || t === 4.9) assert.ok(groups.foot_R.low > 0.035, "toe release at " + t);
  });
});

// Integrate horizontal motion of the same skin points near the bottom at
// both ends of each half frame. A rolling heel can change its lowest point.
function heelTravel() {
  let previous, bottom, distance = 0;
  return heel => {
    const y = low(heel);
    if (previous) {
      let x = 0, z = 0, count = 0;
      for (const [i, p] of heel.entries()) {
        const q = previous[i];
        if (p.y - y > 0.001 || q.y - bottom > 0.001) continue;
        x += p.x - q.x;
        z += p.z - q.z;
        count++;
      }
      assert.ok(count, "no shared heel points");
      distance += Math.hypot(x, z) / count;
    }
    previous = heel.map(p => p.clone());
    bottom = y;
    return distance;
  };
}

test("seated tibialis raise rolls over both heels without sliding the feet", async () => {
  const travel = { L: heelTravel(), R: heelTravel() };
  await sample("seated-tibialis-raise", ({ t, viewer, groups, points }) => {
    assert.ok(Math.abs(groups.sit_bones.low - benchTop(viewer).max.y) < 0.002, "seat at " + t);
    for (const side of ["L", "R"]) {
      const heel = points["hindfoot_" + side];
      assert.ok(Math.abs(low(heel)) < 0.002, side + " heel at " + t);
      assert.ok(travel[side](heel) < 0.005, side + " heel slip at " + t);
      const toes = [1, 2, 3, 4, 5].flatMap(n => points["toe_" + n + "_02_" + side]);
      if (t >= 1.5 && t <= 2.5) assert.ok(low(toes) > 0.045, side + " toe lift at " + t);
      if (t === 0 || t === 4) assert.ok(Math.abs(low(toes)) < 0.002, side + " reset at " + t);
    }
  });
});

// The forefoot bone's own vertices miss the sole. Follow plantar skin
// selected once in the flat starting pose, relative to the right ankle.
function sole(foot, ankle) {
  const patch = (near, far, left, right) => foot.points.filter(p =>
    p.y < 0.018 && p.z - ankle.z > near && p.z - ankle.z < far &&
    p.x - ankle.x > left && p.x - ankle.x < right);
  return {
    inner: patch(0.075, 0.13, 0.01, 0.05),
    outer: patch(0.065, 0.13, -0.05, -0.01),
    arch: patch(0.025, 0.065, 0.01, 0.05),
  };
}

for (const id of ["seated-short-foot", "isometric-hallux-press"]) {
  test(id + " keeps the heel and ball down as the arch rises", async () => {
    const seated = id === "seated-short-foot";
    let patches, start;
    await sample(id, ({ t, entry, bone, viewer, groups, points }) => {
      if (seated) assert.ok(Math.abs(groups.sit_bones.low - benchTop(viewer).max.y) < 0.002, "seat at " + t);
      assert.ok(Math.abs(groups.foot_L.low) < 0.002, "left stance at " + t);
      patches ??= sole(groups.foot_R, bone("hindfoot_R"));
      const { inner, outer, arch } = patches;
      start ??= low(arch);
      for (const region of [points.hindfoot_R, inner, outer])
        assert.ok(Math.abs(low(region)) < 0.002, id + " sole at " + t);
      const hold = t >= entry.phases[1].t && t <= entry.phases[2].t;
      const pad = low(points.toe_1_02_R);
      if (hold) assert.ok(low(arch) - start > (seated ? 0.005 : 0.002), "arch at " + t);
      if (seated || hold) assert.ok(Math.abs(pad) < 0.0015, "big toe at " + t);
      if (!seated) {
        if (t === 0 || t === entry.duration_s) assert.ok(pad > 0.004, "big toe release at " + t);
        for (const n of [2, 3, 4, 5]) {
          const toe = points["toe_" + n + "_01_R"].concat(points["toe_" + n + "_02_R"]);
          assert.ok(Math.abs(low(toe)) < 0.0015, "toe " + n + " at " + t);
        }
      }
    });
  });
}

test("banded dorsiflexion keeps heel contact as the band lengthens", async context => {
  const travel = heelTravel();
  let rest;
  await sample("seated-banded-ankle-dorsiflexion", ({ t, points, groups, viewer }) => {
    const band = viewer.accessoryBindings[0].objs[1];
    rest ??= band.scale.y;
    assert.ok(Math.abs(groups.sit_bones.low) < 0.002, "seat at " + t);
    for (const heel of [points.hindfoot_R, points.hindfoot_L])
      assert.ok(Math.abs(low(heel)) < 0.002, "heel at " + t);
    const slip = travel(points.hindfoot_R);
    // Heel down is explicit. Whether to change the long sitting pose to
    // eliminate translation is still open, so report it without locking it in.
    if (t === 1.75) context.diagnostic("Right heel travel on lift (mm) " + (slip * 1000).toFixed(2));
    if (t >= 1.75 && t <= 2.5) assert.ok(band.scale.y - rest > 0.05, "band at " + t);
    if (t >= 4.75) assert.ok(Math.abs(band.scale.y - rest) < 0.001, "reset at " + t);
  });
});

test("the extended big toe meets the beveled support throughout the standing press", async () => {
  let padFaces;
  const box = new Box3();
  await sample("standing-hallux-press", ({ t, viewer, groups, points }) => {
    const block = viewer.apparatusGroup.children[0].children[0];
    const shell = convex(block);
    // The near contact lies between vertices. Bracket it by raising a
    // copy of the actual shell 0.25 mm and clipping the distal toe faces.
    const probe = block.clone();
    probe.matrixWorld.makeTranslation(0, 0.00025, 0).multiply(block.matrixWorld);
    const raised = convex(probe);
    if (!padFaces) {
      const pad = new Set(points.toe_1_02_R);
      padFaces = groups.foot_R.faces.filter(face => face.every(p => pad.has(p)));
    }
    const crosses = (shape, face) => shape.bounds.intersectsBox(box.setFromPoints(face)) &&
      shape.intersectsTriangle(face);
    assert.ok(!groups.foot_R.faces.some(face => crosses(shell, face)), "through block at " + t);
    assert.ok(padFaces.some(face => crosses(raised, face)), "off bevel at " + t);
  });
});
