// Render the before and after stills on this page. Run from the repository root after the build.
// dist/ holds the new clip and dist/mock the same clip from before this change.
import { writeFileSync } from "node:fs";
import { openRenderer } from "../../research/apparatus-next/render.mjs";

const clip = "alternating-loaded-hip-hinges";
// Where the dumbbell is at each moment, so the close views follow it.
const moments = [[0, "Top", [0.07, 1.344, 0.169]], [2.25, "Bottom", [0.07, 0.905, 0.23]], [4.8, "Mid-switch", [0, 1.345, 0.169]]];
const r = await openRenderer(400, 400);
writeFileSync(new URL("before-after.jpg", import.meta.url), await r.sheet({
  columns: ["Front", "Three-quarter", "Right side"],
  rows: moments.flatMap(([t, name]) => [["mock", "before"], ["dist", "after"]].map(([src, when]) =>
    ({ name, detail: t + " s, " + when, tiles: ["front", "three_quarter", "side_right"].map(view => ({ clip, t, view, src })) }))) }));
const close = { "Front": [0, 0.03, 0.62], "Right hand": [-0.5, 0.1, 0.28], "Left hand": [0.5, 0.1, 0.28], "From above": [0, 0.6, 0.12], "From below": [0.05, -0.5, 0.3] };
writeFileSync(new URL("hands.jpg", import.meta.url), await r.sheet({
  columns: Object.keys(close),
  rows: moments.map(([t, name, at]) => ({ name, detail: t + " s",
    tiles: Object.values(close).map(from => ({ clip, t, view: [...from.map((v, i) => v + at[i]), ...at] })) })) }));
await r.close();
