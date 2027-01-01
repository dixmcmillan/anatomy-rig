import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Line3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { GLTFLoader } from "../../viewer/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../../viewer/dist-lib/index.js";
import { capsuleGap } from "../../viewer/test/rigid-grip.mjs";
import { equipment } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const id = "cane-assisted-walking";
const read = path => JSON.parse(readFileSync(path));
const motion = read("motions/" + id + ".json");
const entry = read("dist/motions/manifest.json").motions.find(m => m.id === id);
const track = motion.accessories[0].tip_track;
const same = (a, b) => JSON.stringify(a.position_m) === JSON.stringify(b.position_m);
const plants = track.slice(1).flatMap((b, i) => same(track[i], b) ? [[track[i].t, b.t]] : []);
// A track that ends planted holds its last position to the end of the clip.
if (plants.at(-1)[1] < motion.duration_s || track.at(-1).t < motion.duration_s) plants.push([track.at(-1).t, motion.duration_s]);
const pinned = (t, foot) => [motion.keyframes.findLast(k => k.t <= t), motion.keyframes.find(k => k.t >= t)]
  .every(k => k.floor_pins.includes(foot));
// A pin holds the whole sole still. The heel strike before it and the toe-off after it are keyed in the joints.
const flat = side => {
  const on = motion.keyframes.map(k => k.floor_pins.includes("foot_" + side));
  const edge = (from, to) => motion.keyframes.flatMap((k, i) => i && on[i - 1] === from && on[i] === to ? [motion.keyframes[i - !to].t] : []);
  return { starts: edge(false, true), ends: edge(true, false) };
};
const contact = 0.0015, deg = 180 / Math.PI;

async function studioClip() {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync("dist/base-figure.glb")).buffer, "");
  const solver = new RigSolver(read("dist/rig-schema.json"), scene);
  const anchors = solver.captureAnchors(motion);
  const action = { time: 0, getClip: () => ({ duration: motion.duration_s }) };
  return { scene, mesh: scene.getObjectByName("AnatomyFigure"), action, mixer: { update: () => solver.applyMotionAt(motion, anchors, action.time) } };
}

for (const [mode, load] of [["Studio", studioClip], ["baked", () => loadClip(entry)]]) {
  test(mode + " cane keeps its length, plants its tip and stays in the hand", async t => {
    const clip = await load();
    const skin = skinReader(clip.mesh);
    const viewer = equipment(entry, clip);
    const hand = skin.groups.hand_R.faces;
    const legs = ["foot_L", "shin_L", "foot_R", "shin_R", "sit_bones"].flatMap(name => skin.groups[name].points);
    const peak = {};
    const most = (key, value) => { peak[key] = Math.max(peak[key] ?? -Infinity, value); };
    const least = (key, value) => { peak[key] = Math.min(peak[key] ?? Infinity, value); };

    function pose(time) {
      clip.action.time = time;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      viewer.updateProps();
      viewer.propGroup.updateMatrixWorld(true);
      const cane = viewer.accessoryBindings[0].objs[0];
      const { palmCenter, palmNormal, fingerDir, radialDir } = viewer.getHandBasis("R");
      const at = name => cane.getObjectByName(name).getWorldPosition(new Vector3());
      const handle = cane.getObjectByName("handle");
      const { radius } = handle.geometry.parameters;
      const axis = new Vector3(0, 1, 0).transformDirection(handle.matrixWorld);
      const half = handle.geometry.parameters.height / 2;
      // The straight part of the capsule. Its rounded ends reach a radius further.
      return {
        cane, at, radius, radialDir, axis,
        // Measured from the posed hand, independently of where the cane was drawn.
        palm: palmCenter.clone().addScaledVector(palmNormal, 0.008).addScaledVector(fingerDir, 0.006),
        grip: cane.gripPoint.getWorldPosition(new Vector3()),
        cap: at("cap"),
        handle: [at("handle").addScaledVector(axis, -half), at("handle").addScaledVector(axis, half)],
      };
    }

    const capRadius = pose(0).cane.getObjectByName("cap").geometry.parameters.radius;
    const length = pose(0).grip.distanceTo(pose(0).cap);
    const planted = {}, soles = { L: [], R: [] }, sway = { pelvis: [], chest: [] }, near = new Vector3(), line = new Line3(), seen = [];
    let tip;
    for (const [time] of timeline(entry)) {
      const p = pose(time), where = mode + " at " + time + " s";
      skin.read();
      seen.push([time, p.grip.clone(), p.cap.clone()]);
      most("grip error", p.palm.distanceTo(p.grip));
      most("grip angle", p.radialDir.angleTo(p.axis.dot(p.radialDir) < 0 ? p.axis.negate() : p.axis));
      most("length change", Math.abs(p.grip.distanceTo(p.cap) - length));
      const clearance = p.cap.y - capRadius;
      const plant = plants.find(([a, b]) => time >= a && time <= b);
      if (plant) {
        if (tip?.plant !== plant) tip = { plant, start: p.cap.clone() };
        most("tip drift", p.cap.distanceTo(tip.start));
        most("tip gap", Math.abs(clearance));
        most("planted tilt", p.at("shaft").sub(p.cap).angleTo(new Vector3(0, 1, 0)));
      } else {
        assert.ok(clearance > 0, where + " swinging tip touches the floor");
        most("swing clearance", clearance);
      }
      const shaft = [p.cap, p.at("shaft").multiplyScalar(2).sub(p.cap)];
      const { radiusTop } = p.cane.getObjectByName("shaft").geometry.parameters;
      for (const [[a, b], r] of [[shaft, radiusTop], [p.handle, p.radius]]) {
        line.set(a, b);
        for (const q of legs) least("leg gap", line.closestPointToPoint(q, true, near).distanceTo(q) - r);
      }
      const wrap = capsuleGap(hand, ...p.handle, p.radius);
      least("closest hand", wrap);
      most("loosest hand", wrap);
      least("shaft to hand", capsuleGap(hand, ...shaft, radiusTop));
      for (const part of ["foot", "shin"]) for (const other of ["foot", "shin"]) {
        assert.equal(insideCount(skin.groups[part + "_L"], skin.groups[other + "_R"]), 0, where + " legs cross");
      }
      const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
      sway.pelvis.push(bone("pelvis").x);
      sway.chest.push(bone("neck_lower").x);
      // How far the hand hangs outside its own shoulder.
      most("hand outside shoulder", bone("upper_arm_R").x - p.palm.x);
      for (const side of ["L", "R"]) {
        const foot = skin.groups["foot_" + side];
        const ankle = bone("hindfoot_" + side), ball = bone("forefoot_" + side);
        soles[side].push({
          time, low: foot.low, ankle,
          pitch: Math.atan2(ankle.y - ball.y, ball.z - ankle.z),
          touching: foot.points.flatMap((q, i) => q.y < contact ? [[i, q.x, q.z]] : []),
        });
        if (!pinned(time, "foot_" + side)) { delete planted[side]; continue; }
        planted[side] ??= foot.points.filter(q => Math.abs(q.y) < 0.0015).map(q => [q, q.clone()]);
        assert.ok(planted[side].length > 3, where + " sole contact " + side);
        most("sole height " + side, Math.abs(foot.low));
        for (const [q, start] of planted[side]) most("sole drift " + side, q.distanceTo(start));
      }
    }
    // Roll onto the heel and off the toes, without the foot creeping along the floor.
    const level = soles.L[0].pitch;
    for (const side of ["L", "R"]) {
      const { starts, ends } = flat(side), samples = soles[side];
      const touches = s => s.low < contact;
      // The points on the floor at the flat end of a roll. The ones that stay down must stay put.
      const roll = (from, step, name) => {
        let i = samples.findIndex(s => Math.abs(s.time - from) < 1e-9), x0 = 0, z0 = 0;
        for (; samples[i + step] && touches(samples[i + step]); i += step) {
          const before = new Map(samples[i].touching.map(([id, x, z]) => [id, [x, z]]));
          const moves = samples[i + step].touching.filter(([id]) => before.has(id))
            .map(([id, x, z]) => [x - before.get(id)[0], z - before.get(id)[1]])
            .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
          if (!moves.length) continue;
          // Add up the least moved point of each pair of frames, as the contact travels along the foot.
          x0 += moves[0][0];
          z0 += moves[0][1];
          most(name + " creep", Math.hypot(x0, z0));
          most("roll depth", -samples[i].low);
        }
        return samples[i];
      };
      for (const t of starts) {
        const landed = roll(t, -1, "heel"), last = t === flat("L").starts.at(-1);
        // The closing step only comes level with the other foot, so it lands flatter.
        if (!last) least("heel strike angle", level - landed.pitch);
        if (side === "L") {
          const plant = plants.find(([a]) => Math.abs(a - landed.time) < 0.03);
          assert.ok(plant, mode + " cane lands with the left heel at " + landed.time);
          const ankle = samples.find(s => Math.abs(s.time - t) < 1e-9).ankle;
          const ahead = -track.find(k => k.t === plant[0]).position_m[1] - ankle.z;
          most("tip ahead of left ankle", ahead);
          least("tip behind left ankle", ahead);
        }
      }
      for (const t of ends) {
        const left = roll(t, 1, "toe");
        least("toe-off angle", left.pitch - level);
        if (side === "L") assert.ok(plants.some(([, b]) => Math.abs(b - left.time) < 0.03), mode + " cane lifts with the left toes at " + left.time);
      }
    }
    for (const [part, xs] of Object.entries(sway)) peak[part + " sway"] = Math.max(...xs.map(Math.abs));
    // A flat disk as wide as this cap, centered on the same contact point, digs its edge in.
    peak["flat cap depth"] = capRadius * Math.sin(peak["planted tilt"]);

    // Jump around the clip. Each pose must match the one reached in order.
    for (let i = 0; i < seen.length; i += 1) {
      const [time, grip, cap] = seen[(i * 197) % seen.length];
      const p = pose(time);
      most("seek change", Math.max(p.grip.distanceTo(grip), p.cap.distanceTo(cap)));
    }
    t.diagnostic(JSON.stringify(Object.fromEntries(Object.entries(peak).map(([k, v]) =>
      [k, /angle|tilt/.test(k) ? +(v * 180 / Math.PI).toFixed(3) + " deg" : +(v * 1000).toFixed(3) + " mm"]))));
    const limit = (key, mm) => assert.ok(peak[key] * 1000 <= mm, key + " (mm) " + peak[key] * 1000);
    limit("grip error", 1.5);
    limit("length change", 0.001);
    limit("tip drift", 0.001);
    limit("tip gap", 0.001);
    limit("seek change", 0.001);
    limit("loosest hand", 1.5);
    limit("pelvis sway", 30);
    limit("chest sway", 30);
    limit("hand outside shoulder", 140);
    limit("tip ahead of left ankle", 50);
    limit("heel creep", 1.5);
    limit("toe creep", 1.5);
    limit("roll depth", 1);
    assert.ok(peak["tip behind left ankle"] > 0, "tip lands behind the left ankle");
    assert.ok(peak["heel strike angle"] * deg > 12, "a foot lands flat");
    assert.ok(peak["toe-off angle"] * deg > 20, "a foot leaves flat");
    for (const side of ["L", "R"]) {
      limit("sole height " + side, 0.2);
      limit("sole drift " + side, 0.5);
    }
    assert.ok(peak["grip angle"] < 0.01, "handle turns in the hand");
    assert.ok(peak["swing clearance"] > 0.03 && peak["swing clearance"] < 0.05, "swing height");
    assert.ok(peak["leg gap"] > 0.08, "cane near a leg");
    assert.ok(peak["closest hand"] > 0 && peak["shaft to hand"] > 0, "hand passes through the cane");
    assert.ok(peak["flat cap depth"] > 0.002, "the rounded cap matters at this tilt");
  });
}
