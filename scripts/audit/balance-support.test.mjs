import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection, solid } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const position = obj => obj.getWorldPosition(new Vector3());

// The GLB contains the figure. Read the viewer's moving accessory at the
// same keys, frames, half frames and exact endpoints. World units are metres.
async function sample(id, support) {
  const entry = motions.find(m => m.id === id);
  assert.equal(entry.ground_contact, support);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const viewer = equipment(entry, clip);
  const bone = name => position(clip.scene.getObjectByName(name));
  const points = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  const digits = side => ["thumb", "index", "middle", "ring", "pinky"].map(name =>
    points(new RegExp("^" + name + ".*_" + side + "$")));
  function* frames() {
    let start;
    for (const [t] of timeline(entry)) {
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      viewer.updateProps();
      viewer.propGroup.updateMatrixWorld(true);
      if (!t) start = skin.vertices.map(v => v.p.clone());
      if (t === entry.duration_s)
        assert.ok(skin.vertices.every(v => v.p.distanceTo(start[v.i]) < 0.0001), id + " seam");
      if (support === "right_foot")
        assert.ok(Math.abs(skin.groups.foot_R.low) < 0.002 && skin.groups.foot_L.low > 0.015, "stance at " + t);
      yield [t, viewer.accessoryBindings[0].objs[0]];
    }
  }
  return { entry, mesh: clip.mesh, skin, bone, points, digits, frames };
}

test("overhead balance wraps the handle and clears both dumbbell ends", async () => {
  const { mesh, skin, bone, digits, frames } = await sample("single-arm-overhead-balance", "right_foot");
  const crossing = dumbbellIntersection(mesh, skin);
  const fingers = digits("R");
  // Pulling the little finger away from the collar can push it through its neighbour.
  const [ring, little] = fingers.slice(-2).map(points => {
    const set = new Set(points);
    const faces = skin.groups.hand_R.faces.filter(face => face.every(p => set.has(p)));
    return { points, faces, box: new Box3() };
  });
  for (const [t, weight] of frames()) {
    const pieces = weight.children.map(convex);
    assert.equal(pieces.length, 5);
    assert.equal(crossing(pieces, skin.groups.hand_R), null, "dumbbell through skin at " + t);
    for (const digit of fingers)
      assert.ok(Math.abs(pieces[0].distance(digit)) < 0.004, "finger grip at " + t);
    ring.box.setFromPoints(ring.points);
    little.box.setFromPoints(little.points);
    assert.equal(insideCount(little, ring) + insideCount(ring, little), 0, "finger overlap at " + t);
    const center = position(weight), shoulder = bone("upper_arm_R");
    assert.ok(center.y > shoulder.y + 0.5 &&
      Math.hypot(center.x - shoulder.x, center.z - shoulder.z) < 0.02, "over shoulder at " + t);
  }
});

test("both hands cradle the changing ball through lift, hold and return", async () => {
  const { skin, digits, points, frames } = await sample("single-leg-overhead-ball-lift", "right_foot");
  const hands = ["L", "R"].map(s => ({
    hand: skin.groups["hand_" + s], fingers: digits(s),
    palm: points(new RegExp("^(hand|palm.*)_" + s + "$")), wrist: skin.groups["elbow_" + s],
  }));
  const triangle = new Triangle(), nearest = new Vector3();
  let start;
  for (const [t, ball] of frames()) {
    // Use the scaled shell, excluding the raised decorative rings.
    const shell = ball.children[0], sphere = solid(shell, "stability_ball");
    const center = position(shell);
    const radius = shell.geometry.parameters.radius * shell.getWorldScale(new Vector3()).x;
    start ??= center;
    if (t >= 2 && t <= 3) assert.ok(center.y > start.y + 0.55, "lift at " + t);
    for (const { hand, fingers, palm, wrist } of hands) {
      const at = hand.name + " at " + t;
      let gap = Infinity;
      for (const face of hand.faces) {
        triangle.set(...face).closestPointToPoint(center, nearest);
        gap = Math.min(gap, nearest.distanceTo(center) - radius);
      }
      assert.ok(Math.abs(gap) < 0.002, at + " shell gap " + gap);
      for (const digit of fingers)
        assert.ok(Math.abs(sphere.distance(digit)) < 0.002, "finger " + at);
      assert.ok(sphere.distance(palm) >= -0.002 && sphere.distance(wrist.points) > 0.02, "palm or wrist " + at);
    }
    assert.ok(sphere.distance(skin.groups.head.points) > 0.05, "head at " + t);
  }
});

test("suitcase march reaches the free toes back low over the floor on a steady left foot", async () => {
  const { entry, skin, bone, points, frames } = await sample("suitcase-step-and-balance", "left_foot");
  const toes = points(/^toe_.*_R$/);
  let stance, reach, carry;
  for (const [t, bell] of frames()) {
    const left = bone("hindfoot_L"), right = bone("hindfoot_R");
    stance ??= left;
    assert.ok(left.distanceTo(stance) < 0.002 && Math.abs(skin.groups.foot_L.low) < 0.002, "stance at " + t);
    assert.ok(skin.groups.foot_R.low > 0, "floor crossing at " + t);
    if (t >= 1.6 && t <= 2.8) assert.ok(skin.groups.foot_R.low > 0.4, "march at " + t);
    if (t >= 3.9) {
      reach ??= right;
      assert.ok(Math.min(...toes.map(p => p.y)) < 0.045, "low reach at " + t);
    }
    if (t === entry.duration_s) assert.ok(reach.z - right.z > 0.22, "sweep back");
    const offset = position(bell).sub(bone("upper_arm_L"));
    carry ??= offset;
    assert.ok(offset.y < -0.5 && offset.distanceTo(carry) < 0.002, "steady carry at " + t);
    const iron = new Box3().setFromObject(bell.children[0], true);
    assert.ok(iron.min.y > 0.6 && iron.min.x > skin.groups.shin_L.box.max.x, "bell at " + t);
  }
});
