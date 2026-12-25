import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, Box3, Group, Line3, LoopOnce, Scene, Triangle, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";
import { parseMotionManifest } from "../dist-lib/registry.js";
import { checkGripDistance } from "./rigid-grip.mjs";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const motion = read("motions/half-kneeling-landmine-press.json");
const schema = read("schemas/rig-schema.json");
const pivot = new Vector3(-0.377147, 0.1, 1.975065);

test("Studio preserves the thin knee pad, handle and fitted poses through export", async () => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  try {
    const { validateImportedMotion, serializeMotionDocument } = await vite.ssrLoadModule("/src/studio.ts");
    const imported = validateImportedMotion(motion, schema);
    assert.ok(imported.ok, JSON.stringify(imported.errors));
    const copy = JSON.parse(serializeMotionDocument(imported.motion));
    assert.equal(copy.prop, "landmine");
    assert.deepEqual(copy.apparatus, motion.apparatus);
    assert.deepEqual(copy.keyframes, motion.keyframes);
  } finally {
    await vite.close();
  }
});

function setup() {
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    currentMotion: motion, showProps: true, propGroup: new Group(), apparatusGroup: new Group(),
    accessoryGroup: new Group(), accessoryBindings: [], scene: new Scene(), attachBodySurfaceShader() {},
  });
  viewer.setupProps();
  return viewer;
}

test("the landmine pivots from the right grip only and gives way to the two-hand barbell", () => {
  const viewer = setup();
  viewer.currentRoot = new Group();
  viewer.handBoneR = new Group();
  viewer.handBoneR.position.set(-0.3, 1, 0.2);
  viewer.updateProps();
  const { station, arm } = viewer.landmine;
  const grip = arm.getObjectByName("grip"), plate = arm.getObjectByName("plate");
  assert.equal(grip.geometry.parameters.radiusTop, 0.014);
  assert.equal(plate.geometry.parameters.radiusTop, 0.195);
  assert.ok(Math.abs(plate.geometry.parameters.height - 0.034) < 1e-6);
  assert.ok(Math.abs(plate.position.distanceTo(grip.position) - 0.35) < 1e-6);
  assert.ok(Math.abs(new Box3().setFromObject(station, true).min.y) < 1e-6, "grounded base");
  const rotation = arm.quaternion.clone();
  viewer.handBoneL = new Group();
  viewer.handBoneL.position.set(0.3, 1, 0.2);
  viewer.updateProps();
  assert.ok(station.visible && !viewer.barbellGroup.visible && rotation.equals(arm.quaternion));
  viewer.setPropsVisible(false);
  assert.ok(!station.visible && !viewer.apparatusGroup.visible);
  viewer.currentMotion = read("motions/overhead-press.json");
  viewer.setPropsVisible(true);
  assert.ok(!station.visible && viewer.barbellGroup.visible);
  assert.ok(viewer.barbellGroup.position.distanceTo(new Vector3(0, 1, 0.2)) < 1e-6);
});

// Project the hand triangles perpendicular to the shaft. The minimum over
// the full faces also catches crossings through the interior of a triangle.
function handGap(triangles, center, axis, radius) {
  const projected = new Triangle(), origin = new Vector3(), nearest = new Vector3();
  let min = Infinity;
  for (const [a, b, c] of triangles) {
    projected.a.subVectors(a, center).projectOnPlane(axis);
    projected.b.subVectors(b, center).projectOnPlane(axis);
    projected.c.subVectors(c, center).projectOnPlane(axis);
    min = Math.min(min, projected.closestPointToPoint(origin, nearest).lengthSq());
  }
  return Math.sqrt(min) - radius;
}

for (const baked of [false, true]) {
  const file = new URL(baked ? "dist/motions/" + motion.id + ".glb" : "dist/base-figure.glb", root);
  test((baked ? "baked" : "live") + " landmine holds the arc, grip and supports between frames", {
    skip: !existsSync(file) && "run make build for skinned figures",
  }, async () => {
    const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
    const viewer = setup();
    viewer.attachLoadedFigure(scene);
    const solver = baked ? null : new RigSolver(schema, scene);
    const anchors = solver?.captureAnchors(motion);
    const mixer = new AnimationMixer(scene);
    if (baked) {
      const manifest = parseMotionManifest(read("dist/motions/manifest.json"));
      viewer.currentMotion = manifest.motions.find(m => m.id === motion.id);
      assert.equal(viewer.currentMotion.prop, "landmine");
      const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
    }
    const mesh = scene.getObjectByName("AnatomyFigure");
    const { index, attributes: { skinIndex } } = mesh.geometry;
    const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
    const bone = i => mesh.skeleton.bones[skinIndex.getX(i)].name;
    const region = re => skin.filter((_, i) => re.test(bone(i)));
    const sole = region(/^(.*foot|toe.*)_L$/), knee = region(/^(shin|patella|thigh_twist)_R$/);
    const head = region(/^(head|neck)/), forearm = region(/^forearm.*_R$/);
    const hand = [];
    for (let i = 0; i < index.count; i += 3) {
      const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (tri.some(j => /^(hand|palm|thumb|index|middle|ring|pinky).*_R$/.test(bone(j)))) hand.push(tri.map(j => skin[j]));
    }

    const hz = 2 * motion.fps;
    const lift = [], contacts = [];
    for (let i = 0; i <= motion.duration_s * hz; i++) {
      const t = i / hz, where = "at " + t + " s";
      if (solver) solver.applyMotionAt(motion, anchors, t);
      else mixer.setTime(t);
      scene.updateMatrixWorld(true);
      viewer.updateProps();
      viewer.propGroup.updateMatrixWorld(true);
      skin.forEach((p, j) => mesh.getVertexPosition(j, p).applyMatrix4(mesh.matrixWorld));

      const { arm } = viewer.landmine;
      const grip = arm.getObjectByName("grip"), plate = arm.getObjectByName("plate");
      const center = grip.getWorldPosition(new Vector3());
      const radius = grip.geometry.parameters.radiusTop;
      const axis = new Vector3(0, 1, 0).transformDirection(grip.matrixWorld);
      assert.ok(arm.getWorldPosition(new Vector3()).distanceTo(pivot) < 1e-6, where + " pivot");
      assert.ok(center.distanceTo(pivot.clone().addScaledVector(axis, 2)) < 1e-6, where + " rigid arm");
      const basis = viewer.getHandBasis("R");
      const palm = checkGripDistance(basis, pivot, 2, 0.00026, where);
      assert.ok(palm.distanceTo(center) < 0.00026 && basis.radialDir.angleTo(axis) < 0.0005, where + " alignment");
      const gap = handGap(hand, center, axis, radius);
      assert.ok(gap > 0 && gap < 0.0006, where + " hand gap " + gap);
      const cap = center.clone().addScaledVector(axis, grip.geometry.parameters.height / 2);
      const bar = new Line3(pivot, cap), near = new Vector3();
      const clear = (group, margin) => group.every(p =>
        bar.closestPointToPoint(p, true, near).distanceTo(p) > radius + margin);
      assert.ok(clear(head, 0.28) && clear(forearm, 0.055), where + " face or forearm");
      const hub = plate.getWorldPosition(new Vector3());
      const sphere = Math.hypot(plate.geometry.parameters.radiusTop, plate.geometry.parameters.height / 2);
      assert.ok(hub.y > sphere && skin.every(p => p.distanceTo(hub) > sphere + 0.107), where + " plate");

      if (!i) {
        const pad = new Box3().setFromObject(viewer.apparatusGroup, true);
        assert.ok(Math.abs(pad.min.y) < 1e-6 && Math.abs(pad.max.y - 0.01885) < 1e-6);
        const planted = sole.filter(p => p.y < 0.0015);
        const supported = knee.filter(p => Math.abs(p.y - pad.max.y) < 0.0001 &&
          p.x > pad.min.x && p.x < pad.max.x && p.z > pad.min.z && p.z < pad.max.z);
        assert.ok(new Box3().setFromPoints(planted).getSize(new Vector3()).z > 0.18, "heel and forefoot down");
        assert.ok(supported.length && knee.every(p => p.y >= pad.max.y - 0.00001), "knee rests on pad");
        for (const p of [...planted, ...supported]) contacts.push([p, p.clone()]);
      }
      assert.ok(skin.every(p => p.y > -0.00001), where + " floor");
      assert.ok(contacts.every(([p, start]) => p.distanceTo(start) < 0.00001), where + " planted supports");
      if (t <= 2) {
        const prev = lift.at(-1);
        if (prev) assert.ok(center.y > prev.y && center.z > prev.z, where + " up and forward");
        lift.push(center);
      } else {
        const target = t <= 4 ? lift.at(-1) : lift[motion.duration_s * hz - i];
        assert.ok(center.distanceTo(target) < 0.00001, where + " pause and reverse");
      }
    }
  });
}
