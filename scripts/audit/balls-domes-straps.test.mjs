import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, slipReader } from "./drift.mjs";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { ellipseDistance } from "./solids.mjs";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;

// Every key, frame and half frame. Distances are mm, and negative is inside.
// `pick` takes a bone pattern. `low` reads the lowest skin above the floor.
async function* poses(id) {
  const entry = entries.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const mass = massReader(clip.scene), com = new Vector3();
  const pick = pattern => {
    const points = skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
    assert.ok(points.length, "no skin for " + pattern);
    return points;
  };
  const low = points => 1000*Math.min(...points.map(p => p.y));
  // Measure to the round shell the viewer draws, which is narrower than a dome's base.
  let shell;
  if (entry.apparatus?.some(a => /^(stability_ball|balance_dome)$/.test(a.kind))) {
    const viewer = equipment(entry, clip);
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    viewer.apparatusGroup.traverse(o => { if (o.isMesh && o.geometry.type === "SphereGeometry" && o.scale.x > 0.1) shell ??= o; });
    const center = shell.getWorldPosition(new Vector3()), { x: wide, y: tall } = shell.getWorldScale(new Vector3());
    const dome = entry.apparatus[0].kind === "balance_dome";
    shell = points => 1000*Math.min(...points.filter(p => !dome || p.y > center.y)
      .map(p => ellipseDistance(Math.hypot(p.x-center.x, p.z-center.z), Math.abs(p.y-center.y), wide, tall)));
  }
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    mass(com);
    const off = 1000*outsideHull(skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p), com);
    yield { t, off, pick, low, shell };
  }
}

test("the wall ball squat keeps the ball between the back and the wall on planted feet", async () => {
  const [ball, wall] = entries.find(m => m.id === "stability-ball-hover-squat").apparatus;
  const rear = ball.position_m[1] + ball.size_m[1]/2, face = wall.position_m[1] - wall.size_m[1]/2;
  assert.ok(Math.abs(rear - face) < 0.001, "the ball is off the wall");
  let top = -Infinity, bottom = Infinity;
  const slips = {};
  for await (const { t, pick, low, shell } of poses("stability-ball-hover-squat")) {
    const back = shell(pick(/^(pelvis|spine|scapula|clavicle)/));
    assert.ok(back > -12 && back < 0, `back ${back} from the ball at ${t}`);
    assert.ok(shell(pick(/^(head|neck|upper_arm|forearm|hand|thigh_twist|shin)/)) > 60, "head, arm or leg near the ball at " + t);
    for (const side of ["L", "R"]) {
      const foot = pick(new RegExp(`^(hindfoot|midfoot|forefoot|toe_.*)_${side}$`));
      assert.ok(Math.abs(low(foot)) < 2, `foot ${side} ${low(foot)} up at ${t}`);
      const { slip } = (slips[side] ??= slipReader(foot, p => p.y)).read();
      assert.ok(slip < 0.002, `foot ${side} slides at ${t}`);
    }
    const hips = low(pick(/^pelvis$/));
    top = Math.max(top, hips);
    bottom = Math.min(bottom, hips);
  }
  // The ball stays put, so the hips' drop is how far it travels up the back.
  assert.ok(top - bottom > 250, `the hips only lower ${top - bottom}`);
});

// The seat is on the floor with the top of the pelvis at the base of the dome,
// so the dome carries the arch of the spine and the pelvis stays beside it.
test("the dome crunch sits on the floor and keeps the low back on the dome while the ribs lift", async () => {
  let ribs = 0;
  for await (const { t, pick, low, shell } of poses("balance-dome-myotatic-crunch")) {
    const seat = low(pick(/^(pelvis|thigh_[LR])$/)), pelvis = shell(pick(/^pelvis$/));
    assert.ok(seat > -1 && seat < 2, `seat ${seat} from the floor at ${t}`);
    assert.ok(pelvis > 20 && pelvis < 45, `pelvis ${pelvis} from the dome at ${t}`);
    const back = shell(pick(/^spine_lumbar_lower$/));
    assert.ok(back > -12 && back < 0, `low back ${back} from the dome at ${t}`);
    const upper = shell(pick(/^spine_thoracic_(lower|mid)$/));
    if (t === 0 || t === 5) assert.ok(upper < 0 && upper > -12, `upper back ${upper} from the dome at ${t}`);
    ribs = Math.max(ribs, shell(pick(/^spine_thoracic_mid$/)));
    assert.ok(low(pick(/^(head|hand|middle)/)) > 25, "head or hands near the floor at " + t);
    for (const side of ["L", "R"]) assert.ok(Math.abs(low(pick(new RegExp(`foot_${side}$`)))) < 3, "foot at " + t);
  }
  assert.ok(ribs > 100, `the ribs only lift ${ribs}`);
});

test("the ball hip circle rests both palms and balances on them and the left leg", async () => {
  const slips = {};
  for await (const { t, off, pick, low, shell } of poses("prone-ball-hip-car")) {
    assert.ok(off < 1, off + " off balance at " + t);
    for (const side of ["L", "R"]) {
      const palm = pick(new RegExp(`^(hand|palm_.*)_${side}$`)), hand = pick(new RegExp(`^(hand|palm|thumb|index|middle|ring|pinky).*_${side}$`));
      assert.ok(Math.abs(low(palm)) < 1.5, `palm ${side} ${low(palm)} up at ${t}`);
      assert.ok(shell(hand) > 50, `hand ${side} near the ball at ${t}`);
      const { slip } = (slips[side] ??= slipReader(hand, p => p.y)).read();
      assert.ok(slip < 0.003, `hand ${side} slides at ${t}`);
    }
    const chest = shell(pick(/^(spine|scapula|clavicle)/));
    assert.ok(chest > -18 && chest < 0, `chest ${chest} from the ball at ${t}`);
  }
});

// The toes of a pointed foot used to prop the shin up, so only the knee touched.
// The toes stay a little higher than the instep because the skin does not squash.
for (const [id, sides] of [
  ["kneeling-suspension-triceps-extension", "LR"],
  ["quadruped-overhead-band-row", "LR"],
  ["prone-ball-shoulder-car", "LR"],
  ["prone-ball-hip-car", "L"],
]) test(id + " lays the kneeling shin and foot on the floor", async () => {
  for await (const { t, pick, low } of poses(id)) for (const side of sides) {
    for (const [name, pattern, most] of [["knee", "(shin|patella|thigh_twist)", 3], ["instep", "(hindfoot|midfoot|forefoot)", 6], ["toes", "toe_.*", 16]]) {
      const mm = low(pick(new RegExp(`^${pattern}_${side}$`)));
      assert.ok(mm > -2 && mm < most, `${name} ${side} ${mm} up at ${t}`);
    }
  }
});
