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
const shows = {
  "dumbbell-stiff-leg-deadlift": ({ a, b }) => {
    assert.ok(b.bend - a.bend > 0.5, "the low back curves forward");
    assert.ok(b.pelvis.z > a.pelvis.z + 0.03, "the hips go back less");
  },
  "staggered-stance-arm-raise": ({ a, b }) => assert.ok(a.bend - b.bend > 0.35, "the low back arches"),
  "dumbbell-lateral-raise": ({ a, b }) => {
    for (const i of [0, 1]) assert.ok(a.neck[i] - b.neck[i] > 0.04, "the shoulder nears the ear");
  },
};
const { scene } = existsSync(base)
  ? await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "") : {};
// The solver reads its rest pose on construction, so build it once, before any posing.
const solver = scene && new RigSolver(schema, scene);
for (const example of compensations) {
  test(`${example.clip}: ${example.label.toLowerCase()} while the contacts and the hands match`, {
    skip: !scene && "run make build to generate the base figure",
  }, () => {
    const source = read(`motions/${example.clip}.json`), changed = compensate(source, example);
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
        feet: [...sides("hindfoot"), ...sides("toe_1_02")],
        bend: pitch("spine_lumbar_upper", "spine_thoracic_mid") - pitch("pelvis", "spine_lumbar_upper"),
        neck: sides("upper_arm").map(shoulder => point("head").y - shoulder.y),
      };
    };
    for (let i = 0; i <= 20; i++) {
      const t = source.duration_s * i / 20;
      const a = pose(source, t), b = pose(changed, t);
      b.feet.forEach((foot, j) => assert.ok(foot.distanceTo(a.feet[j]) < 0.001, "foot at " + t));
      assert.ok(Math.abs(a.floor - b.floor) < 0.001, "floor at " + t);
      if (i % 20 === 0) b.hands.forEach((hand, j) => assert.ok(hand.distanceTo(a.hands[j]) < 1e-6, "setup at " + t));
    }
    const a = pose(source, example.moment), b = pose(changed, example.moment);
    b.hands.forEach((hand, j) => assert.ok(Math.abs(hand.y - a.hands[j].y) < 0.06, `hand height ${hand.y - a.hands[j].y}`));
    shows[example.clip]({ a, b });
  });
}
