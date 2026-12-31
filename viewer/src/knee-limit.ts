import * as THREE from "three";
import type { MotionDocument } from "./solver";

// A hypothetical ceiling on knee bend in the Wall-Reach Hip Hinge. The
// range runs from just above the standing bend to the library clip's own.
export const kneeLimit = { min: 6, max: 22, initial: 13 };

/** The hips count as touching inside the hinge test's tap tolerance. */
export const TAP_M = 0.003;

const knee = (motion: MotionDocument, key: number) => motion.keyframes[key].dofs.knee_flexion_R;

/** The share of the approach, in source time, at which the authored knee bend reaches the limit. */
export function stopFraction(source: MotionDocument, limit: number) {
  const share = THREE.MathUtils.clamp((limit - knee(source, 0)) / (knee(source, 1) - knee(source, 0)), 0, 1);
  // Invert the smooth easing that the solver applies between keyframes.
  return 0.5 - Math.sin(Math.asin(1 - 2 * share) / 3);
}

/**
 * Hold the knees at the limit wherever the source bends them farther, and set
 * the hip bend for that hold. The ankles follow the flat-foot rule. Pelvis
 * tilt, stance, hand pins, timing and the setup keys stay as authored.
 */
export function kneeLimitedHinge(source: MotionDocument, limit: number, hipFlexion: number): MotionDocument {
  const motion = structuredClone(source);
  for (const { dofs } of motion.keyframes) {
    if (dofs.knee_flexion_R <= limit) continue;
    for (const side of ["L", "R"]) {
      dofs["knee_flexion_" + side] = limit;
      dofs["hip_flexion_" + side] = hipFlexion;
      dofs["ankle_dorsiflexion_" + side] = dofs.pelvis_anterior_tilt + limit - hipFlexion;
    }
  }
  return motion;
}

/**
 * Search below the source hip bend for the pose that brings the hips to the
 * wall. More hip bend sends the hips farther back. Keep the closest pose that
 * stays out of the wall, so a miss shows as a gap and never as a stretch.
 */
export function solveReach(gapAt: (hipFlexion: number) => number, sourceHip: number) {
  let hip = sourceHip, gap = gapAt(hip);
  if (gap >= 0) return { hip, gap };
  let short = sourceHip - 20, crossing = sourceHip;
  hip = short;
  gap = gapAt(short);
  for (let i = 0; i < 16 && (gap < 0 || gap >= TAP_M / 3); i++) {
    const middle = (short + crossing) / 2;
    const next = gapAt(middle);
    if (next < 0) crossing = middle;
    else [short, hip, gap] = [middle, middle, next];
  }
  return { hip, gap };
}

export interface HingeReading {
  /** Space between the hips and the wall. Negative means overlap. */
  gapM: number;
  kneeDeg: number;
  /** How far the right knee sits in front of its ankle. */
  kneeAheadM: number;
}

const seats = new WeakMap<THREE.SkinnedMesh, number[]>();
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();

/** Measure the posed figure against the wall of this motion. */
export function readHinge(figure: THREE.Object3D, motion: MotionDocument): HingeReading {
  const wall = motion.apparatus!.find(item => item.kind === "wall")!;
  // Apparatus positions use the rig's Y-forward axes. The viewer looks along −Z.
  const face = -(wall.position_m![1] - wall.size_m![1] / 2);
  const skin = figure.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh;
  let seat = seats.get(skin);
  if (!seat) {
    const { skinIndex } = skin.geometry.attributes;
    seat = [];
    for (let i = 0; i < skinIndex.count; i++) {
      if (/^(pelvis|thigh)/.test(skin.skeleton.bones[skinIndex.getX(i)].name)) seat.push(i);
    }
    seats.set(skin, seat);
  }
  figure.updateMatrixWorld(true);
  let gapM = Infinity;
  for (const i of seat) gapM = Math.min(gapM, skin.getVertexPosition(i, a).applyMatrix4(skin.matrixWorld).z - face);
  figure.getObjectByName("thigh_R")!.getWorldPosition(a);
  figure.getObjectByName("shin_R")!.getWorldPosition(b);
  figure.getObjectByName("hindfoot_R")!.getWorldPosition(c);
  const kneeAheadM = b.z - c.z;
  return { gapM, kneeDeg: THREE.MathUtils.radToDeg(a.sub(b).negate().angleTo(c.sub(b))), kneeAheadM };
}
