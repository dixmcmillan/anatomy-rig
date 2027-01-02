// Render the before and after sheets on this page. Run from the repository root after the build.
// "Before" tiles read dist/mock: compile the two clips from the parent commit into dist/mock/motions
// and copy base-figure.glb, muscle-mask.png and rig-schema.json from dist/ beside them.
import { writeFileSync } from "node:fs";
import { openRenderer } from "../../research/apparatus-next/render.mjs";

const r = await openRenderer(380, 380);
const save = async (name, sheet) => writeFileSync(new URL(name, import.meta.url), await r.sheet(sheet));
const rows = (clip, views, list) => list.map(([name, detail, t, src]) =>
  ({ name, detail, tiles: views.map(view => ({ clip, t, view, src })) }));

await save("half-kneeling-hamstring-curl.jpg", {
  columns: ["Right side", "Knee from the outside", "Knee from behind, outside", "Knee from behind, inside"],
  rows: rows("half-kneeling-hamstring-curl",
    ["side_right", [-0.8, 0.3, -0.35, -0.05, 0.24, -0.16], [-0.45, 0.45, -0.75, -0.05, 0.22, -0.14], [0.6, 0.35, -0.55, -0.05, 0.22, -0.14]],
    [["Before", "Top, 140°", 1.7, "mock"], ["After", "Top, 118°", 1.7], ["After", "Start, 98°", 0]]) });

await save("bulgarian-split-squat-one-dumbbell.jpg", {
  columns: ["Three-quarter", "Front", "Front-leg side", "Dumbbell and front leg"],
  rows: rows("bulgarian-split-squat-one-dumbbell",
    ["three_quarter", "front", "side_left", [1.3, 0.85, 1.0, 0.25, 0.66, 0.06]],
    [["Before", "Top", 0, "mock"], ["Before", "Bottom", 2, "mock"], ["After", "Top", 0], ["After", "Bottom", 2]]) });
await r.close();
