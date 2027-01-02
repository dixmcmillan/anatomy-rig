import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

for (const id of [
  "wall-sit-hamstring-tuck", "seated-block-calf-raise", "mini-wipers",
  "single-leg-heel-dig-bridge", "supine-hamstring-activation", "knees-up-cross-crunch",
  "heel-dig-with-block", "seated-hip-ir-liftoff", "side-lying-hip-ir-isometric",
]) {
  test(id + " holds the block against both knees throughout the rep", async () => {
    const { checked, unknown, peaks, columns, trace } = await scanMotion(id);
    const block = checked.find(key => key.startsWith("box:yoga_block"))?.split(":")[1];
    assert.ok(block, "missing rigid block");
    assert.deepEqual(unknown.filter(key => key.includes(block)), [], "unmeasured block contact");

    // The maximum signed gap catches a release. The deepest vertex catches
    // a block buried in either leg, even when the other knee stays in contact.
    // The seated lift turns the right thigh about its own length under a block that stays put.
    // The inner knee is narrower across the turned joint, so the block stands up to 8.7 mm off it
    // at the end of the turn. Following the knee would move the block, which the test below forbids.
    for (const side of ["L", "R"]) {
      const gap = peaks[`attachment:${block}/shin_${side}`];
      const limit = id === "seated-hip-ir-liftoff" && side === "R" ? 9.5 : 2;
      assert.ok(gap && gap.value < limit, `${side} knee gap ${gap?.value} mm at ${gap?.t} s`);
    }
    const depth = peaks["box:" + block]?.value ?? 0;
    assert.ok(depth < 2, `block depth ${depth} mm`);

    const heights = part => trace.map(row => row[columns.indexOf(part)]);
    if (id === "seated-hip-ir-liftoff") {
      assert.ok(heights("sit_bones").every(y => Math.abs(y - 440) < 2), "bench support");
      assert.ok(heights("foot_L").every(y => Math.abs(y) < 1), "left sole stays down");
      const foot = heights("foot_R");
      assert.ok(Math.abs(foot[0]) < 1 && Math.abs(foot.at(-1)) < 1, "right foot returns");
      assert.ok(Math.min(...foot) > -3, "right sole sinks less than 3 mm during the transitions");
      for (const [i, [t]] of trace.entries())
        // The lift comes from the turn alone, with the knee down. It was 90 mm with the knee raised 50 mm.
        if (t >= 1.6 && t <= 3.8) assert.ok(foot[i] > 55, `right foot lift at ${t} s`);
    }
    if (id === "side-lying-hip-ir-isometric") {
      for (const [part, limit] of [["arm_R", 3], ["elbow_R", 3], ["foot_R", 5]])
        assert.ok(heights(part).every(y => Math.abs(y) < limit), part + " support");
      assert.equal(peaks["body:hand_R/head"].value, 0, "support hand clears the head");
    }
    if (id === "wall-sit-hamstring-tuck" || id === "seated-block-calf-raise") {
      for (const foot of ["foot_L", "foot_R"])
        assert.ok(heights(foot).every(y => Math.abs(y) < 3), foot + " stays grounded");
      if (id === "seated-block-calf-raise")
        assert.ok(heights("sit_bones").every(y => Math.abs(y - 440) < 2), "bench support");
    }
    const single = id === "single-leg-heel-dig-bridge";
    if (single || id === "supine-hamstring-activation") {
      for (const side of ["L", "R"]) {
        const foot = heights("foot_" + side);
        if (single && side === "R") assert.ok(Math.min(...foot) > 500, "free foot stays raised");
        else assert.ok(foot.every(y => Math.abs(y - 417) < 2), side + " foot stays on the bench");
      }
      const seat = heights("sit_bones");
      assert.ok(Math.max(...seat) - seat[0] > 60, "pelvis rolls up");
    }
  });
}

// The viewer draws the block midway between points 86% of the way along each thigh, squared to the thighs.
// The block used to ride up 23.4 mm and turn 10.9° with the right knee.
test("the seated lift turns the shin out under a block that stays put", async t => {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const entry = motions.find(m => m.id === "seated-hip-ir-liftoff");
  const { scene, action, mixer } = await loadClip(entry);
  const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const seen = { rep: 0, turn: 0, tilt: 0, knee: 0 };
  let rest, unweighted;
  for (const [time] of timeline(entry)) {
    action.time = time;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    const hips = [at("thigh_L"), at("thigh_R")], knees = [at("shin_L"), at("shin_R")];
    const [left, right] = hips.map((hip, i) => hip.clone().lerp(knees[i], 0.86));
    const block = { center: left.clone().add(right).multiplyScalar(0.5), across: left.sub(right).normalize(), knee: knees[1] };
    rest ??= block;
    // The foot unweights in the first 0.4 s and sets down in the last 0.5 s. Between them only the shin turns.
    const turning = time >= 0.4 - 1e-6 && time <= 5.1 + 1e-6;
    if (turning) unweighted ??= block;
    seen.rep = Math.max(seen.rep, block.center.distanceTo(rest.center));
    seen.tilt = Math.max(seen.tilt, block.across.angleTo(rest.across) * 180 / Math.PI);
    if (!turning) continue;
    seen.turn = Math.max(seen.turn, block.center.distanceTo(unweighted.center));
    seen.knee = Math.max(seen.knee, block.knee.distanceTo(unweighted.knee));
  }
  const mm = x => (x * 1000).toFixed(1) + " mm";
  t.diagnostic(`block moves ${mm(seen.rep)} over the rep and ${mm(seen.turn)} during the turn, tilts ${seen.tilt.toFixed(1)}°, right knee moves ${mm(seen.knee)} during the turn`);
  assert.ok(seen.rep < 0.006, "block moves " + mm(seen.rep) + " over the rep");
  assert.ok(seen.turn < 0.0025, "block moves " + mm(seen.turn) + " while the shin turns");
  assert.ok(seen.knee < 0.0025, "right knee moves " + mm(seen.knee) + " while the shin turns");
  assert.ok(seen.tilt < 3, "block tilts " + seen.tilt.toFixed(1) + "°");
});

test("the side-lying foot arcs up without lifting the top knee", async () => {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const entry = motions.find(m => m.id === "side-lying-hip-ir-isometric");
  const { scene, action, mixer } = await loadClip(entry);
  const knee = scene.getObjectByName("shin_L"), ankle = scene.getObjectByName("hindfoot_L");
  let start, height;
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    const position = knee.getWorldPosition(new Vector3());
    const y = ankle.getWorldPosition(new Vector3()).y;
    start ??= position;
    height ??= y;
    assert.ok(position.distanceTo(start) < 0.001, `knee moved at ${t} s`);
    if (t >= 1.4 && t <= 3.8) assert.ok(y - height > 0.21, `ankle lift at ${t} s`);
  }
});
