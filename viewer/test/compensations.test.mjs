import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { RigSolver } from "../dist-lib/index.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { compensate, compensations } = await vite.ssrLoadModule("/src/compensations.ts");
await vite.close();

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const schema = read("schemas/rig-schema.json");
const limits = { ...schema.dofs, ...schema.macro_dofs, ...schema.ik_dofs };
const base = new URL("dist/base-figure.glb", root);

test("the change is absent at setup, whole from the moment to the release, and eased between", () => {
  const source = {
    duration_s: 4, keyframes: [0, 0.5, 1, 2, 3, 4].map(t => ({ t, dofs: { lumbar_flexion: 2 } })),
  };
  const before = structuredClone(source);
  const changed = compensate(source, { moment: 1, release: 2, changes: { lumbar_flexion: 10, neck_flexion: -4 } });
  assert.deepEqual(source, before);
  assert.deepEqual(changed.keyframes.map(k => k.dofs.lumbar_flexion), [2, 7, 12, 12, 7, 2]);
  assert.deepEqual(changed.keyframes.map(k => k.dofs.neck_flexion), [undefined, -2, -4, -4, -2, undefined]);
  const held = compensate(source, { moment: 1, release: 2, changes: { lumbar_flexion: [0, 1, 8, 8, 3, 0] }, kneeIn: { L: 10, R: -4 } });
  assert.deepEqual(held.keyframes.map(k => k.dofs.lumbar_flexion), [2, 3, 10, 10, 5, 2]);
  assert.deepEqual(held.keyframes.map(k => k.knee_in_deg.L), [0, 5, 10, 10, 5, 0]);
  assert.equal(held.keyframes[2].knee_in_deg.R, -4);
});

test("every example is a labelled draft that names a goal and a landmark in neutral words", () => {
  const banned = /\b(correct|incorrect|bad|fault|faulty|should|because|weak\w*|tight\w*|compensat\w*|due to|pain\w*|injur\w*|risk\w*|damage\w*|safe\w*|unsafe|patient|client|someone|syndrome)\b|—/i;
  assert.equal(new Set(compensations.map(e => e.clip)).size, compensations.length);
  for (const { clip, label, look, goal, close, marker, status } of compensations) {
    assert.equal(status, "draft", clip);
    assert.match(goal, /^The goal here is .+ B drifts from that\.$/, clip);
    assert.match(close, /differ.*enlarged illustration/, clip);
    assert.ok(label && look.startsWith("Look at the "), clip);
    assert.ok(schema.bones.some(bone => bone.name === marker.bone), clip);
    const text = [label, look, goal, close].join(" ").replace("not a picture of right and wrong", "");
    assert.doesNotMatch(text, banned, clip);
    assert.doesNotMatch(text, /\bwrong\b/i, clip);
  }
});

// How far the named part moves on B, in the direction its label gives.
const level = ({ a, b }) => b.hands.forEach((hand, j) =>
  assert.ok(Math.abs(hand.y - a.hands[j].y) < 0.06, `hand height ${hand.y - a.hands[j].y}`));
const shows = {
  "dumbbell-stiff-leg-deadlift": ({ a, b }) => {
    level({ a, b });
    assert.ok(b.bend - a.bend > 0.5, "the low back curves forward");
    assert.ok(b.pelvis.z > a.pelvis.z + 0.03, "the hips go back less");
  },
  "staggered-stance-arm-raise": ({ a, b }) => {
    level({ a, b });
    assert.ok(a.bend - b.bend > 0.35, "the low back arches");
  },
  "dumbbell-lateral-raise": ({ a, b }) => {
    level({ a, b });
    for (const i of [0, 1]) assert.ok(a.neck[i] - b.neck[i] > 0.04, "the shoulder nears the ear");
  },
  "forearm-plank": ({ a, b }) => assert.ok(a.pelvis.y - b.pelvis.y > 0.08, "the hips hang lower"),
  "glute-bridge": ({ a, b }) => {
    assert.ok(b.waist.y - a.waist.y > 0.025, "the low back lifts");
    assert.ok(Math.abs(b.pelvis.y - a.pelvis.y) < 0.01, "the hips stay about as high");
  },
  "single-arm-dumbbell-row": ({ a, b }) => {
    const twist = ({ shoulders: [l, r] }) => r.y - l.y;
    assert.ok(twist(b) - twist(a) > 0.1, "the chest turns toward the weight");
    assert.ok(b.elbows[1].y - a.elbows[1].y > 0.05, "the elbow ends higher");
  },
  "suitcase-carry": ({ a, b }) => {
    assert.ok(b.chest.x - a.chest.x > 0.05, "the chest tips toward the weight");
    const hang = ({ hands, shoulders }) => hands[0].x - shoulders[0].x;
    assert.ok(Math.abs(hang(b) - hang(a)) < 0.005, "the loaded arm hangs as it does in A");
  },
  "lateral-step-down": ({ a, b }) => {
    assert.ok(a.knees[0].x - b.knees[0].x > 0.05, "the standing knee moves in");
    assert.ok(Math.atan2(b.hips[0].x - b.knees[0].x, b.hips[0].y - b.knees[0].y) < 0.52, "inside the hip limit");
  },
  "single-leg-balance": ({ a, b }) => {
    assert.ok(b.hips[1].y - b.hips[0].y > 0.05, "the free side sits lower");
    assert.ok(Math.abs(b.chest.x - b.waist.x - a.chest.x + a.waist.x) < 0.03, "the chest stays upright");
  },
  "bodyweight-squat": ({ a, b }) => {
    const shift = name => b[name].x - a[name].x;
    assert.ok(shift("pelvis") > 0.1, "the hips move to one side");
    assert.ok(shift("chest") < 0.04 && shift("head") < 0.04, "the trunk and head stay near the midline");
    assert.ok(Math.abs(b.pelvis.y - a.pelvis.y) < 0.005, "the depth matches");
    b.knees.forEach((knee, i) => assert.ok(Math.abs(knee.x - b.contacts[i].x) < 0.03, "the knees stay over the feet"));
  },
};
// What stays put, and how closely in metres. Most examples keep both feet within 1 mm.
const feet = ["hindfoot_L", "hindfoot_R", "toe_1_02_L", "toe_1_02_R"];
const held = {
  "forearm-plank": [0.002, "forearm_L", "forearm_R", "hand_L", "hand_R", "toe_1_02_L", "toe_1_02_R"],
  "glute-bridge": [0.0025, ...feet, "neck_lower", "head"],
  "single-arm-dumbbell-row": [0.001, ...feet, "hand_L", "pelvis"],
  "suitcase-carry": [0.001, ...feet, "pelvis"],
  "lateral-step-down": [0.001, ...feet, "pelvis"],
  "single-leg-balance": [0.001, "hindfoot_R", "toe_1_02_R"],
};
const { scene } = existsSync(base)
  ? await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "") : {};
// The solver reads its rest pose on construction, so build it once, before any posing.
const solver = scene && new RigSolver(schema, scene);
for (const example of compensations) {
  test(`${example.clip}: ${example.label.toLowerCase()} while the contacts match`, {
    skip: !scene && "run make build to generate the base figure",
  }, () => {
    const source = read(`motions/${example.clip}.json`), changed = compensate(source, example);
    const [near, ...contacts] = held[example.clip] ?? [0.001, ...feet];
    for (const change of Object.values(example.changes)) {
      if (Array.isArray(change)) assert.equal(change.length, source.keyframes.length, "one value per key");
    }
    for (const { dofs } of changed.keyframes) {
      for (const dof of Object.keys(example.changes)) {
        const value = dofs[dof] ?? 0;
        assert.ok(value >= limits[dof].min_deg && value <= limits[dof].max_deg, `${dof} ${value}`);
      }
    }
    const point = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
    const sides = name => ["L", "R"].map(side => point(name + "_" + side));
    const pitch = (from, to) => { const v = point(to).sub(point(from)); return Math.atan2(v.z, v.y); };
    const anchors = new Map([source, changed].map(doc => [doc, solver.captureAnchors(doc)]));
    const pose = (doc, t) => {
      const { clampedDofs, minFloorZ } = solver.applyMotionAt(doc, anchors.get(doc), t);
      assert.deepEqual(clampedDofs, [], "limits at " + t);
      return {
        floor: minFloorZ, pelvis: point("pelvis"), hands: sides("hand"),
        contacts: contacts.map(point), shoulders: sides("upper_arm"), elbows: sides("forearm"),
        hips: sides("thigh"), knees: sides("shin"), head: point("head"), waist: point("spine_lumbar_upper"), chest: point("spine_thoracic_upper"),
        bend: pitch("spine_lumbar_upper", "spine_thoracic_mid") - pitch("pelvis", "spine_lumbar_upper"),
        neck: sides("upper_arm").map(shoulder => point("head").y - shoulder.y),
      };
    };
    for (let i = 0; i <= 20; i++) {
      const t = source.duration_s * i / 20;
      const a = pose(source, t), b = pose(changed, t);
      b.contacts.forEach((p, j) => assert.ok(p.distanceTo(a.contacts[j]) < near, `${contacts[j]} at ${t}: ${p.distanceTo(a.contacts[j])}`));
      assert.ok(Math.abs(a.floor - b.floor) < 0.001, "floor at " + t);
      if (i % 20 === 0) b.hands.forEach((hand, j) => assert.ok(hand.distanceTo(a.hands[j]) < 1e-6, "setup at " + t));
    }
    const a = pose(source, example.moment), b = pose(changed, example.moment);
    shows[example.clip]({ a, b });
  });
}
