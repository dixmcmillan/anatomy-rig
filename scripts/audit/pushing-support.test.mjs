import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { freeWeightReader, platformDeck } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { sliding, timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";
import { measureSupports } from "./support-intent.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const motion = id => motions.find(m => m.id === id);
const position = obj => obj.getWorldPosition(new Vector3());

function pose(clip, skin, t) {
  clip.action.time = t;
  clip.mixer.update(0);
  clip.scene.updateMatrixWorld(true);
  skin.read();
}

test("both open hands stay on opposite edges of the flat deck", async () => {
  const entry = motion("balance-platform-push-up-hold");
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const deck = platformDeck(entry, clip);
  assert.equal(deck.geometry.type, "CylinderGeometry");
  const { radiusTop, radialSegments, height } = deck.geometry.parameters;
  const center = position(deck), scale = deck.getWorldScale(new Vector3());
  const top = center.y + scale.y * height / 2;
  // Stay inside every edge of the polygon, even between adjacent corners.
  const radius = Math.min(scale.x, scale.z) * radiusTop * Math.cos(Math.PI / radialSegments);
  const hands = ["L", "R"].map(side => {
    const hand = skin.groups["hand_" + side];
    const parts = [/^(hand|palm)/, /^thumb/, /^(index|middle|ring|pinky)/].map(re =>
      skin.vertices.filter(v => v.group === hand && re.test(v.bone)));
    return { side, hand, parts, patch: { points: hand.points.map(() => new Vector3()) } };
  });
  for (const [t] of timeline(entry)) {
    pose(clip, skin, t);
    for (const row of hands) {
      const { side, hand, parts, patch } = row;
      const wrist = position(clip.scene.getObjectByName("hand_" + side));
      row.start ??= wrist;
      assert.ok(wrist.distanceTo(row.start) < 0.003, side + " wrist drift at " + t);
      const radial = Math.max(...hand.points.map(p => Math.hypot(p.x - center.x, p.z - center.z)));
      assert.ok(radial < radius && radial > radius - 0.025, side + " rim at " + t);
      assert.ok((side === "L" ? 1 : -1) * (wrist.x - center.x) > 0.23);
      assert.ok(hand.low >= top - 0.0001, side + " through deck at " + t);
      for (const part of parts)
        assert.ok(Math.min(...part.map(v => v.p.y)) - top < 0.002, side + " lifted at " + t);
      const foot = skin.groups["foot_" + side];
      assert.ok(Math.abs(foot.low) < 0.001);
      hand.points.forEach((p, i) => patch.points[i].set(p.x, p.y - top, p.z));
      for (const contact of [foot, patch]) {
        const travel = sliding(contact, t, true);
        assert.ok(contact.patch.length >= 3, side + " lost support at " + t);
        if (travel !== undefined) assert.ok(travel < 0.002, side + " slide at " + t);
      }
    }
  }
});

test("the curl clears the thigh, releases and regains the inside head for the assisted rise", async () => {
  const entry = motion("eccentric-dumbbell-curl");
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const weights = freeWeightReader(entry, clip);
  const { hand_L, hand_R, elbow_L, trunk } = skin.groups;
  const index = clip.mesh.geometry.index.array;
  const faces = [], box = new Box3();
  for (let i = 0; i < index.length; i += 3) {
    const vs = [0, 1, 2].map(j => skin.vertices[index[i + j]]);
    faces.push({ points: vs.map(v => v.p), grip: vs.every(v => v.group === hand_R) });
  }
  let previous;
  for (const [t] of timeline(entry)) {
    pose(clip, skin, t);
    const [{ pieces }] = weights();
    assert.equal(pieces.length, 5);
    const shapes = pieces.map(convex);
    const bounds = new Box3();
    for (const shape of shapes) bounds.union(shape.bounds);
    for (const { points, grip } of faces) {
      if (!box.setFromPoints(points).intersectsBox(bounds)) continue;
      // The curled fingers enclose only the handle. Include mixed faces at the wrist.
      for (let i = grip ? 1 : 0; i < shapes.length; i++) {
        if (box.intersectsBox(shapes[i].bounds))
          assert.ok(!shapes[i].intersectsTriangle(points), "skin crosses piece " + i + " at " + t);
      }
    }
    assert.ok(shapes[0].distance(hand_R.points) < 0.002);
    assert.equal(insideCount(elbow_L, trunk), 0);
    const gap = shapes[1].distance(hand_L.points);
    if (t === 0 || t >= 5) assert.ok(gap < 0.005, "missing assist at " + t);
    if (t >= 0.7 && t <= 4.3) assert.ok(gap > 0.15, "release at " + t);
    const y = position(pieces[0]).y;
    if (t > 0.7 && t <= 4.3) assert.ok(y < previous);
    if (t > 4.3) assert.ok(y > previous);
    if (t === 5) assert.ok(y > 1.08 && y < 1.14);
    previous = y;
  }
});

for (const id of [
  "floor-press-hover", "single-arm-floor-fly", "wide-to-supinated-floor-press",
  "floor-half-angel-fly", "floor-press-hover-abduction",
  "heel-supported-dumbbell-pullover", "seated-dumbbell-triceps-extension",
]) {
  test(id + " keeps its intended supports through the loop", async () => {
    const entry = motion(id);
    const bench = id === "heel-supported-dumbbell-pullover";
    const seated = id === "seated-dumbbell-triceps-extension";
    const block = id === "floor-press-hover-abduction";
    const rows = [];
    function support(part, surface = "floor", mm = 2) {
      rows.push({ part, surface, mm, start: 0, end: entry.duration_s });
    }
    if (seated) support("sit_bones", "bench", 3.5);
    else {
      support("head", block ? "head_block" : "floor");
      support("trunk", "floor", 3.5);
      if (!bench) support("sit_bones", "floor", block ? 8 : 3);
    }
    for (const s of ["L", "R"]) {
      support("heel_" + s, bench ? "bench" : "floor");
      if (!bench) support("foot_" + s);
    }
    await measureSupports(entry, rows, (t, { groups }) => {
      if (bench) assert.ok(groups.sit_bones.low > 0.045);
      if (id.startsWith("floor-press-hover")) {
        for (const s of ["L", "R"])
          assert.ok(groups["elbow_" + s].low > 0.015, s + " elbow at " + t);
      }
    });
    for (const row of rows) {
      assert.ok(!row.unknown && !row.slide, row.part);
      for (const { t, mm } of row.samples)
        assert.ok(mm >= -0.1 && mm < row.mm, row.part + " at " + t + " gap " + mm);
    }
  });
}
