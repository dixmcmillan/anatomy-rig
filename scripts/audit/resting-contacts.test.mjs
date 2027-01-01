import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { surfaceDistance } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const foot = "(hindfoot|midfoot|forefoot|toe_.*)", knee = "(shin|patella|thigh_twist)";

// Each of these parts hung 6 to 16 mm above the surface it is pinned to.
// Parts are bone patterns. They rest on the floor unless equipment is named.
for (const [id, parts, surface] of [
  ["bench-prayer-stretch", ["(forearm|upper_arm_twist).*_L", "(forearm|upper_arm_twist).*_R"], "bench"],
  ["bear-sit-hip-abduction-pails-rails", ["hindfoot_L", "hindfoot_R", "(pelvis|thigh_[LR])"]],
  ["frog-hip-ir-pails-rails", [knee + "_L", knee + "_R", foot + "_L", foot + "_R"]],
  ["bulgarian-split-squat", [foot + "_R"], "rear_bench"],
  ["bulgarian-split-squat-one-dumbbell", [foot + "_R"], "rear_bench"],
  ["bulgarian-split-squat-two-dumbbells", [foot + "_R"], "rear_bench"],
]) test(id + " rests its pinned parts on their surface", async () => {
  const entry = entries.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const distance = surface ? surfaceDistance(entry.apparatus.find(a => a.id === surface)) : p => p.y;
  const groups = parts.map(name => [name, skin.vertices.filter(v => RegExp(`^${name}$`).test(v.bone)).map(v => v.p)]);
  for (const [name, points] of groups) assert.ok(points.length, "no skin for " + name);
  const elbows = surface === "bench" ? ["L", "R"].map(s => clip.scene.getObjectByName("forearm_" + s)) : [];
  let planted;
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const [name, points] of groups) {
      const mm = 1000 * Math.min(...points.map(distance));
      assert.ok(Math.abs(mm) < 1.2, `${name} is ${mm.toFixed(1)} mm from its surface at ${t} s`);
    }
    // The elbows used to wander 46 mm along the bench as well.
    const now = elbows.map(b => b.getWorldPosition(new Vector3()));
    planted ??= now;
    now.forEach((p, i) => {
      const slid = 1000 * Math.hypot(p.x - planted[i].x, p.z - planted[i].z);
      assert.ok(slid < 4, `elbow slid ${slid.toFixed(1)} mm by ${t} s`);
    });
  }
});
