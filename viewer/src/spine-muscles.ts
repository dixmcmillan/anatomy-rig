import * as THREE from "three";

export type SpineMuscle = `${"longissimus" | "iliocostalis" | "multifidusLower" | "multifidusUpper"}${"Left" | "Right"}`;
type Bone = THREE.Mesh;
type End = [bone: string, xOrZ: number, height: number, width: number, depth: number];
type Section = [lateral: number, height: number, posterior: number, width: number, depth: number];

// Bind millimeters. Each pair runs from a dorsal attachment to the side
// of a spinous process (negative Z instead of X in the second footprint).
// Sample a few distinct spans in each region so both ends remain visible.
const slips: [End, End, number, number][] = [
  [["sacrum", 18, 980, 4, 2], ["L4", -25, 1043, 2.6, 2.4], -41, 7.4],
  [["L4", 14, 1045, 3, 1.6], ["L2", -18, 1092, 2.5, 2.2], -22, 6.5],
  [["L2", 10, 1094, 2, 1.5], ["T12", -25, 1148, 2.5, 2.5], -21, 6],
  [["T12", 16, 1172, 2.3, 1.7], ["T9", -34, 1226, 1.5, 1.8], -31, 7.5],
  [["T10", 23, 1223, 3.2, 2], ["T7", -35, 1278, 1.8, 2.1], -36, 8.6],
  [["T8", 23, 1281, 3.2, 2], ["T5", -33, 1337, 1.4, 1.6], -37, 8.6],
  [["T6", 21, 1342, 2.7, 1.7], ["T3", -31, 1397, 1.8, 2.2], -35, 8.1],
];

// Cast against an unposed copy of the bone's triangles, independent of
// the playhead at which the user first opens the layer.
function footprint(bone: Bone, [_, x, y, width, depth]: End, sign: number, upper: boolean) {
  const side = x < 0;
  const reference = new THREE.Mesh(bone.geometry, bone.material);
  const ray = new THREE.Raycaster();
  ray.ray.direction.set(side ? -sign : 0, 0, side ? 0 : 1);
  return (u: number, v: number) => {
    ray.ray.origin.set(side ? 10 * sign : sign * (x + width * u),
      y + (side ? u * width : (upper ? -v : v) * depth), side ? x + v * depth : -100).multiplyScalar(0.001);
    const hit = ray.intersectObject(reference, false)[0];
    if (!hit) throw new Error("Missing muscle footprint on " + bone.name);
    return hit.point.multiplyScalar(1000);
  };
}

const sides = 24;
const up = new THREE.Vector3(0, 1, 0);
const tendon = new THREE.Color(0xffe4bd);
const { smoothstep, lerp } = THREE.MathUtils;

// A strip of longitudinal fibers with rounded, varying cross-sections.
// Store just two rigid frames per row. The first and last rows belong
// entirely to their respective bones, even at the extremes of the bend.
class Belly extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  readonly attachments: [Bone, Bone];
  private readonly rows: { a: THREE.Matrix4; b: THREE.Matrix4; weight: number }[] = [];
  private readonly rest: THREE.Vector3[] = [];
  constructor(readonly part: SpineMuscle, bones: Bone[], sign: number, low: End, high: End,
    sections: Section[], color: number, steps: number) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
      vertexColors: true, transparent: true, roughness: 0.65, emissive: color, emissiveIntensity: 0.055,
    }));
    this.name = part + "-" + low[0] + "-" + high[0];
    const first = bones.findIndex(b => b.name === low[0]), last = bones.findIndex(b => b.name === high[0]);
    this.attachments = [bones[first], bones[last]];
    const start = footprint(bones[first], low, sign, false);
    const finish = footprint(bones[last], high, sign, true);
    const deep = high[1] < 0;
    const path = new THREE.CatmullRomCurve3([start(0, 0), ...sections.map(([x, y, z]) =>
      new THREE.Vector3(sign * x, y, z)), finish(0, 0)]);
    const sizes = new THREE.CatmullRomCurve3([low, ...sections, high].map(s => new THREE.Vector3(s[3], s[4], 0)),
      false, "catmullrom");
    const base = new THREE.Color(color);
    const indices: number[] = [], shades: number[] = [], uv: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = path.getUtoTmapping(t, t * path.getLength());
      const center = path.getPoint(u);
      const turn = new THREE.Quaternion().setFromUnitVectors(up, path.getTangent(u));
      const size = sizes.getPoint(u);
      const level = lerp(first, last, THREE.MathUtils.clamp((center.y - low[2]) / (high[2] - low[2]), 0, 1));
      const j = Math.min(last - 1, Math.floor(level));
      this.rows.push({ a: bones[j].matrix, b: bones[j + 1].matrix, weight: level - j });
      for (let k = 0; k < sides; k++) {
        const angle = k * 2 * Math.PI / sides, x = Math.sin(angle), z = Math.cos(angle);
        const p = i === 0 ? start(x, z) : i === steps ? finish(x, z) :
          new THREE.Vector3(sign * x * size.x, 0, z * size.y).applyQuaternion(turn).add(center);
        this.rest.push(p.multiplyScalar(0.001));
        // Striations fan out with the contour. Stagger the pale transition
        // along the tendon instead of painting a band across the belly.
        uv.push((0.46 * x + 0.09 * z + 0.18 * t * x) * (deep ? 0.57 : 1), t);
        const grain = 0.065 * Math.sin(9 * angle + 1.4 * t) + 0.04 * Math.cos(7 * angle);
        const pale = 1 - smoothstep(t, 0, (deep ? 0.2 : 0.3) + 0.1 * x + grain) + smoothstep(t, 0.8 + 0.08 * x - grain, 1);
        const shade = base.clone().lerp(tendon, 0.88 * pale).multiplyScalar(0.91 + grain - 0.18 * x * x);
        shades.push(shade.r, shade.g, shade.b);
        if (i === steps) continue;
        const a = i * sides + k, b = i * sides + (k + 1) % sides;
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    const end = steps * sides;
    for (let k = 1; k < sides - 1; k++) indices.push(0, k + 1, k, end, end + k, end + k + 1);
    this.geometry.setIndex(sign === 1 ? indices : indices.reverse());
    this.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.rest.length * 3), 3)
      .setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    this.geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  }

  pose() {
    const p = this.geometry.attributes.position;
    const v = new THREE.Vector3(), other = new THREE.Vector3();
    let i = 0;
    for (const { a, b, weight } of this.rows) {
      for (let k = 0; k < sides; k++, i++) {
        v.copy(this.rest[i]).applyMatrix4(a).lerp(other.copy(this.rest[i]).applyMatrix4(b), weight);
        p.setXYZ(i, v.x, v.y, v.z);
      }
    }
    p.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
  }
}

export function fitMuscles(ring: Bone[], levels: { mesh: Bone }[], layer: "erectors" | "multifidus") {
  const paths: Belly[] = [];
  const bones = [ring[2], ...levels.map(l => l.mesh)];
  for (const sign of [1, -1]) {
    const side = sign === 1 ? "Left" : "Right";
    if (layer === "erectors") {
      // Longissimus and a shorter lateral lumbar slip of iliocostalis.
      paths.push(new Belly(`longissimus${side}`, bones, sign, ["sacrum", 35, 965, 8, 2.2], ["T3", 24, 1419, 4, 2], [
        [35, 975, -57, 10, 4], [34, 1005, -55, 14, 8], [30, 1050, -41, 14, 10],
        [27, 1100, -32, 12.5, 8], [25, 1150, -33, 12, 8], [36, 1200, -42, 13, 7],
        [42, 1260, -45, 12, 8], [40, 1320, -45, 13, 8], [42, 1360, -39, 9, 6],
        [29, 1403, -25, 7, 4],
      ], 0xdc5055, 80));
      const hip = ring[sign === 1 ? 1 : 0];
      paths.push(new Belly(`iliocostalis${side}`, [hip, ...bones.slice(1)], sign,
        [hip.name, 65, 992, 5.5, 2.4], ["L1", 26, 1140, 4, 1.8], [
          [63, 1000, -60, 7, 3], [58, 1032, -41, 11, 8], [53, 1075, -28, 12, 8],
          [43, 1116, -16, 8, 6], [32, 1135, -11, 5, 3],
        ], 0xe6744a, 40));
    } else {
      for (const [low, high, z, width] of slips) {
        const x = low[1], y = low[2], h = high[2] - y;
        paths.push(new Belly(`multifidus${low[0].startsWith("T") ? "Upper" : "Lower"}${side}`, bones, sign, low, high, [
          [x + 1.5, y + h * 0.16, z + 1, width * 0.76, 3.1],
          [x * 0.71 + 4, y + h * 0.51, z, width, 4.6],
          [x * 0.35 + 6, y + h * 0.89, high[1] - 1.5, width * 0.56, 2.5],
        ], 0xc75bab, 18));
      }
    }
  }
  const pixels = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const a = Math.PI * 2 * i / 256;
    const tone = 221 + 15 * Math.sin(17 * a) + 10 * Math.sin(34 * a) + 8 * Math.cos(23 * a);
    pixels.set([tone, tone, tone, 255], 4 * i);
  }
  const fibers = new THREE.DataTexture(pixels, 256, 1);
  fibers.wrapS = THREE.RepeatWrapping;
  fibers.generateMipmaps = true;
  fibers.magFilter = THREE.LinearFilter;
  fibers.minFilter = THREE.LinearMipmapLinearFilter;
  fibers.needsUpdate = true;
  for (const mesh of paths) mesh.material.map = fibers;
  return paths;
}
