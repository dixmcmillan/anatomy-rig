import { readFileSync } from "node:fs";
import { Quaternion, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// Remove each bone's bind rotation, then remove the parent's motion. The
// schema composes -X flexion before Z pronation. Transforming Blender +Z
// (glTF +Y) cancels pronation. Project onto the flexion plane because IK
// can also introduce off-axis motion.
export function elbowReader({ bones, boneInverses }, side) {
  const forearm = bones.find(b => b.name === "forearm_" + side);
  function delta(bone) {
    const inverseBind = new Quaternion().setFromRotationMatrix(boneInverses[bones.indexOf(bone)]);
    return () => bone.getWorldQuaternion(new Quaternion()).multiply(inverseBind);
  }
  const upper = delta(forearm.parent), lower = delta(forearm);
  return () => {
    const up = new Vector3(0, 1, 0).applyQuaternion(upper().invert().multiply(lower()));
    return -Math.atan2(up.z, up.y) * 180 / Math.PI;
  };
}

// Screen both arms over the entire clip. An input-to-output difference
// alone is expected when IK moves the hand to a fixed grip.
if (process.argv[1] === import.meta.filename) {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const rows = [];
  for (const entry of motions) {
    if (!entry.apparatus?.length) continue;
    const source = JSON.parse(readFileSync("motions/" + entry.id + ".json"));
    const hands = new Set();
    for (const k of source.keyframes) {
      for (const pin of k.surface_pins ?? source.surface_pins ?? []) {
        const kind = entry.apparatus.find(a => a.id === pin.surface)?.kind;
        if (pin.effector.startsWith("hand_") && (pin.contact === "grip" ||
            (!pin.contact && ["bar", "pole"].includes(kind)))) hands.add(pin.effector);
      }
    }
    if (!hands.size) continue;
    const { mesh, action, mixer, scene } = await loadClip(entry);
    const samples = timeline(entry);
    const arms = ["L", "R"].map(side => ({
      side, read: elbowReader(mesh.skeleton, side), angles: [],
      wrist: scene.getObjectByName("hand_" + side), travel: 0,
    }));
    for (const [t] of samples) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      for (const arm of arms) {
        arm.angles.push(arm.read());
        const point = arm.wrist.getWorldPosition(new Vector3());
        arm.start ??= point;
        arm.travel = Math.max(arm.travel, point.distanceTo(arm.start));
      }
    }
    for (const { side, angles, travel } of arms) {
      const keys = source.keyframes.map(k => k.dofs["elbow_flexion_" + side] ?? 0);
      const peak = Math.max(...angles);
      rows.push({ motion: entry.id, side, grip: hands.has("hand_" + side), samples: samples.length,
        input: Math.min(...keys) + ".." + Math.max(...keys), min: Math.min(...angles).toFixed(2),
        max: peak.toFixed(2), peak_s: samples[angles.indexOf(peak)][0].toFixed(3),
        wrist_mm: (travel * 1000).toFixed(2) });
    }
  }
  console.table(rows);
}
