import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { GLTFLoader } from "../../viewer/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../../viewer/dist-lib/index.js";
import { scan } from "./arm-depth.mjs";
import { freeWeightReader } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";

// One dumbbell held level across the chest, a hand cupping each end.
const id = "alternating-loaded-hip-hinges";
const read = path => JSON.parse(readFileSync(path));
const motion = read("motions/" + id + ".json");
const entry = read("dist/motions/manifest.json").motions.find(m => m.id === id);
const times = timeline(entry).map(([t]) => t);
const mm = 0.001, degree = Math.PI / 180;

async function studioClip() {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync("dist/base-figure.glb")).buffer, "");
  const solver = new RigSolver(read("dist/rig-schema.json"), scene);
  const anchors = solver.captureAnchors(motion);
  const action = { time: 0, getClip: () => ({ duration: motion.duration_s }) };
  return { scene, mesh: scene.getObjectByName("AnatomyFigure"), action, mixer: { update: () => solver.applyMotionAt(motion, anchors, action.time) } };
}

// Skin of the palm, the thumb and each finger of one hand.
function hand(skin, side) {
  const own = skin.groups["hand_" + side];
  const patch = pattern => skin.vertices.filter(v => v.group === own && pattern.test(v.bone)).map(v => v.p);
  return {
    palm: patch(/^(hand|palm)_/), thumb: patch(/^thumb_/),
    fingers: ["index", "middle", "ring", "pinky"].map(name => patch(new RegExp("^" + name + "_"))),
  };
}

test("the manifest keeps the hold on an attachment older viewers accept", () => {
  assert.deepEqual(entry.accessories, [{ kind: "dumbbell", attach: "both_hands", hold: "ends" }]);
  assert.deepEqual(entry.accessories, motion.accessories);
});

for (const [mode, load] of [["Studio", studioClip], ["baked", () => loadClip(entry)]]) {
  test(mode + " holds one level dumbbell across the chest by its ends at every half frame", async () => {
    const clip = await load();
    const skin = skinReader(clip.mesh);
    const readWeights = freeWeightReader(entry, clip);
    const crosses = dumbbellIntersection(clip.mesh, skin);
    const hands = { L: hand(skin, "L"), R: hand(skin, "R") };
    const joint = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
    const local = new Vector3();
    for (const t of times) {
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      const weights = readWeights(), at = mode + " at " + t + " s";
      assert.equal(weights.length, 1, "one dumbbell " + at);
      assert.deepEqual(weights[0].hands, ["L", "R"]);
      const [handle, rightHead, , leftHead] = weights[0].pieces;
      const shapes = weights[0].pieces.map(convex);
      assert.equal(shapes.length, 5);
      // Hands, forearms, chest, chin and thighs all stay out of the handle, collars and heads.
      assert.equal(crosses(shapes), null, "dumbbell through skin " + at);

      // Level, and across the chest: along the line through the shoulders.
      const axis = new Vector3(1, 0, 0).transformDirection(handle.matrixWorld);
      const shoulders = joint("upper_arm_L").sub(joint("upper_arm_R")).normalize();
      assert.ok(Math.abs(axis.y) < Math.sin(degree), "handle tilts " + Math.asin(axis.y) / degree + "° " + at);
      assert.ok(axis.angleTo(shoulders) < degree, "handle turns off the shoulders " + at);

      const inverse = handle.matrixWorld.clone().invert();
      for (const [side, head, outward] of [["L", leftHead, 1], ["R", rightHead, -1]]) {
        const shape = shapes[weights[0].pieces.indexOf(head)], { palm, thumb, fingers } = hands[side];
        const face = head.position.x * outward + head.geometry.parameters.height / 2;
        // The palm lies on the outer face: touching it, and no part of it round the rim.
        const palmGap = shape.distance(palm);
        assert.ok(palmGap >= 0 && palmGap < 2 * mm, side + " palm is " + palmGap / mm + " mm off its head " + at);
        for (const p of palm) assert.ok(outward * local.copy(p).applyMatrix4(inverse).x > face - mm, side + " palm round the rim " + at);
        // The thumb and every finger touch the head, and each finger wraps past the rim.
        for (const digit of [thumb, ...fingers]) {
          const gap = shape.distance(digit);
          assert.ok(gap >= 0 && gap < 2 * mm, side + " digit is " + gap / mm + " mm off its head " + at);
        }
        for (const finger of fingers) {
          const reach = face - Math.min(...finger.map(p => outward * local.copy(p).applyMatrix4(inverse).x));
          assert.ok(reach > 10 * mm, side + " finger reaches " + reach / mm + " mm past the rim " + at);
        }
        // Elbows below and slightly outside the hands, not flared.
        const elbow = joint("forearm_" + side), wrist = joint("hand_" + side);
        const out = outward * elbow.sub(wrist).dot(shoulders);
        assert.ok(out > 40 * mm && out < 110 * mm, side + " elbow is " + out / mm + " mm outside the wrist " + at);
      }

      const chest = Math.min(...shapes.map(shape => shape.distance(skin.groups.trunk.points)));
      assert.ok(chest > 5 * mm && chest < 20 * mm, "dumbbell is " + chest / mm + " mm from the chest " + at);
    }
    // Standing tall, each elbow hangs below its wrist.
    clip.action.time = 4.8;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    for (const side of ["L", "R"]) assert.ok(joint("forearm_" + side).y < joint("hand_" + side).y - 60 * mm);
  });
}

test("no hand or forearm crosses into the chest at any half frame", async () => {
  const { source, target, mm: depth, t } = await scan(entry, { distalTrunk: true, midArm: true, times });
  assert.ok(depth < 1, `${source} ${depth} mm inside ${target} at ${t} s`);
});
