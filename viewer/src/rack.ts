import * as THREE from "three";
import type { MotionEntry } from "./registry.js";

// A rack is four uprights, two safeties and two hooks, authored as the plain
// boxes and bars that every published viewer can draw. With all eight present
// and square, draw them as one rack. Otherwise show the independent parts.
const uprights = ["rack_upright_1", "rack_upright_2", "rack_upright_3", "rack_upright_4"];
const safeties = ["rack_safety_left", "rack_safety_right"];
const hooks = ["rack_hook_left", "rack_hook_right"];

export function rack(motion: MotionEntry | null) {
  const find = (ids: string[], kind: string, yaw: number) => ids.flatMap(id =>
    motion?.apparatus?.filter(a => a.id === id && a.kind === kind && (a.yaw_deg ?? 0) === yaw && a.position_m && a.size_m) ?? []);
  const posts = find(uprights, "box", 0), rails = find(safeties, "bar", 90), cups = find(hooks, "box", 0);
  if (posts.length !== 4 || rails.length !== 2 || cups.length !== 2) return;
  return { posts, rails, cups, parts: new Set([...posts, ...rails, ...cups]) };
}

type Rack = NonNullable<ReturnType<typeof rack>>;
type Part = Rack["posts"][number];

/** Draw one part in its own group. The first upright also carries the base. */
export function addRackPart(group: THREE.Group, rack: Rack, part: Part) {
  const frame = new THREE.MeshStandardMaterial({ color: 0x43566b, roughness: 0.6, metalness: 0.3 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa7b5, roughness: 0.4, metalness: 0.6 });
  function box(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const [w, d, h] = part.size_m!;
  if (rack.rails.includes(part)) {
    // Local X runs along the rail. Its top stays level with the authored bar's
    // sleeves. A collar grips each upright at the chosen height.
    const top = d * 0.56;
    box(w, 0.05, 0.04, 0, top - 0.025, 0, steel);
    for (const end of [-1, 1]) box(0.066, 0.09, 0.066, end * w / 2, top - 0.05, 0, steel);
    return;
  }
  if (rack.cups.includes(part)) {
    // A shelf with a raised lip on the side away from its upright.
    const at = part.position_m!;
    const near = Math.min(...rack.posts.map(p => Math.abs(p.position_m![1] - at[1])));
    const post = rack.posts.find(p => Math.abs(p.position_m![1] - at[1]) === near)!;
    const away = Math.sign(post.position_m![1] - at[1]);
    box(w, 0.016, d, 0, 0.008, 0, steel);
    box(w, h, 0.012, 0, h / 2, away * (d / 2 - 0.006), steel);
    return;
  }
  box(w, h, d, 0, h / 2, 0, frame);
  if (part !== rack.posts[0]) return;
  // Floor rails join the uprights on each side. One crosspiece at the hook end
  // joins the sides, leaving the other end open to step or lie in.
  const [x0, y0] = part.position_m!;
  const xs = rack.posts.map(p => p.position_m![0]), ys = rack.posts.map(p => p.position_m![1]);
  const [left, right, back, front] = [Math.max(...xs), Math.min(...xs), Math.max(...ys), Math.min(...ys)];
  const end = Math.abs(rack.cups[0].position_m![1] - back) < Math.abs(rack.cups[0].position_m![1] - front) ? back : front;
  for (const x of [left, right]) box(w, 0.05, back - front + 0.16, x - x0, 0.025, y0 - (back + front) / 2, frame);
  box(left - right, 0.05, d, (left + right) / 2 - x0, 0.025, y0 - end, frame);
}
