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
  if (x !== seat.position_m[0] || width !== w || height < 0.2 || depth < 0.15 || run < 0.4 ||
      gap < -1e-6 || gap > 0.015 || Math.abs(z + lip - height) > 0.005) return;
  return { seat, back, width, depth, height, offset, angle, run, center: lip + rise / 2, z };
}

export function addBenchPart(group: THREE.Group, bench: NonNullable<ReturnType<typeof inclineBench>>,
  seat: boolean, steel: THREE.Material, pad: THREE.Material) {
  const { width, depth, height, offset, angle, run, center, z } = bench;
  const cushion = 0.055, backing = 0.024;
  function box(w: number, h: number, d: number, y: number, z: number, material = steel) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(0, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  if (seat) {
    box(width, cushion, depth, height - cushion / 2, 0, pad);
    const rail = height - cushion;
    const front = depth / 4, rear = offset + run / 4;
    box(0.09, 0.06, front + rear + 0.06, rail - 0.03, (front - rear) / 2);
    for (const at of [front, -rear]) {
      box(0.06, rail - 0.08, 0.06, rail / 2, at);
      box(width + 0.12, 0.04, 0.06, 0.02, at);
    }
    // The locked support meets the middle of the angled backing.
    const mount = z + center - (cushion + backing / 2) / Math.cos(angle);
    box(0.055, mount - rail + 0.01, 0.05, (mount + rail - 0.01) / 2, -offset);
  } else {
    // Preserve the solver's finite slant plane. Both layers extend below it.
    const length = run / Math.cos(angle);
    function layer(w: number, h: number, d: number, below: number, material: THREE.Material) {
      box(w, h, d, center - below * Math.cos(angle), -below * Math.sin(angle), material).rotation.x = angle;
    }
    layer(width * 0.85, backing, length * 0.94, cushion + backing / 2, steel);
    layer(width, cushion, length, cushion / 2, pad);
  }
}
