import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

// Kneeling clips pin a shin to the bare floor. Seated clips fold the leg under
// a resting pelvis, and a knee on a pad keeps its own fitted height.
const padded = ["bench-shoulder-flexion-pails-rails", "half-kneeling-dowel-paddle"];
// These two sit on the floor with their legs posed to fit it, and use no seat pin.
const seatedByPose = ["seated-90-90-forward-hinge", "seated-90-90-liftoff"];
const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
const kneeling = entries.flatMap(entry => {
  const source = JSON.parse(readFileSync(`motions/${entry.id}.json`));
  const pins = source.keyframes.map(k => k.floor_pins ?? source.floor_pins ?? []);
  const sides = ["L", "R"].filter(s => pins.every(p => p.includes("shin_" + s)));
  const seated = pins.flat().includes("sit_bones") || seatedByPose.includes(entry.id);
  return sides.length && !seated && !padded.includes(entry.id) ? [{ entry, sides }] : [];
});

test("the library has kneeling clips to check", () => assert.ok(kneeling.length >= 20));

// Check the lowest skin of each part, in mm, at every key, frame and half frame.
async function holds(entry, parts) {
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const rest = clip.mesh.geometry.attributes.position;
  parts = parts.map(([name, pattern, low, high, where = () => true]) =>
    [name, skin.vertices.filter(v => pattern.test(v.bone) && where(rest, v.i)).map(v => v.p), low, high]);
  for (const [name, points] of parts) assert.ok(points.length, `${name} has no skin to measure`);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const [name, points, low, high] of parts) {
      const mm = 1000 * Math.min(...points.map(p => p.y));
      assert.ok(mm > low && mm < high, `${name} is ${mm.toFixed(1)} mm from the floor at ${t} s`);
    }
  }
}

// The toes used to hang 29 to 46 mm up and the foot 42 to 64 mm, then 14 mm.
// Half kneeling kept that last 11 to 14 mm until its foot took the same shape.
for (const { entry, sides } of kneeling) test(entry.id + " rests the shins and feet", () =>
  holds(entry, sides.flatMap(s => [
    ["shin_" + s, RegExp(`^(shin|patella|thigh_twist)_${s}$`), -3, 3],
    ["toes_" + s, RegExp(`^toe_.*_${s}$`), -3, 3],
    // The midfoot bends to close the arch that a pointed ankle leaves.
    ["foot_" + s, RegExp(`^(midfoot|forefoot)_${s}$`), -3, 5],
  ])));

// The ball of the foot is the sole just behind the toe knuckles. Most of its
// skin follows the toe bones, so it is picked by place in the rest pose.
const ball = (rest, i) => rest.getY(i) < 0.012 && rest.getZ(i) > 0.125 && rest.getZ(i) < 0.15;

// Tucked toes carry the feet on their pads. The knuckles slope down to the pads,
// which lifts the ball of the foot clear of the floor.
test("the kneeling forearm plank bears on its knees and toe pads, not the balls of its feet", () =>
  holds(entries.find(e => e.id === "kneeling-forearm-plank"), ["L", "R"].flatMap(s => [
    ["knee_" + s, RegExp(`^(shin|patella|thigh_twist)_${s}$`), -1, 3],
    ["toes_" + s, RegExp(`^toe_.*_${s}$`), -1, 1],
    ["pads_" + s, RegExp(`^toe_[123]_02_${s}$`), -1, 1.5],
    ["ball_" + s, RegExp(`^(midfoot|forefoot|toe_.*)_${s}$`), 8, 16, ball],
    ["heel_" + s, RegExp(`^hindfoot_${s}$`), 60, 250],
    ["forearm_" + s, RegExp(`^forearm.*_${s}$`), -1, 3],
  ])));

test("the half-kneeling paddle lays its foot down behind the knee pad", () =>
  holds(entries.find(e => e.id === "half-kneeling-dowel-paddle"), [
    ["foot_R", /^(midfoot|forefoot)_R$/, -1, 3],
    ["toes_R", /^toe_.*_R$/, -1, 5],
  ]));
