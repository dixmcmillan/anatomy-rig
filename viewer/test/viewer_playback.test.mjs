import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";

import { MovementViewer } from "../dist-lib/index.js";

const motion = JSON.parse(readFileSync(new URL("../../motions/90-90-hip-pails-rails.json", import.meta.url), "utf8"));
const entry = { ...motion, glb: `motions/${motion.id}.glb`, phases: motion.keyframes };

async function loadPausedViewer(loop = entry.loop) {
  // The authored start and end have identical poses. Use a distinct pose at
  // each end so a mixer reset is detectable even without Blender or WebGL.
  const scene = new THREE.Group();
  const clip = new THREE.AnimationClip(entry.id, entry.duration_s, [
    new THREE.NumberKeyframeTrack(".position[x]", [0, entry.duration_s], [0, 1]),
  ]);
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    manifest: { motions: [{ ...entry, loop }] },
    assetBaseUrl: "/assets",
    motionVersion: new Map(),
    motionLoadSeq: 0,
    loader: { loadAsync: async () => ({ scene, animations: [clip] }) },
    scene: new THREE.Scene(),
    playing: false,
    frameListeners: new Set(),
    autoMuscleHighlight: true,
    muscleMaterials: new Map(),
    restMuscleColors: new Map(),
    muscleZoneIndex: new Map([["gluteus_medius_L", 1], ["gluteus_medius_R", 2]]),
    muscleStateArray: new Float32Array(3),
    themePalette: { id: "dark" },
    updateProps() {},
  });
  await viewer.loadMotion(entry.id, { preserveCamera: true });
  return viewer;
}

function assertPhase(viewer, phase) {
  const state = viewer.getFrameState();
  assert.equal(state.phaseLabel, phase.label);
  assert.equal(state.cue, phase.cue);
  assert.deepEqual(state.primaryMuscles, phase.active_muscles.primary);
  assert.deepEqual(state.secondaryMuscles, phase.active_muscles.secondary);
}

test("paused GLB seek holds Return Upright at 7s until seeking back to zero", async () => {
  const viewer = await loadPausedViewer();
  viewer.pause();
  viewer.seek(7);

  function assertEndpoint() {
    assert.equal(viewer.getFrameState().time, 7);
    assert.equal(viewer.getFrameState().playing, false);
    assert.equal(viewer.currentRoot.position.x, 1);
    assertPhase(viewer, entry.phases.at(-1));
    assert.deepEqual([...viewer.muscleStateArray], [0, 1, 0]);
  }
  assertEndpoint();
  viewer.emitFrameState(); // Paused ticks emit again without advancing the mixer.
  assertEndpoint();

  viewer.seek(0);
  assert.equal(viewer.getFrameState().time, 0);
  assert.equal(viewer.currentRoot.position.x, 0);
  assertPhase(viewer, entry.phases[0]);
  assert.deepEqual([...viewer.muscleStateArray], [0, 1, 1]);
});

test("a one-way GLB stops in the final pose and replays only on request", async () => {
  const viewer = await loadPausedViewer(false);
  viewer.play();
  viewer.mixer.update(entry.duration_s + 0.1);
  assert.equal(viewer.isPlaying(), false);
  assert.equal(viewer.currentRoot.position.x, 1);
  viewer.play();
  viewer.mixer.update(0.1);
  assert.ok(Math.abs(viewer.action.time - 0.1) < 1e-6);
});

test("resuming a looping GLB at its endpoint advances into the first phase", async () => {
  const viewer = await loadPausedViewer();
  viewer.seek(entry.duration_s);
  viewer.play();
  const dt = 1 / entry.fps;
  viewer.mixer.update(dt);
  viewer.emitFrameState();

  assert.equal(viewer.getFrameState().playing, true);
  assert.ok(Math.abs(viewer.getFrameState().time - dt) < 1e-6);
  assert.ok(Math.abs(viewer.currentRoot.position.x - dt / entry.duration_s) < 1e-6);
  assertPhase(viewer, entry.phases[0]);
  assert.deepEqual([...viewer.muscleStateArray], [0, 1, 1]);
});
