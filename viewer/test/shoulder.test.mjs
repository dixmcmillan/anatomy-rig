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
      const position = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      check(scene, motion, pose, position);
    });
  }
}

for (const id of [
  "overhead-shoulder-axial-rotation", "shoulder-axial-rotation-in-extension",
  "band-shoulder-external-rotation-at-shoulder-height",
]) {
  checkPlayback(id, "turns around a stationary elbow", (scene, motion, pose, position) => {
    const orientation = () => scene.getObjectByName("forearm_R").getWorldQuaternion(new Quaternion());
    pose(0);
    const elbow = position("forearm_R");
    const axis = elbow.clone().sub(position("upper_arm_R")).normalize();
    const start = orientation();
    const initialAngle = motion.keyframes[0].dofs.shoulder_axial_rotation_R ?? 0;
    for (let frame = 0; frame <= motion.duration_s * motion.fps; frame++) {
      const t = frame / motion.fps;
      pose(t);
      assert.ok(position("forearm_R").distanceTo(elbow) < 0.0005, "elbow drift at frame " + frame);
      const key = motion.keyframes.find(k => k.t === t);
      if (!key) continue;
      const angle = ((key.dofs.shoulder_axial_rotation_R ?? 0) - initialAngle) * Math.PI / 180;
      const expected = new Quaternion().setFromAxisAngle(axis, angle).multiply(start);
      assert.ok(orientation().angleTo(expected) < 0.001, "upper arm rotation at " + t);
    }
  });
}

for (const id of ["scapular-pull-up", "pull-up"]) {
  checkPlayback(id, "starts with a shoulder pull and keeps both grips", (scene, motion, pose, position) => {
    const bar = motion.apparatus.find(a => a.kind === "bar");
    const [, y, z] = bar.position_m;
    const mesh = scene.getObjectByName("AnatomyFigure");
    const { skinIndex } = mesh.geometry.attributes;
    const hands = { L: [], R: [] };
    for (let i = 0; i < skinIndex.count; i++) {
      const bone = mesh.skeleton.bones[skinIndex.getX(i)].name;
      if (/^(hand|palm|thumb|index|middle|ring|pinky)_/.test(bone)) hands[bone.at(-1)].push(i);
    }
    pose(0);
    const start = position("pelvis").y;
    const wrists = { L: position("hand_L"), R: position("hand_R") };
    const point = new Vector3();
    const firstLift = id === "pull-up" ? 0.6 : 1.83;
    for (let frame = 0; frame <= motion.duration_s * motion.fps; frame++) {
      const t = frame / motion.fps;
      pose(t);
      if (frame === Math.round(firstLift * motion.fps)) {
        assert.ok(position("pelvis").y - start > 0.04, "body must rise with the elbows long");
      }
      for (const side of ["L", "R"]) {
        const wrist = position("hand_" + side);
        const elbow = position("forearm_" + side);
        const shoulder = position("upper_arm_" + side);
        const bend = elbow.clone().sub(shoulder).angleTo(wrist.clone().sub(elbow));
        if (id === "scapular-pull-up" || t <= firstLift) assert.ok(bend < 0.32, "early curl at " + t);
        if (id === "pull-up" && t === 1.8) assert.ok(bend > 2, "missing pull");
        assert.ok(wrist.distanceTo(wrists[side]) < 0.002, "wrist drift at " + t);
        // A fixed wrist alone can still leave the bar running through the thumb.
        let nearest = Infinity;
        for (const i of hands[side]) {
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          nearest = Math.min(nearest, Math.hypot(point.y - z, point.z + y));
        }
        assert.ok(Math.abs(nearest - bar.size_m[1] / 2) < 0.004, side + " grip at " + t);
      }
    }
  });
}

checkPlayback("push-up", "keeps the forefeet planted with a small pivot over the toes", (_, motion, pose, position) => {
  pose(0);
  const { min_deg, max_deg } = rig.macro_dofs.toe_extension_R;
  const anchors = ["L", "R"].map(side => ({
    side, foot: position("forefoot_" + side), ankle: position("hindfoot_" + side),
  }));
  for (let frame = 0; frame <= motion.duration_s * motion.fps; frame++) {
    pose(frame / motion.fps);
    for (const { side, foot, ankle } of anchors) {
      const ball = position("forefoot_" + side), heel = position("hindfoot_" + side);
      assert.ok(ball.distanceTo(foot) < 0.003, "toe drift at " + frame);
      assert.ok(heel.distanceTo(ankle) < 0.02, "ankle travel at " + frame);
      // The ankle passes over the ball of the foot. It should not tip far to either side.
      const tilt = Math.atan2(heel.z - ball.z, heel.y - ball.y) * 180 / Math.PI;
      assert.ok(Math.abs(tilt) < 5, side + " foot tilt " + tilt + " at " + frame);
    }
  }
  // The toes stay flat, so they extend by the full angle between the sole and the floor.
  for (const { t, dofs } of motion.keyframes) {
    for (const side of ["L", "R"]) {
      const sole = dofs.pelvis_anterior_tilt - dofs["hip_flexion_" + side] - dofs["ankle_dorsiflexion_" + side];
      assert.ok(sole >= min_deg && sole <= max_deg, side + " toe extension " + sole + " at " + t);
    }
  }
});

checkPlayback("dumbbell-lateral-raise", "raises both arms slightly forward to shoulder height", (_, motion, pose, position) => {
  for (let frame = 0; frame <= motion.duration_s * motion.fps; frame++) {
    const t = frame / motion.fps;
    pose(t);
    for (const side of ["L", "R"]) {
      const shoulder = position("upper_arm_" + side);
      const arm = position("forearm_" + side).sub(shoulder);
      const plane = Math.atan2(arm.z, Math.abs(arm.x)) * 180 / Math.PI;
      assert.ok(plane > 20 && plane < 30, side + " arm leaves the forward plane at " + t);
      if (t >= 1.3 && t <= 1.85) {
        assert.ok(Math.abs(arm.y) < 0.01 && Math.abs(position("hand_" + side).y - shoulder.y) < 0.015);
      }
    }
  }
});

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
