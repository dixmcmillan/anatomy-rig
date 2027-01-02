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
  // A ball with travel moves, so read where it is drawn at every pose.
  let shell, ball;
  if (entry.apparatus?.some(a => /^(stability_ball|balance_dome)$/.test(a.kind))) {
    const viewer = equipment(entry, clip), center = new Vector3(), size = new Vector3();
    let mesh;
    ball = () => {
      viewer.updateProps();
      viewer.propGroup.updateMatrixWorld(true);
      viewer.apparatusGroup.traverse(o => { if (o.isMesh && o.geometry.type === "SphereGeometry" && o.scale.x > 0.1) mesh ??= o; });
      mesh.getWorldPosition(center);
      mesh.getWorldScale(size);
      return { center, radius: size.y, turn: mesh.parent.rotation.x };
    };
    const dome = entry.apparatus[0].kind === "balance_dome";
    shell = points => 1000*Math.min(...points.filter(p => !dome || p.y > center.y)
      .map(p => ellipseDistance(Math.hypot(p.x-center.x, p.z-center.z), Math.abs(p.y-center.y), size.x, size.y)));
  }
  const height = bone => 1000*clip.scene.getObjectByName(bone).getWorldPosition(new Vector3()).y;
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    mass(com);
    const off = 1000*outsideHull(skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p), com);
    yield { t, off, pick, low, shell, height, ball: ball?.() };
  }
}

// A ball between a back and a wall rolls on both, so its centre moves half as far as the back does.
// The trunk keeps its angle here, so the back moves as far as the hips.
test("the wall ball squat rolls the ball down the wall and back up, between the back and the wall on planted feet", async context => {
  const [, wall] = entries.find(m => m.id === "stability-ball-hover-squat").apparatus;
  const face = -(wall.position_m[1] - wall.size_m[1]/2);
  const slips = {}, seen = { back: [], wall: [], half: [] };
  let start, lowest = 0, last;
  for await (const { t, pick, low, shell, height, ball } of poses("stability-ball-hover-squat")) {
    const onWall = 1000*(ball.center.z - ball.radius - face);
    assert.ok(Math.abs(onWall) < 0.5, `the ball is ${onWall} off the wall at ${t}`);
    const back = shell(pick(/^(pelvis|spine|scapula|clavicle)/));
    assert.ok(back > -12 && back < 0, `back ${back} from the ball at ${t}`);
    assert.ok(shell(pick(/^(head|neck|upper_arm|forearm|hand|thigh_twist|shin)/)) > 60, "head, arm or leg near the ball at " + t);
    for (const side of ["L", "R"]) {
      const foot = pick(new RegExp(`^(hindfoot|midfoot|forefoot|toe_.*)_${side}$`));
      assert.ok(Math.abs(low(foot)) < 2, `foot ${side} ${low(foot)} up at ${t}`);
      const { slip } = (slips[side] ??= slipReader(foot, p => p.y)).read();
      assert.ok(slip < 0.002, `foot ${side} slides at ${t}`);
    }
    start ??= { hips: height("pelvis"), ball: ball.center.y };
    const drop = start.hips - height("pelvis"), travel = 1000*(ball.center.y - start.ball);
    assert.ok(Math.abs(travel + drop/2) < 1, `the ball moved ${travel} while the hips lowered ${drop} at ${t}`);
    assert.ok(Math.abs(ball.turn + travel/1000/ball.radius) < 1e-9, "the ball slips on the wall at " + t);
    lowest = Math.min(lowest, travel);
    last = travel;
    seen.back.push(back);
    seen.wall.push(onWall);
    seen.half.push(travel + drop/2);
  }
  assert.ok(lowest < -125, `the ball only comes down ${-lowest}`);
  assert.ok(Math.abs(last) < 0.1, "the ball ends where it started");
  const range = list => Math.min(...list).toFixed(2) + " to " + Math.max(...list).toFixed(2);
  context.diagnostic(`back to ball ${range(seen.back)} mm, ball to wall ${range(seen.wall)} mm, ` +
    `ball travel minus half the hip drop ${range(seen.half)} mm, ball comes down ${(-lowest).toFixed(1)} mm`);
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
