// Render the sheets on this page. Run from the repository root after the
// build, `npm run build:lib` and the draft clips. Name sheets to limit it:
//   node docs/research/apparatus-next/sheets.mjs [bench-options ...]
import { readFileSync, writeFileSync } from "node:fs";
import { openRenderer } from "./render.mjs";

const cross = (names, rows, tile) => rows.map(row => ({ name: row.name, detail: row.detail, tiles: names.map(n => ({ ...tile, ...row.tile, ...n })) }));
const motion = id => JSON.parse(readFileSync("motions/" + id + ".json"));

// Every clip where a block or roller holds up part of the body in place of a
// towel, pillow, pad or bolster. `say` is what it stands in for.
const standIns = {
  "Under the knee, calf or thigh: a bolster": [
    ["short-arc-knee-extension", 0, [-2.1, 0.55, 0.5, -0.1, 0.12, 0.45]],
    ["banded-ankle-plantarflexion", 0, [-1.6, 0.6, 1.1, -0.1, 0.15, 0.75]],
    ["seated-long-axis-hip-traction-with-ankle-pumps", 0, [-1.5, 0.7, 1.3, -0.1, 0.15, 0.6]],
    ["side-lying-open-book", 0, [0.5, 1.1, 2.1, 0, 0.15, 0.3]],
    ["foam-roller-banded-hip-traction", 0, [-2, 0.7, 1.1, -0.15, 0.15, 0.4]],
  ],
  "Under a knee on the floor: a pad": [
    ["half-kneeling-dowel-paddle", 0, [-1.3, 0.5, 0.9, -0.2, 0.2, -0.1]],
    ["half-kneeling-landmine-press", 0, [-1.3, 0.5, 0.9, -0.2, 0.2, -0.1]],
    ["kneeling-dowel-shoulder-stretch", 0, [-1.3, 0.5, 0.9, -0.2, 0.2, -0.1]],
    ["bench-shoulder-flexion-pails-rails", 0, [-1.9, 0.8, 1, 0, 0.25, 0.1]],
  ],
  "Under the toe: a folded band or towel": [["standing-hallux-press", 0.5, [-0.75, 0.3, 0.55, -0.14, 0.05, 0.12]]],
  "Under the forehead: a folded towel": ["prone-abduction-hover", "prone-bilateral-swimmer", "prone-block-swimmer", "prone-chest-lift",
    "prone-femoral-nerve-glide", "prone-i-raise", "prone-press-up", "prone-shoulder-abduction-pails", "prone-shoulder-er-lift-off",
    "prone-t-raise", "prone-triceps-pulse-extension", "prone-w-raise", "prone-y-raise"].map(id => [id, 0, [-0.9, 0.55, 1.5, -0.03, 0.08, 0.68]]),
  "Under the head: a pillow": [...["pilates-side-kick-front-and-back", "side-lying-adduction-extension", "side-lying-bent-knee-abduction",
    "side-lying-clamshell", "side-lying-external-rotation", "side-lying-hip-capsular-car", "side-lying-hip-internal-rotation",
    "side-lying-hip-ir-isometric", "side-lying-lateral-leg-raise", "side-lying-open-book", "side-lying-sciatic-knee-glide",
    "side-lying-shoulder-clock", "side-supported-hip-extension-adduction", "side-supported-hip-flexion",
    "sleeper-shoulder-ir-pails-rails"].map(id => [id, 0, [-0.85, 0.5, 1.15, -0.55, 0.12, 0]]),
    ["floor-press-hover-abduction", 0, [1.1, 0.45, -1.1, 0, 0.12, -0.6]]],
};

const benchRows = view => cross([
  { hide: ["apparatus:seat", "apparatus:backrest"] },
  {},
  { mock: "bench-hinged", hide: ["apparatus:seat", "apparatus:backrest"] },
  { clip: "incline-dumbbell-press-knees-up-draft", mock: "bench-tilted-seat" },
], [[0, "Start"], [0.9, "Middle"], [1.8, "End"]].map(([t, name]) => ({ name, detail: t + " s", tile: { t } })),
{ src: "mock", clip: "incline-dumbbell-press-draft", view });

const cableRows = view => cross([
  { hide: "all" }, {},
  ...["column", "station", "wall"].map(o => ({ hide: "all", mock: "cable-" + o })),
], [[0, "Start"], [1, "Middle"], [2, "End"]].map(([t, name]) => ({ name, detail: t + " s", tile: { t } })),
{ clip: "half-kneeling-anti-rotation-row", view });

const kneeRows = view => cross([
  { hide: "all" }, {},
  ...["round", "half", "wedge"].map(o => ({ hide: "all", mock: "bolster-" + o })),
], [[0, "Start"], [1, "Middle"], [2, "Hold"]].map(([t, name]) => ({ name, detail: t + " s", tile: { t } })),
{ clip: "short-arc-knee-extension", view });

const squatRows = view => cross([
  { hide: "all" }, {}, { hide: "all", mock: "wedge-pair" }, { hide: "all", mock: "wedge-heel" },
], [[0, "Top"], [1, "Middle"], [2, "Bottom"]].map(([t, name]) => ({ name, detail: t + " s", tile: { t } })),
{ clip: "slant-board-squat", view });

const chairRows = view => cross([
  { hide: "all" }, {},
  { mock: "hip-separate" }, { mock: "hip-long", hide: ["apparatus:thigh_pad"] },
], [[0, "Setup"], [1.7, "Hold"], [2.9, "Return"]].map(([t, name]) => ({ name, detail: t + " s", tile: { t } })),
{ clip: "incline-roman-chair-side-bend", view });

const sheets = {
  "bench-now": { columns: ["Flat, 0°", "Shipped incline, 20°", "Draft incline, 30°"],
    rows: ["Start", "End"].map((name, i) => ({ name, tiles: [
      { clip: "dumbbell-bench-press", t: [0, 1.8][i] },
      { clip: "incline-barbell-bench-press", t: [0, 2.2][i], hide: ["apparatus:rack"] },
      { src: "mock", clip: "incline-dumbbell-press-draft", t: [0, 1.8][i] },
    ].map(t => ({ ...t, view: [-2.5, 1.05, -0.35, 0, 0.55, -0.35] })) })) },
  "bench-looks": { size: [300, 270], columns: ["Before: welded post", "B  Hinge, long strut", "B2  Seat post, high strut, thin pads", "B3  High rail, short strut"],
    rows: [["incline-barbell-bench-press", 20, ["apparatus:rack", "prop:barbell"]], ["incline-dumbbell-bench-press", 30, []], ["incline-press-45-draft", 45, []]].flatMap(([clip, angle, off]) =>
      [["side", [-2.5, 0.75, -0.45, 0, 0.5, -0.45]], ["three-quarter", [-1.75, 1.15, 1.45, 0, 0.42, -0.4]], ["front", [0, 0.8, 2.7, 0, 0.5, -0.3]]].map(([name, view]) => ({
        name: angle + "°", detail: name, tiles: ["bench-welded", "bench-b", "bench-b-upright", "bench-b-high"].map(mock => ({
          clip, t: 1.8, view, mock, src: angle === 45 ? "mock" : "dist", hide: ["apparatus:seat", "apparatus:backrest", ...off] })) }))) },
  "bench-options": { columns: ["Equipment off", "A  Existing parts, fixed post", "B  Hinged back, strut", "C  Hinged back, tilted seat"],
    rows: [...benchRows([-2.4, 0.95, -0.4, 0, 0.55, -0.5]), ...benchRows([-1.75, 1.3, 1.35, 0, 0.5, -0.5])] },
  "bench-range": { columns: ["0°", "20°", "30°", "45°", "75°"],
    rows: [{ name: "B", detail: "alone", tiles: [0, 20, 30, 45, 75].map(a => ({ clip: "dumbbell-bench-press", t: 0, hide: "all", figure: false,
      mock: "bench-at-" + a, view: [-2.2, 1.15, 0.5, 0, 0.5, -0.65] })) }] },
  "cable-options": { columns: ["Equipment off", "Band and pole today", "A  Slim column", "B  Two-post station", "C  Wall unit"],
    rows: [...cableRows([-4.3, 1.3, 0.55, -0.3, 0.82, 0.55]), ...cableRows([2.9, 1.7, 3.5, -0.25, 0.85, 0.55])] },
  "bolster-options": { columns: ["Equipment off", "Block today", "A  Round bolster", "B  Half-round bolster", "C  Knee wedge"],
    rows: [...kneeRows([-1.75, 0.35, 0.42, -0.1, 0.14, 0.42]), ...kneeRows([-1.25, 0.75, 1.35, -0.1, 0.1, 0.42])] },
  "heel-wedge-options": { columns: ["Equipment off", "Slant board today", "A  One wedge per foot", "B  Heel-only wedge"],
    rows: [...squatRows([-1.5, 0.35, 0.35, 0, 0.3, 0.1]), ...squatRows([-1.1, 0.95, 1.5, 0, 0.3, 0.08])] },
  "head-support-options": { columns: ["Equipment off", "Blocks today", "Towel or pillow"], rows: [
    { name: "Face down", tiles: [{ hide: "all" }, { plain: true }, { hide: "all", mock: "head-towel" }].map(t => ({ clip: "prone-y-raise", t: 0, view: [-0.85, 0.4, 1.45, -0.03, 0.08, 0.68], ...t })) },
    { name: "Side", detail: "lying", tiles: [{ hide: "all" }, {}, { hide: "all", mock: "head-pillow" }].map(t => ({ clip: "side-lying-clamshell", t: 0, view: [-0.85, 0.5, 1.1, -0.5, 0.15, 0], ...t })) }] },
  "towel-looks": { columns: ["Block before", "A  Flat, three layers", "B  Soft, folded twice", "C  Rolled edge"],
    rows: [["Close", "side", [-0.42, 0.1, 0.8, 0, 0.045, 0.765]], ["Close", "front corner", [-0.3, 0.17, 1.13, 0, 0.035, 0.775]],
      ["Close", "far corner", [0.3, 0.17, 1.13, 0, 0.035, 0.775]], ["Three", "quarter", [-0.85, 0.4, 1.45, -0.03, 0.08, 0.68]]]
      .map(([name, detail, view]) => ({ name, detail, tiles: [{ plain: true }, ...["flat", "soft", "rolled"].map(look => ({ hide: "all", mock: "towel-" + look }))]
        .map(t => ({ clip: "prone-i-raise", t: 0, view, ...t })) })) },
  "towel-before-after": { left: 0, size: [270, 250], columns: Array.from({ length: 6 }, (_, i) => i % 2 ? "After" : "Before"),
    rows: Array.from({ length: 5 }, (_, r) => ({ tiles: standIns["Under the forehead: a folded towel"].slice(3 * r, 3 * r + 3)
      .flatMap(([clip]) => [true, false].map(plain => ({ clip, t: 0, plain, view: [-0.5, 0.26, 1.28, -0.01, 0.06, 0.75], note: plain ? clip : "" }))) })) },
  "hip-pad-options": { columns: ["Equipment off", "A  No hip pad (today)", "B  Separate hip pad", "C  One longer pad"],
    rows: [...chairRows([0, 0.95, 2.7, 0.05, 0.72, 0]), ...chairRows([-1.7, 1.15, 1.9, 0.05, 0.68, 0])] },
};
// Built equipment: each pose with the equipment off, then on, from the same camera.
const built = (clip, times, views, last = []) => ({ size: [300, 300], left: 100,
  columns: times.flatMap(([t, name]) => [name + ", off", name + ", " + t + " s"]),
  rows: [...views.map(([name, detail, view]) => ({ name, detail, tiles: times.flatMap(([t]) => [{ hide: "all" }, {}].map(tile => ({ clip, t, view, ...tile }))) })), ...last] });
const cableTimes = [[0, "Start"], [1, "Middle"], [2, "Hold"]];
const cableViews = [["Side", "", [-4.1, 1.25, 0.6, -0.3, 0.8, 0.6]], ["Behind", "", [2.3, 1.6, -2.3, -0.3, 0.8, 0.6]], ["Handle", "and pulley", [-1.95, 1.2, -0.2, -0.4, 0.82, 0.68]]];
sheets["cable-built"] = built("half-kneeling-anti-rotation-cable-row", cableTimes, cableViews, [{ heading: "The same clip in viewers up to 0.9.0: a wall, a pole and a band",
  tiles: cableTimes.flatMap(([t]) => cableViews.slice(0, 2).map(([, , view]) => ({ clip: "half-kneeling-anti-rotation-cable-row", t, view, plain: true }))) }]);
sheets["upright-built"] = built("seated-dumbbell-shoulder-press", [[0, "Bottom"], [0.8, "Middle"], [1.6, "Top"]],
  [["Side", "", "side_right"], ["Three", "quarter", "three_quarter"], ["Front", "", "front"], ["Behind", "", [1.9, 1.5, -2.6, 0, 0.8, -0.1]]]);

// Stand-ins: one tile per clip, grouped, six to a row.
const grouped = [];
for (const [say, clips] of Object.entries(standIns)) {
  for (let i = 0; i < clips.length; i += 6) grouped.push({ heading: i ? undefined : say + " (" + clips.length + ")",
    tiles: clips.slice(i, i + 6).map(([clip, at, view]) => ({ clip, t: at * motion(clip).duration_s, plain: true, view, note: clip })) });
}
sheets["stand-ins"] = { rows: grouped, left: 0, size: [300, 230] };

const wanted = process.argv.slice(2);
for (const [name, { size = [330, 330], ...sheet }] of Object.entries(sheets)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const renderer = await openRenderer(...size);
  try {
    writeFileSync(new URL(name + ".jpg", import.meta.url), await renderer.sheet(sheet));
    console.log(name);
  } finally { await renderer.close(); }
}
