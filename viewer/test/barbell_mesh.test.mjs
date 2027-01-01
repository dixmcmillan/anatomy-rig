import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, Box3, Group, LoopOnce, Quaternion, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const pull = "conventional-barbell-deadlift";
const incline = "incline-barbell-bench-press";
const bench = "barbell-bench-press";
const press = "overhead-press";

function setup() {
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    scene: new Scene(), showProps: true, propGroup: new Group(),
    apparatusGroup: new Group(), accessoryGroup: new Group(), accessoryBindings: [], attachBodySurfaceShader() {},
  });
  viewer.setupProps();
  return viewer;
}

test("switching from a floor pull restores the original barbell size and grip", () => {
  const viewer = setup();
  viewer.currentRoot = new Group();
  for (const side of ["L", "R"]) {
    const wrist = viewer["handBone" + side] = new Group();
    wrist.position.x = side === "L" ? 0.3 : -0.3;
    const middle = viewer["middleBone" + side] = new Group();
    middle.position.set(wrist.position.x, 0, 0.1);
    viewer.currentRoot.add(wrist, middle);
  }
  for (const [id, diameter] of [[pull, 0.45], ["barbell-romanian-deadlift", 0.39], [press, 0.39]]) {
    viewer.currentMotion = read("motions/" + id + ".json");
    viewer.updateProps();
    const box = new Box3().setFromObject(viewer.barbellPlates, true);
    assert.ok(Math.abs(box.max.y - box.min.y - diameter) < 0.0001, id);
    if (id !== pull) assert.ok(Math.abs(viewer.barbellGroup.position.z - 0.055) < 0.0001, id);
  }
});

for (const id of [pull, "barbell-back-squat", "barbell-front-squat", bench, incline, press]) {
  const motion = read("motions/" + id + ".json");
  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked" : " live") + " keeps both grips and clears the body", {
      skip: !existsSync(file) && "run make build for skinned figures",
    }, async () => {
      const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
      const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
      const anchors = solver?.captureAnchors(motion);
      const mixer = new AnimationMixer(scene);
      if (baked) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
      const viewer = setup();
      viewer.currentMotion = motion;
      viewer.attachLoadedFigure(scene);
      const bar = viewer.barbellGroup;
      const radius = bar.children[0].geometry.parameters.radiusTop;
      assert.equal(radius, 0.014);
      const mesh = scene.getObjectByName("AnatomyFigure");
      const { skinIndex } = mesh.geometry.attributes;
      const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
      const group = re => skin.filter((_, i) => re.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
      const hands = ["L", "R"].map(side => group(new RegExp("^(hand|palm|index|thumb|middle|ring|pinky).*_" + side + "$")));
      const legs = group(/^(thigh|shin|patella)/), face = group(/^(head|neck)/);
      const torso = group(/^(upper_arm|scapula|clavicle|spine)/);
      const supports = [group(/^head/), group(/^spine_thoracic/), group(/^pelvis/)];
      // A level, transverse shaft projects to a circle in the sagittal plane.
      const gap = points => Math.min(...points.map(p => Math.hypot(p.y - bar.position.y, p.z - bar.position.z))) - radius;
      const level = new Quaternion();
      const end = Math.round(motion.duration_s * motion.fps);
      let start, prior, width, planted;
      for (let f = 0; f <= end; f++) {
        const where = id + " frame " + f;
        if (solver) solver.applyMotionAt(motion, anchors, f / motion.fps);
        else mixer.setTime(f / motion.fps);
        viewer.updateProps();
        viewer.propGroup.updateMatrixWorld(true);
        skin.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
        const center = bar.position;
        const span = viewer.getHandBasis("L").palmCenter.x - viewer.getHandBasis("R").palmCenter.x;
        if (!f) {
          start = center.clone();
          width = span;
          planted = skin.filter(p => p.y < 0.002).map(p => [p, p.clone()]);
          for (const sign of [-1, 1]) assert.ok(planted.some(([p]) => sign * p.x > 0.04), where + " both feet");
        } else assert.ok(prior.distanceTo(center) < 0.035, where + " continuous travel");
        prior = center.clone();
        if (f === end) assert.ok(start.distanceTo(center) < 0.001, where + " return");
        assert.ok(bar.visible && bar.quaternion.angleTo(level) < 0.001, where + " level");
        assert.ok(Math.abs(span - width) < 0.004, where + " grip width");
        for (const hand of hands) assert.ok(Math.abs(gap(hand)) < 0.002, where + " hand contact");
        for (const [p, anchor] of planted) assert.ok(p.distanceTo(anchor) < 0.002, where + " planted feet");
        assert.ok(gap(legs) > 0.002 && gap(face) > 0.008 && gap(torso) > 0, where + " clearance");

        if (id === pull) {
          const bottom = new Box3().setFromObject(viewer.barbellPlates, true).min.y;
          assert.ok(bottom > -0.001, where + " floor clearance");
          if (Math.min(f, end - f) <= motion.fps / 2) assert.ok(bottom < 0.001, where + " resting plates");
        } else if (id === press) {
          if (f === end / 2) {
            assert.ok(center.y - start.y > 0.45, where + " overhead lockout");
            assert.ok(center.y - Math.max(...face.map(p => p.y)) > 0.15, where + " above head");
          }
        } else if (id === incline) {
          if (f === end / 2) assert.ok(gap(torso) < 0.004, where + " chest pause");
        } else if (id === bench) {
          const { size_m: [w, length, h], position_m: [, y] } = motion.apparatus[0];
          for (const area of supports) {
            const onPad = area.filter(p => Math.abs(p.x) < w / 2 && Math.abs(p.z + y) < length / 2);
            assert.ok(Math.abs(Math.min(...onPad.map(p => p.y)) - h) < 0.003, where + " pad support");
          }
          assert.ok(gap(face) > 0.15, where + " face clearance");
          if (f === end / 2) assert.ok(gap(torso) < 0.004, where + " chest pause");
        } else {
          const neck = scene.getObjectByName("neck_lower").getWorldPosition(new Vector3());
          const offset = center.z - neck.z;
          assert.ok(id === "barbell-front-squat" ? offset > 0.08 : offset < -0.04, where + " rack side");
          assert.ok(gap(torso) < 0.004, where + " rack contact");
        }
      }
    });
  }
}

test("the incline seat and backrest toggle separately and disconnect when moved apart", () => {
  const viewer = setup();
  const motion = read("motions/" + incline + ".json");
  viewer.setMotionProps(motion);
  const [, seat, back] = viewer.getProps();
  assert.deepEqual([seat.label, back.label], ["Seat and frame", "Backrest"]);
  viewer.setPropVisible(back.id, false);
  assert.deepEqual(viewer.apparatusGroup.children.slice(0, 2).map(group => group.visible), [true, false]);
  motion.apparatus[1].position_m[1] += 0.1;
  viewer.setMotionProps(motion);
  viewer.setPropVisible(back.id, true);
  assert.deepEqual(viewer.getProps().map(item => item.label), ["Barbell", "Bench", "Slant board", "Rack"]);
  assert.equal(viewer.apparatusGroup.children[1].children[0].geometry.type, "ExtrudeGeometry");
});

test("the whole rack hides with one control and falls back to plain parts when one is removed", () => {
  const viewer = setup();
  const motion = read("motions/barbell-back-squat.json");
  viewer.setMotionProps(motion);
  assert.deepEqual(viewer.getProps().map(item => item.label), ["Barbell", "Rack"]);
  viewer.setPropVisible("apparatus:rack", false);
  assert.ok(viewer.apparatusGroup.children.every(group => !group.visible));
  viewer.setPropVisible("apparatus:rack", true);
  assert.ok(viewer.apparatusGroup.children.every(group => group.visible));
  motion.apparatus.pop();
  viewer.setMotionProps(motion);
  assert.ok(!viewer.getProps().some(item => item.label === "Rack"));
});
