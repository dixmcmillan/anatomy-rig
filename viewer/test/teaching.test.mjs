import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const studio = await vite.ssrLoadModule("/src/studio.ts");
await vite.close();
const rig = JSON.parse(readFileSync(new URL("../../schemas/rig-schema.json", import.meta.url)));
const validator = fileURLToPath(new URL("../../scripts/validate.py", import.meta.url));

const reviewed = {
  id: "test-curl", name: "Test curl", description: "Curl the \"café\" weight.\n\u2028\u0001💪", fps: 30, duration_s: 4, loop: true,
  keyframes: [
    { t: 0, label: "Curl", cue: "Bend.", best_view: "side_right", dofs: { elbow_flexion_R: 0 } },
    { t: 2, label: "Lower", cue: "Lower.", dofs: { elbow_flexion_R: 90 } },
    { t: 4, label: "Curl", cue: "Bend.", best_view: "side_right", dofs: { elbow_flexion_R: 0 } },
  ],
  teaching: {
    status: "reviewed",
    reviewed_hash: "cecffb03",
    goal: "Learn to bend the elbow alone.",
    why: "The arm works when the body stays still.",
    setup: "Stand tall.",
    watch_for: ["The elbow stays still."],
    mistakes: [{ mistake: "The body swings.", fix: "Use a lighter weight." }],
    off_goal: "Swinging trains a different lift.",
    other_side: "Repeat with the left arm.",
    next_step: "Use more weight.",
    deeper: "The biceps also turns the palm up.",
    support: "Sit on a chair.",
    substitutes: ["A full water bottle"],
  },
};

function check(doc) {
  const run = spawnSync("python3", [validator, "--stdin", "test"], { input: studio.serializeMotionDocument(doc), encoding: "utf8" });
  return JSON.parse(run.stdout);
}

test("Studio keeps teaching and best_view, and the review still holds after export", () => {
  const imported = studio.validateImportedMotion(structuredClone(reviewed), rig);
  assert.equal(imported.ok, true);
  const draft = studio.cloneMotionDocument(imported.motion);
  draft.keyframes[1].dofs.elbow_flexion_R = 100;
  const exported = JSON.parse(studio.serializeMotionDocument(draft));
  assert.deepEqual(exported.teaching, reviewed.teaching);
  assert.deepEqual(exported.keyframes.map((k) => k.best_view), ["side_right", undefined, "side_right"]);
  assert.deepEqual(check(draft), { ok: true, errors: [], warnings: [] });

  const fromEntry = studio.entryToMotionDocument({ ...exported, phases: exported.keyframes });
  assert.deepEqual(fromEntry.teaching, reviewed.teaching);
  assert.equal(fromEntry.keyframes[0].best_view, "side_right");

  assert.equal(studio.reopenStaleReview(draft), false);

  draft.keyframes[0].cue = "Bend the elbow.";
  assert.match(check(draft).errors[0], /changed after its review/);
  const stale = studio.validateImportedMotion(JSON.parse(studio.serializeMotionDocument(draft)), rig);
  assert.equal(stale.motion.teaching.status, "draft");
  assert.equal(stale.warnings.length, 1);
  assert.equal(studio.entryToMotionDocument({ ...draft, phases: draft.keyframes }).teaching.status, "draft");
  assert.equal(studio.reopenStaleReview(draft), true);
  assert.equal(check(draft).ok, true);
  assert.equal(imported.motion.teaching.status, "reviewed");
});

test("Studio import rejects bad teaching and views", () => {
  const badTeaching = studio.validateImportedMotion({ ...reviewed, teaching: { status: "done" } }, rig);
  assert.match(badTeaching.errors[0], /teaching\.status/);
  for (const extra of [{ tips: "Go slow." }, { mistakes: [{ mistake: "Swinging.", fix: "Slow down.", why: "Speed." }] }]) {
    const result = studio.validateImportedMotion({ ...reviewed, teaching: { status: "draft", ...extra } }, rig);
    assert.match(result.errors[0], /unknown property/);
  }
  const keyframes = [{ ...reviewed.keyframes[0], best_view: "under" }, ...reviewed.keyframes.slice(1)];
  assert.match(studio.validateImportedMotion({ ...reviewed, keyframes }, rig).errors[0], /best_view/);
});

test("Studio presets and Loop End = Start follow the timing rule", () => {
  for (const preset of ["standing", "plank", "seated_90_90", "bar_hang", "bench_split"]) {
    assert.deepEqual(check(studio.createPresetMotion(preset, new Set())), { ok: true, errors: [], warnings: [] }, preset);
  }
  const doc = studio.cloneMotionDocument(reviewed);
  Object.assign(doc.keyframes[2], { label: "Reset", cue: "Never shown.", best_view: "front", active_muscles: { primary: ["biceps_R"], secondary: [] } });
  const once = studio.cloneMotionDocument({ ...doc, loop: false });
  studio.matchLoopEnd(doc);
  assert.deepEqual(doc.keyframes[2], { ...reviewed.keyframes[2] });
  studio.matchLoopEnd(once);
  assert.equal(once.keyframes[2].cue, "Never shown.");
  assert.deepEqual(once.keyframes[2].active_muscles.primary, ["biceps_R"]);
});
