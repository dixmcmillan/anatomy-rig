import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { boxDistance } from "./equipment.mjs";
import { insideCount } from "./geometry.mjs";
import { inventory } from "./inventory.mjs";
import { sliding, timeline } from "./scan.mjs";

test("an empty override releases the contact until the next plant", () => {
  const hand = { effector: "hand_L", surface: "bench", contact: "palm" };
  const phases = inventory({
    ground_contact: "both_feet", floor_pins: ["shin_L"], surface_pins: [hand],
    keyframes: [{ t: 0 }, { t: 1, floor_pins: [], surface_pins: [] }, { t: 2 }, { t: 3 }],
  });
  assert.deepEqual(phases[0].release, ["shin_L", "hand_L/bench/palm"]);
  assert.deepEqual(phases[1].acquire, phases[0].release);
  assert.deepEqual(phases[1].floor, []);
  assert.deepEqual(phases[1].surfaces, []);
  assert.deepEqual(phases[2].floor, ["shin_L"]);
  assert.deepEqual(phases[2].surfaces, [hand]);
});

test("half frames, off-grid keys, holds and the actual endpoint are retained", () => {
  const entry = { duration_s: 1, fps: 2, phases: [{ t: 0 }, { t: 0.21 }, { t: 0.5 }, { t: 1 }] };
  assert.deepEqual(timeline(entry), [[0,0],[0.21,null],[0.25,1],[0.5,2],[0.75,3],[1,4]]);
});

test("a fixed pivot, roll off the patch and release do not count as sliding", () => {
  const points = [0,1,2,3].map(i => new Vector3(i/100,0,0));
  const group = { points };
  sliding(group, 0, true);
  for (const p of points.slice(1)) p.z += 0.04;
  assert.equal(sliding(group, 0.2, true), 0);
  points[0].z += 0.04;
  assert.equal(sliding(group, 0.3, true), 0.04);
  for (const p of points.slice(1)) p.y = 0.02;
  assert.equal(sliding(group, 0.4, true), undefined);
  assert.equal(sliding(group, 0.5, false), undefined);
  for (const p of points) p.y = 0;
  assert.equal(sliding(group, 0.7, true), undefined);
  assert.equal(sliding(group, 0.9, true), 0);
});

test("bench distance includes edges and distinguishes penetration from a gap", () => {
  const box = new Box3(new Vector3(-1,-1,-1), new Vector3(1,1,1));
  assert.equal(boxDistance(new Vector3(0,0.75,0), box), -0.25);
  assert.equal(boxDistance(new Vector3(0,1,0), box), 0);
  assert.equal(boxDistance(new Vector3(4,5,0), box), 5);
});

test("body overlap requires two outward faces and excludes grazing skin", () => {
  const point = x => new Vector3(x, 0, 0);
  const group = points => ({ points, box: new Box3().setFromPoints(points) });
  const source = group([point(0), point(0.9995), point(1.1)]);
  const face = x => [new Vector3(x, -1, -1), new Vector3(x, 1, -1), new Vector3(x, 0, 1)];
  const faces = [face(-1).reverse(), face(1)];
  const target = { ...group(faces.flat()), faces };
  assert.equal(insideCount(source, target), 1);
  faces[1].reverse();
  assert.equal(insideCount(source, target), 0);
  faces.pop();
  assert.equal(insideCount(source, target), 0);
});
