import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { RigSolver } from "../dist-lib/index.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const studio = await vite.ssrLoadModule("/src/studio.ts");
await vite.close();
const rig = JSON.parse(readFileSync(new URL("../../schemas/rig-schema.json", import.meta.url)));
const turn = {
  id: "turn", name: "Turn", fps: 24, duration_s: 2, ground_contact: "none",
  keyframes: [
    { t: 0, dofs: {} },
    { t: 1, dofs: { pelvis_rotation_left: 7 }, heading_deg: 450.25, easing: "linear" },
    { t: 2, dofs: {}, heading_deg: -450.25, easing: "ease_in" },
  ],
};

test("Studio keeps unwrapped turns through insert, clone, mirror and JSON round trip", () => {
  const draft = studio.cloneMotionDocument(turn);
  const inserted = studio.sampleAuthoredKeyframeAt(draft, 0.5);
  assert.equal(inserted.heading_deg, 225.125);
  assert.equal(studio.sampleAuthoredKeyframeAt(draft, 1.5).heading_deg, 112.5625);
  draft.keyframes.splice(1, 0, inserted);
  for (const k of draft.keyframes) studio.mirrorKeyframePose(k, draft, rig);
  const json = JSON.parse(studio.serializeMotionDocument(draft));
  const loaded = studio.validateImportedMotion(json, rig);
  assert.equal(loaded.ok, true);
  assert.deepEqual(loaded.motion.keyframes.map(k => k.heading_deg), [undefined, -225.125, -450.25, 450.25]);
  assert.equal(loaded.motion.keyframes[2].dofs.pelvis_rotation_left, -7);
  const fromEntry = studio.entryToMotionDocument({ ...turn, phases: loaded.motion.keyframes });
  assert.equal(fromEntry.keyframes[2].heading_deg, -450.25);
  assert.equal(turn.keyframes[1].heading_deg, 450.25);
  assert.ok(!("heading_deg" in json.keyframes[0]));
});

test("Studio rejects invalid headings without coercion", () => {
  for (const heading_deg of [true, null, "45", NaN, Infinity]) {
    const result = studio.validateImportedMotion({
      ...turn, keyframes: [{ ...turn.keyframes[0], heading_deg }, turn.keyframes[1]],
    }, rig);
    assert.equal(result.ok, false);
    assert.match(result.errors.join(), /heading_deg/);
  }
});

const base = new URL("../../dist/base-figure.glb", import.meta.url);
const requiresRig = { skip: !existsSync(base) && "run make build to generate the rig" };

async function loadRig() {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(rig, scene);
  const position = name => scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  return { solver, position };
}

test("live heading turns around the offset pelvis before tilt and clinical rotation", requiresRig, async () => {
  const { solver, position } = await loadRig();
  const pose = {
    dofs: { pelvis_anterior_tilt: 18, pelvis_rotation_left: 12 },
    pelvis_offset_m: [0.2, -0.1, 0.05], easing: "linear",
  };
  const motion = { ...turn, keyframes: [
    { ...pose, t: 0 }, { ...pose, t: 1, heading_deg: 540 }, { ...pose, t: 2, heading_deg: -540 },
  ] };
  const anchors = solver.captureAnchors(motion);
  solver.applyMotionAt(motion, anchors, 0);
  const pelvis = position("pelvis");
  const hand = position("hand_R").sub(pelvis);
  for (const [time, angle] of [[0, 0], [0.5, 270], [1, 540], [1.5, 0], [1.75, -270], [2, -540]]) {
    const sample = solver.sampleMotionAt(motion, time);
    assert.equal(sample.headingDeg, angle);
    assert.equal(sample.microVals.pelvis_rotation_left, 12);
    solver.applyMotionAt(motion, anchors, time);
    assert.ok(position("pelvis").distanceTo(pelvis) < 1e-6);
    const expected = hand.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle * Math.PI / 180);
    assert.ok(position("hand_R").sub(pelvis).distanceTo(expected) < 1e-6, angle);
  }
});

test("stance and floor pins capture turned feet and hold the ankle and forefoot in world space", requiresRig, async () => {
  const { solver, position } = await loadRig();
  for (const contact of [{ ground_contact: "both_feet" }, { floor_pins: ["foot_L", "foot_R"] }]) {
    const motion = { ...turn, ...contact, duration_s: 1, keyframes: [450, 465].map((heading_deg, t) => ({
      t, heading_deg, dofs: { knee_flexion_L: 25, knee_flexion_R: 25, hip_flexion_L: 12, hip_flexion_R: 12 },
    })) };
    const anchors = solver.captureAnchors(motion);
    const feet = () => ["hindfoot_L", "forefoot_L", "hindfoot_R", "forefoot_R"].map(position);
    solver.applyMotionAt(motion, anchors, 0);
    const start = feet();
    assert.ok(start[1].x - start[0].x > 0.1);
    for (const t of [0.25, 0.5, 0.75, 1]) {
      solver.applyMotionAt(motion, anchors, t);
      feet().forEach((p, i) => assert.ok(p.distanceTo(start[i]) < 0.001));
    }
  }
});

test("a fixed box target stays in apparatus coordinates when the body turns", requiresRig, async () => {
  const { solver, position } = await loadRig();
  const motion = {
    ...turn,
    apparatus: [{ id: "step", kind: "box", position_m: [0.3, -0.2, 0], size_m: [0.5, 0.5, 0.1], yaw_deg: 90 }],
    surface_pins: [{ effector: "foot_L", surface: "step", contact: "sole", offset_m: [0.1, 0, 0] }],
    keyframes: [350, 360, 370].map((heading_deg, t) => ({
      t, heading_deg, dofs: { hip_flexion_L: 30, knee_flexion_L: 55 },
    })),
  };
  const anchors = solver.captureAnchors(motion);
  const ankleHeight = rig.bones.find(b => b.name === "hindfoot_L").head[2];
  const target = new THREE.Vector3(0.3, 0.1 + ankleHeight, 0.1);
  for (const t of [0, 0.5, 1, 1.5, 2]) {
    solver.applyMotionAt(motion, anchors, t);
    assert.ok(position("hindfoot_L").distanceTo(target) < 0.001);
    const across = position("thigh_L").sub(position("thigh_R")).normalize();
    const yaw = THREE.MathUtils.degToRad(350 + 10 * t);
    assert.ok(across.distanceTo(new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))) < 1e-5);
  }
});
