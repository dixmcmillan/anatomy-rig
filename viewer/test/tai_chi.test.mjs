import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root)));

// Frames at 25 fps. The left heel turn between bow steps is not a third step.
const bowSteps = [["L", 25, 60], ["R", 175, 220]];
const forms = {
  "brush-knee": { steps: bowSteps, highHands: { 95: "R", 255: "L" } },
  "part-the-wild-horses-mane": { steps: bowSteps, highHands: { 95: "L", 255: "R" } },
  "cloud-hands": {
    steps: [["L", 32, 62], ["R", 94, 124], ["L", 156, 186], ["R", 218, 248]],
    highHands: { 45: "R", 107: "L", 169: "R", 231: "L" },
  },
  "repulse-monkey": { steps: [["L", 35, 75], ["R", 140, 180]], highHands: { 105: "R", 210: "L" } },
};

for (const [id, { steps, highHands }] of Object.entries(forms)) {
  const motion = read("motions/" + id + ".json");
  const forward = steps === bowSteps;
  const lateral = id === "cloud-hands";
  test(id + " turns continuously and holds its final stance", () => {
    const keys = motion.keyframes;
    assert.equal(motion.loop, false);
    assert.equal(motion.fps, 25);
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      assert.ok(Math.abs(b.heading_deg - a.heading_deg) < 12, "heading at " + b.t);
      assert.ok(a.floor_pins.some(pin => b.floor_pins.includes(pin)), "support at " + b.t);
    }
    const [last, held] = keys.slice(-2);
    assert.ok(held.t - last.t >= 0.5);
    assert.deepEqual(held, { ...last, t: held.t });
    const [x, y] = held.pelvis_offset_m.map((v, i) => v - keys[0].pelvis_offset_m[i]);
    assert.ok(lateral ? x > 0.4 : forward ? y < -0.45 : y > 0.48);
  });

  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked" : " live") + " transfers before each step and keeps the support sole fixed", {
      skip: !existsSync(file) && "run make build for mesh checks",
    }, async () => {
      const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
      const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
      const anchors = solver?.captureAnchors(motion);
      const mixer = new AnimationMixer(scene);
      if (baked) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
      const mesh = scene.getObjectByName("AnatomyFigure");
      const { skinIndex } = mesh.geometry.attributes;
      const soles = { L: [], R: [] };
      for (let i = 0; i < skinIndex.count; i++) {
        const name = mesh.skeleton.bones[skinIndex.getX(i)].name;
        if (/^(.*foot|toe.*)_[LR]$/.test(name)) soles[name.at(-1)].push([i, new Vector3()]);
      }
      const bone = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      const planted = {}, previous = {};
      // Half frames exercise the baked interpolator as well as the authored spans.
      for (let frame = 0; frame <= motion.duration_s * motion.fps; frame += 0.5) {
        const t = frame / motion.fps;
        if (solver) solver.applyMotionAt(motion, anchors, t);
        else mixer.setTime(t);
        scene.updateMatrixWorld(true);
        for (const side of ["L", "R"]) {
          const where = id + " " + side + " at " + t;
          const hand = bone("middle_03_" + side);
          if (frame) assert.ok(hand.distanceTo(previous[side]) < 0.04, where + " hand jump");
          previous[side] = hand;
          if (highHands[frame] === side) {
            const high = bone("middle_01_" + side);
            const lowHand = bone(side === "L" ? "middle_01_R" : "middle_01_L");
            assert.ok(high.y - lowHand.y > 0.22, where + " hand exchange");
            const radial = bone("index_01_" + side).sub(bone("pinky_01_" + side));
            const palm = high.sub(bone("hand_" + side)).cross(radial).normalize().multiplyScalar(side === "L" ? 1 : -1);
            assert.ok(id === "part-the-wild-horses-mane" ? palm.y > 0.65 : palm.z > 0.75, where + " palm direction");
          }
          const foot = soles[side];
          let low = Infinity;
          for (const [i, p] of foot) {
            mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
            low = Math.min(low, p.y);
          }
          assert.ok(low > -0.001, where + " floor penetration");
          const swing = steps.find(([s, start, end]) => s === side && start <= frame && frame <= end);
          if (swing && frame === swing[1]) {
            const stance = bone(side === "L" ? "hindfoot_R" : "hindfoot_L");
            const pelvis = bone("pelvis");
            assert.ok(Math.abs(pelvis.x - stance.x) < 0.04 && Math.abs(pelvis.z - stance.z) < 0.05, where + " shift");
          }
          if (swing && frame > swing[1] && frame < swing[2]) {
            if (frame === (swing[1] + swing[2]) / 2) assert.ok(low > 0.03, where + " swing");
            delete planted[side];
            continue;
          }
          assert.ok(low < 0.002, where + " contact");
          if (forward && side === "L") {
            if (frame === 130) assert.ok(bone("forefoot_L").y > 0.04, where + " lift toes to pivot");
            if (frame === 140) assert.ok(bone("forefoot_L").x - bone("hindfoot_L").x > 0.04, where + " turn out");
            if (frame > 120 && frame < 140) {
              delete planted[side];
              continue;
            }
          }
          // Track the very same skin vertices through weight acceptance and the next step.
          planted[side] ??= foot.filter(([, p]) => p.y < 0.006).map(([, p]) => [p, p.clone()]);
          for (const [p, anchor] of planted[side]) {
            assert.ok(p.distanceTo(anchor) < 0.002, where + " sole drift");
          }
        }
      }
    });
  }
}
