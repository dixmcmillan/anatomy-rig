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
const { cloneMotionDocument, entryToMotionDocument, serializeMotionDocument, validateImportedMotion } =
  await vite.ssrLoadModule("/src/studio.ts");
const { createFoamRoller, updateFoamRoller } = await vite.ssrLoadModule("/src/training-props.ts");
const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
await vite.close();

const read = path => JSON.parse(readFileSync(new URL("../../" + path, import.meta.url)));
const schema = read("schemas/rig-schema.json");
const calf = read("motions/calf-foam-roll.json");
const fixed = read("motions/foam-roller-banded-hip-traction.json");
const entry = doc => ({ ...doc, glb: "clip.glb", phases: doc.keyframes });

function check(doc, expected) {
  const manifest = {
    schema_version: schema.schema_version, base_figure: "base.glb", muscle_zones: schema.muscle_zones,
    motions: [entry(doc)],
  };
  const imported = validateImportedMotion(doc, schema);
  for (const result of [validateMotionManifest(manifest), imported]) {
    assert.equal(result.ok, expected, JSON.stringify(result.errors));
  }
  if (expected) {
    for (const motion of [imported.motion, entryToMotionDocument(entry(doc))]) {
      const copy = cloneMotionDocument(motion);
      assert.deepEqual(JSON.parse(serializeMotionDocument(copy)).apparatus, doc.apparatus);
      if (copy.apparatus[0].travel) {
        copy.apparatus[0].travel[1].distance_m += 1;
        assert.deepEqual(motion.apparatus, doc.apparatus);
      }
    }
  }
}

test("Studio and registry preserve fixed equipment and signed travel, rejecting invalid tracks and pins", () => {
  check(fixed, true);
  check(calf, true);
  const [app] = calf.apparatus;
  const [a, b, c] = app.travel;
  const signed = [a, { t: 1, distance_m: -0.1 }, c];
  check({ ...calf, apparatus: [{ ...app, travel: signed }] }, true);
  for (const travel of [null, {}, [], [a], [b, c], [a, a], [a, c, b], [a, { ...c, t: 4 }],
    [a, { ...b, t: NaN }], [a, { ...b, distance_m: Infinity }], [a, { t: 1 }],
    [a, { ...b, easing: "bounce" }], [a, { ...b, angle: 1 }]]) {
    check({ ...calf, apparatus: [{ ...app, travel }] }, false);
  }
  check({ ...calf, apparatus: [{ ...app, kind: "box" }] }, false);
  check({ ...calf, apparatus: [{ ...app, size_m: [0.45, 0.12, 0.1] }] }, false);
  const surface_pins = [{ effector: "shin_R", surface: app.id }];
  check({ ...calf, surface_pins }, false);
  check({ ...calf, keyframes: calf.keyframes.map(k => k.t === b.t ? { ...k, surface_pins } : k) }, false);
  const { travel, ...still } = app;
  check({ ...calf, apparatus: [still], surface_pins }, true);
});

test("a marked roller travels along local -Y and spins about its axle at absolute sample times", () => {
  const roller = createFoamRoller(0.45, 0.16, 0.16, true);
  const group = new THREE.Group();
  group.rotation.y = Math.PI / 2;
  group.position.set(0.2, 0, -0.1);
  group.add(roller);
  assert.ok(roller.geometry.getAttribute("color"));
  assert.equal(createFoamRoller(0.45, 0.12, 0.12, false).geometry.getAttribute("color"), undefined);
  for (const [easing, fraction] of [["smooth", 0.15625], ["linear", 0.25], ["ease_in", 0.109375], ["ease_out", 0.4375]]) {
    const track = [{ t: 0, distance_m: 0 }, { t: 1, distance_m: -0.08, easing }, { t: 2, distance_m: 0 }];
    for (const [time, angle] of [[1, -1], [0.25, -fraction], [2, 0], [1.5, -0.5], [0, 0], [1, -1], [3, 0]]) {
      updateFoamRoller(roller, track, time);
      assert.ok(Math.abs(roller.rotation.x - angle) < 1e-12);
      const center = roller.getWorldPosition(new THREE.Vector3());
      assert.ok(center.distanceTo(new THREE.Vector3(0.2 + angle * 0.08, 0.08, -0.1)) < 1e-8);
    }
  }
});

test("calf rolling searches find the planted roll and link to the fixed setup", () => {
  const entries = [fixed, calf].map(indexMovement);
  for (const query of ["calf foam roll", "foam rolling calves", "calf roll", "calf foam roller"]) {
    assert.equal(search(entries, query).results[0]?.entry.motion.id, calf.id, query);
  }
  assert.equal(search(entries, "", {}, false, { id: calf.id }).results[0]?.entry.motion.id, fixed.id);
});

const base = new URL("../../dist/base-figure.glb", import.meta.url);
test("the planted calf stays within 2 mm of the full barrel through reversal", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(schema, scene);
  const anchors = solver.captureAnchors(calf);
  const [app] = calf.apparatus;
  const roller = createFoamRoller(...(app.size_m ?? [0.45, 0.12, 0.12]), true);
  const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
  const { skinIndex, skinWeight } = mesh.geometry.attributes;
  const shin = mesh.skeleton.bones.findIndex(b => b.name === "shin_R");
  const vertices = new Map();
  for (let i = 0; i < skinIndex.count; i++) {
    for (let j = 0; j < 4; j++) {
      if (skinIndex.getComponent(i, j) === shin && skinWeight.getComponent(i, j) > 0.5) vertices.set(i, new THREE.Vector3());
    }
  }
  // Project skinned edges, since the nearest point often falls between mesh vertices.
  const edges = [];
  const indices = mesh.geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = vertices.get(indices[i + j]), b = vertices.get(indices[i + (j + 1) % 3]);
      if (a && b) edges.push(new THREE.Line3(a, b));
    }
  }
  const point = new THREE.Vector3();
  for (let i = 0; i <= calf.duration_s * calf.fps * 2; i++) {
    const t = i / (2 * calf.fps);
    solver.applyMotionAt(calf, anchors, t);
    scene.updateMatrixWorld(true);
    updateFoamRoller(roller, app.travel, t);
    const center = roller.position.clone();
    center.z -= app.position_m[1];
    for (const [index, v] of vertices) {
      mesh.getVertexPosition(index, v).applyMatrix4(mesh.matrixWorld);
      assert.ok(Math.abs(v.x - app.position_m[0]) < 0.487 * roller.scale.y);
      v.x = 0;
    }
    let gap = Infinity;
    for (const edge of edges) {
      edge.closestPointToPoint(center, true, point);
      gap = Math.min(gap, point.distanceTo(center) - roller.scale.x);
    }
    assert.ok(Math.abs(gap) < 0.002, `calf gap ${gap} m at ${t} s`);
  }
});
