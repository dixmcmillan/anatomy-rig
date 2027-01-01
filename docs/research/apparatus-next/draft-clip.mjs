// Write two throwaway incline dumbbell presses at 30 degrees to dist/mock,
// which Git ignores. Each is the flat dumbbell press with the trunk raised.
// Flexing the hips and shoulders by the same 30 degrees keeps the thighs and
// arms pointing the same way in the room. The second also lifts the knees by
// 10 degrees to suit a tilted seat. The first carries the existing seat and
// backrest parts set to 30 degrees. Compile both with:
//   blender --background --python-exit-code 1 --python scripts/compile_motion.py -- \
//     --rig dist/base-figure.blend --schema schemas/rig-schema.json \
//     --motions-dir dist/mock/source --out-dir dist/mock/motions
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const source = readFileSync("motions/dumbbell-bench-press.json");
const parts = [
  { id: "seat", kind: "bench", position_m: [0, 0.313, 0], size_m: [0.3, 0.3, 0.3847] },
  { id: "backrest", kind: "slant_board", position_m: [0, 0.836, 0.3767], size_m: [0.3, 0.74, 0.43524], slope_deg: 30 },
];
mkdirSync("dist/mock/source", { recursive: true });
for (const file of ["base-figure.glb", "muscle-mask.png", "rig-schema.json"]) copyFileSync("dist/" + file, "dist/mock/" + file);
for (const [id, knees, apparatus] of [["incline-dumbbell-press-draft", 0, parts], ["incline-dumbbell-press-knees-up-draft", 10, []]]) {
  const clip = { ...JSON.parse(source), id, name: id, apparatus };
  delete clip.teaching;
  for (const { dofs } of clip.keyframes) {
    dofs.pelvis_anterior_tilt += 30;
    for (const s of ["L", "R"]) {
      dofs["hip_flexion_" + s] += 30 + knees;
      dofs["knee_flexion_" + s] += knees;
      dofs["shoulder_flexion_" + s] += 30;
    }
  }
  writeFileSync("dist/mock/source/" + id + ".json", JSON.stringify(clip));
}
