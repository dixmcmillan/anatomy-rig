import * as THREE from "three";
import type { MotionEntry } from "./registry.js";

// One beam behind the legs carries a pad, a cantilevered roller and, when the
// motion has one, a footplate. If Studio removes a part or turns it out of
// alignment, show the independent primitives again.
export function romanChair(motion: MotionEntry | null) {
  if (!motion?.equipment?.includes("roman_chair")) return;
  const base = motion.apparatus?.find(a => a.kind === "bench" && a.id === "bench");
  const pad = motion.apparatus?.find(a => a.kind === "slant_board" && a.id === "thigh_pad");
  const bar = motion.apparatus?.find(a => a.kind === "bar" && a.id === "bar");
  const plate = motion.apparatus?.find(a => a.kind === "slant_board" && a.id === "footplate");
  if (!base?.position_m || base.yaw_deg || base.position_m[2] !== 0 ||
      !pad?.position_m || pad.yaw_deg !== 90 || !pad.size_m ||
      !bar?.position_m || bar.yaw_deg !== 90 || !bar.size_m ||
      plate && (!plate.position_m || plate.yaw_deg !== -90 || !plate.size_m)) return;
  const [x, y] = base.position_m;
  const [px, py, height] = pad.position_m;
  if (px !== x || py !== y || height !== base.size_m?.[2]) return;
  const { angle, center } = deck(pad.size_m, pad.slope_deg);
  // Everything the frame needs, in the base's space: X across, Y up, Z forward.
  const local = (p: number[]) => new THREE.Vector3(p[0] - x, p[2], y - p[1]);
  const roller = local(bar.position_m);
  const reach = bar.size_m[0] / 2;
  // A narrow beam clears the far edge of both the pad and the feet.
  const back = roller.z - reach - 0.045;
  // Seat the pad arm in the middle of the backing plate. The beam falls from
  // there to the floor bar beyond the feet.
  const below = cushion + backing / 2;
  const mount = new THREE.Vector3(-below * Math.sin(angle), height + center - below * Math.cos(angle), 0);
  const end = roller.x + 0.1;
  const beam = (at: number) => THREE.MathUtils.mapLinear(at, mount.x, end, mount.y - 0.03, 0.045);
  const foot = plate && { ...deck(plate.size_m!, plate.slope_deg), at: local(plate.position_m!) };
  return { base, pad, bar, plate, angle, center, roller, reach, back, mount, end, beam, foot };
}

const cushion = 0.052, backing = 0.025, tread = 0.02;

// The solver's finite plane on a slant board, and the top of its 4 mm deck.
function deck(size: number[], slope = 20) {
  const angle = THREE.MathUtils.degToRad(slope);
  const rise = size[1] * Math.tan(angle);
  return { angle, center: Math.max(0.008, size[2] - rise) + rise / 2 + 0.001 };
}

type Chair = NonNullable<ReturnType<typeof romanChair>>;

function add(group: THREE.Group, shape: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.Mesh(shape, material);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

// Square tube between two points.
function tube(group: THREE.Group, steel: THREE.Material, size: number, from: THREE.Vector3, to: THREE.Vector3) {
  const along = to.clone().sub(from);
  const mesh = add(group, new THREE.BoxGeometry(size, along.length(), size), steel);
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
}

export function addChairFrame(group: THREE.Group, chair: Chair, steel: THREE.Material) {
  const { roller, back, mount, end, beam, foot } = chair;
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  tube(group, steel, 0.055, at(mount.x - 0.03, beam(mount.x - 0.03), back), at(end, beam(end), back));
  tube(group, steel, 0.05, mount.clone().setZ(back), mount.clone().setZ(0.1));
  tube(group, steel, 0.05, at(mount.x, mount.y - 0.03, back), at(mount.x - 0.11, 0.02, back));
  // Floor bars reach forward under the pad and past the feet, never under them.
  const front = roller.z + 0.2;
  tube(group, steel, 0.04, at(mount.x - 0.11, 0.02, back - 0.03), at(mount.x - 0.11, 0.02, front));
  tube(group, steel, 0.04, at(end, 0.02, back - 0.03), at(end, 0.02, front));
  if (foot) {
    const under = at(foot.at.x + tread * Math.sin(foot.angle), foot.center - tread * Math.cos(foot.angle), 0);
    tube(group, steel, 0.03, under.clone().setZ(back), under.clone().setZ(foot.at.z + 0.1));
    tube(group, steel, 0.04, at(under.x, beam(under.x), back), at(under.x, under.y + 0.01, back));
  }
}

// Child 1 is the contact surface of both the thigh pad and the footplate.
function addDeck(group: THREE.Group, angle: number, center: number, layers: [number, number, number, number, THREE.Material][]) {
  // Preserve the original 4 mm deck's top face. Build down its local normal.
  const normal = new THREE.Vector3(0, Math.cos(angle), Math.sin(angle));
  for (const [w, h, d, depth, material] of layers) {
    const mesh = add(group, new THREE.BoxGeometry(w, h, d), material);
    mesh.rotation.x = angle;
    mesh.position.set(0, center, 0).addScaledVector(normal, 0.002 - depth - h / 2);
  }
}

export function addThighPad(group: THREE.Group, chair: Chair, w: number, d: number,
  steel: THREE.Material, upholstery: THREE.Material) {
  const { angle, center } = chair;
  const width = w * 0.94, length = d / Math.cos(angle) * 0.96;
  addDeck(group, angle, center, [
    [width * 0.86, backing, length * 0.9, cushion, steel],
    [width, cushion, length, 0, upholstery],
  ]);
}

export function addFootplate(group: THREE.Group, chair: Chair, w: number, d: number,
  steel: THREE.Material, grip: THREE.Material) {
  const { angle, center } = chair.foot!;
  const width = w * 0.94, length = d / Math.cos(angle) * 0.96;
  addDeck(group, angle, center, [
    [width, tread - 0.004, length, 0.004, steel],
    [width * 0.97, 0.004, length * 0.97, 0, grip],
  ]);
}

// One roller on an axle held at its far end, so nothing stands in front of the
// feet. Local X runs along the axle, toward the back of the chair.
export function addRestraint(group: THREE.Group, chair: Chair, steel: THREE.Material,
  axle: THREE.Material, upholstery: THREE.Material) {
  const { reach, roller, back, beam } = chair;
  const radius = chair.bar.size_m![1] * 0.56;
  const post = roller.z - back;
  function rod(r: number, from: number, to: number, material: THREE.Material) {
    const shape = new THREE.CylinderGeometry(r, r, to - from, 48);
    shape.rotateZ(Math.PI / 2);
    add(group, shape, material).position.x = (from + to) / 2;
  }
  rod(0.014, 0.01 - reach, post, axle);
  rod(radius, 0.02 - reach, reach - 0.03, upholstery);
  tube(group, steel, 0.045, new THREE.Vector3(post, beam(roller.x) - roller.y, 0), new THREE.Vector3(post, 0.03, 0));
}
