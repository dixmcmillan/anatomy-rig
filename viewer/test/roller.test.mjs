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
const { addBallSupport, createFoamRoller, updateFoamRoller, updateRollingBall } = await vite.ssrLoadModule("/src/training-props.ts");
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

test("Studio and registry let a round stability ball travel along the floor or up a wall", () => {
  const squat = read("motions/stability-ball-hover-squat.json");
  const [ball, wall] = squat.apparatus;
  assert.equal(ball.travel_axis, "up");
  check(squat, true);
  const { travel_axis, travel, ...still } = ball;
  check({ ...squat, apparatus: [{ ...still, travel }, wall] }, true);
  check({ ...squat, apparatus: [{ ...still, travel, travel_axis: "forward" }, wall] }, true);
  for (const bad of [{ ...ball, travel_axis: "down" }, { ...still, travel_axis }, { ...ball, size_m: [0.55, 0.55, 0.5] },
    { ...ball, size_m: [0.5, 0.55, 0.55] }, { ...ball, kind: "balance_dome" }]) {
    check({ ...squat, apparatus: [bad, wall] }, false);
  }
  check({ ...calf, apparatus: [{ ...calf.apparatus[0], travel_axis }] }, false);
  const surface_pins = [{ effector: "hand_L", surface: ball.id }];
  check({ ...squat, surface_pins }, false);
  check({ ...squat, apparatus: [still, wall], surface_pins }, true);
});

// Rolling without slipping: the skin of the ball on the wall or floor stands still,
// and the opposite side moves twice as far as the centre.
test("a ball rolls up a wall on its local +Y side, or along the floor, without slipping", () => {
  const group = new THREE.Group();
  addBallSupport(group, "stability_ball", 0.5, 0.5, 0.5);
  group.position.set(0.2, 0.3, -0.4);
  const [shell] = group.children, radius = 0.25, step = 1e-4;
  const travel = [{ t: 0, distance_m: 0 }, { t: 1, distance_m: -0.1, easing: "linear" }, { t: 2, distance_m: 0 }];
  // glTF axes: the wall is toward -Z and the floor toward -Y.
  for (const [travel_axis, along, surface] of [["up", "y", new THREE.Vector3(0, 0, -radius)], [undefined, "z", new THREE.Vector3(0, -radius, 0)]]) {
    const center = time => {
      updateRollingBall(shell, { travel, travel_axis }, time);
      group.updateMatrixWorld(true);
      return shell.getWorldPosition(new THREE.Vector3());
    };
    const rest = center(0), low = center(1);
    assert.ok(rest.distanceTo(new THREE.Vector3(0.2, 0.55, -0.4)) < 1e-12);
    assert.ok(Math.abs(low[along] - rest[along] + 0.1) < 1e-12 && Math.abs(low.distanceTo(rest) - 0.1) < 1e-12);
    assert.ok(Math.abs(Math.abs(shell.rotation.x) - 0.1 / radius) < 1e-12);
    const from = center(0.4);
    const touching = shell.worldToLocal(from.clone().add(surface)), opposite = shell.worldToLocal(from.clone().sub(surface));
    const to = center(0.4 + step);
    assert.ok(shell.localToWorld(touching).distanceTo(from.clone().add(surface)) < 1e-9, "slips on the " + (travel_axis ? "wall" : "floor"));
    const far = shell.localToWorld(opposite).distanceTo(from.clone().sub(surface));
    assert.ok(Math.abs(far - 2 * to.distanceTo(from)) < 1e-9, "the far side moves twice as far as the centre");
    assert.ok(center(2).distanceTo(rest) < 1e-12 && shell.rotation.x === 0);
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
// In the glTF rest mesh +X is left and +Z is anterior. Test both sides of the ribs separately.
const footL = /^(.*foot|toe_.*)_L$/, footR = /^(.*foot|toe_.*)_R$/;
const handL = /^(hand|thumb|middle|index|pinky|ring|palm).*_L$/;
const handR = /^(hand|thumb|middle|index|pinky|ring|palm).*_R$/;
const thoracic = (name, z) => name === "spine_thoracic_mid" && z < 0;
const rolls = [
  [calf, [name => name === "shin_R"], [footL, handL, handR]],
  [read("motions/quadriceps-foam-roll.json"), [
    (name, x, z) => name === "thigh_twist_R" && z > 0,
  ], [/^forearm.*_L$/, /^forearm.*_R$/, /^toe_1_.*_L$/]],
  [read("motions/gluteal-foam-roll.json"), [
    (name, x, z) => (name === "pelvis" || name === "thigh_R") && x < 0 && z < 0,
  ], [handR, footL]],
  [read("motions/upper-back-foam-roll.json"), [
    (name, x, z) => thoracic(name, z) && x < 0,
    (name, x, z) => thoracic(name, z) && x > 0,
  ], [footL, footR]],
];

function skinVertices(mesh, include) {
  const { skinIndex, skinWeight, position } = mesh.geometry.attributes;
  const vertices = new Map();
  for (let i = 0; i < skinIndex.count; i++) {
    for (let j = 0; j < 4; j++) {
      if (skinWeight.getComponent(i, j) <= 0.5) continue;
      const name = mesh.skeleton.bones[skinIndex.getComponent(i, j)].name;
      if (include(name, position.getX(i), position.getZ(i))) vertices.set(i, new THREE.Vector3());
    }
  }
  assert.ok(vertices.size > 0);
  return vertices;
}

function contactPatch(mesh, include) {
  const vertices = skinVertices(mesh, include);
  // Project skinned edges, since the nearest point often falls between mesh vertices.
  const edges = [];
  const indices = mesh.geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = vertices.get(indices[i + j]), b = vertices.get(indices[i + (j + 1) % 3]);
      if (a && b) edges.push(new THREE.Line3(a, b));
    }
  }
  return { vertices, edges };
}

for (const [motion, contacts, supports] of rolls) {
  test(motion.id + " stays within 2 mm of the barrel and keeps its floor supports through reversal", {
    skip: !existsSync(base) && "run make build-rig for the skinned figure",
  }, async () => {
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
    const solver = new RigSolver(schema, scene);
    const anchors = solver.captureAnchors(motion);
    const [app] = motion.apparatus;
    const roller = createFoamRoller(...(app.size_m ?? [0.45, 0.12, 0.12]), true);
    const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
    const patches = contacts.map(include => contactPatch(mesh, include));
    const floor = supports.map(bones => ({ bones, vertices: skinVertices(mesh, name => bones.test(name)) }));
    const point = new THREE.Vector3();
    for (let i = 0; i <= motion.duration_s * motion.fps * 2; i++) {
      const t = i / (2 * motion.fps);
      solver.applyMotionAt(motion, anchors, t);
      scene.updateMatrixWorld(true);
      updateFoamRoller(roller, app.travel, t);
      const center = roller.position.clone();
      center.z -= app.position_m[1];
      for (const { vertices, edges } of patches) {
        for (const [index, v] of vertices) {
          mesh.getVertexPosition(index, v).applyMatrix4(mesh.matrixWorld);
          assert.ok(Math.abs(v.x - app.position_m[0]) < 0.487 * roller.scale.y, "outside barrel at " + t);
          v.x = 0;
        }
        let gap = Infinity;
        for (const edge of edges) {
          edge.closestPointToPoint(center, true, point);
          gap = Math.min(gap, point.distanceTo(center) - roller.scale.x);
        }
        assert.ok(Math.abs(gap) < 0.002, `${motion.id} gap ${gap} m at ${t} s`);
      }
      for (const part of floor) {
        let low;
        for (const [index, v] of part.vertices) {
          mesh.getVertexPosition(index, v).applyMatrix4(mesh.matrixWorld);
          if (!low || v.y < low.y) low = v;
        }
        assert.ok(Math.abs(low.y) < 0.002, `${part.bones} height ${low.y} m at ${t} s`);
        // Follow the original contact vertex even if a neighbor becomes the lowest point.
        if (i === 0) {
          part.anchor = low;
          part.start = low.clone();
        }
        const drift = Math.hypot(part.anchor.x - part.start.x, part.anchor.z - part.start.z);
        assert.ok(drift < 0.002, `${part.bones} drift ${drift} m at ${t} s`);
      }
    }
  });
}
