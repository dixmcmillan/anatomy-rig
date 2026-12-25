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
const skip = read("motions/a-skip.json");
const bound = read("motions/lateral-bound-to-single-leg-stick.json");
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

test("jump searches distinguish held landings, rebounds and traveling skips", async () => {
  const vite = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  try {
    const { indexMovement, search } = await vite.ssrLoadModule("/src/discovery.ts");
    const entries = [
      low, squat, pogo, skip, bound, read("motions/two-leg-snap-down-to-stick.json"),
      read("motions/lateral-step-to-single-leg-stick.json"), read("motions/skater-lunge.json"),
      read("motions/high-knee-march.json"), read("motions/straight-leg-march.json"),
    ].map(indexMovement);
    for (const [query, motion] of [
      ["low two-foot jump", low], ["two foot jump", low], ["jump squat", squat],
      ["pogo hops", pogo], ["pogo jumps", pogo], ["ankle hops", pogo],
      ["lateral bound", bound], ["skater bound", bound], ["skater jump", bound],
      ["a skip", skip], ["a-skips", skip], ["skipping", skip], ["high knee skip", skip],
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

// The swing foot steps down only after the hopping foot has landed again.
// Frames are zero-based. A short double support separates the two swings.
const skips = [
  { hop: "L", swing: "R", lift: 6, launch: 22, land: 32, step: 42 },
  { hop: "R", swing: "L", lift: 44, launch: 58, land: 68, step: 78 },
];

test("A-skip drives the opposite knee and arm, travels through both arcs and stops", () => {
  const { keyframes, fps } = skip;
  assert.equal(skip.loop, false);
  assert.equal(skip.ground_contact, "none");
  for (const { hop, swing, launch, land } of skips) {
    const apex = keyframes[(launch + land) / 2].dofs;
    assert.ok(apex["hip_flexion_" + swing] > 75 && apex["knee_flexion_" + swing] > 75);
    assert.ok(apex["shoulder_flexion_" + hop] > 30 && apex["shoulder_flexion_" + swing] < -30);
    const start = keyframes[launch].pelvis_offset_m;
    for (let i = launch; i <= land; i++) {
      const k = keyframes[i];
      assert.equal(k.t, i / fps);
      assert.deepEqual(k.floor_pins ?? skip.floor_pins, []);
      assert.deepEqual(k.surface_pins ?? skip.surface_pins, []);
      const height = start[2] + rise(k.t, launch / fps, land / fps);
      assert.ok(Math.abs(k.pelvis_offset_m[2] - height) < 1e-6);
    }
    assert.ok(start[1] - keyframes[land].pelvis_offset_m[1] > 0.08);
  }
  assert.deepEqual(keyframes.at(-1).dofs, keyframes.at(-2).dofs);
  assert.deepEqual(keyframes.at(-1).pelvis_offset_m, keyframes.at(-2).pelvis_offset_m);
});

testFeet(skip, 1 / 16, ({ frame, foot, floor, heel, bone, where }) => {
  const { side, skin } = foot;
  const { launch, land } = skips.find(s => s.hop === side);
  const { lift, step } = skips.find(s => s.swing === side);
  if (frame === launch || frame === land) {
    assert.ok(heel > 0.04, "forefoot contact " + where);
    const z = bone("forefoot_" + side).z;
    if (frame === launch) foot.takeoff = z;
    else assert.ok(z - foot.takeoff > 0.15, "same-foot hop " + where);
  }
  if ((frame > launch && frame < land) || (frame > lift && frame < step)) {
    assert.ok(floor > 0, "clearance " + where);
    if (frame === (launch + land) / 2) assert.ok(floor > 0.035, "hop height " + where);
    return;
  }
  checkPatch(skin, floor, where, frame === land || frame === step);
}, samples => {
  for (let i = 1; i < samples.length; i++) {
    assert.ok(samples[i].pelvis.z >= samples[i - 1].pelvis.z - 1e-6, "backward step at " + samples[i].t);
  }
  assert.ok(samples.at(-1).pelvis.z - samples[0].pelvis.z > 0.7);
});

const boundLaunch = 1.56, boundLand = phase(bound, "Land left").t, boundHold = phase(bound, "Hold").t;

test("the lateral bound loads the right leg, travels left and holds a bent landing", () => {
  const { keyframes, fps } = bound;
  const push = phase(bound, "Bound");
  const flight = keyframes.filter(k => k.t >= boundLaunch && k.t <= boundLand);
  const launch = flight[0], land = flight.at(-1), hold = phase(bound, "Hold");
  assert.equal(bound.loop, false);
  assert.equal(bound.ground_contact, "none");
  assert.ok(push.dofs.knee_flexion_R > keyframes[0].dofs.knee_flexion_R + 30);
  assert.ok(launch.dofs.knee_flexion_R < push.dofs.knee_flexion_R - 30);
  assert.ok(hold.dofs.knee_flexion_L > land.dofs.knee_flexion_L + 30);
  assert.ok(bound.duration_s - hold.t >= 2);
  for (const k of keyframes) {
    // Release before heel rise. Re-pin only once the opposite heel settles.
    const pins = k.t <= 1.42 ? ["foot_R"] : k.t >= 2.02 ? ["foot_L"] : [];
    assert.deepEqual(k.floor_pins ?? bound.floor_pins, pins);
    assert.deepEqual(k.surface_pins ?? bound.surface_pins, []);
    if (k.t >= hold.t) {
      assert.deepEqual(k.dofs, hold.dofs);
      assert.deepEqual(k.pelvis_offset_m, hold.pelvis_offset_m);
    }
  }
  const travel = land.pelvis_offset_m[0] - launch.pelvis_offset_m[0];
  assert.ok(travel > 0.35 && boundLand - boundLaunch > 0.3);
  assert.equal(flight.length, Math.round((boundLand - boundLaunch) * fps) + 1);
  for (const [i, k] of flight.entries()) {
    const dx = k.pelvis_offset_m[0] - launch.pelvis_offset_m[0];
    const dz = k.pelvis_offset_m[2] - launch.pelvis_offset_m[2];
    assert.ok(Math.abs(k.t - boundLaunch - i / fps) < 1e-6);
    assert.ok(Math.abs(dx - travel * i / (flight.length - 1)) < 1e-6);
    assert.ok(Math.abs(dz - rise(k.t, boundLaunch, boundLand)) < 1e-6);
  }
});

testFeet(bound, 1 / 8, ({ t, foot, floor, heel, bone, where }) => {
  const { side, skin } = foot;
  foot.startX ??= bone("hindfoot_" + side).x;
  const support = t <= boundLaunch ? "R" : t >= boundLand ? "L" : null;
  if (!support) {
    assert.ok(floor > 0, "flight " + where);
    if (Math.abs(t - (boundLaunch + boundLand) / 2) < 0.05) assert.ok(floor > 0.10, "clearance " + where);
    return;
  }
  if (side !== support) {
    assert.ok(floor > 0.03, "free foot " + where);
    return;
  }
  if (t === boundLaunch || t === boundLand) assert.ok(heel > 0.05, "forefoot contact " + where);
  if (t >= boundHold) {
    assert.ok(heel < 0.002, "heel down " + where);
    assert.ok(bone("hindfoot_L").x - foot.startX > 0.6, "new landing anchor " + where);
  }
  checkPatch(skin, floor, where);
}, samples => {
  const finish = samples.at(-1).pelvis;
  assert.ok(finish.x - samples[0].pelvis.x > 0.8);
  for (const [i, { t, pelvis }] of samples.entries()) {
    if (i) assert.ok(pelvis.x >= samples[i - 1].pelvis.x - 1e-6, "backward glide at " + t);
    if (t >= boundHold) assert.ok(pelvis.distanceTo(finish) < 1e-5, "hold at " + t);
  }
});

function checkPatch(skin, floor, where, reset = false) {
  assert.ok(Math.abs(floor) < 0.002, "support " + where);
  // Reset at each new plant. The heel may enter the patch after the toes.
  for (const v of skin) {
    if (reset) v.anchor = null;
    if (v.p.y > floor + 0.002) continue;
    v.anchor ??= v.p.clone();
    assert.ok(Math.hypot(v.p.x - v.anchor.x, v.p.z - v.anchor.z) < 0.002, "slip " + where);
  }
}

function testContacts(motion, { launch, land, flat, periodFrames }, checkPelvis) {
  testFeet(motion, periodFrames ? 1 / 16 : 1 / 4, ({ frame, t, foot, floor, heel, where }) => {
    const { fps } = motion;
    const { skin } = foot;
    const local = periodFrames ? (frame % periodFrames) / fps : t;
    if (local > launch && local < land) {
      // Maximum error of a straight chord through the ballistic arc is g * dt² / 8.
      const tolerance = Number.isInteger(frame) ? 1e-5 : 9.81 / (8 * fps ** 2) + 1e-6;
      assert.ok(floor > 0 && Math.abs(floor - rise(local, launch, land)) < tolerance, "flight " + where);
      return;
    }
    assert.ok(floor > -0.002 && floor < 1e-5, "support " + where);
    if (frame === 0) foot.startFloor = floor;
    if (local === launch || local === land) assert.ok(heel > 0.05, "toe pivot " + where);
    if (flat(local)) assert.ok(heel < 0.002, "heel down " + where);
    // The active patch moves from sole to forefoot. Compare each vertex with its own start.
    for (const { p, start } of skin) {
      if (motion.loop && t === motion.duration_s) {
        assert.equal(p.y <= floor + 0.002, start.y <= foot.startFloor + 0.002, "loop support " + where);
      }
      if (p.y <= floor + 0.002) assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.002, "slip " + where);
    }
  }, checkPelvis);
}

function testFeet(motion, step, checkFoot, checkPelvis) {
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
      for (let frame = 0; frame <= duration * fps; frame += step) {
        const t = frame / fps;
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
          checkFoot({ frame, t, foot, floor, heel, bone, where });
        }
      }
      checkPelvis(samples);
    });
  }
}
