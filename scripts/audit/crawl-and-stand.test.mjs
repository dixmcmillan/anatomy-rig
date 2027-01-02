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

// Each diagonal takes 130 frames: a step forward onto the floor, a step back past the start onto
// the floor, then a return. The other hand and knee stay planted and carry the trunk.
test("crawl plants the stepping hand and knee ahead of and behind the start while the other pair stays down", async t => {
  const crawl = motions.find(m => m.id === "crawl-in-place");
  const half = crawl.duration_s/2, f = n => n/crawl.fps, near = (a, b) => Math.abs(a - b) < 1e-6;
  const anchors = {}, palms = {}, home = {}, most = {}, least = {}, held = {};
  const down = (side, at) => {
    palms[side] ??= ({ vertices }) => vertices.filter(v => /^(hand|palm)/.test(v.bone) && v.bone.endsWith(side));
    return skin => {
      assert.ok(palms[side](skin).filter(v => Math.abs(v.p.y) < 0.005).length >= 3, at);
      assert.ok(skin.groups["hand_" + side].low > -0.002, "hand through floor " + at);
    };
  };
  await measureSupports(crawl, [], (t, skin, scene) => {
    const { groups } = skin, second = t > half + 1e-6, local = second ? t - half : t;
    // The trunk travels ahead of the start and then as far behind it.
    for (const name of ["pelvis", "head"]) {
      const { z } = position(scene.getObjectByName(name));
      home[name] ??= z;
      most[name] = Math.max(most[name] ?? z, z);
      least[name] = Math.min(least[name] ?? z, z);
      if ([0, half, crawl.duration_s].some(x => near(t, x))) assert.ok(Math.abs(z - home[name]) < 0.001, name + " back in place at " + t);
    }
    for (const [hand, knee] of [["L", "R"], ["R", "L"]]) {
      // Include both pairs at each handoff and on both sides of the seam.
      const planted = hand === "L" ? t <= half + 1e-6 || near(t, crawl.duration_s) : t >= half - 1e-6 || t === 0;
      const at = hand + " palm and " + knee + " knee at " + t.toFixed(3);
      const shin = groups["shin_" + knee];
      for (const name of ["hand_" + hand, "shin_" + knee]) home[name] ??= position(scene.getObjectByName(name));
      if (planted) {
        down(hand, at)(skin);
        assert.ok(Math.abs(shin.low) < 0.003, at);
        for (const name of ["hand_" + hand, "shin_" + knee]) {
          const joint = position(scene.getObjectByName(name));
          anchors[name] ??= joint;
          assert.ok(joint.distanceTo(anchors[name]) < 0.003, "drift " + at);
        }
        assert.ok(shin.bottom.p.distanceTo(anchors["shin_" + knee]) < 0.05, "contact near knee " + at);
        continue;
      }
      // This pair is stepping. It holds the floor ahead of the start, then behind it.
      for (const [name, from, to, sign] of [["forward", f(28), f(40), 1], ["back", f(80), f(92), -1]]) {
        if (local < from - 1e-6 || local > to + 1e-6) continue;
        down(hand, "stepping " + at)(skin);
        assert.ok(Math.abs(shin.low) < 0.003, "stepping " + at);
        for (const part of ["hand_" + hand, "shin_" + knee]) {
          const joint = position(scene.getObjectByName(part)), key = part + name;
          held[key] ??= joint;
          assert.ok(joint.distanceTo(held[key]) < 0.001, part + " moves while planted " + name + " at " + t.toFixed(3));
          const step = sign*(joint.z - home[part].z);
          assert.ok(step > 0.19 && step < 0.21, part + " steps " + (step*1000).toFixed(1) + " mm " + name);
        }
      }
      // Between the plants it clears the floor, so the planted pair carries the weight.
      for (const [mid, clear] of [[f(14), 0.02], [f(60), 0.012], [f(106), 0.012]]) {
        if (Math.abs(local - mid) > 0.1 + 1e-6) continue;
        assert.ok(groups["hand_" + hand].low > 0.015, "hand_" + hand + " clearance at " + t.toFixed(3));
        assert.ok(shin.low > clear, "shin_" + knee + " clearance at " + t.toFixed(3));
        assert.ok(groups["foot_" + knee].low > 0.015, "foot_" + knee + " clearance at " + t.toFixed(3));
      }
    }
  });
  const ahead = name => (most[name] - home[name])*1000, behind = name => (home[name] - least[name])*1000;
  t.diagnostic("trunk travel, mm: pelvis " + ahead("pelvis").toFixed(1) + " ahead and " + behind("pelvis").toFixed(1) +
    " behind, head " + ahead("head").toFixed(1) + " ahead and " + behind("head").toFixed(1) + " behind");
  for (const name of ["pelvis", "head"]) {
    assert.ok(ahead(name) > 90 && ahead(name) < 110, name + " travels " + ahead(name) + " ahead");
    assert.ok(behind(name) > 90 && behind(name) < 110, name + " travels " + behind(name) + " behind");
  }
  assert.equal(Object.keys(held).length, 8, "both pairs planted ahead and behind");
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
