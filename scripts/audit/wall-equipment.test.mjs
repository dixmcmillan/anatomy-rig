import assert from "node:assert/strict";
import test from "node:test";
import { scanMotion } from "./scan.mjs";

function supported({ id, columns, trace }, name, surface = 0) {
  const i = columns.indexOf(name);
  for (const row of trace)
    assert.ok(Math.abs(row[i] - surface) < 4, `${id} ${name} at ${row[0]} s: ${row[i]} mm`);
}

test("both elbows and hands glide along the wall without sinking through it", async () => {
  const { peaks } = await scanMotion("wall-angels");
  for (const part of ["elbow_L", "elbow_R", "hand_L", "hand_R"])
    assert.ok(peaks["surface:back_wall/" + part].value < 2, part);
  assert.ok((peaks["box:back_wall"]?.value ?? 0) < 2);
});

test("wall bridge lifts the hips with both feet and the back supported", async () => {
  const clip = await scanMotion("wall-bridge");
  for (const part of ["foot_L", "foot_R", "trunk", "hand_L", "hand_R"]) supported(clip, part);
  const hips = clip.trace.map(row => row[clip.columns.indexOf("sit_bones")]);
  assert.ok(Math.max(...hips) - hips[0] > 100);
  assert.ok((clip.peaks["box:wall"]?.value ?? 0) < 2);
});

test("the loaded wall sit and band reach keep both feet down and hands clear of knees", async () => {
  for (const id of ["sumo-wall-sit-hip-thrust", "band-cross-body-to-overhead"]) {
    const clip = await scanMotion(id);
    for (const foot of ["foot_L", "foot_R"]) supported(clip, foot);
    assert.deepEqual(clip.events.filter(e => ["body", "grip", "slide"].includes(e.kind)), [], id);
    assert.ok((clip.peaks["box:wall"]?.value ?? 0) < 2, id);
  }
});

test("the wall march keeps its high knee drive without a sudden speed change", async () => {
  const { events, columns, trace } = await scanMotion("alternating-wall-march");
  for (const foot of ["foot_L", "foot_R"])
    assert.ok(trace.some(row => row[columns.indexOf(foot)] > 300), foot);
  assert.deepEqual(events.filter(e => ["jump", "velocity", "support", "slide"].includes(e.kind)), []);
});

test("the rear palm stays on the bench as the free hand clears the knee", async () => {
  const clip = await scanMotion("bench-thoracic-rotation-pails-rails");
  for (const part of ["hand_R", "sit_bones"]) supported(clip, part, 440);
  assert.ok(clip.peaks["surface:bench/hand_R"].value < 2);
  assert.deepEqual(clip.events.filter(e => e.kind === "body"), []);
});

test("both hands keep their place on the dowel through the paddle and assisted lift", async () => {
  for (const id of ["half-kneeling-dowel-paddle", "standing-assisted-dowel-flexion"]) {
    const clip = await scanMotion(id);
    for (const side of ["L", "R"]) {
      assert.ok(clip.peaks["axial:dowel0/hand_" + side].value < 4, id + " " + side);
      assert.ok(clip.peaks["grip:dowel0/hand_" + side].value < 2, id + " " + side);
    }
    if (id === "half-kneeling-dowel-paddle") supported(clip, "shin_R", 18.85);
  }
});
