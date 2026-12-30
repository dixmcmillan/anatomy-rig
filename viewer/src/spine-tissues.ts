import * as THREE from "three";
import { intervals, type Disc } from "./spine-levels.js";

const colors = {
  discs: 0x58e3ff, anterior: 0xffedba, posterior: 0xff83cb,
  supraspinous: 0x60f7bc, interspinous: 0xb19aff,
};
export type Ligament = Exclude<keyof typeof colors, "discs">;
type Bone = THREE.Mesh;
type Level = { mesh: Bone; pivot: THREE.Vector3 };

// Measurements on this atlas in mm, inferior to superior. Tilt of the
// sampling plane in degrees, half width, half depth, forward offset.
// The heights on BOTH sides are recovered from the actual triangles.
const footprints = [
  [30, 18.7, 12.4, -1.2], [21, 18.5, 13.4, -0.2], [16, 17.6, 11.8, -1.6],
  [1, 18, 11.7, 0], [-12, 17.2, 11.8, 0.1], [-13, 17.3, 12.2, -0.2],
  [-13, 16.2, 12.7, -0.2], [-14, 15.8, 12.4, -0.4], [-13, 14.9, 12, 0.1],
  [-10, 13.4, 11.9, 0.3], [-7, 12.7, 11, 1], [-2, 11.3, 9.1, 2.4],
  [6, 9.8, 8, 0.9], [10, 9.6, 7.2, 1], [18, 10.1, 7, 0.3],
  [21, 10.9, 6.4, -0.4], [24, 10, 5.8, 0],
];

// Project parallel rays in bind space, even on a mid-rep reveal. Cull
// triangles outside the projected (lateral, transverse) bounding box.
function seat(bone: Bone, direction: THREE.Vector3) {
  const { position } = bone.geometry.attributes;
  const index = bone.geometry.index!;
  const ray = new THREE.Ray(new THREE.Vector3(), direction);
  const across = (p: THREE.Vector3) => p.y * direction.z - p.z * direction.y;
  const vertices = Array.from({ length: position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i));
  const faces: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; x0: number; x1: number; v0: number; v1: number }[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = vertices[index.getX(i)], b = vertices[index.getX(i + 1)], c = vertices[index.getX(i + 2)];
    if (Math.min(a.x, b.x, c.x) > 0.022 || Math.max(a.x, b.x, c.x) < -0.022) continue;
    faces.push({ a, b, c, x0: Math.min(a.x, b.x, c.x), x1: Math.max(a.x, b.x, c.x),
      v0: Math.min(across(a), across(b), across(c)), v1: Math.max(across(a), across(b), across(c)) });
  }
  return (origin: THREE.Vector3) => {
    ray.origin.copy(origin);
    const v = across(origin);
    const hit = new THREE.Vector3(), nearest = new THREE.Vector3();
    let distance = Infinity;
    for (const { a, b, c, x0, x1, v0, v1 } of faces) {
      if (origin.x < x0 || origin.x > x1 || v < v0 || v > v1) continue;
      if (!ray.intersectTriangle(a, b, c, true, hit)) continue;
      const d = hit.distanceToSquared(origin);
      if (d < distance) {
        distance = d;
        nearest.copy(hit);
      }
    }
    if (!Number.isFinite(distance)) throw new Error("Missing spine attachment on " + bone.name + " at " + origin.toArray());
    return nearest;
  };
}

function mm(x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z).multiplyScalar(0.001);
}

// Rings run around each surface. A seated vertex lives in just one rigid
// frame. Only the free wall between two footprints blends the frames.
type Anchor = { point: THREE.Vector3; frame: THREE.Matrix4 };
type Vertex = Anchor & { other?: Anchor; weight?: number; shade?: number };

class Tissue extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  readonly vertices: Vertex[];
  readonly sides: number;
  readonly rows: number;
  constructor(readonly part: Disc | Ligament, rings: Vertex[][], color: number) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
      color, vertexColors: true, transparent: true, roughness: 0.56,
      emissive: color, emissiveIntensity: 0.1,
    }));
    this.name = part;
    this.sides = rings[0].length;
    this.rows = rings.length;
    this.vertices = rings.flat();
    const count = this.vertices.length;
    const positions = new THREE.BufferAttribute(new Float32Array(3 * count), 3);
    this.geometry.setAttribute("position", positions.setUsage(THREE.DynamicDrawUsage));
    const indices: number[] = [], shades: number[] = [];
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % this.sides ? i + 1 : i + 1 - this.sides;
      if (i + this.sides < count) indices.push(i, next, i + this.sides, next, next + this.sides, i + this.sides);
      const s = this.vertices[i].shade ?? 1;
      shades.push(s, s, s);
    }
    // Join opposite edges across the thin dimension. A fan across a
    // concave footprint could fold back through the sheet.
    const top = count - this.sides;
    const offset = part === "interspinous" ? 0 : this.sides / 4;
    const at = (j: number) => (j + this.sides + offset) % this.sides;
    for (let i = 0; i < this.sides / 2; i++) {
      const a = at(i), b = at(i + 1), c = at(-i), d = at(-i - 1);
      if (a !== c) indices.push(a, c, b, top + a, top + b, top + c);
      if (b !== d) indices.push(b, c, d, top + b, top + d, top + c);
    }
    this.geometry.setIndex(indices);
    this.geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  }

  pose() {
    const p = this.geometry.attributes.position;
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < this.vertices.length; i++) {
      const { point, frame, other, weight } = this.vertices[i];
      a.copy(point).applyMatrix4(frame);
      if (other) a.lerp(b.copy(other.point).applyMatrix4(other.frame), weight!);
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
  }
}

function ring(sides: number, at: (x: number, z: number) => Vertex) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = i * 2 * Math.PI / sides;
    return at(Math.sin(angle), Math.cos(angle));
  });
}

// Additional anterior and posterior fullness in mm, fitted to the lips
// of adjacent bodies. Keep a round shoulder where the bands wrap over.
const contours = [
  [1.1, 1.7], [0.9, 0.3], [1.8, 0.1], [1.2, 0.2], [1.1, 0.3], [1.5, 0],
  [1.3, 0.1], [1.2, 0.2], [0.7, 0.4], [0.4, 0.2], [0.7, 0.1], [1, 0.9],
  [1.6, 0.3], [1.5, 0.2], [1.3, 0.1], [1.3, 0.1], [0.8, 0.6],
];
const capRadii = [0.32, 0.64, 0.9, 1];

class DiscSurface extends Tissue {
  constructor(i: number, below: Bone, { mesh, pivot }: Level) {
    const [degrees, width, depth, offset] = footprints[i];
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(degrees));
    const cap = (bone: Bone, sign: number) => {
      const normal = new THREE.Vector3(0, sign, 0).applyQuaternion(tilt);
      const project = seat(bone, normal);
      return capRadii.map(r => ring(40, (u, v) => {
        // Flatten the sides and indent the posterior midline at the canal.
        const x = width * u * (1 + 0.13 * v * v - 0.08 * v);
        const z = depth * v * (1 + 0.26 * u * u) + 1.7 * Math.min(v, 0) * Math.min(1, 4 * u * u);
        const start = mm(r * x, -15 * sign, offset + r * z).applyQuaternion(tilt).add(pivot);
        return { point: project(start), frame: bone.matrix, shade: 0.8 - 0.24 * r };
      }));
    };
    const low = cap(below, -1), high = cap(mesh, 1);
    const wall = [0.12, 0.32, 0.5, 0.68, 0.88].map(weight => {
      const round = Math.sin(Math.PI * weight);
      return low.at(-1)!.map((bottom, j) => {
        const top = high.at(-1)![j];
        const radial = bottom.point.clone().sub(pivot).projectOnPlane(new THREE.Vector3(0, 1, 0).applyQuaternion(tilt));
        const v = Math.cos(j * Math.PI * 2 / low[0].length);
        const extra = contours[i][v > 0 ? 0 : 1] * v ** 4;
        radial.setLength((0.65 + extra) * 0.001 * round);
        return {
          point: bottom.point.clone().add(radial), frame: bottom.frame,
          other: { point: top.point.clone().add(radial), frame: top.frame }, weight, shade: 0.72 + 0.28 * round,
        };
      });
    });
    super(intervals[i], [...low, ...wall, ...high.reverse()], colors.discs);
  }

  // Straight-line distance between opposed midline rim points, in model mm.
  gaps() {
    const p = this.geometry.attributes.position;
    const gap = (j: number) => {
      const a = new THREE.Vector3().fromBufferAttribute(p, (capRadii.length - 1) * this.sides + j);
      const b = new THREE.Vector3().fromBufferAttribute(p, (this.rows - capRadii.length) * this.sides + j);
      return a.distanceTo(b) * 1000;
    };
    return { front: gap(0), back: gap(this.sides / 2) };
  }
}

// Sampling heights for each anterior wall, posterior wall and spinous
// tip. Start the posterior rays inside the canal, clear of the arches.
const walls = [
  // front Y, back Y, canal Z, tip Y
  [982, 985.5, 994, 996, -17],
  [995, 1020, 1013, 1030, -10],
  [1029, 1052, 1042, 1062, 0, 1043],
  [1063, 1090, 1069, 1092, 7, 1062],
  [1101, 1127, 1101, 1122, 8, 1086],
  [1137, 1159, 1130, 1151, 4, 1118],
  [1167, 1189, 1158, 1180, -1, 1148],
  [1197, 1216, 1188, 1208, -6, 1170],
  [1224, 1244, 1216, 1235, -10, 1194],
  [1251, 1269, 1244, 1263, -11, 1225],
  [1277, 1295, 1271, 1289, -12, 1252],
  [1303, 1319, 1298, 1318, -13, 1276],
  [1327, 1343, 1327, 1344, -11, 1303],
  [1350, 1366, 1354, 1370, -10, 1332],
  [1374, 1388, 1379, 1393, -6, 1374],
  [1395, 1408, 1403, 1416, -1, 1394],
  [1416, 1430, 1425, 1435, 6, 1419],
  [1438, 1448, 1444, 1455, 11, 1441],
];

function longitudinal(bones: Bone[], discs: DiscSurface[], part: "anterior" | "posterior" | "supraspinous") {
  const front = part === "anterior", tips = part === "supraspinous";
  const rows: Vertex[][] = [];
  bones.forEach((bone, i) => {
    const [a, b, c, d, canal, tip] = walls[i];
    if (tips && !tip) return;
    const direction = new THREE.Vector3(0, 0, front ? -1 : 1);
    const project = seat(bone, direction);
    const start = tips ? -80 : front ? 80 : canal;
    const low = front ? a : c, high = front ? b : d;
    if (!tips && i > 0) {
      // Share the center vertex of the moving disc wall at each flare.
      const disc = discs[i - 1];
      const mid = disc.vertices[(Math.floor(disc.rows / 2) + (front ? 0 : 0.5)) * disc.sides];
      const angle = THREE.MathUtils.degToRad(footprints[i - 1][0]);
      rows.push(ring(20, (u, v) => {
        const depth = (front ? 1 : -0.8) * (1 + v) - (front ? 0 : 1.25 * u * u);
        const shift = mm(u * (front ? 7 - 2 * i / 17 : 5), -Math.sin(angle) * depth, Math.cos(angle) * depth);
        return { ...mid, point: mid.point.clone().add(shift),
          other: { ...mid.other!, point: mid.other!.point.clone().add(shift) }, shade: 1 - 0.28 * u ** 4 };
      }));
    }
    for (const t of tips ? [0] : [0, 0.25, 0.5, 0.75, 1]) {
      const y = tips ? tip : THREE.MathUtils.lerp(low, high, t);
      const width = front ? 7 - 2 * i / 17 : 4.2 - 2.2 * Math.sin(Math.PI * t);
      rows.push(ring(20, (u, v) => {
        const point = project(mm(tips ? 0 : u * width, y, start));
        if (tips) point.x += u * (i >= 13 ? 0.0012 : 0.002);
        point.z += (front ? 1 : -1) * (1 + v) * (tips ? (i >= 13 ? 0.00055 : 0.0013) : front ? 0.001 : 0.0008);
        return { point, frame: bone.matrix, shade: 1 - 0.28 * u ** 4 };
      }));
    }
  });
  return new Tissue(part, rows, colors[part]);
}

// Lumbar leaves between the upper and lower borders of adjacent spines.
function interspinous(below: Bone, above: Bone, z: number) {
  const rows = [below, above].map((bone, i) => {
    const direction = new THREE.Vector3(0, i ? 1 : -1, 0);
    const project = seat(bone, direction);
    return ring(20, (u, v) => ({
      point: project(mm(u, i ? 990 : 1150, z + 4 * v - 2 * i)), frame: bone.matrix,
    }));
  });
  return new Tissue("interspinous", [rows[0], ...[0.15, 0.5, 0.85].map(weight =>
    rows[0].map((bottom, j) => ({ ...bottom, other: rows[1][j], weight }))), rows[1]], colors.interspinous);
}

export function fitSpine(sacrum: Bone, levels: Level[]) {
  const bones = [sacrum, ...levels.map(level => level.mesh)];
  const discs = levels.map((level, i) => new DiscSurface(i, bones[i], level));
  const ligaments = [
    longitudinal(bones, discs, "anterior"), longitudinal(bones, discs, "posterior"), longitudinal(bones, discs, "supraspinous"),
    ...[-22, -17, -13, -12].map((z, i) => interspinous(bones[i + 1], bones[i + 2], z)),
  ];
  return { discs, ligaments };
}
