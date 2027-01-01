import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull } from "./drift.mjs";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Every key, frame and half frame against the drawn bench and dumbbells.
// All distances are mm. dumbbell-grip.test.mjs checks the hands.
test("the seated press stays on the upright bench, stacked, balanced and clear of both weights", async () => {
  const entry = motions.find(m => m.id === "seated-dumbbell-shoulder-press");
  assert.equal(entry.apparatus[1].slope_deg, 80);
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const viewer = equipment(entry, clip), crosses = dumbbellIntersection(clip.mesh, skin);
  const mass = massReader(clip.scene), com = new Vector3();
  const points = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3()).multiplyScalar(1000);
  const gap = (pieces, skin) => Math.min(...pieces.map(p => p.distance(skin))) * 1000;
  skin.read();
  const hips = points(/^(pelvis|thigh)/), head = points(/^head/), low = points(/^spine_lumbar/), back = points(/^(spine_thoracic|scapula)/);
  const halves = [1, -1].map(side => back.filter(p => side * p.x > 0.04));
  const limbs = points(/^(forearm|upper_arm|hand|shin)/);
  const body = points(/^(head|neck|spine|scapula|clavicle|pelvis|thigh|shin|upper_arm)/);
  let seat, pad, frame, feet, path = [];
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const at = " at " + t + " s";
    if (!t) {
      assert.deepEqual(viewer.getProps().map(item => item.label), ["Seat and frame", "Backrest", "Dumbbells"]);
      const meshes = viewer.apparatusGroup.children.map(g => g.children);
      [seat, pad] = [convex(meshes[0][0]), convex(meshes[1][1])];
      frame = meshes.flat().map(convex);
      // The bench stands on two crossbars.
      feet = frame.filter(p => p.bounds.min.y < 0.001).flatMap(({ bounds: { min, max } }) =>
        [min.x, max.x].flatMap(x => [min.z, max.z].map(z => new Vector3(x, 0, z))));
      assert.equal(feet.length, 8, "bench crossbars");
    }
    // The hips and the whole back rest on the pads. The head stays just off the pad, looking ahead.
    const contacts = { hips: gap([seat], hips), "low back": gap([pad], low), left: gap([pad], halves[0]), right: gap([pad], halves[1]) };
    for (const [part, d] of Object.entries(contacts)) assert.ok(d >= 0 && d < 5, part + " " + d + " off the bench" + at);
    const nod = gap([pad], head);
    assert.ok(nod > 15 && nod < 60, "head " + nod + " off the pad" + at);
    for (const side of ["L", "R"]) {
      assert.ok(Math.abs(skin.groups["foot_" + side].low) < 0.001, side + " sole" + at);
      const wrist = bone("hand_" + side), elbow = bone("forearm_" + side);
      assert.ok(wrist.y > elbow.y && Math.hypot(wrist.x - elbow.x, wrist.z - elbow.z) < 10, side + " wrist over elbow" + at);
    }
    const weights = viewer.accessoryBindings[0].objs.map(o => o.children.map(convex));
    const ends = weights.flatMap(w => w.slice(1));
    assert.equal(crosses([...frame, ...ends]), null, "skin crossing" + at);
    assert.ok(gap(ends, body) > 50, "weight near the body" + at);
    assert.ok(gap(frame, limbs) > 25, "arm or calf near the bench" + at);
    const inner = weights.map((w, i) => (i ? Math.max : Math.min)(...w.map(p => p.bounds[i ? "max" : "min"].x)) * 1000);
    assert.ok(inner[0] - inner[1] > 50, "weights close together" + at);
    const base = [...feet, ...skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p)];
    assert.equal(outsideHull(base, mass(com)), 0, "off balance" + at);
    path.push([t, bone("hand_L").sub(bone("upper_arm_L"))]);
  }
  const bottom = path[0][1], top = path.find(([t]) => t === 1.6)[1];
  assert.ok(top.y - bottom.y > 300, "press height");
  assert.ok(bottom.x - top.x > 100, "weights travel in on the way up");
});
