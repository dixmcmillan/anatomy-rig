import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { MovementViewer } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const motion = read("motions/timed-up-and-go.json");
const keys = motion.keyframes;
const first = label => keys.find(k => k.label === label);

test("the TUG watch starts before rising and stops only at the seated hold", async () => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  const { examinerAt } = await vite.ssrLoadModule("/src/examiner.ts");
  await vite.close();
  assert.equal(motion.loop, false);
  assert.ok(motion.tags.includes("examiner"));
  assert.ok(motion.tags.includes("tug"));
  assert.deepEqual(keys.filter((k, i) => k.label !== keys[i - 1]?.label).map(k => k.label),
    ["Setup", "Route", "Go", "Walk out", "Turn", "Walk back", "Face out", "Sit", "Stop"]);
  const go = first("Go").t, stop = first("Stop").t;
  assert.ok(go > 0 && stop < motion.duration_s);
  for (const [i, k] of keys.entries()) {
    if (k.t <= go || k.t >= stop) {
      assert.deepEqual(k.dofs, keys[0].dofs);
      assert.deepEqual(k.pelvis_offset_m, keys[0].pelvis_offset_m);
    }
    if (i) {
      const prev = keys[i - 1];
      assert.ok(prev.floor_pins.some(pin => k.floor_pins.includes(pin)), "support at " + k.t);
      assert.ok(k.heading_deg >= prev.heading_deg && k.heading_deg - prev.heading_deg < 20);
    }
  }
  assert.equal(first("Face out").heading_deg, 180);
  assert.ok(first("Sit").dofs.knee_flexion_L < 20);
  assert.equal(first("Sit").heading_deg, 360);
  for (const [time, cue] of [[stop, "Stop"], [go - 0.00001, "Setup"], [go, "Go"],
    [first("Walk out").t, "Timing"], [stop - 0.00001, "Timing"], [motion.duration_s, "Stop"], [0, "Setup"]]) {
    const state = examinerAt(keys, time);
    assert.equal(state.cue, cue);
    assert.equal(state.elapsed, Math.max(0, Math.min(time, stop) - go));
  }
});

function setup() {
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    currentMotion: motion, scene: new Scene(), showProps: true, playing: false,
    propGroup: new Group(), apparatusGroup: new Group(), accessoryGroup: new Group(),
    accessoryBindings: [], motionVersion: new Map(), motionLoadSeq: 0, assetBaseUrl: "/assets",
    muscleMaterials: new Map(), restMuscleColors: new Map(),
    attachBodySurfaceShader() {}, frameLoadedMotion() {}, emitFrameState() {},
  });
  viewer.setupProps();
  return viewer;
}

test("the stripe stays three metres from the front of the armchair", () => {
  const viewer = setup();
  viewer.syncApparatusProps();
  const chair = viewer.apparatusGroup.children[0];
  chair.updateMatrixWorld(true);
  const seat = new Box3().setFromObject(chair.children[0]);
  const line = chair.getObjectByName("3 m line").getWorldPosition(new Vector3());
  assert.ok(Math.abs(line.z - seat.max.z - 3) < 1e-6);
  assert.ok(line.y < 0.005);
  const rails = chair.children.map(c => new Box3().setFromObject(c))
    .filter(b => b.min.y > seat.max.y + 0.15 && b.getSize(new Vector3()).z > 0.3);
  assert.equal(rails.length, 2);
  assert.ok(rails[0].max.x < 0 && rails[1].min.x > 0);
});

for (const baked of [false, true]) {
  const file = new URL(baked ? "dist/motions/timed-up-and-go.glb" : "dist/base-figure.glb", root);
  test((baked ? "View" : "Studio") + " reaches the line, returns beside the examiner and replays seated", {
    skip: !existsSync(file) && "run make build for solved contacts",
  }, async () => {
    const viewer = setup();
    viewer.loader = { loadAsync: () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "") };
    if (baked) {
      viewer.manifest = read("dist/motions/manifest.json");
      await viewer.loadMotion(motion.id);
    } else {
      viewer.rigSchema = read("schemas/rig-schema.json");
      await viewer.loadMotionDraft(motion);
    }
    const position = (root, name) => root.getObjectByName(name).getWorldPosition(new Vector3());
    const start = position(viewer.currentRoot, "pelvis");
    const mark = position(viewer.apparatusGroup, "3 m line").z;
    const seat = new Box3().setFromObject(viewer.apparatusGroup.children[0].children[0]);
    const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
    const point = new Vector3();
    const target = viewer.examiner;
    const feet = ["L", "R"].map(s => target.getObjectByName("shoe_" + s));
    const anchors = [];
    const walk = first("Walk out").t, sit = first("Sit").t;
    let reached = false;
    const lifted = new Set();
    for (const [i, key] of keys.entries()) {
      const next = keys[i + 1] ?? key;
      for (const time of [key.t, (key.t + next.t) / 2]) {
        viewer.seek(time);
        const hip = position(viewer.currentRoot, "pelvis");
        const examiner = position(target, "pelvis");
        assert.ok(examiner.x - hip.x > 0.65 && examiner.x - hip.x < 1, "alongside at " + time);
        if (time >= walk && time < sit) {
          assert.ok(Math.abs(examiner.z - hip.z) < 0.002, "matching travel at " + time);
        } else {
          assert.ok(examiner.y > 0.9, "standing through transfers at " + time);
        }
        if (time === first("Turn").t) {
          const shoe = new Box3().setFromObject(feet[1], true);
          assert.ok(shoe.min.z <= mark && mark <= shoe.max.z, "right shoe on the line before turning");
        }
        if (key.label === "Turn" && hip.z >= mark) reached = true;
        if (time === first("Go").t || time === first("Stop").t) {
          let gap = Infinity;
          viewer.currentRoot.updateMatrixWorld(true);
          for (let i = 0; i < body.geometry.attributes.position.count; i++) {
            body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld);
            assert.ok(!seat.containsPoint(point));
            gap = Math.min(gap, seat.distanceToPoint(point));
          }
          assert.ok(gap < 0.002, "seated at " + time);
        }
        for (const [j, shoe] of feet.entries()) {
          const side = "LR"[j];
          const pin = "foot_" + side;
          const planted = key.floor_pins.includes(pin) && (time === key.t || next.floor_pins.includes(pin));
          const sole = new Box3().setFromObject(shoe, true);
          assert.ok(sole.min.y >= -0.001, "shoe below floor at " + time);
          if (planted) {
            anchors[j] ??= shoe.position.clone();
            assert.ok(sole.min.y < 0.001 && anchors[j].distanceTo(shoe.position) < 0.001, pin + " at " + time);
          } else {
            anchors[j] = null;
            if (sole.min.y > 0.03) lifted.add(side);
          }
        }
      }
    }
    assert.ok(reached);
    assert.equal(lifted.size, 2);
    assert.ok(start.distanceTo(position(viewer.currentRoot, "pelvis")) < 0.001);
    viewer.play();
    assert.equal(viewer.getCurrentPlaybackTime(), 0);
    assert.ok(start.distanceTo(position(viewer.currentRoot, "pelvis")) < 0.001);
  });
}
