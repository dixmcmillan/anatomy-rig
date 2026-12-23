import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Scene, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const base = new URL("dist/base-figure.glb", root);
const carries = {
  "farmers-walk": { L: "low", R: "low" },
  "dumbbell-front-rack-carry": { L: "rack", R: "rack" },
  "single-arm-overhead-walk": { R: "high" },
  "mixed-overhead-and-suitcase-carry": { L: "low", R: "high" },
};

test("carries start loaded, alternate support and stop with both feet planted", () => {
  for (const [id, loads] of Object.entries(carries)) {
    const motion = read("motions/" + id + ".json");
    assert.equal(motion.loop, false);
    assert.deepEqual(motion.accessories, [{ kind: "dumbbell", attach: loads.L ? "both_hands" : "hand_R" }]);
    const keys = motion.keyframes;
    const both = new Set(["foot_L", "foot_R"]);
    assert.deepEqual(new Set(keys[0].floor_pins), both);
    assert.deepEqual(new Set(keys.at(-1).floor_pins), both);
    const steps = [];
    for (const [i, key] of keys.entries()) {
      const prev = keys[i - 1];
      if (prev) {
        assert.ok(key.floor_pins.some(pin => prev.floor_pins.includes(pin)), id + " at " + key.t);
        if (prev.floor_pins.length === 2 && key.floor_pins.length === 1) steps.push(key.floor_pins[0]);
      }
      for (const side of Object.keys(loads)) assert.ok(key.dofs["hand_grip_" + side] > 60, id + " at " + key.t);
    }
    assert.ok(steps.length >= 4 && steps.every((side, i) => side !== steps[i - 1]), id);
    assert.deepEqual(keys.at(-1).dofs, keys.at(-2).dofs);
    assert.deepEqual(keys.at(-1).pelvis_offset_m, keys.at(-2).pelvis_offset_m);
    assert.ok(keys[0].pelvis_offset_m[1] - keys.at(-1).pelvis_offset_m[1] > 1, id);
  }
});

test("walking carries maintain sole contacts, straight wrists and clear dumbbell heads", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    scene: new Scene(), showProps: true, accessoryGroup: new Group(), attachBodySurfaceShader() {},
  });
  viewer.attachLoadedFigure(scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex } = mesh.geometry.attributes;
  const bones = Array.from({ length: skinIndex.count }, (_, i) => mesh.skeleton.bones[skinIndex.getX(i)].name);
  const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const points = bones.map(() => new Vector3());
  const head = points.filter((_, i) => /^(head|neck)/.test(bones[i]));
  const raisedArm = points.filter((_, i) => /^(upper_arm|forearm).*_R$/.test(bones[i]));
  const feet = ["L", "R"].map(side => ({
    side, sole: points.filter((_, i) => /^(.*foot|toe.*)_/.test(bones[i]) && bones[i].endsWith(side)),
  }));

  for (const [id, loads] of Object.entries(carries)) {
    const motion = read("motions/" + id + ".json");
    const anchors = solver.captureAnchors(motion);
    viewer.currentMotion = motion;
    viewer.syncAccessories();
    const planted = new Map();
    const landings = new Map();
    let previous;
    for (let frame = 0; frame <= Math.round(motion.duration_s * motion.fps); frame++) {
      const t = frame / motion.fps;
      const where = id + " at " + t;
      solver.applyMotionAt(motion, anchors, t);
      viewer.updateAccessories();
      viewer.accessoryGroup.updateMatrixWorld(true);
      points.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
      const pelvis = at("pelvis");
      if (previous) {
        assert.ok(pelvis.z >= previous.z - 0.001 && pelvis.distanceTo(previous) < 0.03, where + " travel");
      }
      previous = pelvis;
      assert.ok(Math.abs(at("head").x - pelvis.x) < 0.01, where + " trunk lean");
      if (loads.R === "high") {
        assert.ok(new Box3().setFromPoints(raisedArm).max.x < new Box3().setFromPoints(head).min.x - 0.03,
          where + " raised arm clears head");
      }

      const before = motion.keyframes.findLast(k => k.t <= t);
      const after = motion.keyframes.find(k => k.t >= t);
      for (const { side, sole } of feet) {
        const height = Math.min(...sole.map(p => p.y));
        const ankle = at("hindfoot_" + side);
        const forefoot = at("forefoot_" + side);
        if ([before, after].every(k => k.floor_pins.includes("foot_" + side))) {
          if (!planted.has(side)) {
            if (landings.has(side)) assert.ok(ankle.z > landings.get(side) + 0.2, where + " step " + side);
            landings.set(side, ankle.z);
            planted.set(side, { ankle, forefoot });
          }
          const fixed = planted.get(side);
          assert.ok(Math.abs(height) < 0.001 && ankle.distanceTo(fixed.ankle) < 0.001 &&
            forefoot.distanceTo(fixed.forefoot) < 0.001, where + " support " + side);
        } else {
          planted.delete(side);
          assert.ok(height > 0.004, where + " swing " + side);
        }
      }
      if (!frame || t === motion.duration_s) {
        assert.ok(Math.abs(at("hindfoot_L").z - at("hindfoot_R").z) < 0.002, where + " feet level");
      }

      for (const [i, side] of Object.keys(loads).entries()) {
        const weight = viewer.accessoryGroup.children[i];
        const hand = viewer.getHandBasis(side);
        assert.ok(hand.armDir.dot(hand.fingerDir) > 0.99 && Math.abs(hand.radialDir.y) < 0.06, where + " wrist " + side);
        const p = weight.position;
        const shoulder = at("upper_arm_" + side);
        if (loads[side] === "low") assert.ok(Math.abs(p.y - pelvis.y) < 0.09, where + " thigh height");
        if (loads[side] === "rack") {
          assert.ok(p.z > shoulder.z + 0.08 && p.y > shoulder.y && p.y < shoulder.y + 0.16 &&
            hand.armDir.y > 0.99, where + " front rack");
        }
        if (loads[side] === "high") {
          assert.ok(p.y > shoulder.y + 0.5 && Math.hypot(p.x - shoulder.x, p.z - shoulder.z) < 0.04, where + " overhead");
        }

        // The handle passes through the grip. Test the hex heads and collars separately in local space.
        const near = new Box3().setFromObject(weight, true).expandByScalar(0.02);
        const parts = weight.children.slice(1).map(part => {
          part.geometry.computeBoundingBox();
          return { box: part.geometry.boundingBox, inverse: part.matrixWorld.clone().invert() };
        });
        const local = new Vector3();
        const inverse = weight.matrixWorld.clone().invert();
        const fingers = new Set();
        for (const [j, point] of points.entries()) {
          if (!near.containsPoint(point)) continue;
          for (const part of parts) {
            const gap = part.box.distanceToPoint(local.copy(point).applyMatrix4(part.inverse));
            assert.ok(gap > 0.001, where + " head or collar touches " + bones[j]);
          }
          local.copy(point).applyMatrix4(inverse);
          if (Math.hypot(local.y, local.z) < 0.018 && bones[j].endsWith(side)) fingers.add(bones[j].split("_")[0]);
        }
        for (const digit of ["thumb", "index", "middle", "ring", "pinky"]) {
          assert.ok(fingers.has(digit), where + " loose grip " + digit + " " + side);
        }
      }
    }
  }
});
