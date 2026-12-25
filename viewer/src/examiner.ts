import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { balanceExaminer, balanceWatch, type BalanceSetup } from "./balance.js";
import type { MotionPhase } from "./registry.js";

/** A repeated label can span several poses. Time the first frame of each cue. */
export function examinerAt(phases: Pick<MotionPhase, "t" | "label">[], time: number) {
  if (phases.some(p => p.label === "Ready, begin")) return balanceWatch(phases, time);
  const start = phases.find(p => p.label === "Go");
  const stop = phases.find(p => p.label === "Stop");
  if (!start || !stop || stop.t <= start.t) return null;

  const duration = stop.t - start.t;
  const elapsed = THREE.MathUtils.clamp(time - start.t, 0, duration);
  const walking = phases.some(p => p.label === "Walk out");
  let cue = "Setup";
  for (const phase of phases) {
    if (phase.t > time) break;
    if (phase.t >= stop.t) cue = phase.label === "Stop" ? "Stop" : "Untimed";
    else if (phase.t >= start.t) cue = phase.label === "Go" ? "Go" : walking ? "Timing" : "Repeat";
  }
  return { cue, elapsed, duration };
}

// Pose a separate copy of the neutral figure once. Both the baked clip and a
// draft can already be seated when loaded, so restore the bind pose first.
function poseExaminer(root: THREE.Object3D, walking: boolean, balance: boolean) {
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
  turn("neck_lower", 0.16, balance ? 0.82 : walking ? 0 : -0.28, 0);
  turn("upper_arm_R", -0.26, 0, 0.14);
  turn("forearm_R", -1.6, 0.78, 0);
  if (!balance) turn("upper_arm_L", -0.12, 0, -0.1);
  for (const side of ["L", "R"]) {
    if (balance && side === "L") continue;
    for (const finger of ["index", "middle", "ring", "pinky"]) {
      for (const joint of ["01", "02", "03"]) {
        copy.getObjectByName(`${finger}_${joint}_${side}`)!.rotateZ(side === "R" ? 0.52 : -0.21);
      }
    }
  }
  copy.updateMatrixWorld(true);

  return { copy, skin };
}

function freezePose(skin: THREE.SkinnedMesh) {
  // The stationary examiner needs no second animated skeleton.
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
  return geometry;
}

export class Examiner extends THREE.Group {
  private needle = new THREE.Group();
  private skeleton?: THREE.Skeleton;
  private follow?: (walking: boolean) => void;

  readonly balance?: (time: number) => void;

  constructor(root: THREE.Object3D, readonly walk?: { start: number; end: number }, balance?: BalanceSetup) {
    super();
    const { copy, skin } = poseExaminer(root, !!walk, !!balance);
    const wrist = copy.getObjectByName("hand_R")!.getWorldPosition(new THREE.Vector3());
    const forearm = copy.getObjectByName("forearm_R")!;
    const elbow = forearm.getWorldPosition(new THREE.Vector3());
    const blue = new THREE.MeshStandardMaterial({ color: 0x579ab4, roughness: 0.8 });
    if (walk || balance) {
      this.skeleton = skin.skeleton;
      skin.geometry = skin.geometry.clone();
      skin.material = blue;
      skin.frustumCulled = false;
      this.add(copy);
    }
    if (walk) {
      // Parallel footprints. Follow the solved legs, trunk and free arm so
      // neither the feet nor the watch depend on the previous playback frame.
      const joints = skin.skeleton.bones
        .filter(b => /^(pelvis|spine_|thigh|shin|patella|hindfoot|midfoot|forefoot|toe_|upper_arm_L|forearm_L)/.test(b.name))
        .map(bone => {
          const source = root.getObjectByName(bone.name)!;
          return { bone, source, stance: { position: source.position.clone(), quaternion: source.quaternion.clone() } };
        });
      const neck = copy.getObjectByName("neck_lower")!;
      const upright = neck.quaternion.clone();
      const up = new THREE.Vector3(0, 1, 0)
        .applyQuaternion(neck.parent!.getWorldQuaternion(new THREE.Quaternion()).invert());
      const pelvis = joints.find(j => j.bone.name === "pelvis")!;
      const shoes = ["L", "R"].flatMap(side => [walkingShoe(root, side), walkingShoe(copy, side, true)]);
      for (const shoe of shoes) this.add(shoe.mesh);
      this.follow = walking => {
        for (const { bone, source, stance } of joints) {
          const pose = walking ? source : stance;
          bone.position.copy(pose.position);
          bone.quaternion.copy(pose.quaternion);
        }
        // Turn the head toward the participant on both legs of the walk.
        const halfAngleCos = pelvis.bone.quaternion.dot(pelvis.stance.quaternion);
        const headingCos = 2 * halfAngleCos ** 2 - 1;
        neck.quaternion.setFromAxisAngle(up, -0.66 * headingCos).multiply(upright);
        for (const shoe of shoes) shoe.update();
      };
    } else if (!balance) {
      const body = new THREE.Mesh(freezePose(skin), blue);
      body.castShadow = body.receiveShadow = true;
      this.add(body);
      this.position.set(0.8, 0, -0.4);
      this.rotation.y = -1.05;
    }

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
    if (walk || balance) {
      forearm.attach(band);
      forearm.attach(watch);
      if (balance) this.balance = balanceExaminer(root, copy, skin, balance);
      else copy.position.x += 0.86;
    }
  }

  dispose() {
    this.skeleton?.dispose();
  }

  setTime(seconds: number, time: number) {
    this.balance?.(time);
    if (this.walk) this.follow!(time >= this.walk.start && time < this.walk.end);
    this.needle.rotation.z = -seconds * Math.PI / 30;
  }
}

// A low trainer fitted to the neutral sole. Follow the hindfoot's change
// from bind pose, including pitch during swing, without lifting the stance.
function walkingShoe(root: THREE.Object3D, side: string, examiner = false) {
  const mesh = new THREE.Group();
  mesh.name = examiner ? `examiner_shoe_${side}` : `shoe_${side}`;
  const skin = root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh;
  const ankle = skin.skeleton.getBoneByName(`hindfoot_${side}`)!;
  const bind = skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(ankle)];
  const inverse = new THREE.Quaternion().setFromRotationMatrix(bind);
  const height = new THREE.Vector3().setFromMatrixPosition(bind.clone().invert()).y;
  const sole = new THREE.MeshStandardMaterial({ color: 0xe0e9ed });
  const upper = new THREE.MeshStandardMaterial({ color: examiner ? 0x245369 : 0x243754 });
  // Cross sections in mm give the centre line, half width, top and sole rise.
  const sections = [
    [-96, 5, 72, 5], [-85, 37, 104, 2], [-60, 47, 116, 0], [15, 50, 118, 0],
    [55, 56, 94, 0], [85, 59, 76, 0], [135, 57, 58, 0], [168, 49, 48, 2], [187, 30, 37, 5], [194, 4, 24, 8],
  ];
  const round = (n: number) => Math.sign(n) * Math.sqrt(Math.abs(n));
  for (const material of [sole, upper]) {
    const vertices: number[] = [], indices: number[] = [];
    for (const [z, width, top, rise] of sections) {
      const bottom = material === sole ? rise : 13;
      const depth = material === sole ? 18 - rise : top - 13;
      const base = vertices.length / 3;
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        const x = width * round(Math.cos(a));
        const y = bottom + (1 + round(Math.sin(a))) * depth / 2;
        vertices.push(x / 1000, y / 1000 - height, z / 1000);
        if (base) {
          const j = base + i, k = base + (i + 1) % 16;
          indices.push(j - 16, k - 16, j, k - 16, k, j);
        }
      }
    }
    const last = vertices.length / 3 - 16;
    for (let i = 1; i < 15; i++) indices.push(0, i + 1, i, last, last + i, last + i + 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const part = new THREE.Mesh(geometry, material);
    part.castShadow = true;
    mesh.add(part);
  }
  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.006, 0.007), sole);
    lace.position.set(0, 0.098 - height - i * 0.009, 0.048 + i * 0.015);
    lace.rotation.x = 0.54;
    mesh.add(lace);
  }
  return { mesh, update() {
    ankle.getWorldPosition(mesh.position);
    ankle.getWorldQuaternion(mesh.quaternion).multiply(inverse);
  } };
}
