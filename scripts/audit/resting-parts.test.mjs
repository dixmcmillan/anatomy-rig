import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { slipReader } from "./drift.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const TOUCH = 6;

// Every key, frame and half frame. Sizes in mm, +X to the figure's left, +Z forward.
// `slid` is how far each part has slid since it last came down or was restarted, NaN in the air.
async function play(id, parts, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3()).multiplyScalar(1000);
  const readers = parts.map(name => [name, slipReader(skin.groups[name].points, p => p.y)]);
  const restart = name => readers.find(([n]) => n === name)[1].reset();
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const low = {}, slid = {};
    for (const [name, reader] of readers) {
      low[name] = 1000*skin.groups[name].low;
      if (low[name] > TOUCH) reader.reset();
      slid[name] = low[name] > TOUCH ? NaN : 1000*reader.read().slip;
    }
    check({ t, low, slid, at, restart, where: id + " at " + t.toFixed(3) + " s" });
  }
}
const still = (slid, name, limit, where) =>
  assert.ok(!(slid[name] > limit), `${where}: ${name} slid ${slid[name]?.toFixed(1)} mm`);

// The ribs used to draw the whole lower arm 60 to 79 mm along the floor.
test("side-lying-open-book opens over a lower arm that lies still", async () => {
  const arm = ["arm_R", "elbow_R", "hand_R"];
  let home, opened = 0;
  await play("side-lying-open-book", arm, ({ t, low, slid, at, where }) => {
    const lower = ["upper_arm_R", "forearm_R", "hand_R"].map(at), top = at("hand_L");
    home ??= { lower, top };
    for (const name of arm) {
      assert.ok(low[name] < TOUCH, `${where}: ${name} is ${low[name].toFixed(1)} mm up`);
      still(slid, name, 5, where);
    }
    lower.forEach((p, i) => assert.ok(p.distanceTo(home.lower[i]) < 6, where + " lower arm moved"));
    opened = Math.max(opened, home.top.z - top.z);
  });
  assert.ok(opened > 1000, `top hand opens ${opened.toFixed(0)} mm`);
});

// Both feet used to swing 35 to 105 mm along the floor before they left it.
test("side-sit-to-all-fours lifts both feet before they swing and sets them straight down", async () => {
  const feet = ["foot_L", "foot_R"];
  await play("side-sit-to-all-fours", [...feet, "shin_L"], ({ t, low, slid, where }) => {
    for (const name of feet) {
      still(slid, name, 7, where);
      if ((t > 2.2 && t < 5.65) || (t > 7.1 && t < 10.55)) assert.ok(low[name] > 18, `${where}: ${name} is ${low[name].toFixed(1)} mm up`);
      if (t < 1.9 || (t > 6 && t < 6.75) || t > 10.9) assert.ok(low[name] < 2, where + " " + name + " rests");
    }
    // The left knee still has to swing in under the hip as it lands.
    still(slid, "shin_L", 20, where);
  });
});

// The seat used to turn in place, and the left foot twisted around its ankle. Now the hips roll
// forward and the long left leg slides out with them, then the heel holds for the hip lift.
test("turkish-get-up rolls on its seat with a long left leg and plants the heel for the hip lift", async () => {
  const bend = at => {
    const [hip, knee, heel] = ["thigh_L", "shin_L", "hindfoot_L"].map(at);
    return knee.clone().sub(hip).angleTo(heel.sub(knee))*180/Math.PI;
  };
  let home, last, planted, sit;
  await play("turkish-get-up", ["sit_bones", "foot_L", "foot_R"], ({ t, low, slid, at, restart, where }) => {
    const near = Math.min(t, 36.083333 - t), heel = at("hindfoot_L");
    home ??= last = { heel, near, hips: at("pelvis"), bend: bend(at) };
    still(slid, "foot_R", 6, where);
    if (near < 7.78) assert.ok(low.foot_L < 2, `${where}: left foot is ${low.foot_L.toFixed(1)} mm up`);
    // The hips start to lift at 6.333 s.
    if (near < 6.34) {
      assert.ok(low.sit_bones < 4, `${where}: seat is ${low.sit_bones.toFixed(1)} mm up`);
      still(slid, "sit_bones", 20, where);
      assert.ok(bend(at) < home.bend + 5, `${where}: left knee bends to ${bend(at).toFixed(1)} deg`);
    }
    // The heel slides straight out with the hips, and straight back on the way down.
    if (near < 5.333) {
      const out = (heel.z - last.heel.z)*(t < 18 ? 1 : -1);
      if (last.near < 5.43) assert.ok(out > -0.5, `${where}: left heel turns back ${(-out).toFixed(1)} mm`);
      assert.ok(Math.abs(heel.x - home.heel.x) < 3, where + " left heel drifts sideways");
    } else if (near < 7.78) {
      if (last.near < 5.333 || last.near >= 7.78) restart("foot_L");
      else still(slid, "foot_L", 8, where);
      planted ??= heel;
      assert.ok(heel.distanceTo(planted) < 2, where + " left heel holds");
    }
    // It leaves the floor before it sweeps.
    if (near > 8.045 && near < 9.875) assert.ok(low.foot_L > 8, `${where}: left foot is ${low.foot_L.toFixed(1)} mm up`);
    if (near < 0.3) assert.ok(heel.distanceTo(home.heel) < 2, where + " left heel starts and ends in one place");
    if (t === 5.333333) sit = { heel, hips: at("pelvis") };
    last = { heel, near };
  });
  const hips = sit.hips.z - home.hips.z, heel = sit.heel.z - home.heel.z;
  assert.ok(hips > 50 && heel > 40 && heel < 50, `hips roll ${hips.toFixed(0)} mm and the heel ${heel.toFixed(0)} mm`);
});
