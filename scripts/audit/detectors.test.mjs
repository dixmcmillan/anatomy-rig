import assert from "node:assert/strict";
import test from "node:test";
import { Box3, BoxGeometry, Group, Mesh, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { MovementViewer } from "../../viewer/dist-lib/index.js";
import { boxDistance, inspectDowel, propReader } from "./equipment.mjs";
import { insideCount } from "./geometry.mjs";
import { inventory } from "./inventory.mjs";
import { palmReader } from "./palms.mjs";
import { limits, measurements, sliding, timeline } from "./scan.mjs";
import { supportIntents } from "./support-intent.mjs";

test("an empty override releases the contact until the next plant", () => {
  const hand = { effector: "hand_L", surface: "bench", contact: "palm" };
  const phases = inventory({
    ground_contact: "both_feet", floor_pins: ["shin_L"], surface_pins: [hand],
    keyframes: [{ t: 0 }, { t: 1, floor_pins: [], surface_pins: [] }, { t: 2 }, { t: 3 }],
  });
  assert.deepEqual(phases[0].release, ["shin_L", "hand_L/bench/palm"]);
  assert.deepEqual(phases[1].acquire, phases[0].release);
  assert.deepEqual(phases[1].floor, []);
  assert.deepEqual(phases[1].surfaces, []);
  assert.deepEqual(phases[2].floor, ["shin_L"]);
  assert.deepEqual(phases[2].surfaces, [hand]);
});

test("half frames, off-grid keys, holds and the actual endpoint are retained", () => {
  const entry = { duration_s: 1, fps: 2, phases: [{ t: 0 }, { t: 0.21 }, { t: 0.5 }, { t: 1 }] };
  assert.deepEqual(timeline(entry), [[0,0],[0.21,null],[0.25,1],[0.5,2],[0.75,3],[1,4]]);
});

test("a fixed pivot, roll off the patch and release do not count as sliding", () => {
  const points = [0,1,2,3].map(i => new Vector3(i/100,0,0));
  const group = { points };
  sliding(group, 0, true);
  for (const p of points.slice(1)) p.z += 0.04;
  assert.equal(sliding(group, 0.2, true), 0);
  points[0].z += 0.04;
  assert.equal(sliding(group, 0.3, true), 0.04);
  for (const p of points.slice(1)) p.y = 0.02;
  assert.equal(sliding(group, 0.4, true), undefined);
  assert.equal(sliding(group, 0.5, false), undefined);
  for (const p of points) p.y = 0;
  assert.equal(sliding(group, 0.7, true), undefined);
  assert.equal(sliding(group, 0.9, true), 0);
});

// Synthetic skin, including a lower palm cup and a non-distal finger.
// Both sides touch by default, so the free hand is a negative control.
function palmScan(source, samples = [[0], [0.25]]) {
  source = { keyframes: [{ t: 0 }, { t: 1 }], ...source };
  const phases = inventory(source);
  const vertices = ["L", "R"].flatMap(side => {
    const group = { name: "hand_" + side };
    return ["hand", "palm_pinky", "index_03", "middle_02"].map(bone =>
      ({ group, bone: bone + "_" + side, p: new Vector3() }));
  });
  const palms = palmReader(source, phases, vertices);
  const readings = measurements("fixture");
  for (const [t, gap = 16, tip = 1, finger = 7] of samples) {
    const i = phases.findLastIndex(p => p.start <= t);
    for (const [j, v] of vertices.entries()) v.p.y = [20, gap, tip, finger][j % 4] / 1000;
    palms.sample(i, [], readings.at(t, i));
  }
  return readings.result().events;
}

test("a sustained fingertip plant retains the full interval, peak palm gap and supporting side", () => {
  const source = { floor_pins: ["hand_R"], description: "Brace on the right palm." };
  const events = palmScan(source, [[0, 16, -1], [0.125, 12], [0.25, 10]]);
  assert.deepEqual(events, [{
    kind: "palm", name: "hand_R", landmark: "index_03_R", start: 0, end: 0.25,
    value: 16, t: 0, phaseIndex: 0, intent: "palm specified", tipMm: -1,
  }]);
  assert.deepEqual(palmScan({ ground_contact: "hands_and_feet" }).map(e => e.name), ["hand_L", "hand_R"]);
  assert.match(palmScan({ floor_pins: ["hand_L"] })[0].intent, /unspecified/);
});

test("grounding, a lifted tip, other finger contact and a release break the interval", () => {
  const source = { floor_pins: ["hand_R"] };
  for (const middle of [[0.15, 0.4], [0.15, 16, 4], [0.15, 16, 0, 1]]) {
    assert.deepEqual(palmScan(source, [[0], [0.1], middle, [0.2], [0.3]]), []);
  }
  assert.deepEqual(palmScan({ ...source, keyframes: [
    { t: 0 }, { t: 0.1 }, { t: 0.2, floor_pins: [] }, { t: 0.3 }, { t: 0.4 },
  ] }, [[0], [0.1], [0.2], [0.3], [0.4]]), []);
});

test("a deliberate fingertip or fist plant, held prop and wall contact are excluded", () => {
  for (const spec of [
    { description: "Rest the right fingertips on the mat." },
    { description: "Balance on both fists." },
    { keyframes: [{ t: 0 }, { t: 1, dofs: { hand_fist_R: 90 } }] },
    { accessories: [{ kind: "dumbbell", attach: "hand_R" }] },
    { surface_pins: [{ effector: "hand_R", surface: "wall", contact: "palm" }] },
  ]) assert.deepEqual(palmScan({ floor_pins: ["hand_R"], ...spec }), []);
});

test("an unpinned brace needs a described support and one consistently extended wrist", () => {
  const dofs = { wrist_flexion_L: -80 };
  const source = { floor_pins: ["foot_R"], keyframes: [{ t: 0, dofs }, { t: 1, dofs }] };
  assert.deepEqual(palmScan(source), []);
  source.description = "Turn away from the supporting hand.";
  const [event] = palmScan(source);
  assert.equal(event.name, "hand_L");
  assert.match(event.intent, /inferred/);
  dofs.wrist_flexion_R = -80;
  assert.deepEqual(palmScan(source), []);
});

test("bench distance includes edges and distinguishes penetration from a gap", () => {
  const box = new Box3(new Vector3(-1,-1,-1), new Vector3(1,1,1));
  assert.equal(boxDistance(new Vector3(0,0.75,0), box), -0.25);
  assert.equal(boxDistance(new Vector3(0,1,0), box), 0);
  assert.equal(boxDistance(new Vector3(4,5,0), box), 5);
});

test("body overlap requires two outward faces and excludes grazing skin", () => {
  const point = x => new Vector3(x, 0, 0);
  const group = points => ({ points, box: new Box3().setFromPoints(points) });
  const source = group([point(0), point(0.9995), point(1.1)]);
  const face = x => [new Vector3(x, -1, -1), new Vector3(x, 1, -1), new Vector3(x, 0, 1)];
  const faces = [face(-1).reverse(), face(1)];
  const target = { ...group(faces.flat()), faces };
  assert.equal(insideCount(source, target), 1);
  faces[1].reverse();
  assert.equal(insideCount(source, target), 0);
  faces.pop();
  assert.equal(insideCount(source, target), 0);
});

// Run the production builders on a minimal skeleton. Move the skin probes
// independently of the bones so a broken attachment can't pass by construction.
function equipment({ apparatus = [], accessories = [] }, probes) {
  const scene = new Group();
  for (const sign of [1,-1]) {
    const bone = (name, y, z = 0, dx = 0) => {
      const joint = new Group();
      joint.name = name + (sign > 0 ? "_L" : "_R");
      joint.position.set(sign * 0.2 + dx, y, z);
      scene.add(joint);
    };
    bone("thigh", 1);
    bone("shin", 0.5);
    bone("forearm", 0.8);
    bone("hand", 1);
    bone("middle_01", 1.1);
    bone("index_01", 1.1, 0, 0.02);
    bone("pinky_01", 1.1, 0, -0.02);
    bone("toe_1_02", 0.01);
    bone("forefoot", 0.01);
  }
  const vertices = [], groups = {};
  for (const [name, [bone, ...points]] of Object.entries(probes)) {
    groups[name] = { name, points, box: new Box3() };
    for (const p of points) vertices.push({ p, bone });
  }
  const parts = Object.values(groups);
  const reader = propReader({ id: "test", prop: "none", apparatus, accessories }, { scene },
    { vertices, groups, parts });
  return (surfaces = []) => {
    for (const g of parts) g.box.setFromPoints(g.points);
    const result = {};
    reader.sample({ surfaces }, (kind, name, meters) => {
      const key = kind + ":" + name;
      result[key] = Math.max(result[key] ?? -Infinity, meters * 1000);
    });
    return { ...result, unknown: [...reader.unknown] };
  };
}

test("a named grip can slide or release, but misses beyond the cap and other poles cannot satisfy it", () => {
  const pole = { id: "stick", kind: "pole", position_m: [0,-0.4,0.1], size_m: [0.028,0.028,1.5] };
  const hand = new Vector3(0,1.3,0.416);
  const sample = equipment({ apparatus: [pole, { ...pole, id: "other", position_m: [0.5,-0.4,0.1] }] },
    { hand_R: ["hand_R", hand], trunk: ["spine_lumbar_lower", new Vector3(0,1,0.4)] });
  const pins = [{ surface: "stick", effector: "hand_R", contact: "grip" }];
  const key = "grip:stick/hand_R";
  assert.ok(sample(pins)[key] < 0, "inside the grip sleeve");
  hand.y = 0.6;
  assert.ok(sample(pins)[key] < limits.grip);
  hand.set(0,1.64,0.4);
  assert.ok(Math.abs(sample(pins)[key] - 40) < 0.01);
  assert.equal(sample()[key], undefined);
  hand.set(0.5,1.3,0.4);
  assert.ok(sample(pins)["surface:stick/hand_R"] > 470);
  assert.ok(sample()["shaft:stick"] > limits.shaft);
});

test("a rotated block needs support on the finite top, even when touching its side", () => {
  const hand = new Vector3(0,0.3,0.08);
  const sample = equipment({ apparatus: [
    { id: "pad", kind: "yoga_block", yaw_deg: 90, position_m: [0,0,0.1], size_m: [0.24,0.1,0.2] },
  ] }, { hand_L: ["hand_L", hand] });
  const pins = [{ effector: "hand_L", surface: "pad", contact: "palm" }];
  const key = "surface:pad/hand_L";
  assert.ok(sample(pins)[key] < 0.01);
  hand.set(0.05,0.2,0);
  assert.ok(sample(pins)[key] > 99);
  hand.set(0,0.2,0);
  assert.ok(Math.abs(sample()["box:pad"] - 50) < 0.01);
});

test("a between-knees block and a moving ball require both contacts, and record overlap separately", () => {
  const left = new Vector3(), right = new Vector3();
  for (const [kind, radius] of [["yoga_block",0.044], ["stability_ball",0.135]]) {
    const y = kind === "yoga_block" ? 0.57 : 0.5;
    const sample = equipment({ accessories: [{ kind, attach: "between_knees" }] },
      { shin_L: ["shin_L", left], shin_R: ["shin_R", right] });
    left.set(radius,y,0);
    right.set(-radius-0.06,y,0);
    const gaps = sample();
    assert.ok(Math.abs(gaps["attachment:" + kind + "0/shin_L"]) < 0.01);
    assert.ok(Math.abs(gaps["attachment:" + kind + "0/shin_R"] - 60) < 0.01);
    right.set(0,y,0);
    const k = kind === "yoga_block" ? "box" : "ball";
    assert.ok(sample()[k + ":" + kind + "0"] > limits[k]);
  }
});

test("one loose thigh arc or toe end is visible even with the other side touching", () => {
  const sample = equipment({ accessories: [
    { kind: "thigh_band", attach: "thighs" }, { kind: "resistance_band", attach: "between_toes" },
  ] }, {
    shin_L: ["thigh_twist_L", new Vector3(0.276,0.678,0)],
    shin_R: ["thigh_twist_R", new Vector3(0.276,0.678,0)],
    foot_L: ["toe_1_02_L", new Vector3(0.2,0.01,0)],
    foot_R: ["toe_1_02_R", new Vector3(-0.3,0.01,0)],
  });
  const result = sample();
  assert.ok(result["attachment:thigh_band0/thigh_L"] < limits.attachment);
  assert.ok(result["attachment:thigh_band0/thigh_R"] > limits.attachment);
  assert.ok(result["attachment:resistance_band1/toe_L"] < limits.attachment);
  assert.ok(result["attachment:resistance_band1/toe_R"] > limits.attachment);
  assert.ok(result.unknown.includes("solid:resistance_band1"));
});

test("both forefoot loops and both ends of their span are checked independently", () => {
  const sample = equipment({ accessories: [{ kind: "resistance_band", attach: "between_forefeet" }] }, {
    foot_L: ["forefoot_L", new Vector3(0.15,0.01,0)],
    foot_R: ["forefoot_R", new Vector3(-0.35,0.01,0)],
  });
  const r = sample();
  assert.ok(r["attachment:resistance_band0/foot_L"] < limits.attachment);
  assert.ok(r["attachment:resistance_band0/foot_R"] > limits.attachment);
  for (const side of ["L","R"]) assert.ok(r["attachment:resistance_band0/join_" + side] < limits.attachment);
});

test("the ankle cuff alone determines contact even when its direction arrow is closer", () => {
  const shin = new Vector3(-0.251,0.819,-0.031);
  const sample = equipment({ accessories: [{ kind: "ankle_weight", attach: "ankle_R" }] },
    { shin_R: ["shin_R", shin] });
  const key = "attachment:ankle_weight0/shin_R";
  assert.ok(sample()[key] < limits.attachment);
  shin.x = -0.305;
  assert.ok(sample()[key] > limits.attachment);
});

test("a hidden glide strap and a non-spherical ball remain unmeasured", () => {
  const sample = equipment({
    accessories: [{ kind: "resistance_band", attach: "ankle_glide_to_pole_R" }],
    apparatus: [{ kind: "stability_ball", id: "ball", size_m: [0.4,0.3,0.5] }],
  }, { foot_R: ["hindfoot_R", new Vector3()] });
  const r = sample([{ surface: "ball", effector: "foot_R" }]);
  for (const key of ["surface:ball/foot_R", "attachment:resistance_band0/foot_R", "attachment:resistance_band0/tie_b"]) {
    assert.equal(r[key], undefined);
    assert.ok(r.unknown.includes(key));
  }
});

test("support cues keep the named side, separate setup from travel and skip the loop endpoint", () => {
  const rows = supportIntents({
    ground_contact: "floor",
    teaching: { setup: "Start with your feet hip-width apart." },
    keyframes: [
      { t: 0, dofs: {}, cue: "Plant both feet. Don't load the left heel." },
      { t: 1, dofs: {}, cue: "Load the right foot while the left foot stays clear." },
      { t: 2, dofs: {}, cue: "Set the left heel down." },
      { t: 3, dofs: {}, cue: "Press through both heels." },
    ],
  });
  assert.deepEqual(rows.map(r => [r.source, r.part, r.start, r.end]), [
    ["cue", "foot_L", 0, 0], ["cue", "foot_R", 0, 0], ["cue", "foot_R", 1, 2],
  ]);
});

test("a side-specific release or heel rise does not erase the other plant", () => {
  const rows = supportIntents({
    floor_pins: ["foot_L", "foot_R"],
    keyframes: [
      { t: 0, dofs: {}, cue: "Both heels down." },
      { t: 1, dofs: { foot_roll_L: 30 }, cue: "Push through both feet." },
      { t: 2, dofs: {}, floor_pins: ["foot_L"] },
    ],
  });
  assert.deepEqual(rows.map(r => [r.part, r.skip]), [
    ["heel_L", "heel rise"], ["heel_R", undefined], ["foot_L", undefined], ["foot_R", "transfer"],
  ]);
});

test("an upper ankle requires a stable side and a single identified step", () => {
  const motion = {
    apparatus: [{ kind: "box", id: "step", size_m: [0.3, 0.5, 0.2] }],
    keyframes: [
      { t: 0, dofs: { pelvis_lateral_tilt: -90 }, cue: "Rest the upper ankle on the step." },
      { t: 1, dofs: { pelvis_lateral_tilt: -90 } },
    ],
  };
  assert.deepEqual(supportIntents(motion).map(r => [r.part, r.surface]), [["ankle_R", "step"]]);
  motion.keyframes[1].dofs.pelvis_lateral_tilt = 0;
  assert.deepEqual(supportIntents(motion), []);
});

test("a moving dowel measures each non-hand region once across its finite cylinders", () => {
  const viewer = Object.create(MovementViewer.prototype);
  viewer.currentMotion = { tags: ["padded-bar"] };
  const binding = viewer.createDowelBinding({ kind: "dowel" });
  const [root] = binding.objs;
  root.position.set(0.3, 1.2, -0.4);
  root.rotation.set(0.4, -0.7, 1.1);
  binding.shaftMesh.scale.x = 1.6;
  binding.capL.position.x = 0.8;
  binding.capR.position.x = -0.8;
  root.updateMatrixWorld(true);
  function probe(x, z = 0, name = "trunk") {
    const points = [root.localToWorld(new Vector3(x, 0, z))];
    const parts = [{ name, points, box: new Box3().setFromPoints(points) }];
    const hits = [], checked = new Set(), unknown = new Set();
    inspectDowel(binding, "dowel0", parts, checked, unknown, (...args) => hits.push(args));
    return { hits, checked, unknown };
  }
  for (const [x, z, part, mm] of [
    [0.806, 0.008, "capL", 6], [-0.806, 0, "capR", 6],
    [0, 0.03, "pad", 10.9], [0.4, 0, "shaft", 13.3], [0, 0, "pad", 40.65],
  ]) {
    const { hits, checked, unknown } = probe(x, z);
    assert.ok(checked.has("shaft:dowel0/" + part));
    assert.equal(unknown.size, 0);
    assert.equal(hits.length, 1);
    const [kind, key, depth, landmark] = hits[0];
    assert.deepEqual([kind, key, landmark], ["shaft", "dowel0/trunk", part]);
    assert.ok(Math.abs(depth * 1000 - mm) < 0.1);
  }
  assert.deepEqual(probe(0.813).hits, []);
  assert.deepEqual(probe(0.241, 0.03).hits, []);
  assert.deepEqual(probe(0, 0, "hand_L").hits, []);
  root.add(new Mesh(new BoxGeometry()));
  const partial = probe(0.4);
  assert.ok(partial.unknown.has("solid:dowel0"));
  assert.equal(partial.hits.length, 1);
});
