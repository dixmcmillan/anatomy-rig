import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, slipReader, supportSkin, surfaceDistance } from "./drift.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const TOUCH = 0.006, mm = x => (x*1000).toFixed(1) + " mm";

// World metres, +X to the figure's left, +Z forward.
async function play(id, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [t, half] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    check({ t, half, skin, at, scene: clip.scene, where: id + " at " + t.toFixed(3) + " s" });
  }
}

// Skin that touches the floor may not travel sideways. Returns the worst slip of any plant.
function plants(points) {
  const flat = points.map(() => new Vector3()), reader = slipReader(flat, (_, i) => points[i].y);
  let down = false, worst = 0;
  return () => {
    points.forEach((p, i) => flat[i].set(p.x, 0, p.z));
    const touching = Math.min(...points.map(p => p.y)) < TOUCH;
    if (!touching) { down = false; return worst; }
    if (!down) reader.reset();
    down = true;
    return worst = Math.max(worst, reader.read().slip);
  };
}

for (const [id, hovers] of [["bird-dog", true], ["quadruped-leg-extension", true], ["quadruped-knee-to-elbow", false]])
  test(id + " carries the left knee clear of the floor", async t => {
    let home, lowest = Infinity, tilt = 0, slip;
    await play(id, ({ t, skin, at, where }) => {
      const { low, points } = skin.groups.shin_L, knee = at("shin_L");
      home ??= knee;
      slip ??= plants(points);
      assert.ok(slip() < 0.001, where + " drags " + mm(slip()));
      assert.ok(low > TOUCH, where + " touches, " + mm(low));
      // It starts and ends in a low hover, so only judge it away from there.
      if (!hovers || Math.hypot(knee.x-home.x, knee.z-home.z) > 0.02) lowest = Math.min(lowest, low);
      tilt = Math.max(tilt, Math.abs(at("thigh_L").y - at("thigh_R").y));
      assert.ok(Math.abs(skin.groups.shin_R.low) < 0.003, where + " planted knee");
      // The chest must not follow the hips as they make room for the knee.
      if (id === "quadruped-leg-extension") assert.ok(Math.abs(at("upper_arm_L").y - at("upper_arm_R").y) < 0.005, where + " shoulders level");
    });
    t.diagnostic("lowest on the way " + mm(lowest) + ", one hip higher by " + mm(tilt));
    assert.ok(lowest > 0.015, "passes " + mm(lowest) + " above the floor");
    assert.ok(tilt < 0.03, "hips tilt " + mm(tilt));
  });

test("hip-hinge-reverse-lunge lifts the right foot, taps and sets it down without a slide", async t => {
  let slip, landed = [], tap;
  await play("hip-hinge-reverse-lunge", ({ t, skin, at, where }) => {
    const foot = skin.groups.foot_R;
    slip ??= plants(foot.points);
    assert.ok(slip() < 0.003, where + " slides " + mm(slip()));
    assert.ok(foot.low > -0.001, where + " underground");
    if (foot.low < 0.002) landed.push(t);
    if (t >= 1.8 && t <= 2.4) {
      tap ??= at("toe_1_02_R");
      assert.ok(foot.low < 0.002 && at("toe_1_02_R").distanceTo(tap) < 0.001, where + " holds the tap");
    }
    // Flat all the way down, so neither end of the sole scrapes.
    if (t > 4.1) assert.ok(Math.abs(skin.vertices.filter(v => v.bone === "hindfoot_R").reduce((n, v) => Math.min(n, v.p.y), 1) - foot.low) < 0.006, where + " lands flat");
  });
  t.diagnostic("slide " + mm(slip()));
  assert.ok(landed[0] === 0 && landed.at(-1) === 4.2 && landed.some(t => t > 1.7 && t < 2.5));
});

// How far the calf sits inside the thigh, or the thigh inside the calf, in metres.
// The skin over the knee folds into itself at any bend, so only skin that the
// shin or the thigh moves alone is probed, against the whole of the other part.
function calfInThigh(scene, skin, side) {
  const { skinIndex, skinWeight } = scene.getObjectByName("AnatomyFigure").geometry.attributes;
  const bones = scene.getObjectByName("AnatomyFigure").skeleton.bones.map(b => b.name);
  const shin = ["shin_" + side], thigh = ["thigh_" + side, "thigh_twist_" + side];
  const share = (i, names) => [0, 1, 2, 3].reduce((sum, k) =>
    sum + (names.includes(bones[skinIndex.getComponent(i, k)]) ? skinWeight.getComponent(i, k) : 0), 0);
  const part = (names, least) => {
    const own = skin.vertices.filter(v => share(v.i, names) >= least).map(v => v.p), set = new Set(own);
    const all = Object.values(skin.groups).flatMap(g => g.faces);
    return { points: own, faces: all.filter(f => f.every(p => set.has(p))), box: new Box3() };
  };
  const pairs = [[part(shin, 0.99), part(thigh, 0.5)], [part(thigh, 0.99), part(shin, 0.5)]];
  const face = new Triangle(), closest = new Vector3();
  return () => {
    let deepest = 0;
    for (const [probe, solid] of pairs) {
      probe.box.setFromPoints(probe.points);
      solid.box.setFromPoints(solid.points);
      insideCount(probe, solid, p => deepest = Math.max(deepest, Math.min(...solid.faces.map(f =>
        face.set(...f).closestPointToPoint(p, closest).distanceTo(p)))));
    }
    return deepest;
  };
}

test("half-kneeling-hamstring-curl kneels on a block over its base while the heel curls", async t => {
  const id = "half-kneeling-hamstring-curl";
  const onBlock = surfaceDistance(motions.find(m => m.id === id).apparatus.find(a => a.kind === "yoga_block"));
  const knee = [Infinity, -Infinity], heel = [], fold = [], com = new Vector3();
  let start, front, slip, slipped, mass, beside = 0, overlap;
  await play(id, ({ skin, at, scene, where }) => {
    overlap ??= calfInThigh(scene, skin, "R");
    fold.push(overlap());
    const { points } = skin.groups.shin_R, gap = Math.min(...points.map(onBlock));
    knee[0] = Math.min(knee[0], gap);
    knee[1] = Math.max(knee[1], gap);
    assert.ok(Math.abs(gap) < 0.003, where + " knee is " + mm(gap) + " from the block");
    slip ??= slipReader(points, onBlock);
    slipped = slip.read().slip;
    start ??= at("pelvis");
    front ??= at("hindfoot_L");
    assert.ok(at("hindfoot_L").distanceTo(front) < 0.001 && Math.abs(skin.groups.foot_L.low) < 0.003, where + " front foot");
    assert.ok(start.distanceTo(at("pelvis")) < 0.012, where + " hips stay put");
    heel.push(skin.groups.foot_R.low);
    // The knee and the front foot hold the weight. The pole is left out.
    mass ??= massReader(scene);
    const { base } = supportSkin(skin.vertices.map(v => v.p), [onBlock], []);
    beside = Math.max(beside, outsideHull(base, mass(com)));
  });
  t.diagnostic("knee " + knee.map(mm).join(" to ") + ", slide " + mm(slipped) + ", weight beside its base " + mm(beside));
  t.diagnostic("calf in thigh " + mm(fold[0]) + " at the start, " + mm(Math.max(...fold)) + " at most, foot " + mm(Math.min(...heel)) + " to " + mm(Math.max(...heel)) + " up");
  assert.ok(slipped < 0.003, "knee slides " + mm(slipped));
  assert.ok(beside < 0.01, "weight sits " + mm(beside) + " beside the knee and front foot");
  assert.ok(Math.min(...heel) > 0.02 && Math.max(...heel) > 0.15, "the lower leg still curls");
  // Pressed together like a bent knee, not one passing through the other. It read 56 mm at 140°.
  assert.ok(Math.max(...fold) < 0.032, "calf sits " + mm(Math.max(...fold)) + " inside the thigh");
  for (const { t: at, dofs } of JSON.parse(readFileSync("motions/" + id + ".json")).keyframes) {
    // The block makes room for a foot that is neither pointed nor pulled up.
    assert.ok(dofs.ankle_dorsiflexion_R >= 0 && dofs.ankle_dorsiflexion_R <= 10, "rear ankle at " + at + " s");
    // The skin behind the knee is shaped for bends up to 120°. Past that the calf sinks into the thigh.
    assert.ok(dofs.knee_flexion_R <= 120, "rear knee at " + at + " s");
  }
});

test("seated-shin-grab-stretch keeps the left elbow on one path as the hand changes contact", async t => {
  const path = [];
  await play("seated-shin-grab-stretch", ({ t, half, at }) => {
    if (half !== null && half % 2 === 0 && t > 6.79) path.push([t, at("forearm_L")]);
  });
  const step = (i, j) => path[i][1].distanceTo(path[j][1]);
  const steps = path.slice(1).map((_, i) => step(i, i+1));
  t.diagnostic("largest step in one frame " + mm(Math.max(...steps)));
  steps.forEach((s, i) => {
    assert.ok(s < 0.02, mm(s) + " in one frame at " + path[i+1][0].toFixed(3) + " s");
    if (i) assert.ok(Math.abs(s - steps[i-1]) < 0.006, "changes speed at " + path[i][0].toFixed(3) + " s");
  });
});
