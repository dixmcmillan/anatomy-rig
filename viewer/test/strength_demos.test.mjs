import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const base = new URL("dist/base-figure.glb", root);
const read = path => JSON.parse(readFileSync(new URL(path, root)));

test("strength demos preserve foot and bench contacts and clear both dumbbells", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  // Use the viewer's actual pad, grips and hex heads without a WebGL context.
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    scene: new Scene(), showProps: true, accessoryGroup: new Group(), apparatusGroup: new Group(),
    attachBodySurfaceShader() {},
  });
  viewer.attachLoadedFigure(scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex } = mesh.geometry.attributes;
  const bones = Array.from({ length: skinIndex.count }, (_, i) => mesh.skeleton.bones[skinIndex.getX(i)].name);
  const group = pattern => bones.flatMap((name, i) => pattern.test(name) ? [i] : []);
  const feet = ["L", "R"].map(side => group(new RegExp("^(hindfoot|midfoot|forefoot|toe).*_" + side + "$")));
  const upperBack = group(/^spine_thoracic/);
  const head = group(/^head$/);
  const hips = group(/^pelvis$/);
  const arms = group(/^(upper_arm_twist|forearm)/);
  const torsoAndLegs = group(/^(spine|pelvis|thigh|shin|patella)/);
  const fingers = group(/^(thumb|index|middle|ring|pinky)/);
  const point = new Vector3();
  const min = (indices, distance) => {
    let gap = Infinity;
    for (const i of indices) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
      gap = Math.min(gap, distance(point));
    }
    return gap;
  };
  const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const bounds = obj => new Box3().setFromObject(obj, true);

  function sample(id, check) {
    const motion = read("motions/" + id + ".json");
    viewer.currentMotion = motion;
    viewer.syncApparatusProps();
    viewer.syncAccessories();
    viewer.apparatusGroup.updateMatrixWorld(true);
    const bench = id === "hip-thrust" || id === "dumbbell-bench-press";
    const pad = bench && bounds(viewer.apparatusGroup.children[0].children[0]);
    const weighted = id.startsWith("dumbbell-");
    if (weighted) assert.deepEqual(motion.accessories, [{ kind: "dumbbell", attach: "both_hands" }]);
    const anchors = solver.captureAnchors(motion);
    const times = new Set(motion.keyframes.map(k => k.t));
    for (let frame = 0; frame <= motion.duration_s * motion.fps; frame += 3) times.add(frame / motion.fps);
    const fixed = id === "reverse-lunge" ? ["L"] : ["L", "R"];
    const start = {};
    for (const t of [...times].sort((a, b) => a - b)) {
      solver.applyMotionAt(motion, anchors, t);
      const where = id + " at " + t;
      for (const [i, side] of fixed.entries()) {
        const ankle = at("hindfoot_" + side);
        start[side] ??= ankle;
        assert.ok(ankle.distanceTo(start[side]) < 0.003, where + " foot drift " + side);
        assert.ok(Math.abs(min(feet[i], p => p.y)) < 0.003, where + " sole " + side);
      }
      if (pad) {
        // Signed distance along the closest pad face, including the edge under the upper back.
        const gap = p => Math.max(p.y - pad.max.y, p.z - pad.max.z, pad.min.z - p.z,
          p.x - pad.max.x, pad.min.x - p.x);
        assert.ok(Math.abs(min(upperBack, gap)) < 0.005, where + " upper back");
        if (id === "dumbbell-bench-press") {
          for (const patch of [head, hips]) assert.ok(Math.abs(min(patch, gap)) < 0.003, where + " pad contact");
          assert.ok(min(arms, gap) > 0.02, where + " elbows clip bench");
        }
      }
      if (weighted) {
        viewer.updateAccessories();
        const weights = viewer.accessoryGroup.children.map(bounds);
        assert.equal(weights.length, 2);
        assert.ok(weights[0].min.x > weights[1].max.x + 0.02, where + " weights collide");
        for (const [i, box] of weights.entries()) {
          assert.ok(min(torsoAndLegs, p => box.distanceToPoint(p)) > 0.01, where + " weight clips body");
          // The handle sits in the grip. Check the heads and collars in their own local frames.
          for (const part of viewer.accessoryGroup.children[i].children.slice(1)) {
            const inverse = part.matrixWorld.clone().invert();
            part.geometry.computeBoundingBox();
            const clearance = min(fingers, p => part.geometry.boundingBox.distanceToPoint(p.applyMatrix4(inverse)));
            assert.ok(clearance > 0.001, where + " finger clips weight");
          }
        }
      }
      check(t, motion, where);
    }
  }

  let rearToe;
  sample("reverse-lunge", (t, motion, where) => {
    const toe = at("toe_1_02_R");
    const height = min(feet[1], p => p.y);
    assert.ok(height >= -0.001, where + " foot underground");
    if (t === 0 || t === motion.duration_s) {
      assert.ok(Math.abs(toe.z - at("toe_1_02_L").z) < 0.005 && height < 0.003, where + " return to stance");
    }
    if (toe.z > -0.36 && toe.z < -0.04) assert.ok(height > 0.04, where + " foot must clear the floor");
    if (t >= 1.3 && t <= 3.4) {
      rearToe ??= toe;
      assert.ok(toe.z < -0.5 && toe.distanceTo(rearToe) < 0.005 && height < 0.004, where + " rear support");
    }
  });

  const heights = [];
  sample("hip-thrust", () => heights.push(at("pelvis").y));
  assert.ok(Math.max(...heights) - heights[0] > 0.2, "hip extension");

  const elbows = [];
  sample("dumbbell-bench-press", (_, motion, where) => {
    elbows.push(at("forearm_L").y - motion.apparatus[0].size_m[2]);
    for (const side of ["L", "R"]) {
      const forearm = at("hand_" + side).sub(at("forearm_" + side)).normalize();
      assert.ok(forearm.y > 0.995, where + " wrist over elbow " + side);
    }
  });
  assert.ok(Math.min(...elbows) < 0 && elbows[0] > 0.25, "press descends beside the bench");

  let trunk;
  const pulls = [];
  sample("dumbbell-bent-over-row", (_t, _motion, where) => {
    const chest = at("spine_thoracic_mid");
    trunk ??= chest;
    assert.ok(chest.distanceTo(trunk) < 0.003 && chest.z > at("pelvis").z + 0.25, where + " hinge");
    pulls.push(at("forearm_L").y - at("upper_arm_L").y);
  });
  assert.ok(pulls[0] < -0.2 && Math.max(...pulls) > 0, "row to ribs");
});
