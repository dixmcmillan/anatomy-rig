import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer } from "../dist-lib/index.js";

// Exercise real mixer, controls, mesh deformation and prop placement without WebGL.
function makeViewer(entry, gltf) {
  const camera = new THREE.PerspectiveCamera(40, 320 / 256, 0.05, 50);
  const controls = new OrbitControls(camera);
  controls.minDistance = 0.65;
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    camera, controls,
    container: { clientWidth: 320, clientHeight: 256 },
    renderer: { setSize() {} },
    scene: new THREE.Scene(),
    manifest: { motions: [entry] },
    loader: { loadAsync: async () => gltf },
    assetBaseUrl: "/assets",
    motionVersion: new Map(),
    motionLoadSeq: 0,
    playing: false,
    showProps: true,
    propGroup: new THREE.Group(),
    apparatusGroup: new THREE.Group(),
    accessoryGroup: new THREE.Group(),
    accessoryBindings: [],
    accessoryKey: "",
    apparatusKey: "",
    muscleMaterials: new Map(),
    restMuscleColors: new Map(),
    attachBodySurfaceShader() {},
    emitFrameState() {},
  });
  viewer.setupProps();
  return viewer;
}

function cameraState(viewer) {
  return [...viewer.camera.position.toArray(), ...viewer.controls.target.toArray()];
}

function projectedBounds(viewer) {
  viewer.camera.updateMatrixWorld();
  const point = new THREE.Vector3();
  const box = new THREE.Box3();
  for (const root of [viewer.currentRoot, viewer.propGroup]) {
    root.updateMatrixWorld(true);
    root.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).project(viewer.camera);
        box.expandByPoint(point);
      }
    });
  }
  return box;
}

function checkFit(viewer, times) {
  const { clientWidth, clientHeight } = viewer.container;
  const view = `${viewer.currentMotion.id} ${viewer.activePreset} at ${clientWidth} × ${clientHeight}`;
  const before = cameraState(viewer);
  const bounds = new THREE.Box3();
  for (const time of times) {
    viewer.seek(time);
    bounds.union(projectedBounds(viewer));
    assert.deepEqual(cameraState(viewer), before, "seeking should not move the camera");
  }
  const { min, max } = bounds;
  assert.ok(min.z > -1 && max.z < 1, `${view} exceeds clipping planes`);
  const extent = Math.max(-min.x, max.x, -min.y, max.y);
  assert.ok(extent < 0.93, `${view} lacks padding at extent ${extent}`);
  assert.ok(extent > 0.72, `${view} too small at extent ${extent}`);
  assert.ok(Math.abs(min.x + max.x) < 0.16 && Math.abs(min.y + max.y) < 0.16, `${view} off-center`);
}

// A standing rest mesh lies down and travels between two identical authored
// phases. Neither rest bounds nor sampling only the phase times can frame it.
function floorMotion() {
  const geometry = new THREE.BoxGeometry(0.4, 1.8, 0.3);
  const count = geometry.attributes.position.count;
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
  const weights = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) weights[i * 4] = 1;
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  const mesh = new THREE.SkinnedMesh(geometry);
  const bone = new THREE.Bone();
  bone.name = "pelvis";
  mesh.add(bone);
  mesh.bind(new THREE.Skeleton([bone]));
  const half = Math.SQRT1_2;
  const clip = new THREE.AnimationClip("floor", 2, [
    new THREE.QuaternionKeyframeTrack("pelvis.quaternion", [0], [half, 0, 0, half]),
    new THREE.VectorKeyframeTrack("pelvis.position", [0, 1, 2], [0, 0.15, 0, 0, 0.4, 0.8, 0, 0.15, 0]),
  ]);
  const entry = {
    id: "floor", glb: "floor.glb", duration_s: 2, loop: true,
    recommended_views: ["side_right"], phases: [{ t: 0 }, { t: 2 }],
  };
  return makeViewer(entry, { scene: mesh, animations: [clip] });
}

test("fits the full skinned clip on load, resize and preset changes without moving on seek", async () => {
  const viewer = floorMotion();
  await viewer.loadMotion("floor");
  assert.equal(viewer.action.time, 0);
  assert.equal(viewer.action.paused, true);
  checkFit(viewer, [0, 0.5, 1, 2]);
  const mobileDistance = viewer.controls.getDistance();
  viewer.container.clientWidth = 512;
  viewer.handleResize();
  assert.ok(viewer.controls.getDistance() < mobileDistance);
  checkFit(viewer, [2, 1, 0]);
  viewer.setCameraPreset("three_quarter", true);
  const direction = viewer.camera.position.clone().sub(viewer.controls.target).normalize();
  assert.ok(direction.distanceTo(new THREE.Vector3(1.95, 0.46, 2.35).normalize()) < 1e-6);
  checkFit(viewer, [1, 2, 0]);
});

test("preserves manual framing and the paused playhead until a preset is requested", async () => {
  const viewer = floorMotion();
  viewer.camera.position.set(-1, 1, 1.5);
  viewer.controls.target.set(0, 0.4, 0);
  viewer.controls.update();
  const manual = cameraState(viewer);
  await viewer.loadMotion("floor", { preserveCamera: true });
  viewer.seek(0.75);
  viewer.container.clientWidth = 512;
  viewer.handleResize();
  assert.deepEqual(cameraState(viewer), manual);
  const position = viewer.pelvisBone.position.clone();
  viewer.setCameraPreset("side_right", true);
  assert.equal(viewer.action.time, 0.75);
  assert.equal(viewer.action.paused, true);
  assert.ok(viewer.pelvisBone.position.equals(position));
  checkFit(viewer, [0, 1, 2]);
});

test("visible props contribute to the fit and hidden props and floor scenery do not", async () => {
  const viewer = floorMotion();
  viewer.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(100, 100)));
  viewer.manifest.motions[0].apparatus = [
    { id: "bar", kind: "bar", size_m: [3, 0.04, 0.04], position_m: [0, -0.8, 0.6] },
  ];
  await viewer.loadMotion("floor");
  viewer.setCameraPreset("front", true);
  checkFit(viewer, [0, 1, 2]);
  const withProp = viewer.controls.getDistance();
  viewer.setPropsVisible(false);
  assert.ok(viewer.controls.getDistance() < withProp);
  checkFit(viewer, [0, 1, 2]);
  viewer.setPropsVisible(true);
  assert.ok(Math.abs(viewer.controls.getDistance() - withProp) < 1e-6);
});

// CI can run the synthetic cases without Blender. Also check the public clips
// when make build has generated them locally.
const assets = new URL("../../dist/", import.meta.url);
const manifestPath = new URL("motions/manifest.json", assets);
test("public seated, prone, standing and overhead poses fit phone and wide views", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  for (const [id, secondView] of [
    ["90-90-hip-pails-rails", "front"],
    ["push-up", "three_quarter"],
    ["bodyweight-squat", "side_right"],
    ["overhead-press", "three_quarter"],
    ["modified-90-90-liftoff-rollover", "side_right"],
  ]) {
    const entry = motions.find((m) => m.id === id);
    const data = fs.readFileSync(new URL(entry.glb, assets));
    const gltf = await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), "");
    const viewer = makeViewer(entry, gltf);
    await viewer.loadMotion(id);
    const times = entry.phases.map((p) => p.t);
    if (id === "modified-90-90-liftoff-rollover") times.push(2.2, 6.6);
    for (const [width, height] of [[320, 256], [960, 480]]) {
      Object.assign(viewer.container, { clientWidth: width, clientHeight: height });
      viewer.handleResize();
      for (const preset of [entry.recommended_views[0], secondView]) {
        viewer.setCameraPreset(preset, true);
        checkFit(viewer, times);
      }
    }
  }
});
