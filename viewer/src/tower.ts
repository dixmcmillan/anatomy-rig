import * as THREE from "three";
import type { MotionEntry } from "./registry.js";

// A power tower is fourteen plain parts that every published viewer can draw.
// Side 1 holds the top bar with two neutral handles and the push-up handles.
// Side 2 holds the back pad, two forearm pads with upright grips and two dip
// handles. Two floor skids carry it. With all fourteen present, draw them as
// one frame. Otherwise show the independent bars, boxes and poles.
const ids = {
  bar: "pullup_bar", neutralL: "tower_neutral_left", neutralR: "tower_neutral_right",
  skidL: "tower_skid_left", skidR: "tower_skid_right", back: "tower_back_pad",
  padL: "tower_arm_pad_left", padR: "tower_arm_pad_right", gripL: "tower_grip_left", gripR: "tower_grip_right",
  dipL: "tower_dip_left", dipR: "tower_dip_right", pushL: "tower_pushup_left", pushR: "tower_pushup_right",
} as const;
type Key = keyof typeof ids;
const kinds: Partial<Record<Key, string>> = {
  bar: "bar", neutralL: "bar", neutralR: "bar", dipL: "bar", dipR: "bar", pushL: "bar", pushR: "bar",
  gripL: "pole", gripR: "pole",
};

type Part = NonNullable<MotionEntry["apparatus"]>[number];

export function tower(motion: MotionEntry | null) {
  const found = {} as Record<Key, Part>;
  for (const key of Object.keys(ids) as Key[]) {
    const kind = kinds[key] ?? "box";
    const part = motion?.apparatus?.find(a => a.id === ids[key] && a.kind === kind && a.position_m && a.size_m);
    if (!part) return;
    found[key] = part;
  }
  const { skidL } = found;
  const yaw = THREE.MathUtils.degToRad(skidL.yaw_deg ?? 0);
  const [bx, by, bz] = skidL.position_m!;
  // A part's position in the left skid's space: X across, Y up, Z toward side 2.
  const at = (part: Part) => {
    const [x, y, z] = part.position_m!;
    return new THREE.Vector3(x - bx, z - bz, by - y).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -yaw);
  };
  return { ...found, at, parts: new Set(Object.values(found)) };
}

type Tower = NonNullable<ReturnType<typeof tower>>;

const tube = 0.05;

/** Draw one part in its own group. The left skid also carries the steel frame. */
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
  const is = (...keys: Key[]) => keys.some(key => tower[key] === part);

  if (is("bar", "neutralL", "neutralR", "dipL", "dipR", "pushL", "pushR")) {
    // The first child is the surface the hands hold, along local X.
    add(new THREE.CylinderGeometry(d / 2, d / 2, w, 24).rotateZ(Math.PI / 2), is("bar") ? steel : grip);
    if (is("pushL", "pushR")) {
      // Two short legs stand the loop on its skid.
      const drop = part.position_m![2] - tower.skidL.position_m![2] - tower.skidL.size_m![2];
      const leg = drop - d / 2 + 0.004;
      for (const end of [-1, 1]) add(new THREE.BoxGeometry(0.02, leg, 0.02), frame, end * (w / 2 - 0.01), -drop + leg / 2);
    }
    return;
  }
  if (is("gripL", "gripR")) {
    // An upright grip at the front of a forearm pad. The hand wraps the authored pole.
    add(new THREE.CylinderGeometry(w / 2, w / 2, h, 20), grip, 0, h / 2);
    return;
  }
  if (!is("skidL", "skidR")) {
    // The back and forearm pads fill the authored boxes, so the drawn surface is the one the pins use.
    add(new THREE.BoxGeometry(w, h, d), pad, 0, h / 2);
    return;
  }
  add(new THREE.BoxGeometry(w, h, d), frame, 0, h / 2);
  if (!is("skidL")) return;

  // Everything below is in the left skid's space, with `mid` on the centre line.
  const mid = tower.at(tower.skidR).x / 2, half = Math.abs(mid);
  const bar = tower.at(tower.bar), back = tower.at(tower.back), neutral = tower.at(tower.neutralL);
  const arm = tower.at(tower.padL), post = tower.at(tower.gripL), dip = tower.at(tower.dipL);
  // The uprights stand just behind the back pad, on the middle of the skids.
  const plane = back.z - tower.back.size_m![1] / 2 - tube / 2;
  const top = bar.y, low = h / 2;
  // The top crossbar overhangs the uprights, so the bar's two arms clear a hand on the wide bar.
  const reach = Math.max(half + 0.06, tower.bar.size_m![0] / 2 - 0.13);
  beam(v(mid - half, low, plane), v(mid + half, low, plane));
  beam(v(mid - reach - 0.02, top, plane), v(mid + reach + 0.02, top, plane));
  const armBar = arm.y - 0.02, backBar = back.y + tower.back.size_m![2] - 0.09;
  for (const y of [armBar, backBar]) beam(v(mid - half, y, plane), v(mid + half, y, plane), 0.045);
  for (const side of [-1, 1]) {
    const x = mid + side * half;
    beam(v(x, h, plane), v(x, top + 0.025, plane));
    beam(v(x, top - 0.2, plane), v(mid + side * (reach - 0.01), top - 0.02, plane), 0.03);
    // Side 1: an arm carries each end of the bar, and a stub off the crossbar carries a neutral handle.
    const out = mid + side * reach, handle = mid + side * Math.abs(neutral.x - mid);
    beam(v(out, top, plane), v(out, top, bar.z - 0.03), 0.04);
    beam(v(handle, neutral.y, plane), v(handle, neutral.y, neutral.z + tower.neutralL.size_m![0] / 2 - 0.01), 0.03);
    // Side 2: an arm under each forearm pad, an upright grip on its end, then a drop to the dip handle.
    const padX = mid + side * Math.abs(arm.x - mid), dipX = mid + side * Math.abs(dip.x - mid);
    const start = dip.z - tower.dipL.size_m![0] / 2 + 0.01;
    beam(v(padX, armBar, plane), v(padX, armBar, post.z + 0.02), 0.04);
    beam(v(padX, armBar, post.z), v(dipX, dip.y, start), 0.03);
    beam(v(x, armBar - 0.25, plane), v(padX, armBar - 0.02, plane + 0.22), 0.03);
  }
}
