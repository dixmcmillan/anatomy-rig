import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const lowest = points => points.reduce((a, b) => a.y < b.y ? a : b);
const angle = (a, b, c) => a.clone().sub(b).angleTo(c.clone().sub(b)) * 180 / Math.PI;

function checkBar(bar, hands, grip, where) {
  const { position_m: [x, y, z], size_m: [width, diameter], yaw_deg } = bar;
  const yaw = yaw_deg * Math.PI / 180;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // The viewer adds 12% to the radius along each 160 mm knurled section.
  const gap = p => Math.hypot(p.y - z, (p.z + y) * c + (p.x - x) * s) - diameter * 0.56;
  const onGrip = p => {
    const along = Math.abs((p.x - x) * c - (p.z + y) * s);
    return Math.abs(along - Math.min(0.28, width * 0.3)) < 0.08 && gap(p) < 0.002;
  };
  assert.ok(hands.every(p => gap(p) > -0.001), where + " bar penetration");
  assert.ok(grip.every(group => group.some(onGrip)), where + " grip");
}

for (const id of ["hanging-knee-raise", "straight-leg-l-sit", "hollow-rock", "prone-arch-hold"]) {
  const motion = read("motions/" + id + ".json");
  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked" : " live") + " maintains support and returns to its starting shape", {
      skip: !existsSync(file) && "run make build for skinned figures",
    }, async () => {
      const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
      const mesh = scene.getObjectByName("AnatomyFigure");
      const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
      const anchors = solver?.captureAnchors(motion);
      const mixer = new AnimationMixer(scene);
      if (baked) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }

      const { skinIndex } = mesh.geometry.attributes;
      const points = Array.from({ length: skinIndex.count }, () => new Vector3());
      const patch = re => points.filter((_, i) => re.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
      const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      const trunk = patch(/^(pelvis|spine)/);
      const head = patch(/^head$/);
      const limbs = ["L", "R"].map(side => {
        const skin = prefix => patch(new RegExp("^" + prefix + ".*_" + side + "$"));
        const index = skin("index");
        const grip = [skin("palm"), skin("thumb"), index, skin("middle"), skin("ring"), skin("pinky")];
        const palm = skin("hand");
        const hands = [...palm, ...grip.flat()];
        return { side, hands, grip, palm, index, feet: skin("(hindfoot|midfoot|forefoot|toe)"), heel: skin("hindfoot") };
      });

      let initial, previous;
      const frames = motion.duration_s * motion.fps;
      for (let frame = 0; frame <= frames; frame++) {
        const t = frame / motion.fps;
        const where = id + " at " + t;
        if (solver) solver.applyMotionAt(motion, anchors, t);
        else mixer.setTime(t);
        scene.updateMatrixWorld(true);
        points.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
        if (!frame) {
          initial = points.map(p => p.clone());
          previous = points.map(p => p.clone());
        }
        assert.ok(lowest(points).y > -0.001, where + " floor penetration");
        assert.ok(points.every((p, i) => p.distanceTo(previous[i]) < 0.045), where + " discontinuity");
        if (frame === frames) assert.ok(points.every((p, i) => p.distanceTo(initial[i]) < 0.001), where + " loop seam");

        if (!motion.apparatus) {
          assert.ok(lowest(trunk).y < 0.001 && lowest(head).y > 0.01, where + " trunk support");
        }
        if (id === "hollow-rock") {
          // A planted skin point should roll off the floor before it slides.
          const rolls = (p, i) => p.y > 0.001 || previous[i].y > 0.001 || Math.abs(p.z - previous[i].z) < 0.001;
          assert.ok(points.every(rolls), where + " sliding back");
        }
        for (const limb of limbs) {
          const { side, hands, grip, palm, index, feet, heel } = limb;
          const bone = name => at(name + "_" + side);
          const shoulder = bone("upper_arm"), elbow = bone("forearm"), wrist = bone("hand");
          const hip = bone("thigh"), knee = bone("shin"), ankle = bone("hindfoot");
          if (!frame) {
            limb.start = hands.map(p => p.clone());
            limb.shoulder = shoulder;
            limb.hip = hip;
            limb.span = wrist.distanceTo(ankle);
          }
          if (motion.apparatus) {
            assert.ok(hands.every((p, i) => p.distanceTo(limb.start[i]) < 0.001), where + " hand drift");
            assert.ok(shoulder.distanceTo(limb.shoulder) < 0.001, where + " shoulder swing");
            assert.ok(angle(shoulder, elbow, wrist) > 174, where + " bent elbow");
          }
          if (id === "hanging-knee-raise") {
            checkBar(motion.apparatus[0], hands, grip, where);
            assert.ok(hip.distanceTo(limb.hip) < 0.025, where + " swing under bar");
            assert.ok(lowest(feet).y > 0.2, where + " hanging clearance");
            if (!frame) assert.ok(knee.y < hip.y - 0.4, where + " hang");
            if (t >= 2 && t <= 2.75) assert.ok(knee.y > hip.y + 0.14 && ankle.y < knee.y - 0.37, where + " tuck");
          } else if (id === "straight-leg-l-sit") {
            const block = motion.apparatus.find(b => b.id === "block_" + side.toLowerCase());
            const { position_m: [x, y, z], size_m: [width, depth, height] } = block;
            const onTop = p => Math.abs(p.x - x) < width / 2 && Math.abs(p.z + y) < depth / 2 && p.y < z + height + 0.003;
            assert.ok(lowest(hands).y > z + height - 0.001 && palm.some(onTop) && index.some(onTop), where + " block support");
            assert.ok(lowest(trunk).y > 0.08 && angle(hip, knee, ankle) > 179, where + " straight legs");
            if (!frame) assert.ok(lowest(heel).y < 0.001, where + " heels down");
            if (t >= 1.75 && t <= 3.75) assert.ok(lowest(feet).y > 0.08 && Math.abs(ankle.y - hip.y) < 0.005, where + " level L");
          } else if (id === "hollow-rock") {
            assert.ok(Math.abs(wrist.distanceTo(ankle) - limb.span) < 0.001, where + " changing hollow shape");
            assert.ok(lowest(feet).y > 0.06 && lowest(hands).y > 0.08, where + " limb clearance");
            const support = lowest(trunk);
            if (t % 2 === 0) assert.ok(support.z > 0 && wrist.y > ankle.y + 0.2, where + " pelvic support");
            if (t % 2 === 1) assert.ok(support.z < -0.25 && ankle.y > wrist.y + 0.2, where + " back support");
          } else {
            if (!frame) assert.ok(lowest(hands).y < 0.003 && lowest(feet).y < 0.003, where + " prone start");
            if (t >= 2 && t <= 4) {
              assert.ok(lowest(hands).y > 0.25 && lowest(feet).y > 0.2 && lowest(head).y > 0.1, where + " bilateral arch");
            }
          }
        }
        points.forEach((p, i) => previous[i].copy(p));
      }
    });
  }
}
