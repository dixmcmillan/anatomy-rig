import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const base = new URL("dist/base-figure.glb", root);

// Inclusive stance intervals at 24 fps. Keep them independent of the sampled
// height so a floating hand can't silently shorten the interval under test.
const first = [[0, 4], [20, 52], [68, 100], [116, 132]];
const second = [[0, 28], [44, 76], [92, 132]];
const diagonals = { hand_L: first, hand_R: second, foot_L: second, foot_R: first };
const palms = [[16, 56], [88, 128]];
const stances = {
  "forward-bear-crawl": diagonals,
  "backward-crab-walk": diagonals,
  "lateral-ape-step": {
    hand_L: palms, hand_R: palms,
    foot_L: [[0, 20], [36, 92], [108, 156]], foot_R: [[0, 40], [56, 112], [128, 156]],
  },
  "tripod-get-up": {
    hand_L: [], hand_R: [[0, 68]], foot_L: [[0, 180]], foot_R: [[0, 32], [56, 124], [148, 180]],
  },
};

for (const [id, schedule] of Object.entries(stances)) {
  const motion = read("motions/" + id + ".json");
  test(id + " travels once and holds its finish", () => {
    const keys = motion.keyframes;
    const start = keys[0].pelvis_offset_m;
    const end = keys.at(-1);
    assert.equal(motion.loop, false);
    assert.deepEqual(end.dofs, keys.at(-2).dofs);
    assert.deepEqual(end.pelvis_offset_m, keys.at(-2).pelvis_offset_m);
    assert.ok(end.t - keys.at(-2).t >= 0.4);
    const [x, y, z] = end.pelvis_offset_m.map((v, i) => v - start[i]);
    if (id === "forward-bear-crawl") assert.ok(y < -0.55);
    if (id === "backward-crab-walk") assert.ok(y > 0.48);
    if (id === "lateral-ape-step") assert.ok(x > 0.45);
    if (id === "tripod-get-up") assert.ok(z > 0.75);
  });

  for (const baked of [false, true]) {
    const file = baked ? new URL("dist/motions/" + id + ".glb", root) : base;
    test(id + (baked ? " baked" : " live") + " keeps the same skin patches planted through each stance", {
      skip: !existsSync(file) && "run make build for skinned figures",
    }, async () => {
      const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
      const mesh = scene.getObjectByName("AnatomyFigure");
      const { skinIndex } = mesh.geometry.attributes;
      const points = Array.from({ length: skinIndex.count }, () => new Vector3());
      const bones = points.map((_, i) => mesh.skeleton.bones[skinIndex.getX(i)].name);
      const contacts = Object.entries(schedule).map(([name, intervals]) => {
        const hand = name.startsWith("hand");
        const group = hand ? /^(hand|palm|thumb|index|middle|ring|pinky)/ : /^(.*foot|toe)/;
        const skin = points.filter((_, i) => group.test(bones[i]) && bones[i].endsWith(name.at(-1)));
        const palm = points.filter((_, i) => bones[i] === name);
        return { name, intervals, skin, palm, hand, patch: [] };
      });
      const knees = points.filter((_, i) => /^(shin|patella|thigh_twist)/.test(bones[i]));
      const seat = points.filter((_, i) => /^(pelvis|thigh_[LR])/.test(bones[i]));
      const low = group => Math.min(...group.map(p => p.y));
      const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
      const anchors = solver?.captureAnchors(motion);
      const mixer = new AnimationMixer(scene);
      if (baked) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }

      const previous = new Vector3();
      for (let frame = 0; frame <= motion.duration_s * 24; frame++) {
        const where = id + " frame " + frame;
        if (solver) solver.applyMotionAt(motion, anchors, frame / 24);
        else mixer.setTime(frame / 24);
        scene.updateMatrixWorld(true);
        let jump = 0;
        points.forEach((p, i) => {
          previous.copy(p);
          mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
          jump = Math.max(jump, previous.distanceTo(p));
        });
        if (frame) assert.ok(jump < 0.055, where + " discontinuity");
        assert.ok(low(points) > -0.002, where + " floor penetration");
        assert.ok(low(knees) > 0.015, where + " knee clearance");
        if (id === "backward-crab-walk") assert.ok(low(seat) > 0.025, where + " hip clearance");
        if (id === "tripod-get-up" && !frame) assert.ok(low(seat) < 0.003, "starts seated");

        for (const contact of contacts) {
          const { name, skin, hand, palm, intervals } = contact;
          const stance = intervals.find(([start, end]) => start <= frame && frame <= end);
          const label = where + " " + name;
          if (!stance) {
            assert.ok(low(skin) > 0.002, label + " swing clearance");
            continue;
          }
          if (frame === stance[0]) {
            contact.patch = skin.filter(p => p.y < 0.005).map(p => [p, p.clone()]);
          }
          assert.ok(low(skin) < 0.002 && (!hand || low(palm) < 0.003), label + " contact");
          for (const [p, anchor] of contact.patch) {
            assert.ok(p.distanceTo(anchor) < 0.003, label + " drift");
          }
        }
      }
    });
  }
}
