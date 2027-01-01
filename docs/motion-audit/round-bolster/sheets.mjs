// Render the before and after sheets on this page from the repository root.
// dist/ holds the new clips and dist/mock the same two clips from before this change.
import { writeFileSync } from "node:fs";
import { openRenderer } from "../../research/apparatus-next/render.mjs";

const pages = {
  "short-arc-knee-extension": ["short-arc-knee-extension", [[0, "Start"], [1, "Lifting"], [2, "Hold"]],
    [[-2.3, 0.45, 0.42, -0.1, 0.12, 0.42], [-1, 0.2, 0.4, -0.15, 0.11, 0.4], [-0.75, 0.5, 1.15, -0.15, 0.1, 0.4]]],
  "banded-ankle-plantarflexion": ["banded-ankle-plantarflexion", [[0, "Start"], [1.75, "Pressed"]],
    [[-2.4, 0.8, 0.9, -0.1, 0.3, 0.4], [-1.05, 0.25, 0.75, -0.12, 0.1, 0.75], [-0.8, 0.5, 1.5, -0.12, 0.1, 0.75]]],
};
const r = await openRenderer(380, 300);
for (const [name, [clip, times, tiles]] of Object.entries(pages))
  writeFileSync(new URL(name + ".jpg", import.meta.url), await r.sheet({ columns: ["Side", "Close, side", "Close, from the feet"],
    rows: times.flatMap(([t, name]) => [["dist/mock", "before"], ["dist", "after"]].map(([src, when]) =>
      ({ name, detail: when, tiles: tiles.map(view => ({ clip, t, view, src })) }))) }));
await r.close();
