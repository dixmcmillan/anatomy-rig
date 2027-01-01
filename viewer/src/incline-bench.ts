import * as THREE from "three";
import type { MotionEntry } from "./registry.js";

// Only join a level seat and an aligned backrest at the seam. Studio can
// still move the pieces apart and see the underlying bench and wedge.
export function inclineBench(motion: MotionEntry | null) {
  const seat = motion?.apparatus?.find(a => a.kind === "bench" && a.id === "seat");
  const back = motion?.apparatus?.find(a => a.kind === "slant_board" && a.id === "backrest");
  if (!seat?.position_m || !seat.size_m || seat.yaw_deg || seat.position_m[2] ||
      !back?.position_m || !back.size_m || back.yaw_deg) return;
  const [width, depth, height] = seat.size_m;
  const [w, run, h] = back.size_m;
  const [x, y, z] = back.position_m;
  const offset = y - seat.position_m[1];
  const angle = THREE.MathUtils.degToRad(back.slope_deg ?? 20);
  const rise = run * Math.tan(angle);
  const lip = Math.max(0.008, h - rise);
  const gap = offset - (depth + run) / 2;
  // An upright back has little run, so ask for a useful length of pad.
  if (x !== seat.position_m[0] || width !== w || height < 0.2 || depth < 0.15 || run < 0.4 * Math.cos(angle) ||
      gap < -1e-6 || gap > 0.015 || Math.abs(z + lip - height) > 0.005) return;
  return { seat, back, width, depth, height, offset, angle, run, center: lip + rise / 2, z };
}

/**
 * Draw the seat with its frame, or the backrest with its strut. The pads fill
 * the authored parts. The hinge and strut show that the back is set to an
 * angle and locked there. Nothing moves during a rep.
 */
export function addBenchPart(group: THREE.Group, bench: NonNullable<ReturnType<typeof inclineBench>>,
  seat: boolean, steel: THREE.Material, pad: THREE.Material) {
  const { width, depth, height, offset, angle, run, center, z } = bench;
  const frame = new THREE.MeshStandardMaterial({ color: 0x43566b, roughness: 0.6, metalness: 0.3 });
  const bright = new THREE.MeshStandardMaterial({ color: 0x9aa7b5, roughness: 0.4, metalness: 0.6 });
  const cushion = 0.055, backing = 0.016, bar = 0.05;
  const axis = cushion + backing + bar / 2;
  // Lay both parts out from the floor under the middle of the seat.
  const origin = seat ? new THREE.Vector3() : new THREE.Vector3(0, z, -offset);
  const at = (y: number, z: number, x = 0) => new THREE.Vector3(x, y, z);
  function add(geometry: THREE.BufferGeometry, position: THREE.Vector3, material: THREE.Material, name = "") {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position).sub(origin);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    group.add(mesh);
    return mesh;
  }
  const box = (w: number, h: number, d: number, position: THREE.Vector3, material: THREE.Material) =>
    add(new THREE.BoxGeometry(w, h, d), position, material);
  function tube(size: number, a: THREE.Vector3, b: THREE.Vector3, material: THREE.Material, name?: string) {
    add(new THREE.BoxGeometry(size, a.distanceTo(b), size), a.clone().lerp(b, 0.5), material, name)
      .quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, b.clone().sub(a).normalize());
  }
  const rod = (r: number, half: number, { y, z }: THREE.Vector3, name?: string) =>
    add(new THREE.CylinderGeometry(r, r, 2 * half, 24).rotateZ(Math.PI / 2), at(y, z), bright, name);

  // Preserve the solver's finite slant plane. Every layer extends below it.
  const length = run / Math.cos(angle);
  const under = (along: number, below: number) => at(z + center + along * Math.sin(angle) - below * Math.cos(angle),
    -offset - along * Math.cos(angle) - below * Math.sin(angle));
  // The pin sits where the tube under the seat meets the tube under the back.
  const pin = at(height - axis, run / 2 - offset - axis * Math.tan(angle / 2));
  const top = under(length * 0.4, axis), mount = pin.clone().lerp(top, 0.5);
  // Past 45 degrees the strut would stand upright. Keep its foot behind the
  // mount so it still braces the back, and run the base out beyond it.
  const rail = 0.05;
  const stop = at(rail + 0.04, Math.min(pin.z - run * (0.24 + 0.48 * Math.cos(angle)), mount.z - 0.12));
  const front = depth / 4, rear = Math.max(offset + run * 0.35, 0.1 - stop.z);
  if (seat) {
    box(width, cushion, depth, at(height - cushion / 2, 0), pad);
    box(width * 0.85, backing, depth * 0.9, at(height - cushion - backing / 2, 0), steel);
    tube(bar, at(pin.y, depth * 0.4), pin, frame);
    tube(bar, at(rail, front - 0.02), pin, frame);
    tube(bar, at(rail, front + 0.025), at(rail, -rear - 0.025), frame);
    for (const end of [front, -rear]) box(width + 0.12, 0.04, 0.06, at(0.02, end), frame);
    rod(0.019, 0.075, pin, "hinge");
    // The strut drops between two of these teeth.
    for (let i = -3; i < 3; i++) {
      const tooth = stop.z + (i + 0.5) * 0.045;
      if (tooth > 0.05 - rear) box(0.05, 0.028, 0.014, at(rail + 0.037, tooth), bright);
    }
  } else {
    box(width * 0.85, backing, length * 0.94, under(0, cushion + backing / 2), steel).rotation.x = angle;
    box(width, cushion, length, under(0, cushion / 2), pad).rotation.x = angle;
    tube(bar, pin, top, frame);
    for (const end of [mount, stop]) rod(0.009, 0.055, end);
    for (const x of [-0.04, 0.04]) tube(0.02, mount.clone().setX(x), stop.clone().setX(x), bright, "strut");
  }
}
