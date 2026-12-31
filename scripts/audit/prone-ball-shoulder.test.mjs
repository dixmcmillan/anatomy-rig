import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MathUtils, Quaternion, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { GLTFLoader } from "../../viewer/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../../viewer/dist-lib/index.js";
import { loadClip } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

const id = "prone-ball-shoulder-car";
const read = path => JSON.parse(readFileSync(path));
const entry = read("dist/motions/manifest.json").motions.find(m => m.id === id);

test("the prone shoulder sweep keeps skin speed controlled and the fist off the floor", async () => {
  const { peaks } = await scanMotion(id);
  // The general scan allows much faster drills. This is a slow 30 fps circle.
  assert.ok(peaks["jump:skin"].value < 13, "skin step above 13 mm");
  assert.ok(peaks["velocity:skin"].value < 500, "velocity change above 500 mm/s");
  assert.ok(-peaks["floor:hand_R"].value > 7, "fist clearance below 7 mm");
});

test("the shoulder turns continuously through both overhead passes in Studio and the bake", async () => {
  const motion = read("motions/" + id + ".json");
  const bytes = readFileSync("dist/base-figure.glb");
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
  const { scene } = await new GLTFLoader().parseAsync(buffer, "");
  const solver = new RigSolver(read("dist/rig-schema.json"), scene);
  const anchors = solver.captureAnchors(motion);
  const clip = await loadClip(entry);
  const joints = ["clavicle_R", "scapula_R", "upper_arm_R", "upper_arm_twist_R"];
  const previous = new Map();
  const wrist = root => root.getObjectByName("hand_R").getWorldPosition(new Vector3());
  let last;
  let inward = 0, outward = 0;

  // A frame-only comparison misses the live Euler detour between two baked poses.
  for (const [t, frame] of timeline(entry)) {
    if (frame === null) continue;
    solver.applyMotionAt(motion, anchors, t);
    clip.action.time = t;
    clip.mixer.update(0);
    const hand = wrist(clip.scene);
    assert.ok(hand.distanceTo(wrist(scene)) < 0.001, "wrist divergence at " + t);
    for (const name of joints) {
      const q = clip.scene.getObjectByName(name).quaternion.clone().normalize();
      const live = scene.getObjectByName(name).quaternion.clone().normalize();
      assert.ok(MathUtils.radToDeg(q.angleTo(live)) < 0.3, name + " divergence at " + t);
      if (previous.has(name)) {
        assert.ok(MathUtils.radToDeg(q.angleTo(previous.get(name))) < 1.7, name + " jump at " + t);
      }
      previous.set(name, q);
    }

    // Project the distal arm's small world rotation onto the shoulder-to-elbow
    // axis. Swing alone must not pass for the inward turn and its reversal.
    const shoulder = clip.scene.getObjectByName("upper_arm_R").getWorldPosition(new Vector3());
    const elbow = clip.scene.getObjectByName("forearm_R").getWorldPosition(new Vector3());
    const rotation = clip.scene.getObjectByName("upper_arm_twist_R").getWorldQuaternion(new Quaternion());
    if (last) {
      const delta = rotation.clone().multiply(last.invert());
      const axis = elbow.sub(shoulder).normalize();
      const projection = new Vector3(delta.x, delta.y, delta.z).dot(axis);
      const roll = MathUtils.radToDeg(2 * Math.atan(projection / delta.w));
      if (t >= 5.233 && t <= 6.8) inward += roll;
      if (t >= 15.867 && t <= 17.433) outward += roll;
    }
    if (Math.abs(t - 5.783) < 0.03 || Math.abs(t - 16.883) < 0.03)
      assert.ok(hand.z - shoulder.z > 0.43, "lost overhead reach at " + t);
    last = rotation;
  }
  assert.ok(inward < -40 && outward > 40, "expected at least 40 degrees of roll each way");
});
