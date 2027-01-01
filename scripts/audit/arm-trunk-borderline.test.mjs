import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { scan } from "./arm-depth.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const entry = id => entries.find(m => m.id === id);

async function clip(id) {
  const { mesh, scene, mixer, action } = await loadClip(entry(id));
  const skin = skinReader(mesh);
  const index = mesh.geometry.index.array;
  return {
    bone: name => scene.getObjectByName(name),
    points: pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p),
    faces(pattern) {
      const faces = [];
      for (let i = 0; i < index.length; i += 3) {
        const face = [0, 1, 2].map(j => skin.vertices[index[i + j]]);
        if (face.every(v => pattern.test(v.bone))) faces.push(face.map(v => v.p));
      }
      return faces;
    },
    seek(t) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
    },
  };
}

// Distance in mm from the closest of the points to the skin, up to 20 mm.
// The depth scan below limits how far a contact may sink in.
function distance(points, faces) {
  const box = new Box3(), triangle = new Triangle(), closest = new Vector3();
  let best = 0.02;
  for (const face of faces) {
    box.setFromPoints(face);
    triangle.set(...face);
    for (const p of points)
      if (box.distanceToPoint(p) < best)
        best = Math.min(best, triangle.closestPointToPoint(p, closest).distanceTo(p));
  }
  return best * 1000;
}

// The shared boxing guard folds 17.1 mm of skin at the armpit. Past the armpit
// it stays under 8 mm, so the jab may match that guard but not press further.
for (const [id, limit, past = limit] of [
  ["bench-thoracic-rotation-pails-rails", 5],
  ["boxing-jab", 17.5, 8],
  ["quadruped-knee-to-elbow", 5],
]) test(id + " keeps the whole arm out of the body at every half frame", async () => {
  const times = timeline(entry(id)).map(([t]) => t);
  for (const [midArm, max] of [[true, limit], [false, past]]) {
    const { mm, source, target, t } = await scan(entry(id), { distalTrunk: true, midArm, times });
    assert.ok(mm < max, `${source} ${mm.toFixed(1)} mm inside ${target} at ${t} s`);
  }
});

test("the idle left hand rests on the right thigh through the whole turn", async () => {
  const { points, faces, seek } = await clip("bench-thoracic-rotation-pails-rails");
  const thigh = faces(/^(thigh|thigh_twist|shin|patella)_R$/);
  const pads = ["hand", "index_03", "middle_03", "ring_03", "pinky_03"].map(name => [name, points(new RegExp(`^${name}_L$`))]);
  for (let t = 0; t <= 6.3; t += 0.15) {
    seek(t);
    for (const [name, skin] of pads) {
      const gap = distance(skin, thigh);
      assert.ok(gap < 3, `${name} ${gap.toFixed(1)} mm from the thigh at ${t.toFixed(2)} s`);
    }
  }
});

test("the jab holds the rear guard of the other boxing clips", async () => {
  // Elbow and wrist as seen from the upper back, so turning the trunk is free.
  async function guard(id, times) {
    const { bone, seek } = await clip(id);
    return times.map(t => {
      seek(t);
      return ["forearm_R", "hand_R"].map(name =>
        bone("spine_thoracic_upper").worldToLocal(bone(name).getWorldPosition(new Vector3())));
    });
  }
  const jab = await guard("boxing-jab", timeline(entry("boxing-jab")).map(([t]) => t));
  for (const id of ["boxing-rear-cross", "boxing-lead-foot-pivot", "boxing-step-and-drag"]) {
    const [[elbow, wrist]] = await guard(id, [0]);
    for (const [e, w] of jab) {
      assert.ok(e.distanceTo(elbow) < 0.005, "elbow against " + id);
      assert.ok(w.distanceTo(wrist) < 0.005, "wrist against " + id);
    }
  }
});

test("the right elbow reaches the left knee at the end of the tuck", async () => {
  const { bone, points, faces, seek } = await clip("quadruped-knee-to-elbow");
  seek(2);
  const joint = bone("forearm_R").getWorldPosition(new Vector3());
  const elbow = points(/^(upper_arm|forearm)(_twist)?_R$/).filter(p => p.distanceTo(joint) < 0.06);
  const gap = distance(elbow, faces(/^(thigh_twist|shin|patella)_L$/));
  assert.ok(gap < 3, `${gap.toFixed(1)} mm apart`);
});
