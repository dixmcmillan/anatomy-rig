import * as THREE from "three";
import type { GazeKey } from "./registry.js";
import { easeT } from "./solver.js";

/** Sample in authoring coordinates so Studio can insert a key at the playhead. */
export function sampleGazeTarget(track: GazeKey[], time: number): GazeKey["position_m"] {
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1], b = track[i];
    if (time > b.t) continue;
    const w = easeT((time - a.t) / (b.t - a.t), b.easing);
    return a.position_m.map((v, axis) => THREE.MathUtils.lerp(v, b.position_m[axis], w)) as GazeKey["position_m"];
  }
  return [...track[track.length - 1].position_m];
}

function disk(parent: THREE.Object3D, color: number, xRadius: number, yRadius: number, z = 0) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  mesh.scale.set(xRadius, yRadius, 1);
  mesh.position.z = z;
  parent.add(mesh);
  return mesh;
}

const widthRadius = 0.0145, heightRadius = 0.0087, pupilRadius = 0.0041;

function createEye(face: THREE.Group, x: number) {
  const eye = new THREE.Group();
  eye.position.set(x, 0.05, 0.123);
  face.add(eye);
  disk(eye, 0x423c36, widthRadius + 0.001, heightRadius + 0.001);
  disk(eye, 0xfffcf2, widthRadius, heightRadius, 0.0001);
  const pupil = disk(eye, 0x12383e, pupilRadius, pupilRadius, 0.0002);
  disk(pupil, 0xffffff, 0.19, 0.19).position.set(-0.3, 0.3, 0.0001);
  return { eye, pupil };
}

/** The head carries the outlines. The marker stays in the world, independent of pose and camera. */
export class GazeOverlay extends THREE.Group {
  readonly marker = new THREE.Group();
  readonly face = new THREE.Group();
  readonly eyes = [createEye(this.face, -0.032), createEye(this.face, 0.032)];

  constructor() {
    super();
    this.add(this.face, this.marker);
    disk(this.marker, 0x472617, 0.0042, 0.0042);
    disk(this.marker, 0xff681c, 0.0036, 0.0036, 0.0001);
    disk(this.marker, 0xfffcf2, 0.0014, 0.0014, 0.0002);
  }

  update(head: THREE.Object3D, inverseRest: THREE.Quaternion, track: GazeKey[], time: number) {
    const [x, y, z] = sampleGazeTarget(track, time);
    this.marker.position.set(x, z, -y);
    head.getWorldPosition(this.face.position);
    head.getWorldQuaternion(this.face.quaternion).multiply(inverseRest).normalize();
    const target = this.face.worldToLocal(this.marker.position.clone());
    for (const { eye, pupil } of this.eyes) {
      const direction = target.clone().sub(eye.position).normalize();
      // Project the sight line onto the face. Inset by a pupil radius in
      // normalized ellipse space so even extreme edited targets stay contained.
      const offset = Math.hypot(direction.x / widthRadius, direction.y / heightRadius);
      const scale = Math.min(0.020, (1 - pupilRadius / heightRadius) / offset);
      pupil.position.set(scale * direction.x, scale * direction.y, 0.0002);
    }
  }
}
