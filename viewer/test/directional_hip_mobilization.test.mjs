import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { RigSolver } from "../dist-lib/index.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
const { validateImportedMotion, serializeMotionDocument } = await vite.ssrLoadModule("/src/studio.ts");
const { createTrainingProp, updateTrainingProp } = await vite.ssrLoadModule("/src/training-props.ts");
await vite.close();

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const rig = read("schemas/rig-schema.json");
const library = readdirSync(new URL("motions/", root)).filter(file => file.endsWith(".json"))
  .map(file => indexMovement(read("motions/" + file)));

// glTF world coordinates. Inferior points toward the feet, posterior toward the back.
const setups = {
  "supine-knee-to-chest-inferior-pull": ["R", [0, 0, 1], "single-knee-to-chest"],
  "quadruped-rock-back-inferior-posterior-pull": ["L", [0, 0.5, -0.85], "quadruped-rock-back"],
  "elevated-foot-hip-flexion-posterior-pull": ["L", [0, 0, -1], "elevated-foot-lateral-hip-distraction"],
  "half-kneeling-hip-flexor-anterior-pull": ["R", [0, 0, 1], "half-kneeling-hip-extension-pails-rails"],
  "standing-hip-extension-anterior-pull": ["R", [0, 0, 1], "quadruped-leg-extension"],
  "posterior-hip-capsule-stretch-lateral-pull": ["R", [-1, 0, 0], "supine-hip-capsular-car"],
};

test("directional hip mobilizations have their own search group, related movements and lossless Studio edits", () => {
  const filters = { category: "mobility", area: "Hip", equipment: "resistance_band" };
  const hits = search(library, "directional hip mobilization", filters).results;
  assert.deepEqual(new Set(hits.map(hit => hit.entry.motion.id)), new Set(Object.keys(setups)));
  for (const { entry: { motion } } of hits) {
    const [side, , related] = setups[motion.id];
    assert.equal(motion.accessories[0].attach, "proximal_thigh_to_pole_" + side);
    const links = search(library, "", {}, false, { id: motion.id }).results;
    assert.ok(links.some(link => link.entry.motion.id === related), motion.id);
    const result = validateImportedMotion(motion, rig);
    assert.ok(result.ok, result.errors?.join(", "));
    assert.deepEqual(JSON.parse(serializeMotionDocument(result.motion)), motion);
  }
});

const base = new URL("dist/base-figure.glb", root);
test("each thigh band keeps its intended direction and shortens on release", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(rig, scene);
  for (const [id, [, axis]] of Object.entries(setups)) {
    const motion = read("motions/" + id + ".json");
    const anchors = solver.captureAnchors(motion);
    const spec = motion.accessories[0];
    const parts = createTrainingProp(spec);
    const target = new THREE.Vector3(...axis).normalize();
    const sample = t => {
      solver.applyMotionAt(motion, anchors, t);
      updateTrainingProp(spec, parts, scene, null, null, motion.apparatus);
      const [, band, arrow] = parts;
      for (const part of [band, arrow]) {
        const pull = new THREE.Vector3(0, 1, 0).applyQuaternion(part.quaternion);
        assert.ok(part.visible && pull.dot(target) > 0.96, id + " at " + t);
      }
      return band.scale.y;
    };
    for (let t = 0; t < motion.duration_s; t += 0.25) sample(t);
    const release = motion.keyframes.at(-2).t;
    assert.ok(sample(release) > sample(motion.duration_s) + 0.01, id);
  }
});
