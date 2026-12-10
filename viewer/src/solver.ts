import * as THREE from "three";
import type {
  CameraPreset,
  MotionCategory,
  MotionDifficulty,
  MotionProp,
  MuscleActivation,
} from "./viewer";

export type GroundContactMode =
  | "none"
  | "both_feet"
  | "left_foot"
  | "right_foot"
  | "floor"
  | "hands_and_feet";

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

export type EasingMode = "smooth" | "linear" | "ease_in" | "ease_out";

export interface MotionKeyframe {
  t: number;
  label?: string;
  cue?: string;
  easing?: EasingMode;
  pelvis_offset_m?: [number, number, number];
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
  category?: MotionCategory;
  equipment?: string[];
  focus?: string[];
  difficulty?: MotionDifficulty;
  tags?: string[];
  prop?: MotionProp;
  recommended_views?: CameraPreset[];
  muscles?: MuscleActivation;
  keyframes: MotionKeyframe[];
}

export interface SampledPose {
  microVals: Record<string, number>;
  ikVals: Record<string, number>;
  explicitMicroUnion: Set<string>;
  pelvisOffset: THREE.Vector3;
  clampedDofs: string[];
}

export interface StanceLockSide {
  ankle: THREE.Vector3;
  fwd: THREE.Vector3;
}

export interface QuadLockHandSide {
  wrist: THREE.Vector3;
  fwd: THREE.Vector3;
}

export interface MotionAnchors {
  groundContact: GroundContactMode;
  stanceLock: { L: StanceLockSide; R: StanceLockSide } | null;
  quadLock: {
    forefootMid: THREE.Vector3;
    hands: { L: QuadLockHandSide; R: QuadLockHandSide };
  } | null;
}

export interface PoseDiagnostics {
  minFloorZ: number;
  handDriftM: number;
  footDriftM: number;
  forearmTiltDeg: { L: number; R: number };
  legStretch: { L: number; R: number };
  armStretch: { L: number; R: number };
  clampedDofs: string[];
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

function easeT(u: number, mode: string = "smooth"): number {
  const c = Math.max(0, Math.min(1, u));
  if (mode === "linear") return c;
  if (mode === "ease_in") return c * c * (2 - c);
  if (mode === "ease_out") return 1 - (1 - c) * (1 - c);
  return c * c * (3 - 2 * c);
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
  private footVertIdxs = new Int32Array(0);
  private handVertIdxsL = new Int32Array(0);
  private handVertIdxsR = new Int32Array(0);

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
    const handPrefixes = ["hand_", "thumb_", "index_", "middle_", "ring_", "pinky_"];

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
      if (bName.startsWith("forefoot_") || bName.startsWith("toe_")) {
        footIdxs.push(i);
      } else if (handPrefixes.some((p) => bName.startsWith(p))) {
        if (bName.endsWith("_L")) handLIdxs.push(i);
        else if (bName.endsWith("_R")) handRIdxs.push(i);
      }
    }

    this.footVertIdxs = Int32Array.from(footIdxs);
    this.handVertIdxsL = Int32Array.from(handLIdxs);
    this.handVertIdxsR = Int32Array.from(handRIdxs);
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
    let minZ = Infinity;

    const evalVert = (i: number): void => {
      const vx = pos[i * 3 + 0];
      const vy = pos[i * 3 + 1];
      const vz = pos[i * 3 + 2];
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

  public sampleMotionAt(motion: MotionDocument, t: number): SampledPose {
    const kfs = motion.keyframes;
    if (kfs.length === 0) {
      return {
        microVals: {},
        ikVals: {},
        explicitMicroUnion: new Set<string>(),
        pelvisOffset: new THREE.Vector3(),
        clampedDofs: [],
      };
    }

    let a = kfs[0];
    let b = kfs[0];
    let w = 0;

    if (t <= kfs[0].t) {
      a = b = kfs[0];
    } else if (t >= kfs[kfs.length - 1].t) {
      a = b = kfs[kfs.length - 1];
    } else {
      a = kfs[0];
      b = kfs[kfs.length - 1];
      for (let i = 0; i < kfs.length - 1; i++) {
        if (kfs[i].t <= t && t <= kfs[i + 1].t) {
          a = kfs[i];
          b = kfs[i + 1];
          break;
        }
      }
      const span = Math.max(1e-6, b.t - a.t);
      w = easeT((t - a.t) / span, b.easing ?? "smooth");
    }

    const ea = this.expandKeyframeDofs(a.dofs ?? {});
    const eb = this.expandKeyframeDofs(b.dofs ?? {});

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

    // Scapulohumeral and coupled rhythms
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
          if (!allMicroKeys.has(tgt.dof)) {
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
    return { microVals, ikVals, explicitMicroUnion, pelvisOffset, clampedDofs };
  }

  private solveLegIK(
    side: "L" | "R",
    ankleTarget: THREE.Vector3,
    footFwd: THREE.Vector3,
    pelvisWorldRot: THREE.Matrix3,
    rRoll: THREE.Matrix3,
    rollDeg: number,
    footLeft: THREE.Vector3,
    boneRWorld: Map<string, THREE.Matrix3>,
    closedFemTwistRad: number,
    tibRad: number
  ): number {
    const sx = side === "L" ? 1 : -1;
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

    const rYaw = orthonormalWorldDelta(new THREE.Vector3(0, 0, -1), footFwd);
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
        .multiply(rotVecMat3(footLeft, -THREE.MathUtils.degToRad(rollDeg)))
        .multiply(rMidfootWorld)
        .multiply(rForefootFk);
    }
    this.setBoneLocalDelta(`forefoot_${side}`, rForefootRel);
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
    elbowPole: THREE.Vector3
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

    // Rest hand_L +X faces palmarly while hand_R +X faces dorsally; -sx aligns both palms to -Z down
    const colYH = handFwd.clone().normalize();
    const colXH = new THREE.Vector3(0, 0, -sx);
    const colZH = colXH.clone().cross(colYH).normalize();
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

    // Flatten thumb gently onto the floor plane while keeping authored finger spread intact
    const thDir = colYH.clone().multiplyScalar(0.65).addScaledVector(colZH, 0.76).normalize();
    let thX = colXH.clone();
    const thZ = thX.clone().cross(thDir).normalize();
    thX = thDir.clone().cross(thZ).normalize();
    this.setBoneTargetWorld(`thumb_01_${side}`, rHandWorld, mat3FromCols(thX, thDir, thZ));
    for (const seg of ["thumb_02_", "thumb_03_"]) {
      const tb = this.boneInfos.get(`${seg}${side}`);
      if (tb) tb.bone.quaternion.copy(tb.restLocalQuat);
    }

    return dist / (l1 + l2);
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
      const wElev = smoothstep((Math.max(flex, abd) - 55) / 115);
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
      return { groundContact, stanceLock: null, quadLock: null };
    }

    const s0 = this.sampleMotionAt(motion, 0);

    if (groundContact === "both_feet" || groundContact === "left_foot" || groundContact === "right_foot") {
      this.applyPose(
        s0.microVals,
        s0.pelvisOffset,
        groundContact,
        null,
        s0.ikVals,
        s0.explicitMicroUnion,
        null
      );
      this.root.updateMatrixWorld(true);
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
      };
    }

    if (groundContact === "hands_and_feet") {
      this.applyPose(
        s0.microVals,
        s0.pelvisOffset,
        "none",
        null,
        s0.ikVals,
        s0.explicitMicroUnion,
        null
      );
      this.root.updateMatrixWorld(true);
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

      const handXy: Record<"L" | "R", { x: number; y: number; fwd: THREE.Vector3 }> = {
        L: { x: 0, y: 0, fwd: new THREE.Vector3() },
        R: { x: 0, y: 0, fwd: new THREE.Vector3() },
      };
      for (const [side, sx] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const hPt = this.getBoneHeadBl(`hand_${side}`);
        const fwd = new THREE.Vector3(sx * 0.08, -0.997, 0).normalize();
        handXy[side] = { x: hPt.x, y: hPt.y, fwd };
        this.solveArmIK(
          side,
          new THREE.Vector3(hPt.x, hPt.y, 0.032),
          fwd,
          new THREE.Vector3(sx * 0.12, 1, 0.1).normalize()
        );
      }
      this.root.updateMatrixWorld(true);

      const minHandZL = this.computeMinZ(this.handVertIdxsL);
      const minHandZR = this.computeMinZ(this.handVertIdxsR);
      return {
        groundContact,
        stanceLock: null,
        quadLock: {
          forefootMid: forefootTarget,
          hands: {
            L: { wrist: new THREE.Vector3(handXy.L.x, handXy.L.y, 0.032 - minHandZL), fwd: handXy.L.fwd },
            R: { wrist: new THREE.Vector3(handXy.R.x, handXy.R.y, 0.032 - minHandZR), fwd: handXy.R.fwd },
          },
        },
      };
    }

    return { groundContact, stanceLock: null, quadLock: null };
  }

  public applyMotionAt(motion: MotionDocument, anchors: MotionAnchors, t: number): PoseDiagnostics {
    const sampled = this.sampleMotionAt(motion, t);
    return this.applyPose(
      sampled.microVals,
      sampled.pelvisOffset,
      motion.ground_contact ?? anchors.groundContact,
      anchors.stanceLock,
      sampled.ikVals,
      sampled.explicitMicroUnion,
      anchors.quadLock,
      sampled.clampedDofs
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
    clampedDofs: string[] = []
  ): PoseDiagnostics {
    const dofsSpec = this.schema.dofs;
    const microVals: Record<string, number> = { ...dofValues };

    const plantedSides = new Set<"L" | "R">();
    if (groundContact === "both_feet") {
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

    // Group DOFs by bone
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

    // Compute world-frame clinical rotations per bone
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

    // Humerothoracic compensation for clavicle + scapula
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
    }

    for (const [boneName, rWorld] of boneRWorld.entries()) {
      if (this.boneInfos.has(boneName)) {
        this.setBoneLocalDelta(boneName, rWorld);
      }
    }

    const pelvisInfo = this.boneInfos.get("pelvis")!;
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
          closedTibRad[side]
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
          elbowPole
        );
      }
    }

    this.root.updateMatrixWorld(true);
    this.applyPatellarGlide(microVals);

    let minFloorZ = 0;
    if (groundContact === "floor" && this.skinnedMesh) {
      this.root.updateMatrixWorld(true);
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
    };
  }
}
