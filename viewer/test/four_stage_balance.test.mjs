import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { MovementViewer } from "../dist-lib/index.js";
import { capsuleGap } from "./rigid-grip.mjs";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const motion = read("motions/four-stage-balance-test.json");
const keys = motion.keyframes;
const changes = keys.filter((k, i) => k.label !== keys[i - 1]?.label);
const stages = ["1. Side by side", "2. Semi-tandem", "3. Tandem", "4. One foot"];

test("each placement and release precedes its own unsupported ten seconds", async () => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  const { examinerAt } = await vite.ssrLoadModule("/src/examiner.ts");
  await vite.close();
  assert.equal(motion.loop, false);
  assert.ok(motion.tags.includes("examiner") && motion.tags.includes("four-stage-balance"));
  assert.deepEqual(changes.map(k => k.label), ["Instructions", ...stages.flatMap(title => [
    title, "Reach", "Place", "Steady", "Release", "Ready, begin", "Hold", "Stop", "Assist", "Return", "Let go",
  ]), "Finish"]);
  for (const [i, title] of stages.entries()) {
    const [show, , place, steady, release, ready, hold, stop] = changes.slice(changes.findIndex(k => k.label === title));
    const pins = i === 3 ? ["foot_L"] : ["foot_L", "foot_R"];
    assert.ok(keys.some(k => k.t > place.t && k.t < steady.t && !k.floor_pins.includes("foot_R")));
    for (const k of keys.filter(k => k.t >= steady.t && k.t <= stop.t)) {
      assert.deepEqual(k.floor_pins, pins);
      assert.deepEqual(k.dofs, steady.dofs);
    }
    assert.match(hold.cue, /eyes open/i);
    assert.match(hold.cue, /stop the test.*foot.*support/i);
    assert.equal(stop.t - hold.t, 10);
    for (const [time, cue, elapsed] of [
      [stop.t, "Stop", 10], [show.t, "Show " + (i + 1), 0], [release.t, "Release", 0],
      [hold.t - 0.001, "Ready, begin", 0], [hold.t, "Timing", 0], [stop.t - 0.001, "Timing", 9.999],
      [ready.t, "Ready, begin", 0], [hold.t + 4, "Timing", 4], [place.t, "Support", 0],
    ]) {
      const watch = examinerAt(keys, time);
      assert.equal(watch.cue, cue);
      assert.equal(watch.duration, 10);
      assert.ok(Math.abs(watch.elapsed - elapsed) < 1e-8);
    }
  }
});

// Capture skinned triangles touching the named regions, including boundary faces.
function surface(group, pattern) {
  const mesh = group.getObjectByName("AnatomyFigure");
  const { index, attributes: { skinIndex } } = mesh.geometry;
  const points = new Map();
  const faces = [];
  for (let i = 0; i < index.count; i += 3) {
    const ids = [0, 1, 2].map(j => index.getX(i + j));
    if (!ids.some(id => pattern.test(mesh.skeleton.bones[skinIndex.getX(id)].name))) continue;
    for (const id of ids) if (!points.has(id)) points.set(id, new Vector3());
    faces.push(ids.map(id => points.get(id)));
  }
  return () => {
    for (const [id, p] of points) mesh.getVertexPosition(id, p).applyMatrix4(mesh.matrixWorld);
    return faces;
  };
}

// Test edges in both directions to catch crossings as well as small gaps.
function contact(a, b, where) {
  function distance(from, to) {
    const boxes = to.map(tri => new Box3().setFromPoints(tri).expandByScalar(0.001));
    const bounds = new Box3();
    let gap = Infinity;
    for (const face of from) {
      bounds.setFromPoints(face);
      const near = to.filter((_, i) => boxes[i].intersectsBox(bounds));
      if (!near.length) continue;
      for (let i = 0; i < 3; i++) gap = Math.min(gap, capsuleGap(near, face[i], face[(i + 1) % 3], 0));
    }
    return gap;
  }
  const gap = Math.min(distance(a, b), distance(b, a));
  assert.ok(gap > 0 && gap < 0.001, where + " gap in mm " + gap * 1000);
}

for (const baked of [false, true]) {
  const file = new URL(baked ? "dist/motions/" + motion.id + ".glb" : "dist/base-figure.glb", root);
  test((baked ? "View" : "Studio") + " shows the stance, grasps the moving arm and clears it before timing", {
    skip: !existsSync(file) && "run make build for surface checks",
  }, async () => {
    const viewer = Object.assign(Object.create(MovementViewer.prototype), {
      scene: new Scene(), showProps: true, playing: false,
      propGroup: new Group(), apparatusGroup: new Group(), accessoryGroup: new Group(),
      accessoryBindings: [], motionVersion: new Map(), motionLoadSeq: 0, assetBaseUrl: "/assets",
      muscleMaterials: new Map(), restMuscleColors: new Map(),
      attachBodySurfaceShader() {}, frameLoadedMotion() {}, emitFrameState() {},
      loader: { loadAsync: () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "") },
    });
    viewer.setupProps();
    if (baked) {
      viewer.manifest = read("dist/motions/manifest.json");
      await viewer.loadMotion(motion.id);
    } else {
      viewer.rigSchema = read("schemas/rig-schema.json");
      await viewer.loadMotionDraft(motion);
    }
    const participant = viewer.currentRoot, examiner = viewer.examiner;
    const palm = surface(examiner, /^(hand|palm).*_L$/), arm = surface(participant, /^forearm.*_R$/);
    const stance = [participant, examiner].map(group => {
      const toe = surface(group, /^toe_1_02_L$/), mid = surface(group, /^midfoot_R$/);
      const toes = surface(group, /^toe_.*_L$/), heel = surface(group, /^hindfoot_R$/);
      const left = surface(group, /^(.*foot|toe.*)_L$/), right = surface(group, /^(.*foot|toe.*)_R$/);
      return (i, t) => {
        assert.ok(Math.abs(new Box3().setFromPoints(left().flat()).min.y) < 0.001);
        const height = new Box3().setFromPoints(right().flat()).min.y;
        assert.ok(i === 3 ? height > 0.1 : Math.abs(height) < 0.001, "right sole at " + t);
        if (i === 0) contact(left(), right(), "side by side at " + t);
        if (i === 1) contact(toe(), mid(), "instep at " + t);
        if (i === 2) contact(toes(), heel(), "tandem at " + t);
      };
    });
    function seek(t) {
      viewer.seek(t);
      participant.updateMatrixWorld(true);
      examiner.updateMatrixWorld(true);
      return t;
    }
    for (const [i, title] of stages.entries()) {
      const [show, reach, place, steady, release, ready, hold, stop, , back] = changes.slice(changes.findIndex(k => k.label === title));
      stance[1](i, seek((show.t + reach.t) / 2));
      for (const t of [place.t, place.t + 1 + 0.5 / motion.fps, steady.t, release.t, back.t + 1.1]) {
        seek(t);
        contact(palm(), arm(), "palm at " + t);
      }
      for (const t of [ready.t, hold.t + 5, stop.t]) {
        stance[0](i, seek(t));
        const box = new Box3().setFromPoints(arm().flat());
        assert.ok(palm().flat().every(p => box.distanceToPoint(p) > 0.08), "release at " + t);
      }
    }
  });
}
