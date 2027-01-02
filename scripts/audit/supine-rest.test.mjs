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
    check({ t, heel, seat: skin.groups.sit_bones.low, where: id + " at " + t.toFixed(3) + " s" });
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
