import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip, skinReader } from "./geometry.mjs";
import { scanMotion } from "./scan.mjs";

function entry(id) {
  return JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === id);
}
function height(result, name, time) {
  const row = result.trace.find(r => Math.abs(r[0]-time) < 1e-6);
  return row[result.columns.indexOf(name)];
}

test("cached skin matrices agree with Three.js at a bent mid-frame pose", async () => {
  const { mesh, scene, mixer, action } = await loadClip(entry("floor-get-up"));
  action.time = 2.625;
  mixer.update(0);
  scene.updateMatrixWorld(true);
  const skin = skinReader(mesh);
  skin.read();
  const expected = new Vector3();
  for (const {i, p} of skin.vertices) {
    mesh.getVertexPosition(i,expected).applyMatrix4(mesh.matrixWorld);
    assert.ok(p.distanceTo(expected) < 1e-6, "vertex " + i);
  }
});

test("#115 keeps seated support on both transfers and lets the hip rise for Sweep", async () => {
  const report = await scanMotion("floor-get-up");
  for (const t of [1.4,2.6,10.7,11.8])
    for (const part of ["sit_bones","hand_L","foot_R"]) assert.ok(Math.abs(height(report, part, t)) < 4);
  assert.ok(height(report, "sit_bones", 4.2) > 150);
  assert.ok(Math.abs(height(report, "shin_L", 4.2)) < 4);
  assert.deepEqual(report.events.filter(e => ["hover","floor","jump","seam"].includes(e.kind)), []);
});

// Historical detection controls only. Don't require future fixed clips to fail.
const baseline = { skip: process.env.AUDIT_BASELINE !== "1" && "requires affected exports" };
test("#219 catches the toe below the floor on both turns", baseline, async () => {
  const report = await scanMotion("modified-90-90-liftoff-rollover");
  for (const [side,t] of [["R",2.25],["L",6.57]]) {
    assert.ok(report.events.some(e => e.kind === "floor" && e.name === "foot_" + side &&
      Math.abs(t-e.t) < 0.03 && e.value > 400 && e.landmark.startsWith("toe")));
  }
});
test("#220 detects both left-hand dips even with a lower toe, plus hand through foot", baseline, async () => {
  const report = await scanMotion("worlds-greatest-stretch");
  const dips = report.events.filter(e => e.kind === "floor" && e.name === "hand_L");
  assert.ok(dips.some(e => e.start < 0.6 && e.end > 0.6 && e.value > 4 && e.value < 10));
  assert.ok(dips.some(e => e.start < 3.05 && e.end > 3.05 && e.value > 40));
  assert.ok(report.events.some(e => e.kind === "body" && e.name === "hand_L/foot_L" &&
    e.start <= 3.05 && e.end >= 3.05));
});
