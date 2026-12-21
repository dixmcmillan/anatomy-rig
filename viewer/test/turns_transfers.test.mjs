import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root)));
const turns = [
  [read("motions/90-degree-step-turn.json"), 90],
  [read("motions/walk-180-turn-and-walk-back.json"), 180],
];
const chair = read("motions/chair-assisted-floor-rise.json");
const bed = read("motions/side-lying-to-sitting-at-bed-edge.json");

test("turns change world heading in supported steps and finish on both feet", () => {
  for (const [motion, angle] of turns) {
    const keys = motion.keyframes;
    assert.equal(motion.loop, false);
    assert.equal(keys[0].heading_deg, 0);
    assert.equal(keys.at(-1).heading_deg, angle);
    assert.deepEqual(keys.at(-1).floor_pins, ["foot_L", "foot_R"]);
    for (const [i, key] of keys.entries()) {
      if (!i) continue;
      const prev = keys[i - 1];
      assert.ok(key.heading_deg >= prev.heading_deg);
      assert.ok(key.floor_pins.some(pin => prev.floor_pins.includes(pin)), motion.id + " at " + key.t);
    }
    if (angle === 180) {
      const forward = keys.map(k => -k.pelvis_offset_m[1]);
      assert.ok(Math.max(...forward) - forward[0] > 1);
      assert.ok(Math.abs(forward.at(-1) - forward[0]) < 0.02);
    }
  }
});

const base = new URL("dist/base-figure.glb", root);
const requiresRig = { skip: !existsSync(base) && "run make build-rig for mesh contact checks" };

async function loadRig() {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex } = mesh.geometry.attributes;
  function group(pattern) {
    return Int32Array.from(Array.from({ length: skinIndex.count }, (_, i) => i)
      .filter(i => pattern.test(mesh.skeleton.bones[skinIndex.getX(i)].name)));
  }
  return { solver, mesh, group };
}

test("planted feet stay flat and fixed through weight shifts and turns", requiresRig, async () => {
  const { solver, group } = await loadRig();
  const soles = { L: group(/^(.*foot|toe.*)_L$/), R: group(/^(.*foot|toe.*)_R$/) };
  for (const motion of [turns[0][0], turns[1][0], chair]) {
    const anchors = solver.captureAnchors(motion);
    const planted = new Map();
    for (const [i, key] of motion.keyframes.entries()) {
      const prev = motion.keyframes[i - 1];
      if (!prev) continue;
      for (const time of [prev.t, (prev.t + key.t) / 2, key.t]) {
        solver.applyMotionAt(motion, anchors, time);
        for (const side of ["L", "R"]) {
          const pin = "foot_" + side;
          if (!prev.floor_pins.includes(pin) || !key.floor_pins.includes(pin)) {
            planted.delete(side);
            continue;
          }
          const label = motion.id + " " + side + " at " + time;
          const foot = ["hindfoot_", "forefoot_"].map(name => solver.getBoneHeadBl(name + side));
          if (!planted.has(side)) planted.set(side, foot);
          foot.forEach((p, j) => assert.ok(p.distanceTo(planted.get(side)[j]) < 0.001, label));
          assert.ok(Math.abs(solver.computeMinZ(soles[side])) < 0.002, label);
        }
      }
    }
  }
});

test("transfers keep the loaded palm supported until release and clear the furniture", requiresRig, async () => {
  const { solver, mesh, group } = await loadRig();
  const palm = group(/^hand_R$/);
  const fingers = group(/^(thumb|index|middle|ring|pinky).*_R$/);
  const seat = group(/^(pelvis|thigh_[LR])$/);
  const limbs = group(/^(shin|.*foot_|toe_|forearm|hand|thumb|index|middle|ring|pinky)/);
  const knee = group(/^shin_R$/);
  const point = new Vector3();
  for (const motion of [chair, bed]) {
    const anchors = solver.captureAnchors(motion);
    const viewer = Object.assign(Object.create(MovementViewer.prototype), {
      currentMotion: motion, showProps: true, apparatusGroup: new Group(),
    });
    viewer.syncApparatusProps();
    viewer.apparatusGroup.updateMatrixWorld(true);
    // Both props have axis-aligned parts in world space, including the chair back.
    const parts = viewer.apparatusGroup.children[0].children.map(part => new Box3().setFromObject(part));
    const h = parts[0].max.y;
    assert.ok(Math.abs(h - motion.apparatus[0].size_m[2]) < 1e-5);
    if (motion === chair) assert.ok(parts.some(box => box.max.y > h + 0.3));
    const interiors = parts.map(box => box.clone().expandByScalar(-0.004));
    const release = motion.keyframes.findLast(k => k.surface_pins?.some(p => p.effector === "hand_R")).t;
    assert.ok(release > 1 && release < motion.duration_s && !motion.loop);
    solver.applyMotionAt(motion, anchors, 0);
    const hand = solver.getBoneHeadBl("hand_R");
    const startHeight = solver.getBoneHeadBl("head").z;
    assert.ok(parts[0].containsPoint(new Vector3(hand.x, h, -hand.y)));
    if (motion === chair) {
      assert.ok(Math.abs(solver.computeMinZ(knee)) < 0.003);
      solver.applyMotionAt(motion, anchors, release);
      assert.ok(solver.computeMinZ(knee) > 0.08, "knee clears the floor before the palm leaves the chair");
    }
    for (let frame = 0; frame <= motion.duration_s * motion.fps; frame += 3) {
      const t = frame / motion.fps;
      const label = motion.id + " at " + t;
      solver.applyMotionAt(motion, anchors, t);
      assert.ok(solver.computeMinZ(fingers) > h - 0.004, label);
      if (t <= release) {
        assert.ok(hand.distanceTo(solver.getBoneHeadBl("hand_R")) < 0.001, label);
        assert.ok(Math.abs(solver.computeMinZ(palm) - h) < 0.005, label);
      }
      if (motion === bed) assert.ok(Math.abs(solver.computeMinZ(seat) - h) < 0.002, label);
      for (const i of limbs) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
        assert.ok(point.y > -0.002, label);
        assert.ok(!interiors.some(box => box.containsPoint(point)), label);
      }
    }
    assert.ok(solver.getBoneHeadBl("head").z > startHeight + 0.4);
    assert.ok(solver.computeMinZ(palm) > h + 0.1);
    for (const side of ["L", "R"]) {
      assert.ok(Math.abs(solver.computeMinZ(group(new RegExp("foot_" + side + "$")))) < 0.003);
    }
  }
});
