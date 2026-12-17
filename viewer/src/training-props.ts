import * as THREE from "three";
import type { AccessorySpec, ApparatusSpec, MotionPhase } from "./registry.js";

const up = new THREE.Vector3(0, 1, 0);
const rubber = () => new THREE.MeshStandardMaterial({ color: 0x117f99, roughness: 0.58 });
const tread = () => new THREE.MeshStandardMaterial({ color: 0x273744, roughness: 0.9 });

/** A downward cue over the supported pad. The arrow moves, the toe stays still. */
export function createToePressArrow(height: number, depth: number): THREE.Mesh {
  const profile = [[0, -0.043], [0.012, -0.027], [0.005, -0.027], [0.005, 0], [0, 0]];
  const arrow = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 32),
    new THREE.MeshBasicMaterial({ color: 0xd65b04, toneMapped: false })
  );
  arrow.name = "toe-press-arrow";
  arrow.position.set(0, height + 0.074, -depth / 2);
  return arrow;
}

/** The first active phase builds pressure. Secondary emphasis cues the release. */
export function updateToePressArrow(arrow: THREE.Mesh, phases: MotionPhase[], time: number): void {
  const start = phases.findIndex(p => p.active_muscles.primary.includes("foot_intrinsics_R"));
  const release = phases.findIndex(p => p.active_muscles.secondary.includes("foot_intrinsics_R"));
  if (start < 0 || release <= start || !phases[release + 1]) {
    arrow.visible = false;
    return;
  }
  const press = THREE.MathUtils.smoothstep(time, phases[start].t, phases[start + 1].t);
  const ease = THREE.MathUtils.smoothstep(time, phases[release].t, phases[release + 1].t);
  arrow.visible = time >= phases[start].t && time < phases[release + 1].t;
  arrow.scale.setScalar((0.5 + 0.5 * press) * (1 - ease));
}

/** Centered, unit-radius shell. The lower half is omitted for a balance dome. */
export function ballShell(half = false): THREE.Group {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI),
    rubber()
  );
  shell.castShadow = shell.receiveShadow = true;
  group.add(shell);
  const seam = new THREE.MeshStandardMaterial({ color: 0x14697c, roughness: 0.75 });
  for (let i = half ? 1 : -5; i <= 5; i++) {
    const height = i * 0.15;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(1 - height ** 2), 0.006, 6, 64), seam);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height;
    group.add(ring);
  }
  return group;
}

export function addBallSupport(group: THREE.Group, kind: ApparatusSpec["kind"], w: number, d: number, h: number): void {
  const dome = kind !== "stability_ball";
  const shell = ballShell(dome);
  if (dome) {
    const thickness = 0.024;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, thickness, 64), tread());
    disc.scale.set(w / 2, 1, d / 2);
    disc.receiveShadow = disc.castShadow = true;
    const flatUp = kind === "balance_platform";
    disc.position.y = flatUp ? h - thickness / 2 : thickness / 2;
    shell.rotation.x = flatUp ? Math.PI : 0;
    shell.position.y = flatUp ? h - thickness : thickness;
    shell.scale.set(w * 0.47, h - thickness, d * 0.47);
    group.add(disc);
  } else {
    shell.position.y = h / 2;
    shell.scale.set(w / 2, h / 2, d / 2);
  }
  group.add(shell);
}

export function createTrainingProp(spec: AccessorySpec): THREE.Object3D[] {
  if (spec.kind === "stability_ball") return [ballShell()];
  if (spec.kind === "slider") {
    return Array.from({ length: spec.attach === "both_feet" ? 2 : 1 }, () => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.012, 40), rubber());
      disc.receiveShadow = true;
      return disc;
    });
  }
  const radius = spec.attach.includes("toe") ? 0.005 : 0.012;
  return [new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), rubber())];
}

export function updateTrainingProp(
  spec: AccessorySpec, objs: THREE.Object3D[], root: THREE.Object3D, left: THREE.Vector3,
  right: THREE.Vector3, apparatus: ApparatusSpec[] = []
): void {
  const point = (bone: string) => root.getObjectByName(bone)?.getWorldPosition(new THREE.Vector3());
  const obj = objs[0];
  const side = spec.attach.endsWith("_R") ? "R" : "L";
  if (spec.kind === "slider") {
    objs.forEach((disc, i) => {
      const foot = point("forefoot_" + (i ? "R" : side));
      if (foot) disc.position.set(foot.x, 0.006, foot.z);
    });
  } else if (spec.kind === "stability_ball") {
    const knees = spec.attach === "between_knees";
    const start = knees ? point("shin_L") : left;
    const end = knees ? point("shin_R") : right;
    if (!start || !end) return;
    obj.position.lerpVectors(start, end, 0.5);
    obj.scale.setScalar(THREE.MathUtils.clamp(start.distanceTo(end) / 2 - (knees ? 0.065 : 0.02), 0.13, 0.4));
  } else {
    const anchor = apparatus.find(a => a.kind === "pole");
    const [x, y, z] = anchor?.position_m ?? [0, -1.5, 0];
    const top = new THREE.Vector3(x, z + (anchor?.size_m?.[2] ?? 1.5), -y);
    const start = spec.attach === "between_toes" ? point("toe_1_02_L") :
      spec.attach.startsWith("toe_") ? point("toe_1_02_" + side) :
      spec.attach === "between_hands" ? left : top;
    const end = spec.attach === "between_toes" ? point("toe_1_02_R") :
      spec.attach === "between_hands" || side === "R" ? right : left;
    if (!start || !end) return;
    const axis = end.clone().sub(start);
    obj.position.lerpVectors(start, end, 0.5);
    obj.scale.y = axis.length();
    obj.quaternion.setFromUnitVectors(up, axis.normalize());
  }
}
