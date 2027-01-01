import assert from "node:assert/strict";
import test from "node:test";
import { scanMotion } from "./scan.mjs";

test("both shins settle on the floor or on top of the thin knee pad", async () => {
  for (const [id, surface] of [["cat-cow", 0], ["bench-shoulder-flexion-pails-rails", 18]]) {
    const { columns, trace } = await scanMotion(id);
    for (const side of ["L", "R"]) {
      const i = columns.indexOf("shin_" + side);
      assert.ok(trace.every(row => Math.abs(row[i] - surface) < 5), id + " " + side);
    }
  }
});

test("a block under the hand leaves the knees down during lift-off and return", async () => {
  const { columns, trace } = await scanMotion("kneeling-overhead-lift-off");
  for (const name of ["hand_L", "shin_L", "shin_R"]) {
    const i = columns.indexOf(name);
    assert.ok(trace.every(row => Math.abs(row[i]) < 5), name);
  }
  const hand = trace.map(row => row[columns.indexOf("hand_R")]);
  assert.ok(Math.min(...hand) >= 157 && Math.max(...hand) > 240);
  for (const height of [hand[0], hand.at(-1)]) assert.ok(Math.abs(height - 160) < 3);
});

test("the sweep starts toes down and lifts independently of the supporting knee", async () => {
  const { columns, trace } = await scanMotion("quadruped-hip-sweep");
  const knee = columns.indexOf("shin_L");
  const foot = trace.map(row => row[columns.indexOf("foot_R")]);
  assert.ok(trace.every(row => Math.abs(row[knee]) < 5));
  assert.ok(Math.abs(foot[0]) < 4 && Math.abs(foot.at(-1)) < 4);
  assert.ok(Math.min(...foot) >= -4 && Math.max(...foot) > 200);
});

test("the loaded bird dog clears the floor with the dumbbell and moving leg", async () => {
  const { events } = await scanMotion("loaded-bird-dog");
  assert.deepEqual(events.filter(e => ["floor", "equipmentFloor", "support"].includes(e.kind)), []);
});

// The knee used to rise 64 mm, drop back to 2 mm off the floor, then lift again.
test("the loaded bird dog keeps its moving knee clear of the floor between the tuck and the reach", async () => {
  const { trace, columns } = await scanMotion("loaded-bird-dog");
  const knee = columns.indexOf("shin_L");
  const lifted = trace.filter(([t]) => t >= 0.7 && t <= 5.6);
  assert.ok(lifted.length > 100);
  for (const row of lifted) assert.ok(row[knee] > 20, `${row[knee]} mm at ${row[0]} s`);
});
