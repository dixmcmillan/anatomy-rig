import * as THREE from "three";
import type { MotionEntry } from "./registry.js";

// A power tower is nine plain parts that every published viewer can draw: the
// top bar, two dip handles, a back pad, two forearm pads, a base and two
// push-up handles. With all nine present, draw them as one frame. Otherwise
// show the independent bars and boxes.
const ids = {
  bar: "pullup_bar", dipL: "tower_dip_left", dipR: "tower_dip_right", back: "tower_back_pad",
  padL: "tower_arm_pad_left", padR: "tower_arm_pad_right", base: "tower_base",
  pushL: "tower_pushup_left", pushR: "tower_pushup_right",
} as const;
const bars: (keyof typeof ids)[] = ["bar", "dipL", "dipR", "pushL", "pushR"];

type Part = NonNullable<MotionEntry["apparatus"]>[number];

export function tower(motion: MotionEntry | null) {
  const found = {} as Record<keyof typeof ids, Part>;
  for (const key of Object.keys(ids) as (keyof typeof ids)[]) {
    const kind = bars.includes(key) ? "bar" : "box";
    const part = motion?.apparatus?.find(a => a.id === ids[key] && a.kind === kind && a.position_m && a.size_m);
    if (!part) return;
    found[key] = part;
  }
  const { base } = found;
  const yaw = THREE.MathUtils.degToRad(base.yaw_deg ?? 0);
  const [bx, by, bz] = base.position_m!;
  // A part's position in the base's space: X across, Y up, Z toward the front.
  const at = (part: Part) => {
    const [x, y, z] = part.position_m!;
    return new THREE.Vector3(x - bx, z - bz, by - y).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -yaw);
  };
  return { ...found, at, parts: new Set(Object.values(found)) };
}

type Tower = NonNullable<ReturnType<typeof tower>>;

const tube = 0.05;

/** Draw one part in its own group. The base also carries the steel frame. */
export function addTowerPart(group: THREE.Group, tower: Tower, part: Part) {
  const frame = new THREE.MeshStandardMaterial({ color: 0x43566b, roughness: 0.6, metalness: 0.3 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xb4becb, roughness: 0.3, metalness: 0.76 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.94, metalness: 0.02 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x364250, roughness: 0.76, metalness: 0.08 });
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  // Square tube between two points.
  function beam(from: THREE.Vector3, to: THREE.Vector3, size = tube, material: THREE.Material = frame) {
    const along = to.clone().sub(from);
    const mesh = add(new THREE.BoxGeometry(size, along.length(), size), material);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, along.normalize());
  }
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const [w, d, h] = part.size_m!;

  if (part === tower.bar || part === tower.dipL || part === tower.dipR || part === tower.pushL || part === tower.pushR) {
    // The first child is the surface the hands hold, along local X.
    const handle = part !== tower.bar;
    add(new THREE.CylinderGeometry(d / 2, d / 2, w, 24).rotateZ(Math.PI / 2), handle ? grip : steel);
    if (part === tower.pushL || part === tower.pushR) {
      // Two short legs stand the handle on the front of the base.
      const drop = part.position_m![2] - tower.base.position_m![2] - tower.base.size_m![2];
      const leg = drop - d / 2 + 0.004;
      for (const end of [-1, 1]) add(new THREE.BoxGeometry(0.02, leg, 0.02), frame, end * (w / 2 - 0.01), -drop + leg / 2);
    }
    return;
  }
  if (part !== tower.base) {
    // The back and forearm pads fill the authored boxes, so the drawn surface is the one the pins use.
    add(new THREE.BoxGeometry(w, h, d), pad, 0, h / 2);
    return;
  }

  const bar = tower.at(tower.bar), back = tower.at(tower.back);
  const dip = tower.at(tower.dipL), arm = tower.at(tower.padL), push = tower.at(tower.pushL);
  const side = w / 2 - tube / 2, front = d / 2, low = h / 2;
  // Uprights stand just behind the back pad.
  const rear = back.z - tower.back.size_m![1] / 2 - 0.07 - tube / 2;
  const top = bar.y;
  for (const x of [-side, side]) {
    beam(v(x, low, -front), v(x, low, front), tube);
    beam(v(x, h, rear), v(x, top + 0.035, rear));
    // Each top arm reaches forward to carry one end of the bar.
    beam(v(x, top, rear + tube / 2), v(x, top, bar.z + 0.03));
    beam(v(x, top - 0.24, rear), v(x, top - 0.01, rear + 0.23), 0.03);
  }
  beam(v(-side, low, -front + tube / 2), v(side, low, -front + tube / 2));
  beam(v(-side, low, push.z), v(side, low, push.z));
  // One crossbar each for the forearm pads, the dip handles and the top of the back pad.
  const padBar = arm.y - 0.025, dipBar = dip.y, backBar = back.y + tower.back.size_m![2] - 0.09;
  for (const y of [padBar, dipBar, backBar]) beam(v(-side, y, rear), v(side, y, rear), 0.045);
  beam(v(0, padBar, rear), v(0, backBar, rear), 0.06);
  for (const y of [back.y + 0.1, backBar]) {
    beam(v(0, y, rear), v(0, y, back.z - tower.back.size_m![1] / 2), 0.04);
  }
  for (const x of [-1, 1]) {
    const reach = tower.padL.size_m![1] / 2 - 0.03;
    beam(v(x * arm.x, padBar, rear), v(x * arm.x, padBar, arm.z + reach), 0.04);
    const handle = tower.dipL.size_m![0] / 2;
    beam(v(x * dip.x, dipBar, rear), v(x * dip.x, dipBar, dip.z - handle + 0.01), 0.04);
  }
}
