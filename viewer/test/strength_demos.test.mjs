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

  function sample(id, check, fixed = "LR") {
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
    for (const fraction of [0.25, 0.5, 0.75]) times.add(fraction * motion.duration_s);
    const start = {};
    for (const t of [...times].sort((a, b) => a - b)) {
      solver.applyMotionAt(motion, anchors, t);
      const where = id + " at " + t;
      const planted = id === "skater-lunge" ? (t < motion.duration_s / 2 ? "R" : "L") : fixed;
      for (const [i, side] of ["L", "R"].entries()) {
        const ankle = at("hindfoot_" + side);
        start[side] ??= ankle;
        if (!planted.includes(side)) continue;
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
  }, "L");

  sample("hip-hinge-reverse-lunge", (t, motion, where) => {
    assert.ok(min(feet[1], p => p.y) >= -0.001, where + " rear foot underground");
    if (t !== motion.duration_s / 2) return;
    assert.ok(at("head").z - at("pelvis").z > 0.35, where + " hip hinge");
    assert.ok(at("thigh_R").distanceTo(at("hindfoot_R")) > 0.83, where + " long back leg");
    assert.ok(min(feet[1], p => p.y) < 0.003, where + " toe tap");
  }, "L");

  sample("skater-lunge", (t, motion, where) => {
    if (t !== motion.duration_s * 0.25 && t !== motion.duration_s * 0.75) return;
    const [stance, reach] = t < motion.duration_s / 2 ? ["R", "L"] : ["L", "R"];
    const step = at("hindfoot_" + reach).sub(at("hindfoot_" + stance));
    assert.ok(Math.abs(step.x) > 0.6 && Math.abs(step.z) < 0.05, where + " lateral step");
    assert.ok(at("hand_" + reach).z > at("hand_" + stance).z + 0.3, where + " opposite arm forward");
  });

  const hands = ["L", "R"].map(side => group(new RegExp("^(hand|thumb|index|middle|ring|pinky|palm).*_" + side + "$")));
  for (const id of ["braced-slider-lunge-head-turn", "wall-slider-hamstring-lunge"]) {
    sample(id, (t, motion, where) => {
      if (id === "braced-slider-lunge-head-turn" && t === motion.duration_s * 0.75) {
        const gaze = scene.getObjectByName("head").getWorldDirection(new Vector3());
        assert.ok(gaze.x > 0.5, where + " face the left leg on the way up");
      }
      const panel = bounds(viewer.apparatusGroup.children[0].children[0]);
      for (const hand of id === "wall-slider-hamstring-lunge" ? hands : [hands[0]]) {
        const gap = min(hand, p => panel.min.z - p.z);
        assert.ok(Math.abs(gap) < 0.003, where + " wall contact");
      }
      assert.ok(Math.abs(min(feet[1], p => p.y) - 0.012) < 0.003, where + " slider contact");
    }, "L");
  }

  for (const id of ["suspension-lunge-fly", "suspension-lunge-shoulder-stretch", "split-squat"]) {
    let holdHand;
    sample(id, (_t, _motion, where) => {
      assert.ok(at("hindfoot_R").y > 0.12, where + " rear heel lifted");
      if (id === "suspension-lunge-shoulder-stretch") {
        holdHand ??= at("hand_L");
        assert.ok(at("hand_L").distanceTo(holdHand) < 0.001, where + " hold the stretch");
      }
      if (id === "split-squat") {
        assert.ok(Math.abs(at("shin_L").z - at("hindfoot_L").z) < 0.045, where + " vertical shin");
      }
    });
  }

  // The teaching text promises upright shins, hips that travel back and a light tap on the wall.
  const seat = group(/^(pelvis|thigh)/);
  for (const [id, bottom] of [["wall-reach-hip-hinge", 2.5], ["hip-led-squat", 2.6]]) {
    sample(id, (t, motion, where) => {
      const shin = at("shin_L").sub(at("hindfoot_L"));
      assert.ok(Math.abs(shin.z / shin.y) < 0.22, where + " upright shin");
      const wall = id === "wall-reach-hip-hinge" && bounds(viewer.apparatusGroup.children[0].children[0]);
      if (wall) assert.ok(min(seat, p => p.z - wall.max.z) > -0.002, where + " hips pass through the wall");
      if (t !== bottom) return;
      if (wall) assert.ok(min(seat, p => p.z - wall.max.z) < 0.003, where + " hips tap the wall");
      assert.ok(at("hindfoot_L").z - at("thigh_L").z > 0.14, where + " hips back");
      assert.ok(at("head").z > at("toe_1_02_L").z, where + " chest forward");
    });
  }

  // "Sit back" ends when the hips reach the seat.
  sample("bench-sit-to-stand", (t, motion, where) => {
    const { position_m: [, y], size_m: [, depth, height] } = motion.apparatus[0];
    const gap = min(seat, p => Math.abs(p.z + y) < depth / 2 ? p.y - height : Infinity);
    assert.ok(gap > -0.0005, where + " hips sink into the bench");
    if ([0, 1.5, 5.5].includes(t)) assert.ok(gap < 0.004, where + " hips on the seat");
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
