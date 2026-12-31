import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { elbowReader } from "./grip-elbows.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const { dofs } = JSON.parse(readFileSync("schemas/rig-schema.json"));

async function checkSupports(id, check) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const viewer = equipment(entry, clip);
  viewer.updateProps();
  viewer.propGroup.updateMatrixWorld(true);
  const hands = ["L", "R"].map(side => {
    const name = "hand_" + side;
    const suffix = side === "L" ? "_left" : "_right";
    const i = entry.apparatus.findIndex(a => a.id.endsWith(suffix));
    const centerZ = -entry.apparatus[i].position_m[1];
    const pieces = viewer.apparatusGroup.children[i].children.map(convex);
    const vertices = skin.vertices.filter(v => v.group.name === name);
    const points = prefix => vertices.filter(v => v.bone.startsWith(prefix)).map(v => v.p);
    return { side, pieces, centerZ, hand: skin.groups[name], palm: points("hand_"), thumb: points("thumb_"),
      middle: points("middle_"), flexion: elbowReader(clip.mesh.skeleton, side) };
  });
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const hand of hands) check(hand, t, hand.side + " at " + t + " s");
  }
}

test("pike palms reach the flat block tops without passing through on approach or release", async () => {
  await checkSupports("double-yoga-block-pike-fold", ({ pieces: [block], hand, palm }, t, at) => {
    assert.ok(block.distance(hand.points) > -0.003, "block penetration " + at);
    if (t >= 2 && t <= 3.2) {
      assert.ok(block.distance(palm, true) < 0.002, "palm support " + at);
      assert.ok(hand.bottom.p.z - block.bounds.max.z < 0.05, "fingertip overhang " + at);
    }
  });
});

test("both pole grips oppose the thumb to the fingers without burying the hand", async () => {
  await checkSupports("two-pole-single-leg-hip-opener", ({ pieces, centerZ, hand, thumb, middle }, t, at) => {
    const gap = points => Math.min(...pieces.map(piece => piece.distance(points)));
    assert.ok(gap(hand.points) > -0.003, "grip penetration " + at);
    assert.ok(gap(thumb.filter(p => p.z < centerZ)) < 0.002, "thumb behind pole " + at);
    assert.ok(gap(middle.filter(p => p.z > centerZ)) < 0.002, "middle finger in front " + at);
  });
});

test("the supported hip turn keeps both solved elbows in range through the seam", async () => {
  await checkSupports("two-pole-single-leg-hip-opener", ({ side, flexion }, t, at) => {
    const { min_deg, max_deg } = dofs["elbow_flexion_" + side];
    const angle = flexion();
    assert.ok(angle >= min_deg && angle <= max_deg, angle + "° " + at);
  });
});
