import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { scan } from "./arm-depth.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const HAND = /^(hand|palm|thumb|index|middle|ring|pinky)/;
const supine = ["supported-supine-common-fibular-glide", "supported-supine-ankle-pump-bent-knee", "supported-supine-ankle-pump-straight-leg"];
const ids = [...supine, "six-position-median-nerve-glide", "side-lying-ankle-and-neck-slider"];

async function clip(id) {
  const entry = entries.find(m => m.id === id);
  const { mesh, scene, mixer, action } = await loadClip(entry);
  const skin = skinReader(mesh), index = mesh.geometry.index.array;
  const points = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  // A triangle belongs to a part when at least two of its corners do.
  const faces = pattern => {
    const out = [];
    for (let i = 0; i < index.length; i += 3) {
      const corners = [0, 1, 2].map(j => skin.vertices[index[i + j]]);
      if (corners.filter(v => pattern.test(v.bone)).length > 1) out.push(corners.map(v => v.p));
    }
    return out;
  };
  function* frames() {
    for (const [t] of timeline(entry)) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
      yield t;
    }
  }
  return { entry, points, faces, frames };
}

// Smallest signed distance from the points to the surface, in millimetres.
// Negative means a point is behind the nearest face. Points more than 5 mm
// outside the surface's bounds cannot be touching it and are skipped.
function gap(points, faces) {
  const triangle = new Triangle(), closest = new Vector3(), normal = new Vector3();
  const boxes = faces.map(face => new Box3().setFromPoints(face));
  const bounds = boxes.reduce((all, box) => all.union(box), new Box3()).expandByScalar(0.005);
  let least = Infinity;
  for (const p of points) {
    if (!bounds.containsPoint(p)) continue;
    let distance = Infinity, sign = 1;
    for (const [i, face] of faces.entries()) {
      if (boxes[i].distanceToPoint(p) >= distance) continue;
      triangle.set(...face);
      triangle.closestPointToPoint(p, closest);
      const d = p.distanceTo(closest);
      if (d >= distance) continue;
      distance = d;
      sign = closest.sub(p).dot(triangle.getNormal(normal)) > 0 ? -1 : 1;
    }
    least = Math.min(least, sign * distance);
  }
  return 1000 * least;
}
const low = points => 1000 * Math.min(...points.map(p => p.y));

test("the five demonstrations stay out of the library until a coach approves them", () => {
  for (const id of ids) assert.ok(entries.find(m => m.id === id).tags.includes("prototype"), id);
});

test("both hands hold the back of the thigh with the head and resting leg down", async () => {
  for (const id of supine) {
    const { entry, points, faces, frames } = await clip(id);
    const thigh = faces(/^thigh(_twist)?_R$/);
    const hands = ["L", "R"].map(side => points(new RegExp(HAND.source + ".*_" + side + "$")));
    const head = points(/^(head|neck)/), heel = points(/^hindfoot_L$/), forefoot = points(/^(forefoot|toe).*_L$/);
    for (const t of frames()) {
      for (const [i, hand] of hands.entries()) {
        const mm = gap(hand, thigh);
        assert.ok(mm > 0.3 && mm < 3, `${id} ${"LR"[i]} hand ${mm} mm from the thigh at ${t} s`);
      }
      assert.ok(low(head) < 2, `${id} head at ${t} s`);
      assert.ok(Math.abs(low(heel)) < 2, `${id} left heel at ${t} s`);
      if (id === supine[0]) assert.ok(Math.abs(low(forefoot)) < 3, `${id} left forefoot at ${t} s`);
    }
    assert.equal((await scan(entry, { distalTrunk: true })).mm, 0, id + " arms clear of the body");
    assert.deepEqual((await scanMotion(id)).events, [], id);
  }
});

test("the helping hand keeps hold of the thumb without sliding or crossing", async () => {
  const id = "six-position-median-nerve-glide";
  const { entry, points, faces, frames } = await clip(id);
  const thumb = faces(/^thumb_0[123]_R$/), index = points(/^index_0[123]_L$/), helper = points(/^thumb_0[123]_L$/);
  const held = { index: [], helper: [] };
  for (const t of frames()) {
    if (t < 8.2 || t > 10.4) continue;
    held.index.push(gap(index, thumb));
    held.helper.push(gap(helper, thumb));
  }
  for (const [digit, gaps] of Object.entries(held)) {
    assert.ok(Math.min(...gaps) > 0.5 && Math.max(...gaps) < 3, `${digit} ${Math.min(...gaps)} to ${Math.max(...gaps)} mm`);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.5, digit + " gap changes while holding");
  }
  assert.equal((await scan(entry, { distalTrunk: true })).mm, 0);
  assert.deepEqual((await scanMotion(id)).events, []);
});

test("the working leg and both feet rest on the floor while lying on the side", async () => {
  const id = "side-lying-ankle-and-neck-slider";
  const { entry, points, faces, frames } = await clip(id);
  const shin = points(/^shin_R$/), working = points(/^(hindfoot|midfoot|forefoot|toe).*_R$/), resting = points(/^(hindfoot|midfoot|forefoot|toe).*_L$/);
  const head = points(/^head$/), top = points(/^(thigh|thigh_twist|shin|patella)_L$/), under = faces(/^(thigh|thigh_twist|shin|patella)_R$/);
  for (const t of frames()) {
    assert.ok(Math.abs(low(shin)) < 3, `shin at ${t} s`);
    assert.ok(Math.abs(low(working)) < 4, `working foot at ${t} s`);
    assert.ok(Math.abs(low(resting)) < 3, `resting foot at ${t} s`);
    assert.ok(Math.abs(low(head) - 152) < 3, `head on the blocks at ${t} s`);
    const knees = gap(top, under);
    assert.ok(knees > 0 && knees < 3, `top knee ${knees} mm from the working leg at ${t} s`);
  }
  assert.ok((await scan(entry, { distalTrunk: true })).mm < 5);
  assert.deepEqual((await scanMotion(id)).events, []);
});
