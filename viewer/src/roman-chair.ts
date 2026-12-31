import * as THREE from "three";
import type { MotionEntry } from "./registry.js";

// The pilot uses a floor base and two transverse supports. If Studio removes
// a part or turns it out of alignment, show the independent primitives again.
export function romanChair(motion: MotionEntry | null) {
  if (!motion?.equipment?.includes("roman_chair")) return;
  const base = motion.apparatus?.find(a => a.kind === "bench" && a.id === "bench");
  const pad = motion.apparatus?.find(a => a.kind === "slant_board" && a.id === "thigh_pad");
  const bar = motion.apparatus?.find(a => a.kind === "bar" && a.id === "bar");
  if (!base?.position_m || base.yaw_deg || base.position_m[2] !== 0 ||
      !pad?.position_m || pad.yaw_deg !== 90 || !pad.size_m ||
      !bar?.position_m || bar.yaw_deg !== 90 || !bar.size_m) return;
  const [x, y] = base.position_m;
  const [px, py, height] = pad.position_m;
  if (px !== x || py !== y || height !== base.size_m?.[2]) return;
  const [, depth, h] = pad.size_m;
  const angle = THREE.MathUtils.degToRad(pad.slope_deg ?? 20);
  const rise = depth * Math.tan(angle);
  const center = Math.max(0.008, h - rise) + rise / 2 + 0.001;
  // Seat the upright at the middle of the backing plate.
  const upright = height + center + (0.002 - cushion - backing / 2) / Math.cos(angle);
  return { base, pad, bar, angle, center, upright, length: bar.position_m[0] - x, offset: y - bar.position_m[1], span: bar.size_m[0] };
}

const cushion = 0.052, backing = 0.025;

type Chair = NonNullable<ReturnType<typeof romanChair>>;

export function addChairFrame(group: THREE.Group, chair: Chair, steel: THREE.Material) {
  const { length, offset, span } = chair;
  function tube(w: number, h: number, d: number, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  // Leave the floor open under the planted foot. Each rail ends under a post.
  for (const side of [-1, 1]) {
    tube(Math.abs(length) + 0.12, 0.04, 0.05, length / 2, 0.02, offset + side * span / 2);
  }
  tube(0.06, 0.04, span, 0, 0.02, offset);
  tube(0.065, chair.upright, 0.065, 0, chair.upright / 2, 0);
}

export function addThighPad(group: THREE.Group, chair: Chair, w: number, d: number,
  steel: THREE.Material, upholstery: THREE.Material) {
  // Preserve the original 4 mm deck's top face. Build down its local normal.
  const { angle, center } = chair;
  const width = w * 0.94, length = d / Math.cos(angle) * 0.96;
  const top = new THREE.Vector3(0, center, 0);
  const normal = new THREE.Vector3(0, Math.cos(angle), Math.sin(angle));
  function layer(w: number, h: number, d: number, depth: number, material: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.rotation.x = angle;
    mesh.position.copy(top).addScaledVector(normal, 0.002 - depth - h / 2);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  // Guides use child 1 as the contact surface.
  layer(width * 0.86, backing, length * 0.9, cushion, steel);
  layer(width, cushion, length, 0, upholstery);
}
