import * as THREE from "three";
import { isShapeWeights, SHAPE_NAMES, type ShapeWeights } from "./registry.js";
import type {
  AccessoryAttach,
  AccessoryKind,
  AccessorySpec,
  ApparatusKind,
  ApparatusSpec,
  CameraPreset,
  EasingMode,
  FloorPinId,
  GazeKey,
  GroundContactMode,
  MotionCategory,
  MotionDifficulty,
  MotionProp,
  MotionTeaching,
  MuscleActivation,
  SelfPinEffector,
  SelfPinMode,
  SelfPinSpec,
  SelfPinTarget,
  SurfacePinContact,
  SurfacePinEffector,
  SurfacePinSpec,
  TravelKey,
} from "./registry.js";

export type {
  AccessoryAttach,
  AccessoryKind,
  AccessorySpec,
  ApparatusKind,
  ApparatusSpec,
  EasingMode,
  FloorPinId,
  GroundContactMode,
  SelfPinEffector,
  SelfPinMode,
  SelfPinSpec,
  SelfPinTarget,
  SurfacePinContact,
  SurfacePinEffector,
  SurfacePinSpec,
};

export interface RigBoneSpec {
  name: string;
  parent: string | null;
  head: [number, number, number];
  tail: [number, number, number];
  roll?: number;
}

export interface RigDofSpec {
  bone: string;
  world_axis: "X" | "Y" | "Z";
  sign: -1 | 1;
  min_deg: number;
  max_deg: number;
  order?: number;
  label?: string;
}

export interface RigMacroTarget {
  dof: string;
  ratio: number;
}

export interface RigMacroDofSpec {
  min_deg: number;
  max_deg: number;
  targets: RigMacroTarget[];
  label?: string;
  group?: string;
  side?: "L" | "R" | "center";
}

export interface RigIkDofSpec {
  min_deg: number;
  max_deg: number;
  label?: string;
}

export interface RigCoupledRhythmSpec {
  name: string;
  drivers: string[];
  threshold_deg?: number;
  targets: RigMacroTarget[];
}

export interface RigBiomechanicsSpec {
  patellar_glide?: {
    arc_ratio?: number;
    pitch_ratio?: number;
    lateral_track_m?: number;
  };
  screw_home?: {
    unlock_range_deg?: number;
    open_chain_internal_deg?: number;
    closed_chain_femoral_deg?: number;
  };
  floor_palm?: {
    pitch_deg: number;
    roll_deg: number;
    mcp_flexion_deg: Record<string, number>;
  };
  foot_contact_geometry?: {
    heel_offset_y?: number;
    ball_offset_y?: number;
    toe_tip_offset_y?: number;
    sole_z?: number;
  };
}

export interface RigSchema {
  schema_version: string;
  units?: string;
  coordinate_system?: Record<string, string>;
  figure_height_m?: number;
  bones: RigBoneSpec[];
  dofs: Record<string, RigDofSpec>;
  macro_dofs?: Record<string, RigMacroDofSpec>;
  ik_dofs?: Record<string, RigIkDofSpec>;
  shape_weights?: Record<string, { label: string; min: number; max: number; default: number }>;
  coupled_rhythms?: RigCoupledRhythmSpec[];
  biomechanics?: RigBiomechanicsSpec;
  muscle_zones: Array<{
    id: string;
    label: string;
    group?: string;
    bone: string;
    material: string;
  }>;
}

export interface MotionKeyframe {
  t: number;
  label?: string;
  cue?: string;
  best_view?: CameraPreset;
  easing?: EasingMode;
  heading_deg?: number;
  shape_weights?: ShapeWeights;
  pelvis_offset_m?: [number, number, number];
  floor_pins?: FloorPinId[];
  self_pins?: SelfPinSpec[];
  surface_pins?: SurfacePinSpec[];
  /** Live viewer examples only, never in a motion file. Turns a planted knee toward the midline while the hip and foot stay put. */
  knee_in_deg?: { L?: number; R?: number };
  dofs: Record<string, number>;
  active_muscles?: MuscleActivation;
}

export interface MotionDocument {
  id: string;
  name: string;
  description?: string;
  fps: number;
  duration_s: number;
  loop?: boolean;
  ground_contact?: GroundContactMode;
  floor_pins?: FloorPinId[];
  self_pins?: SelfPinSpec[];
  gaze_target?: GazeKey[];
  apparatus?: ApparatusSpec[];
  surface_pins?: SurfacePinSpec[];
  accessories?: AccessorySpec[];
  category?: MotionCategory;
  equipment?: string[];
  focus?: string[];
  difficulty?: MotionDifficulty;
  tags?: string[];
  prop?: MotionProp;
  recommended_views?: CameraPreset[];
  muscles?: MuscleActivation;
  teaching?: MotionTeaching;
  keyframes: MotionKeyframe[];
}

export interface SampledPose {
  microVals: Record<string, number>;
  ikVals: Record<string, number>;
  explicitMicroUnion: Set<string>;
  headingDeg: number;
  shapeWeights: ShapeWeights;
  pelvisOffset: THREE.Vector3;
  clampedDofs: string[];
  spanAIndex?: number;
  spanBIndex?: number;
  spanW?: number;
}

export interface StanceLockSide {
  ankle: THREE.Vector3;
  fwd: THREE.Vector3;
}

export interface QuadLockHandSide {
  normal?: THREE.Vector3;
  wrist: THREE.Vector3;
  fwd: THREE.Vector3;
}

export interface LegPinAnchor {
  kind: "foot" | "heel" | "shin" | "instep";
  surface?: string;
  ankle: THREE.Vector3;
  knee?: THREE.Vector3;
  fwd?: THREE.Vector3;
  normal?: THREE.Vector3;
  surfPt?: THREE.Vector3;
  backDir?: THREE.Vector3;
  weight?: number;
  offsetKey?: string | null;
}

export interface HandPinAnchor {
  surface?: string;
  contact?: SurfacePinContact;
  kind?: string;
  glide?: boolean;
  origin?: THREE.Vector3;
  normal?: THREE.Vector3;
  u?: THREE.Vector3;
  v?: THREE.Vector3;
  wrist: THREE.Vector3;
  fwd: THREE.Vector3;
  gripPt?: THREE.Vector3;
  surfPt?: THREE.Vector3;
  flattenThumb?: boolean;
  poleMode?: "floor" | "fk" | "fk_bar";
  weight?: number;
  offsetKey?: string | null;
}

export interface ElbowPinAnchor {
  surface: string;
  kind: string;
  glide: boolean;
  origin?: THREE.Vector3;
  normal?: THREE.Vector3;
  target?: THREE.Vector3;
  surfPt?: THREE.Vector3;
  weight: number;
  offsetKey: string | null;
}

export interface ResolvedApparatus {
  id: string;
  kind: ApparatusKind;
  pos: THREE.Vector3;
  size: THREE.Vector3;
  origin: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
  n: THREE.Vector3;
  halfU: number;
  halfV: number;
  radius: number;
}

export interface ResolvedSurfacePin {
  effector: SurfacePinEffector;
  surface: string;
  kind: ApparatusKind;
  contact: SurfacePinContact;
  hasOffset: boolean;
  offsetM: THREE.Vector3;
  offsetKey: string | null;
  weight: number;
}

export interface KfPinAnchor {
  pins: Set<FloorPinId>;
  sitBones: boolean;
  seatedShins?: boolean;
  sitTargetZ?: number;
  sitSurface?: string;
  legs: Partial<Record<"L" | "R", LegPinAnchor>>;
  hands: Partial<Record<"L" | "R", HandPinAnchor>>;
  elbows?: Partial<Record<"L" | "R", ElbowPinAnchor>>;
}

export interface ResolvedSelfPin {
  effector: SelfPinEffector;
  target: SelfPinTarget;
  mode: SelfPinMode;
  offsetM: THREE.Vector3;
  weight: number;
}

export interface MotionAnchors {
  groundContact: GroundContactMode;
  stanceLock: { L: StanceLockSide; R: StanceLockSide } | null;
  quadLock: {
    forefootMid: THREE.Vector3;
    hands: { L: QuadLockHandSide; R: QuadLockHandSide };
  } | null;
  pinAnchors?: KfPinAnchor[] | null;
  selfPinKfs?: Array<Record<string, ResolvedSelfPin>>;
}

export interface PoseDiagnostics {
  minFloorZ: number;
  handDriftM: number;
  footDriftM: number;
  forearmTiltDeg: { L: number; R: number };
  legStretch: { L: number; R: number };
  armStretch: { L: number; R: number };
  clampedDofs: string[];
  selfPinErrorM?: number;
  selfPinActive?: boolean;
  surfacePinErrorM?: number;
  surfacePinActive?: boolean;
}

interface BoneRestInfo {
  bone: THREE.Bone;
  restLocalPos: THREE.Vector3;
  restLocalQuat: THREE.Quaternion;
  restWorldRotBl: THREE.Matrix3;
  restWorldRotBlInv: THREE.Matrix3;
  restHeadBl: THREE.Vector3;
  restTailBl: THREE.Vector3;
  length: number;
}

interface RestFootAnchors {
  midL: THREE.Vector3;
  midR: THREE.Vector3;
  ankleZL: number;
  ankleZR: number;
  minZL: number;
  minZR: number;
}

// Rigid rotation mapping glTF Y-up (+X left, +Y up, +Z ant) -> Blender Z-up (+X left, -Y ant, +Z up)
const C_YUP_TO_ZUP = new THREE.Matrix3().set(1, 0, 0, 0, 0, -1, 0, 1, 0);
// A hand that presses down on a bar tips this far over it, which stacks the wrist above the bar.
const SUPPORT_GRIP_COS = Math.cos(THREE.MathUtils.degToRad(65));
const SUPPORT_GRIP_SIN = Math.sin(THREE.MathUtils.degToRad(65));
const IDENTITY_MAT3 = new THREE.Matrix3().identity();
const IDENTITY_MAT4 = new THREE.Matrix4().identity();
const TMP_MAT4 = new THREE.Matrix4();
const TMP_MAT3_A = new THREE.Matrix3();
const TMP_MAT3_B = new THREE.Matrix3();
const TMP_VEC_A = new THREE.Vector3();

function yupToZupVec(v: THREE.Vector3, out = new THREE.Vector3()): THREE.Vector3 {
  return out.set(v.x, -v.z, v.y);
}

function mat3FromCols(x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3): THREE.Matrix3 {
  return new THREE.Matrix3().set(
    x.x, y.x, z.x,
    x.y, y.y, z.y,
    x.z, y.z, z.z
  );
}

function mat3ToQuat(m: THREE.Matrix3, out = new THREE.Quaternion()): THREE.Quaternion {
  TMP_MAT4.setFromMatrix3(m);
  return out.setFromRotationMatrix(TMP_MAT4);
}

function quatToMat3(q: THREE.Quaternion, out = new THREE.Matrix3()): THREE.Matrix3 {
  TMP_MAT4.makeRotationFromQuaternion(q);
  return out.setFromMatrix4(TMP_MAT4);
}

function rotAxisMat3(axis: "X" | "Y" | "Z", rad: number): THREE.Matrix3 {
  if (axis === "X") TMP_VEC_A.set(1, 0, 0);
  else if (axis === "Y") TMP_VEC_A.set(0, 1, 0);
  else TMP_VEC_A.set(0, 0, 1);
  TMP_MAT4.makeRotationAxis(TMP_VEC_A, rad);
  return new THREE.Matrix3().setFromMatrix4(TMP_MAT4);
}

function rotVecMat3(unitAxis: THREE.Vector3, rad: number): THREE.Matrix3 {
  TMP_MAT4.makeRotationAxis(unitAxis, rad);
  return new THREE.Matrix3().setFromMatrix4(TMP_MAT4);
}

function swingBetweenMat3(u: THREE.Vector3, v: THREE.Vector3): THREE.Matrix3 {
  const uN = u.clone().normalize();
  const vN = v.clone().normalize();
  const dot = Math.max(-1, Math.min(1, uN.dot(vN)));
  if (dot > 0.999999) return new THREE.Matrix3().identity();
  if (dot < -0.999999) {
    const fb = Math.abs(uN.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const axis = uN.clone().cross(fb).normalize();
    return rotVecMat3(axis, Math.PI);
  }
  const axis = uN.clone().cross(vN).normalize();
  return rotVecMat3(axis, Math.acos(dot));
}

export function easeT(u: number, mode: string = "smooth"): number {
  const c = Math.max(0, Math.min(1, u));
  if (mode === "linear") return c;
  if (mode === "ease_in") return c * c * (2 - c);
  if (mode === "ease_out") return 1 - (1 - c) * (1 - c);
  return c * c * (3 - 2 * c);
}

export function sampleTravel(track: TravelKey[], time: number): number {
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1], b = track[i];
    if (time > b.t) continue;
    if (a.distance_m === b.distance_m) return a.distance_m;
    const w = easeT((time - a.t) / (b.t - a.t), b.easing);
    return THREE.MathUtils.lerp(a.distance_m, b.distance_m, w);
  }
  return track[track.length - 1].distance_m;
}

export function interpolateShapeWeights(a: MotionKeyframe, b: MotionKeyframe, w: number): ShapeWeights {
  const result: ShapeWeights = {};
  if (a.shape_weights === undefined && b.shape_weights === undefined) return result;
  for (const key of [a, b]) {
    if (key.shape_weights !== undefined && !isShapeWeights(key.shape_weights)) {
      throw new RangeError("Invalid shape_weights, expected named torso weights in [0, 1]");
    }
  }
  for (const name of SHAPE_NAMES) {
    const start = a.shape_weights?.[name], end = b.shape_weights?.[name];
    if (start !== undefined || end !== undefined) result[name] = (start ?? 0) * (1 - w) + (end ?? 0) * w;
  }
  return result;
}

// Each knee minus its hip is a sphere centre in translation space. Choose
// the nearest point on the circle where the two thigh-length spheres meet.
function shinRiseShift(left: THREE.Vector3, right: THREE.Vector3, thighLength: number): THREE.Vector3 {
  const axis = left.clone().sub(right);
  const radiusSq = thighLength ** 2 - axis.lengthSq() * 0.25;
  if (axis.length() < 1e-6 || radiusSq < 0) return new THREE.Vector3();
  axis.normalize();
  const center = left.clone().lerp(right, 0.5);
  const radial = center.clone().addScaledVector(axis, -center.dot(axis));
  if (radial.length() < 1e-6) return new THREE.Vector3();
  return center.addScaledVector(radial.normalize(), -Math.sqrt(radiusSq));
}

function smoothstep(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

function orthonormalWorldDelta(downDir: THREE.Vector3, fwdDir: THREE.Vector3): THREE.Matrix3 {
  const colZ = downDir.clone().negate().normalize();
  let fwdProj = fwdDir.clone().addScaledVector(colZ, -fwdDir.dot(colZ));
  if (fwdProj.length() < 1e-5) {
    fwdProj = new THREE.Vector3(0, -1, 0);
  }
  const colY = fwdProj.negate().normalize();
  const colX = colY.clone().cross(colZ).normalize();
  colY.copy(colZ).cross(colX).normalize();
  return mat3FromCols(colX, colY, colZ);
}

/**
 * Match Blender Quaternion.to_swing_twist(axis): q = swing * twist.
 */
function toSwingTwist(q: THREE.Quaternion, axis: "X" | "Y" | "Z"): { swing: THREE.Quaternion; twistRad: number } {
  const ax = axis === "X" ? 1 : 0;
  const ay = axis === "Y" ? 1 : 0;
  const az = axis === "Z" ? 1 : 0;
  const dot = q.x * ax + q.y * ay + q.z * az;
  const twist = new THREE.Quaternion(dot * ax, dot * ay, dot * az, q.w);
  if (twist.length() < 1e-8) {
    twist.set(0, 0, 0, 1);
  } else {
    twist.normalize();
  }
  if (twist.w < 0) {
    twist.set(-twist.x, -twist.y, -twist.z, -twist.w);
  }
  const swing = q.clone().multiply(twist.clone().invert());
  const imagDot = twist.x * ax + twist.y * ay + twist.z * az;
  const twistRad = 2 * Math.atan2(imagDot, twist.w);
  return { swing, twistRad };
}

/**
 * Browser & Node kinematic solver matching scripts/compile_motion.py in Blender Canonical Space.
 */
export class RigSolver {
  public readonly schema: RigSchema;
  public readonly root: THREE.Object3D;

  private boneInfos = new Map<string, BoneRestInfo>();
  private restFootAnchors: RestFootAnchors;
  private skinnedMesh: THREE.SkinnedMesh | null = null;
  private vertCount = 0;
  private restPosGl = new Float32Array(0);
  private skinIndices = new Uint16Array(0);
  private skinWeights = new Float32Array(0);
  private skinRow1: Float32Array[] = [];
  private morphPosGl: Float32Array[] = [];
  private footVertIdxs = new Int32Array(0);
  private handVertIdxsL = new Int32Array(0);
  private handVertIdxsR = new Int32Array(0);
  private sitVertIdxs = new Int32Array(0);
  private footVertIdxsL = new Int32Array(0);
  private footVertIdxsR = new Int32Array(0);
  private heelVertIdxsL = new Int32Array(0);
  private heelVertIdxsR = new Int32Array(0);
  private shinKneeVertIdxsL = new Int32Array(0);
  private shinKneeVertIdxsR = new Int32Array(0);
  private shinAnkleVertIdxsL = new Int32Array(0);
  private shinAnkleVertIdxsR = new Int32Array(0);

  constructor(schema: RigSchema, root: THREE.Object3D) {
    this.schema = schema;
    this.root = root;
    this.root.updateMatrixWorld(true);

    const schemaBones = new Map<string, RigBoneSpec>();
    for (const bs of schema.bones) {
      schemaBones.set(bs.name, bs);
    }

    const foundBones = new Map<string, THREE.Bone>();
    this.root.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        foundBones.set(obj.name, obj as THREE.Bone);
      }
      if (!this.skinnedMesh && (obj as THREE.SkinnedMesh).isSkinnedMesh) {
        this.skinnedMesh = obj as THREE.SkinnedMesh;
      }
    });

    for (const [name, bone] of foundBones.entries()) {
      const mGl = new THREE.Matrix3().setFromMatrix4(bone.matrixWorld);
      const restWorldRotBl = C_YUP_TO_ZUP.clone().multiply(mGl);
      const restWorldRotBlInv = restWorldRotBl.clone().transpose();
      const spec = schemaBones.get(name);
      const wpGl = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
      const restHeadBl = spec ? new THREE.Vector3(...spec.head) : yupToZupVec(wpGl);
      const restTailBl = spec ? new THREE.Vector3(...spec.tail) : restHeadBl.clone();
      const length = restHeadBl.distanceTo(restTailBl);
      this.boneInfos.set(name, {
        bone,
        restLocalPos: bone.position.clone(),
        restLocalQuat: bone.quaternion.clone(),
        restWorldRotBl,
        restWorldRotBlInv,
        restHeadBl,
        restTailBl,
        length,
      });
    }

    const info = (name: string): BoneRestInfo => {
      const bi = this.boneInfos.get(name);
      if (!bi) throw new Error(`RigSolver: missing bone '${name}' in loaded skeleton`);
      return bi;
    };

    const minFootRestZ = (side: "L" | "R"): number => {
      const segs = [info(`hindfoot_${side}`), info(`midfoot_${side}`), info(`forefoot_${side}`), info(`toe_1_02_${side}`)];
      let mz = Infinity;
      for (const s of segs) {
        mz = Math.min(mz, s.restHeadBl.z, s.restTailBl.z);
      }
      return mz;
    };

    this.restFootAnchors = {
      midL: info("hindfoot_L").restHeadBl.clone().add(info("hindfoot_L").restTailBl).multiplyScalar(0.5),
      midR: info("hindfoot_R").restHeadBl.clone().add(info("hindfoot_R").restTailBl).multiplyScalar(0.5),
      ankleZL: info("hindfoot_L").restHeadBl.z,
      ankleZR: info("hindfoot_R").restHeadBl.z,
      minZL: minFootRestZ("L"),
      minZR: minFootRestZ("R"),
    };

    this.initSkinningProbe();
  }

  private initSkinningProbe(): void {
    const sk = this.skinnedMesh;
    if (!sk) return;

    const posAttr = sk.geometry.getAttribute("position");
    const siAttr = sk.geometry.getAttribute("skinIndex");
    const swAttr = sk.geometry.getAttribute("skinWeight");
    if (!posAttr || !siAttr || !swAttr) return;

    const n = posAttr.count;
    this.vertCount = n;
    this.restPosGl = new Float32Array(n * 3);
    this.skinIndices = new Uint16Array(n * 4);
    this.skinWeights = new Float32Array(n * 4);

    const skBones = sk.skeleton.bones;
    this.skinRow1 = skBones.map(() => new Float32Array(4));

    const footIdxs: number[] = [];
    const handLIdxs: number[] = [];
    const handRIdxs: number[] = [];
    const sitIdxs: number[] = [];
    const footLIdxs: number[] = [];
    const footRIdxs: number[] = [];
    const heelLIdxs: number[] = [];
    const heelRIdxs: number[] = [];
    const shinKneeLIdxs: number[] = [];
    const shinKneeRIdxs: number[] = [];
    const shinAnkleLIdxs: number[] = [];
    const shinAnkleRIdxs: number[] = [];
    const handPrefixes = ["hand_", "palm_", "thumb_", "index_", "middle_", "ring_", "pinky_"];
    const footPrefixes = ["hindfoot_", "midfoot_", "forefoot_", "toe_"];

    for (let i = 0; i < n; i++) {
      this.restPosGl[i * 3 + 0] = posAttr.getX(i);
      this.restPosGl[i * 3 + 1] = posAttr.getY(i);
      this.restPosGl[i * 3 + 2] = posAttr.getZ(i);

      const i0 = siAttr.getX(i);
      const i1 = siAttr.getY(i);
      const i2 = siAttr.getZ(i);
      const i3 = siAttr.getW(i);
      const w0 = swAttr.getX(i);
      const w1 = swAttr.getY(i);
      const w2 = swAttr.getZ(i);
      const w3 = swAttr.getW(i);

      this.skinIndices[i * 4 + 0] = i0;
      this.skinIndices[i * 4 + 1] = i1;
      this.skinIndices[i * 4 + 2] = i2;
      this.skinIndices[i * 4 + 3] = i3;
      this.skinWeights[i * 4 + 0] = w0;
      this.skinWeights[i * 4 + 1] = w1;
      this.skinWeights[i * 4 + 2] = w2;
      this.skinWeights[i * 4 + 3] = w3;

      let topIdx = i0;
      let topW = w0;
      if (w1 > topW) { topW = w1; topIdx = i1; }
      if (w2 > topW) { topW = w2; topIdx = i2; }
      if (w3 > topW) { topIdx = i3; }

      const bName = skBones[topIdx]?.name ?? "";
      const zRest = posAttr.getY(i);
      if (bName.startsWith("forefoot_") || bName.startsWith("toe_")) {
        footIdxs.push(i);
      } else if (handPrefixes.some((p) => bName.startsWith(p))) {
        if (bName.endsWith("_L")) handLIdxs.push(i);
        else if (bName.endsWith("_R")) handRIdxs.push(i);
      }
      if (bName === "pelvis" || bName === "thigh_L" || bName === "thigh_R") {
        sitIdxs.push(i);
      }
      if (bName === "hindfoot_L") heelLIdxs.push(i);
      else if (bName === "hindfoot_R") heelRIdxs.push(i);
      if (footPrefixes.some((p) => bName.startsWith(p))) {
        if (bName.endsWith("_L")) footLIdxs.push(i);
        else if (bName.endsWith("_R")) footRIdxs.push(i);
      }
      if (bName === "patella_L" || (bName === "shin_L" && zRest >= 0.30) || (bName === "thigh_twist_L" && zRest <= 0.54)) shinKneeLIdxs.push(i);
      if (bName === "patella_R" || (bName === "shin_R" && zRest >= 0.30) || (bName === "thigh_twist_R" && zRest <= 0.54)) shinKneeRIdxs.push(i);
      if (bName === "shin_L" && zRest <= 0.24) shinAnkleLIdxs.push(i);
      if (bName === "shin_R" && zRest <= 0.24) shinAnkleRIdxs.push(i);
    }

    this.footVertIdxs = Int32Array.from(footIdxs);
    this.handVertIdxsL = Int32Array.from(handLIdxs);
    this.handVertIdxsR = Int32Array.from(handRIdxs);
    this.sitVertIdxs = Int32Array.from(sitIdxs);
    this.footVertIdxsL = Int32Array.from(footLIdxs);
    this.footVertIdxsR = Int32Array.from(footRIdxs);
    this.heelVertIdxsL = Int32Array.from(heelLIdxs);
    this.heelVertIdxsR = Int32Array.from(heelRIdxs);
    this.shinKneeVertIdxsL = Int32Array.from(shinKneeLIdxs);
    this.shinKneeVertIdxsR = Int32Array.from(shinKneeRIdxs);
    this.shinAnkleVertIdxsL = Int32Array.from(shinAnkleLIdxs);
    this.shinAnkleVertIdxsR = Int32Array.from(shinAnkleRIdxs);

    const morphPositions = sk.geometry.morphAttributes.position ?? [];
    this.morphPosGl = morphPositions.map((attr) => {
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        arr[i * 3 + 0] = attr.getX(i);
        arr[i * 3 + 1] = attr.getY(i);
        arr[i * 3 + 2] = attr.getZ(i);
      }
      return arr;
    });
  }

  /**
   * Exact CPU linear-blend skinning minimum Blender-Z probe (y_gl == z_blender when bindMatrix is identity).
   */
  public computeMinZ(subset?: Int32Array): number {
    const sk = this.skinnedMesh;
    if (!sk || this.vertCount === 0) return 0;
    this.root.updateMatrixWorld(true);

    const skBones = sk.skeleton.bones;
    const inverses = sk.skeleton.boneInverses;
    const useMeshWorld = !sk.matrixWorld.equals(IDENTITY_MAT4);
    const useBindMatrix = !sk.bindMatrix.equals(IDENTITY_MAT4);

    for (let j = 0; j < skBones.length; j++) {
      TMP_MAT4.multiplyMatrices(skBones[j].matrixWorld, inverses[j]);
      if (useBindMatrix) {
        TMP_MAT4.multiply(sk.bindMatrix);
      }
      if (useMeshWorld) {
        TMP_MAT4.premultiply(sk.matrixWorld);
      }
      const e = TMP_MAT4.elements;
      const r1 = this.skinRow1[j];
      r1[0] = e[1];
      r1[1] = e[5];
      r1[2] = e[9];
      r1[3] = e[13];
    }

    const pos = this.restPosGl;
    const si = this.skinIndices;
    const sw = this.skinWeights;
    const rows = this.skinRow1;
    const inf = sk.morphTargetInfluences;
    const activeMorphs: Array<{ w: number; arr: Float32Array }> = [];
    if (inf && this.morphPosGl.length > 0) {
      for (let m = 0; m < this.morphPosGl.length; m++) {
        const mw = inf[m] ?? 0;
        if (Math.abs(mw) > 1e-6) {
          activeMorphs.push({ w: mw, arr: this.morphPosGl[m] });
        }
      }
    }
    let minZ = Infinity;

    const evalVert = (i: number): void => {
      let vx = pos[i * 3 + 0];
      let vy = pos[i * 3 + 1];
      let vz = pos[i * 3 + 2];
      for (let m = 0; m < activeMorphs.length; m++) {
        const am = activeMorphs[m];
        vx += am.w * am.arr[i * 3 + 0];
        vy += am.w * am.arr[i * 3 + 1];
        vz += am.w * am.arr[i * 3 + 2];
      }
      const b4 = i * 4;
      let z = 0;
      const w0 = sw[b4];
      if (w0 > 0) { const r = rows[si[b4]]; z += w0 * (r[0] * vx + r[1] * vy + r[2] * vz + r[3]); }
      const w1 = sw[b4 + 1];
      if (w1 > 0) { const r = rows[si[b4 + 1]]; z += w1 * (r[0] * vx + r[1] * vy + r[2] * vz + r[3]); }
      const w2 = sw[b4 + 2];
      if (w2 > 0) { const r = rows[si[b4 + 2]]; z += w2 * (r[0] * vx + r[1] * vy + r[2] * vz + r[3]); }
      const w3 = sw[b4 + 3];
      if (w3 > 0) { const r = rows[si[b4 + 3]]; z += w3 * (r[0] * vx + r[1] * vy + r[2] * vz + r[3]); }
      if (z < minZ) minZ = z;
    };

    if (subset && subset.length > 0) {
      for (let k = 0; k < subset.length; k++) evalVert(subset[k]);
    } else {
      for (let i = 0; i < this.vertCount; i++) evalVert(i);
    }

    return Number.isFinite(minZ) ? minZ : 0;
  }

  public getBoneHeadBl(name: string): THREE.Vector3 {
    const info = this.boneInfos.get(name);
    if (!info) return new THREE.Vector3();
    TMP_VEC_A.setFromMatrixPosition(info.bone.matrixWorld);
    return yupToZupVec(TMP_VEC_A);
  }

  public getBoneTailBl(name: string): THREE.Vector3 {
    const info = this.boneInfos.get(name);
    if (!info) return new THREE.Vector3();
    const head = this.getBoneHeadBl(name);
    TMP_MAT3_A.setFromMatrix4(info.bone.matrixWorld);
    TMP_MAT3_B.multiplyMatrices(C_YUP_TO_ZUP, TMP_MAT3_A);
    const colY = new THREE.Vector3().setFromMatrix3Column(TMP_MAT3_B, 1).normalize();
    return head.addScaledVector(colY, info.length);
  }

  public getBoneWorldRotDeltaBl(name: string): THREE.Matrix3 {
    const info = this.boneInfos.get(name);
    if (!info) return IDENTITY_MAT3.clone();
    TMP_MAT3_A.setFromMatrix4(info.bone.matrixWorld);
    const curBl = C_YUP_TO_ZUP.clone().multiply(TMP_MAT3_A);
    return curBl.multiply(info.restWorldRotBlInv);
  }

  private getBoneWorldRotBl(name: string): THREE.Matrix3 {
    const info = this.boneInfos.get(name);
    if (!info) return IDENTITY_MAT3.clone();
    TMP_MAT3_A.setFromMatrix4(info.bone.matrixWorld);
    return C_YUP_TO_ZUP.clone().multiply(TMP_MAT3_A);
  }

  private setPoseQuatLocal(name: string, qLocal: THREE.Quaternion): void {
    const info = this.boneInfos.get(name);
    if (!info) return;
    info.bone.quaternion.copy(info.restLocalQuat).multiply(qLocal);
  }

  private setPoseLocLocal(name: string, locLocal: THREE.Vector3): void {
    const info = this.boneInfos.get(name);
    if (!info) return;
    info.bone.position.copy(info.restLocalPos).add(locLocal.clone().applyQuaternion(info.restLocalQuat));
  }

  private setBoneLocalDelta(name: string, rRelBl: THREE.Matrix3): void {
    const info = this.boneInfos.get(name);
    if (!info) return;
    const mLocal = info.restWorldRotBlInv.clone().multiply(rRelBl).multiply(info.restWorldRotBl);
    this.setPoseQuatLocal(name, mat3ToQuat(mLocal));
  }

  private setBoneWorldRel(name: string, parentDeltaBl: THREE.Matrix3, targetWorldBl: THREE.Matrix3): void {
    const rRel = parentDeltaBl.clone().transpose().multiply(targetWorldBl);
    this.setBoneLocalDelta(name, rRel);
  }

  private setBoneTargetWorld(name: string, parentDeltaBl: THREE.Matrix3, mTargetBl: THREE.Matrix3): THREE.Matrix3 {
    const info = this.boneInfos.get(name);
    if (!info) return IDENTITY_MAT3.clone();
    const rWorld = mTargetBl.clone().multiply(info.restWorldRotBlInv);
    this.setBoneWorldRel(name, parentDeltaBl, rWorld);
    return rWorld;
  }

  private resetAllBones(): void {
    for (const info of this.boneInfos.values()) {
      info.bone.position.copy(info.restLocalPos);
      info.bone.quaternion.copy(info.restLocalQuat);
    }
    if (this.skinnedMesh?.morphTargetInfluences) {
      this.skinnedMesh.morphTargetInfluences.fill(0);
    }
  }

  public expandKeyframeDofs(kfDofs: Record<string, number>): {
    microDofs: Record<string, number>;
    ikDofs: Record<string, number>;
    explicitMicroKeys: Set<string>;
  } {
    const dofsSpec = this.schema.dofs;
    const macroSpec = this.schema.macro_dofs ?? {};
    const ikSpec = this.schema.ik_dofs ?? {};

    const microDofs: Record<string, number> = {};
    const ikDofs: Record<string, number> = {};
    const explicitMicroKeys = new Set<string>();

    for (const [name, raw] of Object.entries(kfDofs)) {
      const macro = macroSpec[name];
      if (macro) {
        const fval = Number(raw);
        for (const tgt of macro.targets ?? []) {
          microDofs[tgt.dof] = (microDofs[tgt.dof] ?? 0) + fval * Number(tgt.ratio);
        }
      }
    }

    for (const [name, raw] of Object.entries(kfDofs)) {
      const fval = Number(raw);
      if (dofsSpec[name]) {
        microDofs[name] = fval;
        explicitMicroKeys.add(name);
      } else if (ikSpec[name]) {
        ikDofs[name] = fval;
      }
    }

    return { microDofs, ikDofs, explicitMicroKeys };
  }

  private applyCoupledRhythms(microVals: Record<string, number>, explicitMicroKeys: Set<string>): void {
    const dofsSpec = this.schema.dofs;
    const rhythmTargets: Record<string, number> = {};
    for (const rhythm of this.schema.coupled_rhythms ?? []) {
      let maxDrv = -Infinity;
      for (const drv of rhythm.drivers ?? []) {
        const v = microVals[drv] ?? 0;
        if (v > maxDrv) maxDrv = v;
      }
      const thresh = Number(rhythm.threshold_deg ?? 0);
      if (maxDrv > thresh) {
        const excess = maxDrv - thresh;
        for (const tgt of rhythm.targets ?? []) {
          if (!explicitMicroKeys.has(tgt.dof)) {
            const val = excess * Number(tgt.ratio);
            if (!(tgt.dof in rhythmTargets) || Math.abs(val) > Math.abs(rhythmTargets[tgt.dof])) {
              rhythmTargets[tgt.dof] = val;
            }
          }
        }
      }
    }

    for (const [tdof, val] of Object.entries(rhythmTargets)) {
      const spec = dofsSpec[tdof];
      if (spec) {
        microVals[tdof] = Math.max(spec.min_deg, Math.min(spec.max_deg, val));
      }
    }
  }

  private floorPalm(kf: MotionKeyframe, side: "L" | "R") {
    // Keep a deliberate grasp or finger curl. Spread can coexist with a flat palm.
    for (const name of Object.keys(kf.dofs ?? {})) {
      if (name.endsWith("_" + side) && /^(hand_grip|hand_fist|hand_pinch|palm|index|middle|ring|pinky)_/.test(name))
        return undefined;
    }
    return this.schema.biomechanics?.floor_palm;
  }

  private motionDofs(motion: MotionDocument, kf: MotionKeyframe) {
    const expanded = this.expandKeyframeDofs(kf.dofs ?? {});
    const pins = kf.floor_pins ?? motion.floor_pins ?? [];
    for (const side of ["L", "R"] as const) {
      if (motion.ground_contact !== "hands_and_feet" && !pins.includes(`hand_${side}`)) continue;
      const palm = this.floorPalm(kf, side);
      if (palm) {
        for (const [digit, angle] of Object.entries(palm.mcp_flexion_deg))
          expanded.microDofs[`${digit}_mcp_flexion_${side}`] = angle;
      }
    }
    return expanded;
  }

  private floorHandAxes(kf: MotionKeyframe, side: "L" | "R") {
    // Match the skin contact plane used by the Blender floor solve.
    const palm = this.floorPalm(kf, side);
    const sx = side === "L" ? 1 : -1;
    const pitch = THREE.MathUtils.degToRad(palm?.pitch_deg ?? 0);
    const roll = THREE.MathUtils.degToRad(palm?.roll_deg ?? 0);
    return {
      fwd: new THREE.Vector3(sx * 0.08, -0.997, Math.tan(pitch)).normalize(),
      normal: new THREE.Vector3(sx * Math.tan(roll), 0, 1).normalize(),
    };
  }

  public sampleMotionAt(motion: MotionDocument, t: number): SampledPose {
    const kfs = motion.keyframes;
    if (kfs.length === 0) {
      return {
        microVals: {},
        ikVals: {},
        explicitMicroUnion: new Set<string>(),
        headingDeg: 0,
        shapeWeights: {},
        pelvisOffset: new THREE.Vector3(),
        clampedDofs: [],
        spanAIndex: 0,
        spanBIndex: 0,
        spanW: 0,
      };
    }

    let a = kfs[0];
    let b = kfs[0];
    let aIdx = 0;
    let bIdx = 0;
    let w = 0;

    if (t <= kfs[0].t) {
      a = b = kfs[0];
      aIdx = bIdx = 0;
    } else if (t >= kfs[kfs.length - 1].t) {
      a = b = kfs[kfs.length - 1];
      aIdx = bIdx = kfs.length - 1;
    } else {
      a = kfs[0];
      b = kfs[kfs.length - 1];
      aIdx = 0;
      bIdx = kfs.length - 1;
      for (let i = 0; i < kfs.length - 1; i++) {
        if (kfs[i].t <= t && t <= kfs[i + 1].t) {
          a = kfs[i];
          b = kfs[i + 1];
          aIdx = i;
          bIdx = i + 1;
          break;
        }
      }
      const span = Math.max(1e-6, b.t - a.t);
      w = easeT((t - a.t) / span, b.easing ?? "smooth");
    }

    const ea = this.motionDofs(motion, a);
    const eb = this.motionDofs(motion, b);

    const allMicroKeys = new Set<string>([...Object.keys(ea.microDofs), ...Object.keys(eb.microDofs)]);
    const microVals: Record<string, number> = {};
    for (const k of allMicroKeys) {
      const va = ea.microDofs[k] ?? 0;
      const vb = eb.microDofs[k] ?? 0;
      microVals[k] = va * (1 - w) + vb * w;
    }

    const allIkKeys = new Set<string>([...Object.keys(ea.ikDofs), ...Object.keys(eb.ikDofs)]);
    const ikVals: Record<string, number> = {};
    for (const k of allIkKeys) {
      const va = ea.ikDofs[k] ?? 0;
      const vb = eb.ikDofs[k] ?? 0;
      ikVals[k] = va * (1 - w) + vb * w;
    }

    for (const side of ["L", "R"] as const) {
      ikVals[`knee_in_${side}`] = (a.knee_in_deg?.[side] ?? 0) * (1 - w) + (b.knee_in_deg?.[side] ?? 0) * w;
    }

    this.applyCoupledRhythms(microVals, allMicroKeys);

    const dofsSpec = this.schema.dofs;
    const clampedDofs: string[] = [];
    for (const [name, val] of Object.entries(microVals)) {
      const spec = dofsSpec[name];
      if (spec && (val < spec.min_deg - 1e-4 || val > spec.max_deg + 1e-4)) {
        microVals[name] = Math.max(spec.min_deg, Math.min(spec.max_deg, val));
        clampedDofs.push(name);
      }
    }

    const oa = a.pelvis_offset_m ?? [0, 0, 0];
    const ob = b.pelvis_offset_m ?? [0, 0, 0];
    const pelvisOffset = new THREE.Vector3(oa[0], oa[1], oa[2]).lerp(new THREE.Vector3(ob[0], ob[1], ob[2]), w);

    const explicitMicroUnion = new Set<string>([...ea.explicitMicroKeys, ...eb.explicitMicroKeys]);
    return {
      microVals,
      ikVals,
      explicitMicroUnion,
      headingDeg: (a.heading_deg ?? 0) * (1 - w) + (b.heading_deg ?? 0) * w,
      shapeWeights: interpolateShapeWeights(a, b, w),
      pelvisOffset,
      clampedDofs,
      spanAIndex: aIdx,
      spanBIndex: bIdx,
      spanW: w,
    };
  }

  private solveLegIK(
    side: "L" | "R",
    ankleTarget: THREE.Vector3,
    footFwd: THREE.Vector3,
    pelvisWorldRot: THREE.Matrix3,
    rRoll: THREE.Matrix3,
    rollDeg: number,
    footLeft: THREE.Vector3 | null,
    boneRWorld: Map<string, THREE.Matrix3>,
    closedFemTwistRad: number,
    tibRad: number,
    planeNormal: THREE.Vector3 | null = null,
    kneeInRad = 0
  ): number {
    const sx = side === "L" ? 1 : -1;
    const planeN = planeNormal ? planeNormal.clone().normalize() : new THREE.Vector3(0, 0, 1);
    const actualFootLeft = footLeft ?? planeN.clone().cross(footFwd).normalize();
    const thighInfo = this.boneInfos.get(`thigh_${side}`)!;
    const thighTwistInfo = this.boneInfos.get(`thigh_twist_${side}`)!;
    const shinInfo = this.boneInfos.get(`shin_${side}`)!;

    const hipPos = this.getBoneHeadBl(`thigh_${side}`);
    const l1 = thighTwistInfo.restTailBl.distanceTo(thighInfo.restHeadBl);
    const l2 = shinInfo.restTailBl.distanceTo(shinInfo.restHeadBl);

    const delta = ankleTarget.clone().sub(hipPos);
    const dist = delta.length();
    if (dist < 1e-5) return 0;

    const minD = Math.abs(l1 - l2) + 0.005;
    const maxD = l1 + l2 - 0.001;
    const dClamped = Math.max(minD, Math.min(maxD, dist));
    const u = delta.clone().divideScalar(dist);

    const pole = footFwd.clone().normalize();
    const v = pole.clone().addScaledVector(u, -pole.dot(u));
    if (v.length() < 1e-5) v.set(0, -1, 0);
    else v.normalize();

    if (kneeInRad) v.applyAxisAngle(u, kneeInRad * sx);

    const a = (l1 * l1 - l2 * l2 + dClamped * dClamped) / (2 * dClamped);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const kneePos = hipPos.clone().addScaledVector(u, a).addScaledVector(v, h);

    const rThighWorld = orthonormalWorldDelta(kneePos.clone().sub(hipPos), v);
    const rShinWorld = orthonormalWorldDelta(ankleTarget.clone().sub(kneePos), v);

    // Split thigh swing & axial twist (55% proximal thigh, 45% distal thigh_twist + femoral counter-twist)
    const rThighRel = pelvisWorldRot.clone().transpose().multiply(rThighWorld);
    const dThigh = new THREE.Vector3(0, 0, -1).applyMatrix3(rThighRel).normalize();
    const qSwing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), dThigh);
    const rSwing = quatToMat3(qSwing);
    const rTwist = rSwing.clone().transpose().multiply(rThighRel);
    const { twistRad } = toSwingTwist(mat3ToQuat(rTwist), "Z");

    const rThighProxRel = rSwing.clone().multiply(rotAxisMat3("Z", 0.55 * twistRad));
    const rThighTwistRel = rotAxisMat3("Z", 0.45 * twistRad + closedFemTwistRad * sx);
    this.setBoneLocalDelta(`thigh_${side}`, rThighProxRel);
    this.setBoneLocalDelta(`thigh_twist_${side}`, rThighTwistRel);
    const rThighWorldActual = pelvisWorldRot.clone().multiply(rThighProxRel).multiply(rThighTwistRel);

    let rShinWorldActual = rShinWorld;
    if (Math.abs(tibRad) > 1e-6) {
      const shinAxisUp = kneePos.clone().sub(ankleTarget).normalize();
      rShinWorldActual = rotVecMat3(shinAxisUp, tibRad * sx).multiply(rShinWorld);
    }
    this.setBoneWorldRel(`shin_${side}`, rThighWorldActual, rShinWorldActual);

    const rYaw = orthonormalWorldDelta(planeN.clone().negate(), footFwd);
    const rSubtalar = boneRWorld.get(`hindfoot_${side}_subtalar`) ?? IDENTITY_MAT3;
    const rHindfootWorld = rRoll.clone().multiply(rYaw).multiply(rSubtalar);
    this.setBoneWorldRel(`hindfoot_${side}`, rShinWorldActual, rHindfootWorld);

    const rMidfootFk = boneRWorld.get(`midfoot_${side}`) ?? IDENTITY_MAT3;
    this.setBoneLocalDelta(`midfoot_${side}`, rMidfootFk);
    const rMidfootWorld = rHindfootWorld.clone().multiply(rMidfootFk);

    const rForefootFk = boneRWorld.get(`forefoot_${side}`) ?? IDENTITY_MAT3;
    let rForefootRel = rForefootFk;
    if (Math.abs(rollDeg) > 1e-4) {
      rForefootRel = rMidfootWorld
        .clone()
        .transpose()
        .multiply(rotVecMat3(actualFootLeft, -THREE.MathUtils.degToRad(rollDeg)))
        .multiply(rMidfootWorld)
        .multiply(rForefootFk);
    }
    this.setBoneLocalDelta(`forefoot_${side}`, rForefootRel);
    return dist / (l1 + l2);
  }

  private solveInstepIK(
    side: "L" | "R",
    ankleTarget: THREE.Vector3,
    backDir: THREE.Vector3,
    pelvisWorldRot: THREE.Matrix3,
    planeNormal: THREE.Vector3 | null = null,
    tibRad = 0
  ): number {
    const sx = side === "L" ? 1 : -1;
    const n = planeNormal ? planeNormal.clone().normalize() : new THREE.Vector3(0, 0, 1);
    const thighInfo = this.boneInfos.get(`thigh_${side}`)!;
    const thighTwistInfo = this.boneInfos.get(`thigh_twist_${side}`)!;
    const shinInfo = this.boneInfos.get(`shin_${side}`)!;

    const hipPos = this.getBoneHeadBl(`thigh_${side}`);
    const l1 = thighTwistInfo.restTailBl.distanceTo(thighInfo.restHeadBl);
    const l2 = shinInfo.restTailBl.distanceTo(shinInfo.restHeadBl);

    const delta = ankleTarget.clone().sub(hipPos);
    const dist = delta.length();
    if (dist < 1e-5) return 0;

    const minD = Math.abs(l1 - l2) + 0.005;
    const maxD = l1 + l2 - 0.001;
    const dClamped = Math.max(minD, Math.min(maxD, dist));
    const u = delta.clone().divideScalar(dist);

    const bHorizRaw = backDir.clone().addScaledVector(n, -backDir.dot(n));
    const bHoriz = bHorizRaw.length() > 1e-4 ? bHorizRaw.normalize() : new THREE.Vector3(0, 1, 0);
    const pole = bHoriz.clone().multiplyScalar(-0.78).addScaledVector(n, -0.625).normalize();
    const v = pole.clone().addScaledVector(u, -pole.dot(u));
    if (v.length() < 1e-4) v.set(0, -1, 0).addScaledVector(u, u.y);
    v.normalize();

    const a = (l1 * l1 - l2 * l2 + dClamped * dClamped) / (2 * dClamped);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const kneePos = hipPos.clone().addScaledVector(u, a).addScaledVector(v, h);

    const rThighWorldActual = this.solveThighIKFromPlane(side, hipPos, kneePos, v, pelvisWorldRot, 0);
    let rShinWorld = orthonormalWorldDelta(ankleTarget.clone().sub(kneePos), v);
    if (Math.abs(tibRad) > 1e-6) {
      const shinAxisUp = kneePos.clone().sub(ankleTarget).normalize();
      rShinWorld = rotVecMat3(shinAxisUp, tibRad * sx).multiply(rShinWorld);
    }
    this.setBoneWorldRel(`shin_${side}`, rThighWorldActual, rShinWorld);

    const fwdFront = bHoriz.clone().negate();
    const footLeft = n.clone().cross(fwdFront).normalize();
    const rFlat = orthonormalWorldDelta(n.clone().negate(), fwdFront);
    const rHindfootWorld = rotVecMat3(footLeft, THREE.MathUtils.degToRad(156.0)).multiply(rFlat);
    this.setBoneWorldRel(`hindfoot_${side}`, rShinWorld, rHindfootWorld);

    for (const bname of [`midfoot_${side}`, `forefoot_${side}`]) {
      const bi = this.boneInfos.get(bname);
      if (bi) bi.bone.quaternion.copy(bi.restLocalQuat);
    }
    for (let ti = 1; ti <= 5; ti++) {
      for (const seg of ["01", "02"]) {
        const bi = this.boneInfos.get(`toe_${ti}_${seg}_${side}`);
        if (bi) bi.bone.quaternion.copy(bi.restLocalQuat);
      }
    }
    return dist / (l1 + l2);
  }

  private keepToesFlat(side: "L" | "R"): void {
    const rFf = this.getBoneWorldRotDeltaBl(`forefoot_${side}`);
    for (let ti = 1; ti <= 5; ti++) {
      this.setBoneWorldRel(`toe_${ti}_01_${side}`, rFf, IDENTITY_MAT3);
      const t2 = this.boneInfos.get(`toe_${ti}_02_${side}`);
      if (t2) {
        t2.bone.quaternion.copy(t2.restLocalQuat);
      }
    }
  }

  private solveArmIK(
    side: "L" | "R",
    wristTarget: THREE.Vector3,
    handFwd: THREE.Vector3,
    elbowPole: THREE.Vector3,
    palmNormal: THREE.Vector3 | null = null,
    flattenThumb = true
  ): number {
    const sx = side === "L" ? 1 : -1;
    const uaInfo = this.boneInfos.get(`upper_arm_${side}`)!;
    const uatInfo = this.boneInfos.get(`upper_arm_twist_${side}`)!;
    const faInfo = this.boneInfos.get(`forearm_${side}`)!;
    const fatInfo = this.boneInfos.get(`forearm_twist_${side}`)!;

    const shPos = this.getBoneHeadBl(`upper_arm_${side}`);
    const l1 = uatInfo.restTailBl.distanceTo(uaInfo.restHeadBl);
    const l2 = fatInfo.restTailBl.distanceTo(faInfo.restHeadBl);

    const delta = wristTarget.clone().sub(shPos);
    const dist = delta.length();
    if (dist < 1e-5) return 0;

    const minD = Math.abs(l1 - l2) + 0.01;
    const maxD = l1 + l2 - 0.001;
    const dClamped = Math.max(minD, Math.min(maxD, dist));
    const u = delta.clone().divideScalar(dist);

    const v = elbowPole.clone().addScaledVector(u, -elbowPole.dot(u));
    if (v.length() < 1e-5) v.set(sx * 0.15, 1, 0).normalize();
    else v.normalize();

    const a = (l1 * l1 - l2 * l2 + dClamped * dClamped) / (2 * dClamped);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const elbowPos = shPos.clone().addScaledVector(u, a).addScaledVector(v, h);

    const dUa = elbowPos.clone().sub(shPos).normalize();
    let zUa = v.clone().negate().addScaledVector(dUa, -v.clone().negate().dot(dUa));
    zUa = zUa.length() > 1e-5 ? zUa.normalize() : new THREE.Vector3(0, -1, 0);
    const xUa = dUa.clone().cross(zUa).normalize();
    zUa = xUa.clone().cross(dUa).normalize();
    const mUa = mat3FromCols(xUa, dUa, zUa);

    const rScap = this.getBoneWorldRotDeltaBl(`scapula_${side}`);
    const rUaWorld = mUa.clone().multiply(uaInfo.restWorldRotBlInv);
    const rUaRel = rScap.clone().transpose().multiply(rUaWorld);
    const qUaLocal = mat3ToQuat(uaInfo.restWorldRotBlInv.clone().multiply(rUaRel).multiply(uaInfo.restWorldRotBl));
    const { swing: qSwing, twistRad: twY } = toSwingTwist(qUaLocal, "Y");
    this.setPoseQuatLocal(`upper_arm_${side}`, qSwing.multiply(mat3ToQuat(rotAxisMat3("Y", 0.55 * twY))));
    this.setPoseQuatLocal(`upper_arm_twist_${side}`, mat3ToQuat(rotAxisMat3("Y", 0.45 * twY)));
    const rUatWorld = rUaWorld;

    const pNrm = palmNormal ? palmNormal.clone().normalize() : new THREE.Vector3(0, 0, 1);
    const colYH = handFwd.clone().normalize();
    const colXH = pNrm.clone().multiplyScalar(-sx);
    const colZH = colXH.clone().cross(colYH);
    if (colZH.length() < 1e-4) {
      const fb = Math.abs(colYH.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
      colZH.copy(fb).cross(colYH);
    }
    colZH.normalize();
    colXH.copy(colYH).cross(colZH).normalize();
    const mHand = mat3FromCols(colXH, colYH, colZH);

    const dFa = wristTarget.clone().sub(elbowPos).normalize();
    let zFa = v.clone().negate().addScaledVector(dFa, -v.clone().negate().dot(dFa));
    zFa = zFa.length() > 1e-5 ? zFa.normalize() : new THREE.Vector3(0, -1, 0);
    const xFa = dFa.clone().cross(zFa).normalize();
    zFa = xFa.clone().cross(dFa).normalize();
    const mFaHinge = mat3FromCols(xFa, dFa, zFa);

    const zHProj = colZH.clone().addScaledVector(dFa, -colZH.dot(dFa));
    let pronRad = 0;
    if (zHProj.length() > 1e-4) {
      zHProj.normalize();
      pronRad = Math.atan2(dFa.dot(zFa.clone().cross(zHProj)), zFa.dot(zHProj));
    }

    const rFaProx = rotVecMat3(dFa, 0.30 * pronRad).multiply(mFaHinge).multiply(faInfo.restWorldRotBlInv);
    const rFaFull = rotVecMat3(dFa, pronRad).multiply(mFaHinge).multiply(faInfo.restWorldRotBlInv);
    this.setBoneWorldRel(`forearm_${side}`, rUatWorld, rFaProx);
    this.setPoseQuatLocal(`forearm_twist_${side}`, mat3ToQuat(rotAxisMat3("Y", 0.70 * pronRad)));
    const rHandWorld = this.setBoneTargetWorld(`hand_${side}`, rFaFull, mHand);

    if (flattenThumb) {
      const thDir = colYH.clone().multiplyScalar(0.65).addScaledVector(colZH, 0.76).normalize();
      let thX = colXH.clone();
      const thZ = thX.clone().cross(thDir).normalize();
      thX = thDir.clone().cross(thZ).normalize();
      this.setBoneTargetWorld(`thumb_01_${side}`, rHandWorld, mat3FromCols(thX, thDir, thZ));
      for (const seg of ["thumb_02_", "thumb_03_"]) {
        const tb = this.boneInfos.get(`${seg}${side}`);
        if (tb) tb.bone.quaternion.copy(tb.restLocalQuat);
      }
    }

    return dist / Math.max(1e-5, l1 + l2);
  }

  private solveElbowIK(side: "L" | "R", targetPoint: THREE.Vector3): number {
    const uaInfo = this.boneInfos.get(`upper_arm_${side}`)!;
    const uatInfo = this.boneInfos.get(`upper_arm_twist_${side}`)!;
    const faInfo = this.boneInfos.get(`forearm_${side}`)!;
    const shPos = this.getBoneHeadBl(`upper_arm_${side}`);
    const l1 = uatInfo.restTailBl.distanceTo(uaInfo.restHeadBl);
    const delta = targetPoint.clone().sub(shPos);
    const dist = delta.length();
    if (dist < 1e-5) return 0;

    const armRestDir = faInfo.restHeadBl.clone().sub(uaInfo.restHeadBl).normalize();
    const rUaCur = this.getBoneWorldRotDeltaBl(`upper_arm_${side}`);
    const dFk = armRestDir.clone().applyMatrix3(rUaCur).normalize();
    const dUa = delta.clone().divideScalar(dist);
    const rSwing = swingBetweenMat3(dFk, dUa);

    const rScap = this.getBoneWorldRotDeltaBl(`scapula_${side}`);
    const rUaWorld = rSwing.clone().multiply(rUaCur);
    const rUaRel = rScap.clone().transpose().multiply(rUaWorld);
    const qUaLocal = mat3ToQuat(uaInfo.restWorldRotBlInv.clone().multiply(rUaRel).multiply(uaInfo.restWorldRotBl));
    const { swing: qSwing, twistRad: twY } = toSwingTwist(qUaLocal, "Y");
    const qUatRel = uatInfo.restLocalQuat.clone().invert().multiply(uatInfo.bone.quaternion);
    const { twistRad: twUatY } = toSwingTwist(qUatRel, "Y");
    const twTotal = twY + twUatY;
    this.setPoseQuatLocal(`upper_arm_${side}`, qSwing.multiply(mat3ToQuat(rotAxisMat3("Y", 0.55 * twTotal))));
    this.setPoseQuatLocal(`upper_arm_twist_${side}`, mat3ToQuat(rotAxisMat3("Y", 0.45 * twTotal)));
    return dist / Math.max(1e-5, l1);
  }

  private solveWallArmGlide(
    side: "L" | "R",
    origin: THREE.Vector3,
    normal: THREE.Vector3,
    // Bone-to-skin depths along the wall normal during a paired glide.
    cElbow = 0.0565,
    cWrist = 0.0295
  ): number {
    const sx = side === "L" ? 1 : -1;
    const n = normal.clone().normalize();
    const uaInfo = this.boneInfos.get(`upper_arm_${side}`)!;
    const uatInfo = this.boneInfos.get(`upper_arm_twist_${side}`)!;
    const faInfo = this.boneInfos.get(`forearm_${side}`)!;
    const fatInfo = this.boneInfos.get(`forearm_twist_${side}`)!;

    const shPos = this.getBoneHeadBl(`upper_arm_${side}`);
    const fkElb = this.getBoneHeadBl(`forearm_${side}`);
    const fkWr = this.getBoneHeadBl(`hand_${side}`);
    const mHandFk = this.getBoneWorldRotBl(`hand_${side}`);
    const l1 = uatInfo.restTailBl.distanceTo(uaInfo.restHeadBl);
    const l2 = fatInfo.restTailBl.distanceTo(faInfo.restHeadBl);

    const dShRaw = shPos.clone().sub(origin).dot(n) - cElbow;
    const dSh = Math.max(-(l1 - 0.01), Math.min(l1 - 0.01, dShRaw));
    const cSh = shPos.clone().addScaledVector(n, -dSh);
    const rC = Math.sqrt(Math.max(1e-6, l1 * l1 - dSh * dSh));
    const elbToC = fkElb.clone().sub(cSh);
    const elbIn = elbToC.clone().addScaledVector(n, -elbToC.dot(n));
    if (elbIn.length() < 1e-4) elbIn.set(sx, 0, 0).addScaledVector(n, -(sx * n.x));
    const elbowExact = cSh.clone().addScaledVector(elbIn.normalize(), rC);

    const dEw = Math.max(-(l2 - 0.01), Math.min(l2 - 0.01, cElbow - cWrist));
    const cEl = elbowExact.clone().addScaledVector(n, -dEw);
    const rFa = Math.sqrt(Math.max(1e-6, l2 * l2 - dEw * dEw));
    const wrToC = fkWr.clone().sub(cEl);
    const wrIn = wrToC.clone().addScaledVector(n, -wrToC.dot(n));
    if (wrIn.length() < 1e-4) wrIn.set(0, 0, 1).addScaledVector(n, -n.z);
    const wristExact = cEl.clone().addScaledVector(wrIn.normalize(), rFa);

    const armDelta = wristExact.clone().sub(shPos);
    const uArm = armDelta.length() > 1e-5 ? armDelta.normalize() : new THREE.Vector3(sx, 0, 0);
    const elbDiff = elbowExact.clone().sub(shPos);
    const pole = elbDiff.clone().addScaledVector(uArm, -elbDiff.dot(uArm));
    if (pole.length() < 1e-4) {
      const fb = new THREE.Vector3(sx * 0.5, 0.5, -0.5);
      pole.copy(fb).addScaledVector(uArm, -fb.dot(uArm));
    }
    pole.normalize();

    const fkColX = new THREE.Vector3();
    const fkColY = new THREE.Vector3();
    const fkColZ = new THREE.Vector3();
    mHandFk.extractBasis(fkColX, fkColY, fkColZ);
    const fkPalmFacing = fkColX.clone().multiplyScalar(sx).normalize();
    const palmNrm = fkPalmFacing.dot(n) > 0 ? n.clone().negate() : n.clone();
    const wrDiff = wristExact.clone().sub(elbowExact);
    const handFwd = wrDiff.length() > 1e-5 ? wrDiff.normalize() : new THREE.Vector3(0, 0, 1);
    return this.solveArmIK(side, wristExact, handFwd, pole, palmNrm, true);
  }

  private applyPatellarGlide(microVals: Record<string, number>): void {
    const patCfg = this.schema.biomechanics?.patellar_glide ?? {};
    const arcRatio = Number(patCfg.arc_ratio ?? 0.62);
    const pitchRatio = Number(patCfg.pitch_ratio ?? 0.68);
    const lateralTrackM = Number(patCfg.lateral_track_m ?? 0.003);

    for (const [side, sx] of [
      ["L", 1],
      ["R", -1],
    ] as const) {
      const patInfo = this.boneInfos.get(`patella_${side}`);
      const ttInfo = this.boneInfos.get(`thigh_twist_${side}`);
      if (!patInfo || !ttInfo) continue;

      const uTh = this.getBoneTailBl(`thigh_twist_${side}`).sub(this.getBoneHeadBl(`thigh_twist_${side}`)).normalize();
      const uSh = this.getBoneTailBl(`shin_${side}`).sub(this.getBoneHeadBl(`shin_${side}`)).normalize();
      const theta = Math.max(0, uTh.angleTo(uSh));

      const offsetRest = patInfo.restHeadBl.clone().sub(ttInfo.restTailBl);
      const alpha = arcRatio * theta;
      const tibRad = THREE.MathUtils.degToRad(microVals[`tibial_external_rotation_${side}`] ?? 0);
      const lat = new THREE.Vector3(sx * lateralTrackM * Math.sin(tibRad), 0, 0);
      const offsetNew = offsetRest.clone().applyMatrix3(rotAxisMat3("X", alpha)).add(lat);
      const delta = offsetNew.sub(offsetRest);

      const locLocal = delta.clone().applyMatrix3(patInfo.restWorldRotBlInv);
      this.setPoseLocLocal(`patella_${side}`, locLocal);
      const pitch = pitchRatio * theta;
      this.setBoneLocalDelta(`patella_${side}`, rotAxisMat3("X", pitch));
    }
  }

  private solveThighIKFromPlane(
    side: "L" | "R",
    hipPos: THREE.Vector3,
    kneePos: THREE.Vector3,
    vPlane: THREE.Vector3,
    pelvisWorldRot: THREE.Matrix3,
    closedFemTwistRad: number
  ): THREE.Matrix3 {
    const sx = side === "L" ? 1 : -1;
    const rThighWorld = orthonormalWorldDelta(kneePos.clone().sub(hipPos), vPlane);
    const rThighRel = pelvisWorldRot.clone().transpose().multiply(rThighWorld);
    const dThigh = new THREE.Vector3(0, 0, -1).applyMatrix3(rThighRel).normalize();
    const qSwing = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), dThigh);
    const rSwing = quatToMat3(qSwing);
    const rTwist = rSwing.clone().transpose().multiply(rThighRel);
    const { twistRad } = toSwingTwist(mat3ToQuat(rTwist), "Z");

    const rThighProxRel = rSwing.clone().multiply(rotAxisMat3("Z", 0.55 * twistRad));
    const rThighTwistRel = rotAxisMat3("Z", 0.45 * twistRad + closedFemTwistRad * sx);
    this.setBoneLocalDelta(`thigh_${side}`, rThighProxRel);
    this.setBoneLocalDelta(`thigh_twist_${side}`, rThighTwistRel);
    return pelvisWorldRot.clone().multiply(rThighProxRel).multiply(rThighTwistRel);
  }

  private wrapPi(a: number): number {
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    return a;
  }

  private solveHeelIK(
    side: "L" | "R",
    ankleTarget: THREE.Vector3,
    pelvisWorldRot: THREE.Matrix3,
    tibRad: number,
    kneeMinZ = 0.14,
    kneePole?: THREE.Vector3
  ): number {
    const sx = side === "L" ? 1 : -1;
    const thighInfo = this.boneInfos.get(`thigh_${side}`)!;
    const thighTwistInfo = this.boneInfos.get(`thigh_twist_${side}`)!;
    const shinInfo = this.boneInfos.get(`shin_${side}`)!;

    const hipPos = this.getBoneHeadBl(`thigh_${side}`);
    const fkKneePos = this.getBoneTailBl(`thigh_twist_${side}`);
    const rShinFk = this.getBoneWorldRotDeltaBl(`shin_${side}`);
    const l1 = thighTwistInfo.restTailBl.distanceTo(thighInfo.restHeadBl);
    const l2 = shinInfo.restTailBl.distanceTo(shinInfo.restHeadBl);

    const delta = ankleTarget.clone().sub(hipPos);
    const dist = delta.length();
    if (dist < 1e-5) return 0;

    const minD = Math.abs(l1 - l2) + 0.005;
    const maxD = l1 + l2 - 0.001;
    const dClamped = Math.max(minD, Math.min(maxD, dist));
    const u = delta.clone().divideScalar(dist);

    const poleRaw = (kneePole ?? fkKneePos).clone().sub(hipPos);
    let v = poleRaw.clone().addScaledVector(u, -poleRaw.dot(u));
    if (v.length() < 1e-4) {
      const fkFwd = new THREE.Vector3(0, -1, 0).applyMatrix3(rShinFk);
      v = fkFwd.clone().addScaledVector(u, -fkFwd.dot(u));
    }
    if (v.length() < 1e-4) {
      const fallback = new THREE.Vector3(sx * 0.25, -0.97, 0);
      v = fallback.clone().addScaledVector(u, -fallback.dot(u));
    }
    v.normalize();

    const a = (l1 * l1 - l2 * l2 + dClamped * dClamped) / (2 * dClamped);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    if (h > 1e-4) {
      const minVz = (kneeMinZ - hipPos.z - u.z * a) / h;
      if (v.z < minVz) {
        const upPerp = new THREE.Vector3(0, 0, 1).addScaledVector(u, -u.z);
        if (upPerp.length() > 1e-4) {
          upPerp.normalize();
          if (minVz >= upPerp.z - 1e-4) {
            v.copy(upPerp);
          } else {
            const vHoriz = v.clone().addScaledVector(upPerp, -v.dot(upPerp));
            if (vHoriz.length() > 1e-4 && upPerp.z > 1e-4) {
              const al = Math.max(0, Math.min(1, minVz / upPerp.z));
              vHoriz.normalize();
              v.copy(upPerp)
                .multiplyScalar(al)
                .addScaledVector(vHoriz, Math.sqrt(Math.max(0, 1 - al * al)))
                .normalize();
            } else {
              v.copy(upPerp);
            }
          }
        }
      }
    }
    const kneePos = hipPos.clone().addScaledVector(u, a).addScaledVector(v, h);

    const rThighWorldActual = this.solveThighIKFromPlane(side, hipPos, kneePos, v, pelvisWorldRot, 0);
    let rShinWorld = orthonormalWorldDelta(ankleTarget.clone().sub(kneePos), v);
    if (Math.abs(tibRad) > 1e-6) {
      const shinAxisUp = kneePos.clone().sub(ankleTarget).normalize();
      rShinWorld = rotVecMat3(shinAxisUp, tibRad * sx).multiply(rShinWorld);
    }
    this.setBoneWorldRel(`shin_${side}`, rThighWorldActual, rShinWorld);
    return dist / (l1 + l2);
  }

  private solveShinIK(
    side: "L" | "R",
    kneeTarget0: THREE.Vector3,
    ankleTarget0: THREE.Vector3,
    pelvisWorldRot: THREE.Matrix3,
    tibRad: number
  ): number {
    const sx = side === "L" ? 1 : -1;
    const thighInfo = this.boneInfos.get(`thigh_${side}`)!;
    const thighTwistInfo = this.boneInfos.get(`thigh_twist_${side}`)!;
    const shinInfo = this.boneInfos.get(`shin_${side}`)!;

    const hipPos = this.getBoneHeadBl(`thigh_${side}`);
    const fkKneePos = this.getBoneTailBl(`thigh_twist_${side}`);
    const fkAnklePos = this.getBoneTailBl(`shin_${side}`);
    const rShinFk = this.getBoneWorldRotDeltaBl(`shin_${side}`);
    const l1 = thighTwistInfo.restTailBl.distanceTo(thighInfo.restHeadBl);
    const l2 = shinInfo.restTailBl.distanceTo(shinInfo.restHeadBl);

    const dzFem = Math.max(-(l1 - 0.002), Math.min(l1 - 0.002, kneeTarget0.z - hipPos.z));
    const rFemXY = Math.sqrt(Math.max(0, l1 * l1 - dzFem * dzFem));
    const dirXY = new THREE.Vector3(kneeTarget0.x - hipPos.x, kneeTarget0.y - hipPos.y, 0);
    if (dirXY.length() < 1e-5) {
      dirXY.set(fkKneePos.x - hipPos.x, fkKneePos.y - hipPos.y, 0);
    }
    if (dirXY.length() < 1e-5) dirXY.set(0, -1, 0);
    else dirXY.normalize();
    const kneePos = new THREE.Vector3(hipPos.x + dirXY.x * rFemXY, hipPos.y + dirXY.y * rFemXY, hipPos.z + dzFem);

    const dzShin = Math.max(-(l2 - 0.002), Math.min(l2 - 0.002, ankleTarget0.z - kneePos.z));
    const rShinXY = Math.sqrt(Math.max(0, l2 * l2 - dzShin * dzShin));
    const shinXY = new THREE.Vector3(ankleTarget0.x - kneePos.x, ankleTarget0.y - kneePos.y, 0);
    if (shinXY.length() < 1e-5) {
      shinXY.set(fkAnklePos.x - fkKneePos.x, fkAnklePos.y - fkKneePos.y, 0);
    }
    if (shinXY.length() < 1e-5) shinXY.set(0, 1, 0);
    else shinXY.normalize();
    const anklePos = new THREE.Vector3(
      kneePos.x + shinXY.x * rShinXY,
      kneePos.y + shinXY.y * rShinXY,
      kneePos.z + dzShin
    );

    const dThigh = kneePos.clone().sub(hipPos).normalize();
    const dShin = anklePos.clone().sub(kneePos).normalize();
    const fkAnt = new THREE.Vector3(0, -1, 0).applyMatrix3(rShinFk);

    const vThigh = dThigh.clone().multiplyScalar(dShin.dot(dThigh)).sub(dShin);
    if (vThigh.length() < 1e-4) {
      vThigh.copy(fkAnt).addScaledVector(dThigh, -fkAnt.dot(dThigh));
    }
    if (vThigh.length() < 1e-4) vThigh.set(0, -1, 0);
    vThigh.normalize();

    const vShin = dThigh.clone().addScaledVector(dShin, -dThigh.dot(dShin));
    if (vShin.length() < 1e-4) {
      vShin.copy(fkAnt).addScaledVector(dShin, -fkAnt.dot(dShin));
    }
    if (vShin.length() < 1e-4) vShin.set(0, -1, 0);
    vShin.normalize();

    const rThighWorldActual = this.solveThighIKFromPlane(side, hipPos, kneePos, vThigh, pelvisWorldRot, 0);
    let rShinWorld = orthonormalWorldDelta(dShin, vShin);
    if (Math.abs(tibRad) > 1e-6) {
      rShinWorld = rotVecMat3(dShin.clone().negate(), tibRad * sx).multiply(rShinWorld);
    }
    this.setBoneWorldRel(`shin_${side}`, rThighWorldActual, rShinWorld);
    return kneePos.distanceTo(hipPos) / l1;
  }

  private legBoneNames(side: "L" | "R"): string[] {
    const names = [`thigh_${side}`, `thigh_twist_${side}`, `shin_${side}`, `hindfoot_${side}`, `midfoot_${side}`, `forefoot_${side}`];
    for (let ti = 1; ti <= 5; ti++) {
      names.push(`toe_${ti}_01_${side}`, `toe_${ti}_02_${side}`);
    }
    return names;
  }

  private armBoneNames(side: "L" | "R"): string[] {
    return [
      `upper_arm_${side}`,
      `upper_arm_twist_${side}`,
      `forearm_${side}`,
      `forearm_twist_${side}`,
      `hand_${side}`,
      `thumb_01_${side}`,
      `thumb_02_${side}`,
      `thumb_03_${side}`,
    ];
  }

  private snapBoneQuats(names: string[]): Map<string, THREE.Quaternion> {
    const out = new Map<string, THREE.Quaternion>();
    for (const name of names) {
      const bi = this.boneInfos.get(name);
      if (bi) out.set(name, bi.bone.quaternion.clone());
    }
    return out;
  }

  private restoreBoneQuats(snap: Map<string, THREE.Quaternion>): void {
    for (const [name, q] of snap.entries()) {
      const bi = this.boneInfos.get(name);
      if (bi) bi.bone.quaternion.copy(q);
    }
  }

  private slerpBoneQuats(snapA: Map<string, THREE.Quaternion>, snapB: Map<string, THREE.Quaternion>, alpha: number): void {
    for (const [name, qa] of snapA.entries()) {
      const bi = this.boneInfos.get(name);
      const qb = snapB.get(name);
      if (bi && qb) {
        bi.bone.quaternion.copy(qa).slerp(qb, alpha);
      }
    }
  }

  private applyClinicalFkDofs(
    microVals: Record<string, number>,
    headingDeg: number,
    ikVals: Record<string, number>,
    pinAnchors?: KfPinAnchor[] | null,
  ): Map<string, THREE.Matrix3> {
    const dofsSpec = this.schema.dofs;
    const byBone = new Map<string, Array<{ order: number; axis: "X" | "Y" | "Z"; rad: number }>>();
    for (const [dofName, deg] of Object.entries(microVals)) {
      if (Math.abs(deg) < 1e-6 || !dofsSpec[dofName]) continue;
      const spec = dofsSpec[dofName];
      const rad = THREE.MathUtils.degToRad(deg * spec.sign);
      let list = byBone.get(spec.bone);
      if (!list) {
        list = [];
        byBone.set(spec.bone, list);
      }
      list.push({ order: spec.order ?? 0, axis: spec.world_axis, rad });
    }

    this.resetAllBones();

    const boneRWorld = new Map<string, THREE.Matrix3>();
    for (const [boneName, items] of byBone.entries()) {
      items.sort((a, b) => a.order - b.order);
      const rWorld = new THREE.Matrix3().identity();
      for (const item of items) {
        rWorld.multiply(rotAxisMat3(item.axis, item.rad));
      }
      boneRWorld.set(boneName, rWorld);
    }

    for (const side of ["L", "R"] as const) {
      const invName = `ankle_inversion_${side}`;
      const invDeg = microVals[invName] ?? 0;
      if (Math.abs(invDeg) >= 1e-6) {
        const invSpec = dofsSpec[invName];
        boneRWorld.set(
          `hindfoot_${side}_subtalar`,
          rotAxisMat3(invSpec.world_axis, THREE.MathUtils.degToRad(invDeg * invSpec.sign))
        );
      }
    }

    for (const side of ["L", "R"] as const) {
      const ua = `upper_arm_${side}`;
      const clav = `clavicle_${side}`;
      const scap = `scapula_${side}`;
      if (boneRWorld.has(ua) || boneRWorld.has(clav) || boneRWorld.has(scap)) {
        const rGirdle = (boneRWorld.get(clav) ?? IDENTITY_MAT3)
          .clone()
          .multiply(boneRWorld.get(scap) ?? IDENTITY_MAT3);
        const rHt = boneRWorld.get(ua) ?? IDENTITY_MAT3;
        boneRWorld.set(ua, rGirdle.transpose().multiply(rHt));
      }

      // Match Blender's roll split. Rotate about the upper arm's rest axis,
      // then undo the transfer at its child to preserve the elbow and grip.
      const axial = THREE.MathUtils.degToRad(ikVals[`shoulder_axial_rotation_${side}`] ?? 0) * (side === "L" ? -1 : 1);
      const flex = microVals[`shoulder_flexion_${side}`] ?? 0;
      // Pin releases interpolate the segments separately. Preserve the
      // authored roll split for an arm that blends into an IK target.
      const pinned = pinAnchors?.some(a => a.hands[side] || a.elbows?.[side]);
      if (axial || (flex > 35 && !pinned)) {
        const twist = `upper_arm_twist_${side}`;
        const info = this.boneInfos.get(ua)!;
        const segment = info.restTailBl.clone().sub(info.restHeadBl);
        const proximal = (boneRWorld.get(ua) ?? IDENTITY_MAT3).clone();
        const distal = boneRWorld.get(twist) ?? IDENTITY_MAT3;
        const q = mat3ToQuat(info.restWorldRotBlInv.clone().multiply(proximal).multiply(info.restWorldRotBl));
        const { twistRad } = toSwingTwist(q, "Y");
        const share = pinned ? 0 : 0.60 * smoothstep((flex - 35) / 85) * smoothstep(Math.abs(q.w) / 0.18);
        if (axial) {
          const child = this.boneInfos.get(twist)!;
          const elbow = child.restTailBl.clone().sub(child.restHeadBl).applyMatrix3(distal).add(segment);
          proximal.multiply(rotVecMat3(elbow.normalize(), axial));
        }
        const transfer = rotVecMat3(segment.normalize(), twistRad * share + axial * 0.5);
        boneRWorld.set(ua, proximal.multiply(transfer.clone().transpose()));
        boneRWorld.set(twist, transfer.multiply(distal));
      }
    }

    // Match Blender's world yaw about the pelvis, leaving offsets and IK targets in world space.
    if (headingDeg) {
      const yaw = rotAxisMat3("Z", THREE.MathUtils.degToRad(headingDeg % 360));
      boneRWorld.set("pelvis", yaw.multiply(boneRWorld.get("pelvis") ?? IDENTITY_MAT3));
    }

    for (const [boneName, rWorld] of boneRWorld.entries()) {
      if (this.boneInfos.has(boneName)) {
        this.setBoneLocalDelta(boneName, rWorld);
      }
    }
    return boneRWorld;
  }

  private resolveKfPins(motion: MotionDocument, kfIdx: number): Set<FloorPinId> {
    const kf = motion.keyframes[kfIdx];
    const raw = kf.floor_pins !== undefined ? kf.floor_pins : (motion.floor_pins ?? []);
    return new Set<FloorPinId>(raw);
  }

  private parseLegPin(pins: Set<FloorPinId>, side: "L" | "R"): "foot" | "heel" | "shin" | null {
    for (const kind of ["foot", "heel", "shin"] as const) {
      if (pins.has(`${kind}_${side}` as FloorPinId)) return kind;
    }
    return null;
  }

  private static readonly APPARATUS_DEFAULTS: Record<
    ApparatusKind,
    { size: [number, number, number]; pos: [number, number, number] }
  > = {
    bench: { size: [0.32, 1.15, 0.45], pos: [0, 0, 0] },
    box: { size: [0.55, 0.55, 0.4], pos: [0, 0, 0] },
    wall: { size: [1.8, 0.08, 2.3], pos: [0, 0, 0] },
    bar: { size: [1.3, 0.032, 0.032], pos: [0, -0.05, 2.18] },
    slant_board: { size: [0.46, 0.4, 0.16], pos: [0, 0, 0] },
    yoga_block: { size: [0.23, 0.15, 0.09], pos: [0, 0, 0] },
    stability_ball: { size: [0.6, 0.6, 0.6], pos: [0, 0, 0] },
    balance_dome: { size: [0.62, 0.62, 0.23], pos: [0, 0, 0] },
    foam_roller: { size: [0.45, 0.12, 0.12], pos: [0, 0, 0] },
    balance_platform: { size: [0.62, 0.62, 0.23], pos: [0, 0, 0] },
    pole: { size: [0.028, 0.028, 1.5], pos: [0, -0.35, 0] },
  };

  private resolveApparatusMap(motion: MotionDocument): Map<string, ResolvedApparatus> {
    const out = new Map<string, ResolvedApparatus>();
    for (const item of motion.apparatus ?? []) {
      const kind = item.kind;
      const defs = RigSolver.APPARATUS_DEFAULTS[kind];
      const posArr = item.position_m ?? defs.pos;
      const szArr = item.size_m ?? defs.size;
      const pos = new THREE.Vector3(posArr[0], posArr[1], posArr[2]);
      const size = new THREE.Vector3(szArr[0], szArr[1], szArr[2]);
      const yawRad = THREE.MathUtils.degToRad(item.yaw_deg ?? 0);
      const slopeDeg = item.slope_deg ?? 20;
      const rYaw = rotAxisMat3("Z", yawRad);
      const axX = new THREE.Vector3(1, 0, 0).applyMatrix3(rYaw).normalize();
      const axY = new THREE.Vector3(0, 1, 0).applyMatrix3(rYaw).normalize();
      const axZ = new THREE.Vector3(0, 0, 1);

      let origin: THREE.Vector3;
      let u: THREE.Vector3;
      let v: THREE.Vector3;
      let n: THREE.Vector3;
      let halfU: number;
      let halfV: number;
      let radius = 0;

      if (kind === "slant_board") {
        const theta = THREE.MathUtils.degToRad(slopeDeg);
        const rise = size.y * Math.tan(theta);
        const lip = Math.max(0.008, size.z - rise);
        origin = pos.clone().add(new THREE.Vector3(0, 0, lip + 0.5 * rise));
        const rSurf = rYaw.clone().multiply(rotAxisMat3("X", theta));
        u = new THREE.Vector3(1, 0, 0).applyMatrix3(rSurf).normalize();
        v = new THREE.Vector3(0, 1, 0).applyMatrix3(rSurf).normalize();
        n = new THREE.Vector3(0, 0, 1).applyMatrix3(rSurf).normalize();
        halfU = 0.5 * size.x;
        halfV = (0.5 * size.y) / Math.max(1e-4, Math.cos(theta));
      } else if (kind === "wall") {
        origin = pos.clone().add(new THREE.Vector3(0, -0.5 * size.y, 0).applyMatrix3(rYaw));
        u = axX;
        v = axZ;
        n = axY.clone().negate().normalize();
        halfU = 0.5 * size.x;
        halfV = size.z;
      } else if (kind === "bar") {
        origin = pos.clone();
        u = axX;
        v = axY;
        n = axZ;
        halfU = 0.5 * size.x;
        halfV = 0.5 * size.y;
        radius = 0.5 * size.y;
      } else if (kind === "pole") {
        origin = pos.clone();
        u = axX;
        v = axY;
        n = axZ;
        halfU = 0.5 * size.x;
        halfV = 0.5 * size.y;
        radius = 0.5 * Math.max(size.x, size.y);
      } else {
        origin = pos.clone().add(new THREE.Vector3(0, 0, size.z));
        u = axX;
        v = axY;
        n = axZ;
        halfU = 0.5 * size.x;
        halfV = 0.5 * size.y;
      }

      out.set(item.id, { id: item.id, kind, pos, size, origin, u, v, n, halfU, halfV, radius });
    }
    return out;
  }

  private defaultSurfaceContact(effector: SurfacePinEffector, app: ResolvedApparatus): SurfacePinContact {
    if (effector === "sit_bones") return "sit";
    if (effector.startsWith("heel_")) return "heel";
    if (effector.startsWith("shin_")) return "shin";
    if (effector.startsWith("elbow_")) return "elbow";
    if (effector.startsWith("hand_")) return app.kind === "bar" || app.kind === "pole" ? "grip" : "palm";
    if (app.kind === "bench" && app.pos.y > 0.15) return "instep";
    return "sole";
  }

  private resolveKfSurfacePins(
    motion: MotionDocument,
    kfIdx: number,
    appMap: Map<string, ResolvedApparatus>
  ): Record<string, ResolvedSurfacePin> {
    const kf = motion.keyframes[kfIdx];
    const raw = kf?.surface_pins !== undefined ? kf.surface_pins : (motion.surface_pins ?? []);
    const out: Record<string, ResolvedSurfacePin> = {};
    for (const entry of raw) {
      const app = appMap.get(entry.surface);
      if (!app) continue;
      const hasOffset = entry.offset_m !== undefined;
      const offArr = entry.offset_m ?? [0, 0, 0];
      const offsetM = new THREE.Vector3(offArr[0], offArr[1], offArr[2]);
      const offsetKey = hasOffset
        ? `${offsetM.x.toFixed(5)},${offsetM.y.toFixed(5)},${offsetM.z.toFixed(5)}`
        : null;
      out[entry.effector] = {
        effector: entry.effector,
        surface: entry.surface,
        kind: app.kind,
        contact: entry.contact ?? this.defaultSurfaceContact(entry.effector, app),
        hasOffset,
        offsetM,
        offsetKey,
        weight: entry.weight ?? 1.0,
      };
    }
    return out;
  }

  private apparatusSurfacePoint(
    app: ResolvedApparatus,
    fkPt: THREE.Vector3,
    hasOffset: boolean,
    off: THREE.Vector3
  ): THREE.Vector3 {
    const { origin, u, v, n, kind, halfU, halfV } = app;
    if (hasOffset) {
      return origin.clone().addScaledVector(u, off.x).addScaledVector(v, off.y).addScaledVector(n, off.z);
    }
    let projPt: THREE.Vector3;
    if (kind === "slant_board" && Math.abs(n.z) > 0.2) {
      const zPlane = origin.z - ((fkPt.x - origin.x) * n.x + (fkPt.y - origin.y) * n.y) / n.z;
      projPt = new THREE.Vector3(fkPt.x, fkPt.y, zPlane);
    } else {
      projPt = fkPt;
    }
    const d = projPt.clone().sub(origin);
    const padU = Math.min(0.04, 0.25 * halfU);
    const cu = Math.max(-(halfU - padU), Math.min(halfU - padU, d.dot(u)));
    let cv: number;
    if (kind === "wall") {
      const padV = Math.min(0.04, 0.25 * halfV);
      cv = Math.max(padV, Math.min(halfV - padV, d.dot(v)));
    } else if (kind === "bar") {
      cv = 0;
    } else if (kind === "pole") {
      const cz = Math.max(0.15, Math.min(app.size.z, d.dot(n)));
      return origin.clone().addScaledVector(n, cz);
    } else {
      const padV = Math.min(0.04, 0.25 * halfV);
      cv = Math.max(-(halfV - padV), Math.min(halfV - padV, d.dot(v)));
    }
    return origin.clone().addScaledVector(u, cu).addScaledVector(v, cv);
  }

  private capturePinKeyframes(motion: MotionDocument): KfPinAnchor[] | null {
    const kfs = motion.keyframes;
    const appMap = this.resolveApparatusMap(motion);
    const pinSets = kfs.map((_, i) => this.resolveKfPins(motion, i));
    const surfSets = kfs.map((_, i) => this.resolveKfSurfacePins(motion, i, appMap));
    if (!pinSets.some((s) => s.size > 0) && !surfSets.some((s) => Object.keys(s).length > 0)) return null;

    const dofsSpec = this.schema.dofs;
    const pelvisInfo = this.boneInfos.get("pelvis")!;
    const screwCfg = this.schema.biomechanics?.screw_home ?? {};
    const unlockRangeDeg = Number(screwCfg.unlock_range_deg ?? 30);
    const openChainInternalDeg = Number(screwCfg.open_chain_internal_deg ?? 8);
    const anchorsList: KfPinAnchor[] = [];

    const activeSurfLeg = (
      surfs: Record<string, ResolvedSurfacePin>,
      side: "L" | "R"
    ): { kind: "foot" | "heel" | "shin" | "instep"; spec: ResolvedSurfacePin } | null => {
      for (const kind of ["foot", "heel", "shin"] as const) {
        const sp = surfs[`${kind}_${side}`];
        if (sp && sp.weight > 1e-5) {
          return { kind: kind === "foot" && sp.contact === "instep" ? "instep" : kind, spec: sp };
        }
      }
      return null;
    };

    for (let kIdx = 0; kIdx < kfs.length; kIdx++) {
      const kf = kfs[kIdx];
      const pins = pinSets[kIdx];
      const surfs = surfSets[kIdx];
      const expanded = this.motionDofs(motion, kf);
      const microVals: Record<string, number> = { ...expanded.microDofs };
      this.applyCoupledRhythms(microVals, new Set(Object.keys(microVals)));
      const openTibRad: Record<"L" | "R", number> = { L: 0, R: 0 };

      const legSources: Partial<
        Record<
          "L" | "R",
          {
            surface: string;
            kind: "foot" | "heel" | "shin" | "instep";
            weight: number;
            offsetKey: string | null;
            spec: ResolvedSurfacePin | null;
          }
        >
      > = {};
      const legKinds: Record<"L" | "R", "foot" | "heel" | "shin" | "instep" | null> = { L: null, R: null };
      for (const side of ["L", "R"] as const) {
        const flKind = this.parseLegPin(pins, side);
        if (flKind) {
          legKinds[side] = flKind;
          legSources[side] = { surface: "floor", kind: flKind, weight: 1, offsetKey: null, spec: null };
        } else {
          const sf = activeSurfLeg(surfs, side);
          if (sf) {
            legKinds[side] = sf.kind;
            legSources[side] = {
              surface: sf.spec.surface,
              kind: sf.kind,
              weight: sf.spec.weight,
              offsetKey: sf.spec.offsetKey,
              spec: sf.spec,
            };
          }
        }
      }

      for (const side of ["L", "R"] as const) {
        if (legKinds[side] !== "foot") {
          const tibName = `tibial_external_rotation_${side}`;
          if (!expanded.explicitMicroKeys.has(tibName)) {
            const wUnlock = smoothstep((microVals[`knee_flexion_${side}`] ?? 0) / Math.max(1e-5, unlockRangeDeg));
            const tibSpec = dofsSpec[tibName];
            const val = (microVals[tibName] ?? 0) - openChainInternalDeg * wUnlock;
            microVals[tibName] = Math.max(tibSpec.min_deg, Math.min(tibSpec.max_deg, val));
          }
          openTibRad[side] = THREE.MathUtils.degToRad(microVals[tibName] ?? 0);
        }
      }
      const boneRWorld = this.applyClinicalFkDofs(microVals, kf.heading_deg ?? 0, expanded.ikDofs);
      this.applyShapeWeights(kf.shape_weights);
      const pelvisWorldRot = boneRWorld.get("pelvis") ?? IDENTITY_MAT3;

      const poRaw = kf.pelvis_offset_m ?? [0, 0, 0];
      const poff = new THREE.Vector3(poRaw[0], poRaw[1], poRaw[2]);
      this.setPoseLocLocal("pelvis", poff.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
      this.root.updateMatrixWorld(true);

      const sitSp = surfs.sit_bones;
      let sitBones = false;
      let sitTargetZ = 0;
      let sitSurface = "floor";
      if (pins.has("sit_bones")) {
        sitBones = true;
      } else if (sitSp && sitSp.weight > 1e-5) {
        sitBones = true;
        sitSurface = sitSp.surface;
        sitTargetZ = appMap.get(sitSp.surface)!.origin.z + sitSp.offsetM.z;
      }

      const prev = kIdx > 0 ? anchorsList[kIdx - 1] : null;

      if (sitBones) {
        this.applyPoseSpaceCorrectives(microVals, boneRWorld);
        const sitMinZ = this.computeMinZ(this.sitVertIdxs);
        poff.z += sitTargetZ - sitMinZ;
        this.setPoseLocLocal("pelvis", poff.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
        this.root.updateMatrixWorld(true);
      } else {
        const prevDeltas: THREE.Vector3[] = [];
        const newZs: number[] = [];
        for (const side of ["L", "R"] as const) {
          const lsrc = legSources[side];
          if (!lsrc || lsrc.kind === "instep") continue;
          const kind = lsrc.kind;
          const prevLeg = prev?.legs[side];
          if (
            prevLeg &&
            (prevLeg.surface ?? "floor") === lsrc.surface &&
            prevLeg.kind === kind &&
            (prevLeg.offsetKey ?? null) === lsrc.offsetKey
          ) {
            if (kind === "shin" && prevLeg.knee) {
              prevDeltas.push(prevLeg.knee.clone().sub(this.getBoneHeadBl(`shin_${side}`)));
            } else {
              prevDeltas.push(prevLeg.ankle.clone().sub(this.getBoneHeadBl(`hindfoot_${side}`)));
            }
          } else {
            let surfZ = 0;
            if (lsrc.surface !== "floor" && lsrc.spec) {
              const app = appMap.get(lsrc.surface)!;
              const refPt = this.getBoneHeadBl(kind === "shin" ? `shin_${side}` : `hindfoot_${side}`);
              surfZ = this.apparatusSurfacePoint(app, refPt, lsrc.spec.hasOffset, lsrc.spec.offsetM).z;
            }
            if (kind === "foot") {
              const restAnkZ = this.boneInfos.get(`hindfoot_${side}`)!.restHeadBl.z;
              newZs.push(surfZ + restAnkZ - this.getBoneHeadBl(`hindfoot_${side}`).z);
            } else if (kind === "heel") {
              newZs.push(surfZ - this.computeMinZ(side === "L" ? this.heelVertIdxsL : this.heelVertIdxsR));
            } else {
              const kz = this.computeMinZ(side === "L" ? this.shinKneeVertIdxsL : this.shinKneeVertIdxsR);
              const az = this.computeMinZ(side === "L" ? this.shinAnkleVertIdxsL : this.shinAnkleVertIdxsR);
              newZs.push(surfZ - Math.min(kz, az));
            }
          }
        }
        if (prevDeltas.length > 0) {
          const avgD = prevDeltas.reduce((acc, d) => acc.add(d), new THREE.Vector3()).divideScalar(prevDeltas.length);
          poff.x += avgD.x;
          poff.y += avgD.y;
          poff.z += Math.min(...prevDeltas.map((d) => d.z));
        } else if (newZs.length > 0) {
          poff.z += Math.min(...newZs);
        } else {
          const handZs: number[] = [];
          for (const side of ["L", "R"] as const) {
            if (pins.has(`hand_${side}` as FloorPinId)) {
              handZs.push(-this.computeMinZ(side === "L" ? this.handVertIdxsL : this.handVertIdxsR));
            }
          }
          if (handZs.length > 0) poff.z += Math.min(...handZs);
        }
        this.setPoseLocLocal("pelvis", poff.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
        this.root.updateMatrixWorld(true);
      }

      const legs: Partial<Record<"L" | "R", LegPinAnchor>> = {};
      for (const side of ["L", "R"] as const) {
        const lsrc = legSources[side];
        if (!lsrc) continue;
        const kind = lsrc.kind;
        const srcSurf = lsrc.surface;
        const prevLeg = prev?.legs[side];
        if (
          prevLeg &&
          (prevLeg.surface ?? "floor") === srcSurf &&
          prevLeg.kind === kind &&
          (prevLeg.offsetKey ?? null) === lsrc.offsetKey
        ) {
          legs[side] = {
            kind: prevLeg.kind,
            surface: prevLeg.surface,
            ankle: prevLeg.ankle.clone(),
            knee: prevLeg.knee?.clone(),
            fwd: prevLeg.fwd?.clone(),
            normal: prevLeg.normal?.clone(),
            surfPt: prevLeg.surfPt?.clone(),
            backDir: prevLeg.backDir?.clone(),
            weight: lsrc.weight,
            offsetKey: prevLeg.offsetKey,
          };
          continue;
        }

        if (srcSurf === "floor") {
          if (kind === "foot") {
            const hfHead = this.getBoneHeadBl(`hindfoot_${side}`);
            const ffTail = this.getBoneTailBl(`forefoot_${side}`);
            const fwd = new THREE.Vector3(ffTail.x - hfHead.x, ffTail.y - hfHead.y, 0);
            if (fwd.length() < 1e-5) fwd.set(0, -1, 0);
            else fwd.normalize();
            const restAnkZ = this.boneInfos.get(`hindfoot_${side}`)!.restHeadBl.z;
            legs[side] = {
              kind: "foot",
              surface: "floor",
              ankle: new THREE.Vector3(hfHead.x, hfHead.y, restAnkZ),
              fwd,
              weight: 1,
              offsetKey: null,
            };
          } else if (kind === "heel") {
            const hfHead = this.getBoneHeadBl(`hindfoot_${side}`);
            const hMin = this.computeMinZ(side === "L" ? this.heelVertIdxsL : this.heelVertIdxsR);
            legs[side] = {
              kind: "heel",
              surface: "floor",
              ankle: new THREE.Vector3(hfHead.x, hfHead.y, Math.max(0.035, hfHead.z - hMin)),
              weight: 1,
              offsetKey: null,
            };
          } else {
            const thighInfo = this.boneInfos.get(`thigh_${side}`)!;
            const ttInfo = this.boneInfos.get(`thigh_twist_${side}`)!;
            const shinInfo = this.boneInfos.get(`shin_${side}`)!;
            const hipPos = this.getBoneHeadBl(`thigh_${side}`);
            const kneePt = this.getBoneHeadBl(`shin_${side}`);
            const anklePt = this.getBoneTailBl(`shin_${side}`);
            const l1 = ttInfo.restTailBl.distanceTo(thighInfo.restHeadBl);
            const l2 = shinInfo.restTailBl.distanceTo(shinInfo.restHeadBl);

            const kXY = new THREE.Vector3(kneePt.x - hipPos.x, kneePt.y - hipPos.y, 0);
            if (kXY.length() < 1e-5) kXY.set(0, -1, 0);
            else kXY.normalize();
            const sXY = new THREE.Vector3(anklePt.x - kneePt.x, anklePt.y - kneePt.y, 0);
            if (sXY.length() < 1e-5) sXY.set(0, 1, 0);
            else sXY.normalize();

            const snapFk = this.snapBoneQuats(this.legBoneNames(side));
            const dzF0 = Math.max(-(l1 - 0.002), Math.min(l1 - 0.002, 0.055 - hipPos.z));
            const rF0 = Math.sqrt(Math.max(0, l1 * l1 - dzF0 * dzF0));
            const kNom = new THREE.Vector3(hipPos.x + kXY.x * rF0, hipPos.y + kXY.y * rF0, hipPos.z + dzF0);
            const dzS0 = Math.max(-(l2 - 0.002), Math.min(l2 - 0.002, 0.050 - kNom.z));
            const rS0 = Math.sqrt(Math.max(0, l2 * l2 - dzS0 * dzS0));
            const aNom = new THREE.Vector3(kNom.x + sXY.x * rS0, kNom.y + sXY.y * rS0, kNom.z + dzS0);
            this.solveShinIK(side, kNom, aNom, pelvisWorldRot, openTibRad[side]);
            this.root.updateMatrixWorld(true);

            const kMin = this.computeMinZ(side === "L" ? this.shinKneeVertIdxsL : this.shinKneeVertIdxsR);
            const aMin = Math.min(
              this.computeMinZ(side === "L" ? this.shinAnkleVertIdxsL : this.shinAnkleVertIdxsR),
              this.computeMinZ(side === "L" ? this.footVertIdxsL : this.footVertIdxsR)
            );
            // A kneeling figure can lower its pelvis to reach a floor anchor.
            // The seated and mixed-support cases also have to respect other pins.
            // Floor pins also describe thin knee pads in existing clips. Keep
            // their fitted clearance, but ignore blocks under the hands.
            const padded = [...appMap.values()].some(app => {
              if (app.kind !== "yoga_block" && app.kind !== "box") return false;
              const offset = kneePt.clone().sub(app.origin);
              return Math.abs(offset.dot(app.u)) <= app.halfU && Math.abs(offset.dot(app.v)) <= app.halfV;
            });
            const upright = !sitBones && !padded && hipPos.z - kneePt.z > l1 / 2 &&
              Object.values(legSources).every(l => l.surface === "floor");
            const kneeling = upright && Object.values(legSources).every(l => l.kind === "shin");
            const kThick = kneeling ? Math.max(0.01, kNom.z - kMin) : Math.max(0.035, 0.055 - kMin);
            const aThick = Math.max(0.035, 0.050 - aMin);
            this.restoreBoneQuats(snapFk);
            this.root.updateMatrixWorld(true);

            const dzFem = Math.max(-(l1 - 0.002), Math.min(l1 - 0.002, kThick - hipPos.z));
            const rFemXY = Math.sqrt(Math.max(0, l1 * l1 - dzFem * dzFem));
            const kneeAnchor = new THREE.Vector3(hipPos.x + kXY.x * rFemXY, hipPos.y + kXY.y * rFemXY, kneeling ? kThick : hipPos.z + dzFem);

            const dzShin = Math.max(-(l2 - 0.002), Math.min(l2 - 0.002, aThick - kneeAnchor.z));
            const rShinXY = Math.sqrt(Math.max(0, l2 * l2 - dzShin * dzShin));
            const ankleAnchor = new THREE.Vector3(
              kneeAnchor.x + sXY.x * rShinXY,
              kneeAnchor.y + sXY.y * rShinXY,
              kneeAnchor.z + dzShin
            );
            if (upright && Object.values(legSources).every(l => l.kind !== "heel")) {
              // Lower the hip with the knee so the stance keeps its width.
              // Measure the skin again as the shin tilts, because raising
              // the ankle also swings the foot up.
              // The authored hip can sit too high for the thigh to reach.
              const kneeZ = hipPos.z + dzFem;
              for (let i = 0; i < 4; i++) {
                const lowered = poff.clone();
                lowered.z += kneeAnchor.z - kneeZ;
                this.setPoseLocLocal("pelvis", lowered.applyMatrix3(pelvisInfo.restWorldRotBlInv));
                this.root.updateMatrixWorld(true);
                this.solveShinIK(side, kneeAnchor, ankleAnchor, pelvisWorldRot, openTibRad[side]);
                this.root.updateMatrixWorld(true);
                this.applyPoseSpaceCorrectives(microVals, boneRWorld);
                kneeAnchor.z -= this.computeMinZ(side === "L" ? this.shinKneeVertIdxsL : this.shinKneeVertIdxsR);
                // The toes reach past the ankle, so they move further than it does.
                ankleAnchor.z -= 0.7 * Math.min(
                  this.computeMinZ(side === "L" ? this.shinAnkleVertIdxsL : this.shinAnkleVertIdxsR),
                  this.computeMinZ(side === "L" ? this.footVertIdxsL : this.footVertIdxsR)
                );
              }
              this.setPoseLocLocal("pelvis", poff.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
              this.restoreBoneQuats(snapFk);
              this.root.updateMatrixWorld(true);
            }
            legs[side] = { kind: "shin", surface: "floor", knee: kneeAnchor, ankle: ankleAnchor, weight: 1, offsetKey: null };
          }
        } else {
          const sp = lsrc.spec!;
          const app = appMap.get(srcSurf)!;
          const n = app.n.clone();
          if (kind === "foot") {
            const hfHead = this.getBoneHeadBl(`hindfoot_${side}`);
            const ffTail = this.getBoneTailBl(`forefoot_${side}`);
            const pSurf = this.apparatusSurfacePoint(app, hfHead, sp.hasOffset, sp.offsetM);
            const fwdH = new THREE.Vector3(ffTail.x - hfHead.x, ffTail.y - hfHead.y, 0);
            const fwdProj = fwdH.clone().addScaledVector(n, -fwdH.dot(n));
            const fwd = fwdProj.length() >= 1e-5 ? fwdProj.normalize() : app.v.clone().negate().normalize();
            const restAnkZ = this.boneInfos.get(`hindfoot_${side}`)!.restHeadBl.z;
            legs[side] = {
              kind: "foot",
              surface: srcSurf,
              ankle: pSurf.clone().addScaledVector(n, restAnkZ),
              fwd,
              normal: n,
              surfPt: pSurf,
              weight: sp.weight,
              offsetKey: sp.offsetKey,
            };
          } else if (kind === "instep") {
            const mfHead = this.getBoneHeadBl(`midfoot_${side}`);
            const pSurf = this.apparatusSurfacePoint(app, mfHead, sp.hasOffset, sp.offsetM);
            const hipPos = this.getBoneHeadBl(`thigh_${side}`);
            const bVec = new THREE.Vector3(pSurf.x - hipPos.x, pSurf.y - hipPos.y, 0);
            const bProj = bVec.clone().addScaledVector(n, -bVec.dot(n));
            const backDir = bProj.length() >= 1e-4 ? bProj.normalize() : app.v.clone();
            const snapFk = this.snapBoneQuats(this.legBoneNames(side));
            this.solveInstepIK(side, pSurf.clone().addScaledVector(n, 0.055), backDir, pelvisWorldRot, n, openTibRad[side]);
            this.root.updateMatrixWorld(true);
            const footMinZ = this.computeMinZ(side === "L" ? this.footVertIdxsL : this.footVertIdxsR);
            const ankH = Math.max(0.035, 0.055 - (footMinZ - pSurf.z));
            this.restoreBoneQuats(snapFk);
            this.root.updateMatrixWorld(true);
            legs[side] = {
              kind: "instep",
              surface: srcSurf,
              ankle: pSurf.clone().addScaledVector(n, ankH),
              backDir,
              normal: n,
              surfPt: pSurf,
              weight: sp.weight,
              offsetKey: sp.offsetKey,
            };
          } else if (kind === "heel") {
            const hfHead = this.getBoneHeadBl(`hindfoot_${side}`);
            const pSurf = this.apparatusSurfacePoint(app, hfHead, sp.hasOffset, sp.offsetM);
            const hMin = this.computeMinZ(side === "L" ? this.heelVertIdxsL : this.heelVertIdxsR);
            legs[side] = {
              kind: "heel",
              surface: srcSurf,
              ankle: pSurf.clone().addScaledVector(n, Math.max(0.035, hfHead.z - hMin)),
              weight: sp.weight,
              offsetKey: sp.offsetKey,
            };
          } else {
            const shHead = this.getBoneHeadBl(`shin_${side}`);
            const pSurf = this.apparatusSurfacePoint(app, shHead, sp.hasOffset, sp.offsetM);
            legs[side] = {
              kind: "shin",
              surface: srcSurf,
              knee: new THREE.Vector3(pSurf.x, pSurf.y, pSurf.z + 0.055),
              ankle: new THREE.Vector3(pSurf.x, pSurf.y, pSurf.z + 0.05).addScaledVector(app.v, 0.38),
              weight: sp.weight,
              offsetKey: sp.offsetKey,
            };
          }
        }
      }

      const hands: Partial<Record<"L" | "R", HandPinAnchor>> = {};
      const elbows: Partial<Record<"L" | "R", ElbowPinAnchor>> = {};
      for (const [side, sx] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const sfHand = surfs[`hand_${side}`];
        const hasFlHand = pins.has(`hand_${side}` as FloorPinId);
        const hasSfHand = Boolean(sfHand && sfHand.weight > 1e-5);
        const prevHand = prev?.hands[side];
        if (hasFlHand) {
          if (prevHand && (prevHand.surface ?? "floor") === "floor") {
            hands[side] = {
              ...prevHand,
              wrist: prevHand.wrist.clone(),
              fwd: prevHand.fwd.clone(),
              normal: prevHand.normal?.clone(),
            };
          } else {
            const hPt = this.getBoneHeadBl(`hand_${side}`);
            const { fwd, normal } = this.floorHandAxes(kf, side);
            this.solveArmIK(side, new THREE.Vector3(hPt.x, hPt.y, 0.032), fwd, new THREE.Vector3(sx * 0.12, 1, 0.1).normalize(), normal);
            this.root.updateMatrixWorld(true);
            const minHandZ = this.computeMinZ(side === "L" ? this.handVertIdxsL : this.handVertIdxsR);
            hands[side] = {
              surface: "floor",
              contact: "palm",
              kind: "floor",
              glide: false,
              wrist: new THREE.Vector3(hPt.x, hPt.y, 0.032 - minHandZ),
              fwd,
              normal,
              flattenThumb: true,
              poleMode: "floor",
              weight: 1,
              offsetKey: null,
            };
          }
        } else if (hasSfHand && sfHand) {
          const app = appMap.get(sfHand.surface)!;
          if (
            prevHand &&
            prevHand.surface === sfHand.surface &&
            prevHand.contact === sfHand.contact &&
            !prevHand.glide &&
            (prevHand.offsetKey ?? null) === sfHand.offsetKey
          ) {
            hands[side] = {
              ...prevHand,
              wrist: prevHand.wrist.clone(),
              fwd: prevHand.fwd.clone(),
              normal: prevHand.normal?.clone(),
              gripPt: prevHand.gripPt?.clone(),
              surfPt: prevHand.surfPt?.clone(),
              weight: sfHand.weight,
            };
          } else if (app.kind === "pole" && sfHand.contact === "grip") {
            const poleR = app.radius;
            const handInfo = this.boneInfos.get(`hand_${side}`)!;
            const midInfo = this.boneInfos.get(`middle_01_${side}`)!;
            const pPalmFk = this.getBoneHeadBl(`hand_${side}`).multiplyScalar(0.6).addScaledVector(this.getBoneHeadBl(`middle_01_${side}`), 0.4);
            const gripPt = this.apparatusSurfacePoint(app, pPalmFk, sfHand.hasOffset, sfHand.offsetM);
            const handFwd = app.v.clone().negate().normalize();
            const palmNrm = app.u.clone().multiplyScalar(sx).normalize();
            const palmDist = 0.4 * midInfo.restHeadBl.distanceTo(handInfo.restHeadBl);
            const wrist = gripPt
              .clone()
              .addScaledVector(palmNrm, poleR + 0.014)
              .addScaledVector(handFwd, -palmDist);
            hands[side] = {
              surface: sfHand.surface,
              contact: sfHand.contact,
              kind: app.kind,
              glide: false,
              wrist,
              gripPt,
              fwd: handFwd,
              normal: palmNrm,
              flattenThumb: false,
              poleMode: "fk",
              weight: sfHand.weight,
              offsetKey: sfHand.offsetKey,
            };
          } else if (app.kind === "bar" && sfHand.contact === "palm") {
            // Support on top of a bar, as on dip or push-up handles. The hand presses
            // down and the fingers wrap over the bar's local -Y side, so yaw turns the grip.
            const over = app.v.clone().negate();
            const handInfo = this.boneInfos.get(`hand_${side}`)!;
            const midInfo = this.boneInfos.get(`middle_01_${side}`)!;
            const pPalmFk = this.getBoneHeadBl(`hand_${side}`).multiplyScalar(0.6).addScaledVector(this.getBoneHeadBl(`middle_01_${side}`), 0.4);
            const gripPt = this.apparatusSurfacePoint(app, pPalmFk, sfHand.hasOffset, sfHand.offsetM);
            const handFwd = over.clone().multiplyScalar(SUPPORT_GRIP_COS).addScaledVector(app.n, -SUPPORT_GRIP_SIN).normalize();
            const palmNrm = app.n.clone().multiplyScalar(SUPPORT_GRIP_COS).addScaledVector(over, SUPPORT_GRIP_SIN).normalize();
            const palmDist = 0.4 * midInfo.restHeadBl.distanceTo(handInfo.restHeadBl);
            const wrist = gripPt
              .clone()
              .addScaledVector(palmNrm, app.radius + 0.014)
              .addScaledVector(handFwd, -palmDist);
            hands[side] = {
              surface: sfHand.surface,
              contact: sfHand.contact,
              kind: app.kind,
              glide: false,
              wrist,
              gripPt,
              fwd: handFwd,
              normal: palmNrm,
              flattenThumb: false,
              poleMode: "fk",
              weight: sfHand.weight,
              offsetKey: sfHand.offsetKey,
            };
          } else if (app.kind === "bar" || (sfHand.contact === "grip" && app.kind !== "pole")) {
            const barBack = app.v;
            const barUp = app.n;
            const barR = app.radius;
            const handInfo = this.boneInfos.get(`hand_${side}`)!;
            const midInfo = this.boneInfos.get(`middle_01_${side}`)!;
            const pPalmFk = this.getBoneHeadBl(`hand_${side}`).multiplyScalar(0.6).addScaledVector(this.getBoneHeadBl(`middle_01_${side}`), 0.4);
            const gripPt = this.apparatusSurfacePoint(app, pPalmFk, sfHand.hasOffset, sfHand.offsetM);
            const handFwd = barBack.clone().multiplyScalar(-0.25).addScaledVector(barUp, 0.968).normalize();
            const palmNrm = barBack.clone().multiplyScalar(0.968).addScaledVector(barUp, 0.25).normalize();
            const palmDist = 0.4 * midInfo.restHeadBl.distanceTo(handInfo.restHeadBl);
            const wrist = gripPt
              .clone()
              .addScaledVector(palmNrm, barR + 0.014)
              .addScaledVector(handFwd, -palmDist);
            hands[side] = {
              surface: sfHand.surface,
              contact: sfHand.contact,
              kind: app.kind,
              glide: false,
              wrist,
              gripPt,
              fwd: handFwd,
              normal: palmNrm,
              flattenThumb: false,
              poleMode: "fk_bar",
              weight: sfHand.weight,
              offsetKey: sfHand.offsetKey,
            };
          } else if (app.kind === "wall") {
            if (!sfHand.hasOffset) {
              hands[side] = {
                surface: sfHand.surface,
                contact: sfHand.contact,
                kind: "wall",
                glide: true,
                origin: app.origin.clone(),
                normal: app.n.clone(),
                u: app.u.clone(),
                v: app.v.clone(),
                wrist: new THREE.Vector3(),
                fwd: app.v.clone(),
                weight: sfHand.weight,
              };
            } else {
              const handInfo = this.boneInfos.get(`hand_${side}`)!;
              const midInfo = this.boneInfos.get(`middle_01_${side}`)!;
              const pSurf = this.apparatusSurfacePoint(app, this.getBoneHeadBl(`hand_${side}`), true, sfHand.offsetM);
              const palmDist = 0.4 * midInfo.restHeadBl.distanceTo(handInfo.restHeadBl);
              const handFwd = app.v.clone();
              const palmNrm = app.n.clone();
              const wrist = pSurf
                .clone()
                .addScaledVector(palmNrm, 0.022)
                .addScaledVector(handFwd, -palmDist);
              hands[side] = {
                surface: sfHand.surface,
                contact: sfHand.contact,
                kind: "wall",
                glide: false,
                wrist,
                surfPt: pSurf,
                fwd: handFwd,
                normal: palmNrm,
                flattenThumb: true,
                poleMode: "fk",
                weight: sfHand.weight,
                offsetKey: sfHand.offsetKey,
              };
            }
          } else {
            const hPt = this.getBoneHeadBl(`hand_${side}`);
            const pSurf = this.apparatusSurfacePoint(app, hPt, sfHand.hasOffset, sfHand.offsetM);
            const n = app.n.clone();
            const fwdBase = new THREE.Vector3(sx * 0.08, -0.997, 0);
            const fwd = fwdBase.clone().addScaledVector(n, -fwdBase.dot(n)).normalize();
            this.solveArmIK(
              side,
              pSurf.clone().addScaledVector(n, 0.032),
              fwd,
              new THREE.Vector3(sx * 0.12, 1, 0.1).normalize(),
              n,
              true
            );
            this.root.updateMatrixWorld(true);
            const minHz = this.computeMinZ(side === "L" ? this.handVertIdxsL : this.handVertIdxsR);
            const handH = 0.032 - (minHz - pSurf.z);
            hands[side] = {
              surface: sfHand.surface,
              contact: sfHand.contact,
              kind: app.kind,
              glide: false,
              wrist: pSurf.clone().addScaledVector(n, handH),
              surfPt: pSurf,
              fwd,
              normal: n,
              flattenThumb: true,
              poleMode: "floor",
              weight: sfHand.weight,
              offsetKey: sfHand.offsetKey,
            };
          }
        }

        const sfElb = surfs[`elbow_${side}`];
        if (sfElb && sfElb.weight > 1e-5) {
          const app = appMap.get(sfElb.surface)!;
          const prevElb = prev?.elbows?.[side];
          if (
            prevElb &&
            prevElb.surface === sfElb.surface &&
            !prevElb.glide &&
            prevElb.offsetKey === sfElb.offsetKey
          ) {
            elbows[side] = {
              ...prevElb,
              origin: prevElb.origin?.clone(),
              normal: prevElb.normal?.clone(),
              target: prevElb.target?.clone(),
              surfPt: prevElb.surfPt?.clone(),
              weight: sfElb.weight,
            };
          } else if (app.kind === "wall" && !sfElb.hasOffset) {
            elbows[side] = {
              surface: sfElb.surface,
              kind: "wall",
              glide: true,
              origin: app.origin.clone(),
              normal: app.n.clone(),
              weight: sfElb.weight,
              offsetKey: null,
            };
          } else {
            const ePt = this.getBoneHeadBl(`forearm_${side}`);
            const pSurf = this.apparatusSurfacePoint(app, ePt, sfElb.hasOffset, sfElb.offsetM);
            elbows[side] = {
              surface: sfElb.surface,
              kind: app.kind,
              glide: false,
              target: pSurf.clone().addScaledVector(app.n, 0.032),
              normal: app.n.clone(),
              surfPt: pSurf,
              weight: sfElb.weight,
              offsetKey: sfElb.offsetKey,
            };
          }
        }
      }

      // Keep the same contact model through a hold at the top of a rise.
      const seatedShins = pins.has("shin_L") && pins.has("shin_R") &&
        (pins.has("sit_bones") || Boolean(prev?.seatedShins));
      anchorsList.push({ pins, sitBones, seatedShins, sitTargetZ, sitSurface, legs, hands, elbows });
    }
    return anchorsList;
  }

  private computePinPelvisShift(
    anchor: KfPinAnchor,
    pelvisExtraWorld: THREE.Vector3,
    sitMinZ: number | null
  ): THREE.Vector3 {
    const shift = pelvisExtraWorld.clone();
    if (anchor.sitBones) {
      if (sitMinZ !== null) shift.z += (anchor.sitTargetZ ?? 0) - sitMinZ;
      return shift;
    }

    const wbSides = (["L", "R"] as const).filter((s) => {
      const l = anchor.legs[s];
      return Boolean(l && l.kind !== "instep");
    });
    if (wbSides.length > 0) {
      const avgD = new THREE.Vector3();
      let minDz = Infinity;
      for (const side of wbSides) {
        const leg = anchor.legs[side]!;
        const cur = leg.kind === "shin" ? this.getBoneHeadBl(`shin_${side}`) : this.getBoneHeadBl(`hindfoot_${side}`);
        const tgt = leg.kind === "shin" ? leg.knee! : leg.ankle;
        const d = tgt.clone().sub(cur);
        avgD.add(d);
        if (d.z < minDz) minDz = d.z;
      }
      avgD.divideScalar(wbSides.length);
      shift.x += avgD.x;
      shift.y += avgD.y;
      shift.z += minDz;
      const shiftDelta = shift.clone().sub(pelvisExtraWorld);
      for (const side of wbSides) {
        const leg = anchor.legs[side]!;
        if (leg.kind !== "shin" || !leg.knee) continue;
        const thighInfo = this.boneInfos.get(`thigh_${side}`)!;
        const ttInfo = this.boneInfos.get(`thigh_twist_${side}`)!;
        const l1 = ttInfo.restTailBl.distanceTo(thighInfo.restHeadBl);
        const hipCur = this.getBoneHeadBl(`thigh_${side}`);
        const hipShiftedX = hipCur.x + shiftDelta.x;
        const hipShiftedY = hipCur.y + shiftDelta.y;
        const hipShiftedZ = hipCur.z + shiftDelta.z;
        const dXY = Math.hypot(leg.knee.x - hipShiftedX, leg.knee.y - hipShiftedY);
        if (dXY < l1 - 0.004) {
          const maxDz = Math.sqrt(Math.max(0, (l1 - 0.003) ** 2 - dXY * dXY));
          const maxHipZ = leg.knee.z + maxDz;
          if (hipShiftedZ > maxHipZ) {
            const drop = hipShiftedZ - maxHipZ;
            shift.z -= drop;
            shiftDelta.z -= drop;
          }
        }
      }
      return shift;
    }

    const handSides = (["L", "R"] as const).filter((s) => {
      const h = anchor.hands[s];
      return Boolean(h && !h.glide);
    });
    if (handSides.length > 0) {
      const avgD = new THREE.Vector3();
      let minDz = Infinity;
      for (const side of handSides) {
        const cur = this.getBoneHeadBl(`hand_${side}`);
        const d = anchor.hands[side]!.wrist.clone().sub(cur);
        avgD.add(d);
        if (d.z < minDz) minDz = d.z;
      }
      avgD.divideScalar(handSides.length);
      shift.x += avgD.x;
      shift.y += avgD.y;
      shift.z += minDz;
    }
    return shift;
  }

  private solvePinLeg(
    side: "L" | "R",
    leg: LegPinAnchor,
    pelvisWorldRot: THREE.Matrix3,
    microVals: Record<string, number>,
    ikVals: Record<string, number>,
    boneRWorld: Map<string, THREE.Matrix3>,
    closedFemTwistRad: number,
    closedTibRad: number,
    openTibRad: number
  ): number {
    const weight = leg.weight ?? 1.0;
    if (weight <= 1e-5) return 0;
    const needBlend = weight < 1.0 - 1e-5;
    const bnames = needBlend ? this.legBoneNames(side) : [];
    const snapFk = needBlend ? this.snapBoneQuats(bnames) : null;

    const nDir = leg.normal ? leg.normal.clone().normalize() : new THREE.Vector3(0, 0, 1);
    let stretch = 0;

    if (leg.kind === "foot") {
      const fcg = this.schema.biomechanics?.foot_contact_geometry ?? {};
      const heelOffsetY = Number(fcg.heel_offset_y ?? 0.053);
      const ballOffsetY = Number(fcg.ball_offset_y ?? -0.127);
      const soleZ = Number(fcg.sole_z ?? 0);
      const ankle0 = leg.ankle;
      const fwd = leg.fwd ?? new THREE.Vector3(0, -1, 0);
      const footLeft = nDir.clone().cross(fwd).normalize();
      const pivotBase = leg.surfPt ? leg.surfPt.clone() : new THREE.Vector3(ankle0.x, ankle0.y, soleZ);
      const rollDeg = Number(ikVals[`foot_roll_${side}`] ?? 0);
      const archDeg = Math.max(0, Number(microVals[`midfoot_arch_flexion_${side}`] ?? 0));
      let rRoll = IDENTITY_MAT3.clone();
      let ankleTarget = ankle0.clone();
      let ffCancel = 0;
      if (rollDeg > 1e-4) {
        const pivot = pivotBase.clone().addScaledVector(fwd, -ballOffsetY);
        rRoll = rotVecMat3(footLeft, THREE.MathUtils.degToRad(rollDeg));
        ankleTarget = pivot.clone().add(ankle0.clone().sub(pivot).applyMatrix3(rRoll));
        ffCancel = rollDeg;
      } else if (rollDeg < -1e-4) {
        const pivot = pivotBase.clone().addScaledVector(fwd, -heelOffsetY);
        rRoll = rotVecMat3(footLeft, THREE.MathUtils.degToRad(rollDeg));
        ankleTarget = pivot.clone().add(ankle0.clone().sub(pivot).applyMatrix3(rRoll));
        ffCancel = 0;
      } else if (archDeg > 1e-4) {
        const archLiftDeg = -0.45 * archDeg;
        const pivot = pivotBase.clone().addScaledVector(fwd, -heelOffsetY);
        rRoll = rotVecMat3(footLeft, THREE.MathUtils.degToRad(archLiftDeg));
        ankleTarget = pivot.clone().add(ankle0.clone().sub(pivot).applyMatrix3(rRoll));
        ffCancel = archLiftDeg;
      }
      stretch = this.solveLegIK(
        side,
        ankleTarget,
        fwd,
        pelvisWorldRot,
        rRoll,
        ffCancel,
        footLeft,
        boneRWorld,
        closedFemTwistRad,
        closedTibRad,
        leg.normal ? nDir : null,
        THREE.MathUtils.degToRad(ikVals[`knee_in_${side}`] ?? 0)
      );
    } else if (leg.kind === "instep") {
      stretch = this.solveInstepIK(
        side,
        leg.ankle,
        leg.backDir ?? new THREE.Vector3(0, 1, 0),
        pelvisWorldRot,
        nDir,
        openTibRad
      );
    } else if (leg.kind === "heel") {
      stretch = this.solveHeelIK(side, leg.ankle, pelvisWorldRot, openTibRad);
    } else {
      stretch = this.solveShinIK(side, leg.knee!, leg.ankle, pelvisWorldRot, openTibRad);
    }

    if (snapFk) {
      const snapIk = this.snapBoneQuats(bnames);
      this.slerpBoneQuats(snapFk, snapIk, weight);
    }
    return stretch;
  }

  private resolveKfSelfPins(motion: MotionDocument, kfIdx: number): Record<string, ResolvedSelfPin> {
    const kf = motion.keyframes[kfIdx];
    const raw = kf?.self_pins !== undefined ? kf.self_pins : (motion.self_pins ?? []);
    const out: Record<string, ResolvedSelfPin> = {};
    for (const entry of raw) {
      out[entry.effector] = {
        effector: entry.effector,
        target: entry.target,
        mode: entry.mode ?? "grab",
        offsetM: new THREE.Vector3(...(entry.offset_m ?? [0, 0, 0])),
        weight: entry.weight ?? 1.0,
      };
    }
    return out;
  }

  private resolveSelfPinLandmark(
    target: SelfPinTarget,
    offsetM: THREE.Vector3
  ): { surfacePt: THREE.Vector3; normal: THREE.Vector3; tangent: THREE.Vector3 } {
    let rMat: THREE.Matrix3;
    let pos: THREE.Vector3;
    let normal: THREE.Vector3;
    let tangent: THREE.Vector3;
    let clearance: number;

    if (target === "hand_L" || target === "hand_R") {
      const side = target.endsWith("_L") ? "L" : "R";
      const sx = side === "L" ? 1 : -1;
      const hHead = this.getBoneHeadBl(target);
      const mHead = this.getBoneHeadBl(`middle_01_${side}`);
      rMat = this.getBoneWorldRotDeltaBl(target);
      pos = hHead.clone().multiplyScalar(0.6).addScaledVector(mHead, 0.4);
      normal = new THREE.Vector3(-sx, 0, 0).applyMatrix3(rMat).normalize();
      tangent = mHead.clone().sub(hHead).normalize();
      clearance = 0.014;
    } else if (target === "forearm_L" || target === "forearm_R") {
      const side = target.endsWith("_L") ? "L" : "R";
      const sx = side === "L" ? 1 : -1;
      const fHead = this.getBoneHeadBl(target);
      const fTail = this.getBoneTailBl(`forearm_twist_${side}`);
      rMat = this.getBoneWorldRotDeltaBl(target);
      pos = fHead.clone().add(fTail).multiplyScalar(0.5);
      normal = new THREE.Vector3(sx, 0, 0).applyMatrix3(rMat).normalize();
      tangent = fTail.clone().sub(fHead).normalize();
      clearance = 0.042;
    } else if (target === "foot_L" || target === "foot_R") {
      const side = target.endsWith("_L") ? "L" : "R";
      const mfHead = this.getBoneHeadBl(`midfoot_${side}`);
      const ffHead = this.getBoneHeadBl(`forefoot_${side}`);
      rMat = this.getBoneWorldRotDeltaBl(`midfoot_${side}`);
      pos = mfHead.clone().add(ffHead).multiplyScalar(0.5);
      normal = new THREE.Vector3(0, 0, 1).applyMatrix3(rMat).normalize();
      tangent = ffHead.clone().sub(mfHead).normalize();
      clearance = 0.032;
    } else if (target === "ankle_L" || target === "ankle_R") {
      const side = target.endsWith("_L") ? "L" : "R";
      const hfHead = this.getBoneHeadBl(`hindfoot_${side}`);
      const shHead = this.getBoneHeadBl(`shin_${side}`);
      const shTail = this.getBoneTailBl(`shin_${side}`);
      rMat = this.getBoneWorldRotDeltaBl(`shin_${side}`);
      pos = hfHead.clone();
      normal = new THREE.Vector3(0, -1, 0).applyMatrix3(rMat).normalize();
      tangent = shTail.clone().sub(shHead).normalize();
      clearance = 0.042;
    } else if (target === "shin_L" || target === "shin_R") {
      const shHead = this.getBoneHeadBl(target);
      const shTail = this.getBoneTailBl(target);
      rMat = this.getBoneWorldRotDeltaBl(target);
      pos = shHead.clone().add(shTail).multiplyScalar(0.5);
      normal = new THREE.Vector3(0, -1, 0).applyMatrix3(rMat).normalize();
      tangent = shTail.clone().sub(shHead).normalize();
      clearance = 0.048;
    } else if (target === "knee_L" || target === "knee_R") {
      const side = target.endsWith("_L") ? "L" : "R";
      const pHead = this.getBoneHeadBl(`patella_${side}`);
      const shHead = this.getBoneHeadBl(`shin_${side}`);
      const shTail = this.getBoneTailBl(`shin_${side}`);
      rMat = this.getBoneWorldRotDeltaBl(`shin_${side}`);
      pos = pHead.clone();
      normal = new THREE.Vector3(0, -1, 0).applyMatrix3(rMat).normalize();
      tangent = shTail.clone().sub(shHead).normalize();
      clearance = 0.028;
    } else if (target === "thigh_L" || target === "thigh_R") {
      const side = target.endsWith("_L") ? "L" : "R";
      const sx = side === "L" ? 1 : -1;
      const ttHead = this.getBoneHeadBl(`thigh_twist_${side}`);
      const ttTail = this.getBoneTailBl(`thigh_twist_${side}`);
      rMat = this.getBoneWorldRotDeltaBl(`thigh_twist_${side}`);
      pos = ttHead.clone().multiplyScalar(0.35).addScaledVector(ttTail, 0.65);
      normal = new THREE.Vector3(sx * 0.7071, -0.7071, 0).applyMatrix3(rMat).normalize();
      tangent = ttTail.clone().sub(ttHead).normalize();
      clearance = 0.072;
    } else if (target === "hip_L" || target === "hip_R") {
      const side = target.endsWith("_L") ? "L" : "R";
      const sx = side === "L" ? 1 : -1;
      const pHead = this.getBoneHeadBl("pelvis");
      rMat = this.getBoneWorldRotDeltaBl("pelvis");
      pos = pHead.clone().add(new THREE.Vector3(sx * 0.145, 0, 0.04).applyMatrix3(rMat));
      normal = new THREE.Vector3(sx, 0, 0).applyMatrix3(rMat).normalize();
      tangent = new THREE.Vector3(0, -1, 0).applyMatrix3(rMat).normalize();
      clearance = 0.015;
    } else if (target === "chest") {
      const tmHead = this.getBoneHeadBl("spine_thoracic_mid");
      const tmTail = this.getBoneTailBl("spine_thoracic_mid");
      rMat = this.getBoneWorldRotDeltaBl("spine_thoracic_mid");
      pos = tmHead.clone().add(tmTail).multiplyScalar(0.5);
      normal = new THREE.Vector3(0, -1, 0).applyMatrix3(rMat).normalize();
      tangent = tmTail.clone().sub(tmHead).normalize();
      clearance = 0.115;
    } else {
      const hdHead = this.getBoneHeadBl("head");
      const hdTail = this.getBoneTailBl("head");
      rMat = this.getBoneWorldRotDeltaBl("head");
      pos = hdHead.clone().add(hdTail).multiplyScalar(0.5);
      normal = new THREE.Vector3(0, 1, 0).applyMatrix3(rMat).normalize();
      tangent = hdTail.clone().sub(hdHead).normalize();
      clearance = 0.095;
    }

    const surfacePt = pos
      .clone()
      .addScaledVector(normal, clearance)
      .add(offsetM.clone().applyMatrix3(rMat));
    return { surfacePt, normal, tangent };
  }

  private solveHandSelfPin(
    side: "L" | "R",
    targetPt: THREE.Vector3,
    targetNrm: THREE.Vector3,
    targetTan: THREE.Vector3,
    mode: SelfPinMode,
    weight: number,
    minBendM = 0.04
  ): { stretch: number } {
    if (weight <= 1e-5) {
      return { stretch: 0 };
    }
    const sx = side === "L" ? 1 : -1;
    const handInfo = this.boneInfos.get(`hand_${side}`)!;
    const midInfo = this.boneInfos.get(`middle_01_${side}`)!;
    const palmDist = 0.4 * midInfo.restHeadBl.distanceTo(handInfo.restHeadBl);
    const palmThick = 0.014;

    const shPos = this.getBoneHeadBl(`upper_arm_${side}`);
    const fkElbow = this.getBoneHeadBl(`forearm_${side}`);
    const mHandFk = this.getBoneWorldRotBl(`hand_${side}`);
    const fkColX = new THREE.Vector3();
    const fkColY = new THREE.Vector3();
    const fkColZ = new THREE.Vector3();
    mHandFk.extractBasis(fkColX, fkColY, fkColZ);

    let handFwd: THREE.Vector3;
    let palmNrm: THREE.Vector3;
    let wristTarget: THREE.Vector3;
    let flattenThumb: boolean;

    if (mode === "touch") {
      handFwd = fkColY.clone().normalize();
      palmNrm = fkColX.clone().multiplyScalar(-sx).normalize();
      wristTarget = targetPt.clone().addScaledVector(handFwd, -palmDist);
      flattenThumb = false;
    } else if (mode === "palm") {
      palmNrm = targetNrm.clone().normalize();
      const approach = targetPt.clone().sub(shPos);
      handFwd = approach.clone().addScaledVector(palmNrm, -approach.dot(palmNrm));
      if (handFwd.length() < 0.05) {
        handFwd.copy(targetTan).addScaledVector(palmNrm, -targetTan.dot(palmNrm));
      }
      if (handFwd.length() < 1e-4) {
        handFwd.set(0, 0, 1).addScaledVector(palmNrm, -palmNrm.z);
      }
      handFwd.normalize();
      wristTarget = targetPt
        .clone()
        .addScaledVector(palmNrm, palmThick)
        .addScaledVector(handFwd, -palmDist);
      flattenThumb = true;
    } else {
      const limbAxis = targetTan.clone().normalize();
      const toShRaw = shPos.clone().sub(targetPt);
      const outToSh = toShRaw.clone().addScaledVector(limbAxis, -toShRaw.dot(limbAxis));
      const nrmPerp = targetNrm.clone().addScaledVector(limbAxis, -targetNrm.dot(limbAxis));
      if (outToSh.length() > 1e-4 && nrmPerp.length() > 1e-4) {
        palmNrm = outToSh.clone().normalize().multiplyScalar(0.5).addScaledVector(nrmPerp.clone().normalize(), 0.5);
        palmNrm = palmNrm.length() > 1e-4 ? palmNrm.normalize() : nrmPerp.normalize();
      } else if (nrmPerp.length() > 1e-4) {
        palmNrm = nrmPerp.normalize();
      } else if (outToSh.length() > 1e-4) {
        palmNrm = outToSh.normalize();
      } else {
        palmNrm = targetNrm.clone().normalize();
      }

      const fkThumb = fkColZ.clone().normalize();
      const shToT = toShRaw.length() > 1e-5 ? toShRaw.clone().normalize() : limbAxis.clone();
      const refHint = fkThumb.multiplyScalar(0.5).addScaledVector(shToT, 0.5);
      const thumbDir = refHint.dot(limbAxis) >= 0 ? limbAxis : limbAxis.clone().negate();
      const colXH = palmNrm.clone().multiplyScalar(-sx);
      handFwd = thumbDir.clone().cross(colXH);
      if (handFwd.length() < 1e-4) handFwd.copy(targetNrm).cross(colXH);
      if (handFwd.length() < 1e-4) handFwd.set(0, -1, 0);
      handFwd.normalize();
      wristTarget = targetPt
        .clone()
        .addScaledVector(palmNrm, palmThick)
        .addScaledVector(handFwd, -palmDist);
      flattenThumb = false;
    }

    const wDelta = wristTarget.clone().sub(shPos);
    const u = wDelta.length() > 1e-5 ? wDelta.normalize() : new THREE.Vector3(0, 0, -1);
    const poleRaw = fkElbow.clone().sub(shPos);
    const poleFk = poleRaw.clone().addScaledVector(u, -poleRaw.dot(u));
    const poleFb = new THREE.Vector3(sx * 0.65, 0.7, -0.3).normalize();
    const poleFbP = poleFb.clone().addScaledVector(u, -poleFb.dot(u));
    let elbowPole: THREE.Vector3;
    if (poleFk.length() >= minBendM) elbowPole = poleFk.normalize();
    else if (poleFbP.length() > 1e-4) elbowPole = poleFbP.normalize();
    else elbowPole = new THREE.Vector3(sx, 0, 0);

    const bnames = flattenThumb ? this.armBoneNames(side) : this.armBoneNames(side).slice(0, 5);
    let stretch: number;
    if (weight >= 1 - 1e-5) {
      stretch = this.solveArmIK(side, wristTarget, handFwd, elbowPole, palmNrm, flattenThumb);
    } else {
      const snapFk = this.snapBoneQuats(bnames);
      stretch = this.solveArmIK(side, wristTarget, handFwd, elbowPole, palmNrm, flattenThumb);
      const snapIk = this.snapBoneQuats(bnames);
      this.slerpBoneQuats(snapFk, snapIk, weight);
    }
    return { stretch };
  }

  private solveElbowSelfPin(side: "L" | "R", targetPt: THREE.Vector3, weight: number): number {
    if (weight <= 1e-5) return 0;
    const bnames = [`upper_arm_${side}`, `upper_arm_twist_${side}`];
    if (weight >= 1 - 1e-5) {
      return this.solveElbowIK(side, targetPt);
    }
    const snapFk = this.snapBoneQuats(bnames);
    const stretch = this.solveElbowIK(side, targetPt);
    const snapIk = this.snapBoneQuats(bnames);
    this.slerpBoneQuats(snapFk, snapIk, weight);
    return stretch;
  }

  private solveSingleSelfPin(
    pin: ResolvedSelfPin,
    armStretch: { L: number; R: number }
  ): { eff: SelfPinEffector; expectedPt: THREE.Vector3; mode: SelfPinMode; weight: number } | null {
    if (pin.weight <= 1e-5) return null;
    const side = pin.effector.endsWith("_L") ? "L" : "R";
    const { surfacePt, normal, tangent } = this.resolveSelfPinLandmark(pin.target, pin.offsetM);
    if (pin.effector.startsWith("elbow_")) {
      armStretch[side] = this.solveElbowSelfPin(side, surfacePt, pin.weight);
      return { eff: pin.effector, expectedPt: surfacePt, mode: "touch", weight: pin.weight };
    }
    const res = this.solveHandSelfPin(side, surfacePt, normal, tangent, pin.mode, pin.weight);
    armStretch[side] = res.stretch;
    return { eff: pin.effector, expectedPt: surfacePt, mode: pin.mode, weight: pin.weight };
  }

  private applySelfPins(
    pinsA: Record<string, ResolvedSelfPin>,
    pinsB: Record<string, ResolvedSelfPin>,
    spanW: number,
    armStretch: { L: number; R: number }
  ): { selfPinErrorM: number; selfPinActive: boolean } {
    if (Object.keys(pinsA).length === 0 && Object.keys(pinsB).length === 0) {
      return { selfPinErrorM: 0, selfPinActive: false };
    }
    const alpha = smoothstep(spanW);
    const singlePins: Record<string, ResolvedSelfPin> = {};
    const dualPins: Array<[SelfPinEffector, ResolvedSelfPin, ResolvedSelfPin]> = [];

    for (const eff of ["elbow_L", "elbow_R", "hand_L", "hand_R"] as const) {
      const pa = pinsA[eff];
      const pb = pinsB[eff];
      if (!pa && !pb) continue;
      if (pa && pb && pa.target === pb.target && pa.mode === pb.mode) {
        const w = pa.weight * (1 - alpha) + pb.weight * alpha;
        if (w > 1e-5) {
          singlePins[eff] = {
            effector: eff,
            target: pa.target,
            mode: pa.mode,
            offsetM: pa.offsetM.clone().lerp(pb.offsetM, alpha),
            weight: w,
          };
        }
      } else if (pa && !pb) {
        const w = pa.weight * (1 - alpha);
        if (w > 1e-5) singlePins[eff] = { ...pa, offsetM: pa.offsetM.clone(), weight: w };
      } else if (pb && !pa) {
        const w = pb.weight * alpha;
        if (w > 1e-5) singlePins[eff] = { ...pb, offsetM: pb.offsetM.clone(), weight: w };
      } else if (pa && pb) {
        dualPins.push([eff, pa, pb]);
      }
    }

    const activeChecks: Array<{
      eff: SelfPinEffector;
      expectedPt: THREE.Vector3;
      mode: SelfPinMode;
      weight: number;
    }> = [];

    if (
      singlePins.hand_L &&
      singlePins.hand_R &&
      singlePins.hand_L.target === "hand_R" &&
      singlePins.hand_R.target === "hand_L"
    ) {
      const pl = singlePins.hand_L;
      const pr = singlePins.hand_R;
      delete singlePins.hand_L;
      delete singlePins.hand_R;

      if (pl.mode === "touch" && pr.mode === "touch") {
        // Two hands on one object: each goes half way to its target, so the gap
        // holds and the midpoint stays on the authored path. The shift is small, so a
        // nearly straight arm keeps its own elbow direction.
        const goals = ([["L", pl], ["R", pr]] as const).map(([side, pin]) => {
          const palm = this.getBoneHeadBl(`hand_${side}`)
            .multiplyScalar(0.6)
            .addScaledVector(this.getBoneHeadBl(`middle_01_${side}`), 0.4);
          const { surfacePt, normal, tangent } = this.resolveSelfPinLandmark(pin.target, pin.offsetM);
          return { side, pin, goal: palm.add(surfacePt).multiplyScalar(0.5), normal, tangent };
        });
        for (const { side, pin, goal, normal, tangent } of goals) {
          armStretch[side] = this.solveHandSelfPin(side, goal, normal, tangent, "touch", pin.weight, 0.01).stretch;
          activeChecks.push({ eff: pin.effector, expectedPt: goal, mode: "touch", weight: pin.weight });
        }
        this.root.updateMatrixWorld(true);
      } else {
        const cL = this.getBoneHeadBl("hand_L").multiplyScalar(0.6).addScaledVector(this.getBoneHeadBl("middle_01_L"), 0.4);
        const cR = this.getBoneHeadBl("hand_R").multiplyScalar(0.6).addScaledVector(this.getBoneHeadBl("middle_01_R"), 0.4);
        const rL = this.getBoneWorldRotDeltaBl("hand_L");
        const rR = this.getBoneWorldRotDeltaBl("hand_R");
        const nL = new THREE.Vector3(-1, 0, 0).applyMatrix3(rL).normalize();
        const nR = new THREE.Vector3(1, 0, 0).applyMatrix3(rR).normalize();
        const mid = cL
          .clone()
          .add(pl.offsetM.clone().applyMatrix3(rL))
          .add(cR)
          .add(pr.offsetM.clone().applyMatrix3(rR))
          .multiplyScalar(0.5);
        const avgN = nL.clone().sub(nR);
        const palmToR = avgN.length() > 1e-4 ? avgN.normalize() : new THREE.Vector3(-1, 0, 0);
        const tanL = this.getBoneHeadBl("middle_01_L").sub(this.getBoneHeadBl("hand_L")).normalize();
        const tanR = this.getBoneHeadBl("middle_01_R").sub(this.getBoneHeadBl("hand_R")).normalize();

        const tgtL = mid.clone().addScaledVector(palmToR, -0.004);
        const tgtR = mid.clone().addScaledVector(palmToR, 0.004);
        armStretch.L = this.solveHandSelfPin("L", tgtL, palmToR.clone().negate(), tanL, pl.mode, pl.weight).stretch;
        armStretch.R = this.solveHandSelfPin("R", tgtR, palmToR, tanR, pr.mode, pr.weight).stretch;
        this.root.updateMatrixWorld(true);
        activeChecks.push(
          { eff: "hand_L", expectedPt: tgtL, mode: pl.mode, weight: pl.weight },
          { eff: "hand_R", expectedPt: tgtR, mode: pr.mode, weight: pr.weight }
        );
      }
    }

    const allSingle = Object.values(singlePins);
    const firstPass = allSingle.filter((p) => p.target !== "hand_L" && p.target !== "hand_R");
    const secondPass = allSingle.filter((p) => p.target === "hand_L" || p.target === "hand_R");

    for (const pin of firstPass) {
      const c = this.solveSingleSelfPin(pin, armStretch);
      if (c) activeChecks.push(c);
    }
    if (firstPass.length > 0 && (secondPass.length > 0 || dualPins.length > 0)) {
      this.root.updateMatrixWorld(true);
    }
    for (const pin of secondPass) {
      const c = this.solveSingleSelfPin(pin, armStretch);
      if (c) activeChecks.push(c);
    }

    for (const [eff, pa, pb] of dualPins) {
      const side = eff.endsWith("_L") ? "L" : "R";
      let bnames: string[];
      if (eff.startsWith("elbow_")) {
        bnames = [`upper_arm_${side}`, `upper_arm_twist_${side}`];
      } else if (pa.mode === "palm" || pb.mode === "palm") {
        bnames = this.armBoneNames(side);
      } else {
        bnames = this.armBoneNames(side).slice(0, 5);
      }
      const snapFk = this.snapBoneQuats(bnames);
      const ca = this.solveSingleSelfPin(pa, armStretch);
      const snapA = this.snapBoneQuats(bnames);
      this.restoreBoneQuats(snapFk);
      const cb = this.solveSingleSelfPin(pb, armStretch);
      const snapB = this.snapBoneQuats(bnames);
      this.slerpBoneQuats(snapA, snapB, alpha);
      if (alpha < 0.05 && ca) activeChecks.push(ca);
      else if (alpha > 0.95 && cb) activeChecks.push(cb);
    }

    this.root.updateMatrixWorld(true);
    let selfPinErrorM = 0;
    let selfPinActive = false;
    for (const chk of activeChecks) {
      if (chk.weight <= 0.5) continue;
      selfPinActive = true;
      if (chk.eff.startsWith("elbow_")) {
        const side = chk.eff.endsWith("_L") ? "L" : "R";
        const err = this.getBoneHeadBl(`forearm_${side}`).distanceTo(chk.expectedPt);
        if (err > selfPinErrorM) selfPinErrorM = err;
      } else {
        const side = chk.eff.endsWith("_L") ? "L" : "R";
        const sx = side === "L" ? 1 : -1;
        const palmC = this.getBoneHeadBl(`hand_${side}`)
          .multiplyScalar(0.6)
          .addScaledVector(this.getBoneHeadBl(`middle_01_${side}`), 0.4);
        if (chk.mode !== "touch") {
          const hRot = this.getBoneWorldRotBl(`hand_${side}`);
          const colX = new THREE.Vector3();
          const colY = new THREE.Vector3();
          const colZ = new THREE.Vector3();
          hRot.extractBasis(colX, colY, colZ);
          palmC.addScaledVector(colX, sx * 0.014);
        }
        const err = palmC.distanceTo(chk.expectedPt);
        if (err > selfPinErrorM) selfPinErrorM = err;
      }
    }
    return { selfPinErrorM, selfPinActive };
  }

  // FK resets all morphs. Restore authored weights before any CPU support probes.
  private applyShapeWeights(weights?: ShapeWeights): void {
    if (weights === undefined) return;
    if (!isShapeWeights(weights)) throw new RangeError("Invalid shape_weights");
    const mesh = this.skinnedMesh;
    for (const [name, weight] of Object.entries(weights)) {
      if (!weight) continue;
      const index = mesh?.morphTargetDictionary?.[name];
      if (!mesh?.morphTargetInfluences || index === undefined) throw new Error(`Missing torso shape ${name}`);
      mesh.morphTargetInfluences[index] = weight;
    }
  }

  private applyPoseSpaceCorrectives(microVals: Record<string, number>, boneRWorld: Map<string, THREE.Matrix3>): void {
    const sk = this.skinnedMesh;
    if (!sk || !sk.morphTargetDictionary || !sk.morphTargetInfluences) return;
    const dict = sk.morphTargetDictionary;
    const inf = sk.morphTargetInfluences;

    const rPelvisWorld = boneRWorld.get("pelvis") ?? IDENTITY_MAT3;
    const rPelvisWorldInv = rPelvisWorld.clone().transpose();

    for (const side of ["L", "R"] as const) {
      const flex = Math.max(0, microVals[`shoulder_flexion_${side}`] ?? 0);
      const abd = Math.max(0, microVals[`shoulder_abduction_${side}`] ?? 0);
      // Project both swings onto vertical so the wide part of a CAR
      // doesn't apply the full overhead corrective.
      const vertical = Math.cos(THREE.MathUtils.degToRad(flex)) * Math.cos(THREE.MathUtils.degToRad(abd));
      const elevation = THREE.MathUtils.radToDeg(Math.acos(vertical));
      const wElev = smoothstep((elevation - 55) / 115);
      const denom = flex * flex + abd * abd;
      const wFlex = denom > 1e-4 ? wElev * ((flex * flex) / denom) : 0;
      const wAbd = denom > 1e-4 ? wElev * ((abd * abd) / denom) : 0;

      const sfIdx = dict[`psd_shoulder_flex_${side}`];
      if (sfIdx !== undefined) inf[sfIdx] = wFlex;
      const saIdx = dict[`psd_shoulder_abd_${side}`];
      if (saIdx !== undefined) inf[saIdx] = wAbd;

      const uThighFull = this.getBoneTailBl(`thigh_twist_${side}`).sub(this.getBoneHeadBl(`thigh_${side}`)).normalize();
      const uLocal = uThighFull.clone().applyMatrix3(rPelvisWorldInv);
      const hipDeg = Math.max(0, THREE.MathUtils.radToDeg(Math.atan2(-uLocal.y, -uLocal.z)));
      const hfIdx = dict[`psd_hip_flex_${side}`];
      if (hfIdx !== undefined) inf[hfIdx] = smoothstep((hipDeg - 45) / 70);

      const uTh = this.getBoneTailBl(`thigh_twist_${side}`).sub(this.getBoneHeadBl(`thigh_twist_${side}`)).normalize();
      const uSh = this.getBoneTailBl(`shin_${side}`).sub(this.getBoneHeadBl(`shin_${side}`)).normalize();
      const kneeDeg = THREE.MathUtils.radToDeg(Math.max(0, uTh.angleTo(uSh)));
      const kfIdx = dict[`psd_knee_flex_${side}`];
      if (kfIdx !== undefined) inf[kfIdx] = smoothstep((kneeDeg - 45) / 75);
    }
  }

  public captureAnchors(motion: MotionDocument): MotionAnchors {
    const groundContact: GroundContactMode = motion.ground_contact ?? "both_feet";
    const kfs = motion.keyframes;
    if (kfs.length === 0) {
      return { groundContact, stanceLock: null, quadLock: null, pinAnchors: null, selfPinKfs: [] };
    }
    const selfPinKfs = kfs.map((_, i) => this.resolveKfSelfPins(motion, i));

    const pinAnchors = this.capturePinKeyframes(motion);
    if (pinAnchors) {
      return { groundContact, stanceLock: null, quadLock: null, pinAnchors, selfPinKfs };
    }

    const s0 = this.sampleMotionAt(motion, 0);

    const stance = groundContact === "both_feet" || groundContact === "left_foot" || groundContact === "right_foot";
    if (stance || groundContact === "hands_and_feet") {
      this.applySampledPose(s0, stance ? groundContact : "none");
      this.root.updateMatrixWorld(true);
    }

    if (stance) {
      const captureSide = (side: "L" | "R"): StanceLockSide => {
        const hfHead = this.getBoneHeadBl(`hindfoot_${side}`);
        const ffTail = this.getBoneTailBl(`forefoot_${side}`);
        const fwd = new THREE.Vector3(ffTail.x - hfHead.x, ffTail.y - hfHead.y, 0);
        if (fwd.length() < 1e-5) fwd.set(0, -1, 0);
        else fwd.normalize();
        const restAnkleZ = this.boneInfos.get(`hindfoot_${side}`)!.restHeadBl.z;
        return {
          ankle: new THREE.Vector3(hfHead.x, hfHead.y, restAnkleZ),
          fwd,
        };
      };
      return {
        groundContact,
        stanceLock: { L: captureSide("L"), R: captureSide("R") },
        quadLock: null,
        selfPinKfs,
      };
    }

    if (groundContact === "hands_and_feet") {
      const pelvisInfo = this.boneInfos.get("pelvis")!;
      const ffMid0 = this.getBoneHeadBl("forefoot_L").add(this.getBoneHeadBl("forefoot_R")).multiplyScalar(0.5);
      const hdMid0 = this.getBoneHeadBl("hand_L").add(this.getBoneHeadBl("hand_R")).multiplyScalar(0.5);
      const yCenter = (ffMid0.y + hdMid0.y) * 0.5;
      const initFfMid = new THREE.Vector3(0, ffMid0.y - yCenter, 0.029);

      const shiftInit = initFfMid.clone().sub(ffMid0).add(s0.pelvisOffset);
      this.setPoseLocLocal("pelvis", shiftInit.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
      this.root.updateMatrixWorld(true);
      this.keepToesFlat("L");
      this.keepToesFlat("R");
      this.root.updateMatrixWorld(true);

      const minFootZ = this.computeMinZ(this.footVertIdxs);
      const forefootTarget = new THREE.Vector3(initFfMid.x, initFfMid.y, initFfMid.z - minFootZ);
      const shiftCal = forefootTarget.clone().sub(ffMid0).add(s0.pelvisOffset);
      this.setPoseLocLocal("pelvis", shiftCal.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
      this.root.updateMatrixWorld(true);

      const hands = {} as Record<"L" | "R", QuadLockHandSide>;
      for (const [side, sx] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const hPt = this.getBoneHeadBl(`hand_${side}`);
        const { fwd, normal } = this.floorHandAxes(motion.keyframes[0], side);
        const wrist = new THREE.Vector3(hPt.x, hPt.y, 0.032);
        hands[side] = { wrist, fwd, normal };
        this.solveArmIK(side, wrist, fwd, new THREE.Vector3(sx * 0.12, 1, 0.1).normalize(), normal);
      }
      this.root.updateMatrixWorld(true);

      hands.L.wrist.z -= this.computeMinZ(this.handVertIdxsL);
      hands.R.wrist.z -= this.computeMinZ(this.handVertIdxsR);
      return {
        groundContact,
        stanceLock: null,
        quadLock: { forefootMid: forefootTarget, hands },
        selfPinKfs,
      };
    }

    return { groundContact, stanceLock: null, quadLock: null, selfPinKfs };
  }

  public applyMotionAt(motion: MotionDocument, anchors: MotionAnchors, t: number): PoseDiagnostics {
    const sampled = this.sampleMotionAt(motion, t);
    const aIdx = sampled.spanAIndex ?? 0;
    const bIdx = sampled.spanBIndex ?? 0;
    const selfPinsA = anchors.selfPinKfs?.[aIdx] ?? this.resolveKfSelfPins(motion, aIdx);
    const selfPinsB = anchors.selfPinKfs?.[bIdx] ?? this.resolveKfSelfPins(motion, bIdx);
    return this.applySampledPose(sampled, motion.ground_contact ?? anchors.groundContact, anchors, selfPinsA, selfPinsB);
  }

  private applySampledPose(
    sampled: SampledPose,
    groundContact: GroundContactMode,
    anchors?: MotionAnchors,
    selfPinsA?: Record<string, ResolvedSelfPin>,
    selfPinsB?: Record<string, ResolvedSelfPin>
  ): PoseDiagnostics {
    return this.applyPose(
      sampled.microVals,
      sampled.pelvisOffset,
      groundContact,
      anchors?.stanceLock,
      sampled.ikVals,
      sampled.explicitMicroUnion,
      anchors?.quadLock,
      sampled.clampedDofs,
      anchors?.pinAnchors,
      sampled.spanAIndex,
      sampled.spanBIndex,
      sampled.spanW ?? 0,
      selfPinsA,
      selfPinsB,
      sampled.headingDeg,
      sampled.shapeWeights
    );
  }

  public applyPose(
    dofValues: Record<string, number>,
    pelvisExtraWorld: THREE.Vector3,
    groundContact: GroundContactMode,
    stanceLock: MotionAnchors["stanceLock"] = null,
    ikVals: Record<string, number> = {},
    explicitMicroUnion: Set<string> = new Set(),
    quadLock: MotionAnchors["quadLock"] = null,
    clampedDofs: string[] = [],
    pinAnchors: KfPinAnchor[] | null = null,
    spanAIndex = 0,
    spanBIndex = 0,
    spanW = 0,
    selfPinsA: Record<string, ResolvedSelfPin> = {},
    selfPinsB: Record<string, ResolvedSelfPin> = {},
    headingDeg = 0,
    shapeWeights?: ShapeWeights
  ): PoseDiagnostics {
    const dofsSpec = this.schema.dofs;
    const microVals: Record<string, number> = { ...dofValues };

    const plantedSides = new Set<"L" | "R">();
    if (pinAnchors) {
      const ancA = pinAnchors[spanAIndex];
      const ancB = pinAnchors[spanBIndex];
      for (const side of ["L", "R"] as const) {
        if (ancA?.legs[side]?.kind === "foot" || ancB?.legs[side]?.kind === "foot") {
          plantedSides.add(side);
        }
      }
    } else if (groundContact === "both_feet") {
      plantedSides.add("L");
      plantedSides.add("R");
    } else if (groundContact === "left_foot") {
      plantedSides.add("L");
    } else if (groundContact === "right_foot") {
      plantedSides.add("R");
    }

    // Automatic knee screw-home mechanism
    const screwCfg = this.schema.biomechanics?.screw_home ?? {};
    const unlockRangeDeg = Number(screwCfg.unlock_range_deg ?? 30);
    const openChainInternalDeg = Number(screwCfg.open_chain_internal_deg ?? 8);
    const closedChainFemoralDeg = Number(screwCfg.closed_chain_femoral_deg ?? 6);

    const closedFemTwistRad: Record<"L" | "R", number> = { L: 0, R: 0 };
    const closedTibRad: Record<"L" | "R", number> = { L: 0, R: 0 };
    const openTibRad: Record<"L" | "R", number> = { L: 0, R: 0 };

    for (const side of ["L", "R"] as const) {
      const kneeFlex = microVals[`knee_flexion_${side}`] ?? 0;
      const wUnlock = smoothstep(kneeFlex / Math.max(1e-5, unlockRangeDeg));
      if (!plantedSides.has(side)) {
        const tibName = `tibial_external_rotation_${side}`;
        if (!explicitMicroUnion.has(tibName)) {
          const tibSpec = dofsSpec[tibName];
          const val = (microVals[tibName] ?? 0) - openChainInternalDeg * wUnlock;
          microVals[tibName] = Math.max(tibSpec.min_deg, Math.min(tibSpec.max_deg, val));
        }
        openTibRad[side] = THREE.MathUtils.degToRad(microVals[tibName] ?? 0);
      } else {
        const twistOverridden =
          explicitMicroUnion.has(`thigh_twist_external_${side}`) ||
          explicitMicroUnion.has(`hip_proximal_external_rotation_${side}`) ||
          `thigh_twist_external_${side}` in microVals;
        if (!twistOverridden) {
          closedFemTwistRad[side] = THREE.MathUtils.degToRad(closedChainFemoralDeg * wUnlock);
        }
        if (explicitMicroUnion.has(`tibial_external_rotation_${side}`)) {
          closedTibRad[side] = THREE.MathUtils.degToRad(microVals[`tibial_external_rotation_${side}`] ?? 0);
        }
      }
    }

    const boneRWorld = this.applyClinicalFkDofs(microVals, headingDeg, ikVals, pinAnchors);
    this.applyShapeWeights(shapeWeights);
    const pelvisInfo = this.boneInfos.get("pelvis")!;
    const pelvisWorldRot = boneRWorld.get("pelvis") ?? IDENTITY_MAT3;

    if (pinAnchors) {
      const ancA = pinAnchors[spanAIndex];
      const ancB = pinAnchors[spanBIndex];
      this.setPoseLocLocal("pelvis", pelvisExtraWorld.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
      this.root.updateMatrixWorld(true);

      let sitMinZ: number | null = null;
      if (ancA.sitBones || ancB.sitBones) {
        this.applyPoseSpaceCorrectives(microVals, boneRWorld);
        sitMinZ = this.computeMinZ(this.sitVertIdxs);
      }
      const shiftA = this.computePinPelvisShift(ancA, pelvisExtraWorld, sitMinZ);
      const shiftB = this.computePinPelvisShift(ancB, pelvisExtraWorld, sitMinZ);
      const worldShift = spanAIndex !== spanBIndex ? shiftA.lerp(shiftB, spanW) : shiftA;
      this.setPoseLocLocal("pelvis", worldShift.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
      this.root.updateMatrixWorld(true);

      const alpha = smoothstep(spanW);
      const legStretch = { L: 0, R: 0 };
      const armStretch = { L: 0, R: 0 };

      let seatedSweeps = 0;
      let shinRelease = false;
      for (const side of ["L", "R"] as const) {
        const la = ancA.legs[side];
        const lb = ancB.legs[side];
        if (!la && !lb) continue;
        if (la && lb && la.kind === lb.kind) {
          const tgt: LegPinAnchor = {
            kind: la.kind,
            surface: la.surface,
            ankle: la.ankle.clone().lerp(lb.ankle, spanW),
            knee: la.knee && lb.knee ? la.knee.clone().lerp(lb.knee, spanW) : undefined,
            fwd: la.fwd && lb.fwd ? la.fwd.clone().lerp(lb.fwd, spanW).normalize() : undefined,
            normal: la.normal && lb.normal ? la.normal.clone().lerp(lb.normal, spanW).normalize() : undefined,
            surfPt: la.surfPt && lb.surfPt ? la.surfPt.clone().lerp(lb.surfPt, spanW) : undefined,
            backDir: la.backDir && lb.backDir ? la.backDir.clone().lerp(lb.backDir, spanW).normalize() : undefined,
            weight: (la.weight ?? 1) * (1 - alpha) + (lb.weight ?? 1) * alpha,
          };
          legStretch[side] = this.solvePinLeg(
            side,
            tgt,
            pelvisWorldRot,
            microVals,
            ikVals,
            boneRWorld,
            closedFemTwistRad[side],
            closedTibRad[side],
            openTibRad[side]
          );
        } else if (la && lb) {
          const hipPos = this.getBoneHeadBl(`thigh_${side}`);
          const vA = la.ankle.clone().sub(hipPos);
          const vB = lb.ankle.clone().sub(hipPos);
          const rA = Math.hypot(vA.x, vA.y);
          const rB = Math.hypot(vB.x, vB.y);
          const angA = Math.atan2(vA.y, vA.x);
          const angB = Math.atan2(vB.y, vB.x);
          const shin = la.kind === "shin" && lb.kind === "heel" ? la
            : lb.kind === "shin" && la.kind === "heel" ? lb : undefined;
          // Follow the authored easing once so the ankle rises with the knee.
          const sweep = shin ? spanW : alpha;
          const rSw = rA * (1 - sweep) + rB * sweep;
          const angSw = angA + this.wrapPi(angB - angA) * sweep;
          const zSw = la.ankle.z * (1 - sweep) + lb.ankle.z * sweep + 0.08 * Math.sin(Math.PI * sweep);
          const ankSw = new THREE.Vector3(hipPos.x + rSw * Math.cos(angSw), hipPos.y + rSw * Math.sin(angSw), zSw);
          const kzA = la.kind === "shin" && la.knee ? la.knee.z : 0.16;
          const kzB = lb.kind === "shin" && lb.knee ? lb.knee.z : 0.16;
          const kmin = Math.max(kzA * (1 - sweep) + kzB * sweep, 0.16 * Math.sin(Math.PI * sweep));
          const bnames = this.legBoneNames(side);
          const snapFk = this.snapBoneQuats(bnames);
          // As the ankle swings under the knee the FK pole can cross the
          // hip-ankle axis. Carry the pinned knee through the transfer.
          let pole: THREE.Vector3 | undefined;
          if (shin?.knee) {
            seatedSweeps++;
            const weight = shin === la ? 1 - sweep : sweep;
            pole = this.getBoneTailBl(`thigh_twist_${side}`).lerp(shin.knee, weight);
            pole.z += 0.25 * Math.sin(Math.PI * weight);
          }
          legStretch[side] = this.solveHeelIK(side, ankSw, pelvisWorldRot, openTibRad[side], kmin, pole);
          const snapSw = this.snapBoneQuats(bnames);
          if (sweep < 0.15) {
            this.restoreBoneQuats(snapFk);
            this.solvePinLeg(
              side,
              la,
              pelvisWorldRot,
              microVals,
              ikVals,
              boneRWorld,
              closedFemTwistRad[side],
              closedTibRad[side],
              openTibRad[side]
            );
            const snapA = this.snapBoneQuats(bnames);
            this.slerpBoneQuats(snapA, snapSw, smoothstep(sweep / 0.15));
          } else if (sweep > 0.85) {
            this.restoreBoneQuats(snapFk);
            this.solvePinLeg(
              side,
              lb,
              pelvisWorldRot,
              microVals,
              ikVals,
              boneRWorld,
              closedFemTwistRad[side],
              closedTibRad[side],
              openTibRad[side]
            );
            const snapB = this.snapBoneQuats(bnames);
            this.slerpBoneQuats(snapSw, snapB, smoothstep((sweep - 0.85) / 0.15));
          }
        } else {
          shinRelease ||= (la ?? lb)?.kind === "shin";
          const bnames = this.legBoneNames(side);
          const snapFk = this.snapBoneQuats(bnames);
          let snapA = snapFk;
          let snapB = snapFk;
          if (la) {
            legStretch[side] = this.solvePinLeg(
              side,
              la,
              pelvisWorldRot,
              microVals,
              ikVals,
              boneRWorld,
              closedFemTwistRad[side],
              closedTibRad[side],
              openTibRad[side]
            );
            snapA = this.snapBoneQuats(bnames);
            this.restoreBoneQuats(snapFk);
          }
          if (lb) {
            legStretch[side] = this.solvePinLeg(
              side,
              lb,
              pelvisWorldRot,
              microVals,
              ikVals,
              boneRWorld,
              closedFemTwistRad[side],
              closedTibRad[side],
              openTibRad[side]
            );
            snapB = this.snapBoneQuats(bnames);
          }
          this.slerpBoneQuats(snapA, snapB, alpha);
        }
      }

      // Rolling from the sides to the fronts of planted shins changes the
      // skin depth under both joints. Refit heights, keeping the floor XYs.
      if (ancA.seatedShins && ancB.seatedShins) {
        const rise = 1 - ((1 - spanW) * Number(ancA.sitBones) + spanW * Number(ancB.sitBones));
        if (rise > 0) {
          const weight = smoothstep(rise / 0.25);
          const knees = { L: ancA.legs.L!.knee!.clone(), R: ancA.legs.R!.knee!.clone() };
          const ankles = { L: ancA.legs.L!.ankle.clone(), R: ancA.legs.R!.ankle.clone() };
          // The first fit rotates the legs. Measure the new contact once more.
          for (let i = 0; i < 2; i++) {
            this.root.updateMatrixWorld(true);
            this.applyPoseSpaceCorrectives(microVals, boneRWorld);
            for (const s of ["L", "R"] as const) {
              knees[s].z -= weight * this.computeMinZ(s === "L" ? this.shinKneeVertIdxsL : this.shinKneeVertIdxsR);
              ankles[s].z -= weight * Math.min(
                this.computeMinZ(s === "L" ? this.shinAnkleVertIdxsL : this.shinAnkleVertIdxsR),
                this.computeMinZ(s === "L" ? this.footVertIdxsL : this.footVertIdxsR)
              );
            }
            const hipL = this.getBoneHeadBl("thigh_L");
            worldShift.add(shinRiseShift(
              knees.L.clone().sub(hipL), knees.R.clone().sub(this.getBoneHeadBl("thigh_R")),
              this.getBoneHeadBl("shin_L").distanceTo(hipL)
            ));
            this.setPoseLocLocal("pelvis", worldShift.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
            this.root.updateMatrixWorld(true);
            for (const s of ["L", "R"] as const) {
              this.solveShinIK(s, knees[s], ankles[s], pelvisWorldRot, openTibRad[s]);
            }
          }
          this.root.updateMatrixWorld(true);
        }
      }

      // A sweeping leg can change the lowest part of the seated mesh.
      // Ease out at either plant, and solve the arms after settling the seat.
      if ((seatedSweeps === 2 || shinRelease) && ancA.pins.has("sit_bones") && ancB.pins.has("sit_bones")) {
        this.root.updateMatrixWorld(true);
        this.applyPoseSpaceCorrectives(microVals, boneRWorld);
        const weight = smoothstep(Math.min(spanW, 1 - spanW) / (seatedSweeps === 2 ? 0.15 : 0.05));
        const low = Math.min(this.computeMinZ(this.sitVertIdxs),
          this.computeMinZ(this.footVertIdxsL), this.computeMinZ(this.footVertIdxsR),
          this.computeMinZ(this.shinKneeVertIdxsL), this.computeMinZ(this.shinKneeVertIdxsR));
        // Do not drag a planted shin down while the other one lifts.
        worldShift.z -= weight * (seatedSweeps === 2 ? low : Math.min(0, low));
        this.setPoseLocLocal("pelvis", worldShift.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
        this.root.updateMatrixWorld(true);
      }
      for (const [side, sx] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const ha = ancA.hands[side];
        const hb = ancB.hands[side];
        const ea = ancA.elbows?.[side];
        const eb = ancB.elbows?.[side];
        if (!ha && !hb && !ea && !eb) continue;

        const solveArmPinState = (hAnc?: HandPinAnchor, eAnc?: ElbowPinAnchor): number => {
          if (!hAnc && !eAnc) return 0;
          if (hAnc && eAnc && hAnc.glide && eAnc.glide && hAnc.surface === eAnc.surface && hAnc.origin && hAnc.normal) {
            const w = Math.min(hAnc.weight ?? 1, eAnc.weight ?? 1);
            if (w <= 1e-5) return 0;
            if (w >= 1 - 1e-5) {
              return this.solveWallArmGlide(side, hAnc.origin, hAnc.normal);
            }
            const bnames = this.armBoneNames(side);
            const snapFkL = this.snapBoneQuats(bnames);
            const str = this.solveWallArmGlide(side, hAnc.origin, hAnc.normal);
            const snapIkL = this.snapBoneQuats(bnames);
            this.slerpBoneQuats(snapFkL, snapIkL, w);
            return str;
          }

          if (hAnc) {
            const w = hAnc.weight ?? 1;
            if (w <= 1e-5) return 0;
            const flT = hAnc.flattenThumb ?? true;
            const bnames = flT ? this.armBoneNames(side) : this.armBoneNames(side).slice(0, 5);
            const snapFkL = w < 1 - 1e-5 ? this.snapBoneQuats(bnames) : null;
            const shPos = this.getBoneHeadBl(`upper_arm_${side}`);
            const fkElbow = this.getBoneHeadBl(`forearm_${side}`);
            let str: number;
            if (hAnc.glide && hAnc.origin && hAnc.normal) {
              const nWall = hAnc.normal.clone().normalize();
              const fkWr = this.getBoneHeadBl(`hand_${side}`);
              const wrTgt = fkWr.clone().addScaledVector(nWall, -(fkWr.clone().sub(hAnc.origin).dot(nWall) - 0.022));
              const wDel = wrTgt.clone().sub(shPos);
              const u = wDel.length() > 1e-5 ? wDel.normalize() : new THREE.Vector3(sx, 0, 0);
              const eRaw = fkElbow.clone().sub(shPos);
              const pole = eRaw.clone().addScaledVector(u, -eRaw.dot(u));
              if (pole.length() < 1e-4) {
                const fb = new THREE.Vector3(sx * 0.65, 0.7, -0.3);
                pole.copy(fb).addScaledVector(u, -fb.dot(u));
              }
              const mHandFk = this.getBoneWorldRotBl(`hand_${side}`);
              const fkColX = new THREE.Vector3();
              const fkColY = new THREE.Vector3();
              const fkColZ = new THREE.Vector3();
              mHandFk.extractBasis(fkColX, fkColY, fkColZ);
              const fkPalmFacing = fkColX.clone().multiplyScalar(sx).normalize();
              const pNrm = fkPalmFacing.dot(nWall) > 0 ? nWall.clone().negate() : nWall;
              const wrElb = wrTgt.clone().sub(fkElbow);
              const hFwd = wrElb.length() > 1e-5 ? wrElb.normalize() : new THREE.Vector3(0, 0, 1);
              str = this.solveArmIK(side, wrTgt, hFwd, pole.normalize(), pNrm, true);
            } else {
              const pmode = hAnc.poleMode ?? "floor";
              const wrTgt = hAnc.wrist;
              let elbowPole: THREE.Vector3;
              if (pmode === "floor") {
                const abd = microVals[`shoulder_abduction_${side}`] ?? 0;
                const flare = Math.max(0.12, Math.sin(THREE.MathUtils.degToRad(Math.max(0, abd - 10))));
                elbowPole = new THREE.Vector3(sx * flare, 1, 0.1).normalize();
              } else {
                const wDel = wrTgt.clone().sub(shPos);
                const u = wDel.length() > 1e-5 ? wDel.normalize() : new THREE.Vector3(0, 0, -1);
                const eRaw = fkElbow.clone().sub(shPos);
                const poleFk = eRaw.clone().addScaledVector(u, -eRaw.dot(u));
                const fb = (
                  pmode === "fk_bar" ? new THREE.Vector3(sx * 0.55, -0.55, -0.6) : new THREE.Vector3(sx * 0.65, 0.7, -0.3)
                ).normalize();
                const fbP = fb.clone().addScaledVector(u, -fb.dot(u));
                if (poleFk.length() >= 0.03) elbowPole = poleFk.normalize();
                else if (fbP.length() > 1e-4) elbowPole = fbP.normalize();
                else elbowPole = new THREE.Vector3(sx, 0, 0);
              }
              str = this.solveArmIK(side, wrTgt, hAnc.fwd, elbowPole, hAnc.normal ?? null, flT);
            }
            if (snapFkL) {
              const snapIkL = this.snapBoneQuats(bnames);
              this.slerpBoneQuats(snapFkL, snapIkL, w);
            }
            return str;
          }

          if (eAnc) {
            const w = eAnc.weight;
            if (w <= 1e-5) return 0;
            const bnamesE = [`upper_arm_${side}`, `upper_arm_twist_${side}`];
            const snapFkL = w < 1 - 1e-5 ? this.snapBoneQuats(bnamesE) : null;
            let str: number;
            if (eAnc.glide && eAnc.origin && eAnc.normal) {
              const nW = eAnc.normal.clone().normalize();
              const uaInfo = this.boneInfos.get(`upper_arm_${side}`)!;
              const uatInfo = this.boneInfos.get(`upper_arm_twist_${side}`)!;
              const shPos = this.getBoneHeadBl(`upper_arm_${side}`);
              const fkElb = this.getBoneHeadBl(`forearm_${side}`);
              const l1 = uatInfo.restTailBl.distanceTo(uaInfo.restHeadBl);
              const dSh = Math.max(-(l1 - 0.01), Math.min(l1 - 0.01, shPos.clone().sub(eAnc.origin).dot(nW) - 0.032));
              const cSh = shPos.clone().addScaledVector(nW, -dSh);
              const rC = Math.sqrt(Math.max(1e-6, l1 * l1 - dSh * dSh));
              const eToC = fkElb.clone().sub(cSh);
              const elbIn = eToC.clone().addScaledVector(nW, -eToC.dot(nW));
              if (elbIn.length() < 1e-4) elbIn.set(sx, 0, 0).addScaledVector(nW, -(sx * nW.x));
              str = this.solveElbowIK(side, cSh.clone().addScaledVector(elbIn.normalize(), rC));
            } else {
              str = this.solveElbowIK(side, eAnc.target!);
            }
            if (snapFkL) {
              const snapIkL = this.snapBoneQuats(bnamesE);
              this.slerpBoneQuats(snapFkL, snapIkL, w);
            }
            return str;
          }
          return 0;
        };

        const sameHandPoint = Boolean(
          ha &&
            hb &&
            !ea &&
            !eb &&
            !ha.glide &&
            !hb.glide &&
            (ha.surface ?? "floor") === (hb.surface ?? "floor") &&
            (ha.contact ?? "palm") === (hb.contact ?? "palm") &&
            (ha.weight ?? 1) >= 1 - 1e-5 &&
            (hb.weight ?? 1) >= 1 - 1e-5
        );
        const bothWallGlide = Boolean(
          ha &&
            hb &&
            ea &&
            eb &&
            ha.glide &&
            hb.glide &&
            ea.glide &&
            eb.glide &&
            ha.surface === hb.surface &&
            ea.surface === eb.surface &&
            ha.surface === ea.surface
        );

        if (sameHandPoint && ha && hb) {
          const nrmAb = ha.normal && hb.normal ? ha.normal.clone().lerp(hb.normal, spanW).normalize() : ha.normal;
          armStretch[side] = solveArmPinState({
            ...ha,
            wrist: ha.wrist.clone().lerp(hb.wrist, spanW),
            fwd: ha.fwd.clone().lerp(hb.fwd, spanW).normalize(),
            normal: nrmAb,
          });
        } else if (bothWallGlide && ha && hb && ea && eb && ha.origin && hb.origin && ha.normal && hb.normal) {
          const wAvg =
            Math.min(ha.weight ?? 1, ea.weight ?? 1) * (1 - alpha) +
            Math.min(hb.weight ?? 1, eb.weight ?? 1) * alpha;
          const mOrig = ha.origin.clone().lerp(hb.origin, spanW);
          const mNrm = ha.normal.clone().lerp(hb.normal, spanW).normalize();
          armStretch[side] = solveArmPinState(
            { ...ha, origin: mOrig, normal: mNrm, weight: wAvg },
            { ...ea, origin: mOrig, normal: mNrm, weight: wAvg }
          );
        } else {
          const bnames = this.armBoneNames(side);
          const snapFk = this.snapBoneQuats(bnames);
          const strA = solveArmPinState(ha, ea);
          const snapA = this.snapBoneQuats(bnames);
          this.restoreBoneQuats(snapFk);
          const strB = solveArmPinState(hb, eb);
          const snapB = this.snapBoneQuats(bnames);
          this.slerpBoneQuats(snapA, snapB, alpha);
          armStretch[side] = Math.max(strA, strB);
        }
      }

      this.root.updateMatrixWorld(true);
      this.applyPatellarGlide(microVals);
      this.root.updateMatrixWorld(true);
      const selfDiag = this.applySelfPins(selfPinsA, selfPinsB, spanW, armStretch);
      this.root.updateMatrixWorld(true);
      this.applyPoseSpaceCorrectives(microVals, boneRWorld);

      let surfacePinErrorM = 0;
      let surfacePinActive = false;
      for (const side of ["L", "R"] as const) {
        const la = ancA.legs[side];
        const lb = ancB.legs[side];
        const curLeg =
          la && lb && la.kind === lb.kind && la.surface === lb.surface
            ? { ...la, weight: (la.weight ?? 1) * (1 - alpha) + (lb.weight ?? 1) * alpha, ankle: la.ankle.clone().lerp(lb.ankle, spanW), knee: la.knee && lb.knee ? la.knee.clone().lerp(lb.knee, spanW) : undefined }
            : spanW < 0.05
              ? la
              : spanW > 0.95
                ? lb
                : undefined;
        if (curLeg && curLeg.surface && curLeg.surface !== "floor" && (curLeg.weight ?? 1) > 0.5) {
          surfacePinActive = true;
          const err =
            curLeg.kind === "shin" && curLeg.knee
              ? this.getBoneHeadBl(`shin_${side}`).distanceTo(curLeg.knee)
              : this.getBoneHeadBl(`hindfoot_${side}`).distanceTo(curLeg.ankle);
          if (err > surfacePinErrorM) surfacePinErrorM = err;
        }

        const ha = ancA.hands[side];
        const hb = ancB.hands[side];
        const curHand =
          ha && hb && ha.surface === hb.surface && ha.glide === hb.glide
            ? {
                ...ha,
                weight: (ha.weight ?? 1) * (1 - alpha) + (hb.weight ?? 1) * alpha,
                wrist: ha.wrist.clone().lerp(hb.wrist, spanW),
                origin: ha.origin && hb.origin ? ha.origin.clone().lerp(hb.origin, spanW) : undefined,
                normal: ha.normal && hb.normal ? ha.normal.clone().lerp(hb.normal, spanW).normalize() : undefined,
              }
            : spanW < 0.05
              ? ha
              : spanW > 0.95
                ? hb
                : undefined;
        if (curHand && curHand.surface && curHand.surface !== "floor" && (curHand.weight ?? 1) > 0.5) {
          surfacePinActive = true;
          let err = 0;
          if (curHand.glide && curHand.origin && curHand.normal) {
            err = Math.abs(this.getBoneHeadBl(`hand_${side}`).sub(curHand.origin).dot(curHand.normal) - 0.022);
          } else {
            err = this.getBoneHeadBl(`hand_${side}`).distanceTo(curHand.wrist);
          }
          if (err > surfacePinErrorM) surfacePinErrorM = err;
        }

        const ea = ancA.elbows?.[side];
        const eb = ancB.elbows?.[side];
        const curElb =
          ea && eb && ea.surface === eb.surface && ea.glide === eb.glide
            ? {
                ...ea,
                weight: ea.weight * (1 - alpha) + eb.weight * alpha,
                target: ea.target && eb.target ? ea.target.clone().lerp(eb.target, spanW) : undefined,
                origin: ea.origin && eb.origin ? ea.origin.clone().lerp(eb.origin, spanW) : undefined,
                normal: ea.normal && eb.normal ? ea.normal.clone().lerp(eb.normal, spanW).normalize() : undefined,
              }
            : spanW < 0.05
              ? ea
              : spanW > 0.95
                ? eb
                : undefined;
        if (curElb && curElb.weight > 0.5) {
          surfacePinActive = true;
          let err = 0;
          if (curElb.glide && curElb.origin && curElb.normal) {
            err = Math.abs(this.getBoneHeadBl(`forearm_${side}`).sub(curElb.origin).dot(curElb.normal) - 0.032);
          } else if (curElb.target) {
            err = this.getBoneHeadBl(`forearm_${side}`).distanceTo(curElb.target);
          }
          if (err > surfacePinErrorM) surfacePinErrorM = err;
        }
      }

      let minFloorZ = 0;
      if (this.skinnedMesh) {
        const activeZs: number[] = [];
        if (ancA.sitBones || ancB.sitBones) activeZs.push(this.computeMinZ(this.sitVertIdxs));
        for (const side of ["L", "R"] as const) {
          const legKind = ancA.legs[side]?.kind ?? ancB.legs[side]?.kind;
          if (legKind === "foot") activeZs.push(this.computeMinZ(side === "L" ? this.footVertIdxsL : this.footVertIdxsR));
          else if (legKind === "heel") activeZs.push(this.computeMinZ(side === "L" ? this.heelVertIdxsL : this.heelVertIdxsR));
          else if (legKind === "shin") {
            activeZs.push(this.computeMinZ(side === "L" ? this.shinAnkleVertIdxsL : this.shinAnkleVertIdxsR));
          }
          if (ancA.hands[side] || ancB.hands[side]) {
            activeZs.push(this.computeMinZ(side === "L" ? this.handVertIdxsL : this.handVertIdxsR));
          }
        }
        minFloorZ = activeZs.length > 0 ? Math.min(...activeZs) : this.computeMinZ();
      }

      const down = new THREE.Vector3(0, 0, -1);
      const forearmTiltDeg = { L: 0, R: 0 };
      let handDriftM = 0;
      let footDriftM = 0;
      for (const side of ["L", "R"] as const) {
        const faDir = this.getBoneHeadBl(`hand_${side}`).sub(this.getBoneHeadBl(`forearm_${side}`)).normalize();
        forearmTiltDeg[side] = THREE.MathUtils.radToDeg(faDir.angleTo(down));
        const la = ancA.legs[side];
        const lb = ancB.legs[side];
        if (la && lb && la.kind === lb.kind) {
          if (la.kind === "shin" && la.knee && lb.knee) {
            const tgtKnee = la.knee.clone().lerp(lb.knee, spanW);
            footDriftM = Math.max(footDriftM, this.getBoneHeadBl(`shin_${side}`).distanceTo(tgtKnee));
          } else {
            const tgtAnk = la.ankle.clone().lerp(lb.ankle, spanW);
            footDriftM = Math.max(footDriftM, this.getBoneHeadBl(`hindfoot_${side}`).distanceTo(tgtAnk));
          }
        }
        const ha = ancA.hands[side];
        const hb = ancB.hands[side];
        if (ha && hb && !ha.glide && !hb.glide) {
          const tgtWrist = ha.wrist.clone().lerp(hb.wrist, spanW);
          handDriftM = Math.max(handDriftM, this.getBoneHeadBl(`hand_${side}`).distanceTo(tgtWrist));
        }
      }

      return {
        minFloorZ,
        handDriftM,
        footDriftM,
        forearmTiltDeg,
        legStretch,
        armStretch,
        clampedDofs,
        selfPinErrorM: selfDiag.selfPinErrorM,
        selfPinActive: selfDiag.selfPinActive,
        surfacePinErrorM,
        surfacePinActive,
      };
    }

    const worldShift = pelvisExtraWorld.clone();

    if (plantedSides.size > 0) {
      this.root.updateMatrixWorld(true);
      const avgCur = new THREE.Vector3();
      const avgRest = new THREE.Vector3();
      let minCurZ = Infinity;
      let minRestZ = Infinity;

      const sortedSides = Array.from(plantedSides).sort();
      for (const side of sortedSides) {
        const hfHead = this.getBoneHeadBl(`hindfoot_${side}`);
        const hfTail = this.getBoneTailBl(`hindfoot_${side}`);
        avgCur.add(hfHead.clone().add(hfTail).multiplyScalar(0.5));
        avgRest.add(side === "L" ? this.restFootAnchors.midL : this.restFootAnchors.midR);

        if (stanceLock) {
          minCurZ = Math.min(minCurZ, hfHead.z);
          minRestZ = Math.min(minRestZ, side === "L" ? this.restFootAnchors.ankleZL : this.restFootAnchors.ankleZR);
        } else {
          for (const seg of ["hindfoot", "midfoot", "forefoot", "toe_1_02"]) {
            const h = this.getBoneHeadBl(`${seg}_${side}`);
            const t = this.getBoneTailBl(`${seg}_${side}`);
            minCurZ = Math.min(minCurZ, h.z, t.z);
          }
          minRestZ = Math.min(minRestZ, side === "L" ? this.restFootAnchors.minZL : this.restFootAnchors.minZR);
        }
      }
      avgCur.divideScalar(sortedSides.length);
      avgRest.divideScalar(sortedSides.length);

      worldShift.x += avgRest.x - avgCur.x;
      worldShift.y += avgRest.y - avgCur.y;
      worldShift.z += minRestZ - minCurZ;
    }

    const targets: Partial<
      Record<
        "L" | "R",
        {
          ankleTarget: THREE.Vector3;
          rRoll: THREE.Matrix3;
          rollDeg: number;
          footLeft: THREE.Vector3;
        }
      >
    > = {};

    if (stanceLock && plantedSides.size > 0) {
      const fcg = this.schema.biomechanics?.foot_contact_geometry ?? {};
      const heelOffsetY = Number(fcg.heel_offset_y ?? 0.053);
      const ballOffsetY = Number(fcg.ball_offset_y ?? -0.127);
      const soleZ = Number(fcg.sole_z ?? 0);

      let minRollDz = Infinity;
      let anyRoll = false;
      for (const side of Array.from(plantedSides).sort()) {
        const rollDeg = Number(ikVals[`foot_roll_${side}`] ?? 0);
        const archDeg = Math.max(0, Number(microVals[`midfoot_arch_flexion_${side}`] ?? 0));
        const ankle0 = stanceLock[side].ankle;
        const fwd = stanceLock[side].fwd;
        const footLeft = new THREE.Vector3(0, 0, 1).cross(fwd).normalize();

        let rRoll = IDENTITY_MAT3.clone();
        let ankleTarget = ankle0.clone();
        let forefootCancelDeg = 0;

        if (rollDeg > 1e-4) {
          const pivot = new THREE.Vector3(ankle0.x, ankle0.y, soleZ).addScaledVector(fwd, -ballOffsetY);
          rRoll = rotVecMat3(footLeft, THREE.MathUtils.degToRad(rollDeg));
          ankleTarget = pivot.clone().add(ankle0.clone().sub(pivot).applyMatrix3(rRoll));
          forefootCancelDeg = rollDeg;
        } else if (rollDeg < -1e-4) {
          const pivot = new THREE.Vector3(ankle0.x, ankle0.y, soleZ).addScaledVector(fwd, -heelOffsetY);
          rRoll = rotVecMat3(footLeft, THREE.MathUtils.degToRad(rollDeg));
          ankleTarget = pivot.clone().add(ankle0.clone().sub(pivot).applyMatrix3(rRoll));
          forefootCancelDeg = 0;
        } else if (archDeg > 1e-4) {
          const archLiftDeg = -0.45 * archDeg;
          const pivot = new THREE.Vector3(ankle0.x, ankle0.y, soleZ).addScaledVector(fwd, -heelOffsetY);
          rRoll = rotVecMat3(footLeft, THREE.MathUtils.degToRad(archLiftDeg));
          ankleTarget = pivot.clone().add(ankle0.clone().sub(pivot).applyMatrix3(rRoll));
          forefootCancelDeg = archLiftDeg;
        }

        targets[side] = { ankleTarget, rRoll, rollDeg: forefootCancelDeg, footLeft };
        minRollDz = Math.min(minRollDz, ankleTarget.z - ankle0.z);
        anyRoll = true;
      }

      if (anyRoll && minRollDz > 0) {
        worldShift.z += minRollDz;
      }
    }

    this.setPoseLocLocal("pelvis", worldShift.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));

    const legStretch = { L: 0, R: 0 };
    if (stanceLock && (targets.L || targets.R)) {
      this.root.updateMatrixWorld(true);
      const pelvisWorldRot = boneRWorld.get("pelvis") ?? IDENTITY_MAT3;
      for (const side of ["L", "R"] as const) {
        const tgt = targets[side];
        if (!tgt) continue;
        legStretch[side] = this.solveLegIK(
          side,
          tgt.ankleTarget,
          stanceLock[side].fwd,
          pelvisWorldRot,
          tgt.rRoll,
          tgt.rollDeg,
          tgt.footLeft,
          boneRWorld,
          closedFemTwistRad[side],
          closedTibRad[side],
          null,
          THREE.MathUtils.degToRad(ikVals[`knee_in_${side}`] ?? 0)
        );
      }
    }

    const armStretch = { L: 0, R: 0 };
    if (groundContact === "hands_and_feet" && quadLock) {
      this.root.updateMatrixWorld(true);
      const ffMid = this.getBoneHeadBl("forefoot_L").add(this.getBoneHeadBl("forefoot_R")).multiplyScalar(0.5);
      const quadShift = quadLock.forefootMid.clone().sub(ffMid).add(pelvisExtraWorld);
      this.setPoseLocLocal("pelvis", quadShift.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
      this.root.updateMatrixWorld(true);
      this.keepToesFlat("L");
      this.keepToesFlat("R");
      for (const [side, sx] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const abd = microVals[`shoulder_abduction_${side}`] ?? 0;
        const flare = Math.max(0.12, Math.sin(THREE.MathUtils.degToRad(Math.max(0, abd - 10))));
        const elbowPole = new THREE.Vector3(sx * flare, 1, 0.1).normalize();
        armStretch[side] = this.solveArmIK(
          side,
          quadLock.hands[side].wrist,
          quadLock.hands[side].fwd,
          elbowPole,
          quadLock.hands[side].normal
        );
      }
    }

    this.root.updateMatrixWorld(true);
    this.applyPatellarGlide(microVals);

    let minFloorZ = 0;
    if (groundContact === "floor" && this.skinnedMesh) {
      this.root.updateMatrixWorld(true);
      // Match the baked support surface, including hip and knee correctives.
      this.applyPoseSpaceCorrectives(microVals, boneRWorld);
      const mz = this.computeMinZ();
      worldShift.z -= mz;
      this.setPoseLocLocal("pelvis", worldShift.clone().applyMatrix3(pelvisInfo.restWorldRotBlInv));
      this.root.updateMatrixWorld(true);
      minFloorZ = 0;
    } else {
      this.root.updateMatrixWorld(true);
      if (this.skinnedMesh) {
        if (groundContact === "hands_and_feet") {
          minFloorZ = Math.min(
            this.computeMinZ(this.footVertIdxs),
            this.computeMinZ(this.handVertIdxsL),
            this.computeMinZ(this.handVertIdxsR)
          );
        } else if (groundContact !== "none") {
          minFloorZ = this.computeMinZ(this.footVertIdxs);
        } else {
          minFloorZ = this.computeMinZ();
        }
      }
    }

    const selfDiag = this.applySelfPins(selfPinsA, selfPinsB, spanW, armStretch);
    this.applyPoseSpaceCorrectives(microVals, boneRWorld);

    // Compute runtime diagnostics
    const down = new THREE.Vector3(0, 0, -1);
    const forearmTiltDeg = { L: 0, R: 0 };
    for (const side of ["L", "R"] as const) {
      const faDir = this.getBoneHeadBl(`hand_${side}`).sub(this.getBoneHeadBl(`forearm_${side}`)).normalize();
      forearmTiltDeg[side] = THREE.MathUtils.radToDeg(faDir.angleTo(down));
    }

    let handDriftM = 0;
    let footDriftM = 0;
    if (quadLock) {
      handDriftM = Math.max(
        this.getBoneHeadBl("hand_L").distanceTo(quadLock.hands.L.wrist),
        this.getBoneHeadBl("hand_R").distanceTo(quadLock.hands.R.wrist)
      );
      const ffMidNow = this.getBoneHeadBl("forefoot_L").add(this.getBoneHeadBl("forefoot_R")).multiplyScalar(0.5);
      footDriftM = ffMidNow.distanceTo(quadLock.forefootMid);
    } else if (stanceLock) {
      for (const side of plantedSides) {
        const tgt = targets[side];
        if (tgt) {
          footDriftM = Math.max(footDriftM, this.getBoneHeadBl(`hindfoot_${side}`).distanceTo(tgt.ankleTarget));
        }
      }
    }

    return {
      minFloorZ,
      handDriftM,
      footDriftM,
      forearmTiltDeg,
      legStretch,
      armStretch,
      clampedDofs,
      selfPinErrorM: selfDiag.selfPinErrorM,
      selfPinActive: selfDiag.selfPinActive,
    };
  }
}
