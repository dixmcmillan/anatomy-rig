import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { MovementViewer, RigSolver, validateMotionManifest } from "../dist-lib/index.js";

const rig = JSON.parse(readFileSync(new URL("../../schemas/rig-schema.json", import.meta.url)));
const abdomen = "abdominal_excursion", ribs = "lateral_rib_expansion";
const draft = {
  id: "surface", name: "Surface", fps: 24, duration_s: 2,
  keyframes: [
    { t: 0, dofs: {}, shape_weights: { [abdomen]: 1 } },
    { t: 1, dofs: {}, shape_weights: { [ribs]: 0.5 }, easing: "linear" },
    { t: 2, dofs: {}, easing: "smooth" },
  ],
};

test("Studio preserves independent shape weights, interpolates missing values from zero and rejects invalid inputs", async () => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  try {
    const studio = await vite.ssrLoadModule("/src/studio.ts");
    const copy = studio.cloneMotionDocument(draft);
    const inserted = studio.sampleAuthoredKeyframeAt(copy, 0.25);
    assert.deepEqual(inserted.shape_weights, { [abdomen]: 0.75, [ribs]: 0.125 });
    assert.equal(studio.sampleAuthoredKeyframeAt(copy, 1.25).shape_weights[ribs], 0.421875);
    copy.keyframes.splice(1, 0, inserted);
    const json = JSON.parse(studio.serializeMotionDocument(copy));
    const imported = studio.validateImportedMotion(json, rig);
    assert.ok(imported.ok, JSON.stringify(imported.errors));
    assert.deepEqual(imported.motion.keyframes.map(k => k.shape_weights), copy.keyframes.map(k => k.shape_weights));
    const entry = MovementViewer.prototype.toDraftEntry(imported.motion);
    const manifest = { schema_version: rig.schema_version, base_figure: "base.glb", muscle_zones: [], motions: [entry] };
    assert.equal(validateMotionManifest(manifest).ok, true);
    assert.deepEqual(studio.entryToMotionDocument(entry).keyframes[1].shape_weights, inserted.shape_weights);
    studio.matchLoopEnd(copy);
    copy.keyframes[0].shape_weights[abdomen] = 0;
    assert.equal(copy.keyframes.at(-1).shape_weights[abdomen], 1);
    assert.equal(draft.keyframes[0].shape_weights[abdomen], 1);
    for (const bad of [null, [], { psd_knee_flex_L: 1 }, { [ribs]: -0.1 }, { [abdomen]: 1.1 },
      { [ribs]: "1" }, { [abdomen]: true }, { [ribs]: NaN }]) {
      json.keyframes[0].shape_weights = bad;
      const result = studio.validateImportedMotion(json, rig);
      assert.ok(!result.ok && result.errors.join().includes("shape_weights"));
      entry.phases[0].shape_weights = bad;
      assert.equal(validateMotionManifest(manifest).ok, false);
    }
  } finally {
    await vite.close();
  }
});

const base = new URL("../../dist/base-figure.glb", import.meta.url);
const load = file => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
const body = scene => scene.getObjectByName("AnatomyFigure");
const weight = (mesh, name) => mesh.morphTargetInfluences[mesh.morphTargetDictionary[name]];

test("live shapes reset and displace the support surface before floor correction", {
  skip: !existsSync(base) && "run make build for the rig",
}, async () => {
  const { scene } = await load(base);
  const solver = new RigSolver(rig, scene);
  const mesh = body(scene);
  const anchors = solver.captureAnchors(draft);
  for (const [t, a, b] of [[0.25, 0.75, 0.125], [1, 0, 0.5], [1.25, 0, 0.421875], [2, 0, 0], [0, 1, 0]]) {
    solver.applyMotionAt(draft, anchors, t);
    assert.deepEqual([weight(mesh, abdomen), weight(mesh, ribs)], [a, b]);
  }
  solver.applyPose({}, new Vector3(), "none");
  assert.deepEqual([weight(mesh, abdomen), weight(mesh, ribs)], [0, 0]);
  assert.throws(() => solver.sampleMotionAt({ keyframes: [{ t: 0, dofs: {}, shape_weights: { [ribs]: 2 } }] }, 0), /shape_weights/);
  // In this prone pose the abdomen determines floor height.
  const dofs = { pelvis_anterior_tilt: 86, neck_flexion: -35, hip_flexion_L: -10, hip_flexion_R: -10,
    knee_flexion_L: 30, knee_flexion_R: 30, shoulder_abduction_L: 90, shoulder_abduction_R: 90 };
  const prone = { ...draft, ground_contact: "floor", keyframes: [{ t: 0, dofs }, { t: 2, dofs, shape_weights: { [abdomen]: 1 } }] };
  const floor = solver.captureAnchors(prone);
  const heights = [0, 2, 0].map(t => {
    solver.applyMotionAt(prone, floor, t);
    assert.ok(Math.abs(solver.computeMinZ()) < 1e-5);
    return scene.getObjectByName("pelvis").getWorldPosition(new Vector3()).y;
  });
  assert.ok(heights[1] - heights[0] > 0.007);
  assert.equal(heights[2], heights[0]);
});

// Locate R5 landmarks in each mesh independently, including exports with a different target list.
function landmarks(mesh) {
  const position = mesh.geometry.attributes.position;
  const nearest = target => {
    let best = Infinity, index;
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      const d = point.fromBufferAttribute(position, i).distanceTo(target);
      if (d < best) { best = d; index = i; }
    }
    assert.ok(best < 1e-5);
    return index;
  };
  const indices = [nearest(new Vector3(0.018615, 1.075292, 0.133228)),
    ...[-1, 1].map(side => nearest(new Vector3(side * 0.145841, 1.222023, 0.027241)))];
  return () => indices.map(i => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld));
}

for (const name of [abdomen, ribs]) {
  const id = name.replaceAll("_", "-");
  const file = new URL(`../../dist/motions/${id}.glb`, import.meta.url);
  test(`${id} isolates the intended surface in the live rig and GLB between frames`, {
    skip: !existsSync(file) && "run make build for baked clips",
  }, async () => {
    const motion = JSON.parse(readFileSync(new URL(`../../motions/${id}.json`, import.meta.url)));
    const { scene } = await load(base);
    const solver = new RigSolver(rig, scene);
    const anchors = solver.captureAnchors(motion);
    const baked = await load(file);
    const mixer = new AnimationMixer(baked.scene);
    const action = mixer.clipAction(baked.animations[0]).setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    const live = body(scene), clip = body(baked.scene);
    const sampleLive = landmarks(live), sampleClip = landmarks(clip);
    assert.ok(!Object.hasOwn(clip.morphTargetDictionary, name === abdomen ? ribs : abdomen));
    const target = live.geometry.morphAttributes.position[live.morphTargetDictionary[name]];
    const { skinIndex, skinWeight } = live.geometry.attributes;
    for (let i = 0; i < target.count; i++) {
      const dominant = [0, 1, 2, 3].sort((a, b) => skinWeight.getComponent(i, b) - skinWeight.getComponent(i, a))[0];
      const bone = live.skeleton.bones[skinIndex.getComponent(i, dominant)].name;
      if (!bone.startsWith("spine_")) assert.ok(new Vector3().fromBufferAttribute(target, i).length() < 1e-6, bone);
    }
    const atPeak = name === abdomen
      ? [new Vector3(0, 0, 0.010), new Vector3(), new Vector3()]
      : [new Vector3(), new Vector3(-0.008, 0, 0), new Vector3(0.008, 0, 0)];
    let start;
    for (let i = 0; i <= 2 * motion.fps * motion.duration_s; i++) {
      const t = i / (2 * motion.fps);
      solver.applyMotionAt(motion, anchors, t);
      mixer.setTime(t);
      baked.scene.updateMatrixWorld(true);
      const points = sampleLive(), exported = sampleClip();
      start ??= points;
      // Both clips hold for one second, expand for one, pause for one and return for one.
      const u = Math.max(0, Math.min(t - 1, 1, 4 - t));
      const w = u * u * (3 - 2 * u);
      assert.ok(Math.abs(weight(live, name) - w) < 1e-6, `live weight at ${t}`);
      assert.ok(Math.abs(weight(clip, name) - w) < 0.002, `weight at ${t}`);
      for (const [j, point] of points.entries()) {
        const delta = point.clone().sub(start[j]);
        assert.ok(delta.distanceTo(atPeak[j].clone().multiplyScalar(w)) < 0.00002, `landmark ${j} at ${t}`);
        assert.ok(point.distanceTo(exported[j]) < 0.00002, `surface parity ${j} at ${t}`);
      }
    }
  });
}
