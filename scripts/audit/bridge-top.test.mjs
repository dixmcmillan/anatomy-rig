import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Quaternion, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { slipReader } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const SIDES = ["L", "R"];
const mm = v => v.toFixed(1) + " mm", deg = v => v.toFixed(1) + "°";

// Lower back at rest on the floor, in every one of these clips.
const LUMBAR = -2;

// `hold` lists when the hips are up with the shoulders, hips and knees in line.
// `planted` gives each heel's fixed intervals. A heel on a slider disc rides
// 12 mm up. `hips` is the largest bend or extension allowed at the top, wider
// for the walkout because one foot is ahead of the other during each step.
const clips = {
  "glute-bridge": { hold: [[2, 4]], planted: [[0, 6]] },
  "banded-hip-abduction-bridge": { hold: [[2, 4]], planted: [[0, 7]] },
  "bridge-march": { hold: [[0, 6]], planted: { L: [[0, 6]], R: [] }, standing: ["L"] },
  "long-lever-heel-bridge": { hold: [[2, 5]], planted: [[0, 8]] },
  "hamstring-bridge-walkout": {
    hold: [[0, 0], [2, 2], [4, 4.75], [6.75, 6.75]], hips: 2, stepping: 9,
    planted: {
      L: [[0, 1], [2, 3], [4, 4.75], [5.75, 6.75], [7.75, 8.75]],
      R: [[1, 2], [3, 5.75], [6.75, 7.75]],
    },
  },
  "eccentric-slider-hamstring-curl": { hold: [[1.5, 6]], planted: [[0, 2], [6, 7.25]], lift: 12 },
  "banded-glute-bridge": { hold: [[1.5, 2.4]], planted: [[0, 4]] },
  "wall-bridge": { hold: [[1.4, 2]], planted: [[0, 3.8]] },
  // The right leg crosses over before the lift, so only the left is measured throughout.
  "hip-flexion-twist-bridge": {
    hold: [[5.2, 5.2]], planted: { L: [[0, 6.7]], R: [[0, 0], [4, 6.7]] }, standing: ["L"],
  },
  // The feet are 223 mm up, so the trunk tips further and rolls further over
  // the shoulders. The toes start off the deck and the heels rock as they land.
  "balance-platform-band-bridge": {
    hold: [[1.4, 2]], planted: [[0, 3.8]], lift: 223, rocks: true, roll: 26,
  },
};

for (const [id, { hold, planted, standing = SIDES, hips = 2, stepping, lift = 0, rocks, roll = 20 }] of Object.entries(clips)) {
  test(id + " finishes at the hips with the lower back at rest", async () => {
    const entry = entries.find(m => m.id === id);
    const { mesh, scene, mixer, action } = await loadClip(entry);
    const skin = skinReader(mesh), { bones, boneInverses } = mesh.skeleton;
    const rest = new Map(bones.map((b, i) => [b.name, new Quaternion().setFromRotationMatrix(boneInverses[i])]));
    const joint = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
    const pitch = v => Math.atan2(v.z, v.y) * 180 / Math.PI;
    // Forward lean of a bone since the standing rest pose.
    const lean = name => pitch(new Vector3(0, 1, 0).applyQuaternion(
      scene.getObjectByName(name).getWorldQuaternion(new Quaternion()).multiply(rest.get(name))));
    const turn = (a, b) => ((a - b + 540) % 360) - 180;
    const points = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
    const low = list => Math.min(...list.map(p => p.y)) * 1000;
    const back = points(/^(spine_thoracic_(upper|mid)|clavicle|scapula)/), head = points(/^head/);
    const heels = Object.fromEntries(SIDES.map(s => [s, points(new RegExp("^hindfoot_" + s))]));
    const within = (spans, t) => spans.findIndex(([a, b]) => t >= a - 1e-6 && t <= b + 1e-6);
    const anchors = {}, backSlip = slipReader(back, p => p.y);
    const heelSlip = Object.fromEntries(SIDES.map(s => [s, slipReader(heels[s], p => p.y - lift / 1000)]));
    let shoulders;

    for (const [t] of timeline(entry)) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
      const at = ` at ${t.toFixed(3)} s`;

      const lumbar = turn(lean("spine_lumbar_upper"), lean("pelvis"));
      assert.ok(Math.abs(lumbar - LUMBAR) < 3, "lower back " + deg(lumbar) + at);
      for (const [name, list] of [["upper back", back], ["head", head]])
        assert.ok(Math.abs(low(list)) < 5, `${name} ${mm(low(list))} from the floor` + at);

      // The joint rolls about 15 mm as the trunk tips over the upper back.
      const shoulder = joint("upper_arm_L");
      shoulders ??= shoulder.clone();
      const drift = Math.hypot(shoulder.x - shoulders.x, shoulder.z - shoulders.z) * 1000;
      assert.ok(drift < roll, `shoulders slide ${mm(drift)}` + at);

      // The joint can stay put while the skin under it slides, and the reverse.
      const slip = backSlip.read().slip * 1000;
      assert.ok(slip < 20, `upper back slides ${mm(slip)} along the floor` + at);

      for (const s of standing) {
        const [shoulder, hip, knee, ankle] = ["upper_arm_", "thigh_", "shin_", "hindfoot_"].map(n => joint(n + s));
        const bend = turn(lean("pelvis"), pitch(hip.clone().sub(knee)));
        if (within(hold, t) >= 0) {
          assert.ok(Math.abs(bend) < hips, `${s} hip ${deg(bend)} at the top` + at);
          const line = turn(pitch(shoulder.clone().sub(hip)), pitch(hip.clone().sub(knee)));
          assert.ok(Math.abs(line) < 2, `${s} knee ${deg(line)} off the line of the trunk` + at);
        }
        if (stepping) assert.ok(Math.abs(bend) < stepping, `${s} hip ${deg(bend)}` + at);
        // Knees track over the feet instead of falling in.
        const inward = (Math.min(Math.abs(hip.x), Math.abs(ankle.x)) - Math.abs(knee.x)) * 1000;
        assert.ok(inward < 10, `${s} knee ${mm(inward)} inside its hip and foot` + at);
      }

      for (const s of SIDES) {
        const spans = planted[s] ?? planted, span = Array.isArray(spans) ? within(spans, t) : -1;
        if (span < 0) continue;
        const gap = low(heels[s]) - lift;
        assert.ok(Math.abs(gap) < (rocks ? 3 : 2), `${s} heel ${mm(gap)} from its support` + at);
        if (rocks) {
          const slide = heelSlip[s].read().slip * 1000;
          assert.ok(slide < 5, `${s} heel slides ${mm(slide)}` + at);
          continue;
        }
        const key = s + span, anchor = anchors[key] ??= heels[s].map(p => p.clone());
        // Only the skin that bears on the floor, so a flexing ankle is free to move.
        heels[s].forEach((p, i) => {
          if (anchor[i].y * 1000 - lift > 4) return;
          const slide = Math.hypot(p.x - anchor[i].x, p.z - anchor[i].z) * 1000;
          assert.ok(slide < 2, `${s} heel slides ${mm(slide)}` + at);
        });
      }
    }
  });
}

// Arms beside the body, or out to the sides in the twist bridge, rest on the
// floor palms down and stay there as the hips lift.
for (const id of ["banded-glute-bridge", "balance-platform-band-bridge", "hip-flexion-twist-bridge"]) {
  test(id + " rests both arms on the floor", async () => {
    const entry = entries.find(m => m.id === id);
    const { mesh, scene, mixer, action } = await loadClip(entry);
    const skin = skinReader(mesh), start = {};
    const parts = SIDES.flatMap(s => Object.entries({
      "upper arm": /^upper_arm/, forearm: /^forearm_[LR]$/, "lower forearm": /^forearm_twist/,
      palm: /^(hand|palm)/, fingers: /^(index|middle|ring|pinky)/, thumb: /^thumb/,
    }).map(([name, bone]) => [s + " " + name, skin.vertices.filter(v => bone.test(v.bone) && v.bone.endsWith("_" + s))]));

    for (const [t] of timeline(entry)) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
      const at = ` at ${t.toFixed(3)} s`;
      for (const [name, list] of parts) {
        const gap = Math.min(...list.map(v => v.p.y)) * 1000;
        // The elbow carries the arm, so the skin just above it stays a little higher.
        assert.ok(gap > -4.5 && gap < (name.endsWith("upper arm") ? 9 : 5.5), `${name} ${mm(gap)} from the floor` + at);
      }
      for (const bone of SIDES.flatMap(s => ["forearm_" + s, "hand_" + s])) {
        const p = scene.getObjectByName(bone).getWorldPosition(new Vector3()), from = start[bone] ??= p.clone();
        const slide = Math.hypot(p.x - from.x, p.z - from.z) * 1000;
        assert.ok(slide < (bone.startsWith("hand") ? 5 : 13), `${bone} slides ${mm(slide)}` + at);
      }
    }
  });
}

// The trunk pitched a degree too flat through the roll, which put the hips 9 mm under.
test("hip-flexion-twist-bridge keeps the hips out of the floor", async () => {
  const entry = entries.find(m => m.id === "hip-flexion-twist-bridge");
  const { mesh, scene, mixer, action } = await loadClip(entry);
  const skin = skinReader(mesh), hips = skin.vertices.filter(v => /^(pelvis|thigh)/.test(v.bone));
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    const low = Math.min(...hips.map(v => v.p.y)) * 1000;
    assert.ok(low > -1, `hips ${mm(low)} from the floor at ${t.toFixed(3)} s`);
  }
});
