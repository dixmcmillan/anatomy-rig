import * as THREE from "three";
import type { AnkleView } from "./ankle.js";

const colors = {
  achilles: 0xffefd3, plantarFascia: 0x66efcf,
  atfl: 0xffb431, cfl: 0x55edc4, ptfl: 0xf98fea,
  tibionavicular: 0xffb431, tibiocalcaneal: 0x55edc4, posteriorTibiotalar: 0xf98fea,
};
export type AnkleTissue = keyof typeof colors;
type Bone = "tibia" | "fibula" | "talus" | "calcaneus" | "navicular" | `prox${1 | 2 | 3 | 4 | 5}`;
type Footprints = Record<Bone, { positions: number[]; indices: number[] }>;
type Layer = NonNullable<AnkleView["layer"]>;

// Anatomical lateral, up and forward in mm. Cast in the original right
// atlas before reflecting the entire path, including the footprint rim.
class Fit {
  private readonly faces = new Map<Bone, THREE.Triangle[]>();
  constructor(readonly sign: number, private readonly data: Footprints) {}

  point(x: number, y: number, z: number) {
    return new THREE.Vector3(this.sign * x, y, z).multiplyScalar(0.001);
  }

  surface(bone: Bone, axis: "outer" | "inner" | "back" | "front" | "sole", u: number, v: number) {
    let faces = this.faces.get(bone);
    if (!faces) {
      const { positions, indices } = this.data[bone];
      const vertices = [];
      for (let i = 0; i < positions.length; i += 3) {
        vertices.push(new THREE.Vector3(-positions[i], positions[i + 1], positions[i + 2]).multiplyScalar(0.1));
      }
      faces = [];
      for (let i = 0; i < indices.length; i += 3) {
        faces.push(new THREE.Triangle(vertices[indices[i]], vertices[indices[i + 1]], vertices[indices[i + 2]]));
      }
      this.faces.set(bone, faces);
    }
    const ray = new THREE.Ray();
    if (axis === "sole") {
      ray.origin.set(u, 0, v);
      ray.direction.set(0, 1, 0);
    } else if (axis === "outer" || axis === "inner") {
      ray.origin.set(axis === "outer" ? 200 : 0, u, v);
      ray.direction.set(axis === "outer" ? -1 : 1, 0, 0);
    } else {
      ray.origin.set(u, v, axis === "back" ? -100 : 100);
      ray.direction.set(0, 0, axis === "back" ? 1 : -1);
    }
    let distance = Infinity;
    const hit = new THREE.Vector3(), nearest = new THREE.Vector3();
    for (const { a, b, c } of faces) {
      if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
      const d = hit.distanceToSquared(ray.origin);
      if (d < distance) {
        distance = d;
        nearest.copy(hit);
      }
    }
    if (!Number.isFinite(distance)) throw new Error("Missing " + bone + " footprint at " + [u, v]);
    return this.point(nearest.x, nearest.y, nearest.z);
  }
}

// Sweep rounded sections along individual fibres. Adjacent quadratic
// segments share their guide midpoint and tangent. The first and last
// sections stay exactly on their own moving triangles.
class Band extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  private readonly rest: THREE.Vector3[][] = [];
  private readonly curve = new THREE.QuadraticBezierCurve3();
  private readonly posed: THREE.Vector3[];
  private readonly sample = new THREE.Vector3();
  private readonly positions: THREE.BufferAttribute;
  readonly rows: number;

  constructor(
    readonly part: AnkleTissue, readonly layer: Layer, readonly sides: number,
    private readonly frames: THREE.Matrix4[], reverse: boolean,
    profile: (u: number, v: number) => THREE.Vector3[],
  ) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.54, transparent: true, alphaTest: 0.01,
    }));
    this.name = part;
    // The sole faces away from both overhead lights.
    if (layer === "fascia") this.material.emissive.setHex(0x06332b);
    this.posed = frames.map(() => new THREE.Vector3());
    this.rows = (frames.length - 2) * 7;
    this.positions = new THREE.BufferAttribute(new Float32Array((this.rows + 1) * sides * 3), 3);
    this.geometry.setAttribute("position", this.positions.setUsage(THREE.DynamicDrawUsage));
    const indices = [], shades = [], uv = [];
    const tint = new THREE.Color(colors[part]), muscle = new THREE.Color(0xc95649);
    for (let j = 0; j < sides; j++) {
      const a = j * Math.PI * 2 / sides;
      this.rest.push(profile(Math.cos(a), Math.sin(a)));
    }
    for (let i = 0; i <= this.rows; i++) {
      const t = i / this.rows;
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j, b = i * sides + (j + 1) % sides;
        if (i < this.rows) indices.push(a, b, a + sides, b, b + sides, a + sides);
        const u = Math.cos(j * Math.PI * 2 / sides);
        const calf = part === "achilles";
        const c = tint.clone().lerp(muscle, calf ? THREE.MathUtils.smoothstep(t + 0.13 * u * u, 0.56, 0.95) : 0);
        c.multiplyScalar((0.66 + 0.34 * Math.sin(Math.PI * t)) * (1 - 0.24 * u ** 6));
        shades.push(c.r, c.g, c.b, calf ? 1 - THREE.MathUtils.smoothstep(t, 0.8, 1) : 1);
        uv.push(u * (calf ? 2 : 1), t);
      }
    }
    const last = this.rows * sides;
    for (let i = 0; i < sides / 2; i++) {
      const j = (sides - i) % sides, k = sides - 1 - i;
      if (i > 0) indices.push(i, j, i + 1, last + i, last + i + 1, last + j);
      if (k > i + 1) indices.push(j, k, i + 1, last + j, last + i + 1, last + k);
    }
    this.geometry.setIndex(reverse ? indices.reverse() : indices);
    this.geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 4));
    this.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  }

  pose() {
    const { posed, curve, positions, sides } = this;
    for (let j = 0; j < sides; j++) {
      for (let k = 0; k < posed.length; k++) posed[k].copy(this.rest[j][k]).applyMatrix4(this.frames[k]);
      curve.v0.copy(posed[0]);
      for (let k = 1; k < posed.length - 1; k++) {
        curve.v1.copy(posed[k]);
        curve.v2.copy(posed[k + 1]);
        if (k < posed.length - 2) curve.v2.lerp(curve.v1, 0.5);
        for (let i = k === 1 ? 0 : 1; i <= 7; i++) {
          const p = curve.getPoint(i / 7, this.sample);
          positions.setXYZ(((k - 1) * 7 + i) * sides + j, p.x, p.y, p.z);
        }
        curve.v0.copy(curve.v2);
      }
    }
    positions.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.boundingSphere = null;
  }
}

function bands(fit: Fit, shin: THREE.Matrix4, heel: THREE.Matrix4, arch: THREE.Matrix4, toes: THREE.Matrix4[]) {
  const p = fit.point.bind(fit), seat = fit.surface.bind(fit);
  const mirror = fit.sign < 0;
  return [
    // The lower flare wraps the back of the tuberosity. The upper flare
    // continues into the calf, without a fictitious attachment to the shin.
    new Band("achilles", "achilles", 36, [heel, heel, heel, shin, shin, shin], !mirror, (u, v) => [
      seat("calcaneus", "back", 115.5 + 8.5 * u, 37 + 5.5 * v),
      p(113 + 7.5 * u, 47, -50 + 2.3 * v + 1.8 * u * u),
      p(109 + 5.9 * u, 60, -42 + 2.5 * v),
      p(110 + 5.6 * u, 118, -32 + 3 * v),
      p(109 + 8 * u, 147, -35 + 3.4 * v),
      p(108 + 18 * u, 212, -34 + 5 * v + 5 * u * u),
    ]),
    // Closely packed at the medial tubercle, spreading under the arch,
    // each slip rounds its metatarsal head before following its own toe.
    ...[
      [84.5, 136.5, 5.5], [107.7, 137.5, 3.1], [124, 134, 2.9], [138, 132.2, 2.5], [154, 131.3, 1.9],
    ].map(([x, z, width], i) => {
      const toe = toes[i], ray = i - 2;
      return new Band("plantarFascia", "fascia", 20, [heel, heel, heel, arch, arch, arch, toe, toe], mirror, (u, v) => [
        seat("calcaneus", "sole", 112 + 3 * ray + 1.46 * u, -17.5 + 2.3 * v),
        p(112 + 3 * ray + 1.46 * u, 11 + 1.2 * v, -15 + 1.8 * v),
        p(112 + 4.1 * ray + 2 * u, 13 + 1.6 * v, 4),
        p(114 + 6.6 * ray + 3.23 * u, 23 - 1.8 * ray + 1.5 * v, 48),
        p(116 + 11 * ray + 5.2 * u, 14 - ray + 1.3 * v, 92),
        p(x + width * u, (i === 4 ? 12 : 9) + 1.1 * v, 121),
        p(x + width * u, (i === 4 ? 11.2 : 9.2) + 1.2 * v, z - 2.1 - 0.55 * v),
        seat(("prox" + (i + 1)) as Bone, "sole", x + width * u, z - 1.15 * v),
      ]);
    }),
    new Band("atfl", "lateral", 24, [shin, shin, heel, heel], !mirror, (u, v) => [
      seat("fibula", "front", 135 + 1.5 * v, 76.5 + 3.1 * u),
      p(133 + 0.9 * v, 76.5 + 3 * u, 23 + 1.1 * v),
      p(126 + 0.5 * v, 76.5 + 3.2 * u, 27.5 + 1.1 * v),
      seat("talus", "outer", 77 + 3 * u, 26 + 1.15 * v),
    ]),
    new Band("cfl", "lateral", 24, [shin, shin, heel, heel], !mirror, (u, v) => [
      seat("fibula", "outer", 70 + 1.6 * v, 11 + 2.6 * u),
      p(141 + 1.5 * v, 64, 8 + 3.1 * u),
      p(135 + 1.5 * v, 52 - 1.4 * u, -6 + 3.1 * u),
      seat("calcaneus", "outer", 46 - 1.7 * v, -10 + 4.3 * u),
    ]),
    new Band("ptfl", "lateral", 24, [shin, shin, heel, heel], mirror, (u, v) => [
      seat("fibula", "inner", 77 + 2.3 * u, 5 - 1.2 * v),
      p(131 + v, 76 + 2.6 * u, -3 - 1.1 * v),
      p(125 + 0.4 * v, 73 + 2.5 * u, -12 - 1.3 * v),
      seat("talus", "back", 119.5 - 1.2 * v, 75 + 2 * u),
    ]),
    // Three representative rays of the medial deltoid complex.
    new Band("tibionavicular", "medial", 24, [shin, shin, arch, arch], mirror, (u, v) => [
      seat("tibia", "inner", 89 + 1.7 * u, 16 - 0.8 * v),
      p(92 - 0.9 * v, 81 + 1.9 * u, 21 + 1.5 * u),
      p(88.2 - 0.55 * v, 55 + 1.2 * u - 0.9 * v, 41 + 3.7 * u),
      seat("navicular", "inner", 52 - 1.2 * v, 43 + 4 * u),
    ]),
    new Band("tibiocalcaneal", "medial", 24, [shin, shin, heel, heel], mirror, (u, v) => [
      seat("tibia", "inner", 87.8 + 1.2 * v, 12.4 + 1.7 * u),
      p(90 - 1.2 * v, 82, 12 + 2.6 * u),
      p(92 - 1.2 * v, 67, 12 + 3.2 * u),
      seat("calcaneus", "inner", 60 - 1.6 * v, 12 + 4 * u),
    ]),
    new Band("posteriorTibiotalar", "medial", 24, [shin, shin, heel, heel], mirror, (u, v) => [
      seat("tibia", "inner", 93 + 1.3 * v, 6.7 + 2.5 * u),
      p(90 - v, 90, 4 + 2.2 * u),
      p(93 - 1.2 * v, 76, -1 + 3.1 * u),
      seat("talus", "inner", 73 - 1.5 * v, -2 + 3.5 * u),
    ]),
  ];
}

export class AnkleTissues extends THREE.Group {
  private readonly parts: Band[];
  private readonly frames = Array.from({ length: 6 }, () => new THREE.Matrix4());
  private readonly texture: THREE.DataTexture;
  private joints: number[] = [];

  constructor(sign: number, data: Footprints, shin: THREE.Matrix4, heel: THREE.Matrix4) {
    super();
    this.parts = bands(new Fit(sign, data), shin, heel, this.frames[0], this.frames.slice(1));
    const pixels = new Uint8Array(256 * 4);
    for (let i = 0; i < 256; i++) {
      const a = i * Math.PI / 128;
      const light = 211 + 24 * Math.sin(5 * a + Math.sin(3 * a)) + 20 * Math.sin(9 * a);
      pixels.set([light, light, light, 255], 4 * i);
    }
    this.texture = new THREE.DataTexture(pixels, 256, 1);
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.generateMipmaps = true;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.needsUpdate = true;
    for (const mesh of this.parts) mesh.material.map = this.texture;
    this.add(...this.parts);
  }

  bindFigure(rig: THREE.Skeleton, suffix: string) {
    this.joints = ["midfoot", ...[1, 2, 3, 4, 5].map(i => "toe_" + i + "_01")]
      .map(name => rig.bones.indexOf(rig.getBoneByName(name + suffix)!));
  }

  show({ layer, focus }: AnkleView) {
    this.visible = !!layer && layer !== "bones";
    for (const mesh of this.parts) {
      mesh.visible = mesh.layer === layer;
      const active = !focus || mesh.part === focus;
      mesh.material.opacity = active ? 1 : 0.1;
      mesh.material.depthWrite = active;
      mesh.renderOrder = active ? -1 : -2;
    }
  }

  pose(rig: THREE.Skeleton) {
    if (!this.visible) return;
    for (let i = 0; i < this.frames.length; i++) {
      const joint = this.joints[i];
      this.frames[i].multiplyMatrices(rig.bones[joint].matrixWorld, rig.boneInverses[joint]);
    }
    for (const mesh of this.parts) if (mesh.visible) mesh.pose();
  }

  pick(ray: THREE.Raycaster) {
    return ray.intersectObjects<Band>(this.parts.filter(m => m.visible && m.material.depthWrite), false)[0];
  }

  dispose() {
    this.texture.dispose();
    for (const mesh of this.parts) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
