import { type BufferAttribute, type SkinnedMesh, Vector3 } from "three";

// A loop band pulled tight round both thighs. Each row across its width is the
// outline a taut band takes round the two cross sections of skin at its height,
// so the band follows the leg as it tapers, turns and changes with the figure
// build. Like fabric, it bridges a hollow between its edges.

/** Points on each half of a row, the left thigh first. */
export const BAND_ARC_POINTS = 18;
/** Rows across the width of the band, the upper edge first. */
export const BAND_ROWS = 9;
const HALF_WIDTH = 0.028;
// Keeps the sheet clear of the skin between its points.
const CLEARANCE = 0.002;

type Side = { vertices: number[]; edges: [number, number][] };
type Point = [number, number];

/** The leg's skin from the hip to the knee, by vertex and mesh edge. It stays the same for a figure. */
function thighSkin(body: SkinnedMesh, side: string): Side {
  const { position, skinIndex, skinWeight } = body.geometry.attributes;
  const { bones, boneInverses } = body.skeleton;
  // Skin just above the knee follows the shin and kneecap too, so choose it by where it rests.
  const leg = bones.map(bone => /^(thigh|shin|patella)_/.test(bone.name) && bone.name.endsWith(side));
  const rest = (name: string) => new Vector3().setFromMatrixPosition(boneInverses[bones.findIndex(bone => bone.name === name + side)].clone().invert());
  const hip = rest("thigh"), femur = rest("shin").sub(hip), point = new Vector3();
  const slots = new Map<number, number>(), edges = new Map<string, [number, number]>();
  for (let i = 0; i < skinIndex.count; i++) {
    let weight = 0;
    for (let k = 0; k < 4; k++) if (leg[skinIndex.getComponent(i, k)]) weight += skinWeight.getComponent(i, k);
    const down = point.fromBufferAttribute(position, i).applyMatrix4(body.bindMatrix).sub(hip).dot(femur) / femur.lengthSq();
    if (weight > 0.5 && down < 1) slots.set(i, slots.size);
  }
  const index = body.geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = slots.get(index.getX(i + k)), b = slots.get(index.getX(i + (k + 1) % 3));
      if (a !== undefined && b !== undefined) edges.set(Math.min(a, b) + "," + Math.max(a, b), [a, b]);
    }
  }
  return { vertices: [...slots.keys()], edges: [...edges.values()] };
}

const reach = (points: Point[], angle: number) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  let best = -Infinity;
  for (const [u, v] of points) best = Math.max(best, u * c + v * s);
  return best;
};

/** The angle near `from` at which one straight line touches both thighs. */
function tangent(left: Point[], right: Point[], from: number) {
  // Turning toward the left thigh always favours it. Halve the range until both reach the line.
  const toLeft = from > 0 ? -1 : 1;
  let a = from + toLeft * Math.PI / 2, b = from - toLeft * Math.PI / 2;
  for (let k = 0; k < 24; k++) {
    const middle = (a + b) / 2;
    if (reach(left, middle) > reach(right, middle)) a = middle;
    else b = middle;
  }
  return (a + b) / 2;
}

/**
 * Corners of the lines that touch one thigh at each height, turning from one
 * angle to another. A line never dips between the heights either side of it.
 */
function arcs(sections: Point[][], from: number, to: number): Point[][] {
  const step = (to - from) / BAND_ARC_POINTS;
  const lines = Array.from({ length: BAND_ARC_POINTS + 1 }, (_, i) => {
    const at = sections.map(points => reach(points, from + step * i) + CLEARANCE);
    return at.map((own, row) => {
      let most = own;
      for (let a = 0; a < row; a++) for (let b = row + 1; b < at.length; b++) {
        most = Math.max(most, at[a] + (at[b] - at[a]) * (row - a) / (b - a));
      }
      return most;
    });
  });
  return sections.map((_, row) => Array.from({ length: BAND_ARC_POINTS }, (_, i) => {
    const angle = from + step * i, c = Math.cos(angle), s = Math.sin(angle);
    const near = lines[i][row], along = (lines[i + 1][row] - near * Math.cos(step)) / Math.sin(step);
    return [near * c - along * s, near * s + along * c];
  }));
}

/**
 * Returns a function that fits the band's vertices to the current pose. Vertices
 * run round the left thigh then the right, with every row at one point before the next.
 * Without skin to read, each thigh is a plain oval round its bone.
 */
export function thighBand(body?: SkinnedMesh) {
  const sides = body?.isSkinnedMesh && body.geometry.index ? ["_L", "_R"].map(side => thighSkin(body, side)) : [];
  const skin = sides.map(side => side.vertices.map(() => new Vector3()));
  const center = new Vector3(), lateral = new Vector3(), forward = new Vector3(), up = new Vector3(), axis = new Vector3(), p = new Vector3();

  return (position: BufferAttribute, hipL: Vector3, kneeL: Vector3, hipR: Vector3, kneeR: Vector3) => {
    const left = hipL.clone().lerp(kneeL, 0.7), right = hipR.clone().lerp(kneeR, 0.7);
    lateral.copy(left).sub(right);
    const half = lateral.length() / 2;
    if (half < 5e-5) return;
    lateral.normalize();
    center.copy(left).add(right).multiplyScalar(0.5);
    axis.copy(hipL).sub(kneeL).normalize().add(p.copy(hipR).sub(kneeR).normalize()).normalize();
    forward.crossVectors(lateral, axis);
    if (forward.lengthSq() < 1e-6) forward.set(0, 0, 1);
    else forward.normalize();
    up.crossVectors(forward, lateral).normalize();

    for (const [s, side] of sides.entries()) for (const [k, i] of side.vertices.entries()) {
      body!.getVertexPosition(i, p).applyMatrix4(body!.matrixWorld).sub(center);
      skin[s][k].set(p.dot(lateral), p.dot(forward), p.dot(up));
    }
    const heights = Array.from({ length: BAND_ROWS }, (_, row) => HALF_WIDTH * (1 - 2 * row / (BAND_ROWS - 1)));
    const [thighL, thighR] = [half, -half].map((middle, s) => heights.map(height => {
      const points: Point[] = [];
      for (const [i, j] of sides[s]?.edges ?? []) {
        const a = skin[s][i], b = skin[s][j];
        if (a.z > height === b.z > height) continue;
        const t = (height - a.z) / (b.z - a.z);
        points.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]);
      }
      if (points.length) return points;
      return Array.from({ length: 36 }, (_, k): Point => [middle + 0.076 * Math.cos(k * Math.PI / 18), 0.082 * Math.sin(k * Math.PI / 18)]);
    }));
    const middle = (BAND_ROWS - 1) / 2;
    const back = tangent(thighL[middle], thighR[middle], -Math.PI / 2), front = tangent(thighL[middle], thighR[middle], Math.PI / 2);
    const arcL = arcs(thighL, back, front), arcR = arcs(thighR, front, back + 2 * Math.PI);
    for (const [row, height] of heights.entries()) {
      for (const [i, [u, v]] of [...arcL[row], ...arcR[row]].entries()) {
        p.copy(center).addScaledVector(lateral, u).addScaledVector(forward, v).addScaledVector(up, height);
        position.setXYZ(i * BAND_ROWS + row, p.x, p.y, p.z);
      }
    }
    position.needsUpdate = true;
  };
}
