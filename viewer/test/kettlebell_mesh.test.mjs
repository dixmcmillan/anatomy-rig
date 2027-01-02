import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, Group, LoopOnce, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const low = points => Math.min(...points.map(p => p.y));

// Signed radial clearance from the actual lathed iron. A sphere misses the
// upper rim, which is the closest part to the wrist during the roll.
function ironGap(iron, skin) {
  const profile = iron.geometry.parameters.points;
  const inverse = iron.matrixWorld.clone().invert();
  const local = new Vector3();
  let gap = Infinity;
  for (const p of skin) {
    const { x, y, z } = local.copy(p).applyMatrix4(inverse);
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i];
      if (y < a.y || y > b.y || a.y === b.y) continue;
      const radius = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y);
      gap = Math.min(gap, Math.hypot(x, z) - radius);
    }
  }
  return gap;
}

const partial = "kettlebell-get-up-to-elbow";
const full = "turkish-get-up";
const swing = "one-arm-kettlebell-swing";
const windmill = "kettlebell-windmill";
const block = "kettlebell-windmill-to-block";

for (const id of [partial, full, windmill, block, swing]) {
  const motion = read("motions/" + id + ".json");
  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked" : " live") + " maintains grip, clearance and support through the return", {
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
      const viewer = Object.assign(Object.create(MovementViewer.prototype), {
        scene: new Scene(), showProps: true, accessoryGroup: new Group(), attachBodySurfaceShader() {},
        currentMotion: motion,
      });
      viewer.attachLoadedFigure(scene);
      viewer.syncAccessories();
      const bell = viewer.accessoryGroup.children[0];
      const [iron, handle] = bell.children;
      const mesh = scene.getObjectByName("AnatomyFigure");
      const { skinIndex } = mesh.geometry.attributes;
      const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
      const group = re => skin.filter((_, i) => re.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
      const forearm = group(/^forearm.*_R$/);
      const legs = group(/^(thigh|patella|shin|.*foot|toe)/);
      const right = group(/^(.*foot|toe.*)_R$/), left = group(/^(.*foot|toe.*)_L$/);
      const seat = group(/^(pelvis|thigh_[LR])$/);
      const elbow = group(/^(upper_arm_twist|forearm)_L$/);
      const palm = group(/^hand_L$/);
      const knee = group(/^(shin|patella|thigh_twist)_L$/);
      const bone = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      const end = Math.round(motion.duration_s * motion.fps);
      let prior, rotation, start, planted;
      for (let f = 0; f <= end; f++) {
        const where = id + " frame " + f;
        if (solver) solver.applyMotionAt(motion, anchors, f / motion.fps);
        else mixer.setTime(f / motion.fps);
        viewer.updateAccessories();
        bell.updateMatrixWorld(true);
        skin.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
        const center = iron.localToWorld(new Vector3(0, -0.138, 0));
        const hand = viewer.getHandBasis("R");
        assert.ok(bell.position.distanceTo(hand.palmCenter) < 0.009, where + " grip");
        if (!f) {
          start = center.clone();
          planted = (id === swing || id === windmill || id === block ? right.concat(left) : right)
            .filter(p => p.y < 0.003).map(p => [p, p.clone()]);
          assert.ok(planted.length);
        } else {
          assert.ok(prior.distanceTo(center) < (id === swing ? 0.11 : 0.035), where + " bell travel");
          assert.ok(rotation.angleTo(bell.quaternion) < 0.17, where + " handle flip");
        }
        if (f === end) assert.ok(start.distanceTo(center) < 0.001, where + " return");
        prior = center;
        rotation = bell.quaternion.clone();
        assert.ok(low(skin) > -0.003 && low(right) < 0.003, where + " floor");
        for (const [p, anchor] of planted) assert.ok(p.distanceTo(anchor) < 0.004, where + " sole drift");

        if (id === swing) {
          assert.ok(ironGap(iron, legs) > 0.02, where + " iron between legs");
          const { path, radius } = handle.geometry.parameters;
          for (const point of path.getSpacedPoints(32)) {
            handle.localToWorld(point);
            assert.ok(legs.every(p => p.distanceToSquared(point) > radius ** 2), where + " handle clearance");
          }
          if (!f) assert.ok(center.z < -0.25 && center.y < 0.6, "backswing");
          if (f === 24) assert.ok(center.z > 0.6 && center.y > 1.35 && hand.armDir.y > 0.1, "float");
          continue;
        }

        const stack = bone("hand_R").sub(bone("upper_arm_R"));
        assert.ok(stack.y > 0.47 && Math.hypot(stack.x, stack.z) < 0.006, where + " vertical arm");
        const gap = ironGap(iron, forearm);
        assert.ok(gap >= 0 && gap < 0.008, where + " forearm gap " + gap);
        const phase = Math.min(f, end - f); // Check the same contacts in reverse, too.
        if (id === windmill || id === block) {
          if (phase >= 68) {
            assert.ok(bone("pelvis").x < -0.09 && low(palm) < 0.4, where + " hip shift and reach");
            assert.ok(bone("upper_arm_R").y > bone("upper_arm_L").y + 0.3, where + " chest turn");
          }
          continue;
        }
        if (phase <= 88 || id === partial) assert.ok(low(elbow) < 0.004, where + " elbow");
        if (phase === (id === partial ? 48 : 64)) assert.ok(bone("upper_arm_L").y > 0.26, where + " rise to elbow");
        if (phase <= 140) assert.ok(low(seat) < 0.004, where + " seated");
        if (phase <= 169) assert.ok(low(left) < 0.004, where + " long leg");
        if (phase <= 252) assert.ok(low(palm) < 0.005, where + " palm");
        if (phase >= 183 && phase <= 213) {
          assert.ok(low(left) > 0.012 && low(seat) > 0.18 && low(knee) > 0.025, where + " leg sweep");
        }
        if (phase >= 228 && phase <= 332) assert.ok(low(knee) < 0.004, where + " kneeling");
        if (phase >= 284 && phase <= 332) assert.ok(low(palm) > 0.3, where + " hand release");
        if (phase >= 385) assert.ok(low(left) < 0.003 && center.y > 1.85, where + " tall stance");
      }
    });
  }
}
