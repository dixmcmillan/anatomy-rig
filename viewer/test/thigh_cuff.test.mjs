import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { createServer } from "vite";
import { validateMotionManifest } from "../dist-lib/registry.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { createTrainingProp, updateTrainingProp } = await vite.ssrLoadModule("/src/training-props.ts");
const { validateImportedMotion, serializeMotionDocument } = await vite.ssrLoadModule("/src/studio.ts");
const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
await vite.close();

const read = file => JSON.parse(readFileSync(new URL("../../" + file, import.meta.url)));
const rig = read("schemas/rig-schema.json");
const library = readdirSync(new URL("../../motions/", import.meta.url))
  .filter(file => file.endsWith(".json")).map(file => read("motions/" + file));

test("hip mobility search and Studio preserve the lateral distraction setups", () => {
  const matches = search(library.map(indexMovement), "lateral hip distraction",
    { area: "Hip", category: "mobility", equipment: "resistance_band" });
  const examples = matches.results.map(({ entry }) => entry.motion);
  assert.equal(new Set(examples.map(m => m.name)).size, 8);
  for (const source of examples) {
    const result = validateImportedMotion(source, rig);
    assert.ok(result.ok, result.errors?.join(", "));
    const saved = JSON.parse(serializeMotionDocument(result.motion));
    assert.deepEqual(saved.accessories, source.accessories);
    assert.deepEqual(saved.apparatus, source.apparatus);
    assert.deepEqual(saved.keyframes.map(k => k.cue), source.keyframes.map(k => k.cue));
    assert.equal(validateImportedMotion({ ...saved, apparatus: [] }, rig).ok, false);
  }
});

test("the registry accepts either cuff only on an anchored resistance band", () => {
  const source = read("motions/half-kneeling-lateral-hip-distraction.json");
  const motion = { ...source, glb: "motions/" + source.id + ".glb",
    phases: source.keyframes.map(k => ({ active_muscles: source.muscles, ...k })) };
  const manifest = { schema_version: rig.schema_version, base_figure: "base-figure.glb",
    muscle_zones: rig.muscle_zones, motions: [motion] };
  for (const side of ["L", "R"]) {
    const attach = "proximal_thigh_to_pole_" + side;
    motion.accessories = [{ kind: "resistance_band", attach }];
    motion.apparatus = [];
    assert.equal(validateMotionManifest(manifest).ok, false);
    motion.apparatus = source.apparatus;
    const result = validateMotionManifest(manifest);
    assert.ok(result.ok, result.errors?.join(", "));
    motion.accessories = [{ kind: "thigh_band", attach }];
    assert.equal(validateMotionManifest(manifest).ok, false);
  }
});

test("the cuff follows one rotating thigh and the cue follows the first pole", () => {
  for (const side of ["L", "R"]) {
    const spec = { kind: "resistance_band", attach: "proximal_thigh_to_pole_" + side };
    const root = new THREE.Group();
    const thigh = new THREE.Bone();
    const sign = side === "L" ? 1 : -1;
    thigh.name = "thigh_" + side;
    thigh.position.set(sign * 0.12, 0.9, 0);
    root.add(thigh);
    const parts = createTrainingProp(spec);
    const [cuff, band, cue] = parts;
    const update = apparatus => updateTrainingProp(spec, parts, root, null, null, apparatus);
    for (const angle of [0, 1.2, 2]) {
      thigh.rotation.set(-angle, 0, Math.PI);
      const anchor = { kind: "pole", position_m: [sign * 0.9, angle * 0.2, 0], size_m: [0.05, 0.05, 0.8] };
      update([{ kind: "box" }, anchor, { kind: "pole" }]);
      const center = thigh.worldToLocal(cuff.position.clone());
      assert.ok(center.y > 0.1 && center.y < 0.16);
      const tie = new THREE.Vector3(sign * 0.9, 0.776, -angle * 0.2);
      const start = band.localToWorld(new THREE.Vector3(0, -0.5, 0));
      const end = band.localToWorld(new THREE.Vector3(0, 0.5, 0));
      assert.ok(end.distanceTo(tie) < 1e-6);
      assert.ok(sign * (start.x - cuff.position.x) > 0);
      const edge = cuff.worldToLocal(start.clone());
      assert.ok(Math.abs(edge.y) < 1e-6 && edge.length() > 0.08 && edge.length() < 0.10);
      const direction = new THREE.Vector3(0, 1, 0).applyQuaternion(cue.quaternion);
      assert.ok(direction.dot(tie.sub(cue.position).normalize()) > 0.999);
    }
    update([]);
    assert.ok(parts.every(part => !part.visible));
  }
});
