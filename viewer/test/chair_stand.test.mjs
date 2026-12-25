import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, Box3, Group, LoopOnce, Triangle, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
});
const { examinerAt } = await vite.ssrLoadModule("/src/examiner.ts");
await vite.close();

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const motion = read("motions/30-second-chair-stand.json");
const keys = motion.keyframes;
const go = keys.find(k => k.label === "Go");
const stop = keys.find(k => k.label === "Stop");

test("the demonstration stops mid-rise after 30 seconds, then settles without looping", () => {
  assert.equal(motion.loop, false);
  assert.ok(motion.tags.includes("examiner"));
  assert.equal(motion.apparatus[0].id, "chair_seat");
  assert.equal(motion.apparatus[0].size_m[2], 0.4318);
  assert.ok(go.t > 0 && stop.t < motion.duration_s);
  assert.equal(stop.t - go.t, 30);
  assert.ok(keys.slice(0, keys.indexOf(go)).some(k => /stop.*arms/i.test(k.cue)));
  const seated = keys[0].dofs;
  for (const k of keys.filter(k => k.t <= go.t)) assert.deepEqual(k.dofs, seated);
  const trial = keys.filter((k, i) => k.t >= go.t && k.t < stop.t && k.label !== keys[i - 1].label);
  assert.ok(trial.length >= 5 && trial.at(-1).label === "Rise");
  for (const [i, key] of trial.entries()) {
    if (i % 2 === 0) {
      assert.equal(key.label, i ? "Rise" : "Go");
      assert.deepEqual(key.dofs, seated);
    } else {
      assert.equal(key.label, "Return");
      for (const side of ["L", "R"]) {
        assert.equal(key.dofs["knee_flexion_" + side], 0);
        assert.equal(key.dofs["hip_flexion_" + side], 0);
      }
    }
  }
  for (const side of ["L", "R"]) {
    const knee = "knee_flexion_" + side;
    assert.ok(stop.dofs[knee] > 0 && stop.dofs[knee] < seated[knee]);
  }
  assert.deepEqual(keys.at(-1).dofs, seated);
});

test("examiner cues and elapsed seconds follow the playhead across repeated poses and backward seeks", () => {
  for (const [time, cue, seconds] of [
    [stop.t, "Stop", 30], [go.t - 0.001, "Setup", 0], [go.t, "Go", 0],
    [go.t + 1, "Go", 1], [stop.t - 0.001, "Repeat", 29.999],
    [motion.duration_s, "Untimed", 30], [go.t + 12, "Repeat", 12], [0, "Setup", 0],
  ]) {
    const state = examinerAt(keys, time);
    assert.equal(state.cue, cue);
    assert.ok(Math.abs(state.elapsed - seconds) < 1e-8);
    assert.equal(state.duration, 30);
  }
  assert.equal(examinerAt(keys.filter(k => k !== stop), 8), null);
  assert.equal(examinerAt([{ label: "Stop", t: 1 }, { label: "Go", t: 2 }], 3), null);
});

for (const baked of [false, true]) {
  const file = new URL(baked ? "dist/motions/" + motion.id + ".glb" : "dist/base-figure.glb", root);
  test((baked ? "View" : "Studio") + " keeps the feet, shoulders and chair aligned through a rise and return", {
    skip: !existsSync(file) && "run make build for skinned contact checks",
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
    const viewer = Object.assign(Object.create(MovementViewer.prototype), {
      currentMotion: motion, showProps: true, apparatusGroup: new Group(),
    });
    viewer.syncApparatusProps();
    viewer.apparatusGroup.updateMatrixWorld(true);
    const parts = viewer.apparatusGroup.children[0].children.map(p => new Box3().setFromObject(p));
    const seat = parts[0], back = parts.at(-1);
    const mesh = scene.getObjectByName("AnatomyFigure");
    const { index, attributes: { skinIndex } } = mesh.geometry;
    const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
    const bone = i => mesh.skeleton.bones[skinIndex.getX(i)].name;
    const contacts = ["L", "R"].map(side => {
      const opposite = side === "L" ? "R" : "L";
      const shoulder = [];
      for (let i = 0; i < index.count; i += 3) {
        const tri = [i, i + 1, i + 2].map(j => index.getX(j));
        if (tri.some(j => bone(j) === "upper_arm_" + opposite)) {
          shoulder.push(new Triangle(...tri.map(j => skin[j])));
        }
      }
      return {
        side, shoulder, wrist: scene.getObjectByName("hand_" + side),
        fingers: skin.filter((_, i) => bone(i) === "ring_03_" + side),
        heel: skin.filter((_, i) => bone(i) === "hindfoot_" + side),
        toes: skin.filter((_, i) => bone(i).startsWith("toe_1_") && bone(i).endsWith(side)),
      };
    });

    // Include off-frame samples as well as the authored contacts and final cutoff.
    const times = new Set(keys.map(k => k.t));
    const firstReturn = keys.find(k => k.label === "Rise");
    for (let t = go.t + 0.5 / motion.fps; t < firstReturn.t; t += 0.1) times.add(t);
    const point = new Vector3();
    for (const time of [...times].sort((a, b) => a - b)) {
      if (solver) solver.applyMotionAt(motion, anchors, time);
      else mixer.setTime(time);
      scene.updateMatrixWorld(true);
      skin.forEach((p, i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld));
      assert.ok(skin.every(p => !seat.containsPoint(p) && !back.containsPoint(p)), "chair overlap at " + time);
      if (time <= go.t || time === firstReturn.t || time === motion.duration_s) {
        assert.ok(skin.some(p => seat.distanceToPoint(p) < 0.002), "seat gap at " + time);
      }
      for (const { side, heel, toes, wrist, fingers, shoulder } of contacts) {
        const where = side + " at " + time;
        for (const sole of [heel, toes]) {
          assert.ok(Math.abs(Math.min(...sole.map(p => p.y))) < 0.002, "sole " + where);
        }
        assert.ok(wrist.getWorldPosition(point).x * (side === "L" ? 1 : -1) < 0, "wrist " + where);
        assert.ok(fingers.some(p => shoulder.some(t => t.closestPointToPoint(p, point).distanceTo(p) < 0.002)),
          "opposite shoulder " + where);
      }
    }
  });
}
