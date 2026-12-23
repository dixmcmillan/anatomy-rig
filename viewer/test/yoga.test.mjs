import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const base = new URL("dist/base-figure.glb", root);
const read = path => JSON.parse(readFileSync(new URL(path, root)));

test("yoga transitions transfer support without sliding the planted limbs", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex, position } = mesh.geometry.attributes;
  const skin = Array.from({ length: position.count }, () => new Vector3());
  const patch = (pattern, minHeight = 0) => skin.filter((_, i) =>
    pattern.test(mesh.skeleton.bones[skinIndex.getX(i)].name) && position.getY(i) >= minHeight);
  const lowest = points => points.reduce((a, b) => a.y < b.y ? a : b);
  const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const heel = side => patch(new RegExp("^hindfoot_" + side + "$"));
  const ball = side => patch(new RegExp("^(midfoot|forefoot)_" + side + "$"));
  const knee = side => patch(new RegExp("^shin_" + side + "$"), 0.3);

  function sample(id, planted, check) {
    const motion = read("motions/" + id + ".json");
    const anchors = solver.captureAnchors(motion);
    const frames = Math.round(motion.duration_s * motion.fps);
    const fixed = [];
    for (let frame = 0; frame <= frames; frame++) {
      const where = id + " frame " + frame;
      solver.applyMotionAt(motion, anchors, frame / motion.fps);
      skin.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
      // Track the same skin points through the loop. A new lowest point could hide a slide.
      if (!frame) for (const point of planted.map(lowest)) fixed.push([point, point.clone()]);
      assert.ok(Math.abs(lowest(skin).y) < 0.002, where + " floor");
      for (const [point, start] of fixed) {
        assert.ok(point.y < 0.003 && point.distanceTo(start) < 0.003, where + " support");
      }
      check(frame / frames, where);
    }
  }

  const palms = [patch(/^hand_L$/), patch(/^hand_R$/)];
  const knees = [knee("L"), knee("R")];
  const hips = patch(/^(pelvis|spine_lumbar_lower)$/);
  const head = patch(/^head$/);
  let initialDepth, prone;
  sample("childs-pose-to-cobra", [], (phase, where) => {
    for (const palm of palms) assert.ok(lowest(palm).y < 0.003, where + " palm");
    if (phase < 0.25 || phase > 0.75) {
      for (const leg of knees) assert.ok(lowest(leg).y < 0.003, where + " knee");
    }
    if (!phase) initialDepth = at("pelvis").z;
    if (phase < 0.5 && lowest(hips).y < 0.003 && lowest(head).y < 0.09) prone = palms.map(p => lowest(p).clone());
    if (phase === 0.5) {
      assert.ok(prone && at("pelvis").z > initialDepth + 0.6, where + " shift to prone");
      assert.ok(lowest(hips).y < 0.003 && lowest(head).y > 0.3, where + " chest lift");
      palms.forEach((p, i) => assert.ok(lowest(p).distanceTo(prone[i]) < 0.005, where + " planted palms"));
    }
  });

  sample("chair-pose-to-forward-fold", [heel("L"), heel("R"), ball("L"), ball("R")], (phase, where) => {
    if (phase === 0.5) assert.ok(at("head").y < at("thigh_R").y && at("hand_R").y < at("shin_R").y, where);
  });

  const toes = patch(/^toe.*_L$/);
  const backHeel = heel("L");
  let rolled = false;
  sample("warrior-i-to-warrior-iii", [heel("R"), ball("R")], (phase, where) => {
    if (!phase || phase === 1) assert.ok(lowest(backHeel).y < 0.003, where);
    if (lowest(toes).y < 0.003 && lowest(backHeel).y > 0.05) rolled = true;
    if (lowest(toes).y > 0.01) assert.ok(rolled, where + " heel must lead the release");
    if (phase === 0.5) {
      assert.ok(lowest(toes).y > 0.7 && at("hindfoot_L").z < at("pelvis").z - 0.75, where + " back leg");
      assert.ok(at("hand_L").z > at("pelvis").z + 0.8, where + " forward reach");
    }
  });

  sample("low-lunge-to-twist", [heel("L"), ball("L"), knee("R")], (phase, where) => {
    assert.ok(Math.abs(at("thigh_L").z - at("thigh_R").z) < 0.003, where + " square hips");
    if (phase === 0.5) assert.ok(at("upper_arm_L").z < at("upper_arm_R").z - 0.2, where + " left turn");
  });
});
