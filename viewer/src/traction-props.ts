import * as THREE from "three";
import type { MotionPhase } from "./registry.js";

const up = new THREE.Vector3(0, 1, 0);
const rubber = () => new THREE.MeshStandardMaterial({ color: 0x117f99, roughness: 0.65 });

export function tractionArrow(): THREE.Mesh {
  const profile = [[0, -0.05], [0.01, -0.05], [0.01, 0.016], [0.024, 0.016], [0, 0.05]];
  return new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 24),
    new THREE.MeshBasicMaterial({ color: 0xd65b04, toneMapped: false })
  );
}

export function wristBand(): THREE.Object3D[] {
  const profile = [[0.84, -0.018], [1, -0.018], [1, 0.018], [0.84, 0.018], [0.84, -0.018]];
  const cuff = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 48), rubber()
  );
  cuff.scale.set(0.032, 1, 0.026);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 16), rubber());
  return [cuff, band, tractionArrow()];
}

export function fitWristBand(
  [cuff, band, cue]: THREE.Object3D[], root: THREE.Object3D, side: "L" | "R", tie: THREE.Vector3
): void {
  const point = (name: string) => root.getObjectByName(name + "_" + side)?.getWorldPosition(new THREE.Vector3());
  const wrist = point("hand"), elbow = point("forearm"), index = point("index_01"), pinky = point("pinky_01");
  if (!wrist || !elbow || !index || !pinky) return;
  // Project the knuckle line across the distal forearm. Keep the cuff above
  // the wrist crease even when the hand flexes or the fingers open.
  const axis = wrist.clone().sub(elbow).normalize();
  const normal = index.sub(pinky).cross(axis).normalize();
  const radial = axis.clone().cross(normal);
  cuff.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(radial, axis, normal));
  cuff.position.copy(wrist).addScaledVector(axis, -0.029).addScaledVector(radial, 0.003)
    .addScaledVector(normal, side === "L" ? 0.01 : -0.01);

  // Exit on the rim nearest the anchor so the tail passes beside the hand.
  const edge = cuff.worldToLocal(tie.clone());
  edge.y = 0;
  if (edge.lengthSq() < 1e-8) edge.z = side === "L" ? 1 : -1;
  cuff.localToWorld(edge.normalize());
  const span = tie.clone().sub(edge);
  band.position.lerpVectors(edge, tie, 0.5);
  band.scale.y = span.length();
  band.quaternion.setFromUnitVectors(up, span.normalize());
  cue.position.lerpVectors(edge, tie, 0.62);
  cue.quaternion.copy(band.quaternion);
}

// Cross-sections over the shoulder cap, back to front, in millimetres
// from the humeral head. The edges tilt to follow the deltoid contour.
const shoulderArc = [
  // height, forward offset, half drop, half depth change
  [-38, -82, 0, 9], [12, -73, 4, 12], [47, -53, 9, 6], [63, -30, 13, 1],
  [67, 0, 9, 0], [62, 24, 7, 0], [55, 38, 7, 0], [42, 53, 7, 0],
  [18, 70, 5, 0], [-6, 86, 2, 0],
];
const rows = shoulderArc.length + 8;

export function shoulderBand(): THREE.Object3D[] {
  const material = rubber();
  material.side = THREE.DoubleSide;
  return [new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, rows - 1), material), tractionArrow()];
}

export function fitShoulderBand(
  [strap, cue]: THREE.Object3D[], root: THREE.Object3D, side: "L" | "R", grip: THREE.Vector3
): void {
  const foot = root.getObjectByName("forefoot_" + side)?.getWorldPosition(new THREE.Vector3());
  const shoulder = root.getObjectByName("upper_arm_" + side)?.getWorldPosition(new THREE.Vector3());
  const knee = root.getObjectByName("shin_" + side)?.getWorldPosition(new THREE.Vector3());
  if (!foot || !shoulder || !knee) return;
  const sign = side === "L" ? 1 : -1;
  const geometry = (strap as THREE.Mesh).geometry;
  const vertices = geometry.attributes.position;
  let i = 0;
  function row(x: number, y: number, z: number, width: number, slope = 0, depth = 0) {
    vertices.setXYZ(i++, x - sign * width, y + slope, z - depth);
    vertices.setXYZ(i++, x + sign * width, y - slope, z + depth);
  }
  // Flat under the same-side forefoot, then up outside the seated knee.
  row(foot.x - sign * 0.062, 0.0005, foot.z - 0.012, 0, 0, 0.021);
  row(foot.x + sign * 0.049, 0.0005, foot.z - 0.012, 0, 0, 0.021);
  row(foot.x + sign * 0.056, 0.014, foot.z - 0.013, 0, 0, 0.021);
  row(knee.x + sign * 0.05, knee.y + 0.056, knee.z - 0.2, 0.002, 0, 0.02);
  row(shoulder.x - sign * 0.004, shoulder.y - 0.129, shoulder.z - 0.07, 0.021, 0, 0.009);
  for (const [y, z, slope, depth] of shoulderArc) {
    row(shoulder.x - sign * 0.012, shoulder.y + y / 1000, shoulder.z + z / 1000, 0.022, slope / 1000, depth / 1000);
  }
  // The opposite hand gathers the free end. Its short tail stays above the thigh.
  const graspX = grip.x + sign * 0.008;
  row(graspX, grip.y + 0.055, grip.z - 0.002, 0.008);
  row(graspX, grip.y, grip.z + 0.002, 0.005);
  row(grip.x, grip.y - 0.137, grip.z + 0.009, 0.017);
  vertices.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  cue.position.copy(shoulder).add(new THREE.Vector3(sign * 0.055, -0.048, 0.14));
  cue.rotation.x = Math.PI;
}

// The third phase takes up slack. The last two open the assisting hand
// and reset. Move the cue along the supported forearm, never the joint.
export function updateWristArrow(
  cue: THREE.Object3D, wrist: THREE.Object3D, elbow: THREE.Object3D, phases: MotionPhase[], time: number
): void {
  const start = phases[2], release = phases[phases.length - 2];
  cue.visible = phases.length >= 6 && time >= start.t && time < release.t;
  if (!cue.visible) return;
  const takeUp = THREE.MathUtils.smoothstep(time, start.t, phases[3].t);
  const ease = THREE.MathUtils.smoothstep(time, phases[phases.length - 3].t, release.t);
  wrist.getWorldPosition(cue.position);
  const axis = cue.position.clone().sub(elbow.getWorldPosition(new THREE.Vector3())).normalize();
  cue.position.addScaledVector(axis, 0.185 + 0.032 * (takeUp - ease));
  cue.quaternion.setFromUnitVectors(up, axis);
  cue.scale.setScalar(0.82 * Math.min(1, takeUp * 3, (1 - ease) * 3));
}
