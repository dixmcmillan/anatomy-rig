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

// The pull finishes with a small outward turn of each upper arm about its own length,
// then the hands hold still before they come back in.
test("band-pull-apart finishes with a small outward turn and the hands stay where they were", async t => {
  const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === "band-pull-apart");
  const clip = await loadClip(entry);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const start = entry.phases.find(p => p.label === "Turn out").t, end = entry.phases.find(p => p.t > start && p.label === "Return").t;
  function pose(time) {
    clip.action.time = time;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    return ["L", "R"].map(side => {
      const shoulder = at("upper_arm_" + side), elbow = at("forearm_" + side), hand = at("hand_" + side);
      const axis = elbow.clone().sub(shoulder).normalize(), forearm = hand.clone().sub(elbow);
      // The bent forearm points away from the upper arm's line, so it shows the turn.
      return { axis, hand, across: forearm.addScaledVector(axis, -forearm.dot(axis)).normalize() };
    });
  }
  const before = pose(start), after = pose(end);
  for (const [i, side] of ["left", "right"].entries()) {
    const turn = Math.atan2(before[i].across.clone().cross(after[i].across).dot(before[i].axis), before[i].across.dot(after[i].across))*180/Math.PI;
    // The forearm points forward, and turning out lifts it: clockwise about the left arm's line, counterclockwise about the right.
    const outward = i ? turn : -turn, moved = 1000*before[i].hand.distanceTo(after[i].hand);
    t.diagnostic(side + " arm turns out " + outward.toFixed(1) + "°, wrist moves " + moved.toFixed(1) + " mm");
    assert.ok(outward > 10 && outward < 30, side + " arm turns " + outward.toFixed(1) + "°");
    assert.ok(moved < 15, side + " wrist moves " + moved.toFixed(1) + " mm during the turn");
  }
});
