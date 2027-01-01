import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const base = new URL("dist/base-figure.glb", root);
const read = path => JSON.parse(readFileSync(new URL(path, root)));

test("Pilates mat supports stay grounded through the roll, exchange, kick and side bend", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex } = mesh.geometry.attributes;
  const points = Array.from({ length: skinIndex.count }, () => new Vector3());
  const patch = pattern => points.filter((_, i) => pattern.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
  const seat = patch(/^(pelvis|thigh_[LR]|spine_lumbar_lower)$/);
  const head = patch(/^head$/);
  const hands = ["L", "R"].map(s => patch(new RegExp("^(hand|palm|thumb|index|middle|ring|pinky).*_" + s + "$")));
  const heels = ["L", "R"].map(s => patch(new RegExp("^hindfoot_" + s + "$")));
  const shins = ["L", "R"].map(s => patch(new RegExp("^shin_" + s + "$")));
  const lowest = group => group.reduce((a, b) => a.y < b.y ? a : b);
  const touching = (a, b) => a.some(p => b.some(q => p.distanceToSquared(q) < 0.005 ** 2));
  const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());

  // `carried` supports slide with the hips, so follow their skin from the hip.
  function sample(slug, supports, check, carried = false) {
    const motion = read("motions/pilates-" + slug + ".json");
    const anchors = solver.captureAnchors(motion);
    const frames = Math.round(motion.duration_s * motion.fps);
    // Follow the same skin points to catch sliding as well as loss of contact.
    const fixed = [], travel = new Vector3();
    let initial, previous, hip;
    for (let frame = 0; frame <= frames; frame++) {
      const t = frame / motion.fps;
      const where = slug + " at " + t;
      solver.applyMotionAt(motion, anchors, t);
      points.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
      if (!frame) {
        initial = points.map(p => p.clone());
        previous = points.map(p => p.clone());
        for (const group of supports) {
          const point = lowest(group);
          fixed.push({ point, start: point.clone() });
        }
      }
      if (carried) {
        hip ??= at("thigh_L");
        travel.subVectors(at("thigh_L"), hip).setY(0);
      }
      // In side lying the trunk slopes down from the shoulder, so the hip settles a little higher.
      const seatGap = slug.startsWith("side-kick") ? 0.0125 : 0.003;
      assert.ok(Math.abs(lowest(points).y) < 0.001 && lowest(seat).y < seatGap, where + " mat");
      for (const { point, start } of fixed) {
        assert.ok(point.y < 0.004 && point.distanceTo(start.clone().add(travel)) < 0.004, where + " support");
      }
      assert.ok(points.every((p, i) => p.distanceTo(previous[i]) < 0.09), where + " jump");
      if (frame === frames) assert.ok(points.every((p, i) => p.distanceTo(initial[i]) < 0.001), where + " seam");
      points.forEach((p, i) => previous[i].copy(p));
      check(frame / frames, where);
    }
  }

  sample("roll-up", heels, (phase, where) => {
    if (phase === 0) assert.ok(lowest(head).y < 0.002, where);
    if (phase === 0.5) assert.ok(at("head").z > at("shin_L").z && at("middle_03_L").z > at("hindfoot_L").z, where);
    assert.ok(hands.every(hand => lowest(hand).y > 0.1), where);
  }, true);

  const innerLeft = patch(/^(thigh_twist|shin|hindfoot)_L$/);
  const innerRight = patch(/^(thigh_twist|shin|hindfoot)_R$/);
  sample("single-straight-leg-stretch", [], (phase, where) => {
    assert.ok(lowest(head).y > 0.2 && heels.every(heel => lowest(heel).y > 0.3), where);
    assert.ok(innerLeft.every(p => p.x > 0) && innerRight.every(p => p.x < 0), where + " exchange");
    if (phase === 0 || phase === 0.5) {
      const high = phase === 0 ? 1 : 0;
      assert.ok(lowest(heels[high]).y > lowest(heels[1 - high]).y + 0.5, where);
      for (const hand of hands) assert.ok(touching(hand, shins[high]), where + " calf");
    }
  });

  const lowerArm = patch(/^(upper_arm|forearm).*_R$/);
  const lowerFoot = patch(/^(.*foot|toe.*)_R$/);
  let hips, forward = false, back = false;
  sample("side-kick-front-and-back", [shins[1], lowerFoot, lowerArm, ...hands], (phase, where) => {
    const headBlock = read("motions/pilates-side-kick-front-and-back.json").apparatus.at(-1);
    assert.ok(Math.abs(lowest(head).y - headBlock.position_m[2] - headBlock.size_m[2]) < 0.003, where + " head support");
    hips ??= [at("thigh_L"), at("thigh_R")];
    assert.ok(at("thigh_L").distanceTo(hips[0]) < 0.002 && at("thigh_R").distanceTo(hips[1]) < 0.002, where + " hips");
    assert.ok(lowest(shins[0]).y > 0.18 && shins[1].every(p => p.y < 0.13), where);
    const z = at("hindfoot_L").z;
    if (z > 0.75) forward = true;
    if (forward && z < -0.15) back = true;
  });
  assert.ok(back, "the top leg sweeps forward then behind the hips");

  sample("mermaid-side-bend", [...shins, patch(/^thigh_L$/), patch(/^thigh_R$/), patch(/^middle_03_L$/)], (phase, where) => {
    if (phase === 0.5) assert.ok(at("head").x > 0.25 && at("middle_03_R").x > at("head").x, where + " arc");
  });
});
