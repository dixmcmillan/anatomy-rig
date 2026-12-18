import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { createServer } from "vite";

// These checks also run in CI without Blender assets.
const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { createTrainingProp, updateTrainingProp } = await vite.ssrLoadModule("/src/training-props.ts");
const { validateImportedMotion, serializeMotionDocument } = await vite.ssrLoadModule("/src/studio.ts");
await vite.close();

test("Studio preserves band routes and heel attachments and rejects an orphaned strap", () => {
  const read = file => JSON.parse(readFileSync(new URL("../../" + file, import.meta.url)));
  const schema = read("schemas/rig-schema.json");
  for (const id of ["banded-seated-knee-extension", "banded-ankle-plantarflexion",
    "seated-banded-ankle-eversion", "spanish-squat", "eccentric-slider-hamstring-curl"]) {
    const source = read("motions/" + id + ".json");
    const result = validateImportedMotion(source, schema);
    assert.ok(result.ok, result.errors?.join(", "));
    assert.deepEqual(JSON.parse(serializeMotionDocument(result.motion)).accessories, source.accessories);
    if (source.apparatus?.some(a => a.kind === "pole")) {
      source.apparatus = source.apparatus.filter(a => a.kind !== "pole");
      assert.equal(validateImportedMotion(source, schema).ok, false);
    }
  }
});

test("moving a big toe moves its own band without shifting a forefoot loop", () => {
  const root = new THREE.Group();
  const foot = new THREE.Bone();
  const toe = new THREE.Bone();
  foot.name = "forefoot_L";
  toe.name = "toe_1_02_L";
  root.add(foot);
  foot.add(toe);
  const sample = attach => {
    const spec = { kind: "resistance_band", attach };
    const parts = createTrainingProp(spec);
    updateTrainingProp(spec, parts, root, new THREE.Vector3(0, 1, 0), new THREE.Vector3());
    return parts[0].position.clone();
  };
  const loop = sample("forefoot_to_hands_L");
  const band = sample("toe_L");
  toe.position.z += 0.04;
  assert.deepEqual(sample("forefoot_to_hands_L"), loop);
  assert.ok(sample("toe_L").distanceTo(band) > 0.01);
});
