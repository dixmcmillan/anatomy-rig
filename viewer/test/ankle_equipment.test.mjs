import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

const read = path => JSON.parse(readFileSync(new URL("../../" + path, import.meta.url)));
const schema = read("schemas/rig-schema.json");
const motions = [
  "supine-banded-long-axis-hip-distraction", "supine-hip-distraction-slight-abduction",
  "supine-hip-distraction-internal-rotation", "supine-hip-distraction-external-rotation",
  "supported-supine-hip-distraction", "supported-standing-hip-traction",
].map(id => read("motions/" + id + ".json"));

test("hip traction variations are linked, searchable and survive a Studio round trip", () => {
  const entries = motions.map(indexMovement);
  const results = search(entries, "hip traction", { category: "mobility", area: "Hip" });
  assert.equal(results.results.length, motions.length);
  for (const motion of motions) {
    const related = search(entries, "", {}, false, { id: motion.id, kind: "Alternative" });
    assert.equal(related.results.length, motions.length - 1, motion.id);
    const result = validateImportedMotion(motion, schema);
    assert.ok(result.ok, result.errors?.join(", "));
    assert.deepEqual(JSON.parse(serializeMotionDocument(result.motion)), motion);
  }
});

test("registry and Studio enforce sided attachments and a pole for the band only", () => {
  const check = (accessories, apparatus, expected) => {
    const doc = { ...motions[0], accessories, apparatus };
    const manifest = {
      schema_version: schema.schema_version, base_figure: "base.glb", muscle_zones: schema.muscle_zones,
      motions: [{ ...doc, glb: "clip.glb", phases: doc.keyframes, prop: "none" }],
    };
    for (const result of [validateMotionManifest(manifest), validateImportedMotion(doc, schema)]) {
      assert.equal(result.ok, expected, result.errors?.join(", "));
    }
  };
  const weights = ["L", "R"].map(side => ({ kind: "ankle_weight", attach: "ankle_" + side }));
  check(weights, [], true);
  for (const weight of weights) {
    const cuff = { kind: "resistance_band", attach: "ankle_to_pole_" + weight.attach.at(-1) };
    check([cuff], motions[0].apparatus, true);
    check([cuff], [{ id: "step", kind: "box" }], false);
    check([{ ...weight, attach: cuff.attach }], motions[0].apparatus, false);
    check([{ ...cuff, attach: weight.attach }], motions[0].apparatus, false);
  }
});

test("a moving shin carries the cuff while the cue follows the pole or gravity", () => {
  const root = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);
  const anchor = { kind: "pole", id: "low", position_m: [0.1, -1, 0], size_m: [0.05, 0.05, 0.1] };
  const tie = new THREE.Vector3(0.1, 0.076, 1);
  for (const side of ["L", "R"]) {
    const shin = new THREE.Bone();
    shin.name = "shin_" + side;
    root.add(shin);
    for (const spec of [
      { kind: "resistance_band", attach: "ankle_to_pole_" + side },
      { kind: "ankle_weight", attach: "ankle_" + side },
    ]) {
      const parts = createTrainingProp(spec);
      const [cuff, cue, band] = parts;
      let local;
      for (const angle of [0, 1.4]) {
        shin.rotation.x = angle;
        shin.position.x = angle * 0.1;
        updateTrainingProp(spec, parts, root, null, null, [anchor]);
        const center = shin.worldToLocal(cuff.position.clone());
        if (local) assert.ok(center.distanceTo(local) < 1e-6);
        local = center;
        const direction = up.clone().applyQuaternion(cue.quaternion);
        if (spec.kind === "ankle_weight") {
          assert.ok(direction.distanceTo(up.clone().negate()) < 1e-6);
        } else {
          assert.ok(band.localToWorld(new THREE.Vector3(0, 0.5, 0)).distanceTo(tie) < 1e-6);
          assert.ok(direction.dot(tie.clone().sub(cue.position).normalize()) > 0.999);
        }
      }
    }
  }
});
