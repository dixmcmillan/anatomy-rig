import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

test("side-lying support clears the head and keeps the stacked feet distinct", async () => {
  for (const [id, pair] of [
    ["side-lying-lateral-leg-raise", "hand_R/head"],
    ["side-lying-clamshell", "foot_L/foot_R"],
    ["sleeper-shoulder-ir-pails-rails", "foot_L/foot_R"],
  ]) {
    const { events } = await scanMotion(id);
    assert.deepEqual(events.filter(e => e.kind === "body" && e.name === pair), [], id);
  }
});

test("both soles stay planted through a kickstand squat and mirrored split stances", async () => {
  for (const id of ["lateral-kickstand-squat", "split-stance-horizontal-band-row", "split-stance-lateral-band-row"]) {
    const { trace, columns } = await scanMotion(id);
    for (const foot of ["foot_L", "foot_R"]) {
      const i = columns.indexOf(foot);
      assert.ok(trace.every(row => Math.abs(row[i]) < 4), id + " " + foot);
    }
  }
});

test("the suitcase step clears the floor and still lifts the marching foot", async () => {
  const { trace, columns } = await scanMotion("suitcase-step-and-balance");
  const heights = trace.map(row => row[columns.indexOf("foot_R")]);
  assert.ok(Math.min(...heights) > -4);
  assert.ok(Math.max(...heights) > 350);
});

test("the clamshell keeps the heels together as the top knee opens", async () => {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const entry = motions.find(m => m.id === "side-lying-clamshell");
  const { mesh, scene, action, mixer } = await loadClip(entry);
  const skin = skinReader(mesh);
  const heel = side => skin.vertices.filter(v => v.bone === "hindfoot_" + side);
  const left = heel("L"), right = heel("R");
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    assert.ok(left.some(a => right.some(b => a.p.distanceToSquared(b.p) < 0.008 ** 2)),
      "heels separated at " + t + " s");
  }
});
