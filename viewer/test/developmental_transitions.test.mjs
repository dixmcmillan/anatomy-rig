import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const base = new URL("dist/base-figure.glb", root);
const read = path => JSON.parse(readFileSync(new URL(path, root)));

test("developmental transitions keep their supports and sequence the moving segments", {
  skip: !existsSync(base) && "run make build-rig for the skinned figure",
}, async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(base)).buffer, "");
  const solver = new RigSolver(read("schemas/rig-schema.json"), scene);
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex, position } = mesh.geometry.attributes;
  const points = Array.from({ length: position.count }, () => new Vector3());
  const patch = (pattern, minY = 0) => points.filter((_, i) =>
    pattern.test(mesh.skeleton.bones[skinIndex.getX(i)].name) && position.getY(i) >= minY);
  const lowest = group => group.reduce((a, b) => a.y < b.y ? a : b);
  const at = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const palms = [patch(/^hand_R$/), patch(/^hand_L$/)];
  const feet = [patch(/(foot|toe.*)_R$/), patch(/(foot|toe.*)_L$/)];
  const knees = [patch(/^shin_R$/, 0.3), patch(/^shin_L$/, 0.3)];
  const hip = patch(/^thigh_R$/);
  const forearm = patch(/^forearm_R$/);
  const head = patch(/^head$/);

  function sample(id, check) {
    const motion = read("motions/" + id + ".json");
    const anchors = solver.captureAnchors(motion);
    const frames = Math.round(motion.fps * motion.duration_s);
    const contacts = new Map();
    let first;
    for (let i = 0; i <= frames; i++) {
      const where = id + " frame " + i;
      solver.applyMotionAt(motion, anchors, i / motion.fps);
      points.forEach((p, j) => mesh.getVertexPosition(j, p).applyMatrix4(mesh.matrixWorld));
      if (!i) first = points.map(p => p.clone());
      if (i === frames) assert.ok(points.every((p, j) => p.distanceTo(first[j]) < 0.001), where + " seam");
      assert.ok(Math.abs(lowest(points).y) < 0.001, where + " floor");
      // Follow a particular skin point through loading, rather than finding a new lowest point each frame.
      const fixed = group => {
        const point = lowest(group);
        if (!contacts.has(group)) contacts.set(group, [point, point.clone()]);
        const [contact, start] = contacts.get(group);
        assert.ok(point.y < 0.005 && contact.distanceTo(start) < 0.005, where + " support");
      };
      check(i / frames, fixed, where);
    }
  }

  sample("low-to-high-oblique-sit", (phase, fixed, where) => {
    [palms[0], hip, knees[0], ...feet].forEach(fixed);
    if (!phase) assert.ok(lowest(forearm).y < 0.002, where);
    if (phase === 0.5) assert.ok(lowest(forearm).y > 0.025 && at("forearm_R").y > 0.19, where);
  });

  const foldedLeg = patch(/^(shin|hindfoot)_R$/);
  const leftThigh = patch(/^thigh.*_L$/);
  let pivot;
  sample("side-sit-to-all-fours", (phase, fixed, where) => {
    const knee = at("shin_R").setY(0);
    pivot ??= knee;
    assert.ok(lowest(knees[0]).y < 0.003 && knee.distanceTo(pivot) < 0.004, where + " pivot");
    if (phase >= 0.15 && phase <= 0.85) palms.forEach(fixed);
    if (lowest(leftThigh).y < 0.15) {
      assert.ok(foldedLeg.every(p => leftThigh.every(q => p.distanceToSquared(q) > 0.006 ** 2)), where + " leg gap");
    }
    if (!phase) assert.ok(lowest(hip).y < 0.005 && palms.every(p => lowest(p).y > 0.2), where);
    if (Math.abs(phase - 0.3) < 0.01) {
      assert.ok(lowest(knees[1]).y > 0.09 && feet.every(p => lowest(p).y > 0.03), where + " sweep");
    }
    if (phase === 0.5) assert.ok([...knees, ...feet].every(p => lowest(p).y < 0.004) && at("pelvis").y > 0.44, where);
  });

  const trunk = patch(/^(spine|pelvis|thigh.*_R)/);
  const followers = ["pelvis", "upper_arm_L", "hand_L", "hand_R", "head"];
  let rest;
  sample("leg-led-segmental-roll", (phase, _, where) => {
    assert.ok(lowest(trunk).y < 0.005, where + " trunk");
    rest ??= followers.map(at);
    if (phase <= 0.125) assert.ok(followers.every((name, i) => at(name).distanceTo(rest[i]) < 0.002), where + " early turn");
    if (Math.abs(phase - 0.12) < 0.002) assert.ok(at("shin_L").y > 0.35 && lowest(feet[0]).y < 0.002, where);
    if (phase === 0.3) assert.ok(at("thigh_L").z > at("thigh_R").z && at("upper_arm_L").z < at("upper_arm_R").z, where);
    if (phase === 0.5) assert.ok(at("upper_arm_L").z > at("upper_arm_R").z && lowest(head).y < 0.002, where);
  });

  const back = patch(/^spine_thoracic/);
  const arms = [forearm, patch(/^forearm_L$/)];
  sample("head-and-knee-counter-rotation", (phase, fixed, where) => {
    [...feet, ...arms].forEach(fixed);
    assert.ok(lowest(back).y < 0.002 && lowest(head).y < 0.002, where);
    const kneesX = (at("shin_L").x + at("shin_R").x) / 2;
    if (Math.abs(kneesX) > 0.02) assert.ok(kneesX * at("head").x < 0, where + " opposing paths");
    if (phase === 0.25 || phase === 0.75) {
      const side = phase === 0.25 ? -1 : 1;
      const facing = new Vector3(0, -1, 0).applyMatrix3(solver.getBoneWorldRotDeltaBl("head"));
      assert.ok(side * kneesX > 0.12 && side * facing.x < -0.7, where + " turn");
    }
  });
});
