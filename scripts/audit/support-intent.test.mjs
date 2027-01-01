import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { measureSupports, reviewedSupports } from "./support-intent.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

for (const id of [
  "adductor-twist-squat", "banded-twist-squat", "balancing-hip-dip",
  "hip-flexion-twist-bridge", "single-hip-step-bridge",
  "side-supported-hip-extension-adduction", "side-supported-hip-flexion",
  "side-lying-adduction-extension", "lumbar-roll-up",
]) {
  test(id + " keeps the intended support through the action and return", async () => {
    const entry = entries.find(m => m.id === id);
    const rows = reviewedSupports(id, entry.duration_s);
    const keys = new Map();
    let previousFoot;
    const phase = t => entry.phases.find(p => p.t === t);
    await measureSupports(entry, rows, (t, skin, scene) => {
      const bone = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      if (id === "side-lying-adduction-extension") {
        const hip = bone("thigh_L"), knee = bone("shin_L");
        assert.ok(hip.y - bone("thigh_R").y > 0.22, "hips stacked at " + t);
        assert.ok(knee.sub(hip).angleTo(bone("hindfoot_L").sub(bone("shin_L"))) < 0.15,
          "long top leg at " + t);
      }
      if (id === "lumbar-roll-up") {
        assert.ok(Math.abs(skin.groups.trunk.low) < 0.004, "back at " + t);
        assert.ok(Math.abs(skin.groups.head.low) < 0.002, "head at " + t);
        const foot = skin.groups.foot_L.low;
        assert.ok(Math.abs(foot - skin.groups.foot_R.low) < 0.001, "feet together at " + t);
        if (previousFoot !== undefined) {
          const step = foot - previousFoot;
          assert.ok(t <= 1.4 ? step >= -0.0001 : step <= 0.0001, "smooth lift and return at " + t);
        }
        if (t >= 1.4 && t <= 2) assert.ok(foot > 0.28, "curl at " + t);
        previousFoot = foot;
      }
      if (id === "hip-flexion-twist-bridge")
        assert.ok(Math.abs(skin.groups.trunk.low) < 0.006, "back at " + t);
      if (id.startsWith("side-supported-"))
        assert.ok(Math.abs(skin.groups.arm_R.low) < 0.003, "lower arm at " + t);
      if (!phase(t)) return;
      keys.set(t, {
        pelvis: bone("pelvis"), left: bone("shin_L"), right: bone("shin_R"),
        footL: skin.groups.foot_L.low, footR: skin.groups.foot_R.low,
        hipBias: bone("thigh_L").y - bone("thigh_R").y,
        hipL: bone("thigh_L"),
      });
    });
    assert.ok(rows.length);
    for (const row of rows) {
      assert.ok(!row.unknown, row.part + " outside the support");
      for (const { t, mm } of row.samples)
        assert.ok(Math.abs(mm) < 3, row.part + " at " + t + " s: " + mm + " mm");
      if (row.end > row.start)
        assert.ok(row.travel?.slide < 15, row.part + " patch travel: " + row.travel?.slide);
    }
    // Foot contact alone could also pass with no dip, twist or leg lift.
    if (id.endsWith("twist-squat")) {
      const start = keys.get(0);
      for (const [onset, t, sign] of [[0, 1.7, -1], [3.1, 4.8, 1]]) {
        const { pelvis, left, right } = keys.get(t);
        assert.ok(sign * pelvis.x > 0.07 && start.pelvis.y - pelvis.y > 0.18);
        assert.ok(left.x - right.x > start.left.x - start.right.x + 0.08);
        assert.match(phase(onset).cue, sign < 0 ? /right foot/ : /left foot/);
        assert.equal(phase(t).label, "Rise");
      }
    } else if (id === "balancing-hip-dip") {
      assert.ok(keys.get(1.2).footL > 0.06 && keys.get(3.5).footR > 0.06);
      assert.ok(keys.get(2.3).footR > 0.04 && keys.get(0).footL > 0.04);
      for (const [t, side] of [[0, "R"], [1.9, "L"], [4.2, "R"]])
        assert.ok(phase(t).active_muscles.primary.includes("gluteus_medius_" + side));
    } else if (id === "hip-flexion-twist-bridge") {
      assert.ok(keys.get(2.6).right.x > 0.08 && keys.get(2.6).footR > 0.3);
      assert.ok(keys.get(5.2).pelvis.y - keys.get(4).pelvis.y > 0.14);
      assert.ok(phase(4).active_muscles.primary.includes("hamstrings_R"));
      assert.equal(phase(5.2).label, "Lower");
    } else if (id === "single-hip-step-bridge") {
      assert.ok(keys.get(2.8).hipBias > 0.005);
      assert.ok(keys.get(2.8).pelvis.y - keys.get(1.6).pelvis.y > 0.08);
      assert.ok(phase(0).active_muscles.primary.includes("hamstrings_L"));
      assert.equal(phase(2.8).label, phase(4.4).label);
    } else if (id === "side-lying-adduction-extension") {
      const start = keys.get(0), press = keys.get(1.6);
      assert.ok(press.hipL.z > start.hipL.z + 0.008);
      assert.ok(phase(0).active_muscles.primary.includes("gluteus_maximus_L"));
      assert.deepEqual(entry.phases.map(p => p.label), ["Press and extend", "Hold", "Return", "Press and extend"]);
    } else if (id === "lumbar-roll-up") {
      for (const t of [1.4, 2]) {
        const lift = keys.get(t).pelvis.y - keys.get(0).pelvis.y;
        assert.ok(lift > 0.035 && lift < 0.045, "small pelvic lift at " + t);
      }
      assert.ok(keys.get(1.4).right.z < keys.get(0).right.z - 0.2);
      assert.deepEqual(entry.phases.map(p => p.label), ["Curl", "Hold", "Lower", "Curl"]);
    } else {
      assert.ok(keys.get(2.6).right.y - keys.get(1.2).right.y > 0.07);
      assert.ok(keys.get(2.6).right.distanceTo(keys.get(3.8).right) < 0.001);
      assert.equal(phase(2.6).label, "Hold");
      assert.equal(phase(3.8).label, "Return");
    }
    const [first, last] = [entry.phases[0], entry.phases.at(-1)];
    for (const field of ["label", "cue", "active_muscles"]) assert.deepEqual(last[field], first[field]);
  });
}

test("snap-down lands on the heels after the descent starts", async () => {
  const entry = entries.find(m => m.id === "two-leg-snap-down-to-stick");
  const rows = ["L", "R"].map(side => ({ part: "heel_" + side, surface: "floor", start: 1, end: 3.375 }));
  for (const { samples } of await measureSupports(entry, rows)) {
    assert.ok(samples[0].mm > 25);
    assert.ok(samples.find(p => p.t === 1.125).mm > 15);
    assert.ok(samples.filter(p => p.t >= 1.25).every(p => Math.abs(p.mm) < 3));
  }
});
