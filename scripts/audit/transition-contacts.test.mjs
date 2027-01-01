import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { limits, scanMotion, timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

async function sample(id, visit) {
  const entry = entries.find(m => m.id === id);
  const { mesh, action, mixer, scene } = await loadClip(entry);
  const skin = skinReader(mesh);
  const position = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    visit(t, position, skin.groups, entry);
  }
}

test("the hip opener turns smoothly without losing either pole or the stance foot", async () => {
  let elbow, ankle, freeAnkle;
  let maxStep = 0, lift = 0;
  const wrists = {};
  await sample("two-pole-single-leg-hip-opener", (t, position, groups, entry) => {
    const next = position("forearm_R");
    if (elbow) maxStep = Math.max(maxStep, next.distanceTo(elbow));
    elbow = next;
    ankle ??= position("hindfoot_L");
    freeAnkle ??= position("hindfoot_R");
    lift = Math.max(lift, position("hindfoot_R").y - freeAnkle.y);
    assert.ok(position("hindfoot_L").distanceTo(ankle) < 0.001 && Math.abs(groups.foot_L.low) < 0.001);
    for (const side of ["L", "R"]) {
      const wrist = position("hand_" + side);
      wrists[side] ??= wrist;
      assert.ok(wrist.distanceTo(wrists[side]) < 0.001, `${side} wrist at ${t} s`);
      const pole = entry.apparatus.find(a => a.id === (side === "L" ? "pole_left" : "pole_right"));
      const [x, y, z] = pole.position_m;
      assert.ok(groups["hand_" + side].points.some(p =>
        p.y >= z && p.y <= z + pole.size_m[2] && Math.hypot(p.x - x, p.z + y) <= pole.size_m[0] / 2
      ), `${side} grip at ${t} s`);
    }
  });
  assert.ok(maxStep < 0.01, `right elbow step of ${maxStep * 1000} mm`);
  assert.ok(lift > 0.15, "free leg opens with the pelvis");
});

for (const id of ["modified-90-90-liftoff-rollover", "shin-box-switch"]) {
  test(id + " pivots over the seat and keeps the supporting shins down", async () => {
    const knees = {};
    let start;
    await sample(id, (t, position, groups) => {
      const rising = id === "shin-box-switch" && t >= 2.4 && t <= 4.4;
      if (id === "modified-90-90-liftoff-rollover") {
        if (t === 1.6) assert.ok(groups.foot_R.low > 0.08, "right back leg lifts");
        if (t === 6.7) assert.ok(groups.foot_L.low > 0.08, "left back leg lifts");
      } else if (t === 3.4) {
        assert.ok(groups.sit_bones.low > 0.25, "seat rises above the planted shins");
      }
      // Skin on the upper thighs rolls across the floor. Track the pelvis independently.
      if (!rising || t === 2.4 || t === 4.4) {
        const hip = position("pelvis");
        start ??= hip;
        assert.ok(Math.hypot(hip.x - start.x, hip.z - start.z) < 0.001, `pelvis at ${t} s`);
      }
      for (const side of ["L", "R"]) {
        const foot = groups["foot_" + side];
        const opposite = groups[side === "L" ? "shin_R" : "shin_L"];
        assert.equal(insideCount(foot, opposite), 0, `${side} foot inside opposite shin at ${t} s`);
        if (!rising) continue;
        assert.ok(Math.abs(groups["shin_" + side].low) < 0.005, `${side} shin at ${t} s`);
        assert.ok(Math.abs(foot.low) < 0.005, `${side} foot at ${t} s`);
        const knee = position("shin_" + side);
        knees[side] ??= knee;
        assert.ok(Math.hypot(knee.x - knees[side].x, knee.z - knees[side].z) < 0.002,
          `${side} knee moved across the floor at ${t} s`);
      }
    });
    const { peaks, events } = await scanMotion(id);
    assert.deepEqual(events.filter(e => e.kind === "floor"), [], "no floor crossings");
    assert.ok(peaks["support:sit_bones"].value < 15, "seat clearance in mm");
    assert.ok(peaks["velocity:skin"].value < limits.velocity, "half-frame velocity change in mm/s");
  });
}
