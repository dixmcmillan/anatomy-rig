import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Quaternion, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const rig = read("schemas/rig-schema.json");

function checkPlayback(id, description, check) {
  const motion = read("motions/" + id + ".json");
  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked " : " live ") + description, {
      skip: !existsSync(file) && "run make build for skinned figures",
    }, async () => {
      const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
      const solver = baked ? null : new RigSolver(rig, scene);
      const anchors = solver?.captureAnchors(motion);
      const mixer = new AnimationMixer(scene);
      if (baked) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
      const pose = t => {
        if (solver) solver.applyMotionAt(motion, anchors, t);
        else mixer.setTime(t);
        scene.updateMatrixWorld(true);
      };
      check(scene, motion, pose);
    });
  }
}

for (const id of ["overhead-shoulder-axial-rotation", "shoulder-axial-rotation-in-extension"]) {
  checkPlayback(id, "turns around a stationary elbow", (scene, motion, pose) => {
    const position = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
    const orientation = () => scene.getObjectByName("forearm_R").getWorldQuaternion(new Quaternion());
    pose(0);
    const elbow = position("forearm_R");
    const axis = elbow.clone().sub(position("upper_arm_R")).normalize();
    const start = orientation();
    for (let frame = 0; frame <= motion.duration_s * motion.fps; frame++) {
      const t = frame / motion.fps;
      pose(t);
      assert.ok(position("forearm_R").distanceTo(elbow) < 0.0005, "elbow drift at frame " + frame);
      const key = motion.keyframes.find(k => k.t === t);
      if (!key) continue;
      const angle = (key.dofs.shoulder_axial_rotation_R ?? 0) * Math.PI / 180;
      const expected = new Quaternion().setFromAxisAngle(axis, angle).multiply(start);
      assert.ok(orientation().angleTo(expected) < 0.001, "upper arm rotation at " + t);
    }
  });
}

checkPlayback("wall-slide", "keeps both palms on the wall throughout each pass", (scene, motion, pose) => {
  const wall = motion.apparatus.find(a => a.kind === "wall");
  const surface = -wall.position_m[1] - wall.size_m[1] / 2;
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex } = mesh.geometry.attributes;
  const groups = Array.from({ length: skinIndex.count }, (_, i) => mesh.skeleton.bones[skinIndex.getX(i)].name);
  const palms = ["L", "R"].map(side => groups.flatMap((name, i) => name === "hand_" + side ? [i] : []));
  const fingers = groups.flatMap((name, i) => /^(palm|thumb|index|middle|ring|pinky)/.test(name) ? [i] : []);
  const point = new Vector3();
  const gap = indices => surface - Math.max(...indices.map(i => mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).z));
  for (let frame = 0; frame <= motion.duration_s * motion.fps; frame++) {
    pose(frame / motion.fps);
    for (const palm of palms) assert.ok(Math.abs(gap(palm)) < 0.002, "palm contact at frame " + frame);
    assert.ok(gap(fingers) > -0.002, "finger penetration at frame " + frame);
  }
});

checkPlayback("shoulder-car", "keeps the side of the chest on the ribs during both high turns", (scene, motion, pose) => {
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { position, skinIndex } = mesh.geometry.attributes;
  // The torso stays upright in this drill. Sample the lateral chest just
  // below the right armpit, excluding the adjacent upper arm in the rest pose.
  const ribs = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    if (x < -0.16 || x > -0.11 || y < 1.23 || y > 1.31) continue;
    if (mesh.skeleton.bones[skinIndex.getX(i)].name.startsWith("upper_arm")) continue;
    ribs.push(i);
  }
  assert.ok(ribs.length);
  const point = i => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld);
  pose(0);
  const start = ribs.map(point);
  for (const { t } of motion.keyframes) {
    pose(t);
    const drift = Math.max(...ribs.map((i, j) => point(i).distanceTo(start[j])));
    assert.ok(drift < 0.06, "chest skin pulled " + Math.round(drift * 1000) + " mm at " + t);
  }
});
