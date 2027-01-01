import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const file = new URL("../../dist/motions/floor-get-up.glb", import.meta.url);

test("floor get-up transfers support in both directions without moving the stance foot", {
  skip: !existsSync(file) && "run make build for the compiled motion",
}, async () => {
  const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
  const mixer = new AnimationMixer(scene);
  const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();

  // Measure the deformed skin against world Y = 0. The lowest point alone
  // can be a toe even while the seat and both hands are in the air.
  const mesh = scene.getObjectByName("AnatomyFigure");
  const { skinIndex } = mesh.geometry.attributes;
  const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
  const group = re => skin.filter((_, i) => re.test(mesh.skeleton.bones[skinIndex.getX(i)].name));
  const seat = group(/^(pelvis|thigh_[LR])$/);
  const elbow = group(/^(upper_arm_twist|forearm)_L$/);
  const palm = group(/^hand_L$/);
  const fingers = group(/^(index|middle|ring|pinky).*_L$/);
  const knee = group(/^(shin|patella|thigh_twist)_L$/);
  const left = group(/^(.*foot|toe.*)_L$/);
  const right = group(/^(.*foot|toe.*)_R$/);
  const head = group(/^head$/);
  const low = points => Math.min(...points.map(p => p.y));
  const patch = points => points.filter(p => p.y < 0.004).map(p => [p, p.clone()]);
  const previous = new Vector3();
  const baked = skin.map(() => new Vector3());
  const change = skin.map(() => new Vector3());
  const step = new Vector3();
  const center = points => points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
  let sole, hand, pivot, heel, kneePatch, kneeling;
  const returnPlant = 550; // The supporting palm lands on baked frame 275.
  for (let frame = 0; frame <= 798; frame++) {
    const t = frame / 60; // Baked frames and their midpoints.
    mixer.setTime(t);
    scene.updateMatrixWorld(true);
    let travel = 0;
    skin.forEach((p, i) => {
      previous.copy(p);
      mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
      travel = Math.max(travel, p.distanceTo(previous));
      if (frame % 2 === 0) {
        step.subVectors(p, baked[i]);
        // Cap changes of velocity as well as speed. A sudden stop can pass
        // the travel check even when the next pose snaps into motion.
        if (frame >= 4 && step.distanceTo(change[i]) * 30 > 1.2) {
          assert.fail(`abrupt change at ${t} for vertex ${i}`);
        }
        change[i].copy(step);
        baked[i].copy(p);
      }
    });
    if (frame) assert.ok(travel < 0.055, `jump at ${t}`);
    assert.ok(low(skin) > -0.002, `penetration at ${t}`);
    if (!frame) sole = patch(right);
    assert.ok(sole.length && sole.every(([p, start]) => p.distanceTo(start) < 0.003), `stance at ${t}`);
    if (t === 0 || t === 13.3) assert.ok(low(head) < 0.004, `supine at ${t}`);
    if (t <= 1.4 || t >= 11.8) assert.ok(low(elbow) < 0.004, `forearm at ${t}`);
    if (t <= 2.6 || t >= 10.7) {
      assert.ok(low(seat) < 0.004 && low(left) < 0.004, `seat and heel at ${t}`);
    }
    if (t === 2.6) heel = patch(left);
    if ((t >= 2.6 && t <= 3.2) || (t >= 10.05 && t <= 10.7)) {
      // Lift the free heel before sweeping it across the floor.
      for (const [p, start] of heel) {
        if (p.y < 0.004) assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.003, `heel drag at ${t}`);
      }
      if (t >= 2.7 && t <= 10.61) assert.ok(low(left) > 0.01, `heel clearance at ${t}`);
    }
    if (t <= 4.2 || frame >= returnPlant) assert.ok(low(palm) < 0.004, `palm at ${t}`);
    // Pivot on the heel of the hand before loading the flat palm.
    if ((t >= 1.4 && t <= 2.5) || (t >= 10.8 && t <= 11.8)) {
      assert.ok(low(fingers) > 0.004, `finger drag at ${t}`);
    }
    if (t === 1.4) pivot = patch(palm);
    if ((t >= 1.4 && t <= 2.6) || (t >= 10.7 && t <= 11.8)) {
      pivot = pivot.filter(([p, start]) => p.y < 0.005 && p.distanceTo(start) < 0.006);
      assert.ok(pivot.length, `lost hand pivot at ${t}`);
    }
    if (t === 2.6) hand = patch(palm);
    if ((t >= 2.6 && t <= 4.2) || (frame >= returnPlant && t <= 10.7)) {
      assert.ok(low(fingers) < 0.004, `flat hand at ${t}`);
      assert.ok(hand.length && hand.every(([p, start]) => p.distanceTo(start) < 0.003), `palm drift at ${t}`);
    }
    if ((t >= 3.4 && t <= 3.9) || (t >= 9.4 && t <= 9.88)) {
      assert.ok(low(seat) > 0.15 && low(left) > 0.01 && low(knee) > 0.02, `sweep at ${t}`);
    }
    if (t === 4.2) {
      // Follow the same patch through the shin pivot even if a third
      // vertex briefly joins it at the edge of the contact area.
      kneePatch = patch(knee).map(([p]) => p);
      kneeling = center(kneePatch);
    }
    if (t === 5.2 || t === 8.1) assert.ok(low(palm) > 0.3, `hand release at ${t}`);
    if ((t >= 4.2 && t <= 5.2) || (t >= 8.1 && frame <= returnPlant)) {
      assert.ok(low(knee) < 0.004 && center(kneePatch).distanceTo(kneeling) < 0.006, `knee drift at ${t}`);
    }
    if (t === 6.6) assert.ok(low(left) < 0.003 && low(head) > 1.45, "standing on both feet");
  }
});
