import * as THREE from "three";
import type { AccessorySpec } from "./solver.js";

export interface GuideEquipment {
  accessories: { spec: AccessorySpec; objs: THREE.Object3D[] }[];
  apparatus: { id: string; kind: string; group: THREE.Object3D }[];
}

function shown(object?: THREE.Object3D): boolean {
  if (!object?.visible) return false;
  for (let parent = object.parent; parent; parent = parent.parent) if (!parent.visible) return false;
  return true;
}

const up = new THREE.Vector3(0, 1, 0);
const down = new THREE.Vector3(0, -1, 0);
const arrowLength = 0.24;

/** A fixed-length arrow in the room, independent of the load's rotation. */
export class PullArrow extends THREE.Group {
  readonly tip = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly pole?: THREE.Object3D;
  readonly bounds = new THREE.Box3();
  private readonly parts?: THREE.Object3D[];
  private readonly loop?: THREE.Object3D;

  constructor(
    private readonly kind: "dumbbell" | "kettlebell" | "band",
    equipment: GuideEquipment, private readonly caption?: string,
  ) {
    super();
    const attach = { dumbbell: "hand_R", kettlebell: "both_hands", band: "ankle_glide_to_pole_R" }[kind];
    this.parts = equipment.accessories.find(({ spec }) => spec.attach === attach &&
      spec.kind === (kind === "band" ? "resistance_band" : kind))?.objs;
    this.pole = equipment.apparatus.find(a => a.kind === "pole")?.group;
    this.loop = equipment.accessories.find(({ spec }) => spec.kind === "thigh_band")?.objs[0];
    // Draw a dark silhouette behind the arrow on both light and dark surfaces.
    for (const rim of [0.009, 0]) {
      const profile = [[0, -rim], [0.013 + rim, -rim], [0.013 + rim, 0.16 - rim],
        [0.043 + rim * 1.6, 0.16 - rim], [0, arrowLength + rim * 2]];
      const mesh = new THREE.Mesh(
        new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 24),
        new THREE.MeshBasicMaterial({ color: rim ? 0x13243b : 0xff9864, transparent: true,
          depthTest: false, depthWrite: false, toneMapped: false })
      );
      if (kind === "band") mesh.scale.set(0.72, 1, 0.72);
      mesh.renderOrder = rim ? 4 : 5;
      this.add(mesh);
    }
  }

  update(enabled?: boolean) {
    const [load, ordinaryArrow] = this.parts ?? [];
    this.visible = !!enabled && shown(load);
    if (this.kind === "band") {
      // Guides own the direction switch while open, including when it's off.
      // Leave the original prop alone for embeds that omit the new option.
      if (ordinaryArrow) ordinaryArrow.visible = enabled === undefined && load.visible;
      this.visible &&= shown(this.pole);
      if (!this.visible) return;
      // The first two rows of the rendered glide band are the pole tie and
      // the exit on the outside of the right heel. Follow that actual tail.
      const vertices = (load as THREE.Mesh).geometry.attributes.position;
      const edge = (i: number, p: THREE.Vector3) => load.localToWorld(
        p.fromBufferAttribute(vertices, i).lerp(this.tip.fromBufferAttribute(vertices, i + 1), 0.5));
      edge(2, this.position);
      edge(0, this.direction);
      this.bounds.expandByPoint(this.direction);
      this.direction.sub(this.position).normalize();
    } else {
      if (!this.visible) return;
      const body = load.children[0] as THREE.Mesh;
      if (!body.geometry.boundingBox) body.geometry.computeBoundingBox();
      body.localToWorld(body.geometry.boundingBox!.getCenter(this.position));
      this.direction.copy(down);
    }
    this.quaternion.setFromUnitVectors(up, this.direction);
    this.tip.copy(this.position).addScaledVector(this.direction, arrowLength);
    this.bounds.expandByPoint(this.position).expandByPoint(this.tip);
  }

  get cue() {
    if (!this.visible) return this.kind === "band" ? "Show the band and pole to see the pull"
      : "Show the " + this.kind + " to see gravity";
    if (this.kind === "kettlebell" && !shown(this.loop)) return "Gravity pulls the bell down";
    return this.caption;
  }
}

// Locate the audited skin patch once at setup. A passing limb close to a
// surface elsewhere is not evidence of support. All distances are in metres.
export function supportPatches(kind: "floor" | "chair", body: THREE.SkinnedMesh,
  setup: THREE.BufferGeometry, equipment: GuideEquipment) {
  const { skinIndex } = body.geometry.attributes;
  const skin = setup.attributes.position;
  const p = new THREE.Vector3(), q = new THREE.Vector3(), triangle = new THREE.Triangle();

  function patch(label: string, bones: RegExp, options: {
    prop?: THREE.Object3D; pieces?: number[]; changing?: boolean;
  } = {}) {
    const { prop, pieces = [] } = options;
    const surface = new THREE.Vector3();
    const tolerance = kind === "floor" ? 0.0025 : 0.003;
    let vertex = -1, gap = tolerance;
    const meshes = prop ? pieces.map(i => prop.children[i] as THREE.Mesh) : [];
    for (let i = 0; i < skin.count; i++) {
      if (!bones.test(body.skeleton.bones[skinIndex.getX(i)].name)) continue;
      if (kind === "floor") {
        p.fromBufferAttribute(skin, i);
        if (Math.abs(p.y) < gap) {
          surface.set(p.x, 0, p.z);
          gap = Math.abs(p.y);
          vertex = i;
        }
        continue;
      }
      for (const mesh of meshes) {
        const { geometry } = mesh;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        mesh.worldToLocal(p.fromBufferAttribute(skin, i));
        if (geometry.boundingBox!.distanceToPoint(p) >= gap) continue;
        const index = geometry.index!;
        for (let j = 0; j < index.count; j += 3) {
          triangle.setFromAttributeAndIndices(geometry.attributes.position, index.getX(j), index.getX(j + 1), index.getX(j + 2));
          triangle.closestPointToPoint(p, q);
          const distance = q.distanceTo(p);
          if (distance >= gap) continue;
          gap = distance;
          mesh.localToWorld(surface.copy(q));
          vertex = i;
        }
      }
    }
    return {
      label,
      changing: !!options.changing && vertex >= 0,
      anchored(point: THREE.Vector3) {
        if (vertex < 0 || (prop && !shown(prop))) return false;
        body.getVertexPosition(vertex, point).applyMatrix4(body.matrixWorld);
        return prop ? point.distanceTo(surface) < tolerance :
          Math.abs(point.y) < tolerance && point.distanceTo(surface) < 0.01;
      },
    };
  }

  return kind === "floor" ? [
    patch("Left palm", /^(hand|palm.*)_L$/),
    patch("Right knee", /^shin_R$/),
    patch("Left knee", /^shin_L$/, { changing: true }),
  ] : [
    // Only the cushion, roller and tread, never the frame or post.
    patch("Right thigh pad", /^thigh_twist_R$/, {
      prop: equipment.apparatus.find(a => a.kind === "slant_board" && a.id === "thigh_pad")?.group, pieces: [1],
    }),
    patch("Left shin restraint", /^shin_L$/, {
      prop: equipment.apparatus.find(a => a.kind === "bar" && a.id === "bar")?.group, pieces: [1],
    }),
    ...(["Left", "Right"] as const).map(side => patch(side + " foot", new RegExp("(foot|toe).*_" + side[0] + "$"), {
      prop: equipment.apparatus.find(a => a.kind === "slant_board" && a.id === "footplate")?.group, pieces: [1],
    })),
  ];
}
