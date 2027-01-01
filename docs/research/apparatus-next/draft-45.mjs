// The library has clips on 20 and 30 degree backs only. This writes a throwaway
// 45 degree one to dist/mock, which Git ignores: the 30 degree dumbbell press
// with the trunk, hips and shoulders turned 15 degrees further. Compile it as
// draft-clip.mjs says.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

mkdirSync("dist/mock/source", { recursive: true });
for (const file of ["base-figure.glb", "muscle-mask.png", "rig-schema.json"]) copyFileSync("dist/" + file, "dist/mock/" + file);
const clip = JSON.parse(readFileSync("motions/incline-dumbbell-bench-press.json"));
clip.id = clip.name = "incline-press-45-draft";
delete clip.teaching;
const [seat, back] = clip.apparatus;
back.slope_deg = 45;
back.size_m = [0.3, 0.6, 0.608];
back.position_m = [0, seat.position_m[1] + 0.164 + 0.3, 0.3767];
for (const { dofs } of clip.keyframes) {
  dofs.pelvis_anterior_tilt += 15;
  for (const s of ["L", "R"]) for (const dof of ["hip_flexion_", "shoulder_flexion_"]) dofs[dof + s] += 15;
}
writeFileSync("dist/mock/source/" + clip.id + ".json", JSON.stringify(clip));
