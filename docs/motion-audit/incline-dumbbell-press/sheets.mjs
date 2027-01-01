// Render the review sheet on this page. Run from the repository root after the build.
import { writeFileSync } from "node:fs";
import { openRenderer } from "../../research/apparatus-next/render.mjs";

const clip = "incline-dumbbell-bench-press";
const views = [[-3, 0.72, -0.35, 0, 0.66, -0.35], [0, 0.85, 3, 0, 0.66, -0.3], [-1.9, 1.35, 2.1, 0, 0.62, -0.3], [-1, 1.05, 0.75, 0, 0.75, -0.55]];
const r = await openRenderer(400, 380);
writeFileSync(new URL("poses.jpg", import.meta.url), await r.sheet({
  columns: ["Side", "Front", "Three-quarter", "Close"],
  rows: [[0, "Start"], [1.2, "Halfway"], [1.8, "Bottom"], [3.4, "Top"]].map(([t, name]) =>
    ({ name, detail: t + " s", tiles: views.map(view => ({ clip, t, view })) })) }));
await r.close();
