import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "three";
import { createServer } from "vite";
import { validateMotionManifest } from "../dist-lib/registry.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { Sled, sledTravel } = await vite.ssrLoadModule("/src/sled.ts");
const { serializeMotionDocument, validateImportedMotion } = await vite.ssrLoadModule("/src/studio.ts");
const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
await vite.close();

const read = file => JSON.parse(readFileSync(new URL("../../" + file, import.meta.url)));
const rig = read("schemas/rig-schema.json");
const drag = read("motions/forward-sled-drag.json");
const walk = read("motions/farmers-walk.json");

test("Studio and the registry accept a waist tow and reject a hand attachment", () => {
  for (const attach of ["pelvis", "hand_L"]) {
    const doc = { ...drag, accessories: [{ kind: "sled", attach }] };
    const manifest = {
      schema_version: rig.schema_version, base_figure: "base.glb", muscle_zones: rig.muscle_zones,
      motions: [{ ...doc, phases: doc.keyframes, glb: "drag.glb" }],
    };
    const imported = validateImportedMotion(doc, rig);
    assert.equal(validateMotionManifest(manifest).ok, attach === "pelvis");
    assert.equal(imported.ok, attach === "pelvis");
    if (imported.ok) assert.deepEqual(JSON.parse(serializeMotionDocument(imported.motion)).accessories, drag.accessories);
  }
});

test("sled aliases find the tow and link back to the loaded walk", () => {
  const entries = [drag, walk].map(indexMovement);
  for (const query of ["sled pull", "belt drag", "resisted walk"]) {
    assert.equal(search(entries, query).results[0]?.entry.motion.id, drag.id, query);
  }
  assert.equal(search(entries, "", {}, false, { id: drag.id }).results[0]?.entry.motion.id, walk.id);
});

test("a retreating hitch leaves the sled parked and the same two metres of line hanging on every seek", () => {
  const sled = new Sled();
  const pelvis = t => new Vector3(0.045, 0.94, t <= 1 ? t : 1 - 0.04 * (t - 1));
  const track = sledTravel({ duration_s: 2, fps: 25 }, pelvis);
  for (const t of [2, 0, 0.125, 1, 2, 1.5, 0, 1]) {
    const p = pelvis(t);
    sled.place(p, track, t);
    const hitch = p.clone().add(new Vector3(0, 0.06, -0.102));
    const eye = sled.load.position.clone();
    eye.y += 0.1;
    assert.ok(eye.z < hitch.z);
    assert.ok(Math.abs(eye.z - (Math.min(1, t) - 0.102 - Math.sqrt(4 - 0.045 ** 2 - 0.9 ** 2))) < 1e-7);
    assert.equal(sled.load.quaternion.w, 1);
    assert.ok(Math.abs(new Box3().setFromObject(sled.load, true).min.y) < 1e-7);

    // Reconstruct the rendered centerline from opposite vertices of each tube ring.
    const { parameters: { radialSegments: sides, heightSegments }, attributes: { position } } = sled.line.geometry;
    const centers = Array.from({ length: heightSegments + 1 }, (_, i) => {
      const k = i * (sides + 1);
      return new Vector3().fromBufferAttribute(position, k).lerp(new Vector3().fromBufferAttribute(position, k + sides / 2), 0.5);
    });
    assert.ok(centers[0].distanceTo(hitch) < 1e-6 && centers.at(-1).distanceTo(eye) < 1e-6);
    const length = centers.slice(1).reduce((sum, c, i) => sum + c.distanceTo(centers[i]), 0);
    assert.ok(Math.abs(length - 2) < 1e-5);
    const sag = (eye.y + hitch.y) / 2 - centers[heightSegments / 2].y;
    assert.ok(t > 1 ? sag > 0.1 : Math.abs(sag) < 1e-6);
  }
});
