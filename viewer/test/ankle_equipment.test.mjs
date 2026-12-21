import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";
import { createServer } from "vite";
import { validateMotionManifest } from "../dist-lib/registry.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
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
  "supported-supine-hip-distraction", "foam-roller-banded-hip-traction", "supported-standing-hip-traction",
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
    for (const route of ["ankle_to_pole_", "ankle_glide_to_pole_"]) {
      const cuff = { kind: "resistance_band", attach: route + weight.attach.at(-1) };
      check([cuff], motions[0].apparatus, true);
      check([cuff], [{ id: "roller", kind: "foam_roller" }], false);
      check([{ ...weight, attach: cuff.attach }], motions[0].apparatus, false);
      check([{ ...cuff, attach: weight.attach }], motions[0].apparatus, false);
    }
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

test("both ankle rocks link to the unbanded rock and keep the low band through Studio", () => {
  const rocks = ["banded-ankle-dorsiflexion-mobilization", "elevated-foot-banded-ankle-rock"]
    .map(id => read("motions/" + id + ".json"));
  const library = [...rocks, read("motions/half-kneeling-ankle-rock.json")].map(indexMovement);
  for (const rock of rocks) {
    const prep = search(library, "", {}, false, { id: rock.id, kind: "Prepare with" });
    assert.ok(prep.results.some(hit => hit.entry.motion.id === "half-kneeling-ankle-rock"));
    assert.equal(rock.accessories[0].attach, "ankle_glide_to_pole_R");
    const imported = validateImportedMotion(rock, schema);
    assert.ok(imported.ok, imported.errors?.join(", "));
    assert.deepEqual(JSON.parse(serializeMotionDocument(imported.motion)), rock);
  }
});

test("ankle glide wraps the planted instep and both tails meet the rear tie as the shin advances", () => {
  for (const side of ["R", "L"]) {
    const root = new THREE.Group();
    const [heel, ball, knee] = ["hindfoot", "forefoot", "shin"].map(name => {
      const bone = new THREE.Bone();
      bone.name = name + "_" + side;
      root.add(bone);
      return bone;
    });
    heel.position.set(0, 0.315, 0.42);
    ball.position.set(0, 0.26, 0.55);
    knee.position.set(0, 0.71, 0.42);
    const spec = { kind: "resistance_band", attach: "ankle_glide_to_pole_" + side };
    const parts = createTrainingProp(spec);
    const pole = { kind: "pole", position_m: [0, 0.4, 0], size_m: [0.05, 0.05, 0.114] };
    updateTrainingProp(spec, parts, root, null, null, []);
    assert.ok(parts.every(p => !p.visible));
    const tie = new THREE.Vector3(0, 0.09, -0.4);
    const [strap, arrow] = parts;
    let initial;
    for (const advance of [0, 0.1]) {
      knee.position.z += advance;
      updateTrainingProp(spec, parts, root, null, null, [pole]);
      assert.ok(parts.every(p => p.visible));
      const direction = new THREE.Vector3(0, 1, 0).applyQuaternion(arrow.quaternion);
      assert.ok(direction.dot(tie.clone().sub(heel.position).normalize()) > 0.999);
      const pos = strap.geometry.attributes.position;
      const at = i => new THREE.Vector3().fromBufferAttribute(pos, i);
      for (const i of [0, pos.count - 2]) {
        assert.ok(at(i).lerp(at(i + 1), 0.5).distanceTo(tie) < 1e-6);
      }
      const span = new THREE.Box3().setFromBufferAttribute(pos);
      assert.ok(span.min.x < -0.03 && span.max.x > 0.03 && span.max.z > heel.position.z + 0.04);
      assert.ok(Math.abs(span.max.y - heel.position.y) < 0.01);
      if (initial) assert.deepEqual(pos.array, initial);
      initial = pos.array.slice();
    }
  }
});

const base = new URL("../../dist/base-figure.glb", import.meta.url);
test("roller traction pulls along the lifted leg and seated traction leaves the weighted shin hanging", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(schema, scene);
  const bone = name => scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  for (const id of ["foam-roller-banded-hip-traction", "seated-knee-traction"]) {
    const motion = read("motions/" + id + ".json");
    const anchors = solver.captureAnchors(motion);
    const spec = motion.accessories[0];
    const parts = createTrainingProp(spec);
    const roller = motion.apparatus.find(a => a.kind === "foam_roller");
    let initialKnee;
    for (let t = 0; t <= motion.duration_s; t += 0.25) {
      solver.applyMotionAt(motion, anchors, t);
      updateTrainingProp(spec, parts, scene, null, null, motion.apparatus);
      const pull = new THREE.Vector3(0, 1, 0).applyQuaternion(parts[1].quaternion);
      const ankle = bone("hindfoot_R"), knee = bone("shin_R");
      assert.ok(ankle.y > 0.15, id + " at " + t);
      if (roller) {
        const hip = bone("thigh_R");
        assert.ok(hip.z < -roller.position_m[1] && -roller.position_m[1] < knee.z);
        assert.ok(pull.dot(ankle.sub(hip).normalize()) > 0.99);
      } else {
        initialKnee ??= knee;
        assert.ok(initialKnee.distanceTo(knee) < 0.002);
        assert.ok(pull.y < -0.999);
        if (t === 3) assert.ok(pull.dot(ankle.sub(knee).normalize()) > 0.999);
      }
    }
  }
});
