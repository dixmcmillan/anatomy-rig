import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { createMovementFinder, FINDER_FACETS } = await vite.ssrLoadModule("/src/finder.ts");
const { indexMovement, isPrototype, search } = await vite.ssrLoadModule("/src/discovery.ts");
await vite.close();

const dir = new URL("../../motions/", import.meta.url);
const motions = readdirSync(dir).filter(file => file.endsWith(".json")).sort()
  .map(file => JSON.parse(readFileSync(new URL(file, dir))));
const finder = createMovementFinder(motions);
const best = (request, limit) => finder.bestMatches(request, limit);
const ids = rows => rows.map(row => row.motion.id);
const reasonFor = (rows, id) => rows.find(row => row.motion.id === id)?.reason;

test("an exercise name leads with the clip of that name and says why", () => {
  // [what the host calls it, the clip that should come first, the reason shown]
  const expected = [
    ["Glute Bridge", "glute-bridge", "Exact name match"],
    ["Bodyweight Squat", "bodyweight-squat", "Exact name match"],
    ["Push-ups", "push-up", "Exact name match"],
    ["Bulgarian split squat", "bulgarian-split-squat", "Exact name match"],
    ["Farmer Carry", "farmers-walk", "Exact name match"],
    ["Chin-Up", "pull-up", "Exact name match"],
    ["Goblet Squat", "kettlebell-goblet-squat", "Closest name match"],
    ["DB RDL", "barbell-romanian-deadlift", "Closest name match"],
    ["Lat Pulldown", "suspension-lat-pull", "Closest name match"],
    ["Hamstring Curl", "half-kneeling-hamstring-curl", "Closest name match"],
    ["Bicep Curl", "eccentric-dumbbell-curl", "Closest name match"],
    ["Pallof press", "standing-single-arm-anti-rotation-press", "Closest name match"],
    ["KB swing", "one-arm-kettlebell-swing", "Closest name match"],
  ];
  for (const [name, id, reason] of expected) {
    const [first] = best(name);
    assert.equal(first?.motion.id, id, name);
    assert.equal(first.reason, reason, name);
    assert.equal(first.confidence, reason.startsWith("Exact") ? "exact" : "close", name);
  }
});

test("the other matches keep the pattern and say how they differ", () => {
  const squat = best("Bodyweight Squat");
  assert.equal(squat.length, 3);
  assert.equal(reasonFor(squat, "mini-squat"), "Same pattern, easier");
  assert.equal(squat.find(row => row.motion.id === "mini-squat").detail, "Shorten the squat while keeping both feet down.");

  const bridge = best("Glute Bridge");
  assert.equal(reasonFor(bridge, "banded-glute-bridge"), "Same pattern, harder");

  const goblet = best("Goblet Squat");
  assert.equal(reasonFor(goblet, "goblet-box-squat"), "Same pattern, with a box");

  const pushUp = best("Push-ups", 4);
  assert.equal(reasonFor(pushUp, "incline-push-up"), "Same pattern, easier");
  assert.equal(reasonFor(pushUp, "double-push-up"), "Same pattern, harder");

  // The area a clip loads most is named when it is not the first match's.
  assert.equal(reasonFor(best("Pallof press", 4), "single-arm-floor-press"), "Same pattern, more chest");
  for (const row of [squat, bridge, goblet].flatMap(rows => rows.slice(1))) assert.equal(row.confidence, "related");
});

test("a name the library lacks falls back to its pattern, or admits the match is weak", () => {
  const row = best("Seated Row");
  assert.ok(row.length === 3 && row.every(match => match.reason === "Same pattern: pull"), JSON.stringify(row.map(m => m.reason)));
  assert.equal(row[0].motion.id, "trx-suspension-row");

  const jump = best("Box Jump");
  assert.equal(jump[0].motion.id, "squat-jump-to-stick");
  assert.equal(jump[0].reason, "Same pattern: jump");

  // "Press" alone cannot say which press is meant, and "face" is in no clip name.
  for (const name of ["Leg Press", "Face Pull", "Copenhagen plank"]) {
    const rows = best(name);
    assert.ok(rows.length > 0, name);
    for (const match of rows) {
      assert.equal(match.confidence, "weak", name);
      assert.match(match.reason, /^Shares “\w+” in the name$/, name);
    }
  }
  assert.deepEqual(best("Skull crusher"), []);
  assert.deepEqual(best("   "), []);
});

test("tags and equipment from the host steer the matches", () => {
  const hinted = best({ name: "Leg Press", tags: ["squat", "knee"] }, 2);
  assert.ok(hinted.every(match => match.reason === "Same pattern: squat"), JSON.stringify(hinted.map(m => m.reason)));

  const plain = ids(best("Romanian Deadlift", 4));
  const withDumbbell = ids(best({ name: "Romanian Deadlift", equipment: ["dumbbell"] }, 4));
  assert.equal(plain[0], "barbell-romanian-deadlift");
  assert.equal(withDumbbell[0], "barbell-romanian-deadlift");
  assert.equal(withDumbbell[1], "supported-single-leg-dumbbell-rdl");
  assert.notDeepEqual(plain, withDumbbell);
  assert.equal(best("Goblet Squat", 1).length, 1);
});

test("clips awaiting review stay hidden from matches, search and counts", () => {
  const hidden = motions.filter(isPrototype);
  assert.ok(hidden.length > 0);
  assert.equal(finder.total, motions.length - hidden.length);
  for (const motion of hidden) {
    assert.ok(!ids(best(motion.name, 10)).includes(motion.id), motion.id);
    assert.ok(!ids(finder.search(motion.name).results).includes(motion.id), motion.id);
    assert.equal(finder.summarize(motion.id), undefined);
  }
  assert.equal(finder.search().results.length, finder.total);
});

test("filters list every choice with the number of clips it would show", () => {
  const open = finder.search();
  assert.deepEqual(open.facets.map(facet => facet.key), [...FINDER_FACETS]);
  assert.deepEqual(open.facets.map(facet => facet.label), ["Body area", "Equipment", "Position", "Goal", "Difficulty"]);
  for (const facet of open.facets) {
    assert.ok(facet.options.length > 1, facet.key);
    for (const option of facet.options) {
      assert.equal(finder.search("", { [facet.key]: option.value }).results.length, option.count, `${facet.key} ${option.value}`);
      assert.equal(option.selected, false);
    }
  }
  const option = (search, key, value) => search.facets.find(facet => facet.key === key).options.find(o => o.value === value);
  assert.equal(option(open, "equipment", "none").label, "No equipment");
  // Bodyweight and the floor are not equipment to filter by. "No equipment" covers both.
  assert.deepEqual(open.facets.find(facet => facet.key === "equipment").options.slice(0, 3).map(o => o.value), ["none", "bench", "dumbbell"]);
  assert.equal(option(open, "equipment", "bodyweight"), undefined);
  assert.deepEqual(open.facets.find(facet => facet.key === "difficulty").options.map(o => o.label),
    ["Foundational", "Intermediate", "Advanced"]);

  // Counts follow the text and the other filters, but not the filter's own choice.
  const hip = finder.search("", { area: "Hip" });
  assert.equal(option(hip, "area", "Hip").selected, true);
  assert.equal(option(hip, "area", "Knee").count, option(open, "area", "Knee").count);
  assert.ok(option(hip, "goal", "Mobility").count < option(open, "goal", "Mobility").count);
  assert.equal(finder.search("", { area: "Hip", goal: "Mobility" }).results.length, option(hip, "goal", "Mobility").count);

  const squat = finder.search("squat", { equipment: "dumbbell" });
  assert.ok(squat.results.length > 0 && squat.results.length < finder.search("squat").results.length);
  assert.ok(squat.results.every(row => row.motion.equipment.includes("dumbbell")));
  assert.ok(ids(squat.results).includes("offset-dumbbell-front-squat"));
  assert.equal(option(squat, "difficulty", "foundational").count,
    finder.search("squat", { equipment: "dumbbell", difficulty: "foundational" }).results.length);
  // A choice with nothing left stays listed while it is the one applied.
  const none = finder.search("squat", { position: "Prone" });
  assert.equal(none.results.length, 0);
  assert.deepEqual(option(none, "position", "Prone"), { value: "Prone", label: "Prone", count: 0, selected: true });
});

test("the finder and the viewer's library search agree", () => {
  const index = motions.filter(m => !isPrototype(m)).map(m => indexMovement(m));
  for (const [query, filters] of [["", { area: "Shoulder" }], ["glutes without equipment", {}], ["hinge", { goal: "Strength" }]]) {
    assert.deepEqual(ids(finder.search(query, filters).results),
      search(index, query, filters).results.map(row => row.entry.motion.id), query);
  }
  const guided = finder.search("my knee hurts");
  assert.equal(guided.results.length, 0);
  assert.match(guided.message, /clinician/);
  assert.ok(guided.suggestions.some(choice => choice.query === "squat"));
  assert.deepEqual(finder.summarize("bodyweight-squat"), { area: "Knee", position: "Standing", pattern: "Squat", goal: "Strength" });
});

test("a clip the catalog has not met still gets an area, a goal and equipment from the manifest", () => {
  const fresh = createMovementFinder([{
    id: "new-cable-squat", name: "Cable Squat", description: "", glb: "motions/new-cable-squat.glb", fps: 30,
    duration_s: 4, loop: true, category: "strength", equipment: ["cable"], focus: ["knee"], difficulty: "intermediate",
    tags: [], recommended_views: ["front"], muscles: { primary: [], secondary: [] }, phases: [],
  }]);
  const values = key => fresh.search().facets.find(facet => facet.key === key).options.map(o => o.value);
  assert.deepEqual(values("area"), ["Knee"]);
  assert.deepEqual(values("goal"), ["Strength"]);
  assert.deepEqual(values("equipment"), ["cable"]);
  assert.deepEqual(values("difficulty"), ["intermediate"]);
  assert.deepEqual(values("position"), []);
  assert.equal(fresh.bestMatches("cable squat")[0].reason, "Exact name match");
});

test("the packaged registry entry offers the finder without loading Three.js", async () => {
  const lib = new URL("../dist-lib/", import.meta.url);
  const seen = new Set();
  const queue = ["registry.js"];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const source = readFileSync(new URL(file, lib), "utf8");
    assert.doesNotMatch(source, /(?:\bfrom|\bimport)\s*\(?\s*["']three/, file);
    for (const [, next] of source.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']\.\/([^"']+)["']/g)) queue.push(next);
  }
  // The catalog sits in its own file, so a host that only validates a manifest can leave it out.
  assert.ok([...seen].some(file => file.startsWith("finder-")), [...seen].join(", "));
  assert.ok(!readFileSync(new URL("registry.js", lib), "utf8").includes("bodyweight-squat"));

  const packaged = await import(new URL("registry.js", lib).href);
  const [first] = packaged.createMovementFinder(motions).bestMatches("Glute Bridge");
  assert.equal(first.motion.id, "glute-bridge");
});
