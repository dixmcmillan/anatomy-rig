import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { learnSteps } = await vite.ssrLoadModule("/src/learn.ts");
await vite.close();

const steps = (phases, loop = true) => learnSteps({
  loop, duration_s: 3, phases: phases.map(([t, label, cue, best_view]) => ({ t, label, cue, best_view })),
}).map(({ label, cues, start, end, view }) => [label, cues.join(" / "), start, end, ...(view ? [view] : [])]);

test("neighbors with the same label become one step that keeps each cue once", () => {
  assert.deepEqual(steps([[0, "Walk out", "Right foot."], [1, "Walk out", "Right foot."], [1.5, "Walk out", "Left foot.", "front"],
    [2, "Hold", "Pause."], [3, "Walk out", "Right foot."]]), [
    ["Walk out", "Right foot. / Left foot.", 0, 2, "front"],
    ["Hold", "Pause.", 2, 3],
  ]);
});

test("a loop's final keyframe is a step only when its text appears nowhere else", () => {
  const curl = [[0, "Curl", "Bend."], [1, "Lower", "Lower slowly."]];
  assert.deepEqual(steps([...curl, [3, "Curl", "Bend."]]).map(s => s[0]), ["Curl", "Lower"]);
  assert.deepEqual(steps([...curl, [3, "Reset", "Stand tall."]]).at(-1), ["Reset", "Stand tall.", 3, 3]);
  // New text under the previous label joins that step.
  assert.deepEqual(steps([...curl, [3, "Lower", "Stand tall."]]).at(-1), ["Lower", "Lower slowly. / Stand tall.", 1, 3]);
  // Without a loop the final text stays on screen.
  assert.deepEqual(steps([...curl, [3, "Curl", "Bend."]], false).at(-1), ["Curl", "Bend.", 3, 3]);
});
