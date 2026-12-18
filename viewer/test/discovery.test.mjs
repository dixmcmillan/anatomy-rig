import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createServer } from "vite";

// Load the standalone modules on Node 20 without listening on a port or changing the package exports.
const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { indexMovement, search, muscleKey, muscleLabels } = await vite.ssrLoadModule("/src/discovery.ts");
const { catalog } = await vite.ssrLoadModule("/src/catalog.ts");
const { relationships } = await vite.ssrLoadModule("/src/relationships.ts");
await vite.close();

const dir = new URL("../../motions/", import.meta.url);
const entries = readdirSync(dir).filter(file => file.endsWith(".json")).sort()
  .map(file => indexMovement(JSON.parse(readFileSync(new URL(file, dir)))));
const find = (...args) => search(entries, ...args);
const ids = result => result.results.map(row => row.entry.motion.id);

test("catalog covers the library and every related exercise exists with a return link", () => {
  const known = new Set(entries.map(e => e.motion.id));
  assert.deepEqual(new Set(Object.keys(catalog)), known);
  assert.deepEqual(new Set(relationships.keys()), known);
  const inverse = { Progression: "Regression", Regression: "Progression", Alternative: "Alternative",
    "Build toward": "Prepare with", "Prepare with": "Build toward", Complement: "Complement" };
  for (const [id, connections] of relationships) {
    assert.ok(connections.length && catalog[id].slice(0, 4).every(Boolean), id);
    const seen = new Set();
    for (const { id: to, kind, reason } of connections) {
      assert.ok(to !== id && known.has(to) && reason.trim(), id + " to " + to);
      assert.ok(!seen.has(kind + to), "duplicate " + id + " " + to);
      seen.add(kind + to);
      assert.ok(relationships.get(to).some(r => r.id === id && r.kind === inverse[kind]), id);
    }
  }
  const rig = JSON.parse(readFileSync(new URL("../../schemas/rig-schema.json", import.meta.url)));
  for (const zone of rig.muscle_zones) assert.ok(muscleLabels[muscleKey(zone.id)], zone.id);
});

test("exact names rank first, including both floor and bench entries that share a title", () => {
  for (const title of new Set(entries.map(e => e.motion.name))) {
    const expected = entries.filter(e => e.motion.name === title).map(e => e.motion.id);
    assert.deepEqual(ids(find(title)).slice(0, expected.length), expected, title);
  }
});

test("muscle search groups both sides once and makes secondary matches opt-in", () => {
  const primary = ids(find("glute med"));
  const all = ids(find("gluteus medius", {}, true));
  assert.deepEqual(primary, ids(find("", { muscle: "gluteus_medius" })));
  assert.ok(primary.includes("side-lying-clamshell"));
  assert.ok(!primary.includes("forward-step-down") && all.includes("forward-step-down"));
  assert.equal(all.length, primary.length + find("glute med").supporting);
  assert.equal(all.length, new Set(all).size);
  assert.ok(!ids(find("quads")).includes("side-lying-clamshell"));
});

test("compound filters and method provenance", () => {
  const r = find("FRS hips");
  assert.ok(r.results[0].reason.includes("Tagged FRC"));
  assert.ok(r.results.some(e => e.reason.includes("Related technique")));
  assert.deepEqual(new Set(ids(r)), new Set(ids(find("", { method: "frs", area: "Hip" }))));
  assert.ok(find("FRC").results.every(({entry}) => entry.motion.tags.includes("frc")));
  const pnf = ids(find("PNF"));
  assert.deepEqual(pnf, ids(find("proprioceptive neuromuscular facilitation")));
  assert.deepEqual(pnf, ids(find("", { method: "pnf" })));
  for (const id of ["pnf-arm-d1", "pnf-arm-d2", "pnf-leg-d1", "pnf-leg-d2"]) assert.ok(pnf.includes(id), id);
  assert.ok(!pnf.includes("band-cross-body-to-overhead"));
  const dns = ids(find("DNS"));
  assert.deepEqual(dns, ids(find("dynamic neuromuscular stabilization")));
  assert.deepEqual(dns, ids(find("", { method: "dns" })));
  for (const id of ["oblique-sit-with-reach", "tripod-weight-transfer"]) assert.ok(dns.includes(id), id);
  assert.ok(!dns.includes("supine-to-prone-segmental-roll"));
  assert.deepEqual(ids(find("", { position: "Supine", pattern: "Bridge", difficulty: "foundational",
    goal: "Strength", category: "strength", equipment: "thigh_band", muscle: "gluteus_medius",
  })).sort(), ["banded-glute-bridge", "banded-hip-abduction-bridge"]);
  assert.equal(ids(find("Resistance Band", { equipment: "resistance_band" })).length, entries.filter(e => e.equipment.includes("resistance_band")).length);
});

test("goal, equipment and movement queries stay grounded", () => {
  assert.equal(ids(find("I want to improve my ankle mobility"))[0], "half-kneeling-ankle-rock");
  assert.ok(find("my hips feel tight").results.every(r => r.entry.areas.has("Hip") && r.entry.goals.has("Mobility")));
  assert.equal(ids(find("I struggle to reach overhead")).includes("wall-slide"), true);
  assert.ok(find("improve my squat").guide.choices.every(([, q]) => find(q).results.length));
  const free = find("I need something for my glutes without equipment");
  assert.deepEqual(ids(free), ids(find("glutes", { equipment: "none" })));
  assert.ok(ids(free).includes("glute-bridge") && !ids(free).includes("banded-glute-bridge"));
  assert.ok(free.results.every(r => r.entry.equipment.every(k => ["bodyweight", "floor"].includes(k))));
  assert.equal(ids(find("pushup"))[0], "push-up");
  assert.equal(find("unobtainium").results.length, 0);
});

test("progressions name a specific change and never fall back to generic difficulty", () => {
  const choices = find("What's a natural progression of a glute bridge?");
  assert.deepEqual(ids(choices).sort(), ["banded-glute-bridge", "bridge-march"]);
  assert.ok(choices.results.every(r => r.reason.startsWith("Progression")));
  assert.deepEqual(ids(find("what's easier than a hip airplane?")).sort(),
    ["single-leg-romanian-deadlift", "two-pole-single-leg-hip-opener"]);
  assert.deepEqual(ids(find("regression of bridge march")), ["glute-bridge"]);
  assert.deepEqual(ids(find("harder than a glute bridge without equipment")), ["bridge-march"]);
  assert.equal(find("progression of wrist CARs").results.length, 0);
  assert.ok(find("progression of unknown").guide);
});

test("pain and warning signs never directly produce exercise recommendations", () => {
  for (const query of ["my knee hurts", "My shoulder aches", "back pain", "sore hips", "knee pain doing squats"]) {
    const result = find(query);
    assert.equal(result.guide.safety, true);
    assert.equal(result.results.length, 0);
  }
  for (const query of ["swollen knee", "my chest hurts", "I can't put weight on my knee", "neck pain and numbness"]) {
    const result = find(query);
    assert.equal(result.results.length, 0);
    assert.equal(result.guide.choices, undefined);
  }
  assert.equal(ids(find("going downstairs"))[0], "forward-step-down");
});
