import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, slipReader } from "./drift.mjs";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// The left leg, the post and the free foot at every key, frame and half frame.
// `off` is how far the centre of mass is outside the skin on the floor, in metres.
async function* stance(id) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const { foot_L } = skin.groups;
  const mass = massReader(clip.scene), com = new Vector3(), slip = slipReader(foot_L.points, p => p.y);
  const viewer = equipment(entry, clip);
  viewer.updateProps();
  viewer.propGroup.updateMatrixWorld(true);
  const props = (entry.apparatus ?? []).map((a, i) => {
    const pieces = [];
    viewer.apparatusGroup.children[i].traverse(mesh => mesh.isMesh && pieces.push(convex(mesh)));
    return { ...a, pieces };
  });
  // A hand flat on a bench widens the base like a foot on the floor.
  const benches = (entry.apparatus ?? []).filter(a => a.kind === "bench").map(({ position_m: [x, y, z], size_m: [width, depth, height] }) =>
    new Box3(new Vector3(x-width/2, z+height-0.015, -y-depth/2), new Vector3(x+width/2, z+height+0.015, -y+depth/2)));
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    mass(com);
    const base = skin.vertices.filter(v => v.p.y < 0.015 || benches.some(b => b.containsPoint(v.p))).map(v => v.p), planted = slip.read();
    const pelvis = clip.scene.getObjectByName("pelvis").getWorldPosition(new Vector3());
    const wrist = clip.scene.getObjectByName("hand_L").getWorldPosition(new Vector3());
    yield { t, off: outsideHull(base, com), slip: planted.slip, sole: planted.low, groups: skin.groups, props, pelvis, wrist };
  }
}

// The post is fixed and stands on the left, so it can hold the body up but does
// not widen the base on the right. 60 mm off the foot takes a sideways pull of
// about 5% of body weight from a hand 1.1 m up. The old clips needed 130 mm or more.
const LIGHT = 0.06;
for (const id of ["hip-car", "standing-block-hip-abduction", "standing-elevated-hip-flexion-lift-off", "knee-tibial-rotation"]) {
  test(id + " stands over the left foot with a light hand on the post", async () => {
    let hand;
    for await (const { t, off, slip, sole, groups, props, wrist } of stance(id)) {
      const at = " at " + t + " s", pole = props.find(p => p.kind === "pole");
      assert.ok(pole, "no post");
      const gap = (prop, part) => Math.min(...prop.pieces.map(p => p.distance(part.points)));
      assert.ok(off < LIGHT, off*1000 + " mm off balance" + at);
      assert.ok(slip < 0.001 && Math.abs(sole) < 0.002, "left foot moved" + at);
      hand ??= wrist;
      assert.ok(hand.distanceTo(wrist) < 0.001, "hand slides" + at);
      assert.ok(Math.abs(gap(pole, groups.hand_L)) < 0.003, "hand leaves or enters the post" + at);
      for (const part of Object.values(groups)) {
        if (part !== groups.hand_L) assert.ok(gap(pole, part) > 0.02, part.name + " near the post" + at);
      }
      for (const prop of props.filter(p => p !== pole)) {
        assert.ok(pole.pieces.every(p => !p.bounds.intersectsBox(prop.pieces[0].bounds)), "post in " + prop.id);
        assert.ok(gap(prop, groups.foot_R) > 0, "right foot in " + prop.id + at);
      }
    }
  });
}

test("the hip CAR shifts its weight as the right foot leaves the floor and back as it lands", async () => {
  let start, end;
  for await (const { t, pelvis, groups } of stance("hip-car")) {
    start ??= pelvis;
    end = pelvis;
    const moved = pelvis.x - start.x;
    if (groups.foot_R.low > 0.005) assert.ok(moved > 0.09, moved*1000 + " mm across at " + t);
  }
  assert.ok(start.distanceTo(end) < 0.001, "loop");
});

test("ankle inversion and eversion balances over the left foot without support", async () => {
  for await (const { t, off, slip, sole, groups } of stance("standing-ankle-inversion-eversion")) {
    assert.equal(off, 0, off*1000 + " mm off balance at " + t);
    assert.ok(slip < 0.001 && Math.abs(sole) < 0.002, "left foot moved at " + t);
    assert.ok(groups.foot_R.low > 0.005, "right foot touches down at " + t);
  }
});

// The hips used to stay beside the standing foot, or over it while the trunk tipped forward.
for (const id of ["supported-hinge-rotation-reach", "dumbbell-suitcase-march", "kickstand-hip-hinge"]) {
  test(id + " keeps its weight over what touches the floor or bench", async () => {
    for await (const { t, off } of stance(id)) assert.ok(off < 0.001, off*1000 + " mm off balance at " + t);
  });
}

test("the suitcase march carries the hips over each standing foot", async () => {
  for await (const { t, pelvis, groups } of stance("dumbbell-suitcase-march")) {
    if (groups.foot_R.low > 0.01) assert.ok(pelvis.x > 0.08, pelvis.x*1000 + " mm toward the left foot at " + t);
    if (groups.foot_L.low > 0.01) assert.ok(pelvis.x < -0.05, pelvis.x*1000 + " mm toward the right foot at " + t);
  }
});
