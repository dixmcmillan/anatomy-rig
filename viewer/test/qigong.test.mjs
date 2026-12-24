import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, Box3, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const sides = ["L", "R"];
const forms = ["lift-the-sky", "draw-the-bow", "separate-heaven-and-earth", "wise-owl-looks-back"];
const center = points => points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);

// Cull distant skin patches before comparing individual vertices.
function clear(a, b, gap) {
  const bounds = new Box3().setFromPoints(a).expandByScalar(gap);
  return b.every(p => !bounds.containsPoint(p) || a.every(q => q.distanceToSquared(p) > gap * gap));
}

for (const id of forms) {
  const motion = read("motions/" + id + ".json");
  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked" : " live") + " keeps both soles planted through the gesture and return", {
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

      const mesh = scene.getObjectByName("AnatomyFigure");
      const { skinIndex } = mesh.geometry.attributes;
      const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
      const bones = skin.map((_, i) => mesh.skeleton.bones[skinIndex.getX(i)].name);
      const patch = pattern => skin.filter((_, i) => pattern.test(bones[i]));
      const groups = new Map(mesh.skeleton.bones.map(({ name }) => [name, []]));
      skin.forEach((p, i) => groups.get(bones[i]).push(p));
      const at = (part, side) => center(groups.get(part + "_" + side));
      const arms = sides.map(s => patch(new RegExp("^(forearm|hand|palm|thumb|index|middle|ring|pinky).*_" + s + "$")));
      const body = patch(/^(head|neck|spine|pelvis|thigh)/);
      const palm = side => {
        const along = at("middle_01", side).sub(at("hand", side));
        const across = at("index_01", side).sub(at("pinky_01", side));
        return along.cross(across).normalize().multiplyScalar(side === "L" ? 1 : -1);
      };
      const planted = [];
      const previous = new Vector3();
      const frames = motion.duration_s * motion.fps;
      const head = groups.get("head");
      let start, face;
      const facing = () => face.clone().sub(center(head)).normalize().x;
      for (let frame = 0; frame <= frames; frame++) {
        const time = frame / motion.fps;
        const where = id + " at " + time + "s";
        if (solver) solver.applyMotionAt(motion, anchors, time);
        else mixer.setTime(time);
        scene.updateMatrixWorld(true);
        let jump = 0;
        skin.forEach((point, i) => {
          previous.copy(point);
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          jump = Math.max(jump, point.distanceTo(previous));
        });
        if (!frame) {
          start = skin.map(p => p.clone());
          // Follow the same front vertex relative to the skull as the knees bend.
          face = head.reduce((a, b) => a.z > b.z ? a : b);
          for (const side of sides) {
            for (const part of ["hindfoot", "(midfoot|forefoot)", "toe.*"]) {
              const sole = patch(new RegExp("^" + part + "_" + side + "$")).filter(p => p.y < 0.003);
              assert.ok(sole.length, where + " " + part + " " + side);
              for (const p of sole) planted.push([p, p.clone()]);
            }
          }
        } else assert.ok(jump < 0.055, where + " discontinuity");
        assert.ok(skin.every(p => p.y > -0.002), where + " floor penetration");
        assert.ok(planted.every(([p, origin]) => p.distanceTo(origin) < 0.002), where + " sole drift");
        assert.ok(clear(arms[0], arms[1], 0.005), where + " arm crossing");
        assert.ok(arms.every(arm => clear(arm, body, 0.01)), where + " body clearance");
        if (frame === frames) assert.ok(skin.every((p, i) => p.distanceTo(start[i]) < 0.001), where + " seam");

        const half = motion.duration_s / 2;
        const t = time % half;
        const [lead, other, sign] = time < half ? ["L", "R", 1] : ["R", "L", -1];
        const high = s => at("hand", s).y > 1.88 && palm(s).y > 0.9;
        if (id === "lift-the-sky") {
          if (time === 2) assert.ok(sides.every(s => palm(s).z > 0.75), where + " turn palms out");
          if (time >= 4 && time <= 4.625) {
            assert.ok(sides.every(high) && at("middle_03", "L").x < 0.04, where + " paired reach");
          }
          if (time === 6.25) assert.ok(at("hand", "L").x - at("hand", "R").x > 1.1, where + " open arc");
        } else if (id === "draw-the-bow") {
          if (t === 1.625) {
            assert.ok(at("middle_03", lead).x * sign < 0 && at("hand", lead).z > at("hand", other).z + 0.08, where + " cross");
          }
          if (t >= 4.25 && t <= 4.875) {
            const hand = at("hand", lead);
            const index = at("index_03", lead);
            assert.ok(facing() * sign > 0.8 && at("thigh", lead).y < 0.8, where + " aim from horse stance");
            assert.ok(sign * hand.x > 0.6 && at("hand", other).distanceTo(at("upper_arm", other)) < 0.23, where + " draw");
            assert.ok(index.y > hand.y + 0.09 && index.distanceTo(at("thumb_03", lead)) > 0.08, where + " open thumb and index");
            for (const finger of ["middle_03", "ring_03", "pinky_03"]) {
              assert.ok(at(finger, lead).y < index.y - 0.07, where + " tucked " + finger);
            }
            assert.ok(at("index_03", other).distanceTo(at("hand", other)) < 0.05, where + " curled drawing hand");
          }
        } else if (id === "separate-heaven-and-earth" && t >= 3.25 && t <= 3.75) {
          assert.ok(high(lead) && at("hand", other).y < 1 && palm(other).y < -0.9, where + " opposing palms");
          assert.ok(at("middle_03", other).z > at("hand", other).z + 0.1, where + " fingers forward");
        } else if (id === "wise-owl-looks-back") {
          assert.ok(Math.abs(at("upper_arm", "L").z - at("upper_arm", "R").z) < 0.005, where + " square shoulders");
          if (t === 0) assert.ok(Math.abs(facing()) < 0.05, where + " center");
          if (t >= 2 && t <= 2.875) assert.ok(facing() * sign > 0.8 && sides.every(s => palm(s).z > 0.8), where + " turn");
        }
      }
    });
  }
}
