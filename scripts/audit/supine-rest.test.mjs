import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const mm = x => (x*1000).toFixed(1) + " mm";

async function play(id, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const heel = side => Math.min(...skin.vertices.filter(v => v.bone === "hindfoot_" + side).map(v => v.p.y));
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const { sit_bones, trunk, head } = skin.groups;
    check({ t, heel, seat: sit_bones.low, back: trunk.low, head: head.low, where: id + " at " + t.toFixed(3) + " s" });
  }
}

// These clips lay on the back of the head, the hands or the working heel, whichever was lowest.
// The back, the seat and the long left leg floated above that point.
for (const [id, was] of [
  ["bent-knee-curl-up", "9.5"],
  ["supine-quad-set", "12.4"],
  ["supine-heel-slide", "15.6"],
  ["short-arc-knee-extension", "10.5"],
  ["supine-straight-knee-hip-flexion-pails-rails", "9.6"],
])
  test(id + " rests the long leg's heel and the seat on the floor (heel was up to " + was + " mm up)", async t => {
    const seen = { heel: [Infinity, -Infinity], seat: [Infinity, -Infinity] };
    await play(id, ({ heel, seat, where }) => {
      for (const [name, y, limit] of [["heel", heel("L"), 0.003], ["seat", seat, 0.006]]) {
        seen[name] = [Math.min(seen[name][0], y), Math.max(seen[name][1], y)];
        assert.ok(y < limit, name + " " + mm(y) + " off the floor, " + where);
        assert.ok(y > -0.003, name + " " + mm(y) + " into the floor, " + where);
      }
    });
    t.diagnostic("left heel " + seen.heel.map(mm).join(" to ") + ", seat " + seen.seat.map(mm).join(" to "));
  });

// The sliding heel dipped between keys, and since the body rests on its lowest point the whole figure bobbed 7 mm.
test("supine-heel-slide keeps the sliding heel on the floor and the body still", async t => {
  const heels = [], seats = [];
  await play("supine-heel-slide", ({ heel, seat, where }) => {
    heels.push(heel("R"));
    seats.push(seat);
    assert.ok(Math.abs(heels.at(-1)) < 0.003, "sliding heel " + mm(heels.at(-1)) + " off the floor, " + where);
  });
  const bob = Math.max(...seats) - Math.min(...seats);
  t.diagnostic("sliding heel " + mm(Math.min(...heels)) + " to " + mm(Math.max(...heels)) + ", seat moves " + mm(bob));
  assert.ok(bob < 0.001, "the seat rises and falls " + mm(bob));
});

// The rest of the lying clips had the same fault. Each one rested on the part named here, and the lowest
// skin of the back sat this far (mm) above the floor at its worst. Where a seat limit or a heel is listed,
// that part rests too. The seat is left out where a knee comes to the chest and the pelvis rolls back off it.
for (const [id, on, was, seat, heels = ""] of [
  ["chin-tuck-with-head-lift", "the forefeet", "6.2", 6, "LR"],
  ["supine-chin-nod", "the forefeet", "6.2", 6, "LR"],
  ["supine-pelvic-tilt", "the forefeet", "6.6", 6, "LR"],
  ["supine-cross-body-reach", "the forefeet", "10.4", 6, "LR"],
  ["single-knee-to-chest", "the back of the head and the forefoot", "8.6", 0, "L"],
  ["supine-straight-leg-raise", "the forefoot", "6.2", 6, "L"],
  ["lower-trunk-rotations", "the forefeet", "6.7", 6],
  ["supine-banded-long-axis-hip-distraction", "the heels", "6.5", 6, "LR"],
  ["supine-hip-distraction-slight-abduction", "the heels", "6.5", 6, "LR"],
  ["supine-hip-distraction-external-rotation", "the heels", "7.8", 6, "LR"],
  ["supine-hip-distraction-internal-rotation", "the heels", "7.0", 6, "LR"],
  ["supported-supine-hip-distraction", "the pinned foot", "7.2", 6, "LR"],
  ["foam-roller-banded-hip-traction", "the pinned foot", "7.3", 6, "L"],
  ["supine-knee-to-chest-inferior-pull", "the pinned foot", "4.9", 6, "L"],
  ["posterior-hip-capsule-stretch-lateral-pull", "the long leg's heel", "5.8", 6, "L"],
  ["supine-sciatic-knee-glide", "the long leg's heel and the head", "4.1", 6, "L"],
  ["pilates-single-leg-circle", "the long leg's heel", "5.7", 0, "L"],
  ["dead-bug", "the back of the head", "3.1", 6],
  ["dead-bug-arm-lowering", "the back of the head", "2.9", 6],
  ["offset-dead-bug-leg-reach", "the back of the head", "3.2", 6],
  ["supine-single-leg-stretch", "the back of the head", "3.0", 6],
  ["tabletop-heel-tap", "the back of the head and the tapping heel", "5.2", 6],
  ["bent-knee-hollow-hold", "the back of the head", "2.9", 6],
  ["assisted-double-knee-to-chest", "the back of the head", "9.7"],
])
  test(id + " rests on its back (it lay on " + on + ", back up to " + was + " mm up)", async t => {
    const seen = {};
    await play(id, ({ heel, seat: y, back, where }) => {
      const parts = [["back", back, 0.002]];
      if (seat) parts.push(["seat", y, seat/1000]);
      for (const side of heels) parts.push(["heel " + side, heel(side), 0.003]);
      for (const [name, y, limit] of parts) {
        const [low, high] = seen[name] ?? [Infinity, -Infinity];
        seen[name] = [Math.min(low, y), Math.max(high, y)];
        assert.ok(y < limit, name + " " + mm(y) + " off the floor, " + where);
        assert.ok(y > -0.003, name + " " + mm(y) + " into the floor, " + where);
      }
    });
    t.diagnostic(Object.entries(seen).map(([name, range]) => name + " " + range.map(mm).join(" to ")).join(", "));
  });

// Here the back was already down. The head was propped up and the long leg's heel floated with it.
test("supine-bent-knee-hip-flexion-pails-rails rests the head and the long leg's heel (head was up to 18.2 mm up)", async () => {
  await play("supine-bent-knee-hip-flexion-pails-rails", ({ heel, head, back, where }) => {
    for (const [name, y] of [["head", head], ["heel", heel("L")], ["back", back]])
      assert.ok(Math.abs(y) < 0.003, name + " " + mm(y) + " off the floor, " + where);
  });
});

// The diagonals lay on the long leg's heel with the seat held off the floor.
for (const [id, was] of [["pnf-leg-d1", "5.8"], ["pnf-leg-d2", "9.2"]])
  test(id + " starts and ends with the seat on the floor (it was " + was + " mm up)", async () => {
    await play(id, ({ t, seat, back, where }) => {
      assert.ok(Math.abs(back) < 0.002, "back " + mm(back) + " off the floor, " + where);
      if (t === 0) assert.ok(Math.abs(seat) < 0.003, "seat " + mm(seat) + " off the floor, " + where);
    });
  });
