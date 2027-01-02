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
  "kettlebell-goblet-squat": ({ a, b }) => {
    for (const i of [0, 1]) assert.ok(b.heels[i].y - a.heels[i].y > 0.035, "the heels come up");
    assert.ok(Math.abs(b.pelvis.z - a.pelvis.z) < 0.001, "the hips stay over the same spot");
  },
  "conventional-barbell-deadlift": ({ a, b }) => {
    assert.ok(a.bend - b.bend > 0.18, "the low back arches");
    assert.ok(a.chest.z - b.chest.z > 0.12, "the chest goes behind the hips");
    b.hands.forEach((hand, j) => assert.ok(Math.abs(hand.z - a.hands[j].z) < 0.003, "the bar stays as far forward"));
  },
  "half-kneeling-single-arm-dumbbell-press": ({ a, b }) => {
    assert.ok(a.bend - b.bend > 0.28, "the low back arches");
    const reach = ({ hands, shoulders }) => Math.atan2(hands[1].z - shoulders[1].z, hands[1].y - shoulders[1].y);
    assert.ok(Math.abs(reach(b) - reach(a)) < 0.03, "the arm points the same way");
  },
  "reverse-lunge": ({ a, b }) => {
    assert.ok(b.heels[0].y - a.heels[0].y > 0.035, "the front heel comes up");
    assert.ok(b.toes[1].distanceTo(a.toes[1]) < 0.003, "the back toes stay where they are");
  },
  "split-squat": ({ a, b }) => {
    assert.ok(a.knees[0].x - b.knees[0].x > 0.07, "the front knee moves in");
    assert.ok(b.pelvis.distanceTo(a.pelvis) < 0.001, "the hips stay where they are");
  },
  "forward-step-up": ({ a, b }) => {
    assert.ok(b.chest.z - a.chest.z > 0.15, "the chest stays ahead of the hips");
    assert.ok(b.knees[0].distanceTo(a.knees[0]) < 0.001, "the standing leg matches");
  },
  "standing-hip-abduction-hold": ({ a, b }) => {
    assert.ok(a.chest.x - b.chest.x > 0.08, "the chest tips toward the standing side");
    assert.ok(b.heels[0].y - a.heels[0].y > 0, "the lifted foot gets at least as high");
    assert.ok(b.knees[1].distanceTo(a.knees[1]) < 0.001, "the standing leg matches");
  },
  "push-up": ({ a, b }) => {
    assert.ok(a.head.y - b.head.y > 0.04, "the head hangs lower");
    assert.ok(b.chest.distanceTo(a.chest) < 0.001, "the chest is as high");
  },
  "bridge-march": ({ a, b }) => {
    assert.ok(a.hips[1].y - b.hips[1].y > 0.05, "the lifted side sinks");
    assert.ok(b.hips[0].distanceTo(a.hips[0]) < 0.004, "the planted side stays up");
  },
  "dumbbell-front-rack-carry": ({ a, b }) => {
    assert.ok(a.bend - b.bend > 0.18, "the low back arches");
    assert.ok(a.chest.z - b.chest.z > 0.08, "the chest sits behind the hips");
  },
  "single-leg-romanian-deadlift": ({ a, b }) => {
    const open = ({ hips: [l, r] }) => l.y - r.y;
    assert.ok(Math.abs(open(a)) < 0.005 && open(b) > 0.06, "the lifted side of the pelvis turns up");
    assert.ok(b.knees[1].distanceTo(a.knees[1]) < 0.002, "the standing leg matches");
    b.hands.forEach((hand, j) => assert.ok(Math.abs(hand.y - a.hands[j].y) < 0.01, "the hands stay as high"));
  },
  "farmers-walk": ({ a, b }) => {
    for (const i of [0, 1]) assert.ok(a.neck[i] - b.neck[i] > 0.04, "the shoulder nears the ear");
  },
  "two-handed-floor-to-waist-kettlebell-lift": ({ a, b }) => {
    assert.ok(b.pelvis.y - a.pelvis.y > 0.07, "the hips are higher");
    assert.ok(Math.abs(b.chest.y - a.chest.y) < 0.01, "the chest is no higher");
    assert.ok(Math.abs(b.pelvis.z - a.pelvis.z) < 0.01, "the hips stay over the same spot");
    b.hands.forEach((hand, j) => assert.ok(hand.distanceTo(a.hands[j]) < 0.005, "the weight is where A has it"));
  },
  "lateral-kickstand-squat": ({ a, b }) => {
    assert.ok(a.chest.x - b.chest.x > 0.08, "the chest tips over the bending leg");
    assert.ok(b.pelvis.distanceTo(a.pelvis) < 0.001, "the hips stay where they are");
    const hang = ({ hands, shoulders }, i) => hands[i].x - shoulders[i].x;
    for (const i of [0, 1]) assert.ok(Math.abs(hang(b, i) - hang(a, i)) < 0.005, "the arms hang as they do in A");
  },
  "standing-single-arm-anti-rotation-press": ({ a, b }) => {
    const facing = ({ hips: [l, r] }) => Math.atan2(l.z - r.z, l.x - r.x);
    assert.ok(Math.abs(facing(a)) < 0.03 && facing(b) - facing(a) > 0.28, "the pelvis turns toward the anchor");
    assert.ok(a.hands[1].x - b.hands[1].x > 0.15, "the pressing hand goes toward the anchor");
  },
  "high-plank-shoulder-taps": ({ a, b }) => {
    assert.ok(b.pelvis.y - a.pelvis.y > 0.1, "the hips sit higher");
    assert.ok(b.shoulders[0].distanceTo(a.shoulders[0]) < 0.02, "the shoulders stay about where they were");
  },
  "squat-jump-to-stick": ({ a, b }) => {
    assert.ok(a.knees[0].x - b.knees[0].x > 0.04 && b.knees[1].x - a.knees[1].x > 0.04, "both knees move in");
    assert.ok(b.knees[0].x - b.knees[1].x > 0.1, "the knees stay apart");
    assert.ok(b.pelvis.distanceTo(a.pelvis) < 0.001, "the hips stay where they are");
  },
  "pull-up": ({ a, b }) => {
    for (const i of [0, 1]) assert.ok(a.neck[i] - b.neck[i] > 0.04, "the shoulder stays near the ear");
    assert.ok(a.head.y - b.head.y > 0.04, "the head ends lower against the bar");
  },
  "dumbbell-bent-over-row": ({ a, b }) => {
    assert.ok(b.chest.y - a.chest.y > 0.09, "the chest rises");
    for (const i of [0, 1]) assert.ok(b.knees[i].distanceTo(a.knees[i]) < 0.001, "the legs match");
  },
  "wall-reach-hip-hinge": ({ a, b }) => {
    for (const i of [0, 1]) assert.ok(b.knees[i].z - a.knees[i].z > 0.1, "the knees travel forward");
    assert.ok(a.pelvis.y - b.pelvis.y > 0.07, "the hips sink");
    assert.ok(Math.abs(b.pelvis.z - a.pelvis.z) < 0.01, "the hips stay as far back");
    assert.ok(Math.abs(b.lean - a.lean) < 0.001, "the chest tips as far as in A");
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
  // A heel that lifts rolls over the ball of the foot, which carries the toe joints forward.
  "kettlebell-goblet-squat": [0.008, "toe_1_02_L", "toe_1_02_R"],
  "reverse-lunge": [0.008, "toe_1_02_L", "toe_1_02_R"],
  "half-kneeling-single-arm-dumbbell-press": [0.002, ...feet, "shin_R"],
  "split-squat": [0.001, ...feet, "pelvis"],
  "standing-hip-abduction-hold": [0.001, "hindfoot_R", "toe_1_02_R"],
  "push-up": [0.001, ...feet, "hand_L", "hand_R", "pelvis"],
  "bridge-march": [0.004, "hindfoot_L", "toe_1_02_L", "upper_arm_L", "upper_arm_R", "head"],
  "dumbbell-front-rack-carry": [0.001, ...feet, "pelvis"],
  "single-leg-romanian-deadlift": [0.001, "hindfoot_R", "toe_1_02_R"],
  "farmers-walk": [0.001, ...feet, "pelvis"],
  // Two straight legs cannot both reach the floor under a turned pelvis, so one foot rides 2 mm up.
  "standing-single-arm-anti-rotation-press": [0.0025, ...feet],
  "high-plank-shoulder-taps": [0.002, "toe_1_02_L", "toe_1_02_R", "hand_L", "hand_R"],
  "squat-jump-to-stick": [0.001, ...feet, "pelvis"],
  "pull-up": [0.001, "hand_L", "hand_R"],
};
// A hand is a contact only while it is down. Each tapping hand is off the floor between these times.
const lifted = { "high-plank-shoulder-taps": { hand_R: [0.5, 3], hand_L: [3.5, 6] } };
// A body that hangs from a bar has no floor under it, so its feet may end lower than in A.
const hangs = new Set(["pull-up"]);
// A lifted heel presses the ball of the foot under 1 mm into the floor.
const sinks = { "kettlebell-goblet-squat": 0.002, "reverse-lunge": 0.002 };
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
        floor: minFloorZ, low: solver.computeMinZ(), pelvis: point("pelvis"), hands: sides("hand"),
        heels: sides("hindfoot"), toes: sides("toe_1_02"),
        contacts: contacts.map(point), shoulders: sides("upper_arm"), elbows: sides("forearm"),
        hips: sides("thigh"), knees: sides("shin"), head: point("head"), waist: point("spine_lumbar_upper"), chest: point("spine_thoracic_upper"),
        bend: pitch("spine_lumbar_upper", "spine_thoracic_mid") - pitch("pelvis", "spine_lumbar_upper"),
        neck: sides("upper_arm").map(shoulder => point("head").y - shoulder.y),
        lean: pitch("pelvis", "spine_thoracic_upper"),
      };
    };
    for (let i = 0; i <= 20; i++) {
      const t = source.duration_s * i / 20;
      const a = pose(source, t), b = pose(changed, t);
      b.contacts.forEach((p, j) => {
        const [from, to] = lifted[example.clip]?.[contacts[j]] ?? [];
        if (t > from && t < to) return;
        assert.ok(p.distanceTo(a.contacts[j]) < near, `${contacts[j]} at ${t}: ${p.distanceTo(a.contacts[j])}`);
      });
      if (hangs.has(example.clip)) assert.ok(b.low > 0.1, `clear of the floor at ${t}: ${b.low}`);
      else {
        assert.ok(Math.abs(a.floor - b.floor) < (sinks[example.clip] ?? 0.001), "floor at " + t);
        assert.ok(b.low > a.low - 0.001, `no skin lower than in the original at ${t}: ${b.low - a.low}`);
      }
      if (i % 20 === 0) b.hands.forEach((hand, j) => assert.ok(hand.distanceTo(a.hands[j]) < 1e-6, "setup at " + t));
    }
    const a = pose(source, example.moment), b = pose(changed, example.moment);
    shows[example.clip]({ a, b });
  });
}
