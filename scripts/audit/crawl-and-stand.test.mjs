import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { freeWeightReader } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";
import { measureSupports } from "./support-intent.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const stand = motions.find(m => m.id === "seated-pick-up-to-stand");
const position = obj => obj.getWorldPosition(new Vector3());

test("crawl keeps the opposite palm and knee planted as they carry the trunk forward and back", async t => {
  const crawl = motions.find(m => m.id === "crawl-in-place");
  const anchors = {}, palms = {}, home = {}, reach = {};
  const forward = name => (reach[name] - home[name])*1000;
  await measureSupports(crawl, [], (t, { groups, vertices }, scene) => {
    // The trunk travels over the planted pair. The free hand and knee go with it, ahead of their places.
    const free = t < 1.6 ? ["hand_R", "shin_L"] : ["hand_L", "shin_R"];
    for (const name of ["pelvis", "head", ...free]) {
      const { z } = position(scene.getObjectByName(name));
      home[name] ??= z;
      reach[name] = Math.max(reach[name] ?? z, z);
      if ([0, 1.6, 3.2].includes(t)) assert.ok(Math.abs(z - home[name]) < 0.001, name + " back in place at " + t);
    }
    for (const [hand, knee, peak] of [["L", "R", 0.8], ["R", "L", 2.4]]) {
      // Include both pairs at each handoff and on both sides of the seam.
      if (t > 0 && t < 1.6 && hand === "R") continue;
      if (t > 1.6 && t < crawl.duration_s && hand === "L") continue;
      const at = hand + " palm and " + knee + " knee at " + t;
      palms[hand] ??= vertices.filter(v => /^(hand|palm)/.test(v.bone) && v.bone.endsWith(hand));
      assert.ok(palms[hand].filter(v => Math.abs(v.p.y) < 0.005).length >= 3, at);
      assert.ok(groups["hand_" + hand].low > -0.002, "hand through floor " + at);
      const shin = groups["shin_" + knee];
      assert.ok(Math.abs(shin.low) < 0.003, at);
      for (const name of ["hand_" + hand, "shin_" + knee]) {
        const joint = position(scene.getObjectByName(name));
        anchors[name] ??= joint;
        assert.ok(joint.distanceTo(anchors[name]) < 0.003, "drift " + at);
      }
      assert.ok(shin.bottom.p.distanceTo(anchors["shin_" + knee]) < 0.05, "contact near knee " + at);
      // The other foot must not take over as the opposite diagonal lifts.
      if (Math.abs(t - peak) <= 0.4) {
        for (const part of ["hand_" + knee, "shin_" + hand, "foot_" + hand])
          assert.ok(groups[part].low > 0.015, part + " clearance at " + t);
      }
    }
  });
  t.diagnostic("forward, mm: pelvis " + forward("pelvis").toFixed(1) + ", head " + forward("head").toFixed(1) +
    ", hands " + forward("hand_L").toFixed(1) + " and " + forward("hand_R").toFixed(1) +
    ", knees " + forward("shin_L").toFixed(1) + " and " + forward("shin_R").toFixed(1));
  for (const name of ["pelvis", "head"]) assert.ok(forward(name) > 90 && forward(name) < 110, name + " travels " + forward(name));
  for (const side of ["L", "R"]) {
    assert.ok(forward("hand_" + side) > 240, side + " hand reaches " + forward("hand_" + side));
    assert.ok(forward("shin_" + side) > 290, side + " knee comes " + forward("shin_" + side));
  }
});

test("both seated hinges stay on the pad and both feet stay down through the stand", async () => {
  const rows = [
    { part: "sit_bones", surface: "bench", start: 0, end: 1.6 },
    { part: "sit_bones", surface: "bench", start: 5.1, end: 8.3 },
    ...["foot_L", "foot_R"].map(part => ({ part, surface: "floor", start: 0, end: 8.3 })),
  ];
  const top = stand.apparatus[0].size_m[2];
  const soles = {};
  await measureSupports(stand, rows, (t, { groups }) => {
    for (const side of ["L", "R"]) {
      soles[side] ??= groups["foot_" + side].points.filter(p => p.y < 0.003)
        .map(p => ({ p, start: p.clone() }));
      assert.ok(soles[side].every(({ p, start }) => p.distanceTo(start) < 0.005), side + " sole at " + t);
    }
    if (t === 3.3) assert.ok(groups.sit_bones.low > top + 0.35, "stand clear of the seat");
  });
  for (const row of rows) {
    assert.ok(!row.unknown, row.part + " missing at " + row.start);
    for (const { t, mm } of row.samples)
      assert.ok(Math.abs(mm) < 3, row.part + " at " + t + " s, gap " + mm + " mm");
    assert.ok(row.travel?.slide < 15, row.part + " travel from " + row.start);
  }
});

test("both dumbbells follow the hinge without crossing the body, bench or floor", async () => {
  const clip = await loadClip(stand);
  const skin = skinReader(clip.mesh);
  const crossing = dumbbellIntersection(clip.mesh, skin);
  const read = freeWeightReader(stand, clip);
  const digits = {};
  for (const side of ["L", "R"]) {
    digits[side] = ["thumb", "index", "middle", "ring", "pinky"].map(name =>
      skin.vertices.filter(v => v.bone.startsWith(name) && v.bone.endsWith(side)).map(v => v.p));
  }
  const { position_m: [x, y, z], size_m: [w, d, h] } = stand.apparatus[0];
  const bench = new Box3().setFromCenterAndSize(new Vector3(x, z + h / 2, -y), new Vector3(w, h, d));
  for (const [t] of timeline(stand)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const loads = read();
    assert.equal(loads.length, 2);
    for (const { pieces, hands: [side] } of loads) {
      const hand = skin.groups["hand_" + side];
      const shapes = pieces.map(convex);
      const at = side + " dumbbell at " + t;
      assert.equal(shapes.length, 5);
      assert.equal(crossing(shapes, hand), null, at);
      for (const points of digits[side])
        assert.ok(Math.abs(shapes[0].distance(points)) < 0.004, "grip " + at);
      for (const { bounds } of shapes)
        assert.ok(bounds.min.y > 0 && !bounds.intersectsBox(bench), at);
      const center = position(pieces[0]);
      if (t >= 1.6 && t <= 5.1) {
        const { min, max } = skin.groups["foot_" + side].box;
        assert.ok(center.z > min.z && center.z < max.z, "over the feet " + at);
      }
      if (t === 1.6 || t === 6.7) assert.ok(center.y < 0.25, "low hinge " + at);
      if (t === 3.3) assert.ok(center.y > 0.8, "standing " + at);
    }
  }
});
