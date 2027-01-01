import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Group, Scene, Vector3 } from "three";
import { MovementViewer } from "../dist-lib/index.js";

const read = () => JSON.parse(readFileSync(new URL("../../motions/half-kneeling-anti-rotation-cable-row.json", import.meta.url)));

function setup() {
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    scene: new Scene(), showProps: true, propGroup: new Group(), currentRoot: new Group(),
    apparatusGroup: new Group(), accessoryGroup: new Group(), accessoryBindings: [], attachBodySurfaceShader() {},
  });
  viewer.setupProps();
  // A right hand with its fingers pointing at the wall.
  const bones = { forearm: [0, 0, -0.25], hand: [0, 0, 0], middle: [0, 0, 0.09], index: [0, 0.03, 0.09], pinky: [0, -0.03, 0.08] };
  const arm = viewer.arm = new Group();
  for (const [name, at] of Object.entries(bones)) {
    const bone = viewer[name + "BoneR"] = new Group();
    bone.position.set(...at);
    arm.add(bone);
  }
  viewer.currentRoot.add(arm);
  return viewer;
}

test("the cable unit stays on the wall while its line and handle follow the hand", () => {
  const viewer = setup(), motion = read();
  viewer.setMotionProps(motion);
  assert.deepEqual(viewer.getProps().map(item => item.label), ["Wall", "Cable unit"]);
  viewer.updateProps();
  const rail = viewer.apparatusGroup.children[1], housing = rail.getObjectByName("cable_pulley");
  const part = name => viewer.accessoryGroup.getObjectByName(name);
  const sample = at => {
    viewer.arm.position.set(...at);
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const nip = housing.getObjectByName("cable_nip").getWorldPosition(new Vector3());
    const line = part("cable"), along = new Vector3(0, line.scale.y / 2, 0).applyQuaternion(line.quaternion);
    const ends = [line.position.clone().add(along), line.position.clone().sub(along)];
    // One end of the line is at the pulley and the other on the handle's ring.
    assert.ok(Math.min(...ends.map(end => end.distanceTo(nip))) < 1e-6);
    assert.ok(Math.min(...ends.map(end => end.distanceTo(part("cable_ring").position))) < 1e-6);
    assert.ok(part("cable_grip").position.distanceTo(new Vector3(...at)) < 0.1);
    return { length: line.scale.y, swivel: housing.getWorldPosition(new Vector3()), box: new Box3().setFromObject(rail.children[0].children[0]) };
  };
  const near = sample([-0.3, 0.8, 0.6]), far = sample([-0.1, 0.95, 0.35]);
  assert.ok(far.length - near.length > 0.2);
  assert.ok(near.swivel.distanceTo(far.swivel) < 1e-9 && near.box.equals(far.box));
  // The pulley sits where the plain pole ends, so older viewers anchor the band at the same point.
  const [x, y, z] = motion.apparatus[1].position_m;
  assert.ok(far.swivel.distanceTo(new Vector3(x, z + motion.apparatus[1].size_m[2], -y)) < 0.051);

  viewer.setPropVisible("apparatus:cable", false);
  assert.ok(!rail.visible && viewer.accessoryGroup.children.every(child => !child.visible));
  assert.ok(viewer.apparatusGroup.children[0].visible);
});

test("a pole off the wall, or no cable in the equipment list, shows the plain pole and band", () => {
  const viewer = setup();
  for (const change of [m => m.apparatus[1].position_m[1] += 0.5, m => m.equipment.pop(), m => m.apparatus.shift()]) {
    const motion = read();
    change(motion);
    viewer.setMotionProps(motion);
    viewer.updateProps();
    const labels = viewer.getProps().map(item => item.label);
    assert.ok(labels.includes("Pole") && labels.includes("Resistance band"), labels.join());
    assert.ok(!viewer.apparatusGroup.getObjectByName("cable_pulley") && !viewer.accessoryGroup.getObjectByName("cable_grip"));
  }
});
