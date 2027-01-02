import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createServer } from "vite";

// Load the standalone modules on Node 20 without listening on a port or changing the package exports.
const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { indexMovement, isHeldEffort, isPrototype, search, muscleKey, muscleLabels } = await vite.ssrLoadModule("/src/discovery.ts");
const { featuresFor } = await vite.ssrLoadModule("/src/features.ts");
const { readShare, shareUrl } = await vite.ssrLoadModule("/src/share.ts");
const { catalog } = await vite.ssrLoadModule("/src/catalog.ts");
const { reviewBatches, nextPending } = await vite.ssrLoadModule("/src/review-batches.ts");
const { trainingMethods } = await vite.ssrLoadModule("/src/methods.ts");
const { relationships } = await vite.ssrLoadModule("/src/relationships.ts");
await vite.close();

const dir = new URL("../../motions/", import.meta.url);
const entries = readdirSync(dir).filter(file => file.endsWith(".json")).sort()
  .map(file => JSON.parse(readFileSync(new URL(file, dir)))).filter(m => !isPrototype(m)).map(m => indexMovement(m, { features: featuresFor(m) }));
const find = (...args) => search(entries, ...args);
const ids = result => result.results.map(row => row.entry.motion.id);

test("movement options distinguish supported builds, teaching text and the shared cutaway", () => {
  const options = id => entries.find(e => e.motion.id === id).features;
  assert.deepEqual(new Set(options("bodyweight-squat")), new Set(["fuller", "female", "soft_torso", "waist", "legs", "guides", "anatomy", "hip", "knee", "learn", "pair", "compensation"]));
  assert.deepEqual(new Set(options("kettlebell-goblet-squat")), new Set(["fuller", "female", "soft_torso", "waist", "legs", "guides", "anatomy", "learn", "compensation"]));
  assert.deepEqual(new Set(options("bench-supported-kettlebell-row")), new Set(["fuller", "female", "soft_torso", "waist", "legs", "anatomy", "learn"]));
  assert.ok(options("floor-get-up").includes("fuller"));
  // Builds are listed one by one. A bar, bench or arm can suit one figure and not another.
  const builds = id => options(id).filter(option => ["fuller", "female", "soft_torso", "waist", "legs"].includes(option));
  assert.deepEqual(builds("glute-bridge"), ["fuller", "female", "soft_torso", "waist", "legs"]);
  assert.deepEqual(builds("barbell-back-squat"), ["soft_torso", "waist", "legs"]);
  assert.deepEqual(builds("hip-thrust"), ["waist", "legs"]);
  assert.deepEqual(builds("wall-reach-hip-hinge"), ["legs"]);
  // The viewer carries the top hand with a whole-body build. Under a fuller waist it stays put and sinks in.
  assert.deepEqual(builds("side-lying-lateral-leg-raise"), ["fuller", "female", "soft_torso", "legs"]);
  // Listed after review by eye, with the hand or forearm 4 to 5 mm into the waist.
  assert.deepEqual(builds("side-lying-clamshell"), ["fuller", "female", "soft_torso", "waist", "legs"]);
  assert.deepEqual(builds("side-lying-adduction-extension"), ["fuller", "female", "waist", "legs"]);
  assert.deepEqual(builds("side-lying-hip-ir-isometric"), ["waist"]);
  assert.deepEqual(options("a-skip"), ["anatomy"]);
  assert.deepEqual(ids(find("", { feature: "hip" })).sort(), ["bodyweight-squat", "hip-car", "hip-led-squat"]);
  assert.deepEqual(ids(find("", { feature: "knee" })).sort(), [
    "bodyweight-squat", "forward-step-down", "long-arc-knee-extension", "reverse-lunge",
  ]);
  assert.deepEqual(ids(find("", { feature: "spine" })).sort(), [
    "barbell-romanian-deadlift", "cat-cow", "lumbar-roll-up", "prone-press-up", "wall-reach-hip-hinge",
  ]);
  assert.deepEqual(ids(find("", { feature: "ankle" })).sort(), [
    "ankle-pump", "bent-knee-heel-drop-off-a-step", "knee-to-wall-ankle-rock",
    "seated-ankle-cars", "standing-calf-raise", "straight-knee-heel-drop-off-a-step",
  ]);
  const guided = ids(find("", { feature: "guides" }));
  for (const id of ["scapular-pull-up", "pull-up", "single-arm-dumbbell-row",
    "bench-sit-to-stand", "half-kneel-to-stand", "single-leg-romanian-deadlift",
    "hand-supported-mini-squat"]) {
    assert.ok(guided.includes(id), id);
  }
  assert.deepEqual(ids(find("", { feature: "learn" })), entries.filter(e => e.motion.teaching).map(e => e.motion.id));
  const custom = { id: "custom", name: "Custom", teaching: { status: "draft" } };
  const draft = indexMovement(custom, { features: featuresFor(custom, true) });
  assert.deepEqual(draft.features, ["anatomy"]);
});

test("paired exercises, illustrated reaches and What if? lead to different examples", () => {
  const pairs = ids(find("", { feature: "pair" }));
  assert.ok(pairs.includes("bodyweight-squat") && pairs.includes("hip-led-squat"));
  const reaches = ids(find("", { feature: "variation" }));
  const limits = ids(find("", { feature: "limit" }));
  assert.deepEqual(reaches, ["shoulder-car"]);
  assert.deepEqual(ids(find("", { feature: "compensation" })), [
    "bodyweight-squat", "bridge-march", "conventional-barbell-deadlift",
    "dumbbell-bent-over-row", "dumbbell-front-rack-carry", "dumbbell-lateral-raise", "dumbbell-stiff-leg-deadlift",
    "farmers-walk", "forearm-plank", "forward-step-up", "glute-bridge", "half-kneeling-single-arm-dumbbell-press",
    "high-plank-shoulder-taps", "kettlebell-goblet-squat", "lateral-kickstand-squat", "lateral-step-down", "pull-up",
    "push-up", "reverse-lunge", "single-arm-dumbbell-row", "single-leg-balance", "single-leg-romanian-deadlift",
    "split-squat", "squat-jump-to-stick", "staggered-stance-arm-raise",
    "standing-hip-abduction-hold", "standing-single-arm-anti-rotation-press", "suitcase-carry",
    "two-handed-floor-to-waist-kettlebell-lift", "wall-reach-hip-hinge",
  ]);
  assert.deepEqual(limits, ["knee-to-wall-ankle-rock", "mini-squat", "wall-reach-hip-hinge"]);
  assert.ok(pairs.includes("forward-step-up") && pairs.includes("lateral-step-up"));
  assert.ok(pairs.includes("push-up") && pairs.includes("incline-push-up"));
  assert.ok(pairs.includes("hip-hinge-reverse-lunge") && pairs.includes("reverse-lunge"));
  // The wall hinge offers its What if? and a second exercise.
  assert.deepEqual([...reaches, ...limits].filter(id => pairs.includes(id)), ["wall-reach-hip-hinge"]);
});

test("option counts keep the query and other filters when switching even from no matches", () => {
  const filters = { equipment: "kettlebell" };
  const none = find("squat", { ...filters, feature: "hip" });
  assert.deepEqual(ids(none), []);
  assert.equal(none.featureCounts.get("waist"), 1);
  assert.deepEqual(ids(find("squat", { ...filters, feature: "waist" })), ["kettlebell-goblet-squat"]);
  assert.equal(none.featureCounts.get("anatomy"), find("squat", filters).results.length);
  const hamstrings = { muscle: "hamstrings", feature: "legs" };
  const primary = find("", hamstrings);
  const all = find("", hamstrings, true);
  assert.ok(!ids(primary).includes("bodyweight-squat") && ids(all).includes("bodyweight-squat"));
  assert.equal(all.featureCounts.get("legs"), primary.results.length + primary.supporting);
  assert.equal(find("my knee hurts", { feature: "limit" }).featureCounts.size, 0);
});

test("review batches cover the loaded library exactly once, including uncatalogued demos", () => {
  const motions = entries.map(entry => entry.motion);
  for (const library of [motions, [...motions.slice(0, 70), { id: "new-demo" }]]) {
    const batches = reviewBatches(library);
    assert.deepEqual(batches.flatMap(b => b.entries.map(m => m.id)).sort(), library.map(m => m.id).sort());
    assert.ok(batches.every(b => b.entries.length >= 5 && b.entries.length <= 10));
    assert.equal(new Set(batches.map(b => b.title)).size, batches.length);
  }
  const lunges = motions.filter(m => catalog[m.id][2] === "Lunge");
  const basic = lunges.filter(m => m.difficulty === "foundational").slice(0, 8);
  const intermediate = lunges.filter(m => m.difficulty === "intermediate").slice(0, 6);
  const [first, second] = reviewBatches([...intermediate, ...basic]);
  assert.deepEqual(first.entries, basic);
  assert.deepEqual(second.entries, intermediate);
});

test("resume stays on the bookmark, advance skips checked demos and wraps back to skips", () => {
  const batch = ["a", "b", "c", "d"].map(id => ({ id }));
  const checked = new Set(["b", "d"]);
  const seen = id => checked.has(id);
  assert.equal(nextPending(batch, seen, "missing").id, "a");
  assert.equal(nextPending(batch, seen, "c").id, "c");
  assert.equal(nextPending(batch, seen, "a", true).id, "c");
  assert.equal(nextPending(batch, seen, "c", true).id, "a");
  checked.add("c");
  assert.equal(nextPending(batch, seen, "c").id, "a");
  checked.add("a");
  assert.equal(nextPending(batch, seen, "c", true), undefined);
});

test("approved clips are found by search and shelved clips are not", () => {
  for (const [query, id] of [["incline dumbbell bench press", "incline-dumbbell-bench-press"], ["seated dumbbell shoulder press", "seated-dumbbell-shoulder-press"],
    ["cable row", "half-kneeling-anti-rotation-cable-row"], ["cane", "cane-assisted-walking"], ["walking stick", "cane-assisted-walking"]]) {
    assert.ok(ids(find(query)).includes(id), query);
  }
  const listed = new Set(entries.map(e => e.motion.id));
  for (const id of ["modified-90-90-liftoff-rollover", "seated-shin-grab-stretch"]) {
    assert.ok(!listed.has(id) && !relationships.has(id), id);
    for (const links of relationships.values()) assert.ok(links.every(link => link.id !== id), id);
  }
  assert.ok(!ids(find("shin grab")).includes("seated-shin-grab-stretch"));
});

test("catalog covers the library and every related exercise exists with a return link", () => {
  const known = new Set(entries.map(e => e.motion.id));
  assert.deepEqual(new Set(Object.keys(catalog)), known);
  assert.deepEqual(new Set(relationships.keys()), known);
  for (const { related = [], adaptations = {} } of Object.values(trainingMethods)) {
    for (const id of [...related, ...Object.keys(adaptations)]) assert.ok(known.has(id), id);
  }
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

test("chair stand aliases and links distinguish the procedure from other chair rises", () => {
  const id = "30-second-chair-stand";
  for (const query of ["STEADI", "chair stand test", "30s CST", "30CST", "30 second sit to stand"]) {
    assert.equal(ids(find(query))[0], id, query);
  }
  assert.deepEqual(ids(find("sit to stand")).slice(0, 2), ["bench-sit-to-stand", id]);
  const related = ids(find("", {}, false, { id }));
  assert.ok(related.includes("bench-sit-to-stand"));
  assert.ok(related.includes("chair-assisted-floor-rise"));
});

test("TUG aliases and links distinguish the route from the chair stand and standing turn", () => {
  const id = "timed-up-and-go";
  for (const query of ["TUG", "TUG test", "Timed Up & Go", "Timed Up and Go test", "STEADI TUG"]) {
    assert.equal(ids(find(query))[0], id, query);
  }
  assert.ok(ids(find("STEADI")).includes(id));
  const related = ids(find("", {}, false, { id }));
  assert.ok(related.includes("30-second-chair-stand"));
  assert.ok(related.includes("walk-180-turn-and-walk-back"));
});

test("four-stage aliases lead to the demonstration and link to individual stances", () => {
  const id = "four-stage-balance-test";
  for (const query of ["4-stage balance test", "Four stage balance", "4SBT", "STEADI 4 stage balance"]) {
    assert.equal(ids(find(query))[0], id, query);
  }
  assert.ok(ids(find("STEADI")).includes(id));
  const related = ids(find("", {}, false, { id }));
  for (const clip of ["semi-tandem-stance", "quiet-tandem-stance", "single-leg-balance"]) {
    assert.ok(related.includes(clip), clip);
  }
});

test("foam roll searches find the contact area without requiring an active muscle", () => {
  for (const [id, queries] of [
    ["quadriceps-foam-roll", ["quad roll", "foam rolling the quads", "quadriceps foam roller", "quad roll no bench"]],
    ["gluteal-foam-roll", ["glute roll", "foam roll glutes", "gluteal foam rolling"]],
    ["upper-back-foam-roll", ["upper back roller", "thoracic foam roll", "foam rolling the upper back"]],
  ]) {
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
    assert.ok(ids(find("", {}, false, { id })).includes("calf-foam-roll"), id);
    assert.ok(!ids(find(queries[0] + " without a foam roller")).includes(id));
  }
});

test("strength searches distinguish the step, bench and two-dumbbell variations", () => {
  for (const [query, id] of [
    ["reverse lunge", "reverse-lunge"],
    ["step-back lunge", "reverse-lunge"],
    ["hip hinge reverse lunge", "hip-hinge-reverse-lunge"],
    ["hip-led squat", "hip-led-squat"],
    ["wall hip hinge", "wall-reach-hip-hinge"],
    ["hip thrust", "hip-thrust"],
    ["bilateral hip thrust", "hip-thrust"],
    ["dumbbell bench press", "dumbbell-bench-press"],
    ["flat bench press", "dumbbell-bench-press"],
    ["bent-over row", "dumbbell-bent-over-row"],
    ["two dumbbell row", "dumbbell-bent-over-row"],
  ]) assert.equal(ids(find(query))[0], id, query);
  assert.ok(!ids(find("hip thrust", { equipment: "none" })).includes("hip-thrust"));
  assert.ok(!ids(find("row", { equipment: "bench" })).includes("dumbbell-bent-over-row"));
});

test("barbell searches distinguish the floor pull, rack positions and flat press", () => {
  for (const [id, related, aliases] of [
    ["conventional-barbell-deadlift", "barbell-romanian-deadlift", ["conventional deadlift", "floor pull", "barbell deadlift"]],
    ["barbell-back-squat", "padded-bar-box-squat", ["high bar squat", "back squat"]],
    ["barbell-front-squat", "offset-dumbbell-front-squat", ["front rack squat", "front squat"]],
    ["half-kneeling-landmine-press", "half-kneeling-single-arm-dumbbell-press", ["landmine press", "single arm landmine press", "land mine press", "angled barbell press"]],
    ["barbell-bench-press", "dumbbell-bench-press", ["flat barbell bench press", "bench press"]],
  ]) {
    for (const query of aliases) assert.equal(ids(find(query, { equipment: "barbell" }))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
  assert.equal(ids(find("floor pull"))[0], "conventional-barbell-deadlift");
  assert.equal(ids(find("RDL", { equipment: "barbell" }))[0], "barbell-romanian-deadlift");
  assert.equal(ids(find("bench press", { equipment: "dumbbell" }))[0], "dumbbell-bench-press");
});

test("carry searches distinguish the loads and keep the original side steps accessible", () => {
  for (const [id, queries] of [
    ["farmers-walk", ["farmer carry", "farmer's carry", "bilateral farmer walk", "dumbbell farmer carries"]],
    ["dumbbell-front-rack-carry", ["front rack carry", "double dumbbell rack walk"]],
    ["single-arm-overhead-walk", ["single arm overhead carry", "overhead walk", "waiter's walk"]],
    ["mixed-overhead-and-suitcase-carry", ["mixed carry", "high low carry", "offset carry"]],
  ]) {
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
    assert.ok(ids(find("loaded carries", { equipment: "dumbbell", pattern: "Walk & carry" })).includes(id));
    assert.ok(relationships.get(id).some(link => link.id === "suitcase-carry"));
  }
  assert.equal(ids(find("banded farmer carry"))[0], "banded-farmer-side-steps");
  assert.ok(relationships.get("single-arm-overhead-walk").some(link => link.id === "single-arm-overhead-balance"));
});

test("kettlebell searches distinguish the partial rise, full get-up and single-hand swing", () => {
  for (const [id, related, queries] of [
    ["kettlebell-get-up-to-elbow", "turkish-get-up", ["get-up to elbow", "roll to elbow", "partial Turkish get-up"]],
    ["turkish-get-up", "floor-get-up", ["TGU", "Turkish getup", "kettlebell get-up"]],
    ["kettlebell-windmill", "turkish-get-up", ["KB windmill", "high windmill"]],
    ["one-arm-kettlebell-swing", "kettlebell-swing", ["one-arm swing", "single arm kettlebell swing", "one hand swing"]],
  ]) {
    for (const query of queries) assert.equal(ids(find(query, { equipment: "kettlebell" }))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
  assert.equal(ids(find("kettlebell swing"))[0], "kettlebell-swing");
});

test("PNF separates bilateral diagonals and hold-relax from limb patterns and PAILs / RAILs", () => {
  const pnf = ids(find("", { method: "pnf" }));
  assert.equal(pnf.length, 8);
  for (const [id, query, equipment, related] of [
    ["half-kneeling-diagonal-chop", "PNF chop", "floor", "half-kneeling-diagonal-lift"],
    ["half-kneeling-diagonal-lift", "PNF lift", "floor", "half-kneeling-diagonal-chop"],
    ["self-resisted-hamstring-hold-relax", "hamstring hold relax", "floor", "supine-straight-knee-hip-flexion-pails-rails"],
    ["calf-hold-relax-at-a-wall", "wall calf PNF", "wall", "bent-knee-wall-calf-stretch"],
  ]) {
    assert.equal(ids(find(query))[0], id, query);
    assert.ok(ids(find("", { method: "pnf", equipment })).includes(id));
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
  assert.deepEqual(ids(find("hold relax", { equipment: "none" })), ["self-resisted-hamstring-hold-relax"]);
  for (const pattern of ["d1", "d2"]) {
    assert.deepEqual(ids(find("PNF " + pattern)).sort(), [`pnf-arm-${pattern}`, `pnf-leg-${pattern}`]);
  }
  const pails = ids(find("PAILs RAILs"));
  assert.ok(pails.includes("straight-knee-ankle-dorsiflexion-pails-rails"));
  assert.ok(pails.includes("supine-straight-knee-hip-flexion-pails-rails"));
  assert.ok(pails.every(id => !pnf.includes(id)));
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

test("Tai chi forms match English and pinyin names and link back to the footwork", () => {
  const forms = [
    ["brush-knee", "brush knee and twist step", "lou xi ao bu", "diagonal-weight-shift"],
    ["cloud-hands", "wave hands like clouds", "yun shou", "lateral-weight-shift"],
    ["part-the-wild-horses-mane", "parting the wild horse's mane", "ye ma fen zong", "diagonal-weight-shift"],
    ["repulse-monkey", "step back and repulse the monkey", "dao juan gong", "walking-backward"],
  ];
  const expected = forms.map(([id]) => id);
  for (const query of ["tai chi", "taiji", "tai chi no equipment"]) {
    assert.deepEqual(ids(find(query)).sort(), expected, query);
  }
  assert.deepEqual(ids(find("", { method: "tai-chi", position: "Standing", pattern: "Step" })).sort(), expected);
  for (const [id, alias, pinyin, drill] of forms) {
    for (const query of [alias, pinyin, "taiji " + alias, "tai chi " + id]) {
      assert.equal(ids(find(query))[0], id, query);
    }
    assert.ok(relationships.get(id).some(link => link.id === drill && link.kind === "Prepare with"));
  }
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

test("floor transitions and rolling distinguish the support, lead and method", () => {
  for (const [query, id, related] of [
    ["forearm to hand", "low-to-high-oblique-sit", "oblique-sit-with-reach"],
    ["side sitting to quadruped", "side-sit-to-all-fours", "low-to-high-oblique-sit"],
    ["lower body led roll", "leg-led-segmental-roll", "supine-to-prone-segmental-roll"],
    ["head and knees opposite directions", "head-and-knee-counter-rotation", "lower-trunk-rotations"],
  ]) {
    assert.equal(ids(find(query, { equipment: "floor" }))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
  const dns = find("DNS").results;
  assert.match(dns.find(r => r.entry.motion.id === "low-to-high-oblique-sit").reason, /^Adaptation/);
  assert.match(dns.find(r => r.entry.motion.id === "side-sit-to-all-fours").reason, /^Tagged DNS/);
  assert.ok(!ids(find("DNS")).includes("leg-led-segmental-roll"));
  const clocks = entries.filter(e => e.motion.tags?.includes("feldenkrais")).map(e => e.motion.id);
  const feldenkrais = find("Feldenkrais");
  assert.deepEqual(ids(feldenkrais), [...clocks, "head-and-knee-counter-rotation"]);
  assert.deepEqual(ids(feldenkrais), ids(find("", { method: "feldenkrais" })));
  assert.ok(feldenkrais.results.slice(0, -1).every(r => r.reason.startsWith("Tagged")));
  assert.match(feldenkrais.results.at(-1).reason, /^Adaptation/);
});

test("method aliases find curated movements and identify adaptations", () => {
  const mcgill = find("McGill Big 3");
  assert.deepEqual(ids(mcgill).sort(), ["bird-dog", "kneeling-side-bridge", "modified-curl-up"]);
  assert.deepEqual(ids(mcgill), ids(find("", { method: "mcgill", area: "Core" })));
  assert.match(mcgill.results.find(r => r.entry.motion.id === "kneeling-side-bridge").reason, /adaptation/i);
  assert.ok(mcgill.results.every(r => /McGill/.test(r.reason) && !/Tagged/.test(r.reason)));
  assert.deepEqual(ids(find("McGill", { area: "Hip" })), ["kneeling-side-bridge"]);
  assert.deepEqual(ids(find("McGill", { method: "dns" })), []);

  const walks = ids(find("Otago walking"));
  for (const id of ["tandem-walking", "walking-backward", "figure-eight-walking", "toe-walking", "heel-walking"]) {
    assert.ok(walks.includes(id), id);
  }
  assert.ok(!walks.includes("bench-sit-to-stand"));
  assert.deepEqual(ids(find("Otago chair rise")), ["bench-sit-to-stand", "seated-pick-up-to-stand"]);
  assert.ok(!ids(find("Otago")).includes("suitcase-carry"));

  assert.deepEqual(ids(find("ATG")), ids(find("knees-over-toes")));
  assert.deepEqual(ids(find("ATG", { area: "Ankle" })).sort(), ["seated-tibialis-raise", "standing-tibialis-raise"]);
  assert.deepEqual(ids(find("deep split squat", { method: "atg" })), ["front-foot-elevated-deep-split-squat"]);
  assert.deepEqual(ids(find("knees over toes reverse step-ups")), ["reverse-step-up"]);
  assert.match(find("ATG split squat").results[0].reason, /^Tagged knee-over-toes$/);
  assert.match(find("ATG reverse step up").results[0].reason, /^Related/);
  assert.ok(!ids(find("ATG")).includes("ankle-dorsiflexion-lift-off"));

  assert.deepEqual(ids(find("McKenzie")), ids(find("MDT")));
  assert.deepEqual(ids(find("repeated spinal movements")), ids(find("MDT")));
  assert.deepEqual(ids(find("MDT", { area: "Lower back" })).sort(), ["prone-press-up", "standing-lumbar-extension"]);
  const neck = ids(find("McKenzie neck"));
  assert.ok(neck.includes("cervical-retraction-into-extension") && !neck.includes("seated-cervical-extension-isometric"));
  assert.equal(find("McKenzie for back pain").guide.safety, true);
});

test("tagged practices stay separate from equipment and other exercise names", () => {
  for (const method of ["yoga", "pilates"]) {
    const tagged = entries.filter(e => e.motion.tags?.includes(method)).map(e => e.motion.id);
    assert.ok(tagged.length);
    assert.deepEqual(ids(find(method)), tagged);
    assert.deepEqual(ids(find("", { method })), tagged);
    assert.ok(find(method).results.every(r => r.reason.startsWith("Tagged")));
  }
  const blocks = ids(find("", { equipment: "yoga_block" }));
  assert.ok(blocks.includes("yoga-block-lunge-reach"));
  assert.deepEqual(ids(find("yoga block")).sort(), blocks.sort());
  assert.deepEqual(ids(find("yoga blocks", { method: "calisthenics" })).sort(), ["straight-leg-l-sit", "tuck-l-sit"]);
  assert.deepEqual(ids(find("Yoga", { equipment: "yoga_block" })), []);
  assert.equal(ids(find("toe yoga"))[0], "seated-toe-yoga");
});

test("Eight Brocades names and aliases find the same standing qigong collection", () => {
  const forms = [
    ["draw-the-bow", "drawing the bow to shoot the eagle"],
    ["lift-the-sky", "both hands holding up the heavens"],
    ["separate-heaven-and-earth", "separating heaven and earth"],
    ["wise-owl-looks-back", "wise owl gazing backwards"],
  ];
  const expected = forms.map(([id]) => id);
  for (const query of ["qigong", "qi gong", "Baduanjin", "Ba Duan Jin", "Eight Brocades"]) {
    assert.deepEqual(ids(find(query)), expected, query);
  }
  assert.deepEqual(ids(find("", { method: "qigong", equipment: "bodyweight", position: "Standing" })), expected);
  for (const [id, alias] of forms) assert.equal(ids(find(alias))[0], id, alias);
  assert.equal(ids(find("two hands hold up the sky"))[0], "lift-the-sky");
  assert.equal(ids(find("single hand lift"))[0], "separate-heaven-and-earth");
  assert.deepEqual(ids(find("qi gong bow")), ["draw-the-bow"]);
  assert.ok(ids(find("tai chi")).every(id => !expected.includes(id)));
});

test("yoga transitions are searchable by pose, numeral and setup", () => {
  const yoga = ids(find("", { method: "yoga" }));
  assert.equal(yoga.length, 8);
  for (const [id, equipment, related, queries] of [
    ["childs-pose-to-cobra", "floor", "prone-press-up", ["child’s pose", "child pose to cobra", "balasana", "bhujangasana"]],
    ["chair-pose-to-forward-fold", "bodyweight", "double-yoga-block-pike-fold", ["chair to forward fold", "utkatasana", "uttanasana"]],
    ["warrior-i-to-warrior-iii", "bodyweight", "single-leg-romanian-deadlift", ["warrior 1 to 3", "Warrior III", "warrior one to warrior three", "virabhadrasana 3"]],
    ["low-lunge-to-twist", "floor", "low-lunge-to-half-split", ["low lunge to a twist", "revolved low lunge", "parivrtta anjaneyasana"]],
  ]) {
    assert.ok(ids(find("", { method: "yoga", equipment })).includes(id));
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
  for (const query of ["warrior I", "warrior III", "warrior 1", "warrior 3"]) {
    assert.deepEqual(ids(find(query)), ["warrior-i-to-warrior-iii"], query);
  }
  for (const query of ["warrior II", "warrior 2", "warrior two"]) {
    assert.deepEqual(ids(find(query)), ["warrior-ii-to-reverse-warrior"], query);
  }
  assert.ok(ids(find("toe yoga")).every(id => !yoga.includes(id)));
});

test("ballet and barre find the freestanding series with or without French accents", () => {
  const steps = [
    ["battement-tendu", "footwork-toe-articulation", ["tendu à la seconde", "side tendu"]],
    ["demi-plie", "mini-squat", ["demi plie", "plié", "barre demi-plié"]],
    ["releve", "standing-calf-raise", ["releve", "RELEVÉ", "ballet releve\u0301", "demi-pointe"]],
    ["rond-de-jambe-a-terre", "three-direction-toe-reach", ["rond de jambe a terre", "à terre", "rond de jambe en dehors"]],
  ];
  const expected = steps.map(([id]) => id);
  assert.deepEqual(ids(find("", { method: "ballet", equipment: "none", position: "Standing" })), expected);
  for (const query of ["ballet", "barre", "ballet / barre"]) assert.deepEqual(ids(find(query)), expected);
  assert.deepEqual(ids(find("barre", { equipment: "wall" })), []);
  for (const [id, related, queries] of steps) {
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
});

test("Pilates mat names find ten demos and distinguish similar exercises", () => {
  const mat = ids(find("", { method: "pilates", equipment: "floor" }));
  assert.equal(mat.length, 10);
  assert.deepEqual(ids(find("Pilates")), mat);
  for (const [id, related, queries] of [
    ["pilates-roll-up", "lumbar-roll-up", ["full roll up", "Pilates rollup"]],
    ["pilates-single-straight-leg-stretch", "supine-single-leg-stretch", ["single straight leg stretch", "Pilates scissors"]],
    ["pilates-side-kick-front-and-back", "side-lying-lateral-leg-raise", ["side kick front and back", "Pilates side kicks"]],
    ["pilates-mermaid-side-bend", "half-kneeling-side-bend", ["mermaid stretch", "seated mermaid"]],
  ]) {
    assert.ok(mat.includes(id));
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
  assert.equal(ids(find("single leg stretch"))[0], "supine-single-leg-stretch");
  assert.equal(ids(find("lumbar roll up"))[0], "lumbar-roll-up");
});

test("calisthenics and ground movement are distinct and intersect with other filters", () => {
  const strength = ids(find("calisthenics"));
  const ground = ids(find("ground movement"));
  for (const id of ["push-up", "pull-up", "pike-push-up", "tuck-l-sit"]) {
    assert.ok(strength.includes(id) && !ground.includes(id), id);
  }
  for (const id of ["crab-reach", "bear-sit-through", "beast-to-loaded-beast", "crawl-in-place"]) {
    assert.ok(ground.includes(id) && !strength.includes(id), id);
  }
  assert.deepEqual(ids(find("calisthenics", { equipment: "pullup_bar" })).sort(),
    ["hanging-knee-raise", "pull-up", "scapular-pull-up"]);
  assert.deepEqual(ids(find("ground movement", { method: "dns" })).sort(),
    ["low-to-high-oblique-sit", "oblique-sit-with-reach", "side-sit-to-all-fours", "tripod-weight-transfer"]);
  assert.deepEqual(ids(find("calisthenics", { method: "dns" })), []);
});

test("calisthenics searches distinguish the four gymnastics shapes and their setups", () => {
  for (const [id, equipment, queries, related] of [
    ["hanging-knee-raise", "pullup_bar", ["hanging knee raises", "hanging knee tuck", "strict knee raise"], "scapular-pull-up"],
    ["straight-leg-l-sit", "yoga_block", ["full L-sit", "L-sit hold"], "tuck-l-sit"],
    ["hollow-rock", "floor", ["hollow body rocks"], "bent-knee-hollow-hold"],
    ["prone-arch-hold", "floor", ["arch body hold", "superman hold"], "prone-chest-lift"],
  ]) {
    assert.ok(ids(find("calisthenics", { equipment })).includes(id));
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === related));
  }
  assert.deepEqual(ids(find("L-sit")).sort(), ["straight-leg-l-sit", "tuck-l-sit"]);
  assert.equal(ids(find("tuck L-sit"))[0], "tuck-l-sit");
  assert.equal(ids(find("bent knee hollow hold"))[0], "bent-knee-hollow-hold");
});

test("traveling ground movements and the seated rise link back to stationary practice", () => {
  const ground = ids(find("ground movement", { pattern: "Ground movement", equipment: "none" }));
  for (const [id, setup, queries] of [
    ["forward-bear-crawl", "crawl-in-place", ["bear crawl", "bear walk", "traveling bear crawl"]],
    ["backward-crab-walk", "crab-reach", ["crab walk", "reverse crab walk", "backwards crab walk"]],
    ["lateral-ape-step", "beast-to-loaded-beast", ["ape walk", "side ape step", "lateral monkey walk"]],
    ["tripod-get-up", "tripod-weight-transfer", ["tripod getup", "tripod stand up", "tripod rise"]],
  ]) {
    assert.ok(ground.includes(id), id);
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
    assert.ok(relationships.get(id).some(link => link.id === setup), id);
  }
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

test("ankle searches distinguish resisted turns and lifts from rocks and stretches", () => {
  for (const [id, queries] of Object.entries({
    "seated-banded-ankle-dorsiflexion": ["banded ankle dorsiflexion", "ankle dorsiflexion with band", "resisted dorsiflexion", "seated band resisted dorsiflexion"],
    "seated-banded-ankle-inversion": ["resisted inversion", "banded ankle inversion"],
    "knee-to-wall-ankle-rock": ["knee to wall", "knee-to-wall rock", "wall ankle rocks", "knee to wall stretch"],
    "bent-knee-wall-calf-stretch": ["soleus stretch", "bent knee calf stretch", "wall calf stretch"],
    "banded-ankle-dorsiflexion-mobilization": ["banded ankle mobilization"],
  })) {
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
  }
  assert.ok(!ids(find("knee mobility")).includes("knee-to-wall-ankle-rock"));
});

test("the old supported title still finds the free-standing ankle turns", () => {
  const id = "standing-ankle-inversion-eversion";
  assert.equal(ids(find("Supported Ankle Inversion and Eversion"))[0], id);
  assert.ok(ids(find("supported ankle inversion")).includes(id));
});

test("push-up progressions use the most specific name or slug in the question", () => {
  assert.deepEqual(ids(find("progression of wall push-up")), ["incline-push-up"]);
  assert.deepEqual(ids(find("progression of incline push-up")), ["push-up"]);
  assert.deepEqual(ids(find("regression of incline push-up")), ["wall-push-up"]);
  assert.deepEqual(ids(find("regression of push-up")), ["incline-push-up"]);
});

test("forearm plank searches describe the support, while the area filter stays explicit", () => {
  assert.equal(ids(find("forearm side plank"))[0], "side-plank");
  assert.equal(ids(find("full forearm plank on toes"))[0], "forearm-plank");
  assert.deepEqual(ids(find("forearm side plank", { area: "Forearm" })), []);
});

test("calisthenics includes supported push-ups and both full plank variations", () => {
  const results = ids(find("", { method: "calisthenics" }));
  for (const id of ["wall-push-up", "incline-push-up", "forearm-plank", "side-plank"]) {
    assert.ok(results.includes(id), id);
  }
});

test("progressions name a specific change and never fall back to generic difficulty", () => {
  const choices = find("What's a natural progression of a glute bridge?");
  assert.deepEqual(ids(choices).sort(), ["banded-glute-bridge", "bridge-march", "hip-thrust"]);
  assert.ok(choices.results.every(r => r.reason.startsWith("Progression")));
  assert.deepEqual(ids(find("what's easier than a hip airplane?")).sort(),
    ["single-leg-romanian-deadlift", "two-pole-single-leg-hip-opener"]);
  assert.deepEqual(ids(find("regression of bridge march")), ["glute-bridge"]);
  assert.deepEqual(ids(find("harder than a glute bridge without equipment")), ["bridge-march"]);
  assert.deepEqual(ids(find("prepare for Pilates Hundred")), ["bent-knee-hollow-hold"]);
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

test("boxing searches find orthodox footwork and straight punches by method and alias", () => {
  const drills = {
    "boxing-jab": ["jab", "lead hand jab", "straight left"],
    "boxing-rear-cross": ["rear cross", "right cross", "straight right", "rear hand straight"],
    "boxing-step-and-drag": ["step and drag", "step and slide", "forward shuffle"],
    "boxing-lead-foot-pivot": ["lead-foot pivot", "front foot pivot", "boxing pivot"],
  };
  for (const [id, aliases] of Object.entries(drills)) {
    for (const query of aliases) assert.equal(ids(find(query))[0], id, query);
  }
  for (const query of ["boxing", "shadowboxing", "shadow boxing"]) {
    assert.deepEqual(ids(find(query)).sort(), Object.keys(drills).sort());
  }
  assert.deepEqual(ids(find("footwork", { method: "boxing", equipment: "bodyweight" })).sort(),
    ["boxing-lead-foot-pivot", "boxing-step-and-drag"]);
  assert.deepEqual(ids(find("shadowboxing", { pattern: "Punch" })).sort(), ["boxing-jab", "boxing-rear-cross"]);
  assert.deepEqual(ids(find("boxing", { equipment: "dumbbell" })), []);
});

test("step turns and transfers are discoverable by angle, task and support", () => {
  for (const [id, queries] of Object.entries({
    "90-degree-step-turn": ["90° step turn", "quarter turn", "90 degree turn"],
    "walk-180-turn-and-walk-back": ["180 degree turn", "walk turn walk back", "turn around", "U turn"],
    "side-lying-to-sitting-at-bed-edge": ["bed mobility", "sidelying to sit", "edge of bed", "getting out of bed"],
    "chair-assisted-floor-rise": ["chair assisted floor rise", "floor to stand with chair", "get up off the floor with a chair"],
  })) {
    for (const query of queries) assert.equal(ids(find(query))[0], id, query);
  }
  assert.deepEqual(ids(find("", { equipment: "bed" })), ["side-lying-to-sitting-at-bed-edge"]);
  assert.ok(ids(find("", { equipment: "chair" })).includes("chair-assisted-floor-rise"));
});

test("a drawn head support does not count as equipment", () => {
  const clamshell = entries.find(e => e.motion.id === "side-lying-clamshell").motion;
  assert.ok(clamshell.apparatus.length && clamshell.apparatus.every(a => a.id.startsWith("head_block")));
  assert.ok(ids(find("", { equipment: "none" })).includes(clamshell.id));
  assert.ok(ids(find("clamshell without blocks")).includes(clamshell.id));
  assert.ok(!ids(find("", { equipment: "yoga_block" })).includes(clamshell.id));
  // Its own block sits between the knees.
  assert.ok(!ids(find("", { equipment: "none" })).includes("side-lying-hip-ir-isometric"));
});

test("exclusions cover every equipment name and alias", () => {
  const everything = new Set(entries.flatMap(e => [...e.gear]));
  const names = [...everything].map(id => [id, id.replaceAll("_", " ")]);
  for (const [id, name] of [...names,
    ["resistance_band", "bands"], ["thigh_band", "bands"], ["thigh_band", "mini band"], ["dumbbell", "DBs"],
    ["kettlebell", "KB"], ["yoga_block", "blocks"], ["stability_ball", "Swiss ball"], ["pullup_bar", "pull-up bar"],
    ["barbell", "bar"], ["trx", "suspension straps"], ["pole", "dowel"], ["box", "boxes"], ["bench", "benches"],
    ["balance_dome", "BOSU"], ["indian_club", "clubs"], ["slant_board", "wedge"], ["step", "stairs"],
  ]) {
    for (const query of [`no ${name}`, `without a ${name}`, `strength without any ${name}`, `I don't have a ${name}`, `${name}-free`]) {
      const { results } = find(query);
      assert.ok(results.length, query);
      assert.ok(results.every(r => !r.entry.gear.has(id)), query);
    }
  }
});

test("exclusions keep the rest of the request", () => {
  const without = (query, ...gear) => find(query).results
    .filter(({ entry }) => !gear.some(id => entry.gear.has(id))).map(({ entry }) => entry.motion.id).sort();
  assert.equal(ids(find("no bench")).length, entries.filter(e => !e.gear.has("bench")).length);
  // This bench setup used to match because "no" is inside "tenodesis".
  assert.ok(!ids(find("no bench")).includes("wrist-tenodesis-motion"));
  assert.deepEqual(ids(find("row without a bench")).sort(), without("row", "bench"));
  for (const query of ["glutes no bench or bands", "glutes, no bench, bands", "glutes without a bench and no bands",
    "glutes, avoid using a bench or using bands", "glutes without access to a bench or to bands", "glutes no bench and/or bands", "glutes no bench or/and bands"]) {
    assert.deepEqual(ids(find(query)).sort(), without("glutes", "bench", "resistance_band", "thigh_band", "toe_band"), query);
  }
  // The comma starts a new request here.
  const rows = find("no bench, dumbbell row").results;
  assert.ok(rows.length && rows.every(r => r.entry.gear.has("dumbbell") && !r.entry.gear.has("bench")));
  assert.deepEqual(ids(find("no bench and use dumbbells")).sort(), without("dumbbells", "bench"));
  assert.deepEqual(ids(find("squat, no bench required")), ids(find("squat no bench")));
  assert.deepEqual(ids(find("squat no equipment needed")), ids(find("squat no equipment")));
  assert.equal(ids(find("calf foam roll no bench"))[0], ids(find("calf foam roll"))[0]);
  // These name a movement or action that search can't leave out.
  for (const query of ["no jumping", "squat no step ups"]) {
    assert.deepEqual(ids(find(query)), [], query);
    assert.match(find(query).guide.message, /leave out equipment/);
  }
  assert.ok(find("hip no bench").guide.choices.every(([, query]) => query.endsWith(" no bench")));
});

test("exclusions carry into related movements", () => {
  const all = ids(find("harder than a glute bridge"));
  assert.ok(all.includes("hip-thrust"));
  const result = find("harder than a glute bridge without a bench");
  assert.deepEqual(ids(result), all.filter(id => id !== "hip-thrust"));
  assert.equal(result.kept, "without a bench");
  assert.deepEqual(ids(find(result.kept, {}, false, { id: "glute-bridge", kind: "Progression" })), ids(result));
});

test("no equipment still means bodyweight and floor work", () => {
  const free = ids(find("", { equipment: "none" })).sort();
  for (const query of ["no equipment", "no gear", "without any equipment", "without weights", "bodyweight only"]) {
    assert.deepEqual(ids(find(query)).sort(), free, query);
    assert.ok(find(query).results.every(r => r.reason === "No equipment"), query);
  }
});

test("queries without searchable English return a helpful empty result", () => {
  for (const query of ["深蹲", "приседания", "🏋️", "!!!", "squat 深蹲"]) {
    const { results, guide } = find(query);
    assert.deepEqual(results, [], query);
    assert.match(guide.message, /English names/, query);
  }
  assert.equal(ids(find("   ")).length, entries.length);
  const draft = indexMovement({ id: "draft", name: "深蹲", equipment: ["bodyweight"] });
  assert.deepEqual(ids(search([...entries, draft], "深蹲")), ["draft"]);
});

test("the timing note covers holds, and share links carry only the moment", () => {
  const held = entries.filter(e => isHeldEffort(e.motion)).map(e => e.motion.id);
  for (const id of ["90-90-hip-pails-rails", "forearm-plank", "calf-hold-relax-at-a-wall", "bent-knee-hollow-hold", "supine-quad-set"]) assert.ok(held.includes(id), id);
  assert.ok(isHeldEffort({ id: "custom", name: "Seated Calf Stretch", tags: ["hold-relax"] }));
  for (const id of ["lift-the-sky", "bodyweight-squat"]) assert.ok(!held.includes(id), id);

  const custom = { preset: null, position: [1.25, 1, -2], target: [0, 0.9, 0] };
  const url = shareUrl("https://example.com/rig/?theme=light&token=x#y", { id: "push-up", time: 1.23456, view: custom });
  assert.deepEqual([...new URL(url).searchParams.keys()], ["motion", "t", "view"]);
  assert.equal(new URL(url).hash, "");
  assert.deepEqual(readShare(new URL(url).search), { id: "push-up", time: 1.235, view: custom });
  const comparison = { id: "forearm-wall-slide", time: 3, view: custom, compare: true };
  assert.deepEqual(readShare(new URL(shareUrl(url, comparison)).search), comparison);
  const whatIf = { ...comparison, id: "wall-reach-hip-hinge", whatIf: "reach-10" };
  assert.deepEqual(readShare(new URL(shareUrl(url, whatIf)).search), whatIf);
  assert.equal(readShare("?motion=wall-reach-hip-hinge&whatif=reach-10").whatIf, undefined);
  const second = { ...comparison, id: "wall-reach-hip-hinge", pairWith: "bodyweight-squat" };
  assert.deepEqual(readShare(new URL(shareUrl(url, second)).search), second);
  assert.equal(readShare("?motion=wall-reach-hip-hinge&with=bodyweight-squat").pairWith, undefined);
  const draft = { ...comparison, id: "dumbbell-lateral-raise", compensation: "draft" };
  assert.ok(shareUrl(url, draft).includes("compensation=draft"));
  assert.deepEqual(readShare(new URL(shareUrl(url, draft)).search), draft);
  assert.equal(readShare("?motion=push-up&t=1&view=back").view.preset, "back");
  assert.deepEqual(readShare("?motion=push-up&t=x&view=1_2_3"), { id: "push-up", time: 0, view: null });
  assert.equal(readShare("?motion=push-up&view=0_1_0_0_1_0").view, null);
  assert.equal(readShare("?theme=light"), null);
});
