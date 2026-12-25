import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { MotionPhase } from "./registry.js";

/** A repeated label can span several poses. Time the first frame of each cue. */
export function examinerAt(phases: Pick<MotionPhase, "t" | "label">[], time: number) {
  const start = phases.find(p => p.label === "Go");
  const stop = phases.find(p => p.label === "Stop");
  if (!start || !stop || stop.t <= start.t) return null;

  const duration = stop.t - start.t;
  const elapsed = THREE.MathUtils.clamp(time - start.t, 0, duration);
  let cue = "Setup";
  for (const phase of phases) {
    if (phase.t > time) break;
    if (phase.t >= stop.t) cue = phase.label === "Stop" ? "Stop" : "Untimed";
    else if (phase.t >= start.t) cue = phase.label === "Go" ? "Go" : "Repeat";
  }
  return { cue, elapsed, duration };
}

// Pose a separate copy of the neutral figure once. Both the baked clip and a
// draft can already be seated when loaded, so restore the bind pose first.
function standingExaminer(root: THREE.Object3D) {
  const copy = clone(root);
  const skin = copy.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh;
  skin.skeleton.pose();
  skin.morphTargetInfluences?.fill(0);
  function turn(name: string, x: number, y: number, z: number) {
    const bone = copy.getObjectByName(name)!;
    const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));
    bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
  }
  turn("neck_lower", 0.16, -0.28, 0);
  turn("upper_arm_R", -0.26, 0, 0.14);
  turn("forearm_R", -1.6, 0.78, 0);
  turn("upper_arm_L", -0.12, 0, -0.1);
  for (const side of ["L", "R"]) {
    for (const finger of ["index", "middle", "ring", "pinky"]) {
      for (const joint of ["01", "02", "03"]) {
        copy.getObjectByName(`${finger}_${joint}_${side}`)!.rotateZ(side === "R" ? 0.52 : -0.21);
      }
    }
  }
  copy.updateMatrixWorld(true);

  // Freeze the pose in world space. No second mixer, skin or shared GPU resources.
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(skin.geometry.attributes.position.count * 3), 3);
  const point = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld);
    positions.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.setAttribute("position", positions);
  geometry.setIndex(skin.geometry.index!.clone());
  geometry.computeVertexNormals();
  const body = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x579ab4, roughness: 0.8 }));
  body.castShadow = body.receiveShadow = true;
  const wrist = copy.getObjectByName("hand_R")!.getWorldPosition(new THREE.Vector3());
  const elbow = copy.getObjectByName("forearm_R")!.getWorldPosition(new THREE.Vector3());
  return { body, wrist, elbow };
}

export class Examiner extends THREE.Group {
  private needle = new THREE.Group();

  constructor(root: THREE.Object3D) {
    super();
    const { body, wrist, elbow } = standingExaminer(root);
    this.add(body);
    this.position.set(0.8, 0, -0.4);
    this.rotation.y = -1.05;

    const rim = new THREE.MeshStandardMaterial({ color: 0x25394b });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.039, 0.032, 32), rim);
    band.position.lerpVectors(wrist, elbow, 0.17);
    band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wrist.sub(elbow).normalize());
    this.add(band);
    const watch = new THREE.Group();
    watch.position.copy(band.position).add(new THREE.Vector3(-0.012, 0.032, -0.012));
    watch.rotation.set(-1.03, 0.94, 0);
    const dial = new THREE.MeshBasicMaterial({ color: 0xf9fbff });
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.027, 0.003), rim);
    hand.position.y = 0.0135;
    this.needle.add(hand);
    this.needle.position.z = 0.012;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), dial);
    face.position.z = 0.011;
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 32), rim);
    casing.rotation.x = Math.PI / 2;
    watch.add(casing, face, this.needle);
    this.add(watch);
  }

  setTime(seconds: number) {
    this.needle.rotation.z = -seconds * Math.PI / 30;
  }
}
