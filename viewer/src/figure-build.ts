import { SkinnedMesh, Vector3 } from "three";

export type FigureBuild = "original" | "waist" | "legs";

const supported = new Set([
  "bodyweight-squat", "hip-led-squat", "kettlebell-goblet-squat",
  "overhead-press", "wall-slide", "shoulder-car",
  "straight-knee-heel-drop-off-a-step", "bent-knee-heel-drop-off-a-step",
]);

const original = Object.freeze(["original"] as const);
const withBand = Object.freeze(["original", "waist"] as const);
const all = Object.freeze(["original", "waist", "legs"] as const);

export function buildsFor(id?: string): readonly FigureBuild[] {
  if (!id || !supported.has(id)) return original;
  // The loop band is fitted to the original thighs.
  return id === "kettlebell-goblet-squat" ? withBand : all;
}

// The canonical GLB is in metres, Y up. Vary the cross section between
// joints, tapering both the displacement and its slope to zero at the ends.
function section(build: FigureBuild, point: Vector3, normal: Vector3) {
  const { x, y, z } = point;
  const waist = build === "waist";
  if (Math.abs(x) > (waist ? 0.17 : 0.2)) return;
  const calf = y < 0.48;
  const [bottom, top, cx, cz, amount] = waist
    ? [0.94, 1.225, 0, 0.03, 0.14]
    : calf
      ? [0.15, 0.45, Math.sign(x) * 0.12, -0.03, 0.12]
      : [0.51, 0.79, Math.sign(x) * 0.10, 0.015, 0.10];
  if (y <= bottom || y >= top) return;
  const angle = Math.PI * (y - bottom) / (top - bottom);
  const scale = 1 + amount * Math.sin(angle) ** 2;
  const slope = amount * Math.PI * Math.sin(2 * angle) / (top - bottom);
  point.set(cx + (x - cx) * scale, y, cz + (z - cz) * scale);
  // Inverse transpose of the same deformation. Preserve smooth UV seams.
  normal.x /= scale;
  normal.z /= scale;
  normal.y -= slope * ((x - cx) * normal.x + (z - cz) * normal.z);
  normal.normalize();
}

// Snapshot once, on first use. Always start from the original bind pose, so
// switching builds never compounds edits or changes the skeleton or UVs.
export function buildControl(body: SkinnedMesh) {
  const { position, normal } = body.geometry.attributes;
  const base = position.clone();
  const normals = normal.clone();
  const p = new Vector3(), n = new Vector3();
  return (build: FigureBuild) => {
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(base, i);
      n.fromBufferAttribute(normals, i);
      if (build !== "original") section(build, p, n);
      position.setXYZ(i, p.x, p.y, p.z);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    position.needsUpdate = normal.needsUpdate = true;
    body.geometry.computeBoundingBox();
    body.geometry.computeBoundingSphere();
    if (body.boundingBox) body.computeBoundingBox();
    if (body.boundingSphere) body.computeBoundingSphere();
  };
}
