import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, CylinderGeometry, Mesh, Vector3 } from "three";
import { createServer } from "vite";
import { validateMotionManifest } from "../dist-lib/registry.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { Cane, caneGrip } = await vite.ssrLoadModule("/src/cane.ts");
const { serializeMotionDocument, validateImportedMotion } = await vite.ssrLoadModule("/src/studio.ts");
const { isPrototype } = await vite.ssrLoadModule("/src/discovery.ts");
const { reviewBatches } = await vite.ssrLoadModule("/src/review-batches.ts");
await vite.close();

const read = file => JSON.parse(readFileSync(new URL("../../" + file, import.meta.url)));
const rig = read("schemas/rig-schema.json");
const walk = read("motions/cane-assisted-walking.json");

// A hand with the handle running forward, placed so its grip lands on the target.
function handAt(target) {
  const hand = {
    palmCenter: new Vector3(), palmNormal: new Vector3(0, -1, 0), fingerDir: new Vector3(-1, 0, 0), radialDir: new Vector3(0, 0, 1),
  };
  hand.palmCenter.copy(target).sub(caneGrip(hand));
  return hand;
}

test("a planted tip ignores the hand and a rounded cap rolls where a flat one digs in", () => {
  const cane = new Cane();
  const track = [{ t: 0, position_m: [-0.3, -0.2, 0] }, { t: 1, position_m: [-0.3, -0.2, 0] }];
  const contact = new Vector3(-0.3, 0, 0.2);
  const cap = cane.getObjectByName("cap");
  const { radius } = cap.geometry.parameters;
  // The same width with a flat face, turned about its center on the floor.
  const flat = new Mesh(new CylinderGeometry(radius, radius, 0.02, 64).translate(0, 0.01, 0));
  flat.position.copy(contact);
  let deepest = 0;
  for (const lean of [-0.25, 0, 0.25]) {
    cane.place(track, 0.5, handAt(contact.clone().add(new Vector3(0.02, 0.86, lean))));
    cane.updateMatrixWorld(true);
    assert.ok(cap.getWorldPosition(new Vector3()).distanceTo(contact.clone().setY(radius)) < 1e-9);
    const low = new Box3().setFromObject(cap, true).min.y;
    assert.ok(low > -1e-7 && low < 0.0002, "cap at " + low);
    assert.ok(Math.abs(cane.gripPoint.getWorldPosition(new Vector3()).distanceTo(cane.position) - cane.gripPoint.position.length()) < 1e-9);
    flat.quaternion.copy(cane.quaternion);
    deepest = Math.min(deepest, new Box3().setFromObject(flat, true).min.y);
  }
  assert.ok(deepest < -0.003, "flat cap depth " + deepest);
});

test("Studio and the registry keep a cane's tip track and reject one that cannot be drawn", () => {
  const tip = walk.accessories[0].tip_track;
  const cases = [
    [walk.accessories, true],
    [[{ kind: "cane", attach: "hand_L", tip_track: tip }], true],
    [[{ kind: "cane", attach: "hand_R" }], false],
    [[{ kind: "cane", attach: "pelvis", tip_track: tip }], false],
    [[{ kind: "dowel", attach: "hand_R", tip_track: tip }], false],
    [[{ kind: "cane", attach: "hand_R", tip_track: [{ t: 0, position_m: [0, 0, -0.01] }] }], false],
    [[{ kind: "cane", attach: "hand_R", tip_track: [{ t: 0, position_m: [0, 0, 0] }, { t: 99, position_m: [0, 0, 0] }] }], false],
  ];
  for (const [accessories, ok] of cases) {
    const doc = { ...walk, accessories };
    const manifest = {
      schema_version: rig.schema_version, base_figure: "base.glb", muscle_zones: rig.muscle_zones,
      motions: [{ ...doc, phases: doc.keyframes, glb: "walk.glb" }],
    };
    const imported = validateImportedMotion(doc, rig);
    assert.equal(validateMotionManifest(manifest).ok, ok, JSON.stringify(accessories).slice(0, 90));
    assert.equal(imported.ok, ok);
    if (ok) assert.deepEqual(JSON.parse(serializeMotionDocument(imported.motion)).accessories, accessories);
  }
});

test("the tip lifts and lands with the left foot while the right foot is planted", () => {
  const tip = walk.accessories[0].tip_track;
  const still = (a, b) => JSON.stringify(a.position_m) === JSON.stringify(b.position_m);
  const plants = tip.slice(1).flatMap((key, i) => still(tip[i], key) ? [[tip[i].t, key.t]] : []);
  const pins = t => walk.keyframes.findLast(k => k.t <= t + 1e-9).floor_pins;
  assert.equal(plants.length, 4, "one setup and three landings");
  assert.equal(plants.at(-1)[1], walk.duration_s);
  for (const [i, [from, to]] of plants.entries()) {
    // A pin holds a flat sole. The heel lands with the cane, and the sole comes down within 0.15 s.
    assert.ok(pins(from).includes("foot_R") && pins(from + 0.15).includes("foot_L"), "landing at " + from);
    if (to < walk.duration_s) assert.deepEqual(pins(to + 0.05), ["foot_R"], "lift at " + to);
    const during = walk.keyframes.filter(k => k.t > from && k.t < to);
    // The left sole stays flat until its heel peels, just before the cane lifts with the toes.
    assert.ok(during.every(k => k.t < from + 0.15 || k.t > to - 0.3 || k.floor_pins.includes("foot_L")), "left support from " + from);
    // The right foot steps through between two cane swings.
    if (i === 1 || i === 2) assert.ok(during.some(k => !k.floor_pins.includes("foot_R")), "right step from " + from);
  }
});

test("a shelved clip stays out of the library and in the review batches, and the cane walk is listed", () => {
  const shelved = read("motions/seated-shin-grab-stretch.json");
  assert.ok(isPrototype(shelved) && !isPrototype(walk));
  const batched = reviewBatches([read("motions/farmers-walk.json"), shelved]).flatMap(b => b.entries);
  assert.ok(batched.includes(shelved));
});
