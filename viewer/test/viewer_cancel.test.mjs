import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";

import { MovementViewer } from "../dist-lib/index.js";

function createMockViewer({ manifest, loader, loadRigSchema } = {}) {
  const viewer = Object.create(MovementViewer.prototype);
  viewer.manifest = manifest;
  viewer.motionVersion = new Map();
  viewer.assetBaseUrl = "/assets";
  viewer.motionLoadSeq = 0;
  viewer.currentMotion = null;
  viewer.currentRoot = null;
  viewer.mixer = null;
  viewer.action = null;
  viewer.solver = null;
  viewer.draftMotion = null;
  viewer.draftAnchors = null;
  viewer.draftTime = 0;
  viewer.lastDiagnostics = null;
  viewer.loopRange = null;
  viewer.playing = false;
  viewer.scene = new THREE.Scene();
  viewer.bodyShellMaterials = [];
  viewer.muscleMaterials = new Map();
  viewer.restMuscleColors = new Map();
  viewer.loader = loader;
  viewer.loadRigSchema = loadRigSchema ?? (async () => ({ bones: [], dofs: {}, macro_dofs: {}, ik_dofs: {}, muscle_zones: [] }));
  viewer.updateProps = () => {};
  viewer.emitFrameState = () => {};
  return viewer;
}

function makeSquatEntry() {
  return {
    id: "squat",
    name: "Bodyweight Squat",
    description: "Squat",
    glb: "motions/squat.glb",
    fps: 30,
    duration_s: 2.0,
    loop: true,
    recommended_views: [],
    muscles: { primary: [], secondary: [] },
    phases: [{ t: 0, label: "Start", cue: "", active_muscles: { primary: [], secondary: [] } }],
  };
}

function makeDraftDoc(id = "custom-draft") {
  return {
    id,
    name: "Custom Draft",
    fps: 30,
    duration_s: 2.0,
    keyframes: [{ t: 0, label: "Start", dofs: {} }],
  };
}

test("already-canceled loadMotion, loadMotionDraft, and exitDraftMode do not invalidate live in-flight work", async () => {
  const squatEntry = makeSquatEntry();
  const squatScene = new THREE.Group();
  let resolveSquatLoad;
  const squatLoadPromise = new Promise((resolve) => {
    resolveSquatLoad = resolve;
  });

  const loaderCalls = [];
  const viewer = createMockViewer({
    manifest: { base_figure: "base-figure.glb", muscle_zones: [], motions: [squatEntry] },
    loader: {
      async loadAsync(url) {
        loaderCalls.push(url);
        if (url.endsWith("motions/squat.glb")) {
          return squatLoadPromise;
        }
        throw new Error(`Unexpected loader URL: ${url}`);
      },
    },
  });

  // Existing draft state to ensure already-canceled exitDraftMode does not wipe it mid-transition
  const sentinelSolver = { tag: "active-solver" };
  const sentinelDraft = makeDraftDoc("existing-draft");
  viewer.solver = sentinelSolver;
  viewer.draftMotion = sentinelDraft;

  const liveLoad = viewer.loadMotion("squat", { preserveCamera: true });
  assert.equal(viewer.motionLoadSeq, 1);

  const canceledLoadResult = await viewer.loadMotion("squat", {
    preserveCamera: true,
    isCanceled: () => true,
  });
  assert.equal(canceledLoadResult, squatEntry);
  assert.equal(viewer.motionLoadSeq, 1);

  const draftDoc = makeDraftDoc("canceled-draft");
  const canceledDraftResult = await viewer.loadMotionDraft(draftDoc, {
    preserveCamera: true,
    isCanceled: () => true,
  });
  assert.equal(canceledDraftResult.id, "canceled-draft");
  assert.equal(viewer.motionLoadSeq, 1);

  await viewer.exitDraftMode("squat", {
    preserveCamera: true,
    isCanceled: () => true,
  });
  assert.equal(viewer.motionLoadSeq, 1);
  assert.equal(viewer.solver, sentinelSolver);
  assert.equal(viewer.draftMotion, sentinelDraft);
  assert.deepEqual(loaderCalls, ["/assets/motions/squat.glb"]);

  resolveSquatLoad({ scene: squatScene, animations: [] });
  const loaded = await liveLoad;
  assert.equal(loaded, squatEntry);
  assert.equal(viewer.currentMotion, squatEntry);
  assert.equal(viewer.currentRoot, squatScene);
  assert.equal(viewer.solver, null);
  assert.equal(viewer.draftMotion, null);
});

test("loadMotionDraft canceled while awaiting rigSchema leaves existing scene, solver, and draft untouched", async () => {
  let resolveSchema;
  const schemaPromise = new Promise((resolve) => {
    resolveSchema = resolve;
  });
  let loaderCalled = false;
  let canceled = false;

  const existingRoot = new THREE.Group();
  const existingMotion = makeSquatEntry();
  const existingDraft = makeDraftDoc("previous-draft");
  const existingSolver = { tag: "keep-solver" };

  const viewer = createMockViewer({
    manifest: { base_figure: "base-figure.glb", muscle_zones: [], motions: [existingMotion] },
    loadRigSchema: () => schemaPromise,
    loader: {
      async loadAsync() {
        loaderCalled = true;
        return { scene: new THREE.Group(), animations: [] };
      },
    },
  });
  viewer.currentRoot = existingRoot;
  viewer.currentMotion = existingMotion;
  viewer.draftMotion = existingDraft;
  viewer.solver = existingSolver;

  const nextDraft = makeDraftDoc("superseded-draft");
  const draftPromise = viewer.loadMotionDraft(nextDraft, {
    preserveCamera: true,
    isCanceled: () => canceled,
  });

  canceled = true;
  resolveSchema({ bones: [], dofs: {}, macro_dofs: {}, ik_dofs: {}, muscle_zones: [] });
  const result = await draftPromise;

  assert.equal(result, existingMotion);
  assert.equal(loaderCalled, false);
  assert.equal(viewer.currentRoot, existingRoot);
  assert.equal(viewer.currentMotion, existingMotion);
  assert.equal(viewer.draftMotion, existingDraft);
  assert.equal(viewer.solver, existingSolver);
});
