import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Matrix4, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, slipReader } from "./drift.mjs";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const entry = motions.find(m => m.id === "suitcase-step-and-balance");
const clip = await loadClip(entry), skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
const at = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());

function pose(t) {
  clip.action.time = t;
  clip.mixer.update(0);
  clip.scene.updateMatrixWorld(true);
  skin.read();
  viewer.updateProps();
  viewer.propGroup.updateMatrixWorld(true);
  return viewer.accessoryBindings[0].objs[0];
}
function* samples() {
  for (const [t] of timeline(entry)) yield [t, pose(t), " at " + t.toFixed(3) + " s"];
}

const STILL = 0.001, AIR = [0.09, 4.58], height = p => p.y;
const { foot_L, foot_R } = skin.groups;

test("the left foot stays planted and the right toes land, lift and travel without sliding", () => {
  const left = slipReader(foot_L.points, height);
  let right, highest = 0;
  for (const [t, , when] of samples()) {
    const { low, slip } = left.read();
    assert.ok(Math.abs(low) < STILL && slip < STILL, `left foot ${low*1000} up, slid ${slip*1000} mm` + when);
    assert.ok(foot_R.low > -STILL, "right foot through the floor" + when);
    highest = Math.max(highest, foot_R.low);
    if (t > AIR[0] && t < AIR[1]) {
      right = undefined;
      // Clear of the floor by more than a skim once the lift is under way.
      if (t > 0.3 && t < 4.4) assert.ok(foot_R.low > 0.015, `right foot skims ${foot_R.low*1000} mm up` + when);
      continue;
    }
    right ??= slipReader(foot_R.points, height);
    const toes = right.read();
    assert.ok(toes.low < STILL && toes.slip < STILL, `right toes ${toes.low*1000} up, slid ${toes.slip*1000} mm` + when);
  }
  assert.ok(highest > 0.4, "knee lift " + highest);
});

// The bell hangs outside the standing foot and pulls the total toward it. Test
// the body alone and with a 16 kg bell in a 70 kg person's hand. Only the left
// foot counts, because the right toes rest without carrying weight.
test("the weight stays over the left foot with and without the bell", () => {
  const mass = massReader(clip.scene), com = new Vector3();
  for (const [, bell, when] of samples()) {
    mass(com);
    const base = foot_L.points.filter(p => p.y < 0.015);
    const load = new Box3().setFromObject(bell.children[0], true).getCenter(new Vector3());
    const both = com.clone().multiplyScalar(70).addScaledVector(load, 16).divideScalar(86);
    for (const [name, p] of [["body", com], ["body and bell", both]]) {
      const off = outsideHull(base, p)*1000;
      assert.equal(off, 0, `${name} ${off} mm off balance` + when);
    }
    assert.ok(Math.abs(at("upper_arm_L").y - at("upper_arm_R").y) < 0.002, "shoulders tilt" + when);
    assert.ok(Math.abs(at("head").x - at("pelvis").x) < 0.01, "trunk leans" + when);
  }
});

test("the bell stays in the left hand and clear of the legs", () => {
  const toStart = new Matrix4();
  let iron, handle, start, grip, sample = 0;
  for (const [, bell, when] of samples()) {
    // Build the two solids once, then carry the skin into the bell's first place.
    if (!start) {
      [iron, handle] = bell.children.map(convex);
      start = bell.matrixWorld.clone();
      grip = bell.position.distanceTo(at("hand_L"));
    }
    toStart.copy(bell.matrixWorld).invert().premultiply(start);
    // Whether any skin of this part is nearer than the limit, in metres.
    const near = (solid, part, limit) =>
      solid.distance(skin.groups[part].points.map(q => q.clone().applyMatrix4(toStart)), false, limit) < limit;
    assert.ok(Math.abs(bell.position.distanceTo(at("hand_L")) - grip) < STILL, "bell moves in the hand" + when);
    // The grip never changes, so the slow finger check can skip along.
    if (sample++ % 12 === 0) assert.ok(near(handle, "hand_L", 0.003), "hand leaves the handle" + when);
    for (const part of ["sit_bones", "shin_L", "foot_L", "shin_R", "foot_R"])
      assert.ok(!near(iron, part, 0.03), "bell near " + part + when);
  }
});

test("no part of the body changes speed suddenly, including across the loop", () => {
  const { fps, duration_s } = entry, last = Math.round(duration_s*fps);
  const frames = Array.from({ length: last }, (_, i) => { pose(i/fps); return skin.vertices.map(v => v.p.clone()); });
  for (let f = 0; f < last; f++) {
    const [a, b, c] = [f+last-1, f, f+1].map(i => frames[i % last]);
    const change = 1000*fps*Math.max(...b.map((p, i) =>
      Math.hypot(a[i].x - 2*p.x + c[i].x, a[i].y - 2*p.y + c[i].y, a[i].z - 2*p.z + c[i].z)));
    assert.ok(change < 350, `speed changes by ${change.toFixed(0)} mm/s at ${(f/fps).toFixed(3)} s`);
  }
});
