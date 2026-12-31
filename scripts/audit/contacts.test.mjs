import assert from "node:assert/strict";
import test from "node:test";
import { scanMotion } from "./scan.mjs";

function bounds({ id, columns, trace }, part, low, high) {
  const i = columns.indexOf(part);
  for (const row of trace) {
    assert.ok(row[i] >= low && row[i] <= high, id + " " + part + " at " + row[0] + " s: " + row[i] + " mm");
  }
}

test("#220 the moving hand clears the instep while the right hand and both feet stay down", async () => {
  const clip = await scanMotion("worlds-greatest-stretch");
  bounds(clip, "hand_L", -1, Infinity);
  for (const part of ["hand_R", "foot_L", "foot_R"]) bounds(clip, part, -4, 4);
  assert.deepEqual(clip.events.filter(e => e.kind === "body" && e.name === "hand_L/foot_L"), []);
});

test("the shin grab releases without a wrist jump or a hand crossing the floor", async () => {
  const clip = await scanMotion("seated-shin-grab-stretch");
  for (const part of ["hand_L", "hand_R"]) bounds(clip, part, -4, Infinity);
  assert.deepEqual(clip.events.filter(e => ["body", "jump", "seam"].includes(e.kind)), []);
});

test("slider feet follow the 12 mm discs through the full rep", async () => {
  const climb = await scanMotion("slider-mountain-climbers");
  for (const side of ["L", "R"]) {
    bounds(climb, "hand_" + side, -3, 3);
    bounds(climb, "foot_" + side, 7, 17);
  }
  const slide = await scanMotion("standing-slider-adduction");
  bounds(slide, "foot_L", -3, 3);
  bounds(slide, "foot_R", 7, 17);
});

for (const id of ["alternating-loaded-hip-hinges", "footwork-toe-articulation"]) {
  test(id + " keeps a contact patch on both feet through the weight transfer", async () => {
    const clip = await scanMotion(id);
    for (const foot of ["foot_L", "foot_R"]) bounds(clip, foot, -4, 5);
  });
}
