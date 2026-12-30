import * as THREE from "three";
import type { KneeView } from "./knee.js";

const colors = {
  quadricepsTendon: 0xffefd0, patellarLigament: 0xffbc85,
  medialMeniscus: 0x50e3bd, lateralMeniscus: 0x59baff, acl: 0xffb035, pcl: 0xeb83db,
};
export type KneeTissue = keyof typeof colors;
type Band = Exclude<KneeTissue, "medialMeniscus" | "lateralMeniscus">;
const { smoothstep } = THREE.MathUtils;

// Original lofts in mm about the atlas hinge. X points laterally on either
// leg, Y superiorly, Z anteriorly. Project the footprints once in bind space.
class Fit {
  private readonly triangles = new Map<THREE.Mesh, THREE.Triangle[]>();
  constructor(readonly sign: number) {}

  point(x: number, y: number, z: number) {
    return new THREE.Vector3(this.sign * (115.3 + x), 473.9 + y, 12.8 + z).multiplyScalar(0.001);
  }

  surface(bone: THREE.Mesh, x: number, y: number, z: number, dx: number, dy: number, dz: number) {
    let faces = this.triangles.get(bone);
    if (!faces) {
      faces = [];
      const { index, attributes } = bone.geometry;
      for (let i = 0; i < index!.count; i += 3) {
        const face = new THREE.Triangle();
        face.setFromAttributeAndIndices(attributes.position, index!.getX(i), index!.getX(i + 1), index!.getX(i + 2));
        faces.push(face);
      }
      this.triangles.set(bone, faces);
    }
    const origin = this.point(x, y, z);
    const ray = new THREE.Ray(origin, new THREE.Vector3(this.sign * dx, dy, dz));
    const hit = new THREE.Vector3(), nearest = new THREE.Vector3();
    let distance = Infinity;
    for (const { a, b, c } of faces) {
      // Most samples project vertically onto a small patch of plateau.
      if (dy && (origin.x < Math.min(a.x, b.x, c.x) || origin.x > Math.max(a.x, b.x, c.x)
        || origin.z < Math.min(a.z, b.z, c.z) || origin.z > Math.max(a.z, b.z, c.z))) continue;
      if (!ray.intersectTriangle(a, b, c, true, hit)) continue;
      const d = hit.distanceToSquared(origin);
      if (d < distance) {
        nearest.copy(hit);
        distance = d;
      }
    }
    if (!Number.isFinite(distance)) throw new Error("Missing knee footprint at " + [x, y, z]);
    return nearest;
  }
}

// A closed section swept along a path. The first and last rows are the
// footprints. Close the bands across their width for views through bone.
class Loft extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  readonly positions: THREE.BufferAttribute;
  constructor(readonly part: KneeTissue, readonly rows: number, readonly sides: number, reverse: boolean) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.56, transparent: true, alphaTest: 0.01,
    }));
    this.name = part;
    this.positions = new THREE.BufferAttribute(new Float32Array((rows + 1) * sides * 3), 3);
    this.geometry.setAttribute("position", this.positions.setUsage(THREE.DynamicDrawUsage));
    const indices = [], shades = [], uv = [];
    const tint = new THREE.Color(colors[part]), muscle = new THREE.Color(0xcc5247);
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j, b = i * sides + (j + 1) % sides;
        if (i < rows) indices.push(a, b, a + sides, b, b + sides, a + sides);
        const quad = part === "quadricepsTendon";
        const stripe = Math.cos(2 * Math.PI * j / sides);
        const c = tint.clone().lerp(muscle, quad ? smoothstep(t + 0.12 * stripe ** 2, 0.45, 0.95) : 0);
        c.multiplyScalar(0.72 + 0.28 * Math.sin(Math.PI * t));
        shades.push(c.r, c.g, c.b, quad ? 1 - smoothstep(t, 0.76, 1) : 1);
        uv.push(stripe, t);
      }
    }
    if (part !== "medialMeniscus" && part !== "lateralMeniscus") {
      const last = rows * sides;
      for (let i = 0; i < sides / 2; i++) {
        const j = (sides - i) % sides, k = sides - i - 1;
        if (i > 0) indices.push(i, j, i + 1, last + i, last + i + 1, last + j);
        if (k > i + 1) indices.push(j, k, i + 1, last + j, last + i + 1, last + k);
      }
    }
    this.geometry.setIndex(reverse ? indices.reverse() : indices);
    this.geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 4));
    this.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  }

  refresh() {
    this.positions.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.boundingSphere = null;
  }
}

class Bridge extends Loft {
  private readonly fibers: THREE.CubicBezierCurve3[] = [];
  private readonly guides: THREE.CubicBezierCurve3[] = [];
  private readonly sample = new THREE.Vector3();

  constructor(name: Band, fit: Fit, femur: THREE.Mesh, tibia: THREE.Mesh, patella: THREE.Mesh) {
    super(name, 20, 32, (fit.sign < 0) !== (name === "quadricepsTendon"));
    // Each longitudinal fibre has two guides, one carried by each end.
    // The top of the quadriceps fades into the thigh, away from the shaft.
    const p = fit.point.bind(fit);
    for (let j = 0; j < this.sides; j++) {
      const angle = j * 2 * Math.PI / this.sides;
      // Stagger the notch and plateau ellipses so the fibres turn around
      // each other without folding across the bundle in deep flexion.
      const twist = angle + (name === "acl" ? -0.64 : 1.35);
      const a = Math.cos(twist), b = Math.sin(twist);
      const u = Math.cos(angle), v = Math.sin(angle);
      let curve: THREE.CubicBezierCurve3;
      if (name === "quadricepsTendon") {
        curve = new THREE.CubicBezierCurve3(
          fit.surface(patella, 11 * u, 40, 40 + 1.9 * v, 0, -1, 0),
          p(10 * u, 32, 40.5 + 2.2 * v), p(2 + 14 * u, 37, 43 + 2.6 * v),
          p(4 + 19 * u, 100, 49 + 3.4 * v - 6 * u * u),
        );
      } else if (name === "patellarLigament") {
        curve = new THREE.CubicBezierCurve3(
          fit.surface(patella, 9 * u, -30, 36 + 2 * v, 0, 1, 0),
          p(8 * u, -24, 36 + 2 * v), p(5 + 8 * u, -37, 35 + 2.2 * v),
          fit.surface(tibia, 6 + 8.5 * u, -56 - 3 * v, 55, 0, 0, -1),
        );
      } else if (name === "acl") {
        curve = new THREE.CubicBezierCurve3(
          fit.surface(femur, 0, -5 - 2.7 * a, -10 + 2.5 * b, 1, 0, 0),
          p(2 + 2.4 * u, -6 - 1.3 * a, -9 + 2.3 * b),
          p(1.5 + 3.7 * u, -15, 6 + 4 * v),
          fit.surface(tibia, -0.7 + 2.9 * u, 0, 9 + 3 * v, 0, -1, 0),
        );
      } else {
        curve = new THREE.CubicBezierCurve3(
          fit.surface(femur, 0, -7 + 2.6 * a, 2.4 * b, -1, 0, 0),
          p(-2.8 + 2.4 * u, -7 + 1.3 * a, -6 + 2.4 * b),
          p(-4 + 3.7 * u, -16, -12 + 4 * v),
          fit.surface(tibia, -3.8 + 3 * u, 0, -14.5 + 2 * v, 0, -1, 0),
        );
      }
      this.guides.push(curve);
      this.fibers.push(new THREE.CubicBezierCurve3());
    }
  }

  pose(femur: THREE.Matrix4, tibia: THREE.Matrix4, patella: THREE.Matrix4) {
    const from = this.part === "acl" || this.part === "pcl" ? femur : patella;
    const to = this.part === "quadricepsTendon" ? femur : tibia;
    for (let j = 0; j < this.sides; j++) {
      const bind = this.guides[j], curve = this.fibers[j];
      curve.v0.copy(bind.v0).applyMatrix4(from);
      curve.v1.copy(bind.v1).applyMatrix4(from);
      curve.v2.copy(bind.v2).applyMatrix4(to);
      curve.v3.copy(bind.v3).applyMatrix4(to);
      for (let i = 0; i <= this.rows; i++) {
        const p = curve.getPoint(i / this.rows, this.sample);
        this.positions.setXYZ(i * this.sides + j, p.x, p.y, p.z);
      }
    }
    this.refresh();
  }
}

// Traverse the thin inner margin, concave upper face and rounded outer rim.
const wedge = [
  [0, 0.1], [0.05, 0.19], [0.26, 0.26], [0.52, 0.42], [0.73, 0.73],
  [0.84, 0.95], [0.93, 1], [0.99, 0.88], [1, 0.58], [0.99, 0.23],
  [0.91, 0.06], [0.75, 0], [0.5, 0], [0.25, 0], [0.06, 0.03],
];

class Meniscus extends Loft {
  private readonly rest: THREE.Vector3[] = [];
  private readonly bent: THREE.Vector3[] = [];
  private readonly sample = new THREE.Vector3();

  constructor(lateral: boolean, fit: Fit, tibia: THREE.Mesh) {
    super(lateral ? "lateralMeniscus" : "medialMeniscus", 36, wedge.length, lateral !== (fit.sign > 0));
    this.matrixAutoUpdate = false;
    // Centre, half width and anterior position. The lateral crescent closes
    // further around the condyle. Keep both roots fixed as the body recedes.
    const path = new THREE.CatmullRomCurve3((lateral ? [
      [6, 1.6, 7], [10, 3.3, 12], [17, 4, 13], [22, 4.1, 9], [24, 4, 1],
      [22, 4.4, -7], [16, 4.6, -11], [9, 3.5, -10], [4, 1.6, -7],
    ] : [
      [-7, 1.5, 14], [-14, 3, 16], [-21, 3.6, 13], [-25, 4, 7], [-27, 4.1, -1],
      [-25, 4.4, -9], [-20, 5, -14], [-13, 4, -15], [-8, 1.6, -12],
    ]).map(([x, w, z]) => new THREE.Vector3(x, w, z)));
    for (let i = 0; i <= this.rows; i++) {
      const t = i / this.rows;
      const center = path.getPoint(t), tangent = path.getTangent(t);
      const out = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize().multiplyScalar(lateral ? 1 : -1);
      const body = Math.sin(Math.PI * t);
      const height = lateral ? 5.3 : 2.2 + 4 * smoothstep(t, 0.18, 0.51);
      const rise = smoothstep(t, 0, 0.058) * smoothstep(1 - t, 0, 0.058);
      for (const [r, h] of wedge) {
        const { x, z } = center.clone().addScaledVector(out, center.y * (2 * r - 1))
          .addScaledVector(tangent, (t < 0.5 ? -1 : 1) * (h - 0.5) * (1 - rise));
        const seat = (shift: number) => {
          const p = fit.surface(tibia, x, 0, z - shift, 0, -1, 0);
          p.y += 0.001 * (0.82 + h * height) * rise;
          return p;
        };
        this.rest.push(seat(0));
        this.bent.push(seat(body ** 2 * (lateral ? 2.5 : 1.2)));
      }
    }
  }

  pose(tibia: THREE.Matrix4, bend: number) {
    this.matrix.copy(tibia);
    const t = smoothstep(bend, 0, 2);
    for (let i = 0; i < this.rest.length; i++) {
      const p = this.sample.lerpVectors(this.rest[i], this.bent[i], t);
      this.positions.setXYZ(i, p.x, p.y, p.z);
    }
    this.refresh();
  }
}

export class KneeTissues extends THREE.Group {
  private readonly parts: (Bridge | Meniscus)[];
  private readonly texture: THREE.DataTexture;

  constructor(sign: number, bones: THREE.Mesh[]) {
    super();
    const fit = new Fit(sign);
    // Read the rendered triangles without the current pose or shell offset.
    const [femur, tibia, , patella] = bones;
    this.parts = [
      new Bridge("quadricepsTendon", fit, femur, tibia, patella),
      new Bridge("patellarLigament", fit, femur, tibia, patella),
      new Bridge("acl", fit, femur, tibia, patella), new Bridge("pcl", fit, femur, tibia, patella),
      new Meniscus(false, fit, tibia), new Meniscus(true, fit, tibia),
    ];
    const pixels = new Uint8Array(256 * 4);
    for (let i = 0; i < 256; i++) {
      const a = 2 * Math.PI * i / 256;
      const shade = 230 + 11 * Math.sin(15 * a + Math.sin(3 * a)) + 9 * Math.sin(27 * a);
      pixels.set([shade, shade, shade, 255], 4 * i);
    }
    this.texture = new THREE.DataTexture(pixels, 256, 1);
    this.texture.wrapS = THREE.RepeatWrapping;
    this.texture.generateMipmaps = true;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.needsUpdate = true;
    for (const mesh of this.parts) if (mesh instanceof Bridge) mesh.material.map = this.texture;
    this.add(...this.parts);
  }

  show({ layer, focus }: KneeView) {
    this.visible = !!layer && layer !== "bones";
    for (const mesh of this.parts) {
      const front = mesh.part === "quadricepsTendon" || mesh.part === "patellarLigament";
      mesh.visible = this.visible && (front || layer === "inside");
      const active = focus ? focus === mesh.part : !front || layer === "extensor";
      mesh.material.depthWrite = active;
      mesh.material.opacity = active ? 1 : 0.08;
      mesh.renderOrder = active ? -1 : -2;
    }
  }

  pose(femur: THREE.Matrix4, tibia: THREE.Matrix4, patella: THREE.Matrix4, bend: number) {
    for (const mesh of this.parts) {
      if (!mesh.visible) continue;
      if (mesh instanceof Bridge) mesh.pose(femur, tibia, patella);
      else mesh.pose(tibia, bend);
    }
  }

  pick(ray: THREE.Raycaster) {
    return ray.intersectObjects<Loft>(this.parts.filter(m => m.visible && m.material.depthWrite), false)[0];
  }

  dispose() {
    this.texture.dispose();
    for (const mesh of this.parts) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
