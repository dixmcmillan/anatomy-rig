import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { RigSolver } from "../dist-lib/index.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { comparisonFor, trunkVariation } = await vite.ssrLoadModule("/src/comparisons.ts");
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
  for (const [first, second, start, end] of [
    ["straight-knee-heel-drop-off-a-step", "bent-knee-heel-drop-off-a-step", "Pause", "Rise"],
    ["hip-led-squat", "bodyweight-squat", "Pause", "Stand"],
    ["banded-ankle-dorsiflexion-mobilization", "elevated-foot-banded-ankle-rock", "Pause", "Rock back"],
  ]) {
    const a = motion(first), b = motion(second);
    const forward = comparisonFor(first), reverse = comparisonFor(second);
    assert.equal(forward.clip, second);
    assert.equal(reverse.clip, first);
    const at = (doc, label) => doc.keyframes.find(k => k.label === label).t;
    assert.equal(forward.moment, at(a, start));
    assert.equal(reverse.moment, at(b, second === "bodyweight-squat" ? "Bottom hold" : start));
    assert.equal(forward.timeAt(forward.moment), reverse.moment);
    assert.equal(forward.timeAt(at(a, end)), at(b, end));
    assert.equal(forward.timeAt(a.duration_s), b.duration_s);
    let previous = -1;
    for (let i = 0; i <= 64; i++) {
      const t = a.duration_s * i / 64;
      const mapped = forward.timeAt(t);
      assert.ok(mapped > previous);
      assert.ok(Math.abs(reverse.timeAt(mapped) - t) < 1e-9);
      if (first !== "hip-led-squat") assert.ok(Math.abs(mapped - t) < 1e-9);
      previous = mapped;
    }
  }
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
