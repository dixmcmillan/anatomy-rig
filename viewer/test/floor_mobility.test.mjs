import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const base = new URL("dist/base-figure.glb", root);
const read = path => JSON.parse(readFileSync(new URL(path, root)));

test("floor mobility keeps the supporting limbs in contact between keyframes", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex, position } = mesh.geometry.attributes;
  // Blender exports each vertex's largest bone influence first.
  const vertices = Array.from({ length: position.count }, (_, i) => i);
  const group = name => vertices.filter(i => mesh.skeleton.bones[skinIndex.getX(i)].name === name);
  const points = indices => indices.map(i => mesh.getVertexPosition(i, new Vector3()));

  function sample(id, supports, check) {
    const motion = read("motions/" + id + ".json");
    const anchors = solver.captureAnchors(motion);
    const patches = supports.map(name => [name, Int32Array.from(group(name))]);
    for (let frame = 0; frame <= motion.duration_s * motion.fps; frame += 3) {
      const time = frame / motion.fps;
      solver.applyMotionAt(motion, anchors, time);
      for (const [name, indices] of patches) {
        assert.ok(indices.length && Math.abs(solver.computeMinZ(indices)) < 0.006, id + " " + name + " at " + time);
      }
      check?.(motion, time);
    }
  }

  sample("straight-leg-adductor-rock-back", ["hand_L", "hand_R", "shin_R", "hindfoot_L"]);
  sample("quadruped-thread-the-needle", ["hand_L", "shin_L", "shin_R"], (motion, time) => {
    if (time === motion.duration_s / 2) {
      const wrist = solver.getBoneHeadBl("hand_R");
      assert.ok(wrist.x > solver.getBoneHeadBl("hand_L").x && wrist.z < 0.06, "reach past the support hand");
    }
  });

  const kneeVertices = ["L", "R"].map(side => [...group("shin_" + side), ...group("thigh_twist_" + side)]);
  sample("side-lying-open-book", ["shin_R", "hand_R"], (motion, time) => {
    const block = motion.apparatus.find(item => item.id === "knee_support");
    const [x, y, z] = block.position_m;
    const [w, d, h] = block.size_m;
    // glTF Y is height. Allow a few millimetres for the rounded edges of the block.
    const [top, bottom] = kneeVertices.map(indices => points(indices)
      .filter(p => Math.abs(p.x - x) <= w / 2 && Math.abs(p.z + y) <= d / 2).map(p => p.y));
    assert.ok(Math.abs(Math.min(...top) - z - h) < 0.004, "upper knee at " + time);
    assert.ok(Math.abs(Math.max(...bottom) - z) < 0.004, "lower knee at " + time);
  });

  const ankle = group("shin_R").filter(i => position.getY(i) < 0.18);
  const thigh = group("thigh_twist_L");
  sample("supine-figure-four-stretch", ["head"], (_, time) => {
    const surface = points(thigh);
    assert.ok(points(ankle).some(p => surface.some(q => p.distanceTo(q) < 0.008)), "ankle on thigh at " + time);
  });
});
