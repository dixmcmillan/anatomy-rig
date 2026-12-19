import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { createServer } from "vite";
import { validateMotionManifest } from "../dist-lib/registry.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { createTrainingProp, updateTrainingProp } = await vite.ssrLoadModule("/src/training-props.ts");
const { tractionArrow, updateWristArrow } = await vite.ssrLoadModule("/src/traction-props.ts");
const { serializeMotionDocument, validateImportedMotion } = await vite.ssrLoadModule("/src/studio.ts");
const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
const { relationships } = await vite.ssrLoadModule("/src/relationships.ts");
await vite.close();

const read = path => JSON.parse(readFileSync(new URL("../../" + path, import.meta.url)));
const rig = read("schemas/rig-schema.json");
const [overhead, inferior, manual, horizontal] = [
  "overhead-banded-shoulder-distraction", "inferior-shoulder-self-mobilization",
  "manual-wrist-self-distraction", "standing-banded-shoulder-distraction",
].map(id => read("motions/" + id + ".json"));

test("Studio and registry agree on either side, accessory kind and required anchor", () => {
  function check(source, expected) {
    const result = validateImportedMotion(source, rig);
    assert.equal(result.ok, expected, result.errors?.join(", "));
    const entry = { ...source, glb: "motions/" + source.id + ".glb", phases: source.keyframes };
    const registry = validateMotionManifest({ schema_version: rig.schema_version, base_figure: "base-figure.glb",
      muscle_zones: rig.muscle_zones, motions: [entry] });
    assert.equal(registry.ok, expected, registry.errors?.join(", "));
    if (!expected) return;
    const saved = JSON.parse(serializeMotionDocument(result.motion));
    assert.deepEqual(saved.accessories, source.accessories);
    assert.deepEqual(saved.apparatus, source.apparatus);
    assert.deepEqual(saved.keyframes.map(k => k.cue), source.keyframes.map(k => k.cue));
  }
  for (const source of [overhead, inferior]) {
    for (const side of ["L", "R"]) {
      const attach = source.accessories[0].attach.slice(0, -1) + side;
      const doc = { ...source, accessories: [{ kind: "resistance_band", attach }] };
      check(doc, true);
      check({ ...doc, accessories: [{ kind: "dowel", attach }] }, false);
      if (source === overhead) check({ ...doc, apparatus: inferior.apparatus }, false);
    }
  }
  check(manual, true);
  check(horizontal, true);
});

test("mobility search connects three shoulder directions and a separate assisted wrist hold", () => {
  const library = [overhead, inferior, manual, horizontal].map(indexMovement);
  const ids = (area, query) => search(library, query, { category: "mobility", area }).results.map(r => r.entry.motion.id);
  assert.deepEqual(ids("Wrist", "wrist traction"), [manual.id]);
  assert.deepEqual(new Set(ids("Shoulder", "shoulder distraction")), new Set([overhead.id, inferior.id, horizontal.id]));
  for (const source of [overhead, inferior, manual]) {
    const links = relationships.get(source.id);
    assert.ok(links.some(link => link.id === (source === manual ? "active-wrist-flexion-and-extension" : horizontal.id)));
    assert.deepEqual(source.keyframes.at(-1).dofs, source.keyframes[0].dofs);
    for (const key of source.keyframes) {
      assert.ok(key.label && key.cue);
      assert.deepEqual(key.active_muscles, { primary: [], secondary: [] });
    }
  }
});

const axis = object => new THREE.Vector3(0, 1, 0).applyQuaternion(object.quaternion);

for (const side of ["L", "R"]) {
  const sign = side === "L" ? 1 : -1;
  const root = new THREE.Group();
  function bone(name, x, y, z) {
    const obj = new THREE.Bone();
    obj.name = name + "_" + side;
    obj.position.set(x * sign, y, z);
    root.add(obj);
    return obj;
  }
  const elbow = bone("forearm", 0.25, 1.5, 0.2);
  const wrist = bone("hand", 0.25, 1.7, 0.35);
  bone("index_01", 0.25, 1.8, 0.39);
  bone("pinky_01", 0.25, 1.76, 0.44);
  const shoulder = bone("upper_arm", 0.175, 1.07, 0);
  const foot = bone("forefoot", 0.16, 0.02, 0.58);
  bone("shin", 0.15, 0.47, 0.44);
  const left = new THREE.Vector3(-0.16, 0.9, 0.18);
  const right = new THREE.Vector3(0.16, 0.9, 0.18);
  const grip = side === "L" ? left : right;

  test("wrist cuff " + side + " follows the forearm, hand grip remains a separate route", () => {
    const spec = { kind: "resistance_band", attach: "wrist_to_pole_" + side };
    const parts = createTrainingProp(spec);
    const [cuff, band, cue] = parts;
    const pole = { kind: "pole", position_m: [sign * 0.5, -1, 0], size_m: [0.04, 0.04, 2.2] };
    updateTrainingProp(spec, parts, root, left, right, []);
    assert.ok(parts.every(obj => !obj.visible));
    updateTrainingProp(spec, parts, root, left, right, [pole]);
    assert.ok(parts.every(obj => obj.visible));
    const forearm = wrist.position.clone().sub(elbow.position).normalize();
    assert.ok(axis(cuff).dot(forearm) > 0.999);
    assert.ok(Math.abs(wrist.position.clone().sub(cuff.position).dot(forearm) - 0.029) < 1e-6);
    const end = band.localToWorld(new THREE.Vector3(0, 0.5, 0));
    assert.ok(end.distanceTo(new THREE.Vector3(sign * 0.5, 2.176, 1)) < 1e-6);
    assert.ok(axis(cue).dot(end.sub(cue.position).normalize()) > 0.999);
    const hand = { ...spec, attach: "hand_" + side };
    const legacy = createTrainingProp(hand);
    updateTrainingProp(hand, legacy, root, left, right, [pole]);
    assert.equal(legacy.length, 1);
    assert.ok(legacy[0].localToWorld(new THREE.Vector3(0, 0.5, 0)).distanceTo(grip) < 1e-6);
  });

  test("foot strap " + side + " passes over the same shoulder and follows the opposite grip", () => {
    const spec = { kind: "resistance_band", attach: "foot_over_shoulder_" + side };
    const parts = createTrainingProp(spec);
    const [strap, cue] = parts;
    const pos = strap.geometry.attributes.position;
    for (const height of [0.94, 0.87]) {
      const l = left.clone(), r = right.clone();
      const helper = side === "L" ? r : l;
      helper.y = height;
      updateTrainingProp(spec, parts, root, l, r);
      assert.ok(axis(cue).y < -0.999);
      assert.ok(pos.getY(0) >= 0 && pos.getY(0) < 0.003);
      assert.ok((pos.getX(0) - foot.position.x) * (pos.getX(2) - foot.position.x) < 0);
      const top = Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i))
        .sort((a, b) => b.y - a.y)[0];
      assert.ok(top.y > shoulder.position.y && top.distanceTo(shoulder.position) < 0.09);
      assert.ok(new THREE.Vector3().fromBufferAttribute(pos, pos.count - 4).distanceTo(helper) < 0.015);
    }
  });
}

test("manual pull cue follows the right forearm only between grasp and release", () => {
  const cue = tractionArrow(), elbow = new THREE.Bone(), wrist = new THREE.Bone();
  wrist.position.set(0.22, 0, 0.08);
  const along = wrist.position.clone().normalize();
  for (const t of [0, 1.4, 2.6, 3.5, 4.5, 5, 6]) {
    updateWristArrow(cue, wrist, elbow, manual.keyframes, t);
    assert.equal(cue.visible, t > 2 && t < 5);
    if (cue.visible) {
      assert.ok(axis(cue).dot(along) > 0.999);
      assert.ok(cue.position.clone().sub(wrist.position).dot(along) > 0.15);
    }
  }
});
