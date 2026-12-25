import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { AnimationMixer, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const low = read("motions/low-two-foot-jump-to-stick.json");
const squat = read("motions/squat-jump-to-stick.json");
const pogo = read("motions/low-pogo-hops.json");
const phase = (motion, label) => motion.keyframes.find(k => k.label === label);
const rise = (t, launch, land) => 9.81 / 2 * (t - launch) * (land - t);

function checkFlight({ keyframes, fps }, launch, land) {
  const arc = keyframes.filter(k => launch <= k.t && k.t <= land);
  assert.equal(arc.length, Math.round((land - launch) * fps) + 1);
  const start = arc[0].pelvis_offset_m;
  for (const [i, k] of arc.entries()) {
    assert.ok(Math.abs(k.t - launch - i / fps) < 1e-6);
    assert.deepEqual(k.dofs, arc[0].dofs);
    assert.deepEqual(k.pelvis_offset_m.slice(0, 2), start.slice(0, 2));
    assert.ok(Math.abs(k.pelvis_offset_m[2] - start[2] - rise(k.t, launch, land)) < 1e-6);
  }
}

test("jump names and aliases distinguish held landings from rebounds", async () => {
  const vite = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  try {
    const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
    const entries = [low, squat, pogo, read("motions/two-leg-snap-down-to-stick.json")].map(indexMovement);
    for (const [query, motion] of [
      ["low two-foot jump", low], ["two foot jump", low], ["jump squat", squat],
      ["pogo hops", pogo], ["pogo jumps", pogo], ["ankle hops", pogo],
    ]) {
      assert.equal(search(entries, query).results[0]?.entry.motion.id, motion.id, query);
    }
  } finally {
    await vite.close();
  }
});

test("the squat jump pauses in a deeper load and sticks a deeper landing", () => {
  const pause = phase(squat, "Pause");
  const push = phase(squat, "Push off");
  assert.ok(push.t - pause.t >= 0.5);
  assert.deepEqual(pause.dofs, push.dofs);
  for (const side of ["L", "R"]) {
    const knee = "knee_flexion_" + side;
    assert.ok(push.dofs[knee] > phase(low, "Push off").dofs[knee] + 20);
    assert.ok(phase(squat, "Stick").dofs[knee] > phase(low, "Stick").dofs[knee] + 10);
  }
});

for (const motion of [low, squat]) {
  const { id, fps, keyframes, duration_s: duration } = motion;
  const launch = phase(motion, "Flight"), land = phase(motion, "Land"), hold = phase(motion, "Stick");
  const push = phase(motion, "Push off"), apex = (launch.t + land.t) / 2;
  // Three frames on each side of the arc roll between flat feet and toe support.
  const flat = t => t <= launch.t - 3 / fps || t >= land.t + 3 / fps;

  test(id + " releases before heel rise, flies in a fixed shape and stops bent", () => {
    assert.equal(motion.loop, false);
    assert.equal(fps, 24);
    assert.equal(motion.ground_contact, "none");
    assert.equal(land.t - launch.t, 0.25);
    for (const k of keyframes) {
      assert.deepEqual(k.floor_pins ?? motion.floor_pins, flat(k.t) ? ["foot_L", "foot_R"] : []);
      assert.deepEqual(k.surface_pins ?? motion.surface_pins ?? [], []);
    }
    checkFlight(motion, launch.t, land.t);
    assert.ok(duration - hold.t >= 2);
    assert.ok(hold.dofs.knee_flexion_L > 40 && hold.dofs.knee_flexion_R > 40);
    for (const k of keyframes.filter(k => k.t >= hold.t)) assert.deepEqual(k.dofs, hold.dofs);
  });

  testContacts(motion, { launch: launch.t, land: land.t, flat }, samples => {
    let previous, finish;
    for (const { t, pelvis } of samples) {
      if (t > push.t && t <= apex) assert.ok(pelvis.y > previous.y, "push-off at " + t);
      if (t > apex) assert.ok(pelvis.y <= previous.y + 1e-6, "rebound at " + t);
      if (t >= hold.t) {
        finish ??= pelvis;
        assert.ok(pelvis.distanceTo(finish) < 1e-5, "hold at " + t);
      }
      previous = pelvis;
    }
  });
}

// Each 18-frame hop starts on the rising forefeet. Take off at 2, land at 12
// and brush the heels down only at the bottom of the rebound (frame 16).
const hopFrames = 18, takeoff = 2, touchdown = 12, bottom = 16;

test("pogo hops release both feet before each heel rise and loop in the same pose", () => {
  assert.equal(pogo.loop, true);
  assert.equal(pogo.fps, 50);
  assert.equal(pogo.duration_s * pogo.fps, 3 * hopFrames);
  assert.equal(pogo.ground_contact, "none");
  const { keyframes } = pogo;
  assert.deepEqual(keyframes.at(-1), { ...keyframes[0], t: pogo.duration_s });
  for (let start = 0; start < 3 * hopFrames; start += hopFrames) {
    checkFlight(pogo, (start + takeoff) / pogo.fps, (start + touchdown) / pogo.fps);
  }
  for (const k of keyframes) {
    const frame = Math.round(k.t * pogo.fps) % hopFrames;
    assert.deepEqual(k.floor_pins ?? pogo.floor_pins, frame === bottom ? ["foot_L", "foot_R"] : []);
    assert.deepEqual(k.surface_pins ?? pogo.surface_pins ?? [], []);
  }
});

testContacts(pogo, {
  periodFrames: hopFrames, launch: takeoff / pogo.fps, land: touchdown / pogo.fps,
  flat: t => t === bottom / pogo.fps,
}, samples => {
  for (let i = 1; i < samples.length; i++) {
    const { frame, pelvis } = samples[i];
    const f = frame % hopFrames;
    const rising = f <= (takeoff + touchdown) / 2 || f > bottom;
    const dy = pelvis.y - samples[i - 1].pelvis.y;
    assert.ok(rising ? dy > 0 : dy < 0, "interrupted rebound at frame " + frame);
  }
  const speed = (a, b) => (b.pelvis.y - a.pelvis.y) / (b.t - a.t);
  const incoming = speed(samples.at(-2), samples.at(-1));
  const outgoing = speed(samples[0], samples[1]);
  assert.ok(samples.at(-1).pelvis.distanceTo(samples[0].pelvis) < 1e-5, "loop position");
  assert.ok(incoming > 0.5 && Math.abs(outgoing - incoming) < 0.01, "loop velocity");
});

function testContacts(motion, { launch, land, flat, periodFrames }, checkPelvis) {
  const { id, duration_s: duration, fps } = motion;
  for (const baked of [false, true]) {
    const file = new URL(baked ? "dist/motions/" + id + ".glb" : "dist/base-figure.glb", root);
    test(id + (baked ? " baked" : " live") + " tracks both contact patches between frames", {
      skip: !existsSync(file) && "run make build for skinned figures",
    }, async () => {
      const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
      const mixer = new AnimationMixer(scene);
      if (baked) {
        const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
      const mesh = scene.getObjectByName("AnatomyFigure");
      const bone = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
      // Identify the heel in the rest pose, before captureAnchors raises it for a pogo hop.
      scene.updateMatrixWorld(true);
      const feet = ["L", "R"].map(side => {
        const ankle = bone("hindfoot_" + side);
        const skin = [];
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          const p = mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld);
          if (p.y < 0.11 && p.x * ankle.x > 0) skin.push({ i, p, heel: p.z <= ankle.z });
        }
        return { side, skin };
      });
      const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
      const anchors = solver?.captureAnchors(motion);
      const samples = [];
      const step = periodFrames ? 1 / 16 : 1 / 4;
      for (let frame = 0; frame <= duration * fps; frame += step) {
        const t = frame / fps;
        const local = periodFrames ? (frame % periodFrames) / fps : t;
        if (solver) solver.applyMotionAt(motion, anchors, t);
        else mixer.setTime(t);
        scene.updateMatrixWorld(true);
        samples.push({ frame, t, pelvis: bone("pelvis") });
        for (const foot of feet) {
          const { side, skin } = foot;
          const where = side + " at " + t;
          let floor = Infinity, heel = Infinity;
          for (const v of skin) {
            mesh.getVertexPosition(v.i, v.p).applyMatrix4(mesh.matrixWorld);
            if (!frame) v.start = v.p.clone();
            floor = Math.min(floor, v.p.y);
            if (v.heel) heel = Math.min(heel, v.p.y);
          }
          if (local > launch && local < land) {
            // Maximum error of a straight chord through the ballistic arc is g * dt² / 8.
            const tolerance = Number.isInteger(frame) ? 1e-5 : 9.81 / (8 * fps ** 2) + 1e-6;
            assert.ok(floor > 0 && Math.abs(floor - rise(local, launch, land)) < tolerance, "flight " + where);
            continue;
          }
          assert.ok(floor > -0.002 && floor < 1e-5, "support " + where);
          if (frame === 0) foot.startFloor = floor;
          if (local === launch || local === land) assert.ok(heel > 0.05, "toe pivot " + where);
          if (flat(local)) assert.ok(heel < 0.002, "heel down " + where);
          // The active patch moves from sole to forefoot. Compare each vertex with its own start.
          for (const { p, start } of skin) {
            if (motion.loop && t === duration) {
              assert.equal(p.y <= floor + 0.002, start.y <= foot.startFloor + 0.002, "loop support " + where);
            }
            if (p.y <= floor + 0.002) assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.002, "slip " + where);
          }
        }
      }
      checkPelvis(samples);
    });
  }
}
