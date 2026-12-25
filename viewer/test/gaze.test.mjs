import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Bone, Quaternion, Vector3 } from "three";
import { createServer } from "vite";
import { MovementViewer, validateMotionManifest } from "../dist-lib/index.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const studio = await vite.ssrLoadModule("/src/studio.ts");
const { GazeOverlay, sampleGazeTarget } = await vite.ssrLoadModule("/src/gaze.ts");
const { search, indexMovement } = await vite.ssrLoadModule("/src/discovery.ts");
await vite.close();

const read = path => JSON.parse(readFileSync(new URL("../../" + path, import.meta.url)));
const rig = read("schemas/rig-schema.json");
const tracking = read("motions/follow-a-moving-target.json");
const fixed = read("motions/keep-looking-at-a-fixed-target.json");
const entry = motion => MovementViewer.prototype.toDraftEntry(motion);
const manifest = motion => ({ schema_version: rig.schema_version, base_figure: "base.glb", muscle_zones: [], motions: [motion] });

test("gaze search and related links distinguish head motion from target motion", () => {
  const entries = [tracking, fixed, read("motions/narrow-stance-head-turns.json")].map(indexMovement);
  for (const [query, doc, other] of [["eye tracking", tracking, fixed], ["fixed target", fixed, tracking]]) {
    assert.equal(search(entries, query).results[0]?.entry.motion.id, doc.id);
    assert.equal(search(entries, "", {}, false, { id: doc.id }).results[0]?.entry.motion.id, other.id);
  }
});

test("Studio round trips gaze keys without sharing their positions with history or the manifest", () => {
  for (const motion of [tracking, fixed]) {
    const draft = entry(motion);
    assert.deepEqual(draft.gaze_target, motion.gaze_target);
    assert.ok(validateMotionManifest(manifest(draft)).ok);
    const copy = studio.cloneMotionDocument(studio.entryToMotionDocument(draft));
    const json = JSON.parse(studio.serializeMotionDocument(copy));
    const result = studio.validateImportedMotion(json, rig);
    assert.ok(result.ok, JSON.stringify(result.errors));
    assert.deepEqual(result.motion.gaze_target, motion.gaze_target);
    copy.gaze_target[0].position_m[0] = 1;
    result.motion.gaze_target[0].position_m[0] = 2;
    assert.equal(json.gaze_target[0].position_m[0], 0);
    assert.equal(motion.gaze_target[0].position_m[0], 0);
  }
});

test("registry and Studio reject malformed targets and invalid times", () => {
  const [a, b, c] = tracking.gaze_target;
  for (const gaze_target of [null, [], {}, [b], [a, a], [a, c, b], [a, { ...b, t: 5 }], [{ ...a, t: NaN }],
    [null], [{ t: 0 }], [{ ...a, position_m: [1, 2] }], [{ ...a, position_m: [true, 1, 2] }],
    [{ ...a, position_m: [0, Infinity, 2] }], [{ ...a, yaw: 1 }], [{ ...a, easing: "bounce" }]]) {
    for (const result of [studio.validateImportedMotion({ ...tracking, gaze_target }, rig),
      validateMotionManifest(manifest({ ...entry(tracking), gaze_target }))]) {
      assert.ok(!result.ok && result.errors.join().includes("gaze_target"), JSON.stringify(gaze_target));
    }
  }
});

test("seeking samples all three axes with destination easing and holds the last point", () => {
  const track = [{ t: 0, position_m: [0, -1, 1] }, { t: 2, position_m: [1, -2, 2] }];
  for (const [easing, w] of [["smooth", 0.15625], ["linear", 0.25], ["ease_in", 0.109375], ["ease_out", 0.4375]]) {
    track[1].easing = easing;
    assert.deepEqual(sampleGazeTarget(track, 4), track[1].position_m);
    assert.deepEqual(sampleGazeTarget(track, 0.5), [w, -1 - w, 1 + w]);
  }
  const doc = { ...tracking, gaze_target: track, keyframes: structuredClone(tracking.keyframes) };
  studio.matchLoopEnd(doc);
  assert.deepEqual(track[2], { t: 4, position_m: [0, -1, 1] });
  track[0].position_m[0] = 1;
  assert.equal(track[2].position_m[0], 0);
});

test("each sight line starts at its own moving eye, even after seeking backward", () => {
  const gaze = new GazeOverlay();
  const head = new Bone();
  head.position.set(0, 1.5916, 0.0168);
  const rest = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.055);
  const inverse = rest.clone().invert();
  for (const [doc, time, x, turn] of [[tracking, 2, 0.07, 0], [tracking, 1.5, 0.035, 0],
    [fixed, 2, 0, 12], [fixed, 0, 0, 0], [fixed, 3, 0, 12]]) {
    const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn * Math.PI / 180);
    head.quaternion.copy(rotation).multiply(rest);
    gaze.update(head, inverse, doc.gaze_target, time);
    const target = new Vector3(x, 1.6416, 0.4898);
    assert.ok(gaze.marker.position.distanceTo(target) < 1e-8);
    for (const [i, { eye, pupil }] of gaze.eyes.entries()) {
      const origin = new Vector3(i ? 0.032 : -0.032, 0.05, 0.123).applyQuaternion(rotation).add(head.position);
      assert.ok(eye.getWorldPosition(new Vector3()).distanceTo(origin) < 1e-8);
      // Reconstruct the sight line from the rendered displacement on the 20 mm projection.
      const ray = pupil.position.clone().divideScalar(0.020);
      ray.z = Math.sqrt(1 - ray.x ** 2 - ray.y ** 2);
      assert.ok(ray.applyQuaternion(rotation).angleTo(target.clone().sub(origin)) < Math.PI / 180);
    }
  }
  for (const position_m of [[1, 0, 2], [0, -1, -2], [-1, 0, 0]]) {
    gaze.update(head, inverse, [{ t: 0, position_m }], 0);
    for (const { pupil } of gaze.eyes) {
      const { x, y } = pupil.position;
      assert.ok(Math.hypot(x / 0.0145, y / 0.0087) + 0.0041 / 0.0087 <= 1 + 1e-8);
    }
  }
});
