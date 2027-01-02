// Print the measurements on this page: node docs/motion-audit/dumbbell-end-hold/measure.mjs [dist/mock]
// Run from the repository root after the build. Every key, frame and half frame, in mm.
import { readFileSync } from "node:fs";
import { Vector3 } from "../../../viewer/node_modules/three/build/three.module.js";
import { scan } from "../../../scripts/audit/arm-depth.mjs";
import { freeWeightReader } from "../../../scripts/audit/equipment.mjs";
import { loadClip, skinReader } from "../../../scripts/audit/geometry.mjs";
import { timeline } from "../../../scripts/audit/scan.mjs";
import { convex, dumbbellIntersection } from "../../../scripts/audit/solids.mjs";

const id = "alternating-loaded-hip-hinges", src = process.argv[2] ?? "dist";
const entry = JSON.parse(readFileSync(src + "/motions/manifest.json")).motions.find(m => m.id === id);
// loadClip reads from dist/, so point it at the other build.
if (src !== "dist") entry.glb = "../" + src + "/" + entry.glb;
const times = timeline(entry).map(([t]) => t);
const clip = await loadClip(entry), skin = skinReader(clip.mesh);
const readWeights = freeWeightReader(entry, clip), crosses = dumbbellIntersection(clip.mesh, skin);
const range = {}, crossed = new Set();
const note = (key, value) => {
  const r = range[key] ??= [Infinity, -Infinity];
  r[0] = Math.min(r[0], value);
  r[1] = Math.max(r[1], value);
};
const palm = side => skin.vertices.filter(v => v.group === skin.groups["hand_" + side] && /^(hand|palm)_/.test(v.bone)).map(v => v.p);
const palms = { L: palm("L"), R: palm("R") };
const joint = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
for (const t of times) {
  clip.action.time = t;
  clip.mixer.update(0);
  clip.scene.updateMatrixWorld(true);
  skin.read();
  const [{ pieces }] = readWeights(), shapes = pieces.map(convex);
  const gap = points => 1000 * Math.min(...shapes.map(shape => shape.distance(points)));
  for (const side of ["L", "R"]) {
    note("Palm to dumbbell, " + side, gap(palms[side]));
    note("Hand to dumbbell, " + side, gap(skin.groups["hand_" + side].points));
    note("Elbow outside the wrist, " + side, 1000 * Math.abs(joint("forearm_" + side).x - joint("hand_" + side).x));
  }
  note("Dumbbell to chest", gap(skin.groups.trunk.points));
  note("Dumbbell to head and neck", gap(skin.groups.head.points));
  note("Dumbbell to thighs", gap(skin.groups.sit_bones.points));
  const axis = new Vector3(1, 0, 0).transformDirection(pieces[0].matrixWorld);
  note("Handle off level, degrees", Math.abs(Math.asin(axis.y)) * 180 / Math.PI);
  note("Handle off the shoulder line, degrees", axis.angleTo(joint("upper_arm_L").sub(joint("upper_arm_R")).normalize()) * 180 / Math.PI);
  if (crosses(shapes) !== null) crossed.add(t);
}
const depth = await scan(entry, { distalTrunk: true, midArm: true, times });
console.log(src + ", " + times.length + " poses");
for (const [key, [least, most]] of Object.entries(range)) console.log("| " + key + " | " + least.toFixed(1) + " | " + most.toFixed(1) + " |");
console.log("Poses where the dumbbell cuts through skin: " + crossed.size);
console.log("Deepest hand or arm inside the body: " + depth.mm.toFixed(1) + " mm" + (depth.source ? ", " + depth.source + " in " + depth.target + " at " + depth.t + " s" : ""));
