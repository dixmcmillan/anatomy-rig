// List every clip whose trunk, hips or thighs rest on a bench, slant board or
// box, with the trunk angle above horizontal at every key and quarter of the rep.
// Writes bench-clips.csv. Run from the repository root after the build.
import { readFileSync, writeFileSync } from "node:fs";
import { Vector3 } from "../../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "../../../scripts/audit/equipment.mjs";
import { loadClip, skinReader } from "../../../scripts/audit/geometry.mjs";
import { convex } from "../../../scripts/audit/solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const rows = [];
for (const entry of motions) {
  const held = entry.apparatus?.map((a, i) => [a, i]).filter(([a]) => ["bench", "slant_board", "box"].includes(a.kind) && !a.id.startsWith("rack_"));
  if (!held?.length) continue;
  const clip = await loadClip(entry), skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const back = skin.vertices.filter(v => /^spine|^scapula/.test(v.bone)).map(v => v.p);
  const seat = skin.vertices.filter(v => /^(pelvis|thigh)/.test(v.bone)).map(v => v.p);
  const angles = [];
  let onBack = Infinity, onSeat = Infinity;
  for (const u of [...new Set([0, 0.25, 0.5, 0.75, 1, ...entry.phases.map(p => p.t / entry.duration_s)])]) {
    clip.action.time = u * entry.duration_s;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const trunk = bone("neck_lower").sub(bone("pelvis"));
    angles.push(Math.round(Math.asin(trunk.y / trunk.length()) * 180 / Math.PI));
    const solids = held.flatMap(([, i]) => viewer.apparatusGroup.children[i].children).filter(m => m.isMesh).map(convex);
    for (const s of solids) {
      onBack = Math.min(onBack, s.distance(back, false, onBack));
      onSeat = Math.min(onSeat, s.distance(seat, false, onSeat));
    }
  }
  if (Math.min(onBack, onSeat) > 0.01) continue;
  const parts = held.map(([a]) => a.kind + (a.slope_deg ? " " + a.slope_deg + "°" : "")).join(" + ");
  const level = Math.max(...angles) < 15;
  const rest = onBack < 0.01 ? onSeat < 0.01 ? "back and hips" : "back only" : "hips or thighs";
  rows.push([entry.id, parts, rest, Math.min(...angles), Math.max(...angles), level ? "lying" : rest === "hips or thighs" ? "sitting" : "back supported"]);
}
writeFileSync(new URL("bench-clips.csv", import.meta.url),
  "clip,parts,rests on,least trunk angle,greatest trunk angle,group\n" + rows.map(r => r.join(",")).join("\n") + "\n");
console.log(rows.length, "clips");
