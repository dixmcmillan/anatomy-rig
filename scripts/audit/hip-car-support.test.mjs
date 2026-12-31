import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

async function sample(id) {
  const entry = motions.find(m => m.id === id);
  const { mesh, scene, action, mixer } = await loadClip(entry);
  const skin = skinReader(mesh);
  const bone = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  const points = re => skin.vertices.filter(v => re.test(v.bone)).map(v => v.p);
  function* frames() {
    for (const [t] of timeline(entry)) {
      action.time = t;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.read();
      yield t;
    }
  }
  return { groups: skin.groups, frames, bone, points };
}

const low = points => Math.min(...points.map(p => p.y));

test("side-lying hip CAR rests on the right hip, lower leg and forearm through both turns", async () => {
  const { groups, frames, bone, points } = await sample("side-lying-hip-capsular-car");
  const { head, trunk, arm_R, elbow_R, hand_R, arm_L, elbow_L, hand_L } = groups;
  const hip = points(/^thigh_R$/), shin = points(/^shin_R$/), forearm = points(/^forearm(_twist)?_R$/);
  const triangle = new Triangle(), nearest = new Vector3();
  let knee, ankle;
  for (const t of frames()) {
    for (const y of [low(hip), low(shin), groups.foot_R.low, low(forearm), hand_R.low, hand_L.low])
      assert.ok(Math.abs(y) < 0.002, `support at ${t} s, ${y * 1000} mm`);
    for (const [body, parts] of [[head, [arm_R, elbow_R, hand_R]],
      [trunk, [arm_L, elbow_L, hand_L, arm_R, elbow_R, hand_R]], [groups.foot_R, [groups.foot_L]]]) {
      for (const part of parts)
        assert.equal(insideCount(part, body) + insideCount(body, part), 0, `${part.name}/${body.name} at ${t} s`);
    }
    // A forearm beside the face can clear both tests above without supporting the head.
    const under = forearm.filter(p => Math.abs(p.y - head.low) < 0.004);
    const supported = head.faces.some(face => {
      triangle.set(...face);
      return under.some(p => triangle.closestPointToPoint(p, nearest).distanceTo(p) < 0.002);
    });
    assert.ok(supported, "head support at " + t);
    knee ??= bone("shin_L");
    ankle ??= bone("hindfoot_L").y;
    assert.ok(knee.distanceTo(bone("shin_L")) < 0.001 && groups.foot_L.low > 0.06, "top leg at " + t);
    if (t === 1.7) assert.ok(bone("hindfoot_L").y > ankle + 0.2, "lift");
    if (t === 4.7) assert.ok(bone("hindfoot_L").y < ankle - 0.16, "lower");
  }
});

test("supine hip CAR keeps the head, back, arms and left sole down as the right foot sweeps", async () => {
  const { groups, frames, bone, points } = await sample("supine-hip-capsular-car");
  const heel = points(/^hindfoot_L$/), toes = points(/^toe.*_L$/);
  let knee, ankle;
  for (const t of frames()) {
    for (const part of [groups.head, groups.trunk, groups.elbow_L, groups.elbow_R, groups.hand_L,
      groups.hand_R, groups.foot_L])
      assert.ok(Math.abs(part.low) < 0.002, part.name + " at " + t);
    assert.ok(low(heel) < 0.002 && low(toes) < 0.002, "left sole at " + t);
    knee ??= bone("shin_R");
    ankle ??= bone("hindfoot_L");
    assert.ok(ankle.distanceTo(bone("hindfoot_L")) < 0.001, "left ankle moved at " + t);
    assert.ok(knee.distanceTo(bone("shin_R")) < 0.001 && groups.foot_R.low > 0.4, "right leg at " + t);
    if (t === 1.7) assert.ok(bone("hindfoot_R").x < knee.x - 0.22, "swing out");
    if (t === 4.7) assert.ok(bone("hindfoot_R").x > 0, "cross midline");
  }
});

test("standing hip CAR sets the right foot down without clipping or shifting the stance", async () => {
  const { groups, frames, bone } = await sample("hip-car");
  let stance;
  for (const t of frames()) {
    stance ??= bone("hindfoot_L");
    assert.ok(stance.distanceTo(bone("hindfoot_L")) < 0.001 && Math.abs(groups.foot_L.low) < 0.002,
      "left plant at " + t);
    assert.ok(groups.foot_R.low >= 0, "right foot below floor at " + t);
    if (t === 0 || t === 6.4) assert.ok(groups.foot_R.low < 0.002, "right foot landing");
    if (t >= 1 && t <= 4.9) assert.ok(groups.foot_R.low > 0.2, "right foot lift at " + t);
  }
});
