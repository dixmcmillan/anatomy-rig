import * as THREE from "three";
import type { MotionEntry } from "./registry.js";

// A wall cable unit is authored with parts every published viewer can draw:
// a wall, a pole standing just in front of it whose top is the pulley, and a
// resistance band held in one hand. The word "cable" in the equipment list
// asks for the unit. If Studio moves the pole off the wall or drops a part,
// show the plain parts and the band again.
export function cableUnit(motion: MotionEntry | null) {
  if (!motion?.equipment?.includes("cable")) return;
  const rail = motion.apparatus?.find(a => a.kind === "pole");
  const wall = motion.apparatus?.find(a => a.kind === "wall");
  const line = motion.accessories?.find(a => a.kind === "resistance_band" && /^hand_[LR]$/.test(a.attach));
  if (!rail?.position_m || !rail.size_m || !wall?.position_m || !wall.size_m || !line) return;
  const [x, y, z] = rail.position_m, [wx, wy, wz] = wall.position_m, [width, depth, height] = wall.size_m;
  const yaw = THREE.MathUtils.degToRad(wall.yaw_deg ?? 0);
  // Where the pole stands in the wall's own space: X along it, Z out of it.
  const local = new THREE.Vector3(x - wx, 0, wy - y).applyAxisAngle(Y, -yaw);
  const gap = Math.abs(local.z) - depth / 2, top = z + rail.size_m[2];
  if (z !== wz || gap < 0.15 || gap > 0.3 || Math.abs(local.x) > width / 2 - 0.06 || top < z + 0.2 || top > z + height - 0.1) return;
  // The rail's frame faces the room. The pulley sits on the pole's top.
  const facing = yaw + (local.z < 0 ? Math.PI : 0);
  const out = new THREE.Vector3(0, 0, 1).applyAxisAngle(Y, facing);
  const pulley = new THREE.Vector3(x, top, -y);
  const high = Math.min(height - 0.1, Math.max(top - z + 0.3, 1.6));
  return { rail, wall, line, gap, facing, out, pulley, rise: top - z, high, swivel: pulley.clone().addScaledVector(out, -reach) };
}

const Y = new THREE.Vector3(0, 1, 0);
// The housing turns about a swivel this far behind the point where the line leaves it.
const reach = 0.05, wheel = 0.026, slot = 0.0045;
const grip = { radius: 0.0135, half: 0.07, ring: 0.16 };

type Unit = NonNullable<ReturnType<typeof cableUnit>>;

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name = "") {
  const part = new THREE.Mesh(geometry, material);
  part.castShadow = part.receiveShadow = true;
  part.name = name;
  return part;
}

/**
 * Draw the rail, the carriage locked at pulley height and the swivel housing,
 * in place of the pole. The group sits on the floor under the pulley. Only
 * the housing moves: it turns to face the hand.
 */
export function addCableRail(group: THREE.Group, unit: Unit) {
  const frame = new THREE.MeshStandardMaterial({ color: 0x43566b, roughness: 0.6, metalness: 0.3 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x1c2330, roughness: 0.46, metalness: 0.62 });
  const bright = new THREE.MeshStandardMaterial({ color: 0x9aa7b5, roughness: 0.4, metalness: 0.6 });
  const unitGroup = new THREE.Group();
  unitGroup.rotation.y = unit.facing - group.rotation.y;
  group.add(unitGroup);
  const { gap, rise, high } = unit, low = 0.12;
  function box(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material) {
    const part = mesh(new THREE.BoxGeometry(w, h, d), material);
    part.position.set(x, y, z);
    unitGroup.add(part);
  }
  // Rail on two wall plates, with a row of holes for the carriage pin.
  box(0.07, high - low, 0.035, 0, (high + low) / 2, 0.0295 - gap, frame);
  for (const end of [low + 0.03, high - 0.03]) box(0.16, 0.06, 0.012, 0, end, 0.006 - gap, frame);
  for (let hole = low + 0.1; hole < high - 0.05; hole += 0.1) {
    if (Math.abs(hole - rise) < 0.09) continue;
    const pin = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 16).rotateX(Math.PI / 2), bright);
    pin.position.set(0, hole, 0.049 - gap);
    unitGroup.add(pin);
  }
  // Carriage, its locking pin and the arm out to the swivel.
  box(0.1, 0.13, 0.06, 0, rise, 0.034 - gap, steel);
  const knob = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 16).rotateZ(Math.PI / 2), bright);
  knob.position.set(0.07, rise, 0.034 - gap);
  unitGroup.add(knob);
  const arm = -reach - 0.012 - (0.064 - gap);
  box(0.034, 0.034, arm, 0, rise, (0.064 - gap - reach - 0.012) / 2, steel);
  const ball = mesh(new THREE.SphereGeometry(0.017, 20, 14), bright);
  ball.position.set(0, rise, -reach);
  unitGroup.add(ball);
  // Two wheels guide the line through the slot between them.
  const housing = new THREE.Group();
  housing.name = "cable_pulley";
  housing.position.copy(ball.position);
  for (const side of [-1, 1]) {
    const roller = mesh(new THREE.CylinderGeometry(wheel, wheel, 0.014, 28).rotateZ(Math.PI / 2), bright);
    roller.position.set(0, side * (wheel + slot), reach);
    const plate = mesh(new THREE.BoxGeometry(0.003, 2 * (2 * wheel + slot) - 0.02, 0.044), steel);
    plate.position.set(side * 0.0095, 0, reach - 0.004);
    housing.add(roller, plate);
  }
  const neck = mesh(new THREE.BoxGeometry(0.022, 0.03, reach - 0.014), steel);
  neck.position.z = (reach - 0.014) / 2;
  const nip = new THREE.Object3D();
  nip.name = "cable_nip";
  nip.position.z = reach;
  housing.add(neck, nip);
  unitGroup.add(housing);
}

/** The line, the handle's grip, its two straps and the ring that joins them. */
export function createCableHandle(): THREE.Object3D[] {
  const rubber = new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.9, metalness: 0.02 });
  const web = new THREE.MeshStandardMaterial({ color: 0x2b323c, roughness: 0.85, metalness: 0.05 });
  const wire = new THREE.MeshStandardMaterial({ color: 0x3a424e, roughness: 0.45, metalness: 0.6 });
  const bright = new THREE.MeshStandardMaterial({ color: 0x9aa7b5, roughness: 0.4, metalness: 0.6 });
  const span = (radius: number, material: THREE.Material, name: string) =>
    mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), material, name);
  return [
    span(0.003, wire, "cable"),
    mesh(new THREE.CylinderGeometry(grip.radius, grip.radius, 2 * grip.half, 20), rubber, "cable_grip"),
    span(0.004, web, "cable_strap"), span(0.004, web, "cable_strap"),
    mesh(new THREE.SphereGeometry(0.011, 16, 12), bright, "cable_ring"),
  ];
}

function between(part: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  const along = to.clone().sub(from), length = along.length();
  part.position.lerpVectors(from, to, 0.5);
  part.scale.y = Math.max(0.001, length);
  if (length > 1e-6) part.quaternion.setFromUnitVectors(Y, along.divideScalar(length));
}

/**
 * Hold the grip in the closed hand and run the line to the pulley. The unit
 * stays put: only the handle, the line and the housing follow the hand.
 * Returns the length of line between the hand and the pulley in metres.
 */
export function updateCableHandle(
  [line, bar, strapA, strapB, ring]: THREE.Object3D[], unit: Unit, housing: THREE.Object3D | undefined,
  hand: { palmCenter: THREE.Vector3; palmNormal: THREE.Vector3; fingerDir: THREE.Vector3; radialDir: THREE.Vector3 }
) {
  // The same place in the fist as a dumbbell handle.
  const held = hand.palmCenter.clone().addScaledVector(hand.palmNormal, 0.007).addScaledVector(hand.fingerDir, 0.006);
  const pull = unit.swivel.clone().sub(held), length = pull.length();
  pull.divideScalar(length || 1);
  const exit = unit.swivel.clone().addScaledVector(pull, -reach);
  const eye = held.clone().addScaledVector(pull, Math.min(grip.ring, length / 2));
  bar.position.copy(held);
  bar.quaternion.setFromUnitVectors(Y, hand.radialDir);
  between(strapA, held.clone().addScaledVector(hand.radialDir, grip.half - 0.004), eye);
  between(strapB, held.clone().addScaledVector(hand.radialDir, 0.004 - grip.half), eye);
  ring.position.copy(eye);
  between(line, exit, eye);
  if (housing?.parent) {
    // Aim the slot back along the line, keeping the wheels' axle level.
    housing.parent.updateWorldMatrix(true, false);
    const aim = pull.clone().negate().transformDirection(housing.parent.matrixWorld.clone().invert());
    const axle = new THREE.Vector3().crossVectors(Y, aim);
    if (axle.lengthSq() < 1e-8) axle.set(1, 0, 0);
    axle.normalize();
    housing.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(axle, new THREE.Vector3().crossVectors(aim, axle), aim));
  }
  return length - reach;
}
