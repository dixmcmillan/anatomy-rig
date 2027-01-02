import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Line3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// The band runs from a peg on the wall at rib height to the right fist. The hand
// travels along that line to the side of the ribs and back. The clip waits for review.
test("split-stance-band-row pulls along the band's line from a wall anchor to the ribs", async t => {
  const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === "split-stance-band-row");
  assert.ok(entry.tags.includes("prototype"));
  const [peg, wall] = entry.apparatus;
  assert.deepEqual([peg.kind, wall.kind], ["pole", "wall"]);
  // The peg stands on the wall's near face, and the band ties to its top.
  const face = wall.position_m[1] + wall.size_m[1]/2, gap = 1000*(peg.position_m[1] - peg.size_m[1]/2 - face);
  assert.ok(Math.abs(gap) < 5, "peg " + gap.toFixed(1) + " mm off the wall");
  const anchor = new Vector3(peg.position_m[0], peg.position_m[2] + peg.size_m[2], -peg.position_m[1]);

  const clip = await loadClip(entry);
  const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const grip = () => at("hand_R").lerp(at("middle_01_R"), 0.4);
  const pause = entry.phases.find(p => p.label === "Pause").t, path = [];
  for (const [time] of timeline(entry)) {
    clip.action.time = time;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    path.push({ time, hand: grip(), shoulder: at("upper_arm_R"), elbow: at("forearm_R") });
  }
  const reach = path[0], ribs = path.find(p => p.time === pause);
  const line = new Line3(reach.hand, ribs.hand), near = new Vector3();
  const off = Math.max(...path.map(p => line.closestPointToPoint(p.hand, true, near).distanceTo(p.hand)));
  const pull = 1000*(ribs.hand.distanceTo(anchor) - reach.hand.distanceTo(anchor));
  const aim = line.delta(new Vector3()).angleTo(ribs.hand.clone().sub(anchor))*180/Math.PI;
  const below = 1000*(ribs.shoulder.y - ribs.hand.y);
  t.diagnostic("hand travels " + (1000*line.distance()).toFixed(0) + " mm and strays " + (1000*off).toFixed(1) +
    " mm from a straight line, " + aim.toFixed(1) + "° off the band. The band lengthens " + pull.toFixed(0) +
    " mm. The hand finishes " + below.toFixed(0) + " mm below the shoulder.");
  assert.ok(off < 0.015, "hand strays " + (1000*off).toFixed(1) + " mm");
  assert.ok(aim < 8, "the pull is " + aim.toFixed(1) + "° off the band");
  assert.ok(pull > 350, "the band lengthens " + pull.toFixed(0) + " mm");
  // Beside the ribs: below the chest, above the waist, with the elbow behind the shoulder.
  assert.ok(below > 150 && below < 300, "hand " + below.toFixed(0) + " mm below the shoulder");
  assert.ok(ribs.elbow.z < ribs.shoulder.z - 0.08, "elbow behind the shoulder");
  assert.ok(Math.abs(anchor.y - ribs.hand.y) < 0.15, "anchor near rib height");
});
