import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const base = new URL("dist/base-figure.glb", root);

// The figure faces glTF +Z toward both supports, with Y up.
function supportGap(prop, point) {
  const [width, depth, height] = prop.size_m;
  const [x, y, z] = prop.position_m;
  if (Math.abs(point.x - x) > width / 2) return Infinity;
  const dz = point.z + y;
  if (prop.kind === "wall") return point.y <= z + height ? -dz - depth / 2 : Infinity;
  return Math.abs(dz) <= depth / 2 ? point.y - z - height : Infinity;
}

test("supported presses and forearm planks stay planted and clear the support", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const mesh = scene.getObjectByProperty("isSkinnedMesh", true);
  const { skinIndex, skinWeight } = mesh.geometry.attributes;
  const regions = [];
  for (let i = 0; i < skinIndex.count; i++) {
    let joint = 0;
    for (let j = 1; j < skinIndex.itemSize; j++) {
      if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, joint)) joint = j;
    }
    const name = mesh.skeleton.bones[skinIndex.getComponent(i, joint)].name;
    const side = name.at(-1);
    if (name.startsWith("hand_")) regions.push("palm" + side);
    else if (/^(thumb|palm|index|middle|ring|pinky)_/.test(name)) regions.push("digits" + side);
    else if (/^(hindfoot|midfoot|forefoot|toe)_/.test(name)) regions.push("foot" + side);
    else if (name.startsWith("forearm_")) regions.push("forearm" + side);
    else regions.push("body");
  }

  const point = new Vector3();
  for (const id of ["wall-push-up", "incline-push-up", "forearm-plank", "side-plank"]) {
    const motion = read("motions/" + id + ".json");
    const anchors = solver.captureAnchors(motion);
    const prop = motion.apparatus?.[0];
    const sides = id === "side-plank" ? ["R"] : ["R", "L"];
    const times = new Set(motion.keyframes.map(k => k.t));
    for (let t = 0; t < motion.duration_s; t += 0.15) times.add(t);
    for (const t of times) {
      solver.applyMotionAt(motion, anchors, t);
      const where = id + " at " + t.toFixed(2);
      const gaps = {};
      let floor = Infinity, clearance = Infinity;
      for (const [i, region] of regions.entries()) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
        floor = Math.min(floor, point.y);
        let gap = point.y;
        if (prop) {
          const distance = supportGap(prop, point);
          if (region.startsWith("palm") || region.startsWith("digits")) gap = distance;
          else clearance = Math.min(clearance, distance);
        }
        gaps[region] = Math.min(gaps[region] ?? Infinity, gap);
      }
      assert.ok(floor >= -0.001, where + " crosses the floor");
      assert.ok(clearance > 0.005, where + " clips the support");
      for (const side of sides) {
        assert.ok(Math.abs(gaps["foot" + side]) < 0.004, where + " loses foot support " + side);
        if (prop) {
          // The rigid hand arches slightly between the wrist and the thumb pad.
          assert.ok(Math.abs(gaps["palm" + side]) < 0.008, where + " lifts palm " + side);
          assert.ok(Math.abs(gaps["digits" + side]) < 0.003, where + " loses hand contact " + side);
        } else {
          assert.ok(Math.abs(gaps["forearm" + side]) < 0.003, where + " loses forearm support " + side);
        }
      }
    }
  }
});
