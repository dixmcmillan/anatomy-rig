import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";

import { MovementViewer } from "../dist-lib/index.js";

const motion = JSON.parse(readFileSync(new URL("../../motions/90-90-hip-pails-rails.json", import.meta.url), "utf8"));
const entry = { ...motion, glb: `motions/${motion.id}.glb`, phases: motion.keyframes };

async function loadPausedViewer(loop = entry.loop, duration = entry.duration_s) {
  // The authored start and end have identical poses. Use a distinct pose at
  // each end so a mixer reset is detectable even without Blender or WebGL.
  const scene = new THREE.Group();
  const clip = new THREE.AnimationClip(entry.id, -1, [
    new THREE.NumberKeyframeTrack(".position[x]", [0, duration], [0, 1]),
  ]);
  const phases = [...entry.phases.slice(0, -1), { ...entry.phases.at(-1), t: duration }];
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    manifest: { motions: [{ ...entry, loop, duration_s: duration, phases }] },
    assetBaseUrl: "/assets",
    motionVersion: new Map(),
    motionLoadSeq: 0,
    loader: { loadAsync: async () => ({ scene, animations: [clip] }) },
    scene: new THREE.Scene(),
    playing: false,
    speed: 1,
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

// Like a GLB, the clip derives its duration from Float32 track times.
for (const end of [7.2, 7]) {
  test(`a one-way GLB keeps looping its final range through ${end}s`, async () => {
    const viewer = await loadPausedViewer(false, end);
    const phase = entry.phases.at(-2);
    const start = phase.t;
    const beforeEnd = end - 1e-6;
    viewer.setLoopRange({ start, end });
    viewer.play();
    for (let i = 0; i < 2; i++) {
      viewer.advancePlayback(beforeEnd - start);
      assert.equal(viewer.action.time, beforeEnd, "must not wrap early");
      viewer.advancePlayback(1 / 60);
      assert.equal(viewer.action.time, start);
      assert.ok(Math.abs(viewer.currentRoot.position.x - start / end) < 1e-6);
      viewer.emitFrameState();
      assertPhase(viewer, phase);
    }
  });
}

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

test("a phase loop keeps its own caption and highlights at the loop end", async () => {
  const viewer = await loadPausedViewer();
  const [phase, next] = entry.phases.slice(1);
  viewer.setLoopRange({ start: phase.t, end: next.t });
  viewer.play();
  for (let lap = 0; lap < 2; lap++) {
    // Land inside the 0.1 ms before the end, where the next phase would already count.
    viewer.advancePlayback(next.t - 5e-5 - viewer.action.time);
    viewer.emitFrameState();
    assert.ok(viewer.action.time < next.t, "must not wrap early");
    assertPhase(viewer, phase);
    viewer.advancePlayback(1 / 60);
    viewer.emitFrameState();
    assert.equal(viewer.action.time, phase.t);
    assertPhase(viewer, phase);
  }

  // A paused frame on the end itself still belongs to the loop.
  viewer.pause();
  viewer.seek(next.t);
  assertPhase(viewer, phase);
  viewer.setLoopRange(null);
  assertPhase(viewer, next);
});
