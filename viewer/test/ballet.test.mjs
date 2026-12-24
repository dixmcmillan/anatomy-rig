import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const file = path => new URL("../../" + path, import.meta.url);
const read = path => JSON.parse(readFileSync(file(path)));
const load = path => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file(path))).buffer, "");
const lowest = group => group.reduce((a, b) => a.y < b.y ? a : b);
const ids = ["demi-plie", "releve", "battement-tendu", "rond-de-jambe-a-terre"];

for (const mode of ["live", "baked"]) {
  const asset = mode === "live" ? "dist/base-figure.glb" : "dist/motions/manifest.json";
  test("first position, floor contact and working foot path (" + mode + ")", {
    skip: !existsSync(file(asset)) && "run make build for the skinned figure and clips",
  }, async () => {
    let first;
    for (const id of ids) {
      const motion = read("motions/" + id + ".json");
      const { scene, animations } = await load(mode === "live" ? asset : "dist/motions/" + id + ".glb");
      const solver = mode === "live" && new RigSolver(read("schemas/rig-schema.json"), scene);
      const anchors = solver && solver.captureAnchors(motion);
      const mixer = new AnimationMixer(scene);
      if (!solver) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }

      const mesh = scene.getObjectByName("AnatomyFigure");
      const { skinIndex } = mesh.geometry.attributes;
      const points = Array.from({ length: skinIndex.count }, () => new Vector3());
      const patch = re => points.filter((_, i) => re.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
      const feet = ["L", "R"].map(side => ({
        side, heel: patch(new RegExp("^hindfoot_" + side)),
        ball: patch(new RegExp("^midfoot_" + side)),
        toes: patch(new RegExp("^toe.*_" + side)),
      }));
      const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      const frames = Math.round(motion.duration_s * motion.fps);
      let previous, start, lastAngle, lastHeel;
      const anchorsOnSkin = new Map();
      const track = point => anchorsOnSkin.set(point, point.clone());
      for (let frame = 0; frame <= frames; frame++) {
        const t = frame / motion.fps;
        const where = id + " at " + t;
        if (solver) solver.applyMotionAt(motion, anchors, t);
        else mixer.setTime(t);
        scene.updateMatrixWorld(true);
        points.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
        if (!frame) {
          first ??= points.map(p => p.clone());
          previous = points.map(p => p.clone());
          start = at("pelvis");
          for (const { side, heel, toes } of feet) {
            const toe = lowest(toes);
            assert.ok(Math.abs(toe.x) > 0.12 && Math.abs(lowest(heel).x) < 0.06, where + " turnout");
            // Follow the same skin points even when a different toe becomes lowest.
            if (id === "releve") track(toe);
            else if (id === "demi-plie" || side === "L") {
              track(lowest(heel));
              track(toe);
            }
          }
        }
        if (!frame || frame === frames) {
          assert.ok(points.every((p, i) => p.distanceTo(first[i]) < 0.001), where + " first position");
        }
        assert.ok(points.every((p, i) => p.distanceTo(previous[i]) < 0.025), where + " discontinuity");
        points.forEach((p, i) => previous[i].copy(p));
        assert.ok(Math.abs(lowest(points).y) < 0.001, where + " floor");
        for (const [p, origin] of anchorsOnSkin) assert.ok(p.distanceTo(origin) < 0.003, where + " slide");
        for (const { side, heel, ball, toes } of feet) {
          assert.ok(lowest(toes).y < 0.003, where + " toes " + side);
          if (id === "demi-plie" || side === "L" || id === "releve") {
            assert.ok(lowest(ball).y < 0.003, where + " ball " + side);
            if (id !== "releve" || t <= 1.1) assert.ok(lowest(heel).y < 0.002, where + " heel " + side);
          }
          if (id === "demi-plie" || (id === "releve" && t <= 1.1)) {
            const ankle = at("hindfoot_" + side);
            const axis = at("toe_2_02_" + side).sub(ankle).setY(0).normalize();
            const shin = at("shin_" + side).sub(ankle);
            assert.ok(Math.abs(shin.x * axis.z - shin.z * axis.x) < 0.02, where + " knee tracking");
          }
        }
        const heel = lowest(feet[1].heel).y;
        const toe = at("toe_1_02_R");
        if (id === "demi-plie" && t === 2) assert.ok(start.y - at("pelvis").y > 0.07, where);
        if (id === "releve") {
          if (t === 0.8) assert.ok(start.y - at("pelvis").y > 0.03, where + " preparation");
          if (t >= 2.2 && t <= 2.8) assert.ok(heel > 0.05 && lowest(feet[0].heel).y > 0.05, where);
          if (frame) assert.ok((t <= 2.2 ? heel - lastHeel : lastHeel - heel) > -0.001, where + " roll");
          lastHeel = heel;
        }
        if (id === "battement-tendu") {
          const ball = lowest(feet[1].ball).y;
          if (t === 0.9 || t === 3.7) assert.ok(heel > 0.005 && ball < 0.003, where + " brush");
          if (t === 2) assert.ok(toe.x < -0.45 && heel > 0.08 && ball > 0.025, where + " point");
        }
        if (id === "rond-de-jambe-a-terre" && t >= 2 && t <= 6.4) {
          const angle = Math.atan2(-toe.x, toe.z);
          assert.ok(heel > 0.06 && Math.hypot(toe.x, toe.z) > 0.39, where + " extended leg");
          if (t === 2) assert.ok(toe.z > 0.45, where + " front");
          if (t === 4.2) assert.ok(toe.x < -0.45, where + " side");
          if (t === 6.4) assert.ok(toe.z < -0.35, where + " back");
          if (lastAngle !== undefined) assert.ok(angle > lastAngle, where + " en dehors");
          lastAngle = angle;
        }
      }
    }
  });
}
