import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { chromium } from "playwright";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { RigSolver } from "../dist-lib/index.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { alternateFor, comparisonFor, trunkVariation } = await vite.ssrLoadModule("/src/comparisons.ts");
const { kneeLimit, kneeLimitedHinge, readHinge, solveReach, stopFraction, TAP_M } = await vite.ssrLoadModule("/src/knee-limit.ts");
const { stopSooner } = await vite.ssrLoadModule("/src/travel-limits.ts");
await vite.close();

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const motion = id => read("motions/" + id + ".json");

test("the lift-off fits inside the pause, including backward seeks and the return to setup", () => {
  const slide = motion("forearm-wall-slide");
  const pair = comparisonFor(slide.id);
  const lift = motion(pair.clip);
  const reverse = comparisonFor(lift.id);
  assert.equal(reverse.clip, slide.id);
  const at = (doc, label) => doc.keyframes.find(k => k.label === label).t;
  assert.equal(pair.timeAt(at(slide, "Pause")), at(lift, "Lift off"));
  assert.equal(pair.timeAt(at(slide, "Lower")), at(lift, "Lower"));
  assert.ok(pair.timeAt(pair.moment) >= at(lift, "Hold") && pair.timeAt(pair.moment) < at(lift, "Replace"));
  assert.equal(pair.timeAt(slide.duration_s), lift.duration_s);
  for (const t of [0, 1.25, 2.5, 3.25, 5.75, 3.5, 3, 2.5, 0]) {
    assert.ok(Math.abs(reverse.timeAt(pair.timeAt(t)) - t) < 1e-9);
    if (t <= 2.5) assert.equal(pair.timeAt(t), t);
    if (t >= 3.5) assert.equal(lift.duration_s - pair.timeAt(t), slide.duration_s - t);
  }
});

const base = new URL("dist/base-figure.glb", root);
for (const id of ["shoulder-car", "staggered-stance-arm-raise"]) {
  const source = motion(id);
  const variation = trunkVariation(source);
  const moment = comparisonFor(id).moment;
  test(id + " leaves the original, timing, stance and loop seam intact", () => {
    assert.deepEqual(source, motion(id));
    assert.deepEqual(variation.keyframes.map(k => k.t), source.keyframes.map(k => k.t));
    assert.deepEqual(variation.keyframes[0], source.keyframes[0]);
    assert.deepEqual(variation.keyframes.at(-1), source.keyframes.at(-1));
    for (const [i, frame] of variation.keyframes.entries()) {
      const original = source.keyframes[i];
      if (Math.abs(original.dofs.shoulder_abduction_R) >= 60) assert.deepEqual(frame, original);
      const extension = -(frame.dofs.thoracic_flexion ?? 0) - (frame.dofs.lumbar_flexion ?? 0);
      assert.ok(extension >= 0 && extension <= 20);
      assert.ok(Math.abs((frame.dofs.shoulder_flexion_R ?? 0) + extension - (original.dofs.shoulder_flexion_R ?? 0)) < 1e-6);
    }
  });

  test(id + " changes trunk inclination while preserving arm direction and planted feet", {
    skip: !existsSync(base) && "run make build to generate the base figure",
  }, async () => {
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
    const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
    function sample(doc) {
      solver.applyMotionAt(doc, solver.captureAnchors(doc), moment);
      const point = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      return {
        trunk: point("spine_thoracic_upper").sub(point("pelvis")),
        arms: ["L", "R"].map(side => point("forearm_" + side).sub(point("upper_arm_" + side))),
        feet: ["L", "R"].map(side => point("hindfoot_" + side)),
      };
    }
    const a = sample(source), b = sample(variation);
    assert.ok(b.trunk.z < a.trunk.z - 0.05);
    for (const i of [0, 1]) {
      assert.ok(a.arms[i].angleTo(b.arms[i]) < 0.01);
      assert.ok(a.feet[i].distanceTo(b.feet[i]) < 0.001);
    }
  });
}

test("lower-body pairs match the actual pause boundaries and return in either direction", () => {
  for (const [first, second, start, end, find = comparisonFor, otherStart = start, otherEnd = end] of [
    ["straight-knee-heel-drop-off-a-step", "bent-knee-heel-drop-off-a-step", "Pause", "Rise"],
    ["hip-led-squat", "bodyweight-squat", "Pause", "Stand", comparisonFor, "Bottom hold"],
    ["banded-ankle-dorsiflexion-mobilization", "elevated-foot-banded-ankle-rock", "Pause", "Rock back"],
    ["forward-step-up", "lateral-step-up", "Step up", "Lower"],
    ["push-up", "incline-push-up", "Bottom hold", "Push up", comparisonFor, "Pause", "Press"],
    ["wall-reach-hip-hinge", "bodyweight-squat", "Tap", "Stand", alternateFor, "Bottom hold"],
  ]) {
    const a = motion(first), b = motion(second);
    const forward = find(first), reverse = find(second);
    assert.equal(forward.clip, second);
    assert.equal(reverse.clip, first);
    const at = (doc, label) => doc.keyframes.find(k => k.label === label).t;
    assert.equal(forward.moment, at(a, start));
    assert.equal(reverse.moment, at(b, otherStart));
    assert.equal(forward.timeAt(forward.moment), reverse.moment);
    assert.equal(forward.timeAt(at(a, end)), at(b, otherEnd));
    assert.equal(forward.timeAt(a.duration_s), b.duration_s);
    let previous = -1;
    for (let i = 0; i <= 64; i++) {
      const t = a.duration_s * i / 64;
      const mapped = forward.timeAt(t);
      assert.ok(mapped > previous);
      assert.ok(Math.abs(reverse.timeAt(mapped) - t) < 1e-9);
      if (a.duration_s === b.duration_s) assert.ok(Math.abs(mapped - t) < 1e-9);
      previous = mapped;
    }
  }
});

test("a second example leaves the default one in place", () => {
  assert.ok(comparisonFor("wall-reach-hip-hinge").explore);
  assert.equal(comparisonFor("bodyweight-squat").clip, "hip-led-squat");
  assert.equal(alternateFor("hip-led-squat"), undefined);
});

test("the matched moments show the pelvis path and the free foot starting in different places", {
  skip: !existsSync(base) && "run make build to generate the base figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const point = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  // Travel of the pelvis from standing, measured on a planted ankle.
  function pelvis(id, t) {
    const doc = motion(id), anchors = solver.captureAnchors(doc);
    solver.applyMotionAt(doc, anchors, 0);
    const start = point("pelvis"), ankle = point("hindfoot_R");
    solver.applyMotionAt(doc, anchors, t);
    assert.ok(point("hindfoot_R").distanceTo(ankle) < 0.003, id);
    const now = point("pelvis");
    return { back: start.z - now.z, down: start.y - now.y, behind: ankle.z - now.z };
  }
  const { moment, timeAt } = alternateFor("wall-reach-hip-hinge");
  const hinge = pelvis("wall-reach-hip-hinge", moment), squat = pelvis("bodyweight-squat", timeAt(moment));
  assert.ok(hinge.behind > 0.05 && squat.behind > hinge.behind + 0.03);
  assert.ok(hinge.back > 3 * hinge.down, "the hinge travels mostly back");
  assert.ok(squat.down > 1.5 * squat.back, "the squat travels mostly down");

  // Distance of the right ankle from the near faces of the box.
  function freeFoot(id, t) {
    const doc = motion(id), [box] = doc.apparatus;
    solver.applyMotionAt(doc, solver.captureAnchors(doc), t);
    const foot = point("hindfoot_R");
    return {
      outside: box.position_m[0] - box.size_m[0] / 2 - foot.x,
      behind: -box.position_m[1] - box.size_m[1] / 2 - foot.z,
    };
  }
  const steps = comparisonFor("forward-step-up");
  assert.deepEqual(motion("forward-step-up").apparatus, motion("lateral-step-up").apparatus);
  const forward = freeFoot("forward-step-up", steps.moment);
  const lateral = freeFoot("lateral-step-up", steps.timeAt(steps.moment));
  assert.ok(forward.behind > 0.2, "the forward step starts behind the box");
  assert.ok(lateral.behind < -0.15 && lateral.outside > 0.1, "the lateral step starts beside the box");
  assert.ok(Math.abs(forward.outside - lateral.outside) < 0.01);
});

test("the line from ankle to shoulder stays steeper on the bench while both feet stay put", {
  skip: !existsSync(base) && "run make build to generate the base figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const point = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const { moment, timeAt } = comparisonFor("push-up");
  const floor = motion("push-up"), bench = motion("incline-push-up");
  const anchors = new Map([floor, bench].map(doc => [doc, solver.captureAnchors(doc)]));
  function sample(doc, t) {
    solver.applyMotionAt(doc, anchors.get(doc), t);
    const ankle = point("hindfoot_R"), line = point("upper_arm_R").sub(ankle);
    return { ankle, slope: Math.atan2(line.y, line.z) * 180 / Math.PI };
  }
  const start = [sample(floor, 0), sample(bench, 0)];
  for (let i = 0; i <= 40; i++) {
    const t = floor.duration_s * i / 40;
    const pair = [sample(floor, t), sample(bench, timeAt(t))];
    assert.ok(pair[1].slope > pair[0].slope + 20, "slopes at " + t);
    pair.forEach(({ ankle }, j) => assert.ok(ankle.distanceTo(start[j].ankle) < 0.02, "ankle at " + t));
  }
  const low = [sample(floor, moment), sample(bench, timeAt(moment))];
  assert.ok(Math.abs(low[0].slope) < 3, "the floor line is close to level at the bottom");
  assert.ok(low.every(({ slope }, i) => slope < start[i].slope - 10), "both lines flatten on the way down");
});

test("the paired stills hold the toe tap and the lowest point, with the rear knee high and then near the floor", {
  skip: !existsSync(base) && "run make build to generate the base figure",
}, async () => {
  const reach = motion("hip-hinge-reverse-lunge"), lunge = motion("reverse-lunge");
  const forward = comparisonFor(reach.id), reverse = comparisonFor(lunge.id);
  assert.deepEqual([forward.clip, reverse.clip], [lunge.id, reach.id]);
  assert.deepEqual(forward.still, reverse.still.toReversed());
  // Whatever the playhead does, the other figure stays at its own event.
  for (const t of [0, 1.8, 2.1, 4.2]) {
    assert.equal(forward.timeAt(t), reverse.moment);
    assert.equal(reverse.timeAt(t), forward.moment);
  }
  const at = (doc, label) => doc.keyframes.find(k => k.label === label).t;
  assert.ok(forward.moment > at(reach, "Toe tap") && forward.moment < at(reach, "Stand"));
  assert.equal(reverse.moment, at(lunge, "Rise"));

  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const height = (doc, t) => {
    solver.applyMotionAt(doc, solver.captureAnchors(doc), t);
    return scene.getObjectByName("shin_R").getWorldPosition(new Vector3()).y;
  };
  const tap = height(reach, forward.moment), low = height(lunge, reverse.moment);
  assert.ok(tap > 0.4 && low < 0.11, `knees at ${tap} and ${low}`);
  for (const t of [at(reach, "Toe tap"), at(reach, "Stand")]) assert.ok(Math.abs(height(reach, t) - tap) < 0.001);
  for (const t of [2.2, 2.6]) assert.ok(height(lunge, t) > low);
});

const clip = new URL("viewer/public/assets/motions/hip-hinge-reverse-lunge.glb", root);
test("paired stills hide playback, ignore its shortcuts and give it back on close", {
  skip: (!existsSync(clip) || !existsSync(chromium.executablePath())) && "requires make build and Playwright Chromium",
}, async t => {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  // Only the controls matter here, so skip the slow software drawing.
  await page.addInitScript(() => { WebGL2RenderingContext.prototype.drawElements = () => {}; });
  const time = () => page.locator("#scrubber").inputValue();
  const compare = page.locator("#btn-compare"), jump = page.locator("#compare-jump"), bar = page.locator(".playback-bar");
  // A link made at another moment still opens on the pinned pose.
  await page.goto(server.resolvedUrls.local[0] + "?motion=hip-hinge-reverse-lunge&t=0.5&compare=1");
  await jump.waitFor();
  assert.ok(await bar.isHidden());
  assert.deepEqual(await page.locator("#compare-notes small").allTextContents(), ["Toe tap", "Lowest point"]);
  await page.locator("#canvas-host").focus();
  for (const key of [" ", ".", ",", "l"]) await page.keyboard.press(key);
  assert.equal(await time(), "2.1");
  assert.ok(await jump.isVisible(), "the shortcuts leave the stills open");
  await compare.click();
  assert.ok(await bar.isVisible());
  assert.ok(await page.locator("#compare-notes").isHidden());
  assert.equal(await time(), "2.1");
  assert.equal(await page.locator("#btn-play").textContent(), "Play");
  // Opening from a playing clip stops it at the same pose.
  await page.locator("#btn-play").click();
  await compare.click();
  await jump.waitFor();
  assert.equal(await time(), "2.1");
});

test("hypothetical stops stay on the source excursion and retrace it around the hold", () => {
  for (const id of ["mini-squat", "knee-to-wall-ankle-rock", "wall-reach-hip-hinge"]) {
    const doc = motion(id);
    const { clip, limit, moment, timeAt } = comparisonFor(id);
    assert.ok(limit);
    assert.equal(clip, id);
    const arrival = doc.keyframes[1].t;
    const departure = id === "mini-squat" ? arrival : doc.keyframes[2].t;
    const reset = doc.keyframes.find(k => k.label === "Reset")?.t ?? doc.duration_s;
    assert.equal(moment, arrival);
    assert.equal(timeAt(arrival), arrival / 2);
    assert.equal(timeAt((arrival + departure) / 2), arrival / 2);
    assert.equal(timeAt(departure), arrival / 2);
    assert.equal(timeAt(doc.duration_s), 0);
    let previous = -1;
    for (let step = 0; step <= 32; step++) {
      const outward = timeAt(arrival * step / 32);
      const returning = timeAt(reset - (reset - departure) * step / 32);
      assert.ok(outward > previous && outward <= arrival / 2);
      assert.ok(Math.abs(outward - returning) < 1e-9);
      previous = outward;
    }
  }
});

test("the shorter reaches change knee travel, wall clearance and depth while the feet stay put", {
  skip: !existsSync(base) && "run make build to generate the base figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const point = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const id of ["mini-squat", "knee-to-wall-ankle-rock", "wall-reach-hip-hinge"]) {
    const doc = motion(id), anchors = solver.captureAnchors(doc);
    const { moment, timeAt } = comparisonFor(id);
    function sample(t) {
      solver.applyMotionAt(doc, anchors, t);
      return {
        pelvis: point("pelvis"), knee: point("shin_R"), foot: point("hindfoot_R"),
        hand: point("hand_R"), rear: point("hindfoot_L"),
      };
    }
    const a = sample(moment), b = sample(timeAt(moment));
    assert.ok(a.foot.distanceTo(b.foot) < 0.003, id);
    if (id === "knee-to-wall-ankle-rock") {
      assert.ok(a.hand.distanceTo(b.hand) < 0.003);
      assert.ok(a.knee.z > b.knee.z + 0.04);
    } else {
      assert.ok(a.rear.distanceTo(b.rear) < 0.003, id);
      if (id === "wall-reach-hip-hinge") assert.ok(a.pelvis.z < b.pelvis.z - 0.06);
      else {
        assert.ok(a.pelvis.y < b.pelvis.y - 0.02);
        assert.ok(a.knee.z > b.knee.z + 0.025);
      }
    }
  }
});

test("a knee limit stops the wall hinge short or reaches the wall another way on planted feet", {
  skip: !existsSync(base) && "run make build to generate the base figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const point = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const source = motion("wall-reach-hip-hinge");
  const { explore: { arrival, departure, reset }, timeAt } = comparisonFor(source.id);
  const [setup, tap] = source.keyframes.map(k => k.dofs.knee_flexion_R);
  assert.deepEqual([kneeLimit.max, kneeLimit.min > setup], [tap, true]);

  function pose(doc, anchors, t) {
    const { selfPinErrorM } = solver.applyMotionAt(doc, anchors, t);
    return {
      ...readHinge(scene, source), pin: selfPinErrorM,
      feet: ["hindfoot_L", "hindfoot_R", "toe_1_02_L", "toe_1_02_R"].map(point),
    };
  }
  const sourceAnchors = solver.captureAnchors(source);
  const a = pose(source, sourceAnchors, arrival);
  assert.ok(a.gapM >= 0 && a.gapM < TAP_M);
  const planted = pose(source, sourceAnchors, 0).feet;
  const times = Array.from({ length: source.duration_s * 10 + 1 }, (_, i) => i / 10);

  let wider = Infinity;
  for (const limit of [6, 10, kneeLimit.initial, 18, kneeLimit.max]) {
    // Stopping sooner follows the source until its own knee setting meets the limit.
    const map = stopSooner(arrival, departure, reset, stopFraction(source, limit));
    const u = map(arrival) / arrival;
    assert.ok(Math.abs(setup + u * u * (3 - 2 * u) * (tap - setup) - limit) < 1e-9, "stop at " + limit);
    if (limit === kneeLimit.initial) for (const t of times) assert.equal(map(t), timeAt(t));
    const b = pose(source, sourceAnchors, map(arrival));
    assert.ok(b.gapM < wider && (limit === tap ? b.gapM < TAP_M : b.gapM > 0.02), "gap at " + limit);
    wider = b.gapM;

    // The other way keeps the knees at that bend and searches for the hip bend that taps.
    const draft = hip => kneeLimitedHinge(source, limit, hip);
    const { hip, gap } = solveReach(bend => {
      const doc = draft(bend);
      return pose(doc, solver.captureAnchors(doc), arrival).gapM;
    }, source.keyframes[1].dofs.hip_flexion_R);
    assert.ok(gap >= 0 && gap < TAP_M, "tap at " + limit);
    const c = draft(hip), anchors = solver.captureAnchors(c);
    if (limit === tap) assert.deepEqual(c, source);
    assert.deepEqual([c.keyframes[0], c.keyframes.at(-1)], [source.keyframes[0], source.keyframes.at(-1)]);
    assert.deepEqual(c.keyframes.map(k => k.dofs.pelvis_anterior_tilt), source.keyframes.map(k => k.dofs.pelvis_anterior_tilt));
    const hold = pose(c, anchors, arrival);
    assert.ok(Math.abs(hold.kneeDeg - b.kneeDeg) < 0.1, "same bend as the stop at " + limit);
    if (limit <= kneeLimit.initial) assert.ok(b.kneeAheadM > 0.01 && hold.kneeAheadM < -0.02, "knee behind ankle at " + limit);

    // Scrub out and back. The solver holds no state between poses.
    const forward = times.map(t => pose(c, anchors, t));
    const backward = times.toReversed().map(t => pose(c, anchors, t)).reverse();
    for (const [i, t] of times.entries()) {
      const now = forward[i], where = limit + "° at " + t;
      assert.ok(Math.abs(now.gapM - backward[i].gapM) < 1e-9 && Math.abs(now.kneeDeg - backward[i].kneeDeg) < 1e-9, where);
      assert.ok(now.gapM > -0.002, where + " hips pass through the wall");
      assert.ok(now.kneeDeg < hold.kneeDeg + 0.1, where + " knee bend");
      assert.ok(now.pin < 0.003, where + " palms on hips");
      for (const [j, foot] of now.feet.entries()) assert.ok(foot.distanceTo(planted[j]) < 0.003, where + " foot drift");
      if (t >= arrival && t <= departure) assert.ok(now.gapM < TAP_M, where + " tap through the hold");
    }
  }
});

test("the search for another way reports a miss as a gap", () => {
  // The hips cannot reach: keep the source pose and its gap.
  assert.deepEqual(solveReach(() => 0.05, 77), { hip: 77, gap: 0.05 });
  // A millimeter of travel per degree, touching at 70°.
  const found = solveReach(hip => (70 - hip) / 1000, 77);
  assert.ok(found.gap >= 0 && found.gap < TAP_M / 3 && found.hip <= 70 && found.hip > 69);
});
