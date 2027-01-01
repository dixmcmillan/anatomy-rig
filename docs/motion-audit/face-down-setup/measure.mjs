// Height of each part above the floor at every half frame, in mm.
// Lowest and highest reading over the clip. Prototypes live outside motions/.
// node docs/motion-audit/face-down-setup/measure.mjs <id>...
import { readFileSync } from "node:fs";
import { loadClip, skinReader } from "../../../scripts/audit/geometry.mjs";
import { boxDistance } from "../../../scripts/audit/equipment.mjs";
import { timeline } from "../../../scripts/audit/scan.mjs";
import { Box3, Vector3 } from "../../../viewer/node_modules/three/build/three.module.js";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

// Face landmarks come from the head skin in the bind pose, facing +z.
// The nose is its furthest point. The mouth, chin and forehead are bands.
export function partsOf(skin, rest) {
  const all = skin.vertices, at = v => ({ x: rest.getX(v.i), y: rest.getY(v.i), z: rest.getZ(v.i) });
  const head = all.filter(v => v.bone === "head"), mid = head.filter(v => Math.abs(at(v).x) < 0.045);
  const tip = mid.reduce((a, b) => at(b).z > at(a).z ? b : a), y = at(tip).y;
  const band = (lo, hi) => mid.filter(v => at(v).y-y > lo && at(v).y-y < hi && at(v).z > at(tip).z-0.06);
  const bone = re => all.filter(v => re.test(v.bone));
  // Split the trunk and legs by standing height, so the front of the hips
  // counts as pelvis whichever bone moves that skin.
  const between = re => (lo, hi) => bone(re).filter(v => at(v).y > lo && at(v).y < hi);
  const trunk = between(/^(pelvis|thigh|spine|scapula|clavicle)/), leg = between(/^(thigh|patella|shin)/);
  return {
    forehead: band(0.045, 0.11), nose: band(-0.013, 0.02), mouth: band(-0.055, -0.02), chin: band(-0.1, -0.055),
    head, chest: trunk(1.16, 1.46), belly: trunk(0.98, 1.16), pelvis: trunk(0.84, 0.98),
    thigh: leg(0.58, 0.84), knee: leg(0.42, 0.54), shin: leg(0.14, 0.42),
    foot: bone(/foot|^toe/), toes: bone(/^toe/), arms: bone(/^(upper_arm|forearm)/), hands: bone(/^(hand|palm|thumb|index|middle|ring|pinky)/),
  };
}

export async function measure(id) {
  const entry = entries.find(m => m.id === id);
  const { mesh, scene, action, mixer } = await loadClip(entry), skin = skinReader(mesh);
  const parts = partsOf(skin, mesh.geometry.attributes.position);
  const out = Object.fromEntries(Object.keys(parts).map(k => [k, [Infinity, -Infinity]]));
  const support = entry.apparatus?.find(a => a.id === "forehead_support");
  let box, pad = [Infinity, -Infinity];
  if (support) {
    const [x, y, z] = support.position_m, [w, d, h] = support.size_m;
    box = new Box3(new Vector3(x-w/2, z, -y-d/2), new Vector3(x+w/2, z+h, -y+d/2));
  }
  let samples = 0;
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    samples++;
    for (const [k, vs] of Object.entries(parts)) {
      const low = 1000*Math.min(...vs.map(v => v.p.y));
      out[k][0] = Math.min(out[k][0], low);
      out[k][1] = Math.max(out[k][1], low);
    }
    if (box) {
      const gap = 1000*Math.min(...parts.head.map(v => boxDistance(v.p, box)));
      pad = [Math.min(pad[0], gap), Math.max(pad[1], gap)];
    }
  }
  return { id, samples, ...out, ...(box && { headToSupport: pad }) };
}

if (process.argv[1] === import.meta.filename) for (const id of process.argv.slice(2)) {
  const { samples, ...row } = await measure(id);
  console.log(row.id, samples, "poses |", Object.entries(row).filter(([k]) => k !== "id")
    .map(([k, [a, b]]) => `${k} ${a.toFixed(1)}${b-a > 0.1 ? "-" + b.toFixed(1) : ""}`).join(" | "));
}
