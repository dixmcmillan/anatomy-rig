import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip, skinReader } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

async function checkHands(id) {
  const clip = await scanMotion(id);
  for (const peak of Object.values(clip.peaks)) {
    if (peak.kind === "body" && peak.name.startsWith("hand_"))
      assert.equal(peak.value, 0, `${id} ${peak.name} at ${peak.t} s`);
  }
  assert.deepEqual(clip.events.filter(e => ["jump", "velocity", "seam", "support", "surface", "slide"].includes(e.kind)), []);
  return (part, time) => clip.trace.find(row => row[0] === time)[clip.columns.indexOf(part)];
}

test("seated circles clear both knees on the way up and down", async () => {
  const height = await checkHands("bilateral-shoulder-cars");
  for (const hand of ["hand_L", "hand_R"]) {
    assert.ok(height(hand, 3) > 1400 && height(hand, 9.4) > 1400, hand + " overhead in both directions");
    assert.ok(height(hand, 6.2) < 600, hand + " lowers between circles");
  }
});

test("the bent-arm circle clears the waist and still turns the forearm over", async () => {
  const height = await checkHands("bent-arm-shoulder-car");
  assert.ok(height("hand_R", 4) > height("elbow_R", 4) + 200);
  assert.ok(height("hand_R", 5.4) < height("elbow_R", 5.4) - 100);
});

test("both ankle taps clear the knees through the reach and return", async () => {
  await checkHands("hollow-ankle-taps");
});

test("one hand stays on the thigh while the other reaches the ankle", async () => {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const entry = motions.find(m => m.id === "hollow-ankle-taps");
  const { mesh, scene, action, mixer } = await loadClip(entry);
  const skin = skinReader(mesh);
  const reaches = [
    { side: "L", start: 0, tap: 2, release: 2.6, end: 4.2 },
    { side: "R", start: 4.8, tap: 6.8, release: 7.4, end: 9 },
  ].map(({ side, ...times }) => ({
    side, ...times,
    palm: skin.vertices.filter(v => v.bone === "hand_" + side || v.bone === "palm_pinky_" + side),
    fingers: skin.vertices.filter(v => v.group.name === "hand_" + side && v.bone.endsWith("_03_" + side)),
    thigh: skin.vertices.filter(v => v.bone === "thigh_twist_" + side),
    shin: skin.vertices.filter(v => v.bone === "shin_" + side),
    ankle: scene.getObjectByName("hindfoot_" + side),
    initial: new Vector3(),
  }));
  // These are vertex pairs, so allow for the spacing of the skin mesh.
  const close = (a, b, mm) => a.some(v => b.some(w => v.p.distanceToSquared(w.p) < (mm / 1000) ** 2));
  const center = new Vector3();
  for (const [t] of timeline(entry)) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    for (const { side, start, tap, release, end, palm, fingers, thigh, shin, ankle, initial } of reaches) {
      ankle.getWorldPosition(center);
      if (t === 0) initial.copy(center);
      assert.ok(center.distanceTo(initial) < 0.004, `${side} ankle moved at ${t} s`);
      if (t <= start || t >= end)
        assert.ok(close(palm, thigh, 10), `${side} hand left the thigh at ${t} s`);
      if (t >= tap && t <= release) {
        const ankleSkin = shin.filter(v => v.p.distanceTo(center) < 0.06);
        assert.ok(close(fingers, ankleSkin, 6), `${side} fingers missed the ankle at ${t} s`);
      }
    }
  }
});
