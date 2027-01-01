import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer, motionGuideFor } from "../dist-lib/index.js";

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
    cutawayRequest: 0,
    guidePoint: { value: new THREE.Vector3() },
    cutawaySide: { value: 0 },
    cutawayFocus: { value: false },
    showLat: { value: false },
    showHip: { value: false },
    showKnee: { value: false },
    showSpine: { value: false },
    showSpineMuscles: { value: false },
    showAnkle: { value: false },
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

test("comparison fits both clips and keeps the second pose and lines in sync through reverse seeks", async () => {
  const first = floorMotion(), other = floorMotion();
  await first.loadMotion("floor");
  const soloDistance = first.controls.getDistance();
  // Move the second figure well beyond the original clip's bounds.
  const { animations } = await other.loader.loadAsync();
  animations[0].tracks[1].values[5] = 2.4;
  await other.loadMotion("floor");
  for (const viewer of [first, other]) {
    const tip = new THREE.Bone();
    tip.name = "tip";
    tip.position.y = 0.5;
    viewer.pelvisBone.add(tip);
  }
  other.renderer.render = () => {};
  other.applyMuscleHighlights = () => {};
  first.comparison = { other, timeAt: t => t / 2 };
  first.setComparisonLines([["pelvis", "tip"]]);
  first.setCameraPreset("side_right", true);
  assert.ok(first.controls.getDistance() > soloDistance);
  for (const t of [0, 0.5, 2, 1, 0.5]) {
    first.seek(t);
    first.syncComparisonPose();
    first.renderComparison();
    assert.equal(other.action.time, t / 2);
    assert.ok(other.action.paused);
    assert.deepEqual(first.camera.position, other.camera.position);
    assert.deepEqual(first.camera.projectionMatrix, other.camera.projectionMatrix);
    for (const [i, viewer] of [first, other].entries()) {
      const [start, end] = first.comparison.lines[i].children.filter(obj => obj.isPoints);
      assert.ok(start.position.distanceTo(viewer.pelvisBone.position) < 1e-6);
      const tip = viewer.currentRoot.getObjectByName("tip").getWorldPosition(new THREE.Vector3());
      assert.ok(end.position.distanceTo(tip) < 1e-6);
      const bounds = projectedBounds(viewer);
      assert.ok(bounds.min.x > -1 && bounds.max.x < 1);
    }
  }
  // A direction in place of a preset fits both whole movements when no landmarks are named.
  first.frameComparison([-1, 1, 1]);
  const direction = first.camera.position.clone().sub(first.controls.target).normalize();
  assert.ok(direction.distanceTo(new THREE.Vector3(-1, 1, 1).normalize()) < 1e-6);
  first.renderComparison();
  for (const viewer of [first, other]) {
    const bounds = projectedBounds(viewer);
    assert.ok(bounds.min.x > -1 && bounds.max.x < 1);
  }
  const lines = first.comparison.lines;
  first.setComparisonLines([]);
  assert.ok(lines.every(line => !line.parent));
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

test("one prop can stay visible after hiding all, then a different motion starts fresh", async () => {
  const viewer = floorMotion();
  const entry = viewer.manifest.motions[0];
  entry.accessories = [
    { kind: "kettlebell", attach: "both_hands" },
    { kind: "thigh_band", attach: "thighs" },
  ];
  viewer.manifest.motions.push({
    ...entry, id: "press", accessories: [{ kind: "dumbbell", attach: "both_hands" }],
    apparatus: [{ id: "bench", kind: "bench" }, { id: "armrest", kind: "bench" }],
  });
  await viewer.loadMotion("floor");
  const [bell, band] = viewer.getProps();
  assert.deepEqual([bell.label, band.label], ["Kettlebell", "Thigh band"]);
  const visible = () => viewer.accessoryGroup.children.map(obj => obj.visible && obj.parent.visible);
  viewer.setPropVisible(band.id, false);
  viewer.seek(0.75);
  assert.deepEqual(visible(), [true, false]);
  viewer.setPropsVisible(false);
  assert.deepEqual(visible(), [false, false]);
  viewer.setPropVisible(band.id, true);
  assert.deepEqual(visible(), [false, true]);
  viewer.setPropsVisible(true);
  assert.deepEqual(visible(), [true, true]);

  viewer.setPropsVisible(false);
  await viewer.loadMotion("press");
  assert.deepEqual(visible(), [true, true]);
  assert.throws(() => viewer.setPropVisible(band.id, false), /Unknown prop/);
  const props = viewer.getProps();
  assert.deepEqual(props.map(p => p.label), ["Bench", "Armrest (Bench)", "Dumbbells"]);
  viewer.setPropVisible(props[2].id, false);
  assert.deepEqual(visible(), [false, false]);
  viewer.setPropVisible(props[1].id, false);
  assert.deepEqual(viewer.apparatusGroup.children.map(g => g.visible), [true, false]);
});

test("separate boxes name their kind and matching handheld weights share a toggle", async () => {
  const viewer = floorMotion();
  const entry = viewer.manifest.motions[0];
  entry.apparatus = ["low", "high", "box_l", "box_r"].map(id => ({ id, kind: "box" }));
  entry.accessories = ["hand_L", "hand_R"].map(attach => ({ kind: "kettlebell", attach }));
  await viewer.loadMotion("floor");
  const props = viewer.getProps();
  assert.deepEqual(props.map(p => p.label), ["Low (Box)", "High (Box)", "Boxes", "Kettlebells"]);
  viewer.setPropVisible(props[3].id, false);
  assert.deepEqual(viewer.accessoryGroup.children.map(o => o.visible), [false, false]);
});

test("paired supports share a control and keep a separate anchor", async () => {
  const viewer = floorMotion();
  viewer.manifest.motions[0].apparatus = ["anchor", "left", "right"].map(id => ({ id, kind: "pole" }));
  await viewer.loadMotion("floor");
  const props = viewer.getProps();
  assert.deepEqual(props.map(p => p.label), ["Anchor (Pole)", "Poles"]);
  viewer.setPropVisible(props[1].id, false);
  assert.deepEqual(viewer.apparatusGroup.children.map(g => g.visible), [true, false, false]);
});

test("shared bands and a step exclusive to either pane stay addressable in Compare", async () => {
  const floor = floorMotion(), raised = floorMotion();
  for (const viewer of [floor, raised]) {
    const entry = viewer.manifest.motions[0];
    entry.apparatus = [{ id: "anchor", kind: "pole" }];
    if (viewer === raised) entry.apparatus.push({ id: "step", kind: "box" });
    entry.accessories = [{ kind: "resistance_band", attach: "ankle_glide_to_pole_R" }];
    await viewer.loadMotion("floor");
  }
  for (const first of [floor, raised]) {
    const other = first === floor ? raised : floor;
    first.comparison = { other, timeAt: t => t };
    const props = first.getProps();
    assert.equal(props.length, 3);
    const step = props.find(p => p.id === "apparatus:step");
    assert.equal(step.label, first === raised ? "Box (A)" : "Box (B)");
    first.setPropsVisible(false);
    first.setPropVisible(step.id, true);
    assert.ok(raised.apparatusGroup.visible && raised.apparatusGroup.children[1].visible);
    assert.ok(!raised.apparatusGroup.children[0].visible);
    first.setPropVisible(props.find(p => p.label === "Resistance band").id, true);
    assert.ok([first, other].every(v => v.accessoryGroup.visible));
    first.setPropsVisible(true);
    first.comparison = null;
    assert.equal(floor.getProps().length, 2);
    assert.equal(raised.getProps()[1].label, "Box");
  }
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

test("motion guides freeze setup, follow the actual pose and rewind without playback history", async () => {
  const viewer = floorMotion();
  const { scene, animations } = await viewer.loader.loadAsync();
  scene.name = "AnatomyFigure";
  const wrist = new THREE.Bone();
  wrist.name = "hand_R";
  scene.getObjectByName("pelvis").add(wrist);
  const ribs = new THREE.Bone();
  ribs.name = "spine_thoracic_mid";
  scene.add(ribs);
  // Deliberately move the reference away from the intended steady position.
  animations[0].tracks.push(new THREE.VectorKeyframeTrack("spine_thoracic_mid.position", [0, 2], [0, 1, 0, 0.1, 1, 0]));
  viewer.manifest.motions.push({ ...viewer.manifest.motions[0], id: "shoulder-car" });
  await viewer.loadMotion("shoulder-car");
  const start = scene.getVertexPosition(0, new THREE.Vector3());
  viewer.seek(0.73);
  const view = cameraState(viewer);
  const layers = { path: true, steady: true, start: true };
  viewer.setMotionGuides(layers);
  assert.deepEqual(cameraState(viewer), view);
  assert.equal(viewer.action.time, 0.73);
  assert.ok(viewer.action.paused);
  const g = viewer.guides;
  const trailEnd = () => new THREE.Vector3().fromBufferAttribute(
    g.trail.geometry.attributes.instanceEnd, g.trail.geometry.instanceCount - 1);
  const end = trailEnd();
  for (const t of [1.6, 2, 0.73]) {
    viewer.seek(t);
    assert.ok(g.cursor.position.distanceTo(wrist.getWorldPosition(new THREE.Vector3())) < 1e-6);
    assert.ok(trailEnd().distanceTo(g.cursor.position) < 1e-6);
    assert.ok(g.anchor.position.equals(new THREE.Vector3(0, 1, 0)));
    assert.ok(g.referencePoint.position.equals(ribs.position));
    assert.ok(g.start.getVertexPosition(0, new THREE.Vector3()).distanceTo(start) < 1e-6);
  }
  assert.deepEqual(trailEnd(), end);
  viewer.seek(0);
  assert.equal(g.trail.geometry.instanceCount, 0);
  viewer.setMotionGuides({ ...layers, path: false, start: false });
  assert.ok(!g.path.visible && !g.start.visible && g.steady.visible);
  await viewer.loadMotion("floor");
  assert.equal(g.parent, null);
  assert.equal(viewer.guides, null);
});

test("switching frames removes the chest turn and travel without moving the elbow or the hand", async () => {
  const viewer = floorMotion();
  const { scene, animations } = await viewer.loader.loadAsync();
  scene.name = "AnatomyFigure";
  const chest = new THREE.Bone(), elbow = new THREE.Bone(), hand = new THREE.Bone();
  chest.name = "spine_thoracic_upper";
  elbow.name = "forearm_R";
  hand.name = "middle_01_R";
  hand.position.set(0, 2, 0);
  elbow.position.set(0.3, 0, 0);
  scene.add(hand);
  scene.getObjectByName("pelvis").add(chest);
  chest.add(elbow);
  animations[0].tracks.push(new THREE.QuaternionKeyframeTrack(
    "spine_thoracic_upper.quaternion", [0, 2], [0, 0, 0, 1, 0, 1, 0, 0]));
  viewer.manifest.motions.push({ ...viewer.manifest.motions[0], id: "pull-up" });
  await viewer.loadMotion("pull-up");
  const material = new THREE.MeshStandardMaterial();
  viewer.bodyShellMaterials = [{ material }];
  viewer.seek(0.83);
  const layers = { path: true, steady: true, start: true, landmark: "forearm_R", fade: true };
  const actual = elbow.getWorldPosition(new THREE.Vector3());
  const cursor = () => viewer.guides.cursor.getWorldPosition(new THREE.Vector3());
  viewer.setMotionGuides({ ...layers, frame: "room" });
  assert.ok(viewer.guides.samples.some(p => p.distanceTo(actual) > 0.5));
  assert.ok(cursor().distanceTo(actual) < 1e-6);
  const fit = viewer.guides.framingPoints();
  viewer.setMotionGuides({ ...layers, frame: "chest" });
  assert.deepEqual(viewer.guides.framingPoints(), fit);
  assert.ok(viewer.guides.samples.every(p => p.distanceTo(elbow.position) < 1e-6));
  assert.equal(viewer.action.time, 0.83);
  assert.ok(material.transparent && material.opacity < 1);
  for (const t of [1.9, 0, 0.83]) {
    viewer.seek(t);
    assert.ok(cursor().distanceTo(elbow.getWorldPosition(new THREE.Vector3())) < 1e-6);
    assert.ok(viewer.guidePoint.value.distanceTo(cursor()) < 1e-6);
    assert.ok(viewer.guides.referencePoint.position.equals(hand.position));
  }
  viewer.setMotionGuides(null);
  assert.ok(!material.transparent && material.opacity === 1);
});

// CI can run the synthetic cases without Blender. Also check the public clips
// when make build has generated them locally.
const assets = new URL("../../dist/", import.meta.url);
const manifestPath = new URL("motions/manifest.json", assets);

test("an edited overhead turn redraws the path at the same time and keeps the elbow reference", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const draft = JSON.parse(fs.readFileSync(new URL("../motions/overhead-shoulder-axial-rotation.json", assets)));
  const data = fs.readFileSync(new URL("base-figure.glb", assets));
  const viewer = makeViewer(draft, await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, ""));
  viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
  await viewer.loadMotionDraft(draft, { initialTime: 1, preserveCamera: true });
  viewer.setMotionGuides({ path: true, steady: true, start: false });
  const hand = viewer.guides.cursor.position.clone();
  const elbow = viewer.guides.anchor.position.clone();
  draft.keyframes[1].dofs.shoulder_axial_rotation_R = -20;
  viewer.updateMotionDraft(draft, { preserveTime: true });
  const g = viewer.guides;
  assert.equal(viewer.draftTime, 1);
  assert.ok(g.cursor.position.distanceTo(hand) > 0.04);
  assert.ok(g.samples.some(point => point.distanceTo(g.cursor.position) < 1e-6));
  assert.ok(g.referencePoint.position.distanceTo(elbow) < 0.001);
  viewer.frameMotionGuides();
  viewer.camera.updateMatrixWorld();
  for (const point of [elbow, ...g.samples]) {
    const p = point.clone().project(viewer.camera);
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.9);
  }
});

async function shoulderViewer() {
  const viewer = floorMotion();
  await viewer.loadMotion("floor", { preserveCamera: true });
  const rig = JSON.parse(fs.readFileSync(new URL("../../schemas/rig-schema.json", import.meta.url)));
  const bones = rig.bones.map(({ name, head: [x, y, z] }) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(x, z, -y);
    return bone;
  });
  const figure = new THREE.SkinnedMesh();
  figure.name = "AnatomyFigure";
  figure.add(...bones);
  figure.updateMatrixWorld();
  figure.bind(new THREE.Skeleton(bones));
  viewer.currentRoot = figure;
  const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
  viewer.bodyShellMaterials = [{ material }];
  return viewer;
}

test("shoulder layers mirror the figure, leave the playhead alone and restore the prior orbit", async () => {
  const viewer = await shoulderViewer();
  const { material } = viewer.bodyShellMaterials[0];
  viewer.seek(0.75);
  viewer.camera.position.set(-1, 1.2, 1.5);
  viewer.controls.target.set(0, 0.5, 0);
  viewer.controls.update();
  const before = cameraState(viewer);
  await viewer.setShoulderCutaway({ side: "right", layer: "bones" });
  assert.ok(material.transparent);
  assert.equal(viewer.cutaway.getObjectByName("serratus").visible, false);
  const distance = viewer.controls.getDistance();
  await viewer.setShoulderCutaway({ side: "right", layer: "bones", showLat: true });
  assert.ok(viewer.cutaway.getObjectByName("latissimus").visible);
  assert.equal(viewer.cutaway.getObjectByName("serratus").visible, false);
  assert.ok(viewer.controls.getDistance() > distance);
  await viewer.setShoulderCutaway({ side: "right", layer: "muscles" });
  assert.equal(viewer.cutaway.getObjectByName("latissimus").visible, false);
  assert.ok(Math.abs(viewer.controls.getDistance() - distance) < 1e-6);
  const vertex = () => viewer.cutaway.getObjectByName("scapula").getVertexPosition(0, new THREE.Vector3());
  const right = vertex();
  assert.ok(right.x < 0);
  await viewer.setShoulderCutaway({ side: "left", layer: "muscles", focus: "serratus" });
  assert.ok(vertex().distanceTo(right.multiply(new THREE.Vector3(-1, 1, 1))) < 1e-6);
  assert.ok(viewer.cutaway.getObjectByName("serratus").visible);
  assert.ok(viewer.cutaway.getObjectByName("scapula").material.transparent);
  await viewer.setShoulderCutaway(null);
  assert.equal(viewer.action.time, 0.75);
  assert.ok(viewer.action.paused);
  assert.equal(material.transparent, false);
  assert.ok(cameraState(viewer).every((v, i) => Math.abs(v - before[i]) < 1e-8));
});

test("switching hip and shoulder preserves the original orbit, playhead and independent layers", async () => {
  const viewer = await shoulderViewer();
  viewer.seek(0.75);
  viewer.restoreCameraView({ preset: null, target: [0, 0.8, 0], position: [-1, 1, 2] });
  const before = cameraState(viewer);
  const shoulder = { side: "left", layer: "muscles", showLat: true };
  await viewer.setShoulderCutaway(shoulder);
  const old = viewer.cutaway;
  await viewer.setHipCutaway({ side: "right" });
  assert.ok(!old.parent && !viewer.showLat.value && viewer.showHip.value);
  const bone = viewer.cutaway.getObjectByName("femur");
  assert.ok(bone.geometry.attributes.position.getX(0) < 0);
  await viewer.setHipCutaway({ side: "left", focus: "acetabulum" });
  assert.ok(viewer.cutaway.getObjectByName("femur").geometry.attributes.position.getX(0) > 0);
  assert.ok(!viewer.scene.getObjectById(bone.id) && viewer.cutawayFocus.value);
  viewer.restoreCameraView({ preset: null, target: [0, 1, 0], position: [0, 1, 2] });
  viewer.frameHip();
  assert.ok(viewer.controls.target.x > 0);
  await viewer.setShoulderCutaway(shoulder);
  assert.ok(!viewer.showHip.value && viewer.showLat.value);
  assert.ok(viewer.cutaway.getObjectByName("latissimus").visible);
  assert.ok(viewer.cutaway.getObjectByName("infraspinatus").visible);
  await viewer.setShoulderCutaway(null);
  assert.equal(viewer.action.time, 0.75);
  assert.ok(cameraState(viewer).every((v, i) => Math.abs(v - before[i]) < 1e-8));

  const loading = viewer.setHipCutaway({ side: "right" });
  await viewer.setHipCutaway(null);
  await loading;
  assert.equal(viewer.cutaway, null);
});

test("knee layers pick through faded structures without moving the camera or playhead", async () => {
  const viewer = await shoulderViewer();
  viewer.seek(0.75);
  for (const side of ["left", "right"]) {
    await viewer.setKneeCutaway({ side });
    const knee = viewer.cutaway;
    const camera = cameraState(viewer);
    assert.equal(knee.getObjectByName("acl"), undefined);
    const origin = new THREE.Vector3(knee.sign * 0.1153, 0.4739, 0.0128).add(knee.position);
    const front = (x, y) => new THREE.Raycaster(origin.clone().add(new THREE.Vector3(knee.sign * x, y, 0.2)), new THREE.Vector3(0, 0, -1));
    const top = x => new THREE.Raycaster(origin.clone().add(new THREE.Vector3(knee.sign * x, 0.2, 0)), new THREE.Vector3(0, -1, 0));
    for (const [layer, targets] of Object.entries({
      extensor: { quadricepsTendon: front(0, 0.04), patellarLigament: front(0, -0.03) },
      inside: { acl: front(0.002, -0.012), pcl: front(-0.004, -0.016), medialMeniscus: top(-0.025), lateralMeniscus: top(0.024) },
    })) {
      for (const [focus, ray] of Object.entries(targets)) {
        await viewer.setKneeCutaway({ side, layer });
        assert.equal(knee.getObjectByName("acl").visible, layer === "inside");
        assert.equal(knee.pick(ray), focus);
        await viewer.setKneeCutaway({ side, layer, focus });
        assert.equal(knee.pick(ray), focus);
        const solid = [];
        knee.traverseVisible(m => { if (m.isMesh && m.material.depthWrite) solid.push(m.name); });
        assert.deepEqual(solid, [focus]);
      }
    }
    await viewer.setKneeCutaway({ side });
    assert.equal(knee.pick(front(0, 0.04)), "femur");
    assert.deepEqual(cameraState(viewer), camera);
    assert.equal(viewer.action.time, 0.75);
  }
});

test("knee picking, isolation and joint switches preserve time and restore the orbit", async () => {
  const viewer = await shoulderViewer();
  viewer.seek(0.75);
  viewer.restoreCameraView({ preset: null, target: [0, 0.8, 0], position: [-1, 1, 2] });
  const before = cameraState(viewer);
  for (const side of ["left", "right"]) {
    await viewer.setKneeCutaway({ side });
    const knee = viewer.cutaway;
    assert.ok(viewer.showKnee.value && !viewer.showHip.value && !viewer.showLat.value);
    assert.deepEqual(viewer.getKneeAngles(), { bend: 0, thigh: 0, shin: 0 });
    const ray = new THREE.Raycaster(new THREE.Vector3(knee.sign * 0.1153, 0.48, 0.25), new THREE.Vector3(0, 0, -1));
    assert.equal(knee.pick(ray), "patella");
    const close = cameraState(viewer);
    await viewer.setKneeCutaway({ side, focus: "groove" });
    assert.equal(knee.pick(ray), "groove", "pick through the transparent patella");
    await viewer.setKneeCutaway({ side, focus: "patella" });
    assert.equal(knee.getObjectByName("femur").material.depthWrite, false);
    assert.equal(knee.getObjectByName("patella").material.depthWrite, true);
    assert.deepEqual(cameraState(viewer), close);
    viewer.restoreCameraView({ preset: null, target: [0, 1, 0], position: [0, 1, 2] });
    viewer.frameKnee();
    assert.deepEqual(cameraState(viewer), close);
  }
  await viewer.setHipCutaway({ side: "left", layer: "deep" });
  assert.ok(viewer.showHip.value && !viewer.showKnee.value);
  assert.equal(viewer.getKneeAngles(), null);
  assert.ok(viewer.cutaway.getObjectByName("piriformis").visible);
  const stale = viewer.setKneeCutaway({ side: "right", layer: "inside" });
  await viewer.setShoulderCutaway({ side: "left", layer: "muscles", showLat: true });
  await stale;
  assert.ok(viewer.showLat.value && !viewer.showKnee.value);
  await viewer.setShoulderCutaway(null);
  assert.equal(viewer.action.time, 0.75);
  assert.ok(viewer.action.paused);
  assert.ok(cameraState(viewer).every((v, i) => Math.abs(v - before[i]) < 1e-8));
});

// Bind-space samples on the actual atlas footprints, in mm. Use landmarks
// independent of the skin weights so a change to the weights can fail here.
const footprints = {
  gluteusMaximus: [[5.7, 913.8, -51.3], [141, 841, 4]],
  gluteusMedius: [[102, 996, -15], [152, 898, -1]],
  gluteusMinimus: [[101.5, 961.4, -11.9], [149, 896, 19]],
  piriformis: [[62.3, 956.3, -31.2], [144, 910, 1]],
  superiorGemellus: [[76, 920, -25], [138, 906, 8]],
  obturatorInternus: [[35, 887, 24], [138, 901, 5]],
  inferiorGemellus: [[92, 896, -26], [138, 903, 6]],
  quadratusFemoris: [[98, 870, -17], [141, 877, -10]],
};

function distanceToSurface(point, { geometry }) {
  const triangle = new THREE.Triangle();
  const nearest = new THREE.Vector3();
  const indices = geometry.index.array;
  let distance = Infinity;
  for (let i = 0; i < indices.length; i += 3) {
    triangle.setFromAttributeAndIndices(geometry.attributes.position, indices[i], indices[i + 1], indices[i + 2]);
    distance = Math.min(distance, triangle.closestPointToPoint(point, nearest).distanceTo(point));
  }
  return distance;
}

// Compare actual rim vertices in the corresponding bone's coordinate system.
// This includes the common bend offset, even after the figure is rebound.
function kneeAttachments(knee) {
  const ends = {
    quadricepsTendon: ["patella", "femur"], patellarLigament: ["patella", "tibia"],
    acl: ["femur", "tibia"], pcl: ["femur", "tibia"],
    medialMeniscus: ["tibia", "tibia"], lateralMeniscus: ["tibia", "tibia"],
  };
  return Object.entries(ends).flatMap(([name, bones]) => {
    const mesh = knee.getObjectByName(name);
    const { position } = mesh.geometry.attributes;
    return bones.flatMap((part, end) => {
      const bone = knee.getObjectByName(part);
      return Array.from({ length: 4 }, (_, i) => {
        const index = (end ? position.count - mesh.sides : 0) + Math.floor(i * mesh.sides / 4);
        const current = () => new THREE.Vector3().fromBufferAttribute(position, index)
          .applyMatrix4(mesh.matrixWorld).applyMatrix4(bone.matrixWorld.clone().invert());
        const initial = current();
        // The proximal tendon continues into the quadriceps above the cut.
        if (name !== "quadricepsTendon" || !end) {
          assert.ok(distanceToSurface(initial, bone) < 1e-6, name + " misses " + part);
        }
        return { name, part, current, initial };
      });
    });
  });
}

test("a deep bend with distal roll keeps the cruciates open and the meniscus roots planted", async () => {
  const viewer = await shoulderViewer();
  await viewer.setKneeCutaway({ side: "left", layer: "inside" });
  const knee = viewer.cutaway;
  const attachments = kneeAttachments(knee);
  const shin = viewer.currentRoot.getObjectByName("shin_L");
  const thigh = viewer.currentRoot.getObjectByName("thigh_twist_L");
  const patella = viewer.currentRoot.getObjectByName("patella_L");
  const rim = name => {
    const mesh = knee.getObjectByName(name);
    return mesh.geometry.attributes.position.getZ(mesh.sides * mesh.rows / 2);
  };
  const medial = rim("medialMeniscus"), lateral = rim("lateralMeniscus");
  thigh.rotation.y = -0.1;
  shin.rotation.x = 1.88;
  patella.position.y -= 0.045;
  patella.position.z -= 0.02;
  patella.rotation.x = 1.28;
  knee.update();
  for (const { name, current, initial } of attachments) {
    assert.ok(current().distanceTo(initial) < 1e-6, name);
  }
  const shift = medial - rim("medialMeniscus");
  assert.ok(shift > 0 && lateral - rim("lateralMeniscus") > shift);
  // A collapsed or inverted section can still have perfect endpoints.
  for (const name of ["acl", "pcl"]) {
    const { sides, rows, geometry } = knee.getObjectByName(name);
    const point = (i, j) => new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, i * sides + j);
    const center = i => point(i, 0).lerp(point(i, sides / 2), 0.5);
    for (let i = 1; i < rows; i++) {
      const along = center(i + 1).sub(center(i - 1)).normalize();
      const width = point(i, 0).sub(point(i, sides / 2));
      const depth = point(i, sides / 4).sub(point(i, sides * 3 / 4));
      assert.ok(width.cross(depth).dot(along) > 0.000004, name + " folded at row " + i);
    }
  }
});

test("reverse lunge exposes both extensor paths at the bottom from the initial camera", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("reverse-lunge");
  viewer.seek(2.4);
  for (const side of ["left", "right"]) {
    await viewer.setKneeCutaway({ side, layer: "extensor" });
    const knee = viewer.cutaway;
    viewer.camera.updateMatrixWorld();
    for (const name of ["quadricepsTendon", "patellarLigament"]) {
      const mesh = knee.getObjectByName(name);
      // Leave room for controls and aim through the center of each section.
      for (const fraction of [0.1, 0.5, 0.9]) {
        const row = Math.round(mesh.rows * fraction);
        const center = tissuePoint(mesh, row, 0).lerp(tissuePoint(mesh, row, mesh.sides / 2), 0.5)
          .applyMatrix4(mesh.matrixWorld);
        const screen = center.clone().project(viewer.camera);
        assert.ok(Math.abs(screen.x) < 1 && Math.abs(screen.y) < 0.6, side + " " + name);
        const origin = viewer.camera.position;
        const ray = new THREE.Raycaster(origin, center.sub(origin).normalize());
        assert.equal(knee.pick(ray), name, side + " at " + fraction);
      }
    }
  }
});

for (const [id, times] of Object.entries({
  "forward-step-down": [0, 1.5, 3, 4, 0],
  "long-arc-knee-extension": [0, 1, 2, 4.5, 0],
  "bodyweight-squat": [0, 1.1, 1.85, 3.5, 0],
  "reverse-lunge": [0, 0.5, 1.1, 1.45, 2.4, 3.1, 4.2, 4.7, 0],
})) {
  test(id + " tracks the patella and knee tissue attachments on both sides in View and Studio", {
    skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
  }, async () => {
    const viewer = await loadEquipmentMotion(id);
    const schema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
    const { arc_ratio, pitch_ratio } = schema.biomechanics.patellar_glide;
    const baked = new Map();
    for (const live of [false, true]) {
      if (live) {
        const draft = JSON.parse(fs.readFileSync(new URL("../motions/" + id + ".json", assets)));
        const base = fs.readFileSync(new URL("base-figure.glb", assets));
        viewer.rigSchema = schema;
        viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
        await viewer.loadMotionDraft(draft);
      }
      const rig = viewer.currentRoot.getObjectByName("AnatomyFigure").skeleton;
      for (const side of live ? ["left", "right"] : ["right", "left"]) {
        await viewer.setKneeCutaway({ side, layer: "inside" });
        const suffix = side === "left" ? "_L" : "_R";
        const knee = viewer.cutaway;
        const attachments = kneeAttachments(knee);
        const femur = knee.getObjectByName("femur");
        const patella = knee.getObjectByName("patella");
        const joint = new THREE.Vector3(knee.sign * 0.1153, 0.4739, 0.0128);
        for (const t of times) {
          viewer.seek(t);
          const where = [id, live, side, t].join(" ");
          for (const { name, part, current, initial } of attachments) {
            assert.ok(current().distanceTo(initial) < 1e-6, where + " " + name + " drift on " + part);
          }
          // All four rigid surfaces share the same shell fit. Check complete
          // rotations (including axial roll) and translations after removing it.
          for (const [part, name] of Object.entries({ femur: "thigh_twist", patella: "patella", tibia: "shin", fibula: "shin" })) {
            const bone = rig.getBoneByName(name + suffix);
            const delta = bone.matrixWorld.clone().multiply(rig.boneInverses[rig.bones.indexOf(bone)]);
            const actual = knee.matrixWorld.clone().invert().multiply(knee.getObjectByName(part).matrixWorld);
            assert.ok(actual.elements.every((v, i) => Math.abs(v - delta.elements[i]) < 1e-6), where + part);
          }
          const relative = femur.matrixWorld.clone().invert().multiply(patella.matrixWorld);
          const angles = viewer.getKneeAngles();
          if (id === "reverse-lunge" && t === 2.4) {
            assert.deepEqual([angles.bend, angles.thigh, angles.shin].map(Math.round),
              side === "left" ? [98, 79, 19] : [103, 3, 101], where);
          }
          const bend = THREE.MathUtils.degToRad(angles.bend);
          const pitch = new THREE.Vector3().setFromMatrixColumn(relative, 1).angleTo(THREE.Object3D.DEFAULT_UP);
          assert.ok(Math.abs(pitch - bend * pitch_ratio) < 0.0001, where);
          const offset = new THREE.Vector3(0, 0.008, 0.0464);
          const head = offset.clone().add(joint).applyMatrix4(relative).sub(joint);
          offset.applyAxisAngle(new THREE.Vector3(1, 0, 0), bend * arc_ratio);
          assert.ok(Math.hypot(head.y - offset.y, head.z - offset.z) < 0.00002, where);
          if (live) assert.ok(head.distanceTo(baked.get(side + t)) < 0.00005, where);
          else baked.set(side + t, head);

          // Sample the fitted surface as well as the rig marker. A mesh can
          // follow the correct path and still be visibly detached.
          let gap = Infinity;
          const point = new THREE.Vector3();
          const positions = patella.geometry.attributes.position;
          for (let i = 0; i < positions.count; i += 12) {
            point.fromBufferAttribute(positions, i).applyMatrix4(relative);
            gap = Math.min(gap, distanceToSurface(point, femur));
          }
          assert.ok(gap > 0.0005 && gap < 0.007, where + " gap " + gap);
        }
      }
    }
  });
}

// Pick independent bind-space landmarks. An authored toe can be still in
// the pilot clips, so also exercise each segment with its own rotation.
const spineAtlas = JSON.parse(fs.readFileSync(new URL("../src/spine-atlas.json", import.meta.url)));
const spineControls = {
  sacrum: "pelvis", L4: "spine_lumbar_lower", L1: "spine_lumbar_upper",
  T9: "spine_thoracic_lower", T5: "spine_thoracic_mid", T1: "spine_thoracic_upper",
};

function checkSpine(viewer, expected) {
  const spine = viewer.cutaway;
  const rig = viewer.currentRoot.getObjectByName("AnatomyFigure").skeleton;
  const { pelvis, lumbar, thoracic } = viewer.getSpineAngles();
  [pelvis, lumbar, thoracic].forEach((angle, i) => assert.ok(Math.abs(angle - expected[i]) < 0.06, angle + " vs " + expected[i]));
  const matrix = name => spine.getObjectByName(name).matrixWorld;
  for (const [part, name] of Object.entries(spineControls)) {
    const bone = rig.getBoneByName(name);
    const delta = bone.matrixWorld.clone().multiply(rig.boneInverses[rig.bones.indexOf(bone)]);
    for (let i = 0; i < 12; i++) assert.ok(Math.abs(matrix(part).elements[i] - delta.elements[i]) < 1e-6, name);
    if (name === "pelvis") {
      for (const hip of ["pelvis_L", "pelvis_R", "sacrum"]) assert.ok(matrix(hip).equals(delta));
    }
  }
  let below = matrix("sacrum");
  for (const name of ["L5", "L4", "L3", "L2", "L1", ...Array.from({ length: 12 }, (_, i) => "T" + (12 - i))]) {
    const pivot = new THREE.Vector3().fromArray(spineAtlas[name].pivot).multiplyScalar(0.0001);
    const here = matrix(name);
    assert.ok(pivot.clone().applyMatrix4(below).distanceTo(pivot.applyMatrix4(here)) < 1e-7, name + " detached");
    const identity = new THREE.Matrix3().setFromMatrix4(here);
    const gram = identity.clone().transpose().multiply(identity);
    gram.elements.forEach((n, i) => assert.ok(Math.abs(n - Number(i % 4 === 0)) < 1e-6, name + " distorted"));
    below = here;
  }
}

test("spine reads the displayed chain through horizontal, yaw and reverse seeks", async () => {
  const viewer = await shoulderViewer();
  const rig = viewer.currentRoot.skeleton;
  await viewer.setSpineCutaway({});
  // The shared pivots must actually sit near both opposing endplates.
  let below = viewer.cutaway.getObjectByName("sacrum");
  for (const { mesh, pivot } of viewer.cutaway.levels) {
    for (const bone of [below, mesh]) {
      const distance = distanceToSurface(pivot, bone);
      assert.ok(distance > 0.001 && distance < 0.007, bone.name + " pivot gap " + distance);
    }
    below = mesh;
  }
  for (const pitch of [0, 89, 90, 105, -95, -90, -89, 105]) {
    // Give the intermediate controls their own turns, independent of macro ratios.
    Object.values(spineControls).forEach((name, i) => {
      const bone = rig.getBoneByName(name);
      bone.rotation.set(THREE.MathUtils.degToRad(pitch + [0, -6, -8, -4, -1, -3][i]), 2.8, 0, "YXZ");
    });
    viewer.currentRoot.updateMatrixWorld(true);
    viewer.frameSpine();
    checkSpine(viewer, [pitch, -8, 5]);
  }
});

test("spine picks through the iliac wing, keeps the moment and restores the pre-cutaway orbit", async () => {
  const viewer = await shoulderViewer();
  viewer.seek(0.75);
  viewer.restoreCameraView({ preset: null, target: [0, 0.8, 0], position: [-1, 1, 2] });
  const before = cameraState(viewer);
  await viewer.setSpineCutaway({});
  const spine = viewer.cutaway;
  const ray = new THREE.Raycaster(new THREE.Vector3(-0.3, 0.965, -0.024), new THREE.Vector3(1, 0, 0));
  assert.equal(spine.pick(ray), "sacrum");
  const orbit = cameraState(viewer);
  await viewer.setSpineCutaway({ focus: "sacrum" });
  assert.deepEqual(cameraState(viewer), orbit);
  assert.ok(spine.getObjectByName("sacrum").material.depthWrite && !spine.getObjectByName("L5").material.depthWrite);
  await viewer.setShoulderCutaway({ side: "right", layer: "muscles", showLat: true });
  assert.ok(!viewer.showSpine.value && viewer.showLat.value && !spine.parent);
  await viewer.setAnkleCutaway({ side: "left", layer: "fascia" });
  await viewer.setSpineCutaway({});
  assert.ok(viewer.showSpine.value && !viewer.showAnkle.value && !viewer.showLat.value);
  const pending = viewer.setSpineCutaway({ focus: "thoracic" });
  await viewer.setSpineCutaway(null);
  await pending;
  assert.equal(viewer.getSpineAngles(), null);
  assert.equal(viewer.action.time, 0.75);
  assert.ok(!viewer.bodyShellMaterials[0].material.transparent && !viewer.showSpine.value);
  cameraState(viewer).forEach((n, i) => assert.ok(Math.abs(n - before[i]) < 1e-8));
});

function tissuePoint(mesh, row, column) {
  return new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, row * mesh.sides + column);
}

// Save actual mesh points in the frame of the intended attachment bone.
// A point frozen in the other end's frame would pass at rest only.
function spineAttachments(spine) {
  const { discs, ligaments } = spine.tissues;
  const checks = [];
  const attach = (mesh, row, column, bone) => {
    const local = () => tissuePoint(mesh, row, column).applyMatrix4(bone.matrixWorld.clone().invert());
    const rest = local();
    assert.ok(distanceToSurface(rest, bone) < 1e-6, mesh.name + " off " + bone.name);
    checks.push(() => assert.ok(local().distanceTo(rest) < 1e-6, mesh.name + " slipped on " + bone.name));
  };
  assert.equal(discs.length, 17);
  const bones = [spine.getObjectByName("sacrum"), ...spine.levels.map(l => l.mesh)];
  discs.forEach((disc, i) => {
    for (let j = 0; j < disc.sides; j += disc.sides / 4) {
      attach(disc, 3, j, bones[i]);
      attach(disc, 9, j, bones[i + 1]);
    }
  });
  for (const band of ligaments) {
    if (band.part === "interspinous") continue;
    const tips = band.part === "supraspinous";
    bones.slice(tips ? 2 : 0).forEach((bone, i) => {
      attach(band, tips ? i : 6 * i + 2, band.sides / 2, bone);
    });
  }
  ligaments.filter(m => m.part === "interspinous").forEach((sheet, i) => {
    for (const col of [0, sheet.sides / 2]) {
      attach(sheet, 0, col, bones[i + 1]);
      attach(sheet, sheet.rows - 1, col, bones[i + 2]);
    }
  });
  return () => {
    for (const check of checks) check();
    for (const [i, disc] of discs.entries()) {
      for (const [id, j] of [["anterior", 0], ["posterior", disc.sides / 2]]) {
        const band = spine.getObjectByName(id);
        const rim = tissuePoint(disc, 6, j);
        assert.ok(rim.distanceTo(tissuePoint(band, 6 * i + 5, band.sides / 2)) < 1e-6, id + " detached");
      }
      const up = new THREE.Vector3(0, 1, 0).transformDirection(bones[i].matrixWorld);
      for (let j = 0; j < disc.sides; j++) {
        const span = tissuePoint(disc, 9, j).sub(tissuePoint(disc, 3, j));
        assert.ok(span.dot(up) > 0.001, disc.name + " collapsed");
      }
    }
  };
}

test("both disc faces and ligament insertions follow independent turns, selection and reverse seeks", async () => {
  const viewer = await shoulderViewer();
  viewer.restoreCameraView({ preset: null, target: [0, 1, 0], position: [-1, 1.1, 2] });
  const before = cameraState(viewer);
  await viewer.setSpineCutaway({ layer: "ligaments" });
  const spine = viewer.cutaway;
  const check = spineAttachments(spine);
  for (const angle of [0, 1, -1, 0]) {
    Object.values(spineControls).forEach((name, i) => {
      const bone = viewer.currentRoot.skeleton.getBoneByName(name);
      bone.rotation.set(angle * (0.2 + i * 0.06), 0.14 * angle, -angle * 0.01 * i);
    });
    viewer.currentRoot.updateMatrixWorld(true);
    viewer.frameSpine();
    check();
  }
  for (const mesh of [...spine.tissues.discs, ...spine.tissues.ligaments]) {
    await viewer.setSpineCutaway({ layer: "ligaments", focus: mesh.part });
    const target = tissuePoint(mesh, Math.floor(mesh.rows / 2), 0);
    const ray = new THREE.Raycaster(target.clone().addScalar(0.15), new THREE.Vector3(-1, -1, -1).normalize());
    assert.equal(spine.pick(ray), mesh.part);
    assert.ok(mesh.material.depthWrite && !spine.getObjectByName("L4").material.depthWrite);
  }
  await viewer.setSpineCutaway({ layer: "discs", focus: "L5-S1" });
  assert.ok(spine.tissues.ligaments.every(m => !m.visible));
  assert.ok(viewer.controls.target.distanceTo(spine.levels[0].pivot) < 1e-6);
  assert.ok(viewer.getSpineDiscGaps().back > 10);
  await viewer.setSpineCutaway({});
  assert.equal(viewer.getSpineDiscGaps(), null);
  assert.ok(spine.tissues.discs.every(m => !m.visible));
  await viewer.setSpineCutaway(null);
  cameraState(viewer).forEach((n, i) => assert.ok(Math.abs(n - before[i]) < 1e-8));
});

// Record the ends from the posed geometry, independently of the blend weights.
function muscleAttachments(spine, layer) {
  const checks = [];
  for (const mesh of spine.muscles[layer]) {
    const position = mesh.geometry.attributes.position;
    for (const [end, bone] of mesh.attachments.entries()) {
      const index = end ? position.count - 1 : 0;
      const local = () => new THREE.Vector3().fromBufferAttribute(position, index)
        .applyMatrix4(bone.matrixWorld.clone().invert());
      const initial = local();
      assert.ok(distanceToSurface(initial, bone) < 1e-6, mesh.name + " misses " + bone.name);
      checks.push(() => assert.ok(initial.distanceTo(local()) < 1e-6, mesh.name + " slipped on " + bone.name));
    }
  }
  return () => checks.forEach(check => check());
}

test("spine builds only the requested muscles and picks both sides on independent moving bones", async () => {
  const viewer = await shoulderViewer();
  viewer.seek(0.75);
  viewer.restoreCameraView({ preset: null, target: [0, 1, 0], position: [-1, 1.1, 2] });
  const before = cameraState(viewer);
  await viewer.setSpineCutaway({ layer: "erectors" });
  const spine = viewer.cutaway;
  assert.equal(spine.tissues, undefined);
  assert.equal(spine.muscles.multifidus, undefined);
  for (const layer of ["erectors", "multifidus"]) {
    await viewer.setSpineCutaway({ layer });
    const paths = spine.muscles[layer];
    const check = muscleAttachments(spine, layer);
    for (const angle of [0.5, -0.25, 0]) {
      Object.values(spineControls).forEach((name, i) => {
        viewer.currentRoot.skeleton.getBoneByName(name).rotation.set(angle * (1 + 0.1 * i), 0, 0);
      });
      viewer.currentRoot.updateMatrixWorld(true);
      viewer.frameSpine();
      check();
    }
    const parts = new Set(paths.map(mesh => mesh.part));
    assert.equal(parts.size, 4);
    for (const focus of parts) {
      await viewer.setSpineCutaway({ layer, focus });
      const path = paths.find(mesh => mesh.part === focus);
      const target = path.geometry.boundingSphere.center;
      const ray = new THREE.Raycaster(target.clone().add(new THREE.Vector3(0, 0, -0.2)), new THREE.Vector3(0, 0, 1));
      assert.equal(spine.pick(ray), focus);
      assert.ok(paths.every(m => m.material.depthWrite === (m.part === focus)));
      assert.ok(path.attachments.every(bone => bone.material.opacity > 0.8));
    }
  }
  await viewer.setSpineCutaway({ layer: "discs", focus: "L5-S1" });
  assert.ok(Object.values(spine.muscles).flat().every(m => !m.visible));
  assert.ok(viewer.getSpineDiscGaps().front > 0);
  await viewer.setSpineCutaway(null);
  assert.equal(viewer.action.time, 0.75);
  cameraState(viewer).forEach((n, i) => assert.ok(Math.abs(n - before[i]) < 1e-8));
});

test("wall-reach-hip-hinge frames the upright spine and the hip meeting the wall", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("wall-reach-hip-hinge");
  await viewer.setSpineCutaway({});
  const wall = viewer.apparatusGroup.children[0].children[0];
  viewer.propGroup.updateMatrixWorld(true);
  const panel = new THREE.Box3().setFromObject(wall);
  const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
  const point = new THREE.Vector3();
  for (const t of [0, 2.5]) {
    viewer.seek(t);
    viewer.camera.updateMatrixWorld();
    for (const part of viewer.cutaway.parts) {
      for (let i = 0; i < part.geometry.attributes.position.count; i += 10) {
        part.getVertexPosition(i, point).applyMatrix4(part.matrixWorld).project(viewer.camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 0.8, part.name + " at " + t);
      }
    }
  }
  viewer.currentRoot.updateMatrixWorld(true);
  const rear = new THREE.Vector3(0, 0, Infinity);
  for (let i = 0; i < body.geometry.attributes.position.count; i++) {
    body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld);
    if (point.z < rear.z) rear.copy(point);
  }
  assert.ok(rear.y > 0.8 && rear.y < 1 && Math.abs(rear.z - panel.max.z) < 0.001);
  assert.ok(Math.abs(rear.project(viewer.camera).x) < 0.9);
});

test("prone-press-up holds the pelvis in frame and keeps neighboring processes apart", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("prone-press-up");
  await viewer.setSpineCutaway({});
  const spine = viewer.cutaway;
  const point = new THREE.Vector3();
  const onScreen = (name, y) => {
    const { matrixWorld } = spine.getObjectByName(name);
    return point.set(0, y, 0).applyMatrix4(matrixWorld).project(viewer.camera).clone();
  };
  const [upper, lower] = ["L3", "L4"].map(name => spine.getObjectByName(name));
  const solid = new THREE.Mesh(lower.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  let start;
  for (const t of [0, 1.1, 2.25, 3.4, 5.25]) {
    viewer.seek(t);
    viewer.camera.updateMatrixWorld();
    for (const part of spine.parts) {
      for (let i = 0; i < part.geometry.attributes.position.count; i += 10) {
        part.getVertexPosition(i, point).applyMatrix4(part.matrixWorld).project(viewer.camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 0.8, part.name + " at " + t);
      }
    }
    const pelvis = onScreen("sacrum", 0.95), chest = onScreen("T1", 1.45);
    start ??= { pelvis, chest };
    assert.ok(pelvis.distanceTo(start.pelvis) < 0.01, "pelvis drifts at " + t);
    if (t === 2.25) assert.ok(chest.y - start.chest.y > 0.4, "chest lift");
    // An odd number of surfaces ahead places a vertex inside the bone below.
    const toLower = lower.matrixWorld.clone().invert().multiply(upper.matrixWorld);
    for (let i = 0; i < upper.geometry.attributes.position.count; i++) {
      upper.getVertexPosition(i, point).applyMatrix4(toLower);
      ray.set(point, new THREE.Vector3(1, 0.17, 0.31).normalize());
      assert.equal(ray.intersectObject(solid).length % 2, 0, "L3 enters L4 at " + t);
    }
  }
  // The camera must not hide a lift by following the pelvis.
  const { y } = viewer.controls.target;
  viewer.pelvisBone.position.y += 0.05;
  viewer.pelvisBone.position.z += 0.05;
  viewer.currentRoot.updateMatrixWorld(true);
  viewer.frameSpine();
  assert.ok(Math.abs(viewer.controls.target.y - y) < 1e-9);
});

for (const [id, poses] of [
  ["prone-press-up", [[0, 86, 0, 2], [2.25, 86, -29, -19], [1.305, 86, -17.52, -10.68], [3, 86, -29, -19], [5.25, 86, 0, 2]]],
  ["cat-cow", [[0, 90, 4, 4], [1.5, 54, 18, 36], [2.8, 90, 4, 4], [4.2, 105, -10, -22], [5.6, 90, 4, 4]]],
  ["lumbar-roll-up", [[0, -90, 0, 0], [1.4, -104, 11.27, 0.75], [2, -104, 11.27, 0.75], [3.8, -90, 0, 0]]],
  ["wall-reach-hip-hinge", [[0, 0, 0, 0], [2.5, 56, 0, 0], [3.5, 56, 0, 0], [4.75, 28, 0, 0], [6, 0, 0, 0]]],
  ["barbell-romanian-deadlift", [[0, 4, 0, 0], [2, 64, 2, 2], [2.45, 64, 2, 2], [4.2, 4, 0, 0]]],
]) {
  test(id + " keeps the spine seated in View and Studio", {
    skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
  }, async () => {
    const viewer = await loadEquipmentMotion(id);
    await viewer.setSpineCutaway({ layer: "ligaments", focus: "L5-S1" });
    const verifyAttachments = spineAttachments(viewer.cutaway);
    const bakedLoader = viewer.loader.loadAsync;
    const muscleChecks = new Map();
    const baked = new Map();
    for (const live of [false, true]) {
      if (live) {
        viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
        const base = fs.readFileSync(new URL("base-figure.glb", assets));
        viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
        await viewer.loadMotionDraft(JSON.parse(fs.readFileSync(new URL("../motions/" + id + ".json", assets))));
      }
      for (const [t, ...expected] of live ? poses.slice().reverse() : poses) {
        viewer.seek(t);
        checkSpine(viewer, expected);
        verifyAttachments();
        const gaps = viewer.getSpineDiscGaps();
        if (live) {
          const reference = baked.get(t).gaps;
          assert.ok(Math.abs(reference.front - gaps.front) < 0.01 && Math.abs(reference.back - gaps.back) < 0.01);
        }
        const tip = new THREE.Vector3(0, 1.45, 0).applyMatrix4(viewer.cutaway.getObjectByName("T1").matrixWorld);
        if (live) assert.ok(tip.distanceTo(baked.get(t).tip) < 0.001, "T1 at " + t);
        else baked.set(t, { tip, gaps });
        if (t === poses.at(-1)[0]) assert.ok(tip.distanceTo(baked.get(0).tip) < 0.0001, "loop discontinuity");
      }
      for (const layer of ["erectors", "multifidus"]) {
        await viewer.setSpineCutaway({ layer });
        assert.equal(viewer.getSpineDiscGaps(), null);
        if (!live) muscleChecks.set(layer, muscleAttachments(viewer.cutaway, layer));
        for (const [t] of live ? poses : poses.slice().reverse()) {
          viewer.seek(t);
          muscleChecks.get(layer)();
        }
      }
      await viewer.setSpineCutaway({ layer: "ligaments", focus: "L5-S1" });
    }
    const start = baked.get(0).gaps;
    const peak = baked.get(poses[1][0]).gaps;
    if (id === "cat-cow") {
      const cow = baked.get(4.2).gaps;
      assert.ok(peak.front < start.front && start.front < cow.front);
      assert.ok(peak.back > start.back && start.back > cow.back);
    } else if (id === "lumbar-roll-up") {
      assert.ok(peak.front < start.front && peak.back > start.back, "lumbar curl above the sacrum");
    } else if (id === "prone-press-up") {
      assert.ok(peak.front > start.front + 0.5 && peak.back < start.back - 0.5, "lumbar extension above the sacrum");
    } else if (id === "wall-reach-hip-hinge") {
      assert.ok(Math.abs(peak.front - start.front) < 0.001 && Math.abs(peak.back - start.back) < 0.001);
    } else if (id === "barbell-romanian-deadlift") {
      assert.ok(Math.abs(peak.front - start.front) < 0.2 && Math.abs(peak.back - start.back) < 0.2);
    }
    const [time, ...angles] = poses[1];
    viewer.seek(time);
    viewer.loader.loadAsync = bakedLoader;
    await viewer.loadMotion(id, { preserveCamera: true });
    assert.equal(viewer.action.time, time);
    checkSpine(viewer, angles);
  });
}

function anklePoints(ankle) {
  const landmarks = [
    ["tibia", "shin", 107, 106, 12], ["fibula", "shin", 136, 74, 7],
    ["talus", "hindfoot", 110, 82, 22], ["calcaneus", "hindfoot", 115, 32, -39],
    ["navicular", "midfoot", 105, 53, 51], ["cuboid", "midfoot", 132, 42, 53],
    ["cuneiforms", "midfoot", 110, 52, 66],
    ["metatarsals", "midfoot", 125, 47, 68], ["metatarsals", "midfoot", 108, 19, 134],
  ];
  for (const [i, [x, base, tip]] of [[85, 144, 180], [108, 145, 182], [125, 142, 175], [139, 130, 161], [153, 124, 149]].entries()) {
    const group = i === 0 ? "hallux" : "toes";
    landmarks.push([group, "toe_" + (i + 1) + "_01", x, 17, base], [group, "toe_" + (i + 1) + "_02", x, 14, tip]);
  }
  return landmarks.map(([part, name, x, y, z]) => {
    const mesh = ankle.getObjectByName(part);
    const position = mesh.geometry.attributes.position;
    const mark = new THREE.Vector3(ankle.sign * x, y, z).multiplyScalar(0.001);
    const p = new THREE.Vector3();
    let index = 0, distance = Infinity;
    for (let i = 0; i < position.count; i++) {
      const d = p.fromBufferAttribute(position, i).distanceTo(mark);
      if (d < distance) { index = i; distance = d; }
    }
    assert.ok(distance < 0.014, part);
    const rest = p.fromBufferAttribute(position, index);
    return rig => {
      const bone = rig.getBoneByName(name + (ankle.sign > 0 ? "_L" : "_R"));
      const expected = rest.clone().applyMatrix4(rig.boneInverses[rig.bones.indexOf(bone)]).applyMatrix4(bone.matrixWorld);
      const actual = mesh.getVertexPosition(index, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
      assert.ok(actual.distanceTo(expected) < 1e-6, part + " drifted from " + bone.name);
      return actual;
    };
  });
}

test("rolling over the ball of the foot leaves all five metatarsals rigid on the arch", async () => {
  const viewer = await shoulderViewer();
  const rig = viewer.currentRoot.skeleton;
  for (const side of ["right", "left"]) {
    await viewer.setAnkleCutaway({ side });
    const mesh = viewer.cutaway.getObjectByName("metatarsals");
    const { position } = mesh.geometry.attributes;
    // The fixture starts with independent bones. Recreate the shared
    // forefoot pivot for the little toe, the joint farthest behind it.
    const suffix = side === "right" ? "_R" : "_L";
    const ball = rig.getBoneByName("forefoot" + suffix);
    const little = rig.getBoneByName("toe_5_01" + suffix);
    ball.attach(little);
    const toes = viewer.cutaway.getObjectByName("toes");
    const joints = toes.geometry.attributes.skinIndex;
    const littleIndex = rig.bones.indexOf(little);
    for (const angle of [-27, 6]) {
      ball.rotation.x = THREE.MathUtils.degToRad(angle);
      viewer.currentRoot.updateMatrixWorld(true);
      viewer.frameAnkle();
      const rest = new THREE.Vector3(), posed = new THREE.Vector3();
      let drift = 0;
      for (let i = 0; i < position.count; i++) {
        rest.fromBufferAttribute(position, i);
        mesh.getVertexPosition(i, posed).applyMatrix4(mesh.matrixWorld);
        drift = Math.max(drift, posed.distanceTo(rest));
      }
      assert.ok(drift < 1e-6, side + " metatarsals moved " + drift * 1000 + " mm");
      // Making the shafts rigid without fitting the joint leaves an 8 mm gap.
      let gap = Infinity;
      for (let i = 0; i < joints.count; i++) {
        if (joints.getX(i) !== littleIndex) continue;
        toes.getVertexPosition(i, posed).applyMatrix4(toes.matrixWorld);
        gap = Math.min(gap, distanceToSurface(posed, mesh));
      }
      assert.ok(gap > 0.0001 && gap < 0.003, side + " little toe gap " + gap * 1000 + " mm");
    }
  }
});

test("ankle isolation follows the picked heel and independent toe and foot turns on either side", async () => {
  const viewer = await shoulderViewer();
  viewer.seek(0.75);
  viewer.restoreCameraView({ preset: null, target: [0, 0.8, 0], position: [-1, 1, 2] });
  const before = cameraState(viewer);
  const rig = viewer.currentRoot.skeleton;
  for (const side of ["right", "left"]) {
    await viewer.setAnkleCutaway({ side });
    const ankle = viewer.cutaway;
    const orbit = cameraState(viewer);
    const ray = new THREE.Raycaster(new THREE.Vector3(0.3 * ankle.sign, 0.035, -0.02), new THREE.Vector3(-ankle.sign, 0, 0));
    assert.equal(ankle.pick(ray), "calcaneus");
    await viewer.setAnkleCutaway({ side, focus: "calcaneus" });
    assert.equal(ankle.getObjectByName("talus").material.depthWrite, false);
    assert.equal(ankle.getObjectByName("calcaneus").material.depthWrite, true);
    assert.deepEqual(cameraState(viewer), orbit);
    const samples = anklePoints(ankle);
    for (const [i, bone] of rig.bones.entries()) {
      if (bone.name.endsWith(side === "right" ? "_R" : "_L")) bone.rotation.set(i * 0.01, -0.25, 0.4);
    }
    viewer.currentRoot.updateMatrixWorld(true);
    viewer.frameAnkle();
    for (const check of samples) check(rig);
  }
  await viewer.setShoulderCutaway({ side: "left", layer: "muscles", showLat: true });
  assert.ok(!viewer.showAnkle.value && viewer.showLat.value);
  assert.equal(viewer.getAnkleAngles(), null);
  const pending = viewer.setAnkleCutaway({ side: "left" });
  await viewer.setAnkleCutaway(null);
  await pending;
  assert.equal(viewer.action.time, 0.75);
  assert.ok(viewer.action.paused && !viewer.cutaway);
  assert.ok(cameraState(viewer).every((v, i) => Math.abs(v - before[i]) < 1e-8));
});

// Sample attachment rims in each owner's bind frame. The proximal
// Achilles continues into the calf, so only its heel end touches bone.
function ankleAttachments(ankle, rig) {
  const attachments = {
    achilles: [["calcaneus", "hindfoot"], [null, "shin"]],
    atfl: [["fibula", "shin"], ["talus", "hindfoot"]],
    cfl: [["fibula", "shin"], ["calcaneus", "hindfoot"]],
    ptfl: [["fibula", "shin"], ["talus", "hindfoot"]],
    tibionavicular: [["tibia", "shin"], ["navicular", "midfoot"]],
    tibiocalcaneal: [["tibia", "shin"], ["calcaneus", "hindfoot"]],
    posteriorTibiotalar: [["tibia", "shin"], ["talus", "hindfoot"]],
  };
  const bands = ankle.tissues.children.filter(m => m.visible);
  const suffix = ankle.sign > 0 ? "_L" : "_R";
  const samples = bands.flatMap(({ name, geometry, rows, sides }, i) => {
    const ends = attachments[name] ?? [["calcaneus", "hindfoot"], [i ? "toes" : "hallux", "toe_" + (i + 1) + "_01"]];
    return ends.map(([part, owner], end) => {
      const joint = rig.bones.indexOf(rig.getBoneByName(owner + suffix));
      const local = () => {
        const inverse = rig.bones[joint].matrixWorld.clone().multiply(rig.boneInverses[joint]).invert();
        return [0, 1, 2, 3].map(j => new THREE.Vector3()
          .fromBufferAttribute(geometry.attributes.position, sides * (end * rows + j / 4)).applyMatrix4(inverse));
      };
      const rest = local();
      if (part) for (const p of rest) {
        assert.ok(distanceToSurface(p, ankle.getObjectByName(part)) < 1e-6, name + " misses " + part);
      }
      return () => local().forEach((p, j) => assert.ok(p.distanceTo(rest[j]) < 1e-6, name + " left " + owner));
    });
  });
  return () => samples.forEach(check => check());
}

test("ankle layers isolate visible structures and restore the surface orbit after looking under the foot", async () => {
  const viewer = await shoulderViewer();
  viewer.controls.maxPolarAngle = 1.53;
  viewer.seek(0.75);
  viewer.restoreCameraView({ preset: null, position: [-1, 1, 2], target: [0, 0.8, 0] });
  const before = cameraState(viewer);
  for (const side of ["right", "left"]) {
    await viewer.setAnkleCutaway({ side });
    const ankle = viewer.cutaway;
    assert.equal(ankle.tissues, undefined);
    for (const [layer, names] of Object.entries({
      achilles: ["achilles"], lateral: ["atfl", "cfl", "ptfl"],
      medial: ["tibionavicular", "tibiocalcaneal", "posteriorTibiotalar"], fascia: Array(5).fill("plantarFascia"),
    })) {
      await viewer.setAnkleCutaway({ side, layer });
      const orbit = cameraState(viewer);
      const bands = ankle.tissues.children.filter(m => m.visible);
      assert.deepEqual(bands.map(m => m.name), names);
      for (const mesh of bands) {
        const { rows, sides, geometry } = mesh;
        const target = new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, rows / 2 * sides)
          .lerp(new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, (rows / 2 + 0.5) * sides), 0.5);
        const ray = new THREE.Raycaster(viewer.camera.position, target.sub(viewer.camera.position).normalize());
        assert.equal(ankle.pick(ray), mesh.name);
        await viewer.setAnkleCutaway({ side, layer, focus: mesh.name });
        assert.equal(ankle.pick(ray), mesh.name);
        assert.ok(bands.every(m => m.material.depthWrite === (m.name === mesh.name)));
        assert.ok(!ankle.getObjectByName("calcaneus").material.depthWrite);
        await viewer.setAnkleCutaway({ side, layer });
        assert.deepEqual(cameraState(viewer), orbit);
      }
    }
    assert.ok(viewer.camera.position.y < viewer.controls.target.y);
    await viewer.setAnkleCutaway({ side });
    assert.ok(!ankle.tissues.visible && ankle.getObjectByName("calcaneus").material.depthWrite);
    assert.equal(viewer.controls.maxPolarAngle, 1.53);
  }
  await viewer.setAnkleCutaway({ side: "left", layer: "fascia" });
  await viewer.setKneeCutaway({ side: "right", layer: "inside" });
  assert.equal(viewer.controls.maxPolarAngle, 1.53);
  assert.ok(viewer.cutaway.getObjectByName("acl").visible);
  const pending = viewer.setAnkleCutaway({ side: "right", layer: "achilles" });
  await viewer.setKneeCutaway(null);
  await pending;
  assert.ok(!viewer.cutaway && viewer.action.paused && viewer.action.time === 0.75);
  assert.ok(cameraState(viewer).every((v, i) => Math.abs(v - before[i]) < 1e-8));
});

test("ankle fibres keep moving footprints, open sections and space under the metatarsal heads", async () => {
  const viewer = await shoulderViewer();
  const rig = viewer.currentRoot.skeleton;
  // Recreate the rig's shared heel and ball pivots in the unbaked fixture.
  const heel = rig.getBoneByName("hindfoot_R"), arch = rig.getBoneByName("midfoot_R");
  const ball = rig.getBoneByName("forefoot_R");
  heel.attach(arch);
  arch.attach(ball);
  for (let i = 1; i <= 5; i++) ball.attach(rig.getBoneByName("toe_" + i + "_01_R"));
  for (const layer of ["achilles", "lateral", "medial", "fascia"]) {
    await viewer.setAnkleCutaway({ side: "right", layer });
    const ankle = viewer.cutaway;
    const check = ankleAttachments(ankle, rig);
    const signs = new Map();
    for (const [flexion, roll] of [[0, 0], [-48, 0], [-13, 26.84], [37, -6], [9, 0]]) {
      heel.rotation.x = THREE.MathUtils.degToRad(-flexion);
      ball.rotation.x = THREE.MathUtils.degToRad(-roll);
      ankle.update();
      check();
      for (const mesh of ankle.tissues.children.filter(m => m.visible)) {
        const { sides, rows, geometry, name } = mesh;
        const point = (i, j) => new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, i * sides + j);
        const center = i => point(i, 0).lerp(point(i, sides / 2), 0.5);
        for (let i = 1; i < rows; i++) {
          const along = center(i + 1).sub(center(i - 1)).normalize();
          const width = point(i, 0).sub(point(i, sides / 2));
          const depth = point(i, sides / 4).sub(point(i, sides * 3 / 4));
          const area = width.cross(depth).dot(along);
          if (!signs.has(mesh)) signs.set(mesh, Math.sign(area));
          assert.ok(area * signs.get(mesh) > 1e-6, name + " folded at " + flexion + "° row " + i);
        }
        if (layer === "fascia") {
          const inverse = arch.matrixWorld.clone().multiply(rig.boneInverses[rig.bones.indexOf(arch)]).invert();
          const underBall = center(rows - 10).applyMatrix4(inverse);
          assert.ok(underBall.y < 0.013 && underBall.y > 0.006);
          assert.ok(distanceToSurface(underBall, ankle.getObjectByName("metatarsals")) > 0.002);
        }
      }
    }
    if (layer === "fascia") {
      rig.getBoneByName("toe_1_01_R").rotation.x = -0.15;
      ankle.update();
      check();
    }
  }
});

test("sole roll follows the foot relative to either shin and the circle fit stays local", async () => {
  const viewer = await shoulderViewer();
  const rig = viewer.currentRoot.skeleton;
  for (const side of ["right", "left"]) {
    await viewer.setAnkleCutaway({ side });
    const ankle = viewer.cutaway;
    const positions = ankle.getObjectByName("talus").geometry.attributes.position.array;
    const original = positions.slice();
    const suffix = side === "right" ? "_R" : "_L";
    const shin = rig.getBoneByName("shin" + suffix);
    const foot = rig.getBoneByName("hindfoot" + suffix);
    shin.attach(foot);
    shin.rotation.set(0.6, 0.4, 0.2);
    foot.rotation.set(0.3, 0, THREE.MathUtils.degToRad(side === "right" ? 13 : -13));
    ankle.update("seated-ankle-cars");
    assert.ok(Math.abs(viewer.getAnkleAngles().roll - 13) < 0.001);
    assert.notDeepEqual(positions, original);
    ankle.update("ankle-pump");
    assert.deepEqual(positions, original);
  }
});

test("seated-ankle-cars clears both ankle bumps and reverses the sole turn about a steady shin", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("seated-ankle-cars");
  await viewer.setAnkleCutaway({ side: "right" });
  const ankle = viewer.cutaway;
  const talus = ankle.getObjectByName("talus");
  const socket = ["tibia", "fibula"].map(name => new THREE.Mesh(ankle.getObjectByName(name).geometry));
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector3();
  const pivot = new THREE.Vector3(-0.1153, 0.0752, 0.0128);
  const start = ankle.shin.clone();
  for (const [t, roll] of [[2, 26], [2.5, 13], [3, 0], [4, -19], [5, 0], [6, -19], [7, 0], [8, 26]]) {
    viewer.seek(t);
    // In shin bind space, a ray from inside the dome to its moving rim
    // must reach the rim before it meets either wall of the socket.
    const toShin = ankle.shin.clone().invert();
    for (let i = 0; i < talus.geometry.attributes.position.count; i += 8) {
      talus.getVertexPosition(i, point).applyMatrix4(toShin);
      if (point.y < 0.065) continue;
      ray.far = point.distanceTo(pivot);
      ray.set(pivot, point.sub(pivot).normalize());
      assert.equal(ray.intersectObjects(socket, false).length, 0, "dome crosses shin at " + t);
    }
    assert.ok(ankle.shin.elements.every((x, i) => Math.abs(x - start.elements[i]) < 1e-5));
    assert.ok(Math.abs(viewer.getAnkleAngles().roll - roll) < 0.01);
    viewer.camera.updateMatrixWorld();
    const toeHeight = n => viewer.currentRoot.getObjectByName("toe_" + n + "_01_R")
      .getWorldPosition(point).project(viewer.camera).y;
    const difference = toeHeight(1) - toeHeight(5);
    if (Math.abs(roll) > 15) assert.ok(difference * Math.sign(roll) > 0.1, "sole direction at " + t);
  }
});

test("standing-calf-raise lifts either heel around a ball and shin that stay put in frame", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("standing-calf-raise");
  for (const side of ["right", "left"]) {
    await viewer.setAnkleCutaway({ side });
    const suffix = side === "right" ? "_R" : "_L";
    const onScreen = (name, x, y, z) => {
      const rig = viewer.currentRoot.getObjectByName("AnatomyFigure").skeleton;
      const bone = rig.getBoneByName(name + suffix);
      viewer.camera.updateMatrixWorld();
      return new THREE.Vector3(viewer.cutaway.sign * x, y, z).applyMatrix4(rig.boneInverses[rig.bones.indexOf(bone)])
        .applyMatrix4(bone.matrixWorld).project(viewer.camera);
    };
    let ball, heel;
    for (const t of [6, 7.5, 9, 10, 12.1, 14]) {
      viewer.seek(t);
      const a = viewer.getAnkleAngles();
      assert.ok(Math.abs(a.shin - 4.8) < 0.05, side + " shin at " + t);
      const b = onScreen("forefoot", 0.115, 0.02, 0.14), h = onScreen("hindfoot", 0.115, 0.03, -0.04);
      ball ??= b;
      heel ??= h;
      assert.ok(b.distanceTo(ball) < 0.03, side + " ball at " + t);
      if (t === 9 || t === 10) assert.ok(h.y - heel.y > 0.35 && Math.round(a.flexion) === -31, side + " heel at " + t);
    }
  }
});

for (const [id, end, flexion, inclination] of [
  ["standing-calf-raise", 9, -31, 5],
  ["seated-ankle-cars", 3, -40, 35],
  ["ankle-pump", 1.5, 17, 35], ["knee-to-wall-ankle-rock", 1.75, 28, 28],
  ["straight-knee-heel-drop-off-a-step", 4.5, 26, 9], ["bent-knee-heel-drop-off-a-step", 4.5, 37, 20],
]) {
  test(id + " keeps ankle landmarks on the displayed rig in View and Studio", {
    skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
  }, async () => {
    const viewer = await loadEquipmentMotion(id);
    const baked = new Map();
    for (const live of [false, true]) {
      if (live) {
        viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
        const base = fs.readFileSync(new URL("base-figure.glb", assets));
        viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
        await viewer.loadMotionDraft(JSON.parse(fs.readFileSync(new URL("../motions/" + id + ".json", assets))));
      }
      const rig = viewer.currentRoot.getObjectByName("AnatomyFigure").skeleton;
      for (const side of live ? ["left", "right"] : ["right", "left"]) {
        await viewer.setAnkleCutaway({ side });
        const points = anklePoints(viewer.cutaway);
        const talus = viewer.cutaway.getObjectByName("talus");
        const tibia = viewer.cutaway.getObjectByName("tibia");
        const shin = rig.getBoneByName(side === "right" ? "shin_R" : "shin_L");
        const times = id === "seated-ankle-cars" ? [0, 2, 2.5, 3, 4, 5, 6, 7, 8, 10, 0]
          : id === "standing-calf-raise" ? [0, 7.5, end, 10, 12.1, 15, 0] : [0, end, end / 2, 0];
        for (const time of times) {
          viewer.seek(time);
          const posed = points.map(check => check(rig));
          if (live) posed.forEach((p, i) => assert.ok(p.distanceTo(baked.get(side + time)[i]) < 0.00025, side + " at " + time));
          else baked.set(side + time, posed);
          // A correct transform can still leave a detached dome. Measure
          // the moving talus against triangles in the tibia's rest frame.
          const toShin = shin.matrixWorld.clone().multiply(rig.boneInverses[rig.bones.indexOf(shin)]).invert();
          const dome = new THREE.Vector3(0, -Infinity, 0);
          const p = new THREE.Vector3();
          for (let i = 0; i < talus.geometry.attributes.position.count; i++) {
            talus.getVertexPosition(i, p).applyMatrix4(toShin);
            if (Math.abs(Math.abs(p.x) - 0.1153) < 0.005 && Math.abs(p.z - 0.0128) < 0.005 && p.y > dome.y) dome.copy(p);
          }
          const gap = distanceToSurface(dome, tibia);
          assert.ok(gap > 0.00025 && gap < 0.005, side + " at " + time + " gap " + gap);
          if (side === "right" && time === end) {
            const a = viewer.getAnkleAngles();
            assert.equal(Math.round(a.flexion), flexion);
            assert.equal(Math.round(a.shin), inclination);
            if (id === "knee-to-wall-ankle-rock") assert.ok(Math.abs(a.pitch) < 0.01);
          }
        }
        for (const layer of ["achilles", "lateral", "medial", "fascia"]) {
          await viewer.setAnkleCutaway({ side, layer });
          const check = ankleAttachments(viewer.cutaway, rig);
          for (const time of times.slice(1)) {
            viewer.seek(time);
            check();
          }
          if (id.endsWith("-heel-drop-off-a-step")) {
            const step = viewer.apparatusGroup.children[0].children[0];
            assert.equal(step.material.transparent, layer === "fascia");
          }
        }
      }
    }
  });
}

function hipFootprints(hip) {
  return Object.entries(footprints).flatMap(([name, ends]) => {
    const mesh = hip.getObjectByName(name);
    const { position } = mesh.geometry.attributes;
    return ends.map(([x, y, z], end) => {
      const target = new THREE.Vector3(hip.sign * x, y, z).multiplyScalar(0.001);
      const point = new THREE.Vector3();
      let index = -1, nearest = Infinity;
      for (let i = 0; i < position.count; i++) {
        const distance = point.fromBufferAttribute(position, i).distanceTo(target);
        if (distance < nearest) {
          index = i;
          nearest = distance;
        }
      }
      assert.ok(nearest < 0.002, name + " missing footprint " + end);
      const origin = name === "piriformis" || name === "gluteusMaximus" ? "sacrum" : "pelvis";
      const bone = hip.getObjectByName(end ? "femur" : origin);
      const rest = point.fromBufferAttribute(position, index);
      assert.ok(distanceToSurface(rest, bone) < 0.0005, name + " detached from " + bone.name);
      return { mesh, index, end, rest };
    });
  });
}

test("hip layers pick through the glutes, isolate a rotator and follow pure distal roll", async () => {
  const viewer = await shoulderViewer();
  for (const side of ["left", "right"]) {
    await viewer.setHipCutaway({ side });
    const hip = viewer.cutaway;
    assert.equal(hip.getObjectByName("piriformis"), undefined);
    const before = cameraState(viewer);
    const angles = viewer.getHipAngles();
    const ray = new THREE.Raycaster(new THREE.Vector3(hip.sign * 0.103, 0.93, -0.25), new THREE.Vector3(0, 0, 1));
    await viewer.setHipCutaway({ side, layer: "glutes" });
    assert.equal(hip.pick(ray), "gluteusMaximus");
    assert.equal(hip.getObjectByName("piriformis").visible, false);
    await viewer.setHipCutaway({ side, layer: "deep" });
    assert.equal(hip.pick(ray), "piriformis");
    await viewer.setHipCutaway({ side, layer: "deep", focus: "piriformis" });
    assert.ok(hip.getObjectByName("superiorGemellus").material.transparent);
    assert.ok(!hip.getObjectByName("piriformis").material.transparent);
    assert.deepEqual(cameraState(viewer), before);
    const suffix = side === "left" ? "_L" : "_R";
    const pivot = viewer.currentRoot.getObjectByName("thigh" + suffix).position;
    const twist = viewer.currentRoot.getObjectByName("thigh_twist" + suffix);
    twist.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hip.sign * Math.PI / 2);
    hip.update();
    assert.deepEqual(viewer.getHipAngles(), angles);
    for (const { mesh, index, end, rest } of hipFootprints(hip)) {
      if (end) rest.sub(pivot).applyQuaternion(twist.quaternion).add(pivot);
      assert.ok(mesh.getVertexPosition(index, new THREE.Vector3()).distanceTo(rest) < 1e-6, side + mesh.name);
    }
    await viewer.setHipCutaway({ side, layer: "bones" });
    assert.ok(!hip.getObjectByName("gluteusMaximus").visible);
    assert.ok(!hip.getObjectByName("piriformis").visible);
  }
  const stale = viewer.setHipCutaway({ side: "left", layer: "deep" });
  await viewer.setHipCutaway(null);
  await stale;
  assert.equal(viewer.cutaway, null);
});

for (const id of ["hip-car", "bodyweight-squat", "hip-led-squat"]) {
  test(id + " keeps both heads seated and muscle attachments fixed through turns, return and draft rebinding", {
    skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
  }, async () => {
    const viewer = await loadEquipmentMotion(id);
    const draft = JSON.parse(fs.readFileSync(new URL("../motions/" + id + ".json", assets)));
    if (id !== "hip-car") assert.ok(viewer.setFigureBuild("legs"));
    const between = id === "hip-led-squat" ? [1.3, 3, 4.75] : [0.7, 1.85, 1.9];
    const times = [...draft.keyframes.map(k => k.t), ...between, 0];
    const baked = {};
    for (const live of [false, true]) {
      if (live) {
        viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
        const base = fs.readFileSync(new URL("base-figure.glb", assets));
        viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
        await viewer.loadMotionDraft(draft);
      }
      const rig = viewer.currentRoot.getObjectByName("AnatomyFigure").skeleton;
      const inverse = bone => rig.boneInverses[rig.bones.indexOf(bone)];
      // Start the draft on the same side so it has to reuse the bound meshes.
      for (const side of live ? ["left", "right"] : ["right", "left"]) {
        await viewer.setHipCutaway({ side, layer: "deep" });
        const attachments = hipFootprints(viewer.cutaway);
        assert.equal(viewer.getFigureBuild(), "original");
        assert.deepEqual(viewer.getFigureBuilds(), ["original"]);
        const suffix = side === "left" ? "_L" : "_R";
        const socket = rig.getBoneByName("thigh" + suffix);
        const twist = rig.getBoneByName("thigh_twist" + suffix);
        const joint = new THREE.Vector3().setFromMatrixPosition(inverse(socket).clone().invert());
        const femur = viewer.cutaway.getObjectByName("femur");
        const cup = viewer.cutaway.getObjectByName("pelvis");
        const point = new THREE.Vector3();
        const vertices = mesh => {
          const positions = mesh.geometry.attributes.position;
          return Array.from({ length: positions.count }, (_, i) => point.fromBufferAttribute(positions, i).distanceTo(joint));
        };
        // Check the actual fitted surfaces, including the side of the mirror.
        const ball = vertices(femur).filter(r => Math.abs(r - 0.019) < 0.001);
        assert.ok(ball.length > 100);
        const radius = Math.min(...vertices(cup));
        assert.ok(radius > 0.020 && radius < 0.022);
        for (const t of times) {
          viewer.seek(t);
          const where = [id, live, side, t].join(" ");
          const pivot = socket.getWorldPosition(new THREE.Vector3());
          for (const mesh of [cup, femur]) {
            assert.ok(joint.clone().applyMatrix4(mesh.matrixWorld).distanceTo(pivot) < 0.0001, where);
          }
          const fullTurn = twist.matrixWorld.clone().multiply(inverse(twist));
          const pelvis = rig.getBoneByName("pelvis");
          const ring = pelvis.matrixWorld.clone().multiply(inverse(pelvis));
          for (const { mesh, index, end, rest } of attachments) {
            const expected = rest.clone().applyMatrix4(end ? fullTurn : ring);
            const rendered = mesh.getVertexPosition(index, point).applyMatrix4(mesh.matrixWorld);
            assert.ok(rendered.distanceTo(expected) < 0.0001, where + " " + mesh.name + " end " + end);
          }
          const neck = joint.clone().add(new THREE.Vector3(side === "left" ? 0.02 : -0.02, -0.016, -0.005));
          const actual = neck.clone().applyMatrix4(femur.matrixWorld);
          assert.ok(actual.distanceTo(neck.applyMatrix4(fullTurn)) < 0.0001, where);
          const key = side + t;
          if (!live) baked[key] = actual;
          else assert.ok(actual.distanceTo(baked[key]) < 0.001, where);
          const { tilt, thigh } = viewer.getHipAngles();
          if (id === "hip-car" && t === 1) {
            assert.ok(tilt < 1 && (side === "left" ? thigh < 6 : thigh > 100), where);
          }
          if (id === "bodyweight-squat" && t === 1.85) {
            assert.ok(Math.abs(tilt - 33) < 1 && Math.abs(thigh - 108) < 1, where);
          }
          if (id === "hip-led-squat" && t === 2.6) {
            assert.deepEqual([Math.round(tilt), Math.round(thigh)], [56, 107], where);
          }
        }
      }
    }
  });
}

test("cuff and lat insertions turn with the humerus while their origins stay put", async () => {
  const viewer = await shoulderViewer();
  // Landmarks on the fitted humerus in millimetres, in the neutral pose.
  const insertions = {
    supraspinatus: [200, 1416, 24], infraspinatus: [197, 1425, 10],
    teresMinor: [204, 1410, 19], subscapularis: [179, 1415, 35], latissimus: [190, 1377, 24],
  };
  for (const [side, suffix, sign] of [["right", "R", -1], ["left", "L", 1]]) {
    await viewer.setShoulderCutaway({ side, layer: "muscles", showLat: true });
    const head = viewer.currentRoot.getObjectByName("upper_arm_" + suffix).position;
    const twist = viewer.currentRoot.getObjectByName("upper_arm_twist_" + suffix);
    twist.quaternion.setFromAxisAngle(twist.position.clone().sub(head).normalize(), sign * Math.PI / 2);
    viewer.currentRoot.updateMatrixWorld();
    viewer.cutaway.update();
    for (const [name, [x, y, z]] of Object.entries(insertions)) {
      const mesh = viewer.cutaway.getObjectByName(name);
      const points = mesh.geometry.attributes.position;
      const target = new THREE.Vector3(sign * x, y, z).multiplyScalar(0.001);
      const rest = new THREE.Vector3();
      let attached = 0, medial = 0;
      for (let i = 0; i < points.count; i++) {
        rest.fromBufferAttribute(points, i);
        if (rest.distanceTo(target) < 0.001) {
          rest.sub(head).applyQuaternion(twist.quaternion).add(head);
          attached++;
        } else if (Math.abs(rest.x) < 0.12) {
          medial++;
        } else continue;
        assert.ok(mesh.getVertexPosition(i, new THREE.Vector3()).distanceTo(rest) < 0.0001, name);
      }
      assert.ok(attached && medial, name);
    }
  }
});

test("scrubbing across a half-turn keeps the cuff on a continuous path", async () => {
  const viewer = await shoulderViewer();
  await viewer.setShoulderCutaway({ side: "right", layer: "muscles" });
  const mesh = viewer.cutaway.getObjectByName("infraspinatus");
  const twist = viewer.currentRoot.getObjectByName("upper_arm_twist_R");
  const head = viewer.currentRoot.getObjectByName("upper_arm_R").position;
  const offset = twist.position.clone().sub(head);
  const pose = angle => {
    twist.rotation.x = angle;
    twist.position.copy(offset).applyQuaternion(twist.quaternion).add(head);
    viewer.currentRoot.updateMatrixWorld();
    viewer.cutaway.update();
    return Array.from({ length: mesh.geometry.attributes.position.count },
      (_, i) => mesh.getVertexPosition(i, new THREE.Vector3()));
  };
  const before = pose(Math.PI - 0.001);
  const after = pose(Math.PI + 0.001);
  assert.ok(after.every((v, i) => v.distanceTo(before[i]) < 0.001));
  assert.deepEqual(pose(Math.PI - 0.001), before);
});

test("the cutaway humerus follows axial rotation while the socket stays put", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const entry = motions.find(m => m.id === "overhead-shoulder-axial-rotation");
  const data = fs.readFileSync(new URL(entry.glb, assets));
  const gltf = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
  const viewer = makeViewer(entry, gltf);
  await viewer.loadMotion(entry.id);
  await viewer.setShoulderCutaway({ side: "right", layer: "bones" });
  const landmark = name => viewer.cutaway.getObjectByName(name).getVertexPosition(0, new THREE.Vector3());
  const socket = landmark("scapula");
  const arm = landmark("humerus");
  const position = name => gltf.scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  const head = position("upper_arm_R");
  const axis = position("forearm_R").sub(head).normalize();
  const rotation = new THREE.Quaternion();
  const forearm = gltf.scene.getObjectByName("forearm_R");
  const start = forearm.getWorldQuaternion(rotation.clone()).invert();
  for (const t of [1, 3, 0]) {
    viewer.seek(t);
    forearm.getWorldQuaternion(rotation).multiply(start);
    const expected = arm.clone().sub(head).applyQuaternion(rotation).add(head);
    assert.ok(landmark("humerus").distanceTo(expected) < 0.001);
    assert.ok(landmark("scapula").distanceTo(socket) < 0.001);
    assert.ok(position("forearm_R").sub(head).normalize().angleTo(axis) < 0.001);
  }
});

test("public seated, prone, standing and overhead poses fit phone and wide views", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  for (const [id, secondView] of [
    ["30-second-chair-stand", "side_right"],
    ["timed-up-and-go", "three_quarter"],
    ["four-stage-balance-test", "three_quarter"],
    ["90-90-hip-pails-rails", "front"],
    ["push-up", "three_quarter"],
    ["bodyweight-squat", "side_right"],
    ["overhead-press", "three_quarter"],
    ["forward-sled-drag", "three_quarter"],
    ["modified-90-90-liftoff-rollover", "side_right"],
  ]) {
    const entry = motions.find((m) => m.id === id);
    const data = fs.readFileSync(new URL(entry.glb, assets));
    const gltf = await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), "");
    const viewer = makeViewer(entry, gltf);
    await viewer.loadMotion(id);
    const times = entry.phases.map((p) => p.t);
    // The widest part of the seated arc falls between the authored poses.
    if (id === "modified-90-90-liftoff-rollover") {
      for (let i = 0; i < entry.duration_s * entry.fps; i += 3) times.push(i / entry.fps);
    }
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

test("training props track the correct limbs, and switching motions resets the straps", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const viewer = makeViewer(motions[0], null);
  const load = async (id) => {
    const entry = motions.find(m => m.id === id);
    const data = fs.readFileSync(new URL(entry.glb, assets));
    viewer.manifest.motions = [entry];
    viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
    await viewer.loadMotion(id);
    viewer.seek(entry.phases[1].t);
  };
  const at = name => viewer.currentRoot.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  await load("slider-mountain-climbers");
  assert.equal(viewer.accessoryBindings[0].objs.length, 2);
  for (const [index, side] of ["L", "R"].entries()) {
    const disc = viewer.accessoryBindings[0].objs[index];
    const foot = at("forefoot_" + side);
    assert.ok(Math.abs(disc.position.x - foot.x) < 1e-5);
    assert.ok(Math.abs(disc.position.z - foot.z) < 1e-5);
    assert.ok(disc.position.y < 0.01);
  }
  await load("seated-hallux-adduction");
  const band = viewer.accessoryBindings[0].objs[0];
  assert.ok(Math.abs(band.scale.y - at("toe_1_02_L").distanceTo(at("toe_1_02_R"))) < 1e-5);
  const detail = viewer.controls.getDistance();
  viewer.setCameraPreset("side_right", true);
  assert.ok(viewer.controls.getDistance() > detail * 1.5);
  await load("seated-ball-adduction");
  const ball = viewer.accessoryBindings[0].objs[0];
  // The squeezed ball stays midway between the knees and bulges up to 5 mm forward.
  const off = ball.position.clone().sub(at("shin_L").lerp(at("shin_R"), 0.5));
  assert.ok(Math.abs(off.x) < 1e-5 && Math.abs(off.y) < 1e-3 && off.z > 0 && off.z < 0.005);
  for (const id of ["suspension-lunge-fly", "suspension-lunge-shoulder-stretch"]) {
    await load(id);
    const beam = viewer.trxAnchorBeam.position;
    assert.ok(beam.z < 0);
    assert.equal(beam.y, 1.75);
    for (const strap of [viewer.trxStrapL, viewer.trxStrapR]) {
      const top = strap.localToWorld(new THREE.Vector3(0, 0.5, 0));
      assert.ok(Math.hypot(top.y - beam.y, top.z - beam.z) < 1e-6);
    }
  }
  await load("suspension-single-arm-lat-pull");
  assert.ok(viewer.trxAnchorBeam.position.z > 0);
  assert.equal(viewer.trxAnchorBeam.position.y, 2.4);
  assert.equal(viewer.trxHandleL.visible, false);
  assert.equal(viewer.trxStrapL.visible, false);
  await load("trx-suspension-row");
  assert.equal(viewer.trxHandleL.visible, true);
  assert.equal(viewer.trxStrapL.visible, true);
});

async function loadEquipmentMotion(id) {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const entry = motions.find(m => m.id === id);
  const bytes = fs.readFileSync(new URL(entry.glb, assets));
  const viewer = makeViewer(entry, await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, ""));
  await viewer.loadMotion(id);
  return viewer;
}

test("the platform rolls on the floor while both hands stay on the deck", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("balance-platform-plank-tilt");
  const platform = viewer.apparatusGroup.children[0];
  const deck = platform.children[0];
  const mesh = viewer.currentRoot.getObjectByProperty("isSkinnedMesh", true);
  const { skinIndex } = mesh.geometry.attributes;
  const hands = { L: [], R: [] };
  for (let i = 0; i < skinIndex.count; i++) {
    const name = mesh.skeleton.bones[skinIndex.getX(i)].name;
    if (/^(hand|palm|thumb|index|middle|ring|pinky)_.*[LR]$/.test(name)) hands[name.at(-1)].push(i);
  }
  const point = new THREE.Vector3();
  let tilt;
  for (const phase of [1, 2, 3, 1]) {
    viewer.seek(viewer.currentMotion.phases[phase].t);
    if (phase === 1) tilt = platform.rotation.z;
    if (phase === 3) assert.ok(tilt * platform.rotation.z < 0);
    const bottom = new THREE.Box3().setFromObject(platform, true).min.y;
    assert.ok(Math.abs(bottom) < 0.001, `platform base at ${bottom} m in phase ${phase}`);
    viewer.currentRoot.updateMatrixWorld(true);
    const toDeck = deck.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    for (const hand of Object.values(hands)) {
      let gap = Infinity;
      for (const i of hand) {
        mesh.getVertexPosition(i, point).applyMatrix4(toDeck);
        if (Math.hypot(point.x, point.z) <= deck.geometry.parameters.radiusTop)
          gap = Math.min(gap, point.y - deck.geometry.parameters.height / 2);
      }
      assert.ok(Math.abs(gap) < 0.002, `hand gap of ${gap} m in phase ${phase}`);
    }
  }
});

test("the tracked inferior angle matches the animated cutaway vertex and the gold point stays on the supporting hand", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  for (const id of ["scapular-pull-up", "pull-up", "single-arm-dumbbell-row"]) {
    const viewer = await loadEquipmentMotion(id);
    const anatomy = await loadEquipmentMotion(id);
    await anatomy.setShoulderCutaway({ side: "right", layer: "bones" });
    const blade = anatomy.cutaway.getObjectByName("scapula");
    const rest = blade.geometry.attributes.position;
    let tip = 0;
    for (let i = 1; i < rest.count; i++) if (rest.getY(i) < rest.getY(tip)) tip = i;
    const hand = viewer.currentRoot.getObjectByName(id === "single-arm-dumbbell-row" ? "middle_01_L" : "middle_01_R");
    for (const frame of ["chest", "room"]) {
      viewer.setMotionGuides({ path: true, steady: true, start: true, frame });
      const g = viewer.guides;
      viewer.setCameraPreset(frame === "room" ? "back" : "side_right", true);
      viewer.frameMotionGuides();
      viewer.camera.updateMatrixWorld();
      for (const t of [0, 0.6, 1.35, 1.8, 3.17, 0.6, viewer.currentMotion.duration_s, 0.27]) {
        viewer.seek(t);
        anatomy.seek(t);
        const point = g.cursor.getWorldPosition(new THREE.Vector3());
        assert.ok(point.distanceTo(blade.getVertexPosition(tip, new THREE.Vector3())) < 1e-6, id + " at " + t);
        assert.ok(g.referencePoint.position.distanceTo(hand.getWorldPosition(new THREE.Vector3())) < 1e-6);
        assert.ok(g.anchor.position.distanceTo(g.referencePoint.position) < 0.002);
        for (const sample of g.samples) {
          const p = g.route.localToWorld(sample.clone()).project(viewer.camera);
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.9, id + " clipped route");
        }
      }
    }
  }
});

test("suspension row keeps each strap at a fixed length through the pull and return", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("trx-suspension-row");
  const { fps, duration_s } = viewer.currentMotion;
  const straps = [viewer.trxStrapL, viewer.trxStrapR];
  const lengths = straps.map(() => []);
  for (let i = 0; i <= duration_s * fps; i++) {
    viewer.seek(i / fps);
    straps.forEach((strap, side) => lengths[side].push(strap.scale.y));
  }
  for (const samples of lengths) {
    assert.ok(Math.max(...samples) - Math.min(...samples) < 0.004, "strap stretches during the row");
  }
});

test("breath guides follow the changing surface while the spine stays still", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  for (const [id, axis] of [["abdominal-excursion", "z"], ["lateral-rib-expansion", "x"]]) {
    const viewer = await loadEquipmentMotion(id);
    viewer.setMotionGuides({ path: true, steady: true, start: true });
    const g = viewer.guides;
    const cue = () => motionGuideFor(id).cue(viewer.getCurrentPhase(viewer.getCurrentPlaybackTime()).label);
    const start = g.cursor.position.clone();
    viewer.seek(1.5);
    assert.match(cue(), /Inhale/);
    const mid = g.cursor.position.clone();
    viewer.seek(2.5);
    assert.match(cue(), /Pause/);
    const travel = Math.abs(g.cursor.position[axis] - start[axis]);
    assert.ok(travel > 0.006 && travel < 0.011, id);
    viewer.frameMotionGuides();
    viewer.camera.updateMatrixWorld();
    const screenX = p => p.clone().project(viewer.camera).x * viewer.container.clientWidth / 2;
    const pixels = Math.abs(screenX(g.cursor.position) - screenX(start));
    assert.ok(pixels > g.cursor.material.size * 1.5, id + " travel " + pixels);
    assert.ok(Math.abs(mid[axis] - start[axis]) < travel && mid.distanceTo(start) > 0.002);
    assert.ok(g.anchor.position.distanceTo(g.referencePoint.position) < 0.001);
    viewer.seek(3.5);
    assert.match(cue(), /Exhale/);
    viewer.seek(1.5);
    assert.match(cue(), /Inhale/);
    assert.ok(g.cursor.position.distanceTo(mid) < 1e-6);
    viewer.seek(0);
    assert.ok(g.cursor.position.distanceTo(start) < 1e-6);

    const draft = JSON.parse(fs.readFileSync(new URL(`../../motions/${id}.json`, import.meta.url)));
    viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
    const base = fs.readFileSync(new URL("base-figure.glb", assets));
    viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
    await viewer.loadMotionDraft(draft, { initialTime: 2.5 });
    const excursion = () => viewer.guides.cursor.position.distanceTo(viewer.guides.samples[0]);
    const full = excursion();
    assert.ok(Math.abs(full - travel) < 0.001);
    for (const frame of draft.keyframes) frame.shape_weights[motionGuideFor(id).surface] *= 0.5;
    viewer.updateMotionDraft(draft, { preserveTime: true });
    assert.ok(Math.abs(excursion() - full / 2) < 1e-5);
  }
});

test("lower-body paths travel relative to the named steady reference", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  for (const id of [
    "bodyweight-squat", "hip-led-squat", "kettlebell-goblet-squat", "wall-reach-hip-hinge",
    "knee-to-wall-ankle-rock", "banded-ankle-dorsiflexion-mobilization", "elevated-foot-banded-ankle-rock",
    "straight-knee-heel-drop-off-a-step", "bent-knee-heel-drop-off-a-step", "seated-ankle-cars",
  ]) {
    const viewer = await loadEquipmentMotion(id);
    viewer.setMotionGuides({ path: true, steady: true, start: true });
    const g = viewer.guides;
    const duration = viewer.getCurrentMotion().duration_s;
    const first = g.samples[0];
    assert.ok(g.samples.some(p => p.distanceTo(first) > 0.045), id);
    for (let i = 32; i >= 0; i--) {
      viewer.seek(duration * i / 32);
      const drift = g.anchor.position.distanceTo(g.referencePoint.position);
      assert.ok(drift < 0.012, id + " drift " + drift);
    }
    assert.ok(g.cursor.position.distanceTo(first) < 1e-5);
  }
});

const directionOnly = { path: false, steady: false, start: false, resistance: true };
const up = new THREE.Vector3(0, 1, 0);

test("gravity follows the right handle through translation and rotation without inheriting its axes", async () => {
  const viewer = floorMotion();
  const { scene } = await viewer.loader.loadAsync();
  scene.name = "AnatomyFigure";
  const arm = scene.getObjectByName("pelvis");
  for (const [name, x, y] of [
    ["upper_arm", 0, 0], ["forearm", 0, 0.2], ["hand", 0, 0.4],
    ["middle_01", 0, 0.5], ["index_01", 0.03, 0.5], ["pinky_01", -0.03, 0.5],
  ]) {
    const bone = new THREE.Bone();
    bone.name = name + "_R";
    bone.position.set(x, y, 0);
    arm.add(bone);
  }
  const entry = viewer.manifest.motions[0];
  entry.id = "dumbbell-arm-bar-roll";
  entry.accessories = [{ kind: "dumbbell", attach: "hand_R" }];
  await viewer.loadMotion(entry.id);
  viewer.setMotionGuides(directionOnly);
  const { arrow } = viewer.guides;
  const handle = viewer.accessoryGroup.children[0].children[0];
  const original = arrow.position.clone();
  for (const t of [1, 0.23, 2, 0]) {
    viewer.seek(t);
    handle.parent.rotation.z = t + 0.7;
    viewer.guides.update(t);
    assert.ok(arrow.visible && !viewer.guides.path.visible);
    assert.ok(arrow.position.distanceTo(handle.getWorldPosition(new THREE.Vector3())) < 1e-6);
    assert.equal(up.clone().applyQuaternion(arrow.quaternion).y, -1);
  }
  assert.ok(arrow.position.distanceTo(original) < 1e-6);
  viewer.setMotionGuides({ ...directionOnly, path: true, resistance: false });
  assert.ok(!arrow.visible && viewer.guides.path.visible);
});

const compiledGuides = { skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs" };

test("gravity stays on the actual weight through both holds, backward seeks, orbit and wrap", compiledGuides, async () => {
  for (const id of ["dumbbell-arm-bar-roll", "kettlebell-goblet-squat"]) {
    const viewer = await loadEquipmentMotion(id);
    const duration = viewer.currentMotion.duration_s;
    const weight = viewer.accessoryGroup.children[0].children[0];
    viewer.seek(1.7);
    viewer.setMotionGuides(directionOnly);
    const { arrow } = viewer.guides;
    const held = arrow.position.clone();
    viewer.frameMotionGuides();
    viewer.camera.updateMatrixWorld();
    for (const t of [0, 0.7, 1.4, 1.65, 2, 2.3, 3.17, duration - 0.001, duration, 0.001, 1.7, 0]) {
      viewer.seek(t);
      const center = new THREE.Box3().setFromObject(weight, true).getCenter(new THREE.Vector3());
      assert.ok(arrow.position.distanceTo(center) < 1e-6, id + " " + t);
      assert.ok(up.clone().applyQuaternion(arrow.quaternion).distanceTo(new THREE.Vector3(0, -1, 0)) < 1e-6);
      for (const point of [center, arrow.tip.clone()]) {
        point.project(viewer.camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, id + " " + t);
      }
    }
    assert.ok(held.distanceTo(arrow.position) > 0.09);
    viewer.setCameraPreset("front", true);
    viewer.setPropsVisible(false);
    assert.ok(!arrow.visible);
    viewer.setPropsVisible(true);
    assert.ok(arrow.visible && up.clone().applyQuaternion(arrow.quaternion).y === -1);
    viewer.setMotionGuides(null);
    assert.equal(arrow.parent, null);
  }
});

test("the supported wrist gets a steady marker with no path while the hips drop and return", compiledGuides, async () => {
  const viewer = await loadEquipmentMotion("hand-supported-mini-squat");
  const { duration_s } = viewer.currentMotion;
  // Path and Fade need a moving point, so asking for them changes nothing.
  viewer.setMotionGuides({ path: true, steady: true, start: false, fade: true });
  const { path, steady, anchor, referencePoint } = viewer.guides;
  assert.ok(!path.visible && steady.visible);
  assert.ok(viewer.bodyShellMaterials.every(({ material }) => material.opacity === 1));
  const at = name => viewer.currentRoot.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  let drop = 0;
  viewer.seek(0);
  const hips = at("pelvis").y;
  for (const t of [0, 0.8125, 1.625, 2, 2.375, 3.0625, 3.75, duration_s, 2, 0.4]) {
    viewer.seek(t);
    assert.ok(referencePoint.position.distanceTo(at("hand_R")) < 1e-6, "dot at " + t);
    assert.ok(referencePoint.position.distanceTo(anchor.position) < 0.0005, "wrist drift at " + t);
    drop = Math.max(drop, hips - at("pelvis").y);
  }
  assert.ok(drop > 0.045, "hips drop " + drop);
  assert.equal(motionGuideFor("mini-squat"), undefined);
});

test("one switchable pull follows the real strap edge toward the pole in both ankle rocks", compiledGuides, async () => {
  for (const id of ["banded-ankle-dorsiflexion-mobilization", "elevated-foot-banded-ankle-rock"]) {
    const viewer = await loadEquipmentMotion(id);
    const [strap, ordinary] = viewer.accessoryBindings[0].objs;
    assert.ok(ordinary.visible);
    viewer.setMotionGuides({ path: true, steady: true, start: false });
    assert.ok(ordinary.visible, "old embeds keep the prop arrow");
    viewer.setMotionGuides(directionOnly);
    const { arrow } = viewer.guides;
    const { position_m: [x, y, z], size_m: [, , height] } = viewer.currentMotion.apparatus[0];
    const tie = new THREE.Vector3(x, z + height - 0.024, -y);
    for (const t of [5.999, 6, 0.001, 1.35, 2.75, 4.25, 5, 2.75, 0]) {
      viewer.seek(t);
      const at = i => new THREE.Vector3().fromBufferAttribute(strap.geometry.attributes.position, i);
      const exit = at(2).lerp(at(3), 0.5);
      assert.ok(arrow.visible && !ordinary.visible);
      assert.ok(arrow.position.distanceTo(exit) < 1e-6);
      assert.ok(up.clone().applyQuaternion(arrow.quaternion).dot(tie.clone().sub(exit).normalize()) > 0.999999);
    }
    // The authored foot stays planted. Move it relative to the pole to
    // distinguish a live attachment from a cached line through setup.
    const start = arrow.position.clone();
    viewer.currentRoot.position.x += 0.06;
    viewer.seek(2.75);
    assert.ok(Math.abs(arrow.position.x - start.x - 0.06) < 1e-5);
    assert.ok(up.clone().applyQuaternion(arrow.quaternion).dot(tie.sub(arrow.position).normalize()) > 0.999999);
    viewer.currentRoot.position.x -= 0.06;
    for (const item of viewer.getProps().filter(p => p.label !== "Box")) {
      viewer.setPropVisible(item.id, false);
      assert.ok(!arrow.visible && !ordinary.visible);
      viewer.setPropVisible(item.id, true);
      assert.ok(arrow.visible && !ordinary.visible);
    }
    viewer.setMotionGuides({ ...directionOnly, resistance: false });
    viewer.seek(2.75);
    assert.ok(!ordinary.visible && !arrow.visible && strap.visible);
    viewer.setMotionGuides(null);
    assert.ok(ordinary.visible);
  }
});

test("bird dog marks only the confirmed palm and knee patches, including both sides of the release", compiledGuides, async () => {
  const viewer = await loadEquipmentMotion("loaded-bird-dog");
  const layers = { path: false, steady: false, start: false, support: true };
  viewer.setMotionGuides(layers);
  const g = viewer.guides;
  const [hand, right, left] = ["Left palm", "Right knee", "Left knee"].map(name => g.getObjectByName(name));
  // Sample the moving skin without relying on a render pass or on the dumbbell's matrix updates.
  viewer.setPropsVisible(false);
  for (const t of [0, 0.117, 0.133, 1.5, 2.6, 3.9, 4.87, 6.167, 6.183, 6.299, 6.3, 0.001, 6.167, 0.117]) {
    viewer.seek(t);
    assert.ok(hand.visible && right.visible && !g.path.visible);
    assert.equal(left.visible, t < 0.133 || t > 6.167, String(t));
    // The open palm contacts under hand_L, inward from the old pinky edge.
    for (const [mark, x, z] of [[hand, 0.2947, 0.5757], [right, -0.1506, 0.0878], [left, 0.1368, 0.0917]]) {
      if (!mark.visible) continue;
      assert.ok(Math.abs(mark.position.y) < 0.0025 && mark.position.distanceTo(new THREE.Vector3(x, 0, z)) < 0.01);
    }
  }
  viewer.setMotionGuides({ ...layers, support: false, path: true });
  assert.ok(g.path.visible && !hand.visible && !right.visible && !left.visible);
});

test("the chair marks the thigh pad, shin roller and both feet only while each part is shown", compiledGuides, async () => {
  const viewer = await loadEquipmentMotion("incline-roman-chair-side-bend");
  viewer.setMotionGuides({ path: true, steady: false, start: false, support: true });
  const [pad, bar, left, right] = ["Right thigh pad", "Left shin restraint", "Left foot", "Right foot"]
    .map(name => viewer.guides.getObjectByName(name));
  const marks = [pad, bar, left, right];
  const expected = [[0.0314, 0.4888, 0.0349], [0.6465, 0.2951, 0.0691], [0.7233, 0.1426, 0.2069], [0.6849, 0.1042, 0.0501]]
    .map(p => new THREE.Vector3(...p));
  for (const t of [0, 0.72, 1.4, 2, 3.799, 3.8, 0.001, 2.7, 1.41]) {
    viewer.seek(t);
    for (const [i, mark] of marks.entries()) {
      assert.ok(mark.visible, mark.name + " at " + t);
      assert.ok(mark.position.distanceTo(expected[i]) < 0.001, mark.name + " at " + t);
    }
  }
  viewer.setPropVisible("apparatus:thigh_pad", false);
  assert.ok(!pad.visible && bar.visible && left.visible);
  viewer.setPropVisible("apparatus:bar", false);
  assert.ok(!bar.visible && viewer.guides.path.visible);
  viewer.setPropVisible("apparatus:footplate", false);
  assert.ok(!left.visible && !right.visible);
  viewer.setPropsVisible(true);
  assert.ok(marks.every(mark => mark.visible));
});

test("both ankle comparison entries keep the same band slopes, ties and step in view", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const floor = await loadEquipmentMotion("banded-ankle-dorsiflexion-mobilization");
  const raised = await loadEquipmentMotion("elevated-foot-banded-ankle-rock");
  for (const viewer of [floor, raised]) {
    viewer.container.clientWidth = 160;
    viewer.container.clientHeight = 344;
    viewer.handleResize();
    viewer.seek(2.75);
    viewer.currentRoot.updateMatrixWorld(true);
    viewer.apparatusGroup.updateMatrixWorld(true);
  }
  for (const preset of ["side_right", "three_quarter"]) {
    let previous;
    for (const first of [floor, raised]) {
      first.comparison = { other: first === floor ? raised : floor, timeAt: t => t };
      first.setCameraPreset(preset, true);
      first.camera.updateMatrixWorld();
      if (previous) assert.ok(previous.distanceTo(first.camera.position) < 1e-5, preset);
      previous = first.camera.position.clone();
      const project = p => {
        p.project(first.camera);
        assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1, preset);
        return p;
      };
      const slopes = [floor, raised].map(viewer => {
        const pole = viewer.currentMotion.apparatus.find(a => a.kind === "pole");
        const [x, y, z] = pole.position_m;
        const tie = project(new THREE.Vector3(x, z + pole.size_m[2] - 0.024, -y));
        const ankle = project(viewer.currentRoot.getObjectByName("hindfoot_R").getWorldPosition(new THREE.Vector3()));
        return (ankle.y - tie.y) / (ankle.x - tie.x);
      });
      assert.ok(slopes[0] > 0 && slopes[1] > slopes[0], preset + " slopes " + slopes);
      const step = raised.apparatusGroup.children[1];
      step.traverseVisible(object => {
        if (!object.isMesh) return;
        for (let i = 0; i < object.geometry.attributes.position.count; i++) {
          project(object.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(object.matrixWorld));
        }
      });
      first.comparison = null;
    }
  }
});

test("both push-up comparison entries keep the whole figures and the bench in view on a phone", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const floor = await loadEquipmentMotion("push-up");
  const bench = await loadEquipmentMotion("incline-push-up");
  // Pane sizes in the split view on phones 320 and 390 px wide.
  for (const [width, height] of [[160, 224], [195, 387]]) {
    for (const viewer of [floor, bench]) {
      Object.assign(viewer.container, { clientWidth: width, clientHeight: height });
      viewer.handleResize();
    }
    for (const first of [floor, bench]) {
      first.comparison = { other: first === floor ? bench : floor, timeAt: t => t };
      first.setCameraPreset("side_right", true);
      first.comparison = null;
      for (const times of [[0, 0], [1.65, 2.3], [2.15, 2.7], [4, 4.6]]) {
        for (const [i, viewer] of [floor, bench].entries()) {
          const time = times[i];
          viewer.seek(time);
          viewer.camera.copy(first.camera);
          const { min, max } = projectedBounds(viewer);
          const extent = Math.max(-min.x, max.x, -min.y, max.y);
          assert.ok(extent < 0.95, `${viewer.currentMotion.id} at ${time} in ${width} × ${height}: ${extent}`);
        }
      }
    }
  }
});

test("a draft keeps its original build if the compiled clip fails to reload", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("bodyweight-squat");
  assert.ok(viewer.setFigureBuild("legs"));
  const draft = JSON.parse(fs.readFileSync(new URL("../../motions/bodyweight-squat.json", import.meta.url)));
  viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
  const base = fs.readFileSync(new URL("base-figure.glb", assets));
  viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
  await viewer.loadMotionDraft(draft);
  assert.equal(viewer.getFigureBuild(), "original");
  assert.deepEqual(viewer.getFigureBuilds(), ["original"]);
  viewer.loader.loadAsync = async () => { throw new Error("offline"); };
  await assert.rejects(viewer.exitDraftMode(), /offline/);
  assert.deepEqual(viewer.getFigureBuilds(), ["original"]);
  assert.equal(viewer.setFigureBuild("waist"), false);
});

test("opening the shoulder restores the original waist for the lat attachment", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("overhead-press");
  const { position } = viewer.currentRoot.getObjectByName("AnatomyFigure").geometry.attributes;
  const original = position.clone();
  assert.ok(viewer.setFigureBuild("waist"));
  await viewer.setShoulderCutaway({ side: "left", layer: "muscles", showLat: true });
  assert.equal(viewer.getFigureBuild(), "original");
  assert.deepEqual(position.array, original.array);
  assert.equal(viewer.setFigureBuild("waist"), false);
  await viewer.setShoulderCutaway(null);
  assert.ok(viewer.setFigureBuild("waist"));
});

test("figure builds preserve contact geometry and restore the exact neutral mesh", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  for (const id of [
    "bodyweight-squat", "hip-led-squat", "kettlebell-goblet-squat", "wall-slide",
    "overhead-press", "shoulder-car", "straight-knee-heel-drop-off-a-step", "bent-knee-heel-drop-off-a-step",
  ]) {
    const viewer = await loadEquipmentMotion(id);
    const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
    const { position, normal, skinIndex, uv } = body.geometry.attributes;
    const initial = position.clone(), normals = normal.clone(), mask = uv.clone();
    const triplet = (a, i) => new THREE.Vector3().fromBufferAttribute(a, i);
    const builds = id === "kettlebell-goblet-squat" ? ["original", "waist"] : ["original", "waist", "legs"];
    assert.deepEqual(viewer.getFigureBuilds(), ["original", "fuller", "female", "soft_torso", ...builds.slice(1)]);
    assert.equal(viewer.getFigureBuild(), "original");
    const landmark = motionGuideFor(id).alternatives?.[0].moving ?? motionGuideFor(id).moving;
    viewer.setMotionGuides({ path: true, steady: true, start: true, landmark });
    viewer.seek(0.63);
    const pose = viewer.guides.start.geometry.attributes.position.clone();
    const time = viewer.getCurrentPlaybackTime();
    for (const build of builds.slice(1)) {
      assert.ok(viewer.setFigureBuild(build));
      assert.equal(viewer.getCurrentPlaybackTime(), time);
      const joint = viewer.currentRoot.getObjectByName(landmark).getWorldPosition(new THREE.Vector3());
      assert.ok(viewer.guides.worldPoint.distanceTo(joint) < 1e-6, id + " " + build);
      assert.notDeepEqual(viewer.guides.start.geometry.attributes.position.array, pose.array);
      assert.deepEqual(uv.array, mask.array);
      let peak = 0;
      for (let i = 0; i < position.count; i++) {
        const delta = triplet(initial, i).distanceTo(triplet(position, i));
        if (!delta) continue;
        const bone = body.skeleton.bones[skinIndex.getX(i)].name;
        assert.match(bone, build === "waist" ? /^(spine|pelvis|thigh)/ : /^(shin|thigh)/, id);
        assert.ok(Math.abs(triplet(normal, i).length() - 1) < 1e-5);
        peak = Math.max(peak, delta);
      }
      assert.ok(peak > 0.006 && peak < 0.024, id + " displacement " + peak);
    }
    if (id === "kettlebell-goblet-squat") assert.equal(viewer.setFigureBuild("legs"), false);
    assert.ok(viewer.setFigureBuild("original"));
    assert.deepEqual(position.array, initial.array);
    assert.deepEqual(normal.array, normals.array);
    assert.deepEqual(viewer.guides.start.geometry.attributes.position.array, pose.array);
  }
});

test("whole-body builds reshape the figure around the original hands, feet and joints", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("bodyweight-squat");
  const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
  const { position, normal, skinIndex, skinWeight, uv } = body.geometry.attributes;
  const initial = position.clone(), normals = normal.clone();
  const point = (a, i) => new THREE.Vector3().fromBufferAttribute(a, i);
  // A whole-body build loads before it applies.
  const settled = async version => {
    for (let i = 0; i < 200 && position.version === version; i++) await new Promise(resolve => setTimeout(resolve, 5));
  };
  for (const [build, least, most] of [["fuller", 0.018, 0.026], ["female", 0.035, 0.05], ["soft_torso", 0.035, 0.05]]) {
    const version = position.version;
    assert.ok(viewer.setFigureBuild(build));
    assert.equal(viewer.getFigureBuild(), build);
    await settled(version);
    let peak = 0;
    const knee = new THREE.Vector3();
    let ring = 0;
    for (let i = 0; i < position.count; i++) {
      const delta = point(position, i).sub(point(initial, i));
      const bone = body.skeleton.bones[skinIndex.getX(i)].name;
      if (/^(hand|palm|thumb|index|middle|ring|pinky|hindfoot|midfoot|forefoot|toe)/.test(bone) && skinWeight.getX(i) > 0.99) {
        assert.equal(delta.length(), 0, build + " moved " + bone);
      }
      if (/^(shin|patella|thigh)/.test(bone) && Math.abs(initial.getY(i) - 0.474) < 0.03) { knee.add(delta); ring++; }
      assert.ok(Math.abs(point(normal, i).length() - 1) < 1e-5);
      peak = Math.max(peak, delta.length());
    }
    assert.ok(peak > least && peak < most, build + " displacement " + peak);
    // Vertices doubled along a UV seam move together, so the surface stays closed.
    const seams = new Map();
    for (let i = 0; i < position.count; i++) {
      const key = point(initial, i).toArray().join();
      const twin = seams.get(key);
      if (twin === undefined) seams.set(key, i);
      else assert.ok(point(position, i).distanceTo(point(position, twin)) < 1e-6, build + " opened a seam");
    }
    assert.ok(seams.size < position.count);
    // The surface stays centred on the shared knee joint.
    assert.ok(knee.divideScalar(ring).length() < 0.004, build + " knee drift " + knee.length());
    assert.deepEqual(body.geometry.attributes.restPosition.array, initial.array);
  }
  // A choice made while a build loads wins.
  assert.ok(viewer.setFigureBuild("original"));
  assert.ok(viewer.setFigureBuild("fuller"));
  assert.ok(viewer.setFigureBuild("original"));
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(viewer.getFigureBuild(), "original");
  assert.deepEqual(position.array, initial.array);
  assert.deepEqual(normal.array, normals.array);
  // A figure with another vertex layout keeps its own surface.
  uv.setX(0, uv.getX(0) + 0.25);
  assert.ok(viewer.setFigureBuild("female"));
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(viewer.getFigureBuild(), "original");
  assert.deepEqual(position.array, initial.array);
});

test("a whole-body build lies flat on the floor where Original rests on it", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  // The hips press at the first time, the lower abdomen at the second.
  for (const [id, build, time, least] of [["floor-get-up", "female", 1.5, 0.012], ["prone-press-up", "soft_torso", 0.2, 0.018]]) {
    const viewer = await loadEquipmentMotion(id);
    assert.deepEqual(viewer.getFigureBuilds(), ["original", "fuller", "female", "soft_torso"]);
    const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
    const { position } = body.geometry.attributes;
    const read = (get = body.getVertexPosition) => Array.from({ length: position.count }, (_, i) =>
      get.call(body, i, new THREE.Vector3()).applyMatrix4(body.matrixWorld));
    viewer.seek(time);
    viewer.currentRoot.updateMatrixWorld(true);
    const rest = position.clone(), before = read();
    const { version } = position;
    assert.ok(viewer.setFigureBuild(build));
    for (let i = 0; i < 200 && position.version === version; i++) await new Promise(resolve => setTimeout(resolve, 5));
    const drawn = read(), free = read(THREE.SkinnedMesh.prototype.getVertexPosition);
    let pressed = 0;
    for (let i = 0; i < position.count; i++) {
      const floor = Math.min(0, before[i].y);
      assert.ok(drawn[i].y > floor - 1e-6, `${id} ${build} sinks ${-drawn[i].y}`);
      // Straight up, and only as far as the floor.
      assert.ok(Math.hypot(drawn[i].x - free[i].x, drawn[i].z - free[i].z) < 1e-6);
      assert.ok(Math.abs(drawn[i].y - Math.max(free[i].y, floor)) < 1e-6);
      if ([0, 1, 2].every(k => position.array[i * 3 + k] === rest.array[i * 3 + k])) assert.ok(drawn[i].equals(before[i]));
      pressed = Math.max(pressed, drawn[i].y - free[i].y);
    }
    assert.ok(pressed > least && pressed < 0.025, `${id} ${build} pressed ${pressed}`);
    assert.ok(viewer.setFigureBuild("original"));
    assert.deepEqual(read(), before);
  }
});

test("a hand resting on the body moves with a whole-body build and returns exactly", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const joints = viewer => {
    viewer.currentRoot.updateMatrixWorld(true);
    const { bones } = viewer.currentRoot.getObjectByName("AnatomyFigure").skeleton;
    return new Map(bones.map(bone => [bone.name, { turn: bone.quaternion.toArray(), at: bone.getWorldPosition(new THREE.Vector3()) }]));
  };
  const select = async (viewer, build) => {
    const { position } = viewer.currentRoot.getObjectByName("AnatomyFigure").geometry.attributes;
    const { version } = position;
    assert.ok(viewer.setFigureBuild(build));
    for (let i = 0; i < 400 && position.version === version; i++) await new Promise(resolve => setTimeout(resolve, 5));
    assert.notEqual(position.version, version);
  };
  const viewer = await loadEquipmentMotion("kickstand-hip-hinge");
  const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
  const { skinIndex, skinWeight } = body.geometry.attributes;
  const led = pattern => Array.from({ length: skinIndex.count }, (_, i) => i).filter(i => {
    const lead = [0, 1, 2, 3].reduce((best, k) => skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best) ? k : best);
    return pattern.test(body.skeleton.bones[skinIndex.getComponent(i, lead)].name);
  });
  const fingers = led(/^(index|middle|ring)_0[23]_L$/), skin = led(/^(pelvis|spine|thigh)/);
  // Height of each finger vertex along the normal of the nearest hip skin, whichever skin it has.
  const heights = () => {
    const { normal } = body.geometry.attributes;
    const read = i => body.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(body.matrixWorld);
    const hip = skin.map(read);
    return fingers.map(read).map(p => {
      const near = hip.reduce((best, q, k) => p.distanceTo(q) < p.distanceTo(hip[best]) ? k : best, 0);
      const base = new THREE.Vector3().fromBufferAttribute(body.geometry.attributes.position, skin[near]);
      const tip = base.clone().addScaledVector(new THREE.Vector3().fromBufferAttribute(normal, skin[near]), 0.001);
      const out = body.applyBoneTransform(skin[near], tip).sub(body.applyBoneTransform(skin[near], base)).transformDirection(body.matrixWorld);
      return p.sub(hip[near]).dot(out);
    });
  };
  const summary = () => {
    const all = heights();
    return { deepest: Math.min(...all), mean: all.reduce((a, b) => a + b) / all.length };
  };
  viewer.seek(1.9);
  const before = joints(viewer), rest = summary();
  await select(viewer, "female");
  assert.equal(viewer.getCurrentPlaybackTime(), 1.9);
  const after = joints(viewer);
  // Left where Original has them, the fingers sit about 20 mm deeper.
  const now = summary();
  assert.ok(now.deepest > rest.deepest - 0.003, `fingers sink from ${rest.deepest} to ${now.deepest}`);
  assert.ok(Math.abs(now.mean - rest.mean) < 0.005, `fingers move from ${rest.mean} to ${now.mean} off the hip`);
  for (const side of ["L", "R"]) {
    const moved = after.get("hand_" + side).at.distanceTo(before.get("hand_" + side).at);
    assert.ok(moved > 0.01 && moved < 0.03, `hand ${side} moved ${moved}`);
    // The arm bends to follow. No bone stretches.
    for (const [a, b] of [["upper_arm", "forearm"], ["forearm", "hand"]]) {
      const length = pose => pose.get(`${a}_${side}`).at.distanceTo(pose.get(`${b}_${side}`).at);
      assert.ok(Math.abs(length(after) - length(before)) < 1e-6);
    }
  }
  // Only those three joints of each arm turn, and never by much.
  for (const [name, { turn }] of before) {
    const now = after.get(name).turn;
    if (!/^(upper_arm|forearm|hand)_[LR]$/.test(name)) assert.deepEqual(now, turn, name);
    else assert.ok(new THREE.Quaternion(...now).angleTo(new THREE.Quaternion(...turn)) < 0.15, name);
  }
  // Seeking the same moment again does not add the change twice.
  viewer.seek(1.9);
  viewer.seek(1.9);
  assert.deepEqual(joints(viewer), after);
  assert.ok(viewer.setFigureBuild("original"));
  assert.deepEqual(joints(viewer), before);

  // A hand clear of the body stays where the movement puts it.
  const squat = await loadEquipmentMotion("bodyweight-squat");
  squat.seek(1.2);
  const free = joints(squat);
  await select(squat, "female");
  assert.deepEqual(joints(squat), free);
});

test("both gaze views keep the marker clear and the pupils readable after a workspace resize", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  for (const id of ["follow-a-moving-target", "keep-looking-at-a-fixed-target"]) {
    const viewer = await loadEquipmentMotion(id);
    const doc = JSON.parse(fs.readFileSync(new URL(`../../motions/${id}.json`, import.meta.url)));
    const moving = doc.gaze_target.length > 1;
    const { camera, gaze } = viewer;
    const resize = height => {
      Object.assign(viewer.container, { clientWidth: 390, clientHeight: height });
      viewer.handleResize();
      camera.updateMatrixWorld();
    };
    resize(459);
    for (const mode of ["View", "Studio"]) {
      if (mode === "Studio") {
        viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
        const base = fs.readFileSync(new URL("base-figure.glb", assets));
        viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
        await viewer.loadMotionDraft(doc, { preserveCamera: true });
        assert.equal(viewer.getCameraView().preset, "three_quarter");
        resize(306);
      }
      for (const preset of ["front", "three_quarter"]) {
        viewer.setCameraPreset(preset, true);
        camera.updateMatrixWorld();
        const before = cameraState(viewer);
        const project = obj => obj.getWorldPosition(new THREE.Vector3()).project(camera);
        const sample = t => {
          viewer.seek(t);
          assert.deepEqual(cameraState(viewer), before);
          const dot = project(gaze.marker);
          assert.ok(Math.max(Math.abs(dot.x), Math.abs(dot.y), Math.abs(dot.z)) < 0.95);
          const angle = THREE.MathUtils.radToDeg(gaze.face.quaternion.angleTo(new THREE.Quaternion()));
          if (moving) assert.ok(angle < 0.1);
          else {
            assert.ok(gaze.marker.position.distanceTo(new THREE.Vector3(0, 1.6416, 0.4898)) < 1e-7);
            if (t === 2) assert.ok(Math.abs(angle - 12) < 0.1);
          }
          return gaze.eyes.map(({ eye, pupil }) => {
            const center = project(eye);
            assert.ok(Math.hypot(center.x - dot.x, center.y - dot.y) > 0.2);
            return (project(pupil).x - center.x) * viewer.container.clientWidth / 2;
          });
        };
        const start = sample(0);
        const peak = sample(2);
        peak.forEach((x, i) => assert.ok((x - start[i]) * (moving ? 1 : -1) >= 3, id + " " + mode + " " + preset));
        sample(4).forEach((x, i) => assert.ok(Math.abs(x - start[i]) < 0.01));
        assert.deepEqual(sample(2), peak);
      }
    }
    viewer.updateMotionDraft({ ...doc, gaze_target: undefined });
    assert.equal(gaze.visible, false);
  }
});

test("the sled follows five planted steps, parks on release and repeats on a backward seek", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("forward-sled-drag");
  const doc = JSON.parse(fs.readFileSync(new URL("../../motions/forward-sled-drag.json", import.meta.url)));
  const { fps, duration_s } = doc;
  const count = Math.round(fps * duration_s);
  for (const mode of ["View", "Studio"]) {
    if (mode === "Studio") {
      viewer.rigSchema = JSON.parse(fs.readFileSync(new URL("rig-schema.json", assets)));
      const base = fs.readFileSync(new URL("base-figure.glb", assets));
      viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(base).buffer, "");
      await viewer.loadMotionDraft(doc);
    }
    const [{ load, belt }] = viewer.accessoryGroup.children;
    const path = [];
    const anchors = new Map();
    const landings = [];
    for (let i = 0; i <= count; i++) {
      const t = i / fps;
      viewer.seek(t);
      const where = mode + " at " + t;
      const pelvis = viewer.pelvisBone.getWorldPosition(new THREE.Vector3());
      assert.ok(belt.position.distanceTo(pelvis) < 1e-6, where);
      const hitch = pelvis.add(new THREE.Vector3(0, 0.06, -0.102));
      const eye = load.position.clone();
      eye.y += 0.1;
      if (i > 0) assert.ok(eye.z >= path[i - 1] - 1e-7, where);
      path.push(eye.z);
      if (t <= 4.68) assert.ok(Math.abs(eye.distanceTo(hitch) - 2) < 0.001, where);
      if (t >= 5.48) assert.ok(eye.distanceTo(hitch) < 1.98, where);
      assert.ok(Math.hypot(0.25, 0.6 - eye.z) < 2.8, where);

      const a = doc.keyframes.findLast(k => k.t <= t), b = doc.keyframes.find(k => k.t >= t);
      for (const side of ["L", "R"]) {
        if (![a, b].every(k => k.floor_pins.includes("foot_" + side))) {
          anchors.delete(side);
          continue;
        }
        const ankle = viewer.currentRoot.getObjectByName("hindfoot_" + side).getWorldPosition(new THREE.Vector3());
        if (!anchors.has(side)) {
          if (i > 0) landings.push(side);
          anchors.set(side, ankle);
        }
        assert.ok(ankle.distanceTo(anchors.get(side)) < 0.001, where);
      }
    }
    assert.deepEqual(landings, ["L", "R", "L", "R", "L"]);
    assert.ok(Math.abs(path.at(-1) - path[0] - 1.24) < 0.001);
    assert.ok(Math.abs(path.at(-1) - path[Math.round(4.68 * fps)]) < 1e-6);
    for (let i = count; i >= 0; i--) {
      viewer.seek(i / fps);
      assert.equal(load.position.z, path[i]);
    }
    if (mode === "Studio") {
      for (const k of doc.keyframes) k.pelvis_offset_m[1] -= 0.15;
      viewer.updateMotionDraft(doc);
      assert.ok(Math.abs(load.position.z - path[0] - 0.15) < 1e-6, "edited belt path");
    }
  }
});

test("forefoot bands lengthen against the movement and return with the foot", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  for (const [id, sides, tails] of [
    ["banded-seated-knee-extension", ["R"], 1],
    ["banded-ankle-plantarflexion", ["R"], 2],
    ["seated-banded-ankle-eversion", ["L", "R"], 1],
  ]) {
    const viewer = await loadEquipmentMotion(id);
    const { fps, duration_s, phases } = viewer.currentMotion;
    const { objs } = viewer.accessoryBindings[0];
    const bands = objs.slice(sides.length);
    assert.equal(bands.length, tails);
    const lengths = bands.map(b => b.scale.y);
    let previous = lengths;
    for (let frame = 0; frame <= fps * duration_s; frame++) {
      const t = frame / fps;
      viewer.seek(t);
      sides.forEach((side, i) => {
        const foot = viewer.currentRoot.getObjectByName("forefoot_" + side);
        assert.ok(objs[i].position.distanceTo(foot.getWorldPosition(new THREE.Vector3())) < 1e-5, id);
        assert.ok(objs[i].quaternion.angleTo(foot.getWorldQuaternion(new THREE.Quaternion())) < 1e-4, id);
      });
      bands.forEach((band, i) => {
        const start = band.localToWorld(new THREE.Vector3(0, -0.5, 0));
        const end = band.localToWorld(new THREE.Vector3(0, 0.5, 0));
        if (tails === 2) {
          assert.ok(end.distanceTo(viewer.getHandBasis(i ? "R" : "L").palmCenter) < 1e-5);
        } else if (sides.length === 2) {
          assert.ok(start.x > 0 && end.x < 0 && Math.abs(start.y - end.y) < 0.001);
        } else {
          assert.ok(end.z < 0 && end.y < 0.22 && start.z > end.z + 0.5);
        }
        const length = start.distanceTo(end);
        if (t <= phases[1].t) assert.ok(length >= previous[i] - 1e-5, id);
        if (t === phases[1].t) assert.ok(length > lengths[i] + 0.05, id);
        if (t >= phases[2].t) assert.ok(length <= previous[i] + 1e-5, id);
        if (t === duration_s) assert.ok(Math.abs(length - lengths[i]) < 1e-5, id);
      });
      previous = bands.map(b => b.scale.y);
    }
  }
});

test("Spanish squat straps pass behind both upper shins and stay tied in front", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("spanish-squat");
  const { fps, duration_s } = viewer.currentMotion;
  for (let frame = 0; frame <= fps * duration_s; frame++) {
    viewer.seek(frame / fps);
    for (const [i, side] of ["L", "R"].entries()) {
      const strap = viewer.accessoryBindings[0].objs[i];
      const knee = viewer.currentRoot.getObjectByName("shin_" + side).getWorldPosition(new THREE.Vector3());
      const points = strap.geometry.attributes.position;
      const at = j => strap.localToWorld(new THREE.Vector3().fromBufferAttribute(points, j));
      const back = at(Math.floor(points.count / 4));
      assert.ok(back.z < knee.z - 0.1 && Math.abs(back.x - knee.x) < 0.03);
      assert.ok(back.y < knee.y - 0.05 && back.y > knee.y - 0.115);
      for (const j of [0, points.count / 2 - 1]) {
        assert.ok(at(j).distanceTo(new THREE.Vector3(0, 0.367, 0.86)) < 0.001);
      }
    }
  }
});

test("each heel stays on its slider through lift, outward slide, lowering and reset", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const viewer = await loadEquipmentMotion("eccentric-slider-hamstring-curl");
  const { fps, duration_s } = viewer.currentMotion;
  const mesh = viewer.currentRoot.getObjectByProperty("isSkinnedMesh", true);
  const { skinIndex } = mesh.geometry.attributes;
  const heels = ["L", "R"].map(side => Array.from({ length: skinIndex.count }, (_, i) => i)
    .filter(i => mesh.skeleton.bones[skinIndex.getX(i)].name === "hindfoot_" + side));
  const discs = viewer.accessoryBindings[0].objs;
  const start = discs.map(d => d.position.z);
  const point = new THREE.Vector3();
  for (let frame = 0; frame <= fps * duration_s; frame++) {
    viewer.seek(frame / fps);
    viewer.currentRoot.updateMatrixWorld(true);
    heels.forEach((indices, i) => {
      const disc = discs[i];
      let gap = Infinity;
      for (const j of indices) {
        mesh.getVertexPosition(j, point).applyMatrix4(mesh.matrixWorld);
        const height = point.y - (disc.position.y + disc.geometry.parameters.height / 2);
        if (height < gap) gap = height;
        if (height < 0.001) assert.ok(Math.hypot(point.x - disc.position.x, point.z - disc.position.z) < 0.04);
      }
      assert.ok(Math.abs(gap) < 0.001, `heel ${i}, frame ${frame}: ${gap} m`);
      if (frame <= 2 * fps || frame === duration_s * fps) assert.ok(Math.abs(disc.position.z - start[i]) < 0.001);
      if (frame === 6 * fps) assert.ok(disc.position.z > start[i] + 0.2);
    });
  }
});

test("hand and foot close-ups stay on the working side and leave the next view wide", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  for (const [id, joints] of [
    ["thumb-to-each-finger-opposition", ["hand_R", "thumb_03_R", "middle_03_R", "pinky_03_R"]],
    ["individual-finger-lifts", ["hand_R", "index_03_R", "ring_03_R", "pinky_03_R"]],
    ["single-leg-short-foot-with-knee-drive", ["hindfoot_R", "toe_1_02_R", "toe_5_02_R"]],
    ["seated-ankle-figure-eights", ["hindfoot_R", "toe_1_02_R", "toe_5_02_R"]],
  ]) {
    const entry = motions.find(m => m.id === id);
    const bytes = fs.readFileSync(new URL(entry.glb, assets));
    const viewer = makeViewer(entry, await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, ""));
    await viewer.loadMotion(id);
    const [detail, wide] = entry.recommended_views;
    for (const width of [192, 480]) {
      viewer.container.clientWidth = width;
      viewer.handleResize();
      viewer.setCameraPreset(detail, true);
      viewer.camera.updateMatrixWorld();
      const close = viewer.controls.getDistance();
      const before = cameraState(viewer);
      for (const { t } of entry.phases) {
        viewer.seek(t);
        assert.deepEqual(cameraState(viewer), before);
        for (const joint of joints) {
          const p = viewer.currentRoot.getObjectByName(joint).getWorldPosition(new THREE.Vector3()).project(viewer.camera);
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 1, id + " " + joint);
        }
      }
      viewer.setCameraPreset(wide, true);
      assert.ok(viewer.controls.getDistance() > 2 * close, id);
    }
  }
});

test("seated tibial rotations frame the braced knee and turn the shin marker with the foot", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const viewer = makeViewer(motions[0], null);
  const load = async id => {
    const entry = motions.find(m => m.id === id);
    const data = fs.readFileSync(new URL(entry.glb, assets));
    viewer.manifest.motions = [entry];
    viewer.loader.loadAsync = () => new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, "");
    await viewer.loadMotion(id);
  };
  const bone = name => viewer.currentRoot.getObjectByName(name);
  const position = name => bone(name).getWorldPosition(new THREE.Vector3());
  const marker = "tibial-tuberosity-marker";
  for (const id of ["seated-tibial-rotation", "floor-seated-tibial-rotation"]) {
    await load(id);
    const shin = bone("shin_R");
    assert.equal(bone(marker).parent, shin);
    const start = position(marker);
    const still = ["thigh_R", "shin_R", "hindfoot_R", "hand_L", "hand_R"];
    const initial = still.map(position);
    const ankle = bone("hindfoot_R").quaternion.clone();
    const toe = shin.worldToLocal(position("toe_1_02_R"));
    const front = cameraState(viewer);
    const distance = viewer.controls.getDistance();
    assert.ok(distance < 0.55);
    for (const [time, direction] of [[6, 1], [10.5, -1]]) {
      viewer.seek(time);
      assert.deepEqual(cameraState(viewer), front);
      assert.ok((position(marker).x - start.x) * direction > 0.003);
      still.forEach((name, i) => assert.ok(position(name).distanceTo(initial[i]) < 0.0001, name));
      assert.ok(ankle.angleTo(bone("hindfoot_R").quaternion) < 0.001);
      assert.ok(shin.worldToLocal(position("toe_1_02_R")).distanceTo(toe) < 0.0001);
    }
    viewer.setCameraPreset("three_quarter", true);
    assert.ok(viewer.controls.getDistance() > distance * 2);
  }
  await load("bodyweight-squat");
  assert.equal(bone(marker), undefined);
  assert.equal(viewer.controls.minDistance, 0.65);
});

test("the supported big toe stays fixed while the press cue builds, holds and releases", {
  skip: !fs.existsSync(manifestPath) && "run make build to generate GLBs",
}, async () => {
  const { motions } = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const entry = motions.find(m => m.id === "standing-hallux-press");
  const bytes = fs.readFileSync(new URL(entry.glb, assets));
  const viewer = makeViewer(entry, await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, ""));
  await viewer.loadMotion(entry.id);
  const arrow = viewer.propGroup.getObjectByName("toe-press-arrow");
  const close = viewer.controls.getDistance();
  const [setup, , press, hold, release, rest] = entry.phases;
  const fixed = ["pelvis", "hindfoot_L", "hindfoot_R", "midfoot_R", "toe_1_01_R", "toe_1_02_R", "toe_5_02_R"]
    .map(name => viewer.currentRoot.getObjectByName(name));
  const pose = () => fixed.map(bone => bone.getWorldPosition(new THREE.Vector3()));
  const start = pose();
  const tipHeight = time => {
    viewer.seek(time);
    const points = pose();
    assert.ok(points.every((p, i) => p.distanceTo(start[i]) < 0.0001), "isometric stance drift");
    return arrow.visible ? new THREE.Box3().setFromObject(arrow).min.y : null;
  };
  assert.equal(tipHeight(setup.t), null);
  const high = tipHeight(press.t);
  const low = tipHeight(hold.t);
  assert.ok(low > start[5].y && high > low);
  assert.equal(tipHeight(release.t), low);
  assert.ok(tipHeight((release.t + rest.t) / 2) > low);
  assert.equal(tipHeight(rest.t), null);
  viewer.setCameraPreset("front", true);
  const both = viewer.controls.getDistance();
  viewer.setCameraPreset("three_quarter", true);
  assert.ok(close < both && both < viewer.controls.getDistance());
});

test("review jumps restore manual camera framing and refit named presets", async () => {
  const viewer = floorMotion();
  await viewer.loadMotion("floor");
  const side = viewer.getCameraView();
  assert.equal(side.preset, "side_right");
  const manual = { preset: null, position: [1, 1.3, 2], target: [0.1, 0.6, 0.2] };
  viewer.restoreCameraView(manual);
  const saved = viewer.getCameraView();
  viewer.setCameraPreset("front");
  viewer.restoreCameraView(saved);
  assert.equal(viewer.targetCamPos, null);
  assert.equal(viewer.activePreset, null);
  const expected = [...manual.position, ...manual.target];
  cameraState(viewer).forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-6));
  viewer.container.clientWidth = 512;
  viewer.handleResize();
  viewer.restoreCameraView(side);
  assert.equal(viewer.activePreset, "side_right");
  assert.notDeepEqual(viewer.getCameraView().position, side.position);
  checkFit(viewer, [0, 1, 2]);
});
