import * as THREE from "three";
import type { MotionEntry, TravelKey } from "./registry.js";
import { sampleTravel } from "./solver.js";

// glTF coordinates: +Z is forward, +Y is up. Both attachments are in metres.
const hitchOffset = new THREE.Vector3(0, 0.06, -0.102);
const eyeHeight = 0.1;
const lineLength = 2;
const segments = 20;

/** Keep the furthest pull so a dip in the hips pays out slack instead of reversing the load. */
export function sledTravel(
  motion: Pick<MotionEntry, "duration_s" | "fps">,
  pelvisAt: (time: number) => THREE.Vector3
): TravelKey[] {
  const track: TravelKey[] = [];
  // Twice the bake rate catches dips between contacts. Bound work for long imports.
  const count = Math.min(4096, Math.ceil(2 * motion.fps * motion.duration_s));
  const hitch = new THREE.Vector3();
  let furthest = -Infinity;
  for (let i = 0; i <= count; i++) {
    const t = motion.duration_s * i / count;
    hitch.copy(pelvisAt(t)).add(hitchOffset);
    const reachSq = lineLength ** 2 - hitch.x ** 2 - (hitch.y - eyeHeight) ** 2;
    furthest = Math.max(furthest, hitch.z - Math.sqrt(Math.max(0, reachSq)));
    track.push({ t, distance_m: furthest, easing: "linear" });
  }
  return track;
}

// Find the sag of a parabola whose rendered segments add up to two metres.
function lineSag(run: number, rise: number): number {
  // Ignore interpolation noise below 0.01 mm so a taut line stays straight.
  if (Math.hypot(run, rise) >= lineLength - 0.00001) return 0;
  let low = 0, high = lineLength / 2;
  for (let i = 0; i < 20; i++) {
    const sag = (low + high) / 2;
    let length = 0;
    for (let j = 0; j < segments; j++) {
      const slope = rise + 4 * sag * ((2 * j + 1) / segments - 1);
      length += Math.hypot(run, slope) / segments;
    }
    if (length < lineLength) low = sag;
    else high = sag;
  }
  return (low + high) / 2;
}

function part(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
  x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export class Sled extends THREE.Group {
  readonly belt = new THREE.Group();
  readonly load = new THREE.Group();
  readonly line = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 12, segments, true),
    new THREE.MeshStandardMaterial({ color: 0xff9026, roughness: 0.85 }));

  constructor() {
    super();
    this.add(this.belt, this.load, this.line);
    const steel = new THREE.MeshStandardMaterial({ color: 0x75899a, metalness: 0.6, roughness: 0.4 });
    const frame = new THREE.MeshStandardMaterial({ color: 0x147f94, roughness: 0.6 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x263342, roughness: 0.85 });

    // Taper the belt up the waist and place the ring at the back.
    const belt = part(this.belt, new THREE.CylinderGeometry(0.94, 1, 0.078, 48), rubber, 0, 0.06, 0.012);
    belt.scale.set(0.17, 1, 0.127);
    part(this.belt, new THREE.BoxGeometry(0.066, 0.053, 0.018), steel, 0, 0.06, 0.136);
    const ring = new THREE.TorusGeometry(0.024, 0.007, 10, 32);
    part(this.belt, ring, steel, ...hitchOffset.toArray()).rotation.y = Math.PI / 2;

    // The load origin is on the floor directly below the eye. Runners turn up at the nose.
    const profile = new THREE.Shape();
    profile.moveTo(-0.6, 0);
    profile.lineTo(-0.075, 0);
    profile.lineTo(0, 0.05);
    profile.lineTo(0, 0.09);
    profile.lineTo(-0.075, 0.04);
    profile.lineTo(-0.6, 0.04);
    const runner = new THREE.ExtrudeGeometry(profile, { depth: 0.07, bevelEnabled: false });
    for (const x of [-0.18, 0.25]) {
      part(this.load, runner, steel, x, 0, 0).rotation.y = -Math.PI / 2;
    }
    part(this.load, new THREE.BoxGeometry(0.48, 0.06, 0.48), frame, 0, 0.07, -0.315);
    part(this.load, new THREE.BoxGeometry(0.065, 0.046, 0.084), steel, 0, eyeHeight, -0.06);
    part(this.load, ring, steel, 0, eyeHeight, 0).rotation.y = Math.PI / 2;
    part(this.load, new THREE.CylinderGeometry(0.024, 0.024, 0.33, 24), steel, 0, 0.265, -0.315);
    const plate = new THREE.CylinderGeometry(0.19, 0.19, 0.052, 48);
    for (const y of [0.126, 0.182]) part(this.load, plate, rubber, 0, y, -0.315);
    part(this.load, new THREE.CylinderGeometry(0.062, 0.062, 0.012, 32), frame, 0, 0.214, -0.315);
  }

  place(pelvis: THREE.Vector3, track: TravelKey[], time: number): void {
    this.belt.position.copy(pelvis);
    this.load.position.z = sampleTravel(track, time);
    const eye = new THREE.Vector3(0, eyeHeight, this.load.position.z);
    const delta = pelvis.clone().add(hitchOffset).sub(eye);
    const sag = lineSag(Math.hypot(delta.x, delta.z), delta.y);

    // Bend the same tube in the vertical plane through the two attachments.
    const { position, normal } = this.line.geometry.attributes;
    const across = new THREE.Vector3(delta.z, 0, -delta.x).normalize();
    const tangent = new THREE.Vector3(), out = new THREE.Vector3(), center = new THREE.Vector3();
    const n = new THREE.Vector3();
    const sides = this.line.geometry.parameters.radialSegments;
    for (let j = 0; j <= segments; j++) {
      const u = 1 - j / segments;
      center.copy(eye).addScaledVector(delta, u);
      center.y -= 4 * sag * u * (1 - u);
      tangent.copy(delta);
      tangent.y += 4 * sag * (2 * u - 1);
      out.crossVectors(across, tangent).normalize();
      for (let i = 0; i <= sides; i++) {
        const angle = 2 * Math.PI * i / sides;
        const k = j * (sides + 1) + i;
        n.copy(across).multiplyScalar(Math.sin(angle)).addScaledVector(out, Math.cos(angle));
        normal.setXYZ(k, n.x, n.y, n.z);
        n.multiplyScalar(0.01).add(center);
        position.setXYZ(k, n.x, n.y, n.z);
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    this.line.geometry.computeBoundingSphere();
  }
}
