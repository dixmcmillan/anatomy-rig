import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Line3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Every key, frame and half frame against the drawn unit. All distances are mm.
test("the wall cable unit stays put while its line and handle follow the rowing hand", async () => {
  const entry = motions.find(m => m.id === "half-kneeling-anti-rotation-cable-row");
  const clip = await loadClip(entry), skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  const fist = /^(hand|palm|thumb|index|middle|ring|pinky).*_R$/;
  const hand = skin.vertices.filter(v => fist.test(v.bone)).map(v => v.p);
  const body = skin.vertices.filter(v => !fist.test(v.bone)).map(v => v.p);
  const p = new Vector3();
  // A straight part as its axis, then the least distance from its surface to some skin.
  const rod = mesh => {
    const half = mesh.geometry.parameters.height / 2;
    return { radius: mesh.geometry.parameters.radiusTop * mesh.scale.x,
      axis: new Line3(new Vector3(0, -half, 0), new Vector3(0, half, 0)).applyMatrix4(mesh.matrixWorld) };
  };
  const off = ({ axis, radius }, points) => 1000 * (Math.min(...points.map(q => axis.closestPointToPoint(q, true, p).distanceTo(q))) - radius);
  let housing, still, home, unit, lengths = {};
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const at = " at " + t + " s";
    if (!housing) {
      assert.deepEqual(viewer.getProps().map(item => item.label), ["Wall", "Cable unit"]);
      const [wall, rail] = viewer.apparatusGroup.children;
      housing = rail.getObjectByName("cable_pulley");
      still = [...wall.children];
      rail.traverse(mesh => { if (mesh.isMesh && mesh.parent !== housing) still.push(mesh); });
      home = [housing.getWorldPosition(new Vector3()), ...still.map(part => part.matrixWorld.clone())];
      // Nobody comes within 0.4 m of the rail and pulley.
      unit = new Box3().setFromObject(rail).expandByScalar(0.4);
    }
    assert.ok(housing.getWorldPosition(p).distanceTo(home[0]) < 1e-9, "swivel moved" + at);
    for (const [i, part] of still.entries()) assert.ok(part.matrixWorld.equals(home[i + 1]), "unit moved" + at);

    const [line, grip, strapA, strapB, ring] = viewer.accessoryBindings[0].objs, wire = rod(line);
    const exit = housing.getObjectByName("cable_nip").getWorldPosition(new Vector3());
    const [near, far] = [wire.axis.start, wire.axis.end].sort((a, b) => a.distanceTo(exit) - b.distanceTo(exit));
    assert.ok(near.distanceTo(exit) < 1e-6 && far.distanceTo(ring.position) < 1e-6, "line ends" + at);
    const aim = new Vector3(0, 0, 1).transformDirection(housing.matrixWorld);
    assert.ok(aim.angleTo(far.clone().sub(near)) < 1e-4, "pulley aim" + at);

    const held = off(rod(grip), hand), straps = [strapA, strapB].map(rod);
    assert.ok(held > 0 && held < 4, "grip " + held + " from the hand" + at);
    assert.ok(Math.min(...straps.map(s => off(s, hand))) > 1, "strap in the fist" + at);
    assert.ok(Math.min(off(rod(grip), body), ...straps.map(s => off(s, body))) > 40, "handle near the body" + at);
    assert.ok(off(wire, [...body, ...hand]) > 80, "line near the body" + at);
    assert.ok(!skin.vertices.some(v => unit.containsPoint(v.p)), "body near the unit" + at);
    lengths[t] = 1000 * wire.axis.distance();
  }
  // The row draws about 250 mm of line out of the pulley and gives it back.
  const drawn = Object.values(lengths);
  assert.ok(lengths[2] - lengths[0] > 200 && lengths[2] > Math.max(...drawn) - 1, "line drawn out at the hold");
  assert.ok(Math.abs(lengths[entry.duration_s] - lengths[0]) < 1, "line returns");
});
