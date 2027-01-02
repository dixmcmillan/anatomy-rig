import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// The band is drawn straight from hand to hand. With the arms pulled back level with
// the shoulders it ran up to 30 mm inside the chest. The pull now stops with the band
// 6 mm in front of the chest. See docs/motion-audit/holds-and-band/README.md.
test("band-pull-apart keeps the band in front of the chest and finishes against it", async () => {
  const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === "band-pull-apart");
  const clip = await loadClip(entry), skin = skinReader(clip.mesh), gear = equipment(entry, clip);
  const face = new Triangle(), near = new Vector3(), normal = new Vector3(), p = new Vector3();
  let closest = Infinity;
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    gear.updateProps();
    gear.propGroup.updateMatrixWorld(true);
    const band = gear.accessoryBindings[0].objs[0], { geometry } = band;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const a = new Vector3(0, min.y, 0).applyMatrix4(band.matrixWorld), b = new Vector3(0, max.y, 0).applyMatrix4(band.matrixWorld);
    const radius = geometry.parameters.radiusTop*new Vector3().setFromMatrixColumn(band.matrixWorld, 0).length();
    const low = Math.min(a.y, b.y) - 0.1, high = Math.max(a.y, b.y) + 0.1;
    const faces = skin.groups.trunk.faces.filter(f => f.some(v => v.y > low) && f.some(v => v.y < high));
    // From the band's surface to the nearest skin of the trunk, negative inside it.
    let gap = Infinity;
    for (let i = 0; i <= 120; i++) {
      p.lerpVectors(a, b, i/120);
      let d = Infinity, inside;
      for (const [u, v, w] of faces) {
        face.set(u, v, w).closestPointToPoint(p, near);
        if (near.distanceTo(p) >= d) continue;
        d = near.distanceTo(p);
        inside = face.getNormal(normal).dot(near.sub(p)) > 0;
      }
      gap = Math.min(gap, 1000*((inside ? -d : d) - radius));
    }
    assert.ok(gap > 0, `the band is ${(-gap).toFixed(1)} mm inside the chest at ${t.toFixed(3)} s`);
    closest = Math.min(closest, gap);
    // The hands travel out level. Halfway through the pull they used to sink 57 mm below the shoulder joints.
    for (const hand of [a, b]) {
      const shoulder = clip.scene.getObjectByName(hand.x > 0 ? "upper_arm_L" : "upper_arm_R").getWorldPosition(p);
      const below = 1000*(shoulder.y - hand.y);
      assert.ok(Math.abs(below) < 20, `a hand is ${below.toFixed(1)} mm below its shoulder at ${t.toFixed(3)} s`);
    }
  }
  assert.ok(closest < 10, `the band stops ${closest.toFixed(1)} mm short of the chest`);
});

// The arms turn out from the moment the hands separate, not only at full width, and the
// shoulders stay low. Before, each fist rolled 18° thumb-forward on the way out and turned
// back at the end, while the shoulder joints rose 5 mm toward the neck.
test("band-pull-apart turns the arms out from the start of the pull and keeps the shoulders low", async t => {
  const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === "band-pull-apart");
  const clip = await loadClip(entry);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const end = entry.phases.find(p => p.label === "Return").t;
  const rows = [];
  for (const [time] of timeline(entry)) {
    if (time > end) break;
    clip.action.time = time;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    rows.push({ time, span: at("hand_L").distanceTo(at("hand_R")), sides: ["L", "R"].map(side => {
      // The line across the knuckles from the little finger to the index finger points up in a thumbs-up fist.
      const knuckles = at("index_01_" + side).sub(at("pinky_01_" + side));
      return { back: Math.atan2(-knuckles.z, knuckles.y)*180/Math.PI, drop: 1000*(at("neck_lower").y - at("upper_arm_" + side).y) };
    }) });
  }
  const first = rows[0], last = rows.at(-1), halfway = rows.find(r => r.span >= (first.span + last.span)/2);
  for (const [i, side] of ["left", "right"].entries()) {
    const turn = last.sides[i].back - first.sides[i].back, early = halfway.sides[i].back - first.sides[i].back;
    const lower = last.sides[i].drop - first.sides[i].drop;
    t.diagnostic(side + " fist turns out " + turn.toFixed(1) + "°, " + early.toFixed(1) + "° of it by the time the hands are halfway apart. " +
      "The shoulder ends " + lower.toFixed(1) + " mm lower against the neck than it starts.");
    assert.ok(turn > 5 && turn < 20, side + " fist turns " + turn.toFixed(1) + "°");
    assert.ok(early > 0.4*turn, side + " fist has turned " + early.toFixed(1) + "° of " + turn.toFixed(1) + "° halfway out");
    assert.ok(lower > 4, side + " shoulder ends " + lower.toFixed(1) + " mm lower");
    for (const [j, row] of rows.entries()) {
      if (!j) continue;
      const was = rows[j - 1].sides[i], now = row.sides[i];
      assert.ok(now.back > was.back - 0.2, side + " fist turns back in at " + row.time.toFixed(3) + " s");
      assert.ok(now.drop > first.sides[i].drop - 0.5, side + " shoulder rises at " + row.time.toFixed(3) + " s");
    }
  }
});
