import * as THREE from "three";
import { sampleGazeTarget } from "./gaze.js";
import type { TipKey } from "./registry.js";

// Authored metres. The hand closes behind the bend, so the grip sits beside the shaft line.
const capRadius = 0.018;
const grip = new THREE.Vector3(0, 0.862, -0.078);
const gripRadius = 0.014;

type Hand = Record<"palmCenter" | "palmNormal" | "fingerDir" | "radialDir", THREE.Vector3>;

/** Center of the closed hand, clear of the palm. */
export function caneGrip(hand: Hand): THREE.Vector3 {
  return hand.palmCenter.clone().addScaledVector(hand.palmNormal, 0.008).addScaledVector(hand.fingerDir, 0.006);
}

/** Turn a direction and a hint at right angles to it into a rotation. */
function basis(along: THREE.Vector3, hint: THREE.Vector3): THREE.Matrix4 {
  const y = along.clone().normalize();
  const x = new THREE.Vector3().crossVectors(y, hint).normalize();
  return new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
}

/**
 * One rigid piece, posed from the tip up. The origin is the center of the rounded cap,
 * so the lowest point stays a cap radius below it at every angle of the shaft.
 */
export class Cane extends THREE.Group {
  readonly gripPoint = new THREE.Object3D();
  private readonly rest = basis(grip, new THREE.Vector3(0, 0, 1)).transpose();

  constructor() {
    super();
    const shaft = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.55 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.9 });
    const part = (name: string, shape: THREE.BufferGeometry, material: THREE.Material, y: number, z = 0) => {
      const mesh = new THREE.Mesh(shape, material);
      mesh.name = name;
      mesh.position.set(0, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      this.add(mesh);
      return mesh;
    };
    part("cap", new THREE.SphereGeometry(capRadius, 32, 24), rubber, 0);
    part("ferrule", new THREE.CylinderGeometry(0.0135, capRadius, 0.045, 32), rubber, 0.0225);
    part("shaft", new THREE.CylinderGeometry(0.011, 0.011, grip.y, 24), shaft, grip.y / 2);
    // Rounded handle along the grip, from a short nose in front of the shaft to behind the little finger.
    part("handle", new THREE.CapsuleGeometry(gripRadius, 0.13, 8, 24), shaft, grip.y, -0.061).rotation.x = Math.PI / 2;
    this.gripPoint.position.copy(grip);
    this.add(this.gripPoint);
  }

  /** The tip never follows the hand. Any mismatch shows as a gap at the grip. */
  place(track: TipKey[], time: number, hand: Hand): void {
    const [x, y, z] = sampleGazeTarget(track, time);
    this.position.set(x, z + capRadius, -y);
    const up = caneGrip(hand).sub(this.position);
    this.quaternion.setFromRotationMatrix(basis(up, hand.radialDir).multiply(this.rest));
  }
}
