import {
  ACCESSORY_VALID_ATTACHES, MOTION_PROPS, SHAPE_NAMES, isCameraPreset, isShapeWeights,
  heldByEnds, readCaneTip, readGazeTarget, readRollerTravel, requiresBandPole, teachingHash, validateTeaching, type ShapeWeights, type TravelAxis,
} from "./registry.js";
import { sampleGazeTarget } from "./gaze.js";
import { bindTabs } from "./tabs";
import {
  easeT,
  interpolateShapeWeights,
  sampleTravel,
  type AccessoryAttach,
  type AccessoryKind,
  type AccessorySpec,
  type ApparatusKind,
  type ApparatusSpec,
  type EasingMode,
  type FloorPinId,
  type GroundContactMode,
  type MotionDocument,
  type MotionKeyframe,
  type PoseDiagnostics,
  type RigSchema,
  type SelfPinEffector,
  type SelfPinMode,
  type SelfPinSpec,
  type SelfPinTarget,
  type SurfacePinContact,
  type SurfacePinEffector,
  type SurfacePinSpec,
} from "./solver";
import {
  type CameraPreset,
  type FrameState,
  type MotionCategory,
  type MotionDifficulty,
  type MotionEntry,
  type MotionManifest,
  type MotionProp,
  type MovementViewer,
  type MuscleActivation,
  type MuscleZoneSpec,
} from "./viewer";

export type StudioPresetKind = "standing" | "plank" | "seated_90_90" | "bar_hang" | "bench_split";
export type InspectorTab = "joints" | "muscles";

export interface DofControlItem {
  key: string;
  label: string;
  bilateral: boolean;
  isMacro?: boolean;
  isIk?: boolean;
  shape?: keyof ShapeWeights;
  micro?: boolean;
}

export interface StudioAccordionSpec {
  id: string;
  title: string;
  microLabel?: string;
  items: DofControlItem[];
}

export const STUDIO_ACCORDIONS: StudioAccordionSpec[] = [
  {
    id: "pelvis",
    title: "Pelvis & Stance / Ground",
    items: [
      { key: "pelvis_anterior_tilt", label: "Pelvis Post – Ant Tilt", bilateral: false },
      { key: "pelvis_lateral_tilt", label: "Pelvis Tilt R – L High", bilateral: false },
      { key: "pelvis_rotation_left", label: "Pelvis Rot R – L", bilateral: false },
      { key: "foot_roll", label: "Foot Roll Toe Lift – Heel Rise", bilateral: true, isIk: true },
    ],
  },
  {
    id: "spine",
    title: "Spine & Neck",
    microLabel: "Expand Micro Segments",
    items: [
      { key: "spine_flexion", label: "Full Spine Ext – Flex", bilateral: false, isMacro: true },
      { key: "spine_lateral_flexion_left", label: "Full Spine Bend R – L", bilateral: false, isMacro: true },
      { key: "spine_rotation_left", label: "Full Spine Rot R – L", bilateral: false, isMacro: true },
      { key: "lumbar_flexion", label: "Lumbar Ext – Flex", bilateral: false, isMacro: true },
      { key: "lumbar_lateral_flexion_left", label: "Lumbar Bend R – L", bilateral: false, isMacro: true },
      { key: "lumbar_rotation_left", label: "Lumbar Rot R – L", bilateral: false, isMacro: true },
      { key: "thoracic_flexion", label: "Thoracic Ext – Flex", bilateral: false, isMacro: true },
      { key: "thoracic_lateral_flexion_left", label: "Thoracic Bend R – L", bilateral: false, isMacro: true },
      { key: "thoracic_rotation_left", label: "Thoracic Rot R – L", bilateral: false, isMacro: true },
      { key: "neck_flexion", label: "Neck Ext – Flex", bilateral: false, isMacro: true },
      { key: "neck_lateral_flexion_left", label: "Neck Bend R – L", bilateral: false, isMacro: true },
      { key: "neck_rotation_left", label: "Neck Rot R – L", bilateral: false, isMacro: true },

      { key: "lumbar_lower_flexion", label: "Lumbar Lower Ext – Flex", bilateral: false, micro: true },
      { key: "lumbar_lower_lateral_flexion_left", label: "Lumbar Lower Bend R – L", bilateral: false, micro: true },
      { key: "lumbar_lower_rotation_left", label: "Lumbar Lower Rot R – L", bilateral: false, micro: true },
      { key: "lumbar_upper_flexion", label: "Lumbar Upper Ext – Flex", bilateral: false, micro: true },
      { key: "lumbar_upper_lateral_flexion_left", label: "Lumbar Upper Bend R – L", bilateral: false, micro: true },
      { key: "lumbar_upper_rotation_left", label: "Lumbar Upper Rot R – L", bilateral: false, micro: true },
      { key: "thoracic_lower_flexion", label: "Thoracic Lower Ext – Flex", bilateral: false, micro: true },
      { key: "thoracic_lower_lateral_flexion_left", label: "Thoracic Lower Bend R – L", bilateral: false, micro: true },
      { key: "thoracic_lower_rotation_left", label: "Thoracic Lower Rot R – L", bilateral: false, micro: true },
      { key: "thoracic_mid_flexion", label: "Thoracic Mid Ext – Flex", bilateral: false, micro: true },
      { key: "thoracic_mid_lateral_flexion_left", label: "Thoracic Mid Bend R – L", bilateral: false, micro: true },
      { key: "thoracic_mid_rotation_left", label: "Thoracic Mid Rot R – L", bilateral: false, micro: true },
      { key: "thoracic_upper_flexion", label: "Thoracic Upper Ext – Flex", bilateral: false, micro: true },
      { key: "thoracic_upper_lateral_flexion_left", label: "Thoracic Upper Bend R – L", bilateral: false, micro: true },
      { key: "thoracic_upper_rotation_left", label: "Thoracic Upper Rot R – L", bilateral: false, micro: true },
      { key: "neck_lower_flexion", label: "Neck Lower Ext – Flex", bilateral: false, micro: true },
      { key: "neck_lower_lateral_flexion_left", label: "Neck Lower Bend R – L", bilateral: false, micro: true },
      { key: "neck_lower_rotation_left", label: "Neck Lower Rot R – L", bilateral: false, micro: true },
      { key: "neck_upper_flexion", label: "Neck Upper Ext – Flex", bilateral: false, micro: true },
      { key: "neck_upper_lateral_flexion_left", label: "Neck Upper Bend R – L", bilateral: false, micro: true },
      { key: "neck_upper_rotation_left", label: "Neck Upper Rot R – L", bilateral: false, micro: true },
      { key: "head_flexion", label: "Head Ext – Flex", bilateral: false, micro: true },
      { key: "head_lateral_flexion_left", label: "Head Bend R – L", bilateral: false, micro: true },
      { key: "head_rotation_left", label: "Head Rot R – L", bilateral: false, micro: true },
    ],
  },
  {
    id: "shoulders",
    title: "Shoulders & Arms",
    microLabel: "Expand Fingers & Arm Micro",
    items: [
      { key: "clavicle_elevation", label: "Clavicle Dep – Elev", bilateral: true },
      { key: "clavicle_protraction", label: "Clavicle Retract – Protract", bilateral: true },
      { key: "clavicle_posterior_rotation", label: "Clavicle Ant – Post Rot", bilateral: true },
      { key: "scapula_upward_rotation", label: "Scapula Down – Up Rot", bilateral: true },
      { key: "scapula_protraction", label: "Scapula Retract – Protract", bilateral: true },
      { key: "scapula_posterior_tilt", label: "Scapula Ant – Post Tilt", bilateral: true },
      { key: "shoulder_flexion", label: "Shoulder Ext – Flex", bilateral: true },
      { key: "shoulder_abduction", label: "Shoulder Add – Abd", bilateral: true },
      { key: "shoulder_external_rotation", label: "Shoulder IR – ER", bilateral: true, isMacro: true },
      { key: "shoulder_axial_rotation", label: "Shoulder IR – ER (fixed elbow)", bilateral: true, isIk: true },
      { key: "elbow_flexion", label: "Elbow Flexion", bilateral: true },
      { key: "forearm_pronation", label: "Forearm Sup – Pron", bilateral: true, isMacro: true },
      { key: "wrist_flexion", label: "Wrist Ext – Flex", bilateral: true },
      { key: "wrist_radial_deviation", label: "Wrist Ulnar – Radial Dev", bilateral: true },
      { key: "hand_grip", label: "Hand Open – Grip", bilateral: true, isMacro: true },
      { key: "hand_fist", label: "Hand Fist", bilateral: true, isMacro: true },
      { key: "hand_pinch", label: "Hand Pinch", bilateral: true, isMacro: true },
      { key: "hand_spread", label: "Hand Squeeze – Spread", bilateral: true, isMacro: true },

      { key: "shoulder_proximal_external_rotation", label: "Shoulder Prox IR – ER", bilateral: true, micro: true },
      { key: "upper_arm_twist_external", label: "Upper Arm Twist IR – ER", bilateral: true, micro: true },
      { key: "forearm_proximal_pronation", label: "Forearm Prox Sup – Pron", bilateral: true, micro: true },
      { key: "forearm_distal_pronation", label: "Forearm Distal Sup – Pron", bilateral: true, micro: true },
      { key: "palm_pinky_cup", label: "Palm Pinky Flat – Cup", bilateral: true, micro: true },
      { key: "palm_pinky_adduction", label: "Palm Pinky Abd – Add", bilateral: true, micro: true },
      { key: "thumb_cmc_flexion", label: "Thumb CMC Ext – Flex", bilateral: true, micro: true },
      { key: "thumb_cmc_abduction", label: "Thumb CMC Add – Abd", bilateral: true, micro: true },
      { key: "thumb_cmc_opposition", label: "Thumb CMC Retro – Oppose", bilateral: true, micro: true },
      { key: "thumb_mcp_flexion", label: "Thumb MCP Ext – Flex", bilateral: true, micro: true },
      { key: "thumb_ip_flexion", label: "Thumb IP Ext – Flex", bilateral: true, micro: true },
      { key: "index_convergence", label: "Index Diverge – Converge", bilateral: true, micro: true },
      { key: "index_mcp_flexion", label: "Index MCP Ext – Flex", bilateral: true, micro: true },
      { key: "index_abduction", label: "Index Add – Abd", bilateral: true, micro: true },
      { key: "index_pip_flexion", label: "Index PIP Ext – Flex", bilateral: true, micro: true },
      { key: "index_dip_flexion", label: "Index DIP Ext – Flex", bilateral: true, micro: true },
      { key: "middle_mcp_flexion", label: "Middle MCP Ext – Flex", bilateral: true, micro: true },
      { key: "middle_abduction", label: "Middle Add – Abd", bilateral: true, micro: true },
      { key: "middle_pip_flexion", label: "Middle PIP Ext – Flex", bilateral: true, micro: true },
      { key: "middle_dip_flexion", label: "Middle DIP Ext – Flex", bilateral: true, micro: true },
      { key: "ring_convergence", label: "Ring Diverge – Converge", bilateral: true, micro: true },
      { key: "ring_mcp_flexion", label: "Ring MCP Ext – Flex", bilateral: true, micro: true },
      { key: "ring_abduction", label: "Ring Add – Abd", bilateral: true, micro: true },
      { key: "ring_pip_flexion", label: "Ring PIP Ext – Flex", bilateral: true, micro: true },
      { key: "ring_dip_flexion", label: "Ring DIP Ext – Flex", bilateral: true, micro: true },
      { key: "pinky_convergence", label: "Pinky Diverge – Converge", bilateral: true, micro: true },
      { key: "pinky_mcp_flexion", label: "Pinky MCP Ext – Flex", bilateral: true, micro: true },
      { key: "pinky_abduction", label: "Pinky Add – Abd", bilateral: true, micro: true },
      { key: "pinky_pip_flexion", label: "Pinky PIP Ext – Flex", bilateral: true, micro: true },
      { key: "pinky_dip_flexion", label: "Pinky DIP Ext – Flex", bilateral: true, micro: true },
    ],
  },
  {
    id: "hips",
    title: "Hips & Knees",
    microLabel: "Expand Micro Segments",
    items: [
      { key: "hip_flexion", label: "Hip Ext – Flex", bilateral: true },
      { key: "hip_abduction", label: "Hip Add – Abd", bilateral: true },
      { key: "hip_external_rotation", label: "Hip IR – ER", bilateral: true, isMacro: true },
      { key: "knee_flexion", label: "Knee Flexion", bilateral: true },
      { key: "tibial_external_rotation", label: "Tibial IR – ER", bilateral: true },

      { key: "hip_proximal_external_rotation", label: "Hip Prox IR – ER", bilateral: true, micro: true },
      { key: "thigh_twist_external", label: "Thigh Twist IR – ER", bilateral: true, micro: true },
    ],
  },
  {
    id: "feet",
    title: "Feet & Toes",
    microLabel: "Expand Individual Toes & Foot Micro",
    items: [
      { key: "ankle_dorsiflexion", label: "Ankle Plantar – Dorsiflex", bilateral: true },
      { key: "ankle_inversion", label: "Ankle Ever – Invert", bilateral: true },
      { key: "foot_arch_dome", label: "Foot Arch Flat – Dome", bilateral: true, isMacro: true },
      { key: "toe_extension", label: "Toes Flex – Ext", bilateral: true, isMacro: true },
      { key: "toe_curl", label: "Toes Ext – Curl", bilateral: true, isMacro: true },
      { key: "toe_splay", label: "Toes Pinch – Splay", bilateral: true, isMacro: true },

      { key: "midfoot_arch_flexion", label: "Midfoot Flat – Arch", bilateral: true, micro: true },
      { key: "midfoot_supination", label: "Midfoot Pron – Sup", bilateral: true, micro: true },
      { key: "forefoot_dorsiflexion", label: "Forefoot Plantar – Dorsi", bilateral: true, micro: true },
      { key: "forefoot_inversion", label: "Forefoot Ever – Invert", bilateral: true, micro: true },
      { key: "toe_1_01_extension", label: "Toe 1 (Big) MCP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_1_abduction", label: "Toe 1 Add – Abd", bilateral: true, micro: true },
      { key: "toe_1_02_extension", label: "Toe 1 IP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_2_01_extension", label: "Toe 2 MCP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_2_abduction", label: "Toe 2 Add – Abd", bilateral: true, micro: true },
      { key: "toe_2_02_extension", label: "Toe 2 DIP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_3_01_extension", label: "Toe 3 MCP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_3_abduction", label: "Toe 3 Add – Abd", bilateral: true, micro: true },
      { key: "toe_3_02_extension", label: "Toe 3 DIP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_4_01_extension", label: "Toe 4 MCP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_4_abduction", label: "Toe 4 Add – Abd", bilateral: true, micro: true },
      { key: "toe_4_02_extension", label: "Toe 4 DIP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_5_01_extension", label: "Toe 5 (Pinky) MCP Flex – Ext", bilateral: true, micro: true },
      { key: "toe_5_abduction", label: "Toe 5 Add – Abd", bilateral: true, micro: true },
      { key: "toe_5_02_extension", label: "Toe 5 DIP Flex – Ext", bilateral: true, micro: true },
    ],
  },
];

const GROUND_CONTACTS: GroundContactMode[] = [
  "both_feet",
  "left_foot",
  "right_foot",
  "hands_and_feet",
  "floor",
  "none",
];

const GROUND_CONTACT_LABELS: Record<GroundContactMode, string> = {
  both_feet: "both_feet (Stance IK)",
  left_foot: "left_foot (Single-Leg IK)",
  right_foot: "right_foot (Single-Leg IK)",
  hands_and_feet: "hands_and_feet (Quad Lock IK)",
  floor: "floor (Lowest Vert Flush)",
  none: "none (Floating / Neutral)",
};

const FLOOR_PIN_ORDER: FloorPinId[] = [
  "sit_bones",
  "foot_L",
  "foot_R",
  "heel_L",
  "heel_R",
  "shin_L",
  "shin_R",
  "hand_L",
  "hand_R",
];
const VALID_FLOOR_PINS = new Set<FloorPinId>(FLOOR_PIN_ORDER);
const LEFT_LEG_PINS: FloorPinId[] = ["foot_L", "heel_L", "shin_L"];
const RIGHT_LEG_PINS: FloorPinId[] = ["foot_R", "heel_R", "shin_R"];

function orderFloorPins(pins: Iterable<FloorPinId>): FloorPinId[] {
  const s = new Set(pins);
  return FLOOR_PIN_ORDER.filter((p) => s.has(p));
}

function resolveKeyframePins(doc: MotionDocument, kfIdx: number): Set<FloorPinId> {
  const kf = doc.keyframes[kfIdx];
  const raw = kf?.floor_pins !== undefined ? kf.floor_pins : (doc.floor_pins ?? []);
  return new Set<FloorPinId>(raw);
}

function materializeKeyframeFloorPins(doc: MotionDocument): void {
  if (doc.floor_pins === undefined) return;
  const base = orderFloorPins(doc.floor_pins);
  for (const kf of doc.keyframes) {
    if (kf.floor_pins === undefined) {
      kf.floor_pins = [...base];
    }
  }
  delete doc.floor_pins;
}

const SELF_PIN_EFFECTORS: SelfPinEffector[] = ["hand_L", "hand_R", "elbow_L", "elbow_R"];
const SELF_PIN_EFFECTOR_LABELS: Record<SelfPinEffector, string> = {
  hand_L: "Hand L",
  hand_R: "Hand R",
  elbow_L: "Elbow L",
  elbow_R: "Elbow R",
};
const SELF_PIN_TARGETS: SelfPinTarget[] = [
  "hand_L",
  "hand_R",
  "forearm_L",
  "forearm_R",
  "foot_L",
  "foot_R",
  "ankle_L",
  "ankle_R",
  "shin_L",
  "shin_R",
  "knee_L",
  "knee_R",
  "thigh_L",
  "thigh_R",
  "hip_L",
  "hip_R",
  "chest",
  "occiput",
];
const SELF_PIN_TARGET_LABELS: Record<SelfPinTarget, string> = {
  hand_L: "Hand L",
  hand_R: "Hand R",
  forearm_L: "Forearm L",
  forearm_R: "Forearm R",
  foot_L: "Foot L (Instep)",
  foot_R: "Foot R (Instep)",
  ankle_L: "Ankle L",
  ankle_R: "Ankle R",
  shin_L: "Shin L",
  shin_R: "Shin R",
  knee_L: "Knee L",
  knee_R: "Knee R",
  thigh_L: "Thigh L",
  thigh_R: "Thigh R",
  hip_L: "Hip L",
  hip_R: "Hip R",
  chest: "Chest",
  occiput: "Occiput",
};
const SELF_PIN_MODES: SelfPinMode[] = ["grab", "palm", "touch"];
const VALID_SELF_PIN_EFFECTORS = new Set<SelfPinEffector>(SELF_PIN_EFFECTORS);
const VALID_SELF_PIN_TARGETS = new Set<SelfPinTarget>(SELF_PIN_TARGETS);
const VALID_SELF_PIN_MODES = new Set<SelfPinMode>(SELF_PIN_MODES);
const SAME_ARM_FORBIDDEN_TARGETS: Record<"L" | "R", Set<SelfPinTarget>> = {
  L: new Set<SelfPinTarget>(["hand_L", "forearm_L"]),
  R: new Set<SelfPinTarget>(["hand_R", "forearm_R"]),
};

const APPARATUS_ID_RE = /^[a-z0-9_-]+$/;
const VALID_APPARATUS_KINDS = new Set<ApparatusKind>(["bench", "box", "wall", "bar", "slant_board", "yoga_block", "pole", "stability_ball", "balance_dome", "balance_platform", "foam_roller"]);
const VALID_SURFACE_PIN_EFFECTORS = new Set<SurfacePinEffector>([
  "sit_bones",
  "foot_L",
  "foot_R",
  "heel_L",
  "heel_R",
  "shin_L",
  "shin_R",
  "hand_L",
  "hand_R",
  "elbow_L",
  "elbow_R",
]);
const VALID_SURFACE_PIN_CONTACTS = new Set<SurfacePinContact>([
  "sole",
  "instep",
  "heel",
  "shin",
  "palm",
  "grip",
  "elbow",
  "sit",
]);

const APPARATUS_KINDS: ApparatusKind[] = ["bench", "box", "wall", "bar", "slant_board", "yoga_block", "pole", "stability_ball", "balance_dome", "balance_platform", "foam_roller"];
const APPARATUS_KIND_LABELS: Record<ApparatusKind, string> = {
  bench: "Bench",
  box: "Box",
  wall: "Wall",
  bar: "Pull-Up Bar",
  slant_board: "Slant Board",
  yoga_block: "Yoga Block",
  stability_ball: "Stability Ball",
  balance_dome: "Balance Dome",
  foam_roller: "Foam Roller",
  balance_platform: "Balance Dome (Flat Side Up)",
  pole: "Pole / Dowel",
};
const apparatusLabel = ({ kind, look }: ApparatusSpec) =>
  kind === "yoga_block" && look === "towel" ? "Folded towel" : APPARATUS_KIND_LABELS[kind];
const APPARATUS_SOLVER_DEFAULTS: Record<
  ApparatusKind,
  { size_m: [number, number, number]; position_m: [number, number, number]; slope_deg?: number }
> = {
  bench: { size_m: [0.32, 1.15, 0.45], position_m: [0, 0, 0] },
  box: { size_m: [0.55, 0.55, 0.4], position_m: [0, 0, 0] },
  wall: { size_m: [1.8, 0.08, 2.3], position_m: [0, 0, 0] },
  bar: { size_m: [1.3, 0.032, 0.032], position_m: [0, -0.05, 2.18] },
  slant_board: { size_m: [0.46, 0.4, 0.16], position_m: [0, 0, 0], slope_deg: 20 },
  yoga_block: { size_m: [0.23, 0.15, 0.09], position_m: [0, 0, 0] },
  stability_ball: { size_m: [0.6, 0.6, 0.6], position_m: [0, 0, 0] },
  balance_dome: { size_m: [0.62, 0.62, 0.23], position_m: [0, 0, 0] },
  foam_roller: { size_m: [0.45, 0.12, 0.12], position_m: [0, 0, 0] },
  balance_platform: { size_m: [0.62, 0.62, 0.23], position_m: [0, 0, 0] },
  pole: { size_m: [0.028, 0.028, 1.5], position_m: [0, -0.35, 0] },
};
const APPARATUS_NEW_DEFAULTS: Record<
  ApparatusKind,
  { size_m: [number, number, number]; position_m: [number, number, number]; slope_deg?: number }
> = {
  bench: { size_m: [0.32, 1.15, 0.45], position_m: [0, 0.72, 0] },
  box: { size_m: [0.55, 0.55, 0.4], position_m: [0, -0.45, 0] },
  wall: { size_m: [1.8, 0.08, 2.3], position_m: [0, 0.165, 0] },
  bar: { size_m: [1.3, 0.032, 0.032], position_m: [0, -0.05, 2.22] },
  slant_board: { size_m: [0.46, 0.4, 0.16], position_m: [0, -0.08, 0], slope_deg: 20 },
  yoga_block: { size_m: [0.23, 0.15, 0.09], position_m: [0, -0.35, 0] },
  stability_ball: { size_m: [0.6, 0.6, 0.6], position_m: [0, 0, 0] },
  balance_dome: { size_m: [0.62, 0.62, 0.23], position_m: [0, 0, 0] },
  foam_roller: { size_m: [0.45, 0.12, 0.12], position_m: [0, 0, 0] },
  balance_platform: { size_m: [0.62, 0.62, 0.23], position_m: [0, 0, 0] },
  pole: { size_m: [0.028, 0.028, 1.5], position_m: [0, -0.45, 0] },
};

const ACCESSORY_KINDS: AccessoryKind[] = [
  "dumbbell",
  "kettlebell",
  "yoga_block",
  "indian_club",
  "thigh_band",
  "dowel",
  "sandbag",
  "sled",
  "cane",
  "ankle_weight",
  "stability_ball", "slider", "resistance_band",
];
const ACCESSORY_KIND_LABELS: Record<AccessoryKind, string> = {
  dumbbell: "Dumbbell",
  kettlebell: "Kettlebell",
  yoga_block: "Yoga Block",
  indian_club: "Indian Club",
  thigh_band: "Thigh Band",
  dowel: "Dowel",
  stability_ball: "Stability Ball",
  slider: "Slider",
  ankle_weight: "Ankle Weight",
  resistance_band: "Resistance Band",
  sandbag: "Sandbag",
  sled: "Sled with Waist Belt",
  cane: "Cane",
};
const ENDS_HOLD = "both_hands:ends";
const ACCESSORY_ATTACH_LABELS: Record<AccessoryAttach, string> = {
  both_hands: "Both Hands (Double / Grip)",
  hand_L: "Left Hand",
  hand_R: "Right Hand",
  between_hands: "Between Hands",
  between_knees: "Between Knees",
  thighs: "Around Thighs",
  hip_L: "Left Hip Crease",
  hip_R: "Right Hip Crease",
  foot_R: "Right Foot",
  foot_L: "Left Foot",
  both_feet: "Both Feet",
  between_toes: "Between Big Toes",
  toe_R: "Right Big Toe to Right Hand",
  toe_L: "Left Big Toe to Left Hand",
  heel_R: "Right Heel",
  heel_L: "Left Heel",
  both_heels: "Both Heels",
  ankle_R: "Right Ankle",
  ankle_L: "Left Ankle",
  wrist_to_pole_R: "Right Wrist Cuff to Pole",
  wrist_to_pole_L: "Left Wrist Cuff to Pole",
  foot_over_shoulder_R: "Right Foot over Right Shoulder to Left Hand",
  foot_over_shoulder_L: "Left Foot over Left Shoulder to Right Hand",
  ankle_glide_to_pole_R: "Right Ankle Glide to Rear Pole",
  ankle_glide_to_pole_L: "Left Ankle Glide to Rear Pole",
  ankle_to_pole_R: "Right Ankle Cuff to Pole",
  ankle_to_pole_L: "Left Ankle Cuff to Pole",
  forefoot_to_pole_R: "Right Forefoot to Pole",
  forefoot_to_pole_L: "Left Forefoot to Pole",
  forefoot_to_hands_R: "Right Forefoot to Both Hands",
  forefoot_to_hands_L: "Left Forefoot to Both Hands",
  between_forefeet: "Between Forefeet",
  behind_shins: "Behind Both Shins to Pole",
  proximal_thigh_to_pole_R: "Right Upper Thigh to Pole",
  proximal_thigh_to_pole_L: "Left Upper Thigh to Pole",
  pelvis: "Across Pelvis",
};

const SURFACE_PIN_EFFECTORS: SurfacePinEffector[] = [
  "sit_bones",
  "foot_L",
  "foot_R",
  "heel_L",
  "heel_R",
  "shin_L",
  "shin_R",
  "hand_L",
  "hand_R",
  "elbow_L",
  "elbow_R",
];
const SURFACE_PIN_EFFECTOR_LABELS: Record<SurfacePinEffector, string> = {
  sit_bones: "Sit Bones",
  foot_L: "Foot L",
  foot_R: "Foot R",
  heel_L: "Heel L",
  heel_R: "Heel R",
  shin_L: "Shin L",
  shin_R: "Shin R",
  hand_L: "Hand L",
  hand_R: "Hand R",
  elbow_L: "Elbow L",
  elbow_R: "Elbow R",
};
const SURFACE_PIN_CONTACT_LABELS: Record<SurfacePinContact, string> = {
  sole: "Sole",
  instep: "Instep",
  heel: "Heel",
  shin: "Shin",
  palm: "Palm",
  grip: "Grip",
  elbow: "Elbow",
  sit: "Sit",
};
const SURFACE_PIN_CONTACTS_FOR_EFFECTOR: Record<SurfacePinEffector, SurfacePinContact[]> = {
  sit_bones: ["sit"],
  foot_L: ["sole", "instep", "heel"],
  foot_R: ["sole", "instep", "heel"],
  heel_L: ["heel", "sole"],
  heel_R: ["heel", "sole"],
  shin_L: ["shin"],
  shin_R: ["shin"],
  hand_L: ["palm", "grip"],
  hand_R: ["palm", "grip"],
  elbow_L: ["elbow"],
  elbow_R: ["elbow"],
};

function cloneApparatus(list?: ApparatusSpec[]): ApparatusSpec[] | undefined {
  if (list === undefined) return undefined;
  return list.map((item) => ({
    id: item.id,
    kind: item.kind,
    ...(item.position_m ? { position_m: [...item.position_m] as [number, number, number] } : {}),
    ...(item.size_m ? { size_m: [...item.size_m] as [number, number, number] } : {}),
    ...(item.yaw_deg !== undefined ? { yaw_deg: item.yaw_deg } : {}),
    ...(item.slope_deg !== undefined ? { slope_deg: item.slope_deg } : {}),
    ...(item.look ? { look: item.look } : {}),
    ...(item.travel ? { travel: item.travel.map(key => ({ ...key })) } : {}),
    ...(item.travel_axis ? { travel_axis: item.travel_axis } : {}),
  }));
}

function cloneAccessories(list?: AccessorySpec[]): AccessorySpec[] | undefined {
  if (list === undefined) return undefined;
  return structuredClone(list);
}

function normalizeAccessories(list?: AccessorySpec[]): AccessorySpec[] | undefined {
  if (list === undefined) return undefined;
  const seen = new Set<string>();
  const out: AccessorySpec[] = [];
  for (const item of list) {
    const key = `${item.kind}:${item.attach}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(structuredClone(item));
  }
  return out;
}

function cloneSurfacePins(pins?: SurfacePinSpec[]): SurfacePinSpec[] | undefined {
  if (pins === undefined) return undefined;
  return pins.map((p) => ({
    effector: p.effector,
    surface: p.surface,
    ...(p.contact !== undefined ? { contact: p.contact } : {}),
    ...(p.offset_m ? { offset_m: [...p.offset_m] as [number, number, number] } : {}),
    ...(p.weight !== undefined ? { weight: p.weight } : {}),
  }));
}

function cloneSelfPins(pins?: SelfPinSpec[]): SelfPinSpec[] | undefined {
  if (pins === undefined) return undefined;
  return pins.map((p) => ({
    effector: p.effector,
    target: p.target,
    ...(p.mode !== undefined ? { mode: p.mode } : {}),
    ...(p.offset_m ? { offset_m: [...p.offset_m] as [number, number, number] } : {}),
    ...(p.weight !== undefined ? { weight: p.weight } : {}),
  }));
}

function normalizeSelfPins(pins: Iterable<SelfPinSpec>): SelfPinSpec[] {
  const byEff = new Map<SelfPinEffector, SelfPinSpec>();
  for (const p of pins) {
    const clean: SelfPinSpec = {
      effector: p.effector,
      target: p.target,
    };
    const effIsElbow = p.effector.startsWith("elbow_");
    const mode = effIsElbow ? "touch" : (p.mode ?? "grab");
    if (mode !== "grab" || effIsElbow) clean.mode = mode;
    if (
      p.offset_m &&
      (Math.abs(p.offset_m[0]) >= 1e-4 || Math.abs(p.offset_m[1]) >= 1e-4 || Math.abs(p.offset_m[2]) >= 1e-4)
    ) {
      clean.offset_m = [roundNum(p.offset_m[0], 4), roundNum(p.offset_m[1], 4), roundNum(p.offset_m[2], 4)];
    }
    const w = p.weight ?? 1.0;
    if (Math.abs(w - 1.0) >= 1e-4) clean.weight = roundNum(Math.max(0, Math.min(1, w)), 2);
    byEff.set(p.effector, clean);
  }
  const out: SelfPinSpec[] = [];
  for (const eff of SELF_PIN_EFFECTORS) {
    const p = byEff.get(eff);
    if (p) out.push(p);
  }
  return out;
}

function resolveKeyframeSelfPins(doc: MotionDocument, kfIdx: number): SelfPinSpec[] {
  const kf = doc.keyframes[kfIdx];
  const raw = kf?.self_pins !== undefined ? kf.self_pins : (doc.self_pins ?? []);
  return cloneSelfPins(raw) ?? [];
}

function materializeKeyframeSelfPins(doc: MotionDocument): void {
  if (doc.self_pins === undefined) return;
  const base = cloneSelfPins(doc.self_pins) ?? [];
  for (const kf of doc.keyframes) {
    if (kf.self_pins === undefined) {
      kf.self_pins = cloneSelfPins(base) ?? [];
    }
  }
  delete doc.self_pins;
}

function mirrorSideSuffix(name: string): string {
  if (name.endsWith("_L")) return `${name.slice(0, -2)}_R`;
  if (name.endsWith("_R")) return `${name.slice(0, -2)}_L`;
  return name;
}

function isMirroredSignMidlineDof(key: string): boolean {
  return (
    key === "pelvis_lateral_tilt" ||
    key.endsWith("_lateral_flexion_left") ||
    key.endsWith("_rotation_left")
  );
}

/**
 * Mirrors all L/R DOFs, signed midline lateral/rotational DOFs, world heading, pelvis X offset, pins, and muscles in-place.
 */
export function mirrorKeyframePose(kf: MotionKeyframe, _doc: MotionDocument, schema: RigSchema): void {
  const mirroredDofs: Record<string, number> = {};
  for (const [k, rawVal] of Object.entries(kf.dofs ?? {})) {
    if (k.endsWith("_L") || k.endsWith("_R")) {
      mirroredDofs[mirrorSideSuffix(k)] = roundNum(rawVal, 2);
    } else if (isMirroredSignMidlineDof(k)) {
      let nextVal = roundNum(-rawVal, 2);
      const spec = schema.dofs[k] ?? schema.macro_dofs?.[k] ?? schema.ik_dofs?.[k];
      if (spec) {
        nextVal = roundNum(Math.max(spec.min_deg, Math.min(spec.max_deg, nextVal)), 2);
      }
      mirroredDofs[k] = nextVal;
    } else {
      mirroredDofs[k] = roundNum(rawVal, 2);
    }
  }
  kf.dofs = mirroredDofs;
  if (kf.heading_deg !== undefined) kf.heading_deg = -kf.heading_deg;

  if (kf.pelvis_offset_m) {
    kf.pelvis_offset_m = [
      roundNum(-kf.pelvis_offset_m[0], 4),
      roundNum(kf.pelvis_offset_m[1], 4),
      roundNum(kf.pelvis_offset_m[2], 4),
    ];
  }

  if (kf.floor_pins !== undefined) {
    kf.floor_pins = orderFloorPins(kf.floor_pins.map((fp) => mirrorSideSuffix(fp) as FloorPinId));
  }

  if (kf.self_pins !== undefined) {
    kf.self_pins = normalizeSelfPins(
      kf.self_pins.map((sp) => ({
        ...sp,
        effector: mirrorSideSuffix(sp.effector) as SelfPinEffector,
        target: mirrorSideSuffix(sp.target) as SelfPinTarget,
        ...(sp.offset_m
          ? {
              offset_m: [-sp.offset_m[0], sp.offset_m[1], sp.offset_m[2]] as [number, number, number],
            }
          : {}),
      }))
    );
  }

  if (kf.surface_pins !== undefined) {
    kf.surface_pins = normalizeSurfacePins(
      kf.surface_pins.map((sp) => ({
        ...sp,
        effector: mirrorSideSuffix(sp.effector) as SurfacePinEffector,
        ...(sp.offset_m !== undefined
          ? {
              offset_m: [-sp.offset_m[0], sp.offset_m[1], sp.offset_m[2]] as [number, number, number],
            }
          : {}),
      }))
    );
  }

  if (kf.active_muscles) {
    const mirList = (arr: string[]) => Array.from(new Set(arr.map((m) => mirrorSideSuffix(m))));
    kf.active_muscles = {
      primary: mirList(kf.active_muscles.primary),
      secondary: mirList(kf.active_muscles.secondary),
    };
  }

  if (kf.best_view === "side_left") kf.best_view = "side_right";
  else if (kf.best_view === "side_right") kf.best_view = "side_left";
}

function uniqueApparatusId(kind: ApparatusKind, existing: ApparatusSpec[]): string {
  const taken = new Set(existing.map((a) => a.id));
  taken.add("floor");
  let idx = 1;
  while (taken.has(`${kind}_${idx}`)) idx += 1;
  return `${kind}_${idx}`;
}

function isKneePad(item: ApparatusSpec): boolean {
  return item.kind === "box" && item.id === "knee_pad";
}

export function normalizeApparatusList(list?: ApparatusSpec[]): ApparatusSpec[] | undefined {
  if (list === undefined) return undefined;
  return list.map((item) => {
    const out: ApparatusSpec = {
      id: item.id,
      kind: item.kind,
    };
    if (item.position_m) {
      out.position_m = [
        roundNum(item.position_m[0], 4),
        roundNum(item.position_m[1], 4),
        roundNum(item.position_m[2], 4),
      ];
    }
    if (item.size_m) {
      // Preserve the 18.85 mm support through a Studio round trip.
      const pad = isKneePad(item);
      const min = pad ? 0.001 : 0.02;
      out.size_m = [
        roundNum(Math.max(min, item.size_m[0]), 4),
        roundNum(Math.max(min, item.size_m[1]), 4),
        roundNum(Math.max(min, item.size_m[2]), pad ? 5 : 4),
      ];
    }
    if (item.yaw_deg !== undefined) {
      out.yaw_deg = roundNum(Math.max(-180, Math.min(180, item.yaw_deg)), 1);
    }
    if (item.kind === "slant_board" && item.slope_deg !== undefined) {
      out.slope_deg = roundNum(Math.max(5, Math.min(85, item.slope_deg)), 1);
    }
    if (item.look) out.look = item.look;
    if (item.travel) out.travel = item.travel.map(key => ({ ...key }));
    if (item.travel_axis) out.travel_axis = item.travel_axis;
    return out;
  });
}

export function normalizeSurfacePins(pins: Iterable<SurfacePinSpec>): SurfacePinSpec[] {
  const byEff = new Map<SurfacePinEffector, SurfacePinSpec>();
  for (const p of pins) {
    const clean: SurfacePinSpec = {
      effector: p.effector,
      surface: p.surface,
    };
    if (p.contact !== undefined) {
      clean.contact = p.contact;
    }
    // Preserve offset_m whenever explicitly defined (even [0, 0, 0]); omitted triggers auto-projection / glide.
    if (p.offset_m !== undefined) {
      clean.offset_m = [roundNum(p.offset_m[0], 4), roundNum(p.offset_m[1], 4), roundNum(p.offset_m[2], 4)];
    }
    if (p.weight !== undefined) {
      const w = roundNum(Math.max(0, Math.min(1, p.weight)), 2);
      if (Math.abs(w - 1.0) >= 1e-4) {
        clean.weight = w;
      }
    }
    byEff.set(p.effector, clean);
  }
  const out: SurfacePinSpec[] = [];
  for (const eff of SURFACE_PIN_EFFECTORS) {
    const p = byEff.get(eff);
    if (p) out.push(p);
  }
  return out;
}

function resolveKeyframeSurfacePins(doc: MotionDocument, kfIdx: number): SurfacePinSpec[] {
  const kf = doc.keyframes[kfIdx];
  const raw = kf?.surface_pins !== undefined ? kf.surface_pins : (doc.surface_pins ?? []);
  return cloneSurfacePins(raw) ?? [];
}

function materializeKeyframeSurfacePins(doc: MotionDocument): void {
  if (doc.surface_pins === undefined) return;
  const base = cloneSurfacePins(doc.surface_pins) ?? [];
  for (const kf of doc.keyframes) {
    if (kf.surface_pins === undefined) {
      kf.surface_pins = cloneSurfacePins(base) ?? [];
    }
  }
  delete doc.surface_pins;
}

function isLeftLegPin(eff: string): boolean {
  return eff === "foot_L" || eff === "heel_L" || eff === "shin_L";
}

function isRightLegPin(eff: string): boolean {
  return eff === "foot_R" || eff === "heel_R" || eff === "shin_R";
}

function pruneApparatusSurfacePins(doc: MotionDocument, removedId: string): number {
  let removed = 0;
  if (doc.surface_pins) {
    const kept = doc.surface_pins.filter((sp) => sp.surface !== removedId);
    removed += doc.surface_pins.length - kept.length;
    if (kept.length > 0) doc.surface_pins = normalizeSurfacePins(kept);
    else delete doc.surface_pins;
  }
  for (const kf of doc.keyframes) {
    if (kf.surface_pins) {
      const kept = kf.surface_pins.filter((sp) => sp.surface !== removedId);
      removed += kf.surface_pins.length - kept.length;
      if (kept.length > 0 || (doc.surface_pins?.length ?? 0) > 0) {
        kf.surface_pins = normalizeSurfacePins(kept);
      } else {
        delete kf.surface_pins;
      }
    }
  }
  return removed;
}

function renameApparatusReferences(doc: MotionDocument, oldId: string, newId: string): void {
  if (oldId === newId) return;
  if (doc.surface_pins) {
    for (const sp of doc.surface_pins) {
      if (sp.surface === oldId) sp.surface = newId;
    }
  }
  for (const kf of doc.keyframes) {
    if (kf.surface_pins) {
      for (const sp of kf.surface_pins) {
        if (sp.surface === oldId) sp.surface = newId;
      }
    }
  }
}

function surfaceConflictsWithFloorPin(spEff: SurfacePinEffector, addedFloor: Set<FloorPinId>): boolean {
  if (addedFloor.has(spEff as FloorPinId)) return true;
  const hasAddedL = LEFT_LEG_PINS.some((p) => addedFloor.has(p));
  const hasAddedR = RIGHT_LEG_PINS.some((p) => addedFloor.has(p));
  if (hasAddedL && isLeftLegPin(spEff)) return true;
  if (hasAddedR && isRightLegPin(spEff)) return true;
  return false;
}

function clearConflictingSurfacePinsForFloor(
  doc: MotionDocument,
  kfIdx: number,
  addedFloorPins: FloorPinId[]
): void {
  const kf = doc.keyframes[kfIdx];
  if (!kf || addedFloorPins.length === 0) return;
  const addedSet = new Set(addedFloorPins);
  const current = resolveKeyframeSurfacePins(doc, kfIdx);
  if (!current.some((sp) => surfaceConflictsWithFloorPin(sp.effector, addedSet))) return;
  materializeKeyframeSurfacePins(doc);
  kf.surface_pins = normalizeSurfacePins(
    (kf.surface_pins ?? []).filter((sp) => !surfaceConflictsWithFloorPin(sp.effector, addedSet))
  );
}

function clearConflictingSurfacePinsForSelf(doc: MotionDocument, kfIdx: number, side: "L" | "R"): void {
  const kf = doc.keyframes[kfIdx];
  if (!kf) return;
  const conflictHand = `hand_${side}`;
  const conflictElbow = `elbow_${side}`;
  const current = resolveKeyframeSurfacePins(doc, kfIdx);
  if (!current.some((sp) => sp.effector === conflictHand || sp.effector === conflictElbow)) return;
  materializeKeyframeSurfacePins(doc);
  kf.surface_pins = normalizeSurfacePins(
    (kf.surface_pins ?? []).filter((sp) => sp.effector !== conflictHand && sp.effector !== conflictElbow)
  );
}

function clearConflictingPinsForSurface(doc: MotionDocument, kfIdx: number, eff: SurfacePinEffector): void {
  const kf = doc.keyframes[kfIdx];
  if (!kf) return;
  const flCurrent = resolveKeyframePins(doc, kfIdx);
  const hasFloorConflict =
    flCurrent.has(eff as FloorPinId) ||
    (isLeftLegPin(eff) && LEFT_LEG_PINS.some((p) => flCurrent.has(p))) ||
    (isRightLegPin(eff) && RIGHT_LEG_PINS.some((p) => flCurrent.has(p)));
  if (hasFloorConflict) {
    materializeKeyframeFloorPins(doc);
    kf.floor_pins = orderFloorPins(
      (kf.floor_pins ?? []).filter((fp) => {
        if (fp === eff) return false;
        if (isLeftLegPin(eff) && LEFT_LEG_PINS.includes(fp)) return false;
        if (isRightLegPin(eff) && RIGHT_LEG_PINS.includes(fp)) return false;
        return true;
      })
    );
  }
  if (eff.startsWith("hand_") || eff.startsWith("elbow_")) {
    const side = eff.endsWith("_L") ? "L" : "R";
    const spCurrent = resolveKeyframeSelfPins(doc, kfIdx);
    if (spCurrent.some((sp) => sp.effector === `hand_${side}` || sp.effector === `elbow_${side}`)) {
      materializeKeyframeSelfPins(doc);
      kf.self_pins = normalizeSelfPins(
        (kf.self_pins ?? []).filter((sp) => sp.effector !== `hand_${side}` && sp.effector !== `elbow_${side}`)
      );
    }
  }
}

const VALID_CATEGORIES = new Set<MotionCategory>([
  "strength",
  "cars",
  "pails_rails",
  "mobility",
  "locomotion",
  "articulation",
]);

const VALID_DIFFICULTIES = new Set<MotionDifficulty>(["foundational", "intermediate", "advanced"]);
const VALID_PROPS = new Set<MotionProp>(MOTION_PROPS);
const VALID_EASINGS = new Set<EasingMode>(["smooth", "linear", "ease_in", "ease_out"]);
const VALID_VIEWS = new Set<CameraPreset>([
  "three_quarter",
  "front",
  "side_right",
  "side_left",
  "back",
  "top",
]);
const SLUG_RE = /^[a-z0-9-]+$/;

function roundNum(val: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(val * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function uniqueId(base: string, existingIds: Set<string>): string {
  const clean = base.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "custom-motion";
  if (!existingIds.has(clean)) return clean;
  let i = 2;
  while (existingIds.has(`${clean}-${i}`)) i += 1;
  return `${clean}-${i}`;
}

export function cloneMotionDocument(doc: MotionDocument): MotionDocument {
  return {
    id: doc.id,
    name: doc.name,
    ...(doc.description !== undefined ? { description: doc.description } : {}),
    fps: doc.fps,
    duration_s: doc.duration_s,
    ...(doc.loop !== undefined ? { loop: doc.loop } : {}),
    ...(doc.ground_contact !== undefined ? { ground_contact: doc.ground_contact } : {}),
    ...(doc.floor_pins !== undefined ? { floor_pins: [...doc.floor_pins] } : {}),
    ...(doc.self_pins !== undefined ? { self_pins: cloneSelfPins(doc.self_pins) } : {}),
    ...(doc.gaze_target && { gaze_target: structuredClone(doc.gaze_target) }),
    ...(doc.apparatus !== undefined ? { apparatus: cloneApparatus(doc.apparatus) } : {}),
    ...(doc.surface_pins !== undefined ? { surface_pins: cloneSurfacePins(doc.surface_pins) } : {}),
    ...(doc.accessories !== undefined ? { accessories: cloneAccessories(doc.accessories) } : {}),
    ...(doc.category !== undefined ? { category: doc.category } : {}),
    ...(doc.equipment ? { equipment: [...doc.equipment] } : {}),
    ...(doc.focus ? { focus: [...doc.focus] } : {}),
    ...(doc.difficulty !== undefined ? { difficulty: doc.difficulty } : {}),
    ...(doc.tags ? { tags: [...doc.tags] } : {}),
    ...(doc.prop !== undefined ? { prop: doc.prop } : {}),
    ...(doc.recommended_views ? { recommended_views: [...doc.recommended_views] } : {}),
    ...(doc.muscles
      ? {
          muscles: {
            primary: [...doc.muscles.primary],
            secondary: [...doc.muscles.secondary],
          },
        }
      : {}),
    ...(doc.teaching ? { teaching: structuredClone(doc.teaching) } : {}),
    keyframes: doc.keyframes.map((kf) => ({
      t: kf.t,
      ...(kf.label !== undefined ? { label: kf.label } : {}),
      ...(kf.cue !== undefined ? { cue: kf.cue } : {}),
      ...(kf.best_view !== undefined ? { best_view: kf.best_view } : {}),
      ...(kf.easing !== undefined ? { easing: kf.easing } : {}),
      ...(kf.heading_deg !== undefined ? { heading_deg: kf.heading_deg } : {}),
      ...(kf.shape_weights ? { shape_weights: { ...kf.shape_weights } } : {}),
      ...(kf.pelvis_offset_m ? { pelvis_offset_m: [...kf.pelvis_offset_m] as [number, number, number] } : {}),
      ...(kf.floor_pins !== undefined ? { floor_pins: [...kf.floor_pins] } : {}),
      ...(kf.self_pins !== undefined ? { self_pins: cloneSelfPins(kf.self_pins) } : {}),
      ...(kf.surface_pins !== undefined ? { surface_pins: cloneSurfacePins(kf.surface_pins) } : {}),
      dofs: { ...(kf.dofs ?? {}) },
      ...(kf.active_muscles
        ? {
            active_muscles: {
              primary: [...kf.active_muscles.primary],
              secondary: [...kf.active_muscles.secondary],
            },
          }
        : {}),
    })),
  };
}

export function entryToMotionDocument(entry: MotionEntry): MotionDocument {
  const defaultMuscles: MuscleActivation = {
    primary: [...(entry.muscles?.primary ?? [])],
    secondary: [...(entry.muscles?.secondary ?? [])],
  };
  const doc: MotionDocument = {
    id: entry.id,
    name: entry.name,
    description: entry.description ?? "",
    fps: entry.fps ?? 30,
    duration_s: entry.duration_s,
    loop: entry.loop ?? true,
    ground_contact: (entry.ground_contact as GroundContactMode) ?? "both_feet",
    ...(entry.floor_pins !== undefined ? { floor_pins: [...entry.floor_pins] } : {}),
    ...(entry.self_pins !== undefined ? { self_pins: cloneSelfPins(entry.self_pins) } : {}),
    ...(entry.gaze_target && { gaze_target: structuredClone(entry.gaze_target) }),
    ...(entry.apparatus !== undefined ? { apparatus: cloneApparatus(entry.apparatus) } : {}),
    ...(entry.surface_pins !== undefined ? { surface_pins: cloneSurfacePins(entry.surface_pins) } : {}),
    ...(entry.accessories !== undefined ? { accessories: cloneAccessories(entry.accessories) } : {}),
    category: entry.category ?? "mobility",
    equipment: entry.equipment ? [...entry.equipment] : ["bodyweight"],
    focus: entry.focus ? [...entry.focus] : [],
    difficulty: entry.difficulty ?? "foundational",
    tags: entry.tags ? [...entry.tags] : [],
    prop: entry.prop ?? "none",
    recommended_views: entry.recommended_views?.length ? [...entry.recommended_views] : ["three_quarter", "side_right", "front"],
    muscles: defaultMuscles,
    ...(entry.teaching ? { teaching: structuredClone(entry.teaching) } : {}),
    keyframes: entry.phases.map((ph) => ({
      t: ph.t,
      label: ph.label ?? "",
      cue: ph.cue ?? "",
      ...(ph.best_view !== undefined ? { best_view: ph.best_view } : {}),
      easing: ph.easing ?? "smooth",
      ...(ph.heading_deg !== undefined ? { heading_deg: ph.heading_deg } : {}),
      ...(ph.shape_weights ? { shape_weights: { ...ph.shape_weights } } : {}),
      ...(ph.pelvis_offset_m ? { pelvis_offset_m: [...ph.pelvis_offset_m] as [number, number, number] } : {}),
      ...(ph.floor_pins !== undefined ? { floor_pins: [...ph.floor_pins] } : {}),
      ...(ph.self_pins !== undefined ? { self_pins: cloneSelfPins(ph.self_pins) } : {}),
      ...(ph.surface_pins !== undefined ? { surface_pins: cloneSurfacePins(ph.surface_pins) } : {}),
      dofs: { ...(ph.dofs ?? {}) },
      active_muscles: ph.active_muscles
        ? {
            primary: [...ph.active_muscles.primary],
            secondary: [...ph.active_muscles.secondary],
          }
        : {
            primary: [...defaultMuscles.primary],
            secondary: [...defaultMuscles.secondary],
          },
    })),
  };
  reopenStaleReview(doc);
  return doc;
}

/** A held pose. Both ends share their text because a loop never shows the final keyframe. */
function staticKeyframes(
  duration: number,
  label: string,
  cue: string,
  dofs: Record<string, number>,
  muscles: MuscleActivation
): MotionKeyframe[] {
  return [0, duration].map((t) => ({
    t,
    label,
    cue,
    easing: "smooth",
    dofs: { ...dofs },
    active_muscles: { primary: [...muscles.primary], secondary: [...muscles.secondary] },
  }));
}

export function createPresetMotion(preset: StudioPresetKind, existingIds: Set<string>): MotionDocument {
  if (preset === "plank") {
    const baseDofs: Record<string, number> = {
      pelvis_anterior_tilt: 66.9,
      lumbar_flexion: 10,
      thoracic_flexion: 4,
      neck_flexion: 2,
      hip_flexion_L: -6,
      hip_flexion_R: -6,
      hip_abduction_L: -4,
      hip_abduction_R: -4,
      ankle_dorsiflexion_L: 32,
      ankle_dorsiflexion_R: 32,
      scapula_protraction_L: 14,
      scapula_protraction_R: 14,
      shoulder_flexion_L: 79,
      shoulder_flexion_R: 79,
      shoulder_abduction_L: -6,
      shoulder_abduction_R: -6,
      elbow_flexion_L: 4,
      elbow_flexion_R: 4,
      hand_spread_L: 12,
      hand_spread_R: 12,
    };
    const muscles: MuscleActivation = {
      primary: ["pectoralis_L", "pectoralis_R", "triceps_L", "triceps_R", "abdominals"],
      secondary: ["serratus_L", "serratus_R", "deltoid_L", "deltoid_R", "gluteus_maximus_L", "gluteus_maximus_R"],
    };
    return {
      id: uniqueId("custom-plank", existingIds),
      name: "Custom Floor Plank",
      description: "Closed-chain plank starting position ready for push-up, scapular, or core variations.",
      fps: 30,
      duration_s: 4.0,
      loop: true,
      ground_contact: "hands_and_feet",
      category: "strength",
      equipment: ["bodyweight", "floor"],
      focus: ["upper_push", "core"],
      difficulty: "foundational",
      tags: ["plank", "custom"],
      prop: "none",
      recommended_views: ["side_right", "three_quarter", "front"],
      muscles,
      keyframes: staticKeyframes(4.0, "Plank Hold", "Keep the hands and balls of the feet down, thighs squeezed and pelvis softly tucked.", baseDofs, muscles),
    };
  }

  if (preset === "seated_90_90") {
    const baseDofs: Record<string, number> = {
      pelvis_anterior_tilt: 8,
      hip_flexion_L: 86,
      hip_abduction_L: 12,
      hip_external_rotation_L: 78,
      knee_flexion_L: 90,
      ankle_dorsiflexion_L: 12,
      hip_flexion_R: 6,
      hip_abduction_R: 80,
      hip_external_rotation_R: 15,
      knee_flexion_R: 90,
      ankle_dorsiflexion_R: 12,
      shoulder_flexion_L: 24,
      shoulder_abduction_L: 18,
      elbow_flexion_L: 20,
      shoulder_flexion_R: 20,
      shoulder_abduction_R: 24,
      elbow_flexion_R: 20,
      hand_fist_L: 45,
      hand_fist_R: 45,
    };
    const muscles: MuscleActivation = {
      primary: ["gluteus_maximus_L", "gluteus_medius_L"],
      secondary: ["abdominals", "obliques_L", "obliques_R"],
    };
    return {
      id: uniqueId("custom-90-90", existingIds),
      name: "Custom 90/90 Floor Base",
      description: "Seated 90/90 hip base with floor contact grounding.",
      fps: 30,
      duration_s: 4.0,
      loop: true,
      ground_contact: "floor",
      category: "mobility",
      equipment: ["bodyweight", "floor"],
      focus: ["hip"],
      difficulty: "foundational",
      tags: ["90-90", "hip", "custom"],
      prop: "none",
      recommended_views: ["three_quarter", "front", "side_left"],
      muscles,
      keyframes: staticKeyframes(4.0, "90/90 Upright", "Keep the front shin square across the body and the trail leg bent to the side.", baseDofs, muscles),
    };
  }

  if (preset === "bar_hang") {
    const baseDofs: Record<string, number> = {
      pelvis_anterior_tilt: -4,
      lumbar_flexion: 4,
      thoracic_flexion: -2,
      hip_flexion_L: 8,
      hip_flexion_R: 8,
      knee_flexion_L: 14,
      knee_flexion_R: 14,
      ankle_dorsiflexion_L: -20,
      ankle_dorsiflexion_R: -20,
      clavicle_elevation_L: 18,
      clavicle_elevation_R: 18,
      scapula_upward_rotation_L: 28,
      scapula_upward_rotation_R: 28,
      shoulder_flexion_L: 152,
      shoulder_flexion_R: 152,
      shoulder_abduction_L: 20,
      shoulder_abduction_R: 20,
      elbow_flexion_L: 24,
      elbow_flexion_R: 24,
      hand_grip_L: 85,
      hand_grip_R: 85,
    };
    const muscles: MuscleActivation = {
      primary: ["forearm_flexors_L", "forearm_flexors_R", "latissimus_L", "latissimus_R"],
      secondary: ["trapezius_upper_L", "trapezius_upper_R", "abdominals"],
    };
    return {
      id: uniqueId("custom-bar-hang", existingIds),
      name: "Custom Overhead Bar Hang",
      description: "Active dead-hang base gripped onto an overhead pull-up bar.",
      fps: 30,
      duration_s: 4.0,
      loop: true,
      ground_contact: "none",
      apparatus: [
        {
          id: "pullup_bar",
          kind: "bar",
          position_m: [0, -0.05, 2.22],
          size_m: [1.3, 0.032, 0.032],
          yaw_deg: 0,
        },
      ],
      surface_pins: [
        { effector: "hand_L", surface: "pullup_bar", contact: "grip", offset_m: [0.28, 0, 0] },
        { effector: "hand_R", surface: "pullup_bar", contact: "grip", offset_m: [-0.28, 0, 0] },
      ],
      category: "strength",
      equipment: ["bodyweight", "pullup_bar"],
      focus: ["upper_pull", "shoulder", "core"],
      difficulty: "intermediate",
      tags: ["pull-up", "bar", "custom"],
      prop: "none",
      recommended_views: ["three_quarter", "front", "side_right"],
      muscles,
      keyframes: staticKeyframes(4.0, "Active Hang", "Hold the bar outside shoulder width with the ribs stacked under it.", baseDofs, muscles),
    };
  }

  if (preset === "bench_split") {
    const baseDofs: Record<string, number> = {
      pelvis_anterior_tilt: 12,
      lumbar_flexion: 4,
      thoracic_flexion: 4,
      hip_flexion_L: 28,
      hip_abduction_L: 4,
      knee_flexion_L: 18,
      ankle_dorsiflexion_L: 4,
      hip_flexion_R: -14,
      hip_abduction_R: 4,
      knee_flexion_R: 48,
      ankle_dorsiflexion_R: -30,
      shoulder_flexion_L: 24,
      shoulder_abduction_L: 14,
      elbow_flexion_L: 48,
      shoulder_flexion_R: 24,
      shoulder_abduction_R: 14,
      elbow_flexion_R: 48,
      hand_fist_L: 30,
      hand_fist_R: 30,
    };
    const muscles: MuscleActivation = {
      primary: ["quadriceps_L", "gluteus_maximus_L", "gluteus_medius_L"],
      secondary: ["hamstrings_L", "abdominals", "erector_spinae"],
    };
    return {
      id: uniqueId("custom-bench-split", existingIds),
      name: "Custom Rear Bench Split Stance",
      description: "Rear-foot-elevated split stance anchoring the lead foot flat with the back instep on a bench.",
      fps: 30,
      duration_s: 4.0,
      loop: true,
      ground_contact: "none",
      floor_pins: ["foot_L"],
      apparatus: [
        {
          id: "rear_bench",
          kind: "bench",
          position_m: [0, 0.72, 0],
          size_m: [0.42, 0.7, 0.44],
          yaw_deg: 0,
        },
      ],
      surface_pins: [
        { effector: "foot_R", surface: "rear_bench", contact: "instep", offset_m: [-0.115, -0.18, 0] },
      ],
      category: "strength",
      equipment: ["bodyweight", "bench"],
      focus: ["hip", "knee", "full_body"],
      difficulty: "intermediate",
      tags: ["split-squat", "bench", "custom"],
      prop: "none",
      recommended_views: ["three_quarter", "side_left", "front"],
      muscles,
      keyframes: staticKeyframes(4.0, "Split Stance", "Keep the lead foot flat and the trail instep resting lightly on the rear bench.", baseDofs, muscles),
    };
  }

  return {
    id: uniqueId("custom-standing", existingIds),
    name: "Custom Standing Movement",
    description: "Neutral standing baseline with both feet anchored on the ground.",
    fps: 30,
    duration_s: 3.0,
    loop: true,
    ground_contact: "both_feet",
    category: "mobility",
    equipment: ["bodyweight"],
    focus: ["full_body"],
    difficulty: "foundational",
    tags: ["custom"],
    prop: "none",
    recommended_views: ["three_quarter", "front", "side_right"],
    muscles: { primary: [], secondary: [] },
    keyframes: staticKeyframes(3.0, "Neutral Stance", "Stand tall with both feet rooted to the floor.", {}, { primary: [], secondary: [] }),
  };
}

export function sampleAuthoredKeyframeAt(doc: MotionDocument, t: number): MotionKeyframe {
  const kfs = doc.keyframes;
  const clampedT = roundNum(Math.max(0, Math.min(doc.duration_s, t)), 3);
  if (kfs.length === 0) {
    return {
      t: clampedT,
      label: "New Phase",
      cue: "",
      easing: "smooth",
      dofs: {},
      active_muscles: doc.muscles
        ? { primary: [...doc.muscles.primary], secondary: [...doc.muscles.secondary] }
        : { primary: [], secondary: [] },
    };
  }

  let a = kfs[0];
  let b = kfs[0];
  let w = 0;

  if (clampedT <= kfs[0].t) {
    a = b = kfs[0];
    w = 0;
  } else if (clampedT >= kfs[kfs.length - 1].t) {
    a = b = kfs[kfs.length - 1];
    w = 0;
  } else {
    for (let i = 0; i < kfs.length - 1; i++) {
      if (kfs[i].t <= clampedT && clampedT <= kfs[i + 1].t) {
        a = kfs[i];
        b = kfs[i + 1];
        const dt = b.t - a.t;
        w = dt > 1e-6 ? easeT((clampedT - a.t) / dt, b.easing ?? "smooth") : 0;
        break;
      }
    }
  }

  const dofs: Record<string, number> = {};
  const keys = new Set<string>([...Object.keys(a.dofs ?? {}), ...Object.keys(b.dofs ?? {})]);
  for (const k of keys) {
    const v = (a.dofs?.[k] ?? 0) * (1 - w) + (b.dofs?.[k] ?? 0) * w;
    if (Math.abs(v) >= 1e-3 || (w === 0 && k in (a.dofs ?? {})) || (w === 1 && k in (b.dofs ?? {}))) {
      dofs[k] = roundNum(v, 2);
    }
  }

  let pelvisOffset: [number, number, number] | undefined;
  if (a.pelvis_offset_m || b.pelvis_offset_m) {
    const pa = a.pelvis_offset_m ?? [0, 0, 0];
    const pb = b.pelvis_offset_m ?? [0, 0, 0];
    const blended: [number, number, number] = [
      roundNum(pa[0] * (1 - w) + pb[0] * w, 4),
      roundNum(pa[1] * (1 - w) + pb[1] * w, 4),
      roundNum(pa[2] * (1 - w) + pb[2] * w, 4),
    ];
    if (Math.abs(blended[0]) >= 1e-4 || Math.abs(blended[1]) >= 1e-4 || Math.abs(blended[2]) >= 1e-4) {
      pelvisOffset = blended;
    }
  }

  const inheritedPins =
    a.floor_pins !== undefined
      ? [...a.floor_pins]
      : doc.floor_pins !== undefined
        ? [...doc.floor_pins]
        : undefined;
  const inheritedSelfPins =
    a.self_pins !== undefined
      ? cloneSelfPins(a.self_pins)
      : doc.self_pins !== undefined
        ? cloneSelfPins(doc.self_pins)
        : undefined;
  const inheritedSurfacePins =
    a.surface_pins !== undefined
      ? cloneSurfacePins(a.surface_pins)
      : doc.surface_pins !== undefined
        ? cloneSurfacePins(doc.surface_pins)
        : undefined;
  const srcMuscles = a.active_muscles ?? doc.muscles ?? { primary: [], secondary: [] };
  return {
    t: clampedT,
    label: `Phase @ ${clampedT.toFixed(2)}s`,
    cue: a.cue ?? "",
    ...(a.best_view !== undefined ? { best_view: a.best_view } : {}),
    easing: b.easing ?? "smooth",
    ...(a.shape_weights || b.shape_weights ? { shape_weights: interpolateShapeWeights(a, b, w) } : {}),
    ...(a.heading_deg !== undefined || b.heading_deg !== undefined
      ? { heading_deg: (a.heading_deg ?? 0) * (1 - w) + (b.heading_deg ?? 0) * w }
      : {}),
    ...(pelvisOffset ? { pelvis_offset_m: pelvisOffset } : {}),
    ...(inheritedPins !== undefined ? { floor_pins: inheritedPins } : {}),
    ...(inheritedSelfPins !== undefined ? { self_pins: inheritedSelfPins } : {}),
    ...(inheritedSurfacePins !== undefined ? { surface_pins: inheritedSurfacePins } : {}),
    dofs,
    active_muscles: {
      primary: [...srcMuscles.primary],
      secondary: [...srcMuscles.secondary],
    },
  };
}

/** Turn reviewed teaching back into a draft. Returns whether anything changed. */
export function reopenReview(doc: MotionDocument): boolean {
  if (doc.teaching?.status !== "reviewed") return false;
  doc.teaching.status = "draft";
  delete doc.teaching.reviewed_hash;
  return true;
}

/** Reopen a review whose text no longer matches its hash. */
export function reopenStaleReview(doc: MotionDocument): boolean {
  const teaching = doc.teaching;
  if (!teaching || teaching.reviewed_hash === teachingHash(teaching, doc.description ?? "", doc.keyframes)) return false;
  return reopenReview(doc);
}

/** Make the final keyframe repeat the first so a loop closes without a jump. */
export function matchLoopEnd(doc: MotionDocument): void {
  const kfs = doc.keyframes;
  const first = kfs[0];
  const last = kfs[kfs.length - 1];
  last.t = roundNum(doc.duration_s, 3);
  last.dofs = { ...(first.dofs ?? {}) };
  const gaze = doc.gaze_target;
  if (gaze && gaze.length > 1) {
    const end = gaze[gaze.length - 1];
    const position_m: [number, number, number] = [...gaze[0].position_m];
    if (end.t === last.t) end.position_m = position_m;
    else gaze.push({ t: last.t, position_m });
  }
  if (first.shape_weights) last.shape_weights = { ...first.shape_weights };
  else delete last.shape_weights;
  // Match the start orientation without unwinding whole turns already authored at the end.
  const start = first.heading_deg ?? 0;
  const turns = Math.round(((last.heading_deg ?? start) - start) / 360);
  if (turns || first.heading_deg !== undefined) last.heading_deg = start + 360 * turns;
  else delete last.heading_deg;
  if (first.pelvis_offset_m) {
    last.pelvis_offset_m = [...first.pelvis_offset_m] as [number, number, number];
  } else {
    delete last.pelvis_offset_m;
  }
  if (first.floor_pins !== undefined) {
    last.floor_pins = [...first.floor_pins];
  } else {
    delete last.floor_pins;
  }
  if (first.self_pins !== undefined) {
    last.self_pins = cloneSelfPins(first.self_pins);
  } else {
    delete last.self_pins;
  }
  if (first.surface_pins !== undefined) {
    last.surface_pins = cloneSurfacePins(first.surface_pins);
  } else {
    delete last.surface_pins;
  }
  // A looping final keyframe gets no display time, so it repeats the first keyframe's text and highlights.
  if (doc.loop ?? true) {
    if (first.active_muscles) {
      last.active_muscles = {
        primary: [...first.active_muscles.primary],
        secondary: [...first.active_muscles.secondary],
      };
    } else {
      delete last.active_muscles;
    }
    last.label = first.label;
    last.cue = first.cue;
    if (first.best_view !== undefined) last.best_view = first.best_view;
    else delete last.best_view;
  }
}

export function serializeMotionDocument(doc: MotionDocument): string {
  const sortedKfs = [...doc.keyframes].sort((x, y) => x.t - y.t);
  let prevOutT = -1;
  const cleanKfs = sortedKfs.map((kf, idx) => {
    const cleanDofs: Record<string, number> = {};
    for (const [k, v] of Object.entries(kf.dofs ?? {})) {
      if (Number.isFinite(v)) {
        cleanDofs[k] = roundNum(v, 2);
      }
    }
    let t = idx === 0 ? 0 : roundNum(Math.max(0, Math.min(doc.duration_s, kf.t)), 3);
    if (idx > 0 && t <= prevOutT) {
      t = roundNum(Math.min(doc.duration_s, prevOutT + 0.01), 3);
    }
    prevOutT = t;
    const poff = kf.pelvis_offset_m;
    const hasPoff =
      poff &&
      (Math.abs(poff[0]) >= 1e-5 || Math.abs(poff[1]) >= 1e-5 || Math.abs(poff[2]) >= 1e-5);
    const outKf: Record<string, unknown> = {
      t,
      label: kf.label ?? "",
      cue: kf.cue ?? "",
      ...(kf.best_view !== undefined ? { best_view: kf.best_view } : {}),
      easing: kf.easing ?? "smooth",
    };
    if (kf.heading_deg !== undefined) outKf.heading_deg = kf.heading_deg;
    if (kf.shape_weights) outKf.shape_weights = kf.shape_weights;
    if (hasPoff && poff) {
      outKf.pelvis_offset_m = [roundNum(poff[0], 4), roundNum(poff[1], 4), roundNum(poff[2], 4)];
    }
    if (kf.floor_pins !== undefined && ((doc.floor_pins?.length ?? 0) > 0 || kf.floor_pins.length > 0)) {
      outKf.floor_pins = orderFloorPins(kf.floor_pins);
    }
    if (kf.self_pins !== undefined && ((doc.self_pins?.length ?? 0) > 0 || kf.self_pins.length > 0)) {
      outKf.self_pins = normalizeSelfPins(kf.self_pins);
    }
    if (kf.surface_pins !== undefined && ((doc.surface_pins?.length ?? 0) > 0 || kf.surface_pins.length > 0)) {
      outKf.surface_pins = normalizeSurfacePins(kf.surface_pins);
    }
    outKf.dofs = cleanDofs;
    if (kf.active_muscles) {
      outKf.active_muscles = {
        primary: [...kf.active_muscles.primary],
        secondary: [...kf.active_muscles.secondary],
      };
    }
    return outKf;
  });

  const cleanList = (arr?: string[]) => (arr ?? []).map((s) => s.trim()).filter((s) => s.length > 0);
  const equipment = cleanList(doc.equipment);
  const focus = cleanList(doc.focus);
  const tags = cleanList(doc.tags);

  const out: Record<string, unknown> = {
    id: doc.id,
    name: doc.name,
    description: doc.description ?? "",
    fps: Math.max(12, Math.min(120, Math.round(doc.fps || 30))),
    duration_s: roundNum(Math.max(0.5, doc.duration_s), 3),
    loop: doc.loop ?? true,
    ground_contact: doc.ground_contact ?? "both_feet",
    ...(doc.floor_pins?.length ? { floor_pins: orderFloorPins(doc.floor_pins) } : {}),
    ...(doc.self_pins?.length ? { self_pins: normalizeSelfPins(doc.self_pins) } : {}),
    ...(doc.gaze_target && { gaze_target: doc.gaze_target }),
    ...(doc.apparatus?.length ? { apparatus: normalizeApparatusList(doc.apparatus) } : {}),
    ...(doc.surface_pins?.length ? { surface_pins: normalizeSurfacePins(doc.surface_pins) } : {}),
    ...(doc.accessories?.length ? { accessories: normalizeAccessories(doc.accessories) } : {}),
    ...(doc.category ? { category: doc.category } : {}),
    ...(equipment.length > 0 ? { equipment } : {}),
    ...(focus.length > 0 ? { focus } : {}),
    ...(doc.difficulty ? { difficulty: doc.difficulty } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    ...(doc.prop && doc.prop !== "none" ? { prop: doc.prop } : {}),
    ...(doc.recommended_views?.length ? { recommended_views: [...doc.recommended_views] } : {}),
    ...(doc.muscles
      ? {
          muscles: {
            primary: [...doc.muscles.primary],
            secondary: [...doc.muscles.secondary],
          },
        }
      : {}),
    ...(doc.teaching ? { teaching: doc.teaching } : {}),
    keyframes: cleanKfs,
  };

  return JSON.stringify(out, null, 2) + "\n";
}

export function validateImportedMotion(
  raw: unknown,
  schema: RigSchema
): { ok: true; motion: MotionDocument; warnings: string[] } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["JSON root must be an object"] };
  }
  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== "string" || !SLUG_RE.test(obj.id)) {
    errors.push("Invalid or missing 'id' (must match ^[a-z0-9-]+$)");
  }
  if (typeof obj.name !== "string" || !obj.name.trim()) {
    errors.push("Missing non-empty 'name'");
  }
  const fpsNum = Number(obj.fps);
  if (!Number.isFinite(fpsNum) || fpsNum < 12 || fpsNum > 120) {
    errors.push("'fps' must be an integer between 12 and 120");
  }
  const durationNum = Number(obj.duration_s);
  if (!Number.isFinite(durationNum) || durationNum <= 0) {
    errors.push("'duration_s' must be a number > 0");
  }

  let groundContact: GroundContactMode = "both_feet";
  if (obj.ground_contact !== undefined) {
    if (typeof obj.ground_contact === "string" && GROUND_CONTACTS.includes(obj.ground_contact as GroundContactMode)) {
      groundContact = obj.ground_contact as GroundContactMode;
    } else {
      errors.push(`Invalid ground_contact '${String(obj.ground_contact)}'`);
    }
  }

  const checkFloorPins = (val: unknown, ctx: string): FloorPinId[] | undefined => {
    if (val === undefined || val === null) return undefined;
    if (!Array.isArray(val)) {
      errors.push(`${ctx}: floor_pins must be an array`);
      return undefined;
    }
    const seen = new Set<FloorPinId>();
    const legL: string[] = [];
    const legR: string[] = [];
    for (const item of val) {
      if (typeof item !== "string" || !VALID_FLOOR_PINS.has(item as FloorPinId)) {
        errors.push(`${ctx}: unknown floor pin '${String(item)}'`);
        continue;
      }
      const pin = item as FloorPinId;
      if (seen.has(pin)) {
        errors.push(`${ctx}: duplicate floor pin '${pin}'`);
        continue;
      }
      seen.add(pin);
      if (LEFT_LEG_PINS.includes(pin)) legL.push(pin);
      else if (RIGHT_LEG_PINS.includes(pin)) legR.push(pin);
    }
    if (legL.length > 1) {
      errors.push(`${ctx}: conflicting L leg floor pins ${legL.join(", ")} (choose at most one of foot_L/heel_L/shin_L)`);
    }
    if (legR.length > 1) {
      errors.push(`${ctx}: conflicting R leg floor pins ${legR.join(", ")} (choose at most one of foot_R/heel_R/shin_R)`);
    }
    return orderFloorPins(seen);
  };
  const docFloorPins = checkFloorPins(obj.floor_pins, "floor_pins");

  const checkApparatus = (val: unknown): { list?: ApparatusSpec[]; ids: Set<string> } => {
    const ids = new Set<string>();
    if (val === undefined || val === null) return { ids };
    if (!Array.isArray(val)) {
      errors.push("apparatus: must be an array");
      return { ids };
    }
    const list: ApparatusSpec[] = [];
    val.forEach((rawItem, idx) => {
      const aCtx = `apparatus[${idx}]`;
      if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
        errors.push(`${aCtx}: entry must be an object`);
        return;
      }
      const item = rawItem as Record<string, unknown>;
      if (typeof item.id !== "string" || !APPARATUS_ID_RE.test(item.id)) {
        errors.push(`${aCtx}: invalid id '${String(item.id)}'`);
        return;
      }
      if (item.id === "floor") {
        errors.push(`${aCtx}: apparatus id 'floor' is reserved`);
        return;
      }
      if (ids.has(item.id)) {
        errors.push(`${aCtx}: duplicate id '${item.id}'`);
        return;
      }
      ids.add(item.id);
      if (typeof item.kind !== "string" || !VALID_APPARATUS_KINDS.has(item.kind as ApparatusKind)) {
        errors.push(`${aCtx}: invalid kind '${String(item.kind)}'`);
        return;
      }
      const spec: ApparatusSpec = { id: item.id, kind: item.kind as ApparatusKind };
      const travel = readRollerTravel(item, durationNum, aCtx, errors);
      if (travel) spec.travel = travel.map(key => ({ ...key }));
      if (travel && item.travel_axis !== undefined) spec.travel_axis = item.travel_axis as TravelAxis;
      if (item.position_m !== undefined) {
        if (!Array.isArray(item.position_m) || item.position_m.length !== 3 || !item.position_m.every((x) => Number.isFinite(Number(x)))) {
          errors.push(`${aCtx}: position_m must be 3 finite numbers`);
        } else {
          spec.position_m = [Number(item.position_m[0]), Number(item.position_m[1]), Number(item.position_m[2])];
        }
      }
      if (item.size_m !== undefined) {
        if (!Array.isArray(item.size_m) || item.size_m.length !== 3 || !item.size_m.every((x) => Number.isFinite(Number(x)) && Number(x) > 0)) {
          errors.push(`${aCtx}: size_m must be 3 positive numbers`);
        } else {
          spec.size_m = [Number(item.size_m[0]), Number(item.size_m[1]), Number(item.size_m[2])];
        }
      }
      if (item.yaw_deg !== undefined) {
        const y = Number(item.yaw_deg);
        if (!Number.isFinite(y) || y < -180 || y > 180) errors.push(`${aCtx}: yaw_deg must be within [-180, 180]`);
        else spec.yaw_deg = y;
      }
      if (item.slope_deg !== undefined) {
        const sl = Number(item.slope_deg);
        if (!Number.isFinite(sl) || sl < 5 || sl > 85) errors.push(`${aCtx}: slope_deg must be within [5, 85]`);
        else spec.slope_deg = sl;
      }
      if (item.look !== undefined) {
        if (item.look !== "towel" || item.kind !== "yoga_block") errors.push(`${aCtx}: look must be "towel" on a yoga_block`);
        else spec.look = item.look;
      }
      list.push(spec);
    });
    return { list, ids };
  };
  const gaze = readGazeTarget(obj.gaze_target, durationNum, "gaze_target", errors);
  const { list: docApparatus, ids: apparatusIds } = checkApparatus(obj.apparatus);

  const checkAccessories = (val: unknown): AccessorySpec[] | undefined => {
    if (val === undefined || val === null) return undefined;
    if (!Array.isArray(val)) {
      errors.push("accessories: must be an array");
      return undefined;
    }
    const seen = new Set<string>();
    const list: AccessorySpec[] = [];
    val.forEach((rawItem, idx) => {
      const accCtx = `accessories[${idx}]`;
      if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
        errors.push(`${accCtx}: entry must be an object`);
        return;
      }
      const item = rawItem as Record<string, unknown>;
      const kind = item.kind;
      const attach = item.attach;
      if (typeof kind !== "string" || !Object.hasOwn(ACCESSORY_VALID_ATTACHES, kind)) {
        errors.push(`${accCtx}: invalid kind '${String(kind)}'`);
        return;
      }
      const validAttaches = ACCESSORY_VALID_ATTACHES[kind as AccessoryKind];
      if (typeof attach !== "string" || !validAttaches.includes(attach as AccessoryAttach)) {
        errors.push(`${accCtx}: invalid attach '${String(attach)}' for kind '${kind}'`);
        return;
      }
      if (requiresBandPole(attach) && !docApparatus?.some(a => a.kind === "pole")) {
        errors.push(`${accCtx}: ${attach} requires a pole apparatus`);
      }
      const pairKey = `${kind}:${attach}`;
      if (seen.has(pairKey)) {
        errors.push(`${accCtx}: duplicate accessory (${kind}, ${attach})`);
        return;
      }
      seen.add(pairKey);
      const tip = readCaneTip(item, durationNum, accCtx, errors);
      const ends = item.hold !== undefined;
      if (ends && (item.hold !== "ends" || kind !== "dumbbell" || attach !== "both_hands")) {
        errors.push(`${accCtx}: hold must be "ends" on a dumbbell attached to both_hands`);
        return;
      }
      list.push({
        kind: kind as AccessoryKind, attach: attach as AccessoryAttach, ...(ends && { hold: "ends" }),
        ...(tip && { tip_track: structuredClone(tip) }),
      });
    });
    return list;
  };
  const docAccessories = checkAccessories(obj.accessories);

  const checkSurfacePins = (
    val: unknown,
    ctx: string,
    activeFloorPins: FloorPinId[] | undefined
  ): SurfacePinSpec[] | undefined => {
    if (val === undefined || val === null) return undefined;
    if (!Array.isArray(val)) {
      errors.push(`${ctx}: surface_pins must be an array`);
      return undefined;
    }
    const flSet = new Set(activeFloorPins ?? []);
    const seenEff = new Set<SurfacePinEffector>();
    const legL: string[] = [];
    const legR: string[] = [];
    const validPins: SurfacePinSpec[] = [];
    val.forEach((rawPin, i) => {
      const pCtx = `${ctx}[${i}]`;
      if (!rawPin || typeof rawPin !== "object" || Array.isArray(rawPin)) {
        errors.push(`${pCtx}: surface_pin entry must be an object`);
        return;
      }
      const p = rawPin as Record<string, unknown>;
      if (typeof p.effector !== "string" || !VALID_SURFACE_PIN_EFFECTORS.has(p.effector as SurfacePinEffector)) {
        errors.push(`${pCtx}: invalid effector '${String(p.effector)}'`);
        return;
      }
      if (typeof p.surface !== "string" || !apparatusIds.has(p.surface)) {
        errors.push(`${pCtx}: unknown surface apparatus '${String(p.surface)}'`);
        return;
      }
      if (docApparatus?.some(app => app.id === p.surface && app.travel)) {
        errors.push(`${pCtx}: cannot pin to a moving roller or ball`);
        return;
      }
      const eff = p.effector as SurfacePinEffector;
      let contact: SurfacePinContact | undefined;
      if (p.contact !== undefined) {
        if (typeof p.contact === "string" && VALID_SURFACE_PIN_CONTACTS.has(p.contact as SurfacePinContact)) {
          contact = p.contact as SurfacePinContact;
        } else {
          errors.push(`${pCtx}: invalid contact '${String(p.contact)}'`);
        }
      }
      let weight = 1;
      if (p.weight !== undefined) {
        const w = Number(p.weight);
        if (!Number.isFinite(w) || w < 0 || w > 1) errors.push(`${pCtx}: weight must be within [0, 1]`);
        else weight = w;
      }
      let offsetM: [number, number, number] | undefined;
      if (p.offset_m !== undefined) {
        if (!Array.isArray(p.offset_m) || p.offset_m.length !== 3 || !p.offset_m.every((x) => Number.isFinite(Number(x)))) {
          errors.push(`${pCtx}: offset_m must be an array of 3 numbers`);
        } else {
          offsetM = [Number(p.offset_m[0]), Number(p.offset_m[1]), Number(p.offset_m[2])];
        }
      }
      if (seenEff.has(eff)) {
        errors.push(`${pCtx}: duplicate effector '${eff}'`);
        return;
      }
      seenEff.add(eff);
      if (weight > 0) {
        if (flSet.has(eff as FloorPinId)) {
          errors.push(`${pCtx}: '${eff}' conflicts with active floor_pin '${eff}'`);
        }
        if (eff === "foot_L" || eff === "heel_L" || eff === "shin_L") legL.push(eff);
        else if (eff === "foot_R" || eff === "heel_R" || eff === "shin_R") legR.push(eff);
      }
      validPins.push({
        effector: eff,
        surface: p.surface,
        ...(contact !== undefined ? { contact } : {}),
        ...(offsetM ? { offset_m: offsetM } : {}),
        ...(p.weight !== undefined ? { weight } : {}),
      });
    });
    if (legL.length > 0 && legL.length + (activeFloorPins ?? []).filter((p) => LEFT_LEG_PINS.includes(p)).length > 1) {
      errors.push(`${ctx}: conflicting L leg pins across floor_pins/surface_pins`);
    }
    if (legR.length > 0 && legR.length + (activeFloorPins ?? []).filter((p) => RIGHT_LEG_PINS.includes(p)).length > 1) {
      errors.push(`${ctx}: conflicting R leg pins across floor_pins/surface_pins`);
    }
    return validPins;
  };
  const docSurfacePins = checkSurfacePins(obj.surface_pins, "surface_pins", docFloorPins);

  const checkSelfPins = (
    val: unknown,
    ctx: string,
    activeFloorPins: FloorPinId[] | undefined,
    activeSurfacePins: SurfacePinSpec[] | undefined
  ): SelfPinSpec[] | undefined => {
    if (val === undefined || val === null) return undefined;
    if (!Array.isArray(val)) {
      errors.push(`${ctx}: self_pins must be an array`);
      return undefined;
    }
    const flSet = new Set(activeFloorPins ?? []);
    const sfActive = new Set(
      (activeSurfacePins ?? []).filter((sp) => (sp.weight ?? 1) > 0).map((sp) => sp.effector)
    );
    const seenEff = new Set<SelfPinEffector>();
    const seenSide = new Map<"L" | "R", SelfPinEffector>();
    const validPins: SelfPinSpec[] = [];
    val.forEach((rawPin, i) => {
      const pCtx = `${ctx}[${i}]`;
      if (!rawPin || typeof rawPin !== "object" || Array.isArray(rawPin)) {
        errors.push(`${pCtx}: self_pin entry must be an object`);
        return;
      }
      const p = rawPin as Record<string, unknown>;
      if (typeof p.effector !== "string" || !VALID_SELF_PIN_EFFECTORS.has(p.effector as SelfPinEffector)) {
        errors.push(`${pCtx}: invalid effector '${String(p.effector)}'`);
        return;
      }
      if (typeof p.target !== "string" || !VALID_SELF_PIN_TARGETS.has(p.target as SelfPinTarget)) {
        errors.push(`${pCtx}: invalid target '${String(p.target)}'`);
        return;
      }
      const eff = p.effector as SelfPinEffector;
      const tgt = p.target as SelfPinTarget;
      let mode: SelfPinMode = "grab";
      if (p.mode !== undefined) {
        if (typeof p.mode === "string" && VALID_SELF_PIN_MODES.has(p.mode as SelfPinMode)) {
          mode = p.mode as SelfPinMode;
        } else {
          errors.push(`${pCtx}: invalid mode '${String(p.mode)}'`);
        }
      }
      let weight = 1;
      if (p.weight !== undefined) {
        const w = Number(p.weight);
        if (!Number.isFinite(w) || w < 0 || w > 1) {
          errors.push(`${pCtx}: weight must be within [0, 1]`);
        } else {
          weight = w;
        }
      }
      let offsetM: [number, number, number] | undefined;
      if (p.offset_m !== undefined) {
        if (!Array.isArray(p.offset_m) || p.offset_m.length !== 3 || !p.offset_m.every((x) => Number.isFinite(Number(x)))) {
          errors.push(`${pCtx}: offset_m must be an array of 3 numbers`);
        } else {
          offsetM = [Number(p.offset_m[0]), Number(p.offset_m[1]), Number(p.offset_m[2])];
        }
      }
      if (seenEff.has(eff)) {
        errors.push(`${pCtx}: duplicate effector '${eff}'`);
        return;
      }
      seenEff.add(eff);
      const side: "L" | "R" = eff.endsWith("_L") ? "L" : "R";
      const prevEff = seenSide.get(side);
      if (prevEff) {
        errors.push(`${pCtx}: conflicting ${side} upper-limb self pins '${prevEff}' and '${eff}'`);
      } else {
        seenSide.set(side, eff);
      }
      if ((eff as string) === (tgt as string) || SAME_ARM_FORBIDDEN_TARGETS[side].has(tgt)) {
        errors.push(`${pCtx}: '${eff}' cannot target same-arm landmark '${tgt}'`);
      }
      if (weight > 0 && flSet.has(`hand_${side}` as FloorPinId)) {
        errors.push(`${pCtx}: '${eff}' conflicts with active floor_pin 'hand_${side}'`);
      }
      if (weight > 0 && (sfActive.has(`hand_${side}`) || sfActive.has(`elbow_${side}`))) {
        errors.push(`${pCtx}: '${eff}' conflicts with active surface_pin on arm_${side}`);
      }
      validPins.push({
        effector: eff,
        target: tgt,
        ...(p.mode !== undefined ? { mode } : {}),
        ...(offsetM ? { offset_m: offsetM } : {}),
        ...(p.weight !== undefined ? { weight } : {}),
      });
    });
    return validPins;
  };
  const docSelfPins = checkSelfPins(obj.self_pins, "self_pins", docFloorPins, docSurfacePins);

  let category: MotionCategory = "mobility";
  if (obj.category !== undefined) {
    if (typeof obj.category === "string" && VALID_CATEGORIES.has(obj.category as MotionCategory)) {
      category = obj.category as MotionCategory;
    } else {
      errors.push(`Invalid category '${String(obj.category)}'`);
    }
  }

  let difficulty: MotionDifficulty = "foundational";
  if (obj.difficulty !== undefined) {
    if (typeof obj.difficulty === "string" && VALID_DIFFICULTIES.has(obj.difficulty as MotionDifficulty)) {
      difficulty = obj.difficulty as MotionDifficulty;
    } else {
      errors.push(`Invalid difficulty '${String(obj.difficulty)}'`);
    }
  }

  let prop: MotionProp = "none";
  if (obj.prop !== undefined) {
    if (typeof obj.prop === "string" && VALID_PROPS.has(obj.prop as MotionProp)) {
      prop = obj.prop as MotionProp;
    } else {
      errors.push(`Invalid prop '${String(obj.prop)}'`);
    }
  }

  const validMuscles = new Set(schema.muscle_zones.map((z) => z.id));
  const checkMuscles = (val: unknown, ctx: string): MuscleActivation | undefined => {
    if (val === undefined || val === null) return undefined;
    if (typeof val !== "object" || Array.isArray(val)) {
      errors.push(`${ctx} must be an object`);
      return undefined;
    }
    const m = val as Record<string, unknown>;
    const prim: string[] = [];
    const sec: string[] = [];
    for (const [tier, target] of [
      ["primary", prim],
      ["secondary", sec],
    ] as const) {
      const arr = m[tier];
      if (arr !== undefined) {
        if (!Array.isArray(arr)) {
          errors.push(`${ctx}.${tier} must be an array`);
        } else {
          for (const item of arr) {
            if (typeof item !== "string" || !validMuscles.has(item)) {
              errors.push(`${ctx}.${tier}: unknown muscle zone '${String(item)}'`);
            } else if (tier === "primary" || !prim.includes(item)) {
              target.push(item);
            }
          }
        }
      }
    }
    return { primary: prim, secondary: sec };
  };

  const docMuscles = checkMuscles(obj.muscles, "muscles") ?? { primary: [], secondary: [] };

  const allDofSpecs: Record<string, { min_deg: number; max_deg: number }> = {
    ...schema.dofs,
    ...(schema.macro_dofs ?? {}),
    ...(schema.ik_dofs ?? {}),
  };

  const teaching =
    obj.teaching !== undefined && validateTeaching(obj.teaching, "teaching", errors, true) ? structuredClone(obj.teaching) : undefined;

  if (!Array.isArray(obj.keyframes) || obj.keyframes.length < 2) {
    errors.push("'keyframes' must be an array with at least 2 keyframes");
  }

  const parsedKfs: MotionKeyframe[] = [];
  if (Array.isArray(obj.keyframes)) {
    obj.keyframes.forEach((rawKf, idx) => {
      if (!rawKf || typeof rawKf !== "object" || Array.isArray(rawKf)) {
        errors.push(`keyframe[${idx}] must be an object`);
        return;
      }
      const kf = rawKf as Record<string, unknown>;
      const tVal = Number(kf.t);
      if (!Number.isFinite(tVal) || tVal < 0 || (Number.isFinite(durationNum) && tVal > durationNum + 1e-4)) {
        errors.push(`keyframe[${idx}]: t=${String(kf.t)} out of [0, ${durationNum}]`);
      }

      let easing: EasingMode = "smooth";
      if (kf.easing !== undefined) {
        if (typeof kf.easing === "string" && VALID_EASINGS.has(kf.easing as EasingMode)) {
          easing = kf.easing as EasingMode;
        } else {
          errors.push(`keyframe[${idx}]: invalid easing '${String(kf.easing)}'`);
        }
      }

      const shapes = kf.shape_weights;
      const validShapes = isShapeWeights(shapes) && Object.keys(shapes).every(name => schema.shape_weights?.[name]);
      if (shapes !== undefined && !validShapes) {
        errors.push(`keyframe[${idx}]: expected named shape_weights in [0, 1]`);
      }
      const heading = kf.heading_deg;
      if (heading !== undefined && !Number.isFinite(heading)) {
        errors.push(`keyframe[${idx}]: heading_deg must be a finite number`);
      }

      let pelvisOffset: [number, number, number] | undefined;
      if (kf.pelvis_offset_m !== undefined) {
        if (
          Array.isArray(kf.pelvis_offset_m) &&
          kf.pelvis_offset_m.length === 3 &&
          kf.pelvis_offset_m.every((n) => Number.isFinite(Number(n)))
        ) {
          pelvisOffset = [
            Number(kf.pelvis_offset_m[0]),
            Number(kf.pelvis_offset_m[1]),
            Number(kf.pelvis_offset_m[2]),
          ];
        } else {
          errors.push(`keyframe[${idx}]: pelvis_offset_m must be [x, y, z] numbers`);
        }
      }

      if (!kf.dofs || typeof kf.dofs !== "object" || Array.isArray(kf.dofs)) {
        errors.push(`keyframe[${idx}]: missing 'dofs' object`);
        return;
      }
      const cleanDofs: Record<string, number> = {};
      for (const [dofName, rawDeg] of Object.entries(kf.dofs as Record<string, unknown>)) {
        const spec = allDofSpecs[dofName];
        if (!spec) {
          errors.push(`keyframe[${idx}]: unknown DOF '${dofName}'`);
          continue;
        }
        const deg = Number(rawDeg);
        if (!Number.isFinite(deg)) {
          errors.push(`keyframe[${idx}]: DOF '${dofName}' value is not finite`);
          continue;
        }
        if (deg < spec.min_deg || deg > spec.max_deg) {
          const clamped = Math.max(spec.min_deg, Math.min(spec.max_deg, deg));
          warnings.push(
            `keyframe[${idx}] '${dofName}' clamped ${deg}° -> ${clamped}° [${spec.min_deg}, ${spec.max_deg}]`
          );
          cleanDofs[dofName] = clamped;
        } else {
          cleanDofs[dofName] = deg;
        }
      }

      const kfFloorPins = checkFloorPins(kf.floor_pins, `keyframe[${idx}].floor_pins`);
      const effFloorPins = kf.floor_pins !== undefined ? kfFloorPins : docFloorPins;
      const kfSurfacePins =
        kf.surface_pins !== undefined
          ? checkSurfacePins(kf.surface_pins, `keyframe[${idx}].surface_pins`, effFloorPins)
          : undefined;
      if (kf.surface_pins === undefined && kf.floor_pins !== undefined && obj.surface_pins !== undefined) {
        checkSurfacePins(obj.surface_pins, `keyframe[${idx}].surface_pins`, effFloorPins);
      }
      const effSurfacePins = kf.surface_pins !== undefined ? kfSurfacePins : docSurfacePins;
      const kfSelfPins =
        kf.self_pins !== undefined
          ? checkSelfPins(kf.self_pins, `keyframe[${idx}].self_pins`, effFloorPins, effSurfacePins)
          : undefined;
      if (
        kf.self_pins === undefined &&
        (kf.floor_pins !== undefined || kf.surface_pins !== undefined) &&
        obj.self_pins !== undefined
      ) {
        checkSelfPins(obj.self_pins, `keyframe[${idx}].self_pins`, effFloorPins, effSurfacePins);
      }
      if (kf.best_view !== undefined && !isCameraPreset(kf.best_view)) {
        errors.push(`keyframe[${idx}]: invalid best_view '${String(kf.best_view)}'`);
      }
      const activeMuscles = checkMuscles(kf.active_muscles, `keyframe[${idx}].active_muscles`);
      parsedKfs.push({
        t: Math.max(0, Math.min(durationNum || 0, Number.isFinite(tVal) ? tVal : 0)),
        label: typeof kf.label === "string" ? kf.label : "",
        cue: typeof kf.cue === "string" ? kf.cue : "",
        ...(isCameraPreset(kf.best_view) ? { best_view: kf.best_view } : {}),
        easing,
        ...(validShapes ? { shape_weights: { ...shapes } } : {}),
        ...(typeof heading === "number" ? { heading_deg: heading } : {}),
        ...(pelvisOffset ? { pelvis_offset_m: pelvisOffset } : {}),
        ...(kfFloorPins !== undefined ? { floor_pins: kfFloorPins } : {}),
        ...(kfSelfPins !== undefined ? { self_pins: kfSelfPins } : {}),
        ...(kfSurfacePins !== undefined ? { surface_pins: kfSurfacePins } : {}),
        dofs: cleanDofs,
        ...(activeMuscles ? { active_muscles: activeMuscles } : {}),
      });
    });
  }

  parsedKfs.sort((a, b) => a.t - b.t);
  for (let i = 1; i < parsedKfs.length; i++) {
    if (parsedKfs[i].t <= parsedKfs[i - 1].t) {
      errors.push(`Keyframe timestamps must strictly increase (keyframe ${i}: ${parsedKfs[i].t}s)`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const parseStrList = (val: unknown): string[] | undefined => {
    if (!Array.isArray(val)) return undefined;
    return val.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim());
  };

  const viewsRaw = Array.isArray(obj.recommended_views)
    ? obj.recommended_views.filter((v): v is CameraPreset => typeof v === "string" && VALID_VIEWS.has(v as CameraPreset))
    : undefined;

  const motion: MotionDocument = {
    id: obj.id as string,
    name: (obj.name as string).trim(),
    description: typeof obj.description === "string" ? obj.description : "",
    fps: Math.round(fpsNum),
    duration_s: durationNum,
    loop: typeof obj.loop === "boolean" ? obj.loop : true,
    ground_contact: groundContact,
    ...(docFloorPins !== undefined ? { floor_pins: docFloorPins } : {}),
    ...(docSelfPins !== undefined ? { self_pins: docSelfPins } : {}),
    ...(gaze && { gaze_target: structuredClone(gaze) }),
    ...(docApparatus !== undefined ? { apparatus: docApparatus } : {}),
    ...(docSurfacePins !== undefined ? { surface_pins: docSurfacePins } : {}),
    ...(docAccessories !== undefined ? { accessories: docAccessories } : {}),
    category,
    equipment: parseStrList(obj.equipment) ?? ["bodyweight"],
    focus: parseStrList(obj.focus) ?? [],
    difficulty,
    tags: parseStrList(obj.tags) ?? [],
    prop,
    recommended_views: viewsRaw?.length ? viewsRaw : ["three_quarter", "side_right", "front"],
    muscles: docMuscles,
    ...(teaching ? { teaching } : {}),
    keyframes: parsedKfs,
  };
  if (reopenStaleReview(motion)) {
    warnings.push("The text changed after its review, so its teaching notes are a draft again");
  }
  return { ok: true, warnings, motion };
}

export interface StudioElements {
  metadataDrawer: HTMLElement;
  kfTrack: HTMLElement;
  timelinePanel: HTMLElement;
  inspector: HTMLElement;
}

export interface StudioCallbacks {
  onDraftChanged: (draft: MotionDocument, dirty: boolean) => void;
  onMotionBaked?: (entry: MotionEntry) => void;
  onToast: (message: string, tone?: "info" | "warn" | "error") => void;
}

interface DraftCacheEntry {
  draft: MotionDocument;
  baseline: MotionDocument;
}

interface PoseClipboard {
  dofs: Record<string, number>;
  heading_deg?: number;
  shape_weights?: ShapeWeights;
  pelvis_offset_m?: [number, number, number];
  floor_pins: FloorPinId[];
  self_pins: SelfPinSpec[];
  surface_pins: SurfacePinSpec[];
  active_muscles?: MuscleActivation;
}

interface DofRowRefs {
  item: DofControlItem;
  sideMode: "single" | "pair" | "L" | "R";
  primaryKey: string;
  secondaryKey: string | null;
  rowEl: HTMLElement;
  sliderEl: HTMLInputElement;
  valueEl: HTMLElement;
  coupledEl: HTMLElement;
  symBadgeEl: HTMLElement | null;
  resetBtn: HTMLButtonElement;
}

interface PelvisOffsetRowRefs {
  axisIdx: 0 | 1 | 2;
  rowEl: HTMLElement;
  sliderEl: HTMLInputElement;
  valueEl: HTMLElement;
  resetBtn: HTMLButtonElement;
}

interface FloorPinChipRef {
  pins: FloorPinId[];
  btnEl: HTMLButtonElement;
}

interface SelfPinRowRefs {
  effector: SelfPinEffector;
  rowEl: HTMLElement;
  targetSelect: HTMLSelectElement;
  subEl: HTMLElement;
  modeSelect: HTMLSelectElement;
  weightSlider: HTMLInputElement;
  weightValEl: HTMLElement;
  offsetInputs: [HTMLInputElement, HTMLInputElement, HTMLInputElement];
  clearBtn: HTMLButtonElement;
}

interface ApparatusCardRefs {
  index: number;
  idInput: HTMLInputElement;
  kindSelect: HTMLSelectElement;
  posInputs: [HTMLInputElement, HTMLInputElement, HTMLInputElement];
  sizeInputs: [HTMLInputElement, HTMLInputElement, HTMLInputElement];
  yawInput: HTMLInputElement;
  slopeInput: HTMLInputElement | null;
}

interface SurfacePinRowRefs {
  effector: SurfacePinEffector;
  rowEl: HTMLElement;
  surfaceSelect: HTMLSelectElement;
  contactSelect: HTMLSelectElement;
  weightSlider: HTMLInputElement;
  weightValEl: HTMLElement;
  customOffsetCheck: HTMLInputElement;
  offsetHintEl: HTMLElement;
  offsetRowEl: HTMLElement;
  offsetInputs: [HTMLInputElement, HTMLInputElement, HTMLInputElement];
}

interface PelvicTuckRowRefs {
  rowEl: HTMLElement;
  sliderEl: HTMLInputElement;
  valueEl: HTMLElement;
  resetBtn: HTMLButtonElement;
}

const MUSCLE_GROUP_ORDER = [
  "Core & Spine",
  "Chest & Back",
  "Shoulders & Arms",
  "Hips & Thighs",
  "Lower Leg & Foot",
];

function getOrderedMuscleGroups(zones: MuscleZoneSpec[]): string[] {
  const present = new Set(zones.map((z) => z.group ?? "Other"));
  const out: string[] = [];
  for (const name of MUSCLE_GROUP_ORDER) {
    if (present.has(name)) {
      out.push(name);
      present.delete(name);
    }
  }
  for (const extra of present) {
    if (extra !== "Other") out.push(extra);
  }
  if (present.has("Other")) out.push("Other");
  return out;
}

/**
 * Orchestrates live authoring controls in Studio mode on top of MovementViewer draft APIs.
 */
export class MotionStudio {
  private viewer: MovementViewer;
  private manifest: MotionManifest;
  private schema: RigSchema;
  private elements: StudioElements;
  private callbacks: StudioCallbacks;

  private active = false;
  private draftCache = new Map<string, DraftCacheEntry>();
  private activeDraft: MotionDocument | null = null;
  private baselineDraft: MotionDocument | null = null;
  private undoStack: MotionDocument[] = [];
  private redoStack: MotionDocument[] = [];
  private pendingDragSnapshot: MotionDocument | null = null;

  private selectedKfIndex = 0;
  private symmetryLock = true;
  private authoredOnly = false;
  private dofFilterQuery = "";
  private metadataOpen = false;
  private openAccordions = new Set<string>(["pelvis", "spine", "shoulders"]);
  private expandedMicro = new Set<string>();
  private devApiAvailable = false;
  private hasBaseRig = false;
  private busyAction: null | "save" | "bake" = null;
  private draftRequestSeq = 0;
  private poseClipboard: PoseClipboard | null = null;

  // Timeline DOM refs
  private btnAddKf!: HTMLButtonElement;
  private btnDupKf!: HTMLButtonElement;
  private btnDelKf!: HTMLButtonElement;
  private btnCopyPose!: HTMLButtonElement;
  private btnPastePose!: HTMLButtonElement;
  private btnFlipPose!: HTMLButtonElement;
  private btnLoopEnd!: HTMLButtonElement;
  private inputDuration!: HTMLInputElement;
  private inputKfTime!: HTMLInputElement;
  private selectKfEasing!: HTMLSelectElement;
  private inputKfLabel!: HTMLInputElement;
  private inputKfCue!: HTMLInputElement;

  // Inspector DOM refs
  private editTarget = document.createElement("span");
  private previousKf = document.createElement("button");
  private nextKf = document.createElement("button");
  private selectInspectorTab!: ReturnType<typeof bindTabs>;
  private toggleSymLock!: HTMLInputElement;
  private asymHintEl!: HTMLElement;
  private diagBarEl!: HTMLElement;
  private tabJointsBtn!: HTMLButtonElement;
  private tabMusclesBtn!: HTMLButtonElement;
  private tabMusclesCountEl!: HTMLElement;
  private jointsPaneEl!: HTMLElement;
  private musclesPaneEl!: HTMLElement;
  private jointsFilterInput!: HTMLInputElement;
  private authoredOnlyBtn!: HTMLButtonElement;
  private accordionsHostEl!: HTMLElement;
  private headingInput: HTMLInputElement | null = null;
  private groundContactSelect: HTMLSelectElement | null = null;
  private pelvisOffsetRefs: PelvisOffsetRowRefs[] = [];
  private floorPinChipRefs: FloorPinChipRef[] = [];
  private selfPinRowRefs: SelfPinRowRefs[] = [];
  private apparatusListHostEl: HTMLElement | null = null;
  private apparatusCardRefs: ApparatusCardRefs[] = [];
  private apparatusSignature = "__unset__";
  private surfacePinsListHostEl: HTMLElement | null = null;
  private surfacePinRowRefs: SurfacePinRowRefs[] = [];
  private surfacePinsSignature = "__unset__";
  private accessoriesListHostEl: HTMLElement | null = null;
  private accessoriesSignature = "__unset__";
  private pelvisTuckRefs: PelvicTuckRowRefs | null = null;
  private dofRowRefs: DofRowRefs[] = [];
  private muscleRowEls = new Map<string, HTMLButtonElement>();

  // Footer refs
  private btnUndo!: HTMLButtonElement;
  private btnRedo!: HTMLButtonElement;
  private btnReset!: HTMLButtonElement;
  private btnExportJson!: HTMLButtonElement;
  private btnCopyJson!: HTMLButtonElement;
  private btnSaveDraft!: HTMLButtonElement;
  private btnSaveBake!: HTMLButtonElement;

  // Metadata DOM refs
  private metaHeaderToggle!: HTMLButtonElement;
  private metaIdInput!: HTMLInputElement;
  private metaNameInput!: HTMLInputElement;
  private metaDescInput!: HTMLTextAreaElement;
  private metaGcSelect!: HTMLSelectElement;
  private metaCategorySelect!: HTMLSelectElement;
  private metaDiffSelect!: HTMLSelectElement;
  private metaPropSelect!: HTMLSelectElement;
  private metaFpsInput!: HTMLInputElement;
  private metaLoopCheck!: HTMLInputElement;
  private metaEquipInput!: HTMLInputElement;
  private metaFocusInput!: HTMLInputElement;
  private metaTagsInput!: HTMLInputElement;

  constructor(opts: {
    viewer: MovementViewer;
    manifest: MotionManifest;
    schema: RigSchema;
    elements: StudioElements;
    callbacks: StudioCallbacks;
  }) {
    this.viewer = opts.viewer;
    this.manifest = opts.manifest;
    this.schema = opts.schema;
    this.elements = opts.elements;
    this.callbacks = opts.callbacks;

    this.buildMetadataDrawer();
    this.buildTimelinePanel();
    new ResizeObserver(() => this.renderKeyframeHandles()).observe(this.elements.kfTrack);
    this.buildInspectorPanel();
    void this.probeDevApi();
  }

  public hasDevApi(): boolean {
    return this.devApiAvailable;
  }

  public setActive(isActive: boolean): void {
    this.active = isActive;
    if (!isActive) {
      this.draftRequestSeq += 1;
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public getActiveDraft(): MotionDocument | null {
    return this.activeDraft;
  }

  public isDirty(motionId: string): boolean {
    const cached = this.draftCache.get(motionId);
    if (!cached) return false;
    return serializeMotionDocument(cached.draft) !== serializeMotionDocument(cached.baseline);
  }

  public getCustomDrafts(): MotionDocument[] {
    const manifestIds = new Set(this.manifest.motions.map((m) => m.id));
    const customs: MotionDocument[] = [];
    for (const [id, entry] of this.draftCache.entries()) {
      if (!manifestIds.has(id)) {
        customs.push(entry.draft);
      }
    }
    return customs;
  }

  public async openCachedDraft(motionId: string, options: { preserveCamera?: boolean } = {}): Promise<boolean> {
    const seq = ++this.draftRequestSeq;
    const cached = this.draftCache.get(motionId);
    if (!cached) return false;
    return this.activateDraft(
      cloneMotionDocument(cached.draft),
      cloneMotionDocument(cached.baseline),
      {
        preserveCamera: options.preserveCamera,
        initialTime: 0,
      },
      seq
    );
  }

  private getAllExistingIds(): Set<string> {
    const ids = new Set<string>(this.manifest.motions.map((m) => m.id));
    for (const id of this.draftCache.keys()) ids.add(id);
    if (this.activeDraft) ids.add(this.activeDraft.id);
    return ids;
  }

  private saveToCache(): void {
    if (!this.activeDraft || !this.baselineDraft) return;
    this.draftCache.set(this.activeDraft.id, {
      draft: cloneMotionDocument(this.activeDraft),
      baseline: cloneMotionDocument(this.baselineDraft),
    });
  }

  private entryHasAuthoredDofs(entry: MotionEntry): boolean {
    return entry.phases.some((ph) => ph.dofs !== undefined);
  }

  private async fetchAuthoredMotion(entryId: string): Promise<MotionDocument | null> {
    // Prefer live dev API, then static motions-source JSON synced alongside viewer assets.
    const slug = encodeURIComponent(entryId);
    const urls = [`/api/motions/${slug}`, `/assets/motions-source/${slug}.json`];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        const ctype = res.headers.get("content-type") ?? "";
        if (res.ok && ctype.includes("application/json")) {
          const parsed = (await res.json()) as unknown;
          const v = validateImportedMotion(parsed, this.schema);
          if (v.ok) {
            return cloneMotionDocument(v.motion);
          }
        }
      } catch {
        // Try next authored motion source
      }
    }
    return null;
  }

  private async resolveMotionDocument(
    entry: MotionEntry,
    requestSeq: number
  ): Promise<{ draft: MotionDocument; baseline: MotionDocument } | null> {
    if (!this.active || requestSeq !== this.draftRequestSeq) {
      return null;
    }
    const cached = this.draftCache.get(entry.id);
    if (cached) {
      return {
        draft: cloneMotionDocument(cached.draft),
        baseline: cloneMotionDocument(cached.baseline),
      };
    }
    const authored = await this.fetchAuthoredMotion(entry.id);
    if (!this.active || requestSeq !== this.draftRequestSeq) {
      return null;
    }
    if (authored) {
      return {
        draft: cloneMotionDocument(authored),
        baseline: cloneMotionDocument(authored),
      };
    }
    if (this.entryHasAuthoredDofs(entry)) {
      const fromManifest = entryToMotionDocument(entry);
      return {
        draft: cloneMotionDocument(fromManifest),
        baseline: cloneMotionDocument(fromManifest),
      };
    }
    this.callbacks.onToast(
      `Authored keyframes unavailable for "${entry.name}" (slim manifest has no DOFs). Import a motion JSON or run via local dev server.`,
      "error"
    );
    return null;
  }

  public async openManifestEntry(
    entry: MotionEntry,
    options: { preserveCamera?: boolean; initialTime?: number } = {}
  ): Promise<boolean> {
    const seq = ++this.draftRequestSeq;
    const resolved = await this.resolveMotionDocument(entry, seq);
    if (!resolved || !this.active || seq !== this.draftRequestSeq) return false;
    return this.activateDraft(resolved.draft, resolved.baseline, options, seq);
  }

  public async cloneManifestEntry(entry: MotionEntry): Promise<MotionDocument | null> {
    const seq = ++this.draftRequestSeq;
    const resolved = await this.resolveMotionDocument(entry, seq);
    if (!resolved || !this.active || seq !== this.draftRequestSeq) return null;
    const baseDoc = resolved.draft;

    const cloned = cloneMotionDocument(baseDoc);
    cloned.id = uniqueId(`${entry.id}-custom`, this.getAllExistingIds());
    cloned.name = `${baseDoc.name} (Custom)`;
    reopenReview(cloned);
    const activated = await this.activateDraft(
      cloned,
      cloneMotionDocument(cloned),
      { preserveCamera: false, initialTime: 0 },
      seq
    );
    if (!activated) return null;
    this.callbacks.onToast(`Cloned "${entry.name}" into Studio draft (${cloned.id})`, "info");
    return cloned;
  }

  public async createNewFromPreset(preset: StudioPresetKind): Promise<MotionDocument | null> {
    const seq = ++this.draftRequestSeq;
    const doc = createPresetMotion(preset, this.getAllExistingIds());
    const activated = await this.activateDraft(
      doc,
      cloneMotionDocument(doc),
      { preserveCamera: false, initialTime: 0 },
      seq
    );
    if (!activated) return null;
    this.metadataOpen = true;
    this.syncMetadataDrawerVisibility();
    this.callbacks.onToast(`Created "${doc.name}" from preset`, "info");
    return doc;
  }

  public async importJsonFile(file: File): Promise<MotionDocument | null> {
    const seq = ++this.draftRequestSeq;
    let parsed: unknown;
    try {
      const text = await file.text();
      if (!this.active || seq !== this.draftRequestSeq) return null;
      parsed = JSON.parse(text);
    } catch (err) {
      if (!this.active || seq !== this.draftRequestSeq) return null;
      this.callbacks.onToast(`Invalid JSON file: ${String(err)}`, "error");
      return null;
    }

    const result = validateImportedMotion(parsed, this.schema);
    if (!result.ok) {
      this.callbacks.onToast(`Import validation failed: ${result.errors[0]}`, "error");
      return null;
    }

    const doc = result.motion;
    const activated = await this.activateDraft(
      doc,
      cloneMotionDocument(doc),
      { preserveCamera: false, initialTime: 0 },
      seq
    );
    if (!activated) return null;
    if (result.warnings.length > 0) {
      this.callbacks.onToast(`Imported "${doc.name}" with ${result.warnings.length} warning(s): ${result.warnings[0]}`, "warn");
    } else {
      this.callbacks.onToast(`Imported "${doc.name}" into Studio`, "info");
    }
    return doc;
  }

  private async activateDraft(
    draft: MotionDocument,
    baseline: MotionDocument,
    options: { preserveCamera?: boolean; initialTime?: number },
    requestSeq: number
  ): Promise<boolean> {
    const isStale = (): boolean => !this.active || requestSeq !== this.draftRequestSeq;
    if (isStale()) return false;

    const targetTime = Math.max(0, Math.min(draft.duration_s, options.initialTime ?? 0));
    await this.viewer.loadMotionDraft(draft, {
      preserveCamera: options.preserveCamera,
      initialTime: targetTime,
      isCanceled: isStale,
    });
    if (isStale()) return false;

    this.activeDraft = draft;
    this.baselineDraft = baseline;
    this.undoStack = [];
    this.redoStack = [];
    this.pendingDragSnapshot = null;
    this.selectedKfIndex = this.findNearestKeyframeIndex(targetTime);

    this.viewer.setAutoMuscleHighlight(true);
    this.saveToCache();
    this.syncAllUi(true);
    this.callbacks.onDraftChanged(draft, this.isDirty(draft.id));
    return true;
  }

  private findNearestKeyframeIndex(t: number): number {
    if (!this.activeDraft || this.activeDraft.keyframes.length === 0) return 0;
    const kfs = this.activeDraft.keyframes;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < kfs.length; i++) {
      const d = Math.abs(kfs[i].t - t);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  private pushUndoSnapshot(snapshot?: MotionDocument): void {
    const src = snapshot ?? this.activeDraft;
    if (!src) return;
    this.undoStack.push(cloneMotionDocument(src));
    if (this.undoStack.length > 60) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    this.updateHistoryButtons();
  }

  private beginDragEdit(): void {
    if (!this.pendingDragSnapshot && this.activeDraft) {
      this.pendingDragSnapshot = cloneMotionDocument(this.activeDraft);
    }
  }

  private commitDragEdit(): void {
    if (!this.pendingDragSnapshot || !this.activeDraft) {
      this.pendingDragSnapshot = null;
      return;
    }
    const before = serializeMotionDocument(this.pendingDragSnapshot);
    const after = serializeMotionDocument(this.activeDraft);
    if (before !== after) {
      this.pushUndoSnapshot(this.pendingDragSnapshot);
    }
    this.pendingDragSnapshot = null;
  }

  public undo(): void {
    if (!this.active || this.undoStack.length === 0 || !this.activeDraft) return;
    const prev = this.undoStack.pop()!;
    this.redoStack.push(cloneMotionDocument(this.activeDraft));
    this.applyReplacedDraft(prev, true);
  }

  public redo(): void {
    if (!this.active || this.redoStack.length === 0 || !this.activeDraft) return;
    const next = this.redoStack.pop()!;
    this.undoStack.push(cloneMotionDocument(this.activeDraft));
    this.applyReplacedDraft(next, true);
  }

  public resetToBaseline(): void {
    if (!this.activeDraft || !this.baselineDraft) return;
    if (serializeMotionDocument(this.activeDraft) === serializeMotionDocument(this.baselineDraft)) {
      this.callbacks.onToast("Draft matches baseline", "info");
      return;
    }
    this.pushUndoSnapshot();
    this.applyReplacedDraft(cloneMotionDocument(this.baselineDraft), true);
    this.callbacks.onToast("Reset draft to baseline", "info");
  }

  private applyReplacedDraft(doc: MotionDocument, rebuildJoints: boolean): void {
    this.activeDraft = doc;
    this.selectedKfIndex = Math.max(0, Math.min(doc.keyframes.length - 1, this.selectedKfIndex));
    const kfTime = doc.keyframes[this.selectedKfIndex]?.t ?? 0;
    this.viewer.pause();
    this.viewer.updateMotionDraft(doc, { preserveTime: true, recomputeAnchors: true });
    this.viewer.seek(kfTime);
    this.saveToCache();
    this.syncAllUi(rebuildJoints);
    this.callbacks.onDraftChanged(doc, this.isDirty(doc.id));
  }

  private commitDraftUpdate(options: {
    recomputeAnchors: boolean;
    rebuildJoints?: boolean;
    seekToSelectedKf?: boolean;
  }): void {
    if (!this.activeDraft) return;
    if (reopenStaleReview(this.activeDraft)) {
      this.callbacks.onToast("Text changed, so its teaching notes are a draft again", "info");
    }
    if (options.seekToSelectedKf) {
      const kf = this.activeDraft.keyframes[this.selectedKfIndex];
      if (kf) {
        this.viewer.pause();
        this.viewer.updateMotionDraft(this.activeDraft, {
          preserveTime: true,
          recomputeAnchors: options.recomputeAnchors,
        });
        this.viewer.seek(kf.t);
      }
    } else {
      this.viewer.updateMotionDraft(this.activeDraft, {
        preserveTime: true,
        recomputeAnchors: options.recomputeAnchors,
      });
    }
    this.saveToCache();
    if (options.rebuildJoints) {
      this.renderJointAccordions();
    } else {
      this.syncJointRowValues();
    }
    this.syncMusclePainterRows();
    this.renderDiagnostics(this.viewer.getDiagnostics());
    this.renderKeyframeHandles();
    this.syncTimelineInputs();
    this.updateHistoryButtons();
    this.callbacks.onDraftChanged(this.activeDraft, this.isDirty(this.activeDraft.id));
  }

  public onFrameState(state: FrameState): void {
    if (!this.active || !this.activeDraft) return;
    if (state.diagnostics !== undefined) {
      this.renderDiagnostics(state.diagnostics);
    }
    if (this.viewer.isPlaying()) {
      this.syncMusclePainterRows();
    }
  }

  public stepKeyframe(delta: -1 | 1): void {
    if (!this.active || !this.activeDraft) return;
    const len = this.activeDraft.keyframes.length;
    if (len === 0) return;
    const nextIdx = Math.max(0, Math.min(len - 1, this.selectedKfIndex + delta));
    this.selectKeyframe(nextIdx, true);
  }

  public selectKeyframe(index: number, seekViewer = true): void {
    if (!this.activeDraft || this.activeDraft.keyframes.length === 0) return;
    this.selectedKfIndex = Math.max(0, Math.min(this.activeDraft.keyframes.length - 1, index));
    if (seekViewer) {
      this.viewer.pause();
      this.viewer.seek(this.activeDraft.keyframes[this.selectedKfIndex].t);
    }
    this.renderKeyframeHandles();
    this.syncTimelineInputs();
    if (this.authoredOnly) {
      this.renderJointAccordions();
    } else {
      this.syncJointRowValues();
    }
    this.syncMusclePainterRows();
  }

  // ==================== UI Builders ====================

  private buildMetadataDrawer(): void {
    const host = this.elements.metadataDrawer;
    host.innerHTML = "";

    const headerBtn = document.createElement("button");
    headerBtn.type = "button";
    headerBtn.className = "meta-drawer-toggle";
    headerBtn.innerHTML = `<span>Motion Metadata</span><span class="meta-chevron">▾</span>`;
    headerBtn.addEventListener("click", () => {
      this.metadataOpen = !this.metadataOpen;
      this.syncMetadataDrawerVisibility();
    });
    this.metaHeaderToggle = headerBtn;

    const body = document.createElement("div");
    body.className = "meta-drawer-body";

    const makeTextRow = (label: string, inputEl: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) => {
      const wrap = document.createElement("label");
      wrap.className = "meta-field";
      const lbl = document.createElement("span");
      lbl.className = "meta-label";
      lbl.textContent = label;
      wrap.append(lbl, inputEl);
      body.appendChild(wrap);
    };

    this.metaIdInput = document.createElement("input");
    this.metaIdInput.type = "text";
    this.metaIdInput.className = "studio-input mono";
    this.metaIdInput.placeholder = "lowercase-slug";
    this.metaIdInput.addEventListener("change", () => {
      if (!this.activeDraft) return;
      const val = this.metaIdInput.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
      if (!val || !SLUG_RE.test(val)) {
        this.metaIdInput.value = this.activeDraft.id;
        this.callbacks.onToast("Slug must contain lowercase letters, numbers, and hyphens", "warn");
        return;
      }
      if (val !== this.activeDraft.id) {
        this.pushUndoSnapshot();
        this.draftCache.delete(this.activeDraft.id);
        this.activeDraft.id = val;
        if (this.baselineDraft) this.baselineDraft.id = val;
        this.metaIdInput.value = val;
        this.commitDraftUpdate({ recomputeAnchors: false });
      }
    });
    makeTextRow("Slug ID", this.metaIdInput);

    this.metaNameInput = document.createElement("input");
    this.metaNameInput.type = "text";
    this.metaNameInput.className = "studio-input";
    this.metaNameInput.addEventListener("focus", () => this.beginDragEdit());
    this.metaNameInput.addEventListener("input", () => {
      if (!this.activeDraft) return;
      this.activeDraft.name = this.metaNameInput.value;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });
    this.metaNameInput.addEventListener("change", () => {
      if (this.activeDraft && !this.activeDraft.name.trim()) {
        this.activeDraft.name = "Untitled Movement";
        this.metaNameInput.value = this.activeDraft.name;
      }
      this.commitDragEdit();
    });
    makeTextRow("Name", this.metaNameInput);

    this.metaDescInput = document.createElement("textarea");
    this.metaDescInput.className = "studio-input studio-textarea";
    this.metaDescInput.rows = 2;
    this.metaDescInput.addEventListener("focus", () => this.beginDragEdit());
    this.metaDescInput.addEventListener("input", () => {
      if (!this.activeDraft) return;
      this.activeDraft.description = this.metaDescInput.value;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });
    this.metaDescInput.addEventListener("change", () => this.commitDragEdit());
    makeTextRow("Description", this.metaDescInput);

    const grid = document.createElement("div");
    grid.className = "meta-grid-2";

    this.metaGcSelect = document.createElement("select");
    this.metaGcSelect.className = "studio-select";
    for (const gc of GROUND_CONTACTS) {
      const opt = document.createElement("option");
      opt.value = gc;
      opt.textContent = gc;
      this.metaGcSelect.appendChild(opt);
    }
    this.metaGcSelect.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.ground_contact = this.metaGcSelect.value as GroundContactMode;
      if (this.groundContactSelect) this.groundContactSelect.value = this.metaGcSelect.value;
      this.commitDraftUpdate({ recomputeAnchors: true });
    });

    this.metaCategorySelect = document.createElement("select");
    this.metaCategorySelect.className = "studio-select";
    for (const cat of VALID_CATEGORIES) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      this.metaCategorySelect.appendChild(opt);
    }
    this.metaCategorySelect.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.category = this.metaCategorySelect.value as MotionCategory;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });

    this.metaDiffSelect = document.createElement("select");
    this.metaDiffSelect.className = "studio-select";
    for (const diff of VALID_DIFFICULTIES) {
      const opt = document.createElement("option");
      opt.value = diff;
      opt.textContent = diff;
      this.metaDiffSelect.appendChild(opt);
    }
    this.metaDiffSelect.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.difficulty = this.metaDiffSelect.value as MotionDifficulty;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });

    this.metaPropSelect = document.createElement("select");
    this.metaPropSelect.className = "studio-select";
    for (const p of VALID_PROPS) {
      const opt = document.createElement("option");
      opt.value = p;
      opt.textContent = p;
      this.metaPropSelect.appendChild(opt);
    }
    this.metaPropSelect.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.prop = this.metaPropSelect.value as MotionProp;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });

    this.metaFpsInput = document.createElement("input");
    this.metaFpsInput.type = "number";
    this.metaFpsInput.min = "12";
    this.metaFpsInput.max = "120";
    this.metaFpsInput.step = "1";
    this.metaFpsInput.className = "studio-input";
    this.metaFpsInput.addEventListener("change", () => {
      if (!this.activeDraft) return;
      const val = Math.max(12, Math.min(120, Math.round(Number(this.metaFpsInput.value) || 30)));
      this.pushUndoSnapshot();
      this.activeDraft.fps = val;
      this.metaFpsInput.value = String(val);
      this.commitDraftUpdate({ recomputeAnchors: false });
    });

    this.metaLoopCheck = document.createElement("input");
    this.metaLoopCheck.type = "checkbox";
    this.metaLoopCheck.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.loop = this.metaLoopCheck.checked;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });

    const wrapCell = (label: string, el: HTMLElement) => {
      const cell = document.createElement("label");
      cell.className = "meta-field";
      const sp = document.createElement("span");
      sp.className = "meta-label";
      sp.textContent = label;
      cell.append(sp, el);
      grid.appendChild(cell);
    };
    wrapCell("Ground", this.metaGcSelect);
    wrapCell("Category", this.metaCategorySelect);
    wrapCell("Difficulty", this.metaDiffSelect);
    wrapCell("Prop", this.metaPropSelect);
    wrapCell("FPS", this.metaFpsInput);

    const loopCell = document.createElement("label");
    loopCell.className = "meta-field meta-check-field";
    const loopLabel = document.createElement("span");
    loopLabel.className = "meta-label";
    loopLabel.textContent = "Loop";
    loopCell.append(loopLabel, this.metaLoopCheck);
    grid.appendChild(loopCell);

    body.appendChild(grid);

    const parseCsv = (str: string) =>
      str
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

    this.metaEquipInput = document.createElement("input");
    this.metaEquipInput.type = "text";
    this.metaEquipInput.className = "studio-input";
    this.metaEquipInput.placeholder = "bodyweight, floor";
    this.metaEquipInput.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.equipment = parseCsv(this.metaEquipInput.value);
      this.commitDraftUpdate({ recomputeAnchors: false });
    });
    makeTextRow("Equipment", this.metaEquipInput);

    this.metaFocusInput = document.createElement("input");
    this.metaFocusInput.type = "text";
    this.metaFocusInput.className = "studio-input";
    this.metaFocusInput.placeholder = "hip, shoulder, core";
    this.metaFocusInput.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.focus = parseCsv(this.metaFocusInput.value);
      this.commitDraftUpdate({ recomputeAnchors: false });
    });
    makeTextRow("Focus", this.metaFocusInput);

    this.metaTagsInput = document.createElement("input");
    this.metaTagsInput.type = "text";
    this.metaTagsInput.className = "studio-input";
    this.metaTagsInput.placeholder = "comma, separated, tags";
    this.metaTagsInput.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.tags = parseCsv(this.metaTagsInput.value);
      this.commitDraftUpdate({ recomputeAnchors: false });
    });
    makeTextRow("Tags", this.metaTagsInput);

    host.append(headerBtn, body);
    this.syncMetadataDrawerVisibility();
  }

  private syncMetadataDrawerVisibility(): void {
    this.elements.metadataDrawer.classList.toggle("open", this.metadataOpen);
    this.metaHeaderToggle.setAttribute("aria-expanded", String(this.metadataOpen));
  }

  private syncMetadataFields(): void {
    const d = this.activeDraft;
    if (!d) return;
    if (document.activeElement !== this.metaIdInput) this.metaIdInput.value = d.id;
    if (document.activeElement !== this.metaNameInput) this.metaNameInput.value = d.name;
    if (document.activeElement !== this.metaDescInput) this.metaDescInput.value = d.description ?? "";
    this.metaGcSelect.value = d.ground_contact ?? "both_feet";
    this.metaCategorySelect.value = d.category ?? "mobility";
    this.metaDiffSelect.value = d.difficulty ?? "foundational";
    this.metaPropSelect.value = d.prop ?? "none";
    this.metaFpsInput.value = String(d.fps ?? 30);
    this.metaLoopCheck.checked = d.loop ?? true;
    this.metaEquipInput.value = (d.equipment ?? []).join(", ");
    this.metaFocusInput.value = (d.focus ?? []).join(", ");
    this.metaTagsInput.value = (d.tags ?? []).join(", ");
  }

  private buildTimelinePanel(): void {
    const panel = this.elements.timelinePanel;
    panel.innerHTML = "";

    const actionsRow = document.createElement("div");
    actionsRow.className = "timeline-actions-row";

    const crudGroup = document.createElement("div");
    crudGroup.className = "timeline-crud-group";

    this.btnAddKf = document.createElement("button");
    this.btnAddKf.type = "button";
    this.btnAddKf.className = "btn btn-sm";
    this.btnAddKf.textContent = "+ Keyframe";
    this.btnAddKf.title = "Sample pose at current playhead and insert a keyframe";
    this.btnAddKf.addEventListener("click", () => this.addKeyframeAtPlayhead());

    this.btnDupKf = document.createElement("button");
    this.btnDupKf.type = "button";
    this.btnDupKf.className = "btn btn-sm";
    this.btnDupKf.textContent = "Duplicate";
    this.btnDupKf.title = "Clone selected keyframe right after current timestamp";
    this.btnDupKf.addEventListener("click", () => this.duplicateSelectedKeyframe());

    this.btnDelKf = document.createElement("button");
    this.btnDelKf.type = "button";
    this.btnDelKf.className = "btn btn-sm btn-danger-subtle";
    this.btnDelKf.textContent = "Delete";
    this.btnDelKf.addEventListener("click", () => this.deleteSelectedKeyframe());

    this.btnCopyPose = document.createElement("button");
    this.btnCopyPose.type = "button";
    this.btnCopyPose.className = "btn btn-sm";
    this.btnCopyPose.textContent = "Copy Pose";
    this.btnCopyPose.title = "Copy selected keyframe DOFs, heading, offset, pins, and muscles";
    this.btnCopyPose.addEventListener("click", () => this.copySelectedPose());

    this.btnPastePose = document.createElement("button");
    this.btnPastePose.type = "button";
    this.btnPastePose.className = "btn btn-sm";
    this.btnPastePose.textContent = "Paste Pose";
    this.btnPastePose.title = "Paste copied pose onto selected keyframe";
    this.btnPastePose.disabled = !this.poseClipboard;
    this.btnPastePose.addEventListener("click", () => this.pastePoseToSelected());

    this.btnFlipPose = document.createElement("button");
    this.btnFlipPose.type = "button";
    this.btnFlipPose.className = "btn btn-sm";
    this.btnFlipPose.textContent = "Flip L↔R";
    this.btnFlipPose.title = "Mirror selected keyframe L↔R across DOFs, heading, pins, offset, and muscles";
    this.btnFlipPose.addEventListener("click", () => this.flipSelectedKeyframeLR());

    this.btnLoopEnd = document.createElement("button");
    this.btnLoopEnd.type = "button";
    this.btnLoopEnd.className = "btn btn-sm";
    this.btnLoopEnd.textContent = "Loop End = Start";
    this.btnLoopEnd.title = "Match the first pose at the end, preserving full turns";
    this.btnLoopEnd.addEventListener("click", () => this.matchEndToStart());

    crudGroup.append(
      this.btnAddKf,
      this.btnDupKf,
      this.btnDelKf,
      this.btnCopyPose,
      this.btnPastePose,
      this.btnFlipPose,
      this.btnLoopEnd
    );

    const timingGroup = document.createElement("div");
    timingGroup.className = "timeline-timing-group";

    this.inputDuration = document.createElement("input");
    this.inputDuration.type = "number";
    this.inputDuration.min = "0.5";
    this.inputDuration.max = "60";
    this.inputDuration.step = "0.1";
    this.inputDuration.className = "studio-input num-compact";
    this.inputDuration.addEventListener("change", () => this.handleDurationChange());

    this.inputKfTime = document.createElement("input");
    this.inputKfTime.type = "number";
    this.inputKfTime.min = "0";
    this.inputKfTime.step = "0.05";
    this.inputKfTime.className = "studio-input num-compact";
    this.inputKfTime.addEventListener("change", () => this.handleSelectedKfTimeChange());

    this.selectKfEasing = document.createElement("select");
    this.selectKfEasing.className = "studio-select compact";
    for (const mode of ["smooth", "linear", "ease_in", "ease_out"] as EasingMode[]) {
      const opt = document.createElement("option");
      opt.value = mode;
      opt.textContent = mode;
      this.selectKfEasing.appendChild(opt);
    }
    this.selectKfEasing.addEventListener("change", () => {
      if (!this.activeDraft) return;
      const kf = this.activeDraft.keyframes[this.selectedKfIndex];
      if (!kf) return;
      this.pushUndoSnapshot();
      kf.easing = this.selectKfEasing.value as EasingMode;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });

    const mkInline = (lblText: string, el: HTMLElement) => {
      const wrap = document.createElement("label");
      wrap.className = "inline-field";
      const sp = document.createElement("span");
      sp.textContent = lblText;
      wrap.append(sp, el);
      timingGroup.appendChild(wrap);
    };
    mkInline("Dur (s)", this.inputDuration);
    mkInline("KF t (s)", this.inputKfTime);
    mkInline("Easing", this.selectKfEasing);

    actionsRow.append(crudGroup, timingGroup);

    const cueRow = document.createElement("div");
    cueRow.className = "timeline-cue-row";

    this.inputKfLabel = document.createElement("input");
    this.inputKfLabel.type = "text";
    this.inputKfLabel.className = "studio-input kf-label-input";
    this.inputKfLabel.placeholder = "Phase Label (e.g. Bottom Pause)";
    this.inputKfLabel.setAttribute("aria-label", "Phase label");
    this.inputKfLabel.addEventListener("focus", () => this.beginDragEdit());
    this.inputKfLabel.addEventListener("input", () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      kf.label = this.inputKfLabel.value;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });
    this.inputKfLabel.addEventListener("change", () => this.commitDragEdit());

    this.inputKfCue = document.createElement("input");
    this.inputKfCue.type = "text";
    this.inputKfCue.className = "studio-input kf-cue-input";
    this.inputKfCue.placeholder = "Cue for the movement that starts at this keyframe…";
    this.inputKfCue.setAttribute("aria-label", "Coaching cue");
    this.inputKfCue.addEventListener("focus", () => this.beginDragEdit());
    this.inputKfCue.addEventListener("input", () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      kf.cue = this.inputKfCue.value;
      this.commitDraftUpdate({ recomputeAnchors: false });
    });
    this.inputKfCue.addEventListener("change", () => this.commitDragEdit());

    cueRow.append(this.inputKfLabel, this.inputKfCue);
    panel.append(actionsRow, cueRow);
  }

  private renderKeyframeHandles(): void {
    const track = this.elements.kfTrack;
    const doc = this.activeDraft;
    if (!doc) return;
    const dur = Math.max(0.01, doc.duration_s);
    const width = track.clientWidth;
    // Keep the same time scale as the scrubber. Where two targets would
    // overlap, a native picker keeps every pose individually selectable.
    const crowded = doc.keyframes.some((kf, i, frames) =>
      i > 0 && (kf.t - frames[i - 1].t) * width / dur < 24
    );
    if (crowded) {
      const picker = track.querySelector("select") ?? document.createElement("select");
      picker.setAttribute("aria-label", "Edit keyframe");
      picker.replaceChildren(...doc.keyframes.map((kf, i) =>
        new Option(`${i + 1} · ${kf.t.toFixed(2)}s · ${kf.label || "Untitled"}`, String(i))
      ));
      picker.selectedIndex = this.selectedKfIndex;
      picker.onchange = () => this.selectKeyframe(picker.selectedIndex);
      if (!picker.parentNode) track.replaceChildren(picker);
      return;
    }

    track.replaceChildren();
    doc.keyframes.forEach((kf, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = idx === this.selectedKfIndex ? "kf-diamond active" : "kf-diamond";
      btn.tabIndex = -1;
      btn.setAttribute("aria-pressed", String(idx === this.selectedKfIndex));
      const pct = Math.max(0, Math.min(100, (kf.t / dur) * 100));
      btn.style.left = `${pct}%`;
      btn.title = `${kf.t.toFixed(2)}s — ${kf.label || `Keyframe ${idx + 1}`}`;
      btn.setAttribute("aria-label", btn.title);
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this.selectKeyframe(idx, true);
      });
      track.appendChild(btn);
    });
  }

  private syncTimelineInputs(): void {
    const doc = this.activeDraft;
    if (!doc) return;
    const kf = doc.keyframes[this.selectedKfIndex];

    if (document.activeElement !== this.inputDuration) {
      this.inputDuration.value = String(roundNum(doc.duration_s, 2));
    }
    this.btnDelKf.disabled = doc.keyframes.length <= 2 || this.selectedKfIndex === 0;
    this.btnDelKf.title =
      this.selectedKfIndex === 0
        ? "Cannot delete t=0 anchor keyframe"
        : doc.keyframes.length <= 2
          ? "Motions require at least 2 keyframes"
          : "Delete selected keyframe";

    if (!kf) return;
    const frameCount = doc.keyframes.length;
    const target = `Editing ${this.selectedKfIndex + 1}/${frameCount} · ${kf.t.toFixed(2)} s · ${kf.label || "Untitled"}`;
    if (this.editTarget.textContent !== target) {
      this.editTarget.textContent = target;
      this.editTarget.title = target;
    }
    this.previousKf.disabled = this.selectedKfIndex === 0;
    this.nextKf.disabled = this.selectedKfIndex === frameCount - 1;
    if (document.activeElement !== this.inputKfTime) {
      this.inputKfTime.value = String(roundNum(kf.t, 2));
    }
    this.inputKfTime.max = String(doc.duration_s);
    this.inputKfTime.disabled = this.selectedKfIndex === 0;
    this.selectKfEasing.value = kf.easing ?? "smooth";
    if (document.activeElement !== this.inputKfLabel) {
      this.inputKfLabel.value = kf.label ?? "";
    }
    if (document.activeElement !== this.inputKfCue) {
      this.inputKfCue.value = kf.cue ?? "";
    }
  }

  private addKeyframeAtPlayhead(): void {
    if (!this.activeDraft) return;
    const tNow = this.viewer.getFrameState()?.time ?? 0;
    const kfs = this.activeDraft.keyframes;
    let insertT = roundNum(Math.max(0.01, Math.min(this.activeDraft.duration_s, tNow)), 2);

    const exact = kfs.find((kf) => Math.abs(kf.t - insertT) < 0.015);
    if (exact) {
      // Find next open neighbor midpoint or nudge slightly forward
      const nextKf = kfs.find((kf) => kf.t > exact.t + 0.02);
      if (nextKf) {
        insertT = roundNum((exact.t + nextKf.t) * 0.5, 2);
      } else if (exact.t + 0.05 <= this.activeDraft.duration_s) {
        insertT = roundNum(exact.t + 0.05, 2);
      } else {
        this.callbacks.onToast("Playhead is on an existing keyframe; scrub elsewhere to insert", "warn");
        return;
      }
    }

    this.pushUndoSnapshot();
    const newKf = sampleAuthoredKeyframeAt(this.activeDraft, insertT);
    kfs.push(newKf);
    kfs.sort((a, b) => a.t - b.t);
    this.selectedKfIndex = kfs.indexOf(newKf);
    this.commitDraftUpdate({
      recomputeAnchors: this.draftUsesFloorPins(),
      rebuildJoints: true,
      seekToSelectedKf: true,
    });
    this.callbacks.onToast(`Inserted keyframe at ${newKf.t.toFixed(2)}s`, "info");
  }

  private duplicateSelectedKeyframe(): void {
    if (!this.activeDraft) return;
    const kfs = this.activeDraft.keyframes;
    const src = kfs[this.selectedKfIndex];
    if (!src) return;

    const nextKf = kfs[this.selectedKfIndex + 1];
    let dupT = nextKf
      ? roundNum((src.t + nextKf.t) * 0.5, 2)
      : roundNum(Math.min(this.activeDraft.duration_s, src.t + 0.25), 2);

    if (Math.abs(dupT - src.t) < 0.015 || (nextKf && Math.abs(nextKf.t - dupT) < 0.015)) {
      const prevKf = kfs[this.selectedKfIndex - 1];
      if (prevKf && src.t - prevKf.t >= 0.04) {
        dupT = roundNum((prevKf.t + src.t) * 0.5, 2);
      } else {
        this.callbacks.onToast("Not enough timeline room beside this keyframe; increase Duration", "warn");
        return;
      }
    }

    this.pushUndoSnapshot();
    const dup: MotionKeyframe = {
      t: dupT,
      label: src.label ? `${src.label} (Copy)` : "Duplicate Phase",
      cue: src.cue ?? "",
      ...(src.best_view !== undefined ? { best_view: src.best_view } : {}),
      easing: src.easing ?? "smooth",
      ...(src.heading_deg !== undefined ? { heading_deg: src.heading_deg } : {}),
      ...(src.shape_weights ? { shape_weights: { ...src.shape_weights } } : {}),
      ...(src.pelvis_offset_m ? { pelvis_offset_m: [...src.pelvis_offset_m] as [number, number, number] } : {}),
      ...(src.floor_pins !== undefined ? { floor_pins: [...src.floor_pins] } : {}),
      ...(src.self_pins !== undefined ? { self_pins: cloneSelfPins(src.self_pins) } : {}),
      ...(src.surface_pins !== undefined ? { surface_pins: cloneSurfacePins(src.surface_pins) } : {}),
      dofs: { ...(src.dofs ?? {}) },
      ...(src.active_muscles
        ? {
            active_muscles: {
              primary: [...src.active_muscles.primary],
              secondary: [...src.active_muscles.secondary],
            },
          }
        : {}),
    };
    kfs.push(dup);
    kfs.sort((a, b) => a.t - b.t);
    this.selectedKfIndex = kfs.indexOf(dup);
    this.commitDraftUpdate({
      recomputeAnchors: this.draftUsesFloorPins(),
      rebuildJoints: true,
      seekToSelectedKf: true,
    });
    this.callbacks.onToast(`Duplicated keyframe at ${dup.t.toFixed(2)}s`, "info");
  }

  private deleteSelectedKeyframe(): void {
    if (!this.activeDraft) return;
    const kfs = this.activeDraft.keyframes;
    if (this.selectedKfIndex === 0 || kfs.length <= 2) return;
    this.pushUndoSnapshot();
    kfs.splice(this.selectedKfIndex, 1);
    this.selectedKfIndex = Math.max(0, Math.min(kfs.length - 1, this.selectedKfIndex - 1));
    this.commitDraftUpdate({
      recomputeAnchors: this.draftUsesFloorPins(),
      rebuildJoints: true,
      seekToSelectedKf: true,
    });
  }

  private copySelectedPose(): void {
    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    if (!doc || !kf) return;
    const m = kf.active_muscles ?? doc.muscles;
    this.poseClipboard = {
      dofs: { ...(kf.dofs ?? {}) },
      ...(kf.heading_deg !== undefined ? { heading_deg: kf.heading_deg } : {}),
      ...(kf.shape_weights ? { shape_weights: { ...kf.shape_weights } } : {}),
      ...(kf.pelvis_offset_m
        ? { pelvis_offset_m: [...kf.pelvis_offset_m] as [number, number, number] }
        : {}),
      floor_pins: orderFloorPins(resolveKeyframePins(doc, this.selectedKfIndex)),
      self_pins: normalizeSelfPins(resolveKeyframeSelfPins(doc, this.selectedKfIndex)),
      surface_pins: normalizeSurfacePins(resolveKeyframeSurfacePins(doc, this.selectedKfIndex)),
      ...(m
        ? {
            active_muscles: {
              primary: [...m.primary],
              secondary: [...m.secondary],
            },
          }
        : {}),
    };
    this.btnPastePose.disabled = false;
    this.callbacks.onToast(`Copied pose from keyframe ${this.selectedKfIndex + 1}`, "info");
  }

  private pastePoseToSelected(): void {
    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    const clip = this.poseClipboard;
    if (!doc || !kf || !clip) return;

    this.pushUndoSnapshot();
    kf.dofs = { ...clip.dofs };
    if (clip.shape_weights) kf.shape_weights = { ...clip.shape_weights };
    else delete kf.shape_weights;
    if (clip.heading_deg !== undefined) kf.heading_deg = clip.heading_deg;
    else delete kf.heading_deg;
    if (clip.pelvis_offset_m) {
      kf.pelvis_offset_m = [...clip.pelvis_offset_m] as [number, number, number];
    } else {
      delete kf.pelvis_offset_m;
    }
    if (clip.active_muscles) {
      kf.active_muscles = {
        primary: [...clip.active_muscles.primary],
        secondary: [...clip.active_muscles.secondary],
      };
    }

    if (doc.floor_pins !== undefined || clip.floor_pins.length > 0) {
      if (doc.floor_pins !== undefined) materializeKeyframeFloorPins(doc);
      kf.floor_pins = [...clip.floor_pins];
    } else {
      delete kf.floor_pins;
    }

    if (doc.self_pins !== undefined || clip.self_pins.length > 0) {
      if (doc.self_pins !== undefined) materializeKeyframeSelfPins(doc);
      kf.self_pins = cloneSelfPins(clip.self_pins) ?? [];
    } else {
      delete kf.self_pins;
    }

    const validApps = new Set((doc.apparatus ?? []).filter(a => !a.travel).map(a => a.id));
    const keptSf = clip.surface_pins.filter((sp) => validApps.has(sp.surface));
    const droppedSf = clip.surface_pins.length - keptSf.length;
    if (doc.surface_pins !== undefined || keptSf.length > 0) {
      if (doc.surface_pins !== undefined) materializeKeyframeSurfacePins(doc);
      kf.surface_pins = cloneSurfacePins(keptSf) ?? [];
    } else {
      delete kf.surface_pins;
    }

    this.commitDraftUpdate({ recomputeAnchors: true, rebuildJoints: true, seekToSelectedKf: true });
    this.callbacks.onToast(
      droppedSf > 0
        ? `Pasted pose (skipped ${droppedSf} surface pin${droppedSf > 1 ? "s" : ""} missing matching apparatus)`
        : "Pasted pose to selected keyframe",
      droppedSf > 0 ? "warn" : "info"
    );
  }

  private flipSelectedKeyframeLR(): void {
    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    if (!doc || !kf) return;

    this.pushUndoSnapshot();
    materializeKeyframeFloorPins(doc);
    materializeKeyframeSelfPins(doc);
    materializeKeyframeSurfacePins(doc);
    mirrorKeyframePose(kf, doc, this.schema);
    this.commitDraftUpdate({ recomputeAnchors: true, rebuildJoints: true, seekToSelectedKf: true });
    this.callbacks.onToast("Flipped keyframe pose L↔R", "info");
  }

  private matchEndToStart(): void {
    if (!this.activeDraft || this.activeDraft.keyframes.length < 2) return;
    this.pushUndoSnapshot();
    matchLoopEnd(this.activeDraft);
    this.selectedKfIndex = this.activeDraft.keyframes.length - 1;
    this.commitDraftUpdate({
      recomputeAnchors: this.draftUsesFloorPins(),
      rebuildJoints: true,
      seekToSelectedKf: true,
    });
    this.callbacks.onToast("Matched final keyframe to t=0. A loop also repeats its text and muscles.", "info");
  }

  private handleDurationChange(): void {
    if (!this.activeDraft) return;
    const oldDur = this.activeDraft.duration_s;
    const newDur = roundNum(Math.max(0.5, Math.min(60, Number(this.inputDuration.value) || oldDur)), 2);
    this.inputDuration.value = String(newDur);
    if (Math.abs(newDur - oldDur) < 1e-4) return;

    const gaze = this.activeDraft.gaze_target;
    if (gaze && gaze.length > 1 && gaze[gaze.length - 2].t >= newDur) {
      this.inputDuration.value = String(oldDur);
      this.callbacks.onToast("Move earlier gaze keys inside the new duration first", "warn");
      return;
    }
    const rollers = (this.activeDraft.apparatus ?? []).flatMap(a => a.travel ? [a.travel] : []);
    if (rollers.some(keys => keys[keys.length - 2].t >= newDur)) {
      this.inputDuration.value = String(oldDur);
      this.callbacks.onToast("Move earlier travel keys inside the new duration first", "warn");
      return;
    }
    const tips = (this.activeDraft.accessories ?? []).flatMap(a => a.tip_track && a.tip_track.length > 1 ? [a.tip_track] : []);
    if (tips.some(keys => keys[keys.length - 2].t >= newDur)) {
      this.inputDuration.value = String(oldDur);
      this.callbacks.onToast("This cane clip needs its full duration. Shorten the tip track in the motion file first", "warn");
      return;
    }
    this.pushUndoSnapshot();
    for (const keys of [...rollers, ...tips, ...(gaze ? [gaze] : [])]) {
      const end = keys[keys.length - 1];
      if (end.t === oldDur || end.t > newDur) end.t = newDur;
    }
    const kfs = this.activeDraft.keyframes;
    const last = kfs[kfs.length - 1];
    const lastWasAtEnd = Math.abs(last.t - oldDur) < 0.025;
    this.activeDraft.duration_s = newDur;

    for (let i = 1; i < kfs.length; i++) {
      if (i === kfs.length - 1 && lastWasAtEnd) {
        kfs[i].t = newDur;
      } else {
        kfs[i].t = roundNum(Math.min(newDur, Math.max(kfs[i - 1].t + 0.01, kfs[i].t)), 3);
      }
    }
    this.commitDraftUpdate({ recomputeAnchors: false, rebuildJoints: !!gaze, seekToSelectedKf: true });
  }

  private handleSelectedKfTimeChange(): void {
    if (!this.activeDraft || this.selectedKfIndex === 0) return;
    const kfs = this.activeDraft.keyframes;
    const kf = kfs[this.selectedKfIndex];
    if (!kf) return;

    let nextT = roundNum(Math.max(0.01, Math.min(this.activeDraft.duration_s, Number(this.inputKfTime.value) || kf.t)), 3);
    while (kfs.some((other, idx) => idx !== this.selectedKfIndex && Math.abs(other.t - nextT) < 0.01)) {
      nextT = roundNum(Math.min(this.activeDraft.duration_s, nextT + 0.01), 3);
      if (nextT >= this.activeDraft.duration_s) break;
    }

    this.pushUndoSnapshot();
    kf.t = nextT;
    kfs.sort((a, b) => a.t - b.t);
    this.selectedKfIndex = kfs.indexOf(kf);
    this.commitDraftUpdate({ recomputeAnchors: false, seekToSelectedKf: true });
  }

  // ==================== Inspector Panel ====================

  /** Edits target the selected keyframe even when playback or scrubbing moves away. */
  private buildKeyframeNav() {
    const nav = document.createElement("div");
    nav.className = "keyframe-nav";
    this.editTarget.className = "keyframe-target";
    this.editTarget.setAttribute("role", "status");
    this.previousKf.type = this.nextKf.type = "button";
    this.previousKf.className = this.nextKf.className = "btn btn-sm";
    this.previousKf.textContent = "←";
    this.nextKf.textContent = "→";
    this.previousKf.setAttribute("aria-label", "Previous keyframe");
    this.nextKf.setAttribute("aria-label", "Next keyframe");
    this.previousKf.addEventListener("click", () => this.stepKeyframe(-1));
    this.nextKf.addEventListener("click", () => this.stepKeyframe(1));
    const jump = document.createElement("button");
    jump.type = "button";
    jump.className = "btn btn-sm";
    jump.textContent = "Jump";
    jump.title = "Jump to selected keyframe";
    jump.setAttribute("aria-label", jump.title);
    jump.addEventListener("click", () => this.selectKeyframe(this.selectedKfIndex));
    nav.append(this.editTarget, jump, this.previousKf, this.nextKf);
    return nav;
  }

  private buildInspectorPanel(): void {
    const root = this.elements.inspector;
    root.innerHTML = "";

    const header = document.createElement("div");
    header.className = "panel-header studio-inspector-header";
    const h2 = document.createElement("h2");
    h2.textContent = "Pose Studio";

    const symWrap = document.createElement("label");
    symWrap.className = "toggle sym-toggle";
    this.toggleSymLock = document.createElement("input");
    this.toggleSymLock.type = "checkbox";
    this.toggleSymLock.checked = true;
    this.toggleSymLock.addEventListener("change", () => {
      this.symmetryLock = this.toggleSymLock.checked;
      this.renderJointAccordions();
      this.syncAsymmetryHint();
    });
    const symSpan = document.createElement("span");
    symSpan.textContent = "L/R Symmetry";
    symWrap.append(this.toggleSymLock, symSpan);

    this.asymHintEl = document.createElement("span");
    this.asymHintEl.className = "asym-hint-pill";
    this.asymHintEl.textContent = "Asymmetric";
    this.asymHintEl.hidden = true;

    const headerRight = document.createElement("div");
    headerRight.className = "inspector-header-right";
    headerRight.append(this.asymHintEl, symWrap);
    header.append(h2, headerRight);

    this.diagBarEl = document.createElement("div");
    this.diagBarEl.className = "diagnostics-bar";

    const tabsRow = document.createElement("div");
    tabsRow.className = "studio-tabs-row";
    const seg = document.createElement("div");
    seg.className = "segmented";
    seg.setAttribute("role", "tablist");
    seg.setAttribute("aria-label", "Pose inspector");

    this.tabJointsBtn = document.createElement("button");
    this.tabJointsBtn.type = "button";
    this.tabJointsBtn.setAttribute("role", "tab");
    this.tabJointsBtn.setAttribute("aria-controls", "studio-joints");
    this.tabJointsBtn.className = "seg-btn active";
    this.tabJointsBtn.textContent = "Joints";
    this.tabJointsBtn.addEventListener("click", () => this.switchInspectorTab("joints"));

    this.tabMusclesBtn = document.createElement("button");
    this.tabMusclesBtn.type = "button";
    this.tabMusclesBtn.setAttribute("role", "tab");
    this.tabMusclesBtn.setAttribute("aria-controls", "studio-muscles");
    this.tabMusclesBtn.className = "seg-btn";
    this.tabMusclesCountEl = document.createElement("span");
    this.tabMusclesCountEl.className = "count-pill";
    this.tabMusclesCountEl.textContent = "0";
    this.tabMusclesBtn.append("Muscles ", this.tabMusclesCountEl);
    this.tabMusclesBtn.addEventListener("click", () => this.switchInspectorTab("muscles"));

    seg.append(this.tabJointsBtn, this.tabMusclesBtn);
    this.selectInspectorTab = bindTabs(this.tabJointsBtn, this.tabMusclesBtn);
    tabsRow.appendChild(seg);

    // Joints Pane
    this.jointsPaneEl = document.createElement("div");
    this.jointsPaneEl.className = "studio-pane";
    this.jointsPaneEl.id = "studio-joints";
    this.jointsPaneEl.setAttribute("role", "tabpanel");
    this.jointsPaneEl.setAttribute("aria-label", "Joints");

    const filterRow = document.createElement("div");
    filterRow.className = "studio-filter-row";

    this.jointsFilterInput = document.createElement("input");
    this.jointsFilterInput.type = "search";
    this.jointsFilterInput.className = "library-search";
    this.jointsFilterInput.placeholder = "Filter joints (elbow, hip, grip…)";
    this.jointsFilterInput.setAttribute("aria-label", "Filter joints");
    this.jointsFilterInput.addEventListener("input", () => {
      this.dofFilterQuery = this.jointsFilterInput.value;
      this.renderJointAccordions();
    });

    this.authoredOnlyBtn = document.createElement("button");
    this.authoredOnlyBtn.type = "button";
    this.authoredOnlyBtn.className = "btn btn-sm";
    this.authoredOnlyBtn.textContent = "Authored";
    this.authoredOnlyBtn.setAttribute("aria-pressed", String(this.authoredOnly));
    this.authoredOnlyBtn.title = "Show only DOFs authored on this keyframe";
    this.authoredOnlyBtn.addEventListener("click", () => {
      this.authoredOnly = !this.authoredOnly;
      this.authoredOnlyBtn.classList.toggle("active", this.authoredOnly);
      this.authoredOnlyBtn.setAttribute("aria-pressed", String(this.authoredOnly));
      this.renderJointAccordions();
    });

    filterRow.append(this.jointsFilterInput, this.authoredOnlyBtn);

    this.accordionsHostEl = document.createElement("div");
    this.accordionsHostEl.className = "accordions-scroll";

    this.jointsPaneEl.append(filterRow, this.accordionsHostEl);

    // Muscles Pane
    this.musclesPaneEl = document.createElement("div");
    this.musclesPaneEl.className = "studio-pane";
    this.musclesPaneEl.id = "studio-muscles";
    this.musclesPaneEl.setAttribute("role", "tabpanel");
    this.musclesPaneEl.setAttribute("aria-label", "Muscles");
    this.musclesPaneEl.hidden = true;
    this.buildMusclesPane();

    // Footer History & Export
    const footer = document.createElement("div");
    footer.className = "studio-footer";

    const row1 = document.createElement("div");
    row1.className = "studio-footer-row";

    this.btnUndo = document.createElement("button");
    this.btnUndo.type = "button";
    this.btnUndo.className = "btn btn-sm";
    this.btnUndo.textContent = "Undo";
    this.btnUndo.addEventListener("click", () => this.undo());

    this.btnRedo = document.createElement("button");
    this.btnRedo.type = "button";
    this.btnRedo.className = "btn btn-sm";
    this.btnRedo.textContent = "Redo";
    this.btnRedo.addEventListener("click", () => this.redo());

    this.btnReset = document.createElement("button");
    this.btnReset.type = "button";
    this.btnReset.className = "btn btn-sm";
    this.btnReset.textContent = "Reset";
    this.btnReset.addEventListener("click", () => this.resetToBaseline());

    row1.append(this.btnUndo, this.btnRedo, this.btnReset);

    const row2 = document.createElement("div");
    row2.className = "studio-footer-row";

    this.btnExportJson = document.createElement("button");
    this.btnExportJson.type = "button";
    this.btnExportJson.className = "btn btn-sm primary";
    this.btnExportJson.textContent = "Export JSON";
    this.btnExportJson.addEventListener("click", () => this.downloadJson());

    this.btnCopyJson = document.createElement("button");
    this.btnCopyJson.type = "button";
    this.btnCopyJson.className = "btn btn-sm";
    this.btnCopyJson.textContent = "Copy JSON";
    this.btnCopyJson.addEventListener("click", () => void this.copyJson());

    this.btnSaveDraft = document.createElement("button");
    this.btnSaveDraft.type = "button";
    this.btnSaveDraft.className = "btn btn-sm";
    this.btnSaveDraft.textContent = "Save Draft";
    this.btnSaveDraft.disabled = true;
    this.btnSaveDraft.title = "Available in local Vite dev server (make viewer-dev) — use Export JSON";
    this.btnSaveDraft.addEventListener("click", () => void this.saveDraft());

    this.btnSaveBake = document.createElement("button");
    this.btnSaveBake.type = "button";
    this.btnSaveBake.className = "btn btn-sm";
    this.btnSaveBake.textContent = "Save & Bake";
    this.btnSaveBake.disabled = true;
    this.btnSaveBake.title = "Available in local Vite dev server (make viewer-dev) — use Export JSON";
    this.btnSaveBake.addEventListener("click", () => void this.saveAndBake());

    row2.append(this.btnExportJson, this.btnCopyJson, this.btnSaveDraft, this.btnSaveBake);
    footer.append(row1, row2);

    root.append(header, this.buildKeyframeNav(), this.diagBarEl, tabsRow, this.jointsPaneEl, this.musclesPaneEl, footer);
  }

  private switchInspectorTab(tab: InspectorTab): void {
    this.selectInspectorTab(tab === "joints" ? this.tabJointsBtn : this.tabMusclesBtn);
    this.jointsPaneEl.hidden = tab !== "joints";
    this.musclesPaneEl.hidden = tab !== "muscles";
  }

  private getDofBounds(key: string): [number, number] | null {
    const shape = this.schema.shape_weights?.[key];
    if (shape) return [shape.min, shape.max];
    const spec =
      this.schema.dofs[key] ??
      this.schema.macro_dofs?.[key] ??
      this.schema.ik_dofs?.[key];
    if (!spec) return null;
    return [spec.min_deg, spec.max_deg];
  }

  private draftUsesFloorPins(): boolean {
    if (!this.activeDraft) return false;
    return this.activeDraft.keyframes.some(
      (_, i) => resolveKeyframePins(this.activeDraft!, i).size > 0 || resolveKeyframeSurfacePins(this.activeDraft!, i).length > 0
    );
  }

  private renderJointAccordions(): void {
    const host = this.accordionsHostEl;
    host.innerHTML = "";
    this.dofRowRefs = [];
    this.pelvisOffsetRefs = [];
    this.floorPinChipRefs = [];
    this.selfPinRowRefs = [];
    this.apparatusListHostEl = null;
    this.apparatusCardRefs = [];
    this.apparatusSignature = "__unset__";
    this.surfacePinsListHostEl = null;
    this.surfacePinRowRefs = [];
    this.surfacePinsSignature = "__unset__";
    this.accessoriesListHostEl = null;
    this.accessoriesSignature = "__unset__";
    this.pelvisTuckRefs = null;
    this.headingInput = null;
    this.groundContactSelect = null;

    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    const query = this.dofFilterQuery.trim().toLowerCase();

    for (const acc of STUDIO_ACCORDIONS) {
      const hasQuery = query.length > 0;
      const microExpanded = this.expandedMicro.has(acc.id) || hasQuery || this.authoredOnly;

      const visibleEntries: Array<{
        item: DofControlItem;
        sideMode: "single" | "pair" | "L" | "R";
        primaryKey: string;
        secondaryKey: string | null;
        label: string;
      }> = [];

      if (acc.id === "spine") {
        for (const shape of SHAPE_NAMES) {
          const spec = this.schema.shape_weights?.[shape];
          if (!spec || (this.authoredOnly && kf?.shape_weights?.[shape] === undefined)) continue;
          if (hasQuery && !`torso shape ${spec.label} ${shape}`.toLowerCase().includes(query)) continue;
          const item = { key: shape, label: spec.label, shape, bilateral: false };
          visibleEntries.push({ item, sideMode: "single", primaryKey: shape, secondaryKey: null, label: spec.label });
        }
      }
      let hiddenMicroCount = 0;

      for (const item of acc.items) {
        if (item.micro && !microExpanded) {
          hiddenMicroCount += 1;
          continue;
        }
        if (item.bilateral) {
          if (this.symmetryLock) {
            const kL = `${item.key}_L`;
            const kR = `${item.key}_R`;
            const label = `${item.label} (L/R)`;
            if (hasQuery && !label.toLowerCase().includes(query) && !item.key.toLowerCase().includes(query)) {
              continue;
            }
            const authored = kf ? kL in kf.dofs || kR in kf.dofs : false;
            if (this.authoredOnly && !authored) continue;
            visibleEntries.push({
              item,
              sideMode: "pair",
              primaryKey: kL,
              secondaryKey: kR,
              label,
            });
          } else {
            for (const side of ["L", "R"] as const) {
              const fullKey = `${item.key}_${side}`;
              const label = `${item.label} (${side})`;
              if (hasQuery && !label.toLowerCase().includes(query) && !fullKey.toLowerCase().includes(query)) {
                continue;
              }
              const authored = kf ? fullKey in kf.dofs : false;
              if (this.authoredOnly && !authored) continue;
              visibleEntries.push({
                item,
                sideMode: side,
                primaryKey: fullKey,
                secondaryKey: null,
                label,
              });
            }
          }
        } else {
          if (hasQuery && !item.label.toLowerCase().includes(query) && !item.key.toLowerCase().includes(query)) {
            continue;
          }
          const authored = kf ? item.key in kf.dofs : false;
          if (this.authoredOnly && !authored) continue;
          visibleEntries.push({
            item,
            sideMode: "single",
            primaryKey: item.key,
            secondaryKey: null,
            label: item.label,
          });
        }
      }

      const hasPelvisExtraAuthored =
        kf?.heading_deg !== undefined ||
        Boolean(kf?.pelvis_offset_m?.some((v) => Math.abs(v) > 1e-4)) ||
        Boolean(this.activeDraft && resolveKeyframePins(this.activeDraft, this.selectedKfIndex).size > 0) ||
        Boolean(this.activeDraft && resolveKeyframeSelfPins(this.activeDraft, this.selectedKfIndex).length > 0) ||
        Boolean(this.activeDraft && (this.activeDraft.apparatus?.length ?? 0) > 0) ||
        Boolean(this.activeDraft && (this.activeDraft.accessories?.length ?? 0) > 0) ||
        Boolean(this.activeDraft && resolveKeyframeSurfacePins(this.activeDraft, this.selectedKfIndex).length > 0);
      const showPelvisExtras =
        acc.id === "pelvis" &&
        (!this.authoredOnly || hasPelvisExtraAuthored) &&
        (!hasQuery || "world heading_deg".includes(query) ||
          "ground contact stance floor pins sit bones heel shin hand self pins apparatus bench box wall bar slant board yoga block pole foam roller travel accessories dumbbell kettlebell indian club thigh band dowel sandbag sled cane waist belt tow line ankle weight ankle cuff resistance band slider stability ball balance dome platform surface pins prop pelvic tuck isolated pelvis offset x y z".includes(query));

      const showGaze = acc.id === "spine" && (!this.authoredOnly || doc?.gaze_target) &&
        (!hasQuery || "gaze target eyes tracking".includes(query));
      if (visibleEntries.length === 0 && !showPelvisExtras && !showGaze && hiddenMicroCount === 0) {
        continue;
      }

      const isOpen = hasQuery || this.authoredOnly || this.openAccordions.has(acc.id);
      const secEl = document.createElement("div");
      secEl.className = isOpen ? "dof-accordion open" : "dof-accordion";

      const headBtn = document.createElement("button");
      headBtn.type = "button";
      headBtn.className = "dof-acc-header";
      headBtn.setAttribute("aria-expanded", String(isOpen));
      headBtn.innerHTML = `<span class="dof-acc-left"><span class="group-chevron">▾</span><span>${acc.title}</span></span><span class="group-count">${visibleEntries.length + (showGaze ? 1 : 0)}</span>`;
      headBtn.addEventListener("click", () => {
        const nextOpen = !secEl.classList.contains("open");
        secEl.classList.toggle("open", nextOpen);
        headBtn.setAttribute("aria-expanded", String(nextOpen));
        if (nextOpen) this.openAccordions.add(acc.id);
        else this.openAccordions.delete(acc.id);
      });

      const bodyEl = document.createElement("div");
      bodyEl.className = "dof-acc-body";

      if (acc.id === "pelvis" && showPelvisExtras) {
        this.appendPelvisControls(bodyEl);
      }

      if (showGaze && doc) this.appendGazeControls(bodyEl, doc);

      for (const entry of visibleEntries) {
        const bounds = this.getDofBounds(entry.primaryKey);
        if (!bounds) continue;
        const rowRefs = this.createDofSliderRow(entry, bounds[0], bounds[1]);
        bodyEl.appendChild(rowRefs.rowEl);
        this.dofRowRefs.push(rowRefs);
      }

      if (acc.microLabel && !hasQuery && !this.authoredOnly) {
        const microToggle = document.createElement("button");
        microToggle.type = "button";
        microToggle.className = "btn-micro-expand";
        const isMicroOpen = this.expandedMicro.has(acc.id);
        microToggle.textContent = isMicroOpen ? `− Hide ${acc.microLabel.replace(/^Expand\s+/, "")}` : `+ ${acc.microLabel}`;
        microToggle.addEventListener("click", () => {
          if (this.expandedMicro.has(acc.id)) this.expandedMicro.delete(acc.id);
          else this.expandedMicro.add(acc.id);
          this.renderJointAccordions();
        });
        bodyEl.appendChild(microToggle);
      }

      secEl.append(headBtn, bodyEl);
      host.appendChild(secEl);
    }

    if (host.childElementCount === 0) {
      const empty = document.createElement("div");
      empty.className = "muscle-empty-hint";
      empty.textContent = this.authoredOnly
        ? "No DOFs authored on this keyframe yet."
        : "No joints match your filter.";
      host.appendChild(empty);
    }

    this.syncJointRowValues();
  }

  private appendGazeControls(body: HTMLElement, doc: MotionDocument): void {
    const track = doc.gaze_target;
    const changeTrack = (next: MotionDocument["gaze_target"]) => {
      this.pushUndoSnapshot();
      if (next) doc.gaze_target = next;
      else delete doc.gaze_target;
      this.commitDraftUpdate({ recomputeAnchors: false, rebuildJoints: true });
    };
    const row = document.createElement("div");
    row.className = "surface-pin-offset-toggle";
    const label = document.createElement("label");
    label.className = "surface-pin-offset-label";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = !!track;
    toggle.onchange = () => changeTrack(toggle.checked ? [{ t: 0, position_m: [0, -0.4898, 1.6416] }] : undefined);
    label.append(toggle, "Gaze target (world)");
    row.append(label);
    body.append(row);
    if (!track) return;

    const add = document.createElement("button");
    add.type = "button";
    add.className = "btn-apply-pins";
    add.textContent = "+ Key at playhead";
    add.onclick = () => {
      const t = roundNum(this.viewer.getFrameState()?.time ?? 0, 3);
      if (track.some(key => key.t === t)) {
        this.callbacks.onToast("A gaze key already exists here. Scrub to another time.", "info");
        return;
      }
      const key = { t, position_m: sampleGazeTarget(track, t) };
      changeTrack([...track, key].sort((a, b) => a.t - b.t));
    };
    row.append(add);
    const hint = document.createElement("span");
    hint.className = "pin-empty-hint";
    hint.textContent = "Metres · +X left, −Y forward, +Z up";
    body.append(hint);
    track.forEach((key, i) => {
      const card = document.createElement("div");
      card.className = "gaze-key";
      const name = `Gaze key ${i + 1}`;
      const field = (title: string, axis: number) => {
        const time = axis < 0;
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.className = "studio-input";
        input.type = "number";
        input.step = time ? "0.001" : "0.0001";
        input.disabled = time && i === 0;
        input.value = String(time ? key.t : key.position_m[axis]);
        input.setAttribute("aria-label", `${name} ${title}`);
        input.onchange = () => {
          const value = input.valueAsNumber;
          if (!Number.isFinite(value) || (time &&
            (value <= track[i - 1].t || value > doc.duration_s || value >= (track[i + 1]?.t ?? Infinity)))) {
            input.value = String(time ? key.t : key.position_m[axis]);
            this.callbacks.onToast("Use a number and keep times in order within the motion", "warn");
            return;
          }
          this.pushUndoSnapshot();
          if (time) key.t = value;
          else key.position_m[axis] = value;
          this.commitDraftUpdate({ recomputeAnchors: false });
        };
        label.append(title, input);
        return label;
      };
      const easing = document.createElement("select");
      easing.className = "studio-select compact";
      easing.setAttribute("aria-label", `${name} easing`);
      for (const mode of VALID_EASINGS) easing.add(new Option(mode.replace("_", " "), mode));
      easing.value = key.easing ?? "smooth";
      easing.disabled = i === 0;
      easing.onchange = () => {
        this.pushUndoSnapshot();
        key.easing = easing.value as EasingMode;
        this.commitDraftUpdate({ recomputeAnchors: false });
      };
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "dof-reset";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove gaze key ${i + 1}`);
      remove.disabled = i === 0;
      remove.onclick = () => changeTrack(track.filter(k => k !== key));
      card.append(field("Time (s)", -1), easing, remove, field("X", 0), field("Y", 1), field("Z", 2));
      body.append(card);
    });
  }

  private appendPelvisControls(bodyEl: HTMLElement): void {
    const gcWrap = document.createElement("label");
    gcWrap.className = "pelvis-gc-row";
    const gcLbl = document.createElement("span");
    gcLbl.className = "dof-label";
    gcLbl.textContent = "Ground Contact";

    const sel = document.createElement("select");
    sel.className = "studio-select compact";
    for (const gc of GROUND_CONTACTS) {
      const opt = document.createElement("option");
      opt.value = gc;
      opt.textContent = GROUND_CONTACT_LABELS[gc];
      sel.appendChild(opt);
    }
    sel.value = this.activeDraft?.ground_contact ?? "both_feet";
    sel.addEventListener("change", () => {
      if (!this.activeDraft) return;
      this.pushUndoSnapshot();
      this.activeDraft.ground_contact = sel.value as GroundContactMode;
      this.metaGcSelect.value = sel.value;
      this.commitDraftUpdate({ recomputeAnchors: true });
    });
    this.groundContactSelect = sel;
    gcWrap.append(gcLbl, sel);
    bodyEl.appendChild(gcWrap);

    const headingRow = document.createElement("label");
    headingRow.className = "pelvis-gc-row";
    headingRow.title = "Positive turns left, negative turns right. Keep counting past 360° for multiple turns.";
    const headingLabel = document.createElement("span");
    headingLabel.className = "dof-label";
    headingLabel.textContent = "World heading (°)";
    const heading = document.createElement("input");
    heading.type = "number";
    heading.step = "any";
    heading.className = "studio-input mono";
    heading.style.maxWidth = "45%";
    heading.addEventListener("input", () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf || heading.validity.badInput) return;
      this.beginDragEdit();
      if (heading.value === "") delete kf.heading_deg;
      else kf.heading_deg = heading.valueAsNumber;
      this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
    });
    heading.addEventListener("blur", () => {
      heading.value = String(this.activeDraft?.keyframes[this.selectedKfIndex]?.heading_deg ?? 0);
      this.commitDragEdit();
    });
    this.headingInput = heading;
    headingRow.append(headingLabel, heading);
    bodyEl.appendChild(headingRow);

    // Floor Pins (per-keyframe)
    const pinsBlock = document.createElement("div");
    pinsBlock.className = "floor-pins-block";

    const pinsHeader = document.createElement("div");
    pinsHeader.className = "floor-pins-header";
    const pinsLbl = document.createElement("span");
    pinsLbl.className = "dof-label";
    pinsLbl.textContent = "Floor Pins (Keyframe)";
    pinsLbl.title = "Pin sit bones, heels, shins, feet, or hands to Z=0 on this keyframe";

    const applyAllBtn = document.createElement("button");
    applyAllBtn.type = "button";
    applyAllBtn.className = "btn-apply-pins";
    applyAllBtn.textContent = "Apply to All";
    applyAllBtn.title = "Apply this keyframe's floor pins across all keyframes";
    applyAllBtn.addEventListener("click", () => {
      const doc = this.activeDraft;
      if (!doc) return;
      this.pushUndoSnapshot();
      const active = orderFloorPins(resolveKeyframePins(doc, this.selectedKfIndex));
      if (active.length > 0) {
        doc.floor_pins = [...active];
        const flSet = new Set(active);
        const stripSelf = (arr?: SelfPinSpec[]) =>
          normalizeSelfPins(
            (arr ?? []).filter(
              (sp) =>
                !((sp.effector === "hand_L" || sp.effector === "elbow_L") && flSet.has("hand_L")) &&
                !((sp.effector === "hand_R" || sp.effector === "elbow_R") && flSet.has("hand_R"))
            )
          );
        if (doc.self_pins) {
          const nextSelf = stripSelf(doc.self_pins);
          if (nextSelf.length > 0) doc.self_pins = nextSelf;
          else delete doc.self_pins;
        }
        const stripSurf = (arr?: SurfacePinSpec[]) =>
          normalizeSurfacePins((arr ?? []).filter((sp) => !surfaceConflictsWithFloorPin(sp.effector, flSet)));
        if (doc.surface_pins) {
          const nextSurf = stripSurf(doc.surface_pins);
          if (nextSurf.length > 0) doc.surface_pins = nextSurf;
          else delete doc.surface_pins;
        }
        for (const k of doc.keyframes) {
          if (k.self_pins) {
            const nextSelf = stripSelf(k.self_pins);
            if (nextSelf.length > 0 || (doc.self_pins?.length ?? 0) > 0) k.self_pins = nextSelf;
            else delete k.self_pins;
          }
          if (k.surface_pins) {
            const nextSurf = stripSurf(k.surface_pins);
            if (nextSurf.length > 0 || (doc.surface_pins?.length ?? 0) > 0) k.surface_pins = nextSurf;
            else delete k.surface_pins;
          }
        }
      } else {
        delete doc.floor_pins;
      }
      for (const k of doc.keyframes) {
        delete k.floor_pins;
      }
      this.commitDraftUpdate({ recomputeAnchors: true, rebuildJoints: this.authoredOnly, seekToSelectedKf: true });
      this.callbacks.onToast(
        active.length > 0 ? `Applied floor pins to all keyframes (${active.join(", ")})` : "Cleared floor pins across all keyframes",
        "info"
      );
    });
    pinsHeader.append(pinsLbl, applyAllBtn);

    const pinsGrid = document.createElement("div");
    pinsGrid.className = "floor-pins-grid";

    const togglePins = (targetPins: FloorPinId[]) => {
      const doc = this.activeDraft;
      const kf = doc?.keyframes[this.selectedKfIndex];
      if (!doc || !kf) return;
      this.pushUndoSnapshot();
      materializeKeyframeFloorPins(doc);
      const cur = new Set<FloorPinId>(kf.floor_pins ?? []);
      const allActive = targetPins.every((p) => cur.has(p));
      if (allActive) {
        for (const p of targetPins) cur.delete(p);
      } else {
        for (const p of targetPins) {
          if (LEFT_LEG_PINS.includes(p)) {
            for (const c of LEFT_LEG_PINS) cur.delete(c);
          } else if (RIGHT_LEG_PINS.includes(p)) {
            for (const c of RIGHT_LEG_PINS) cur.delete(c);
          }
          cur.add(p);
          if (p === "hand_L" || p === "hand_R") {
            const side = p.endsWith("_L") ? "L" : "R";
            materializeKeyframeSelfPins(doc);
            kf.self_pins = normalizeSelfPins(
              (kf.self_pins ?? []).filter(
                (sp) => sp.effector !== `hand_${side}` && sp.effector !== `elbow_${side}`
              )
            );
          }
        }
        clearConflictingSurfacePinsForFloor(doc, this.selectedKfIndex, targetPins);
      }
      kf.floor_pins = orderFloorPins(cur);
      this.commitDraftUpdate({ recomputeAnchors: true, rebuildJoints: this.authoredOnly, seekToSelectedKf: true });
    };

    const pinSpecs: Array<{ label: string; pins: FloorPinId[] }> = this.symmetryLock
      ? [
          { label: "Sit Bones", pins: ["sit_bones"] },
          { label: "Feet (L/R)", pins: ["foot_L", "foot_R"] },
          { label: "Heels (L/R)", pins: ["heel_L", "heel_R"] },
          { label: "Shins (L/R)", pins: ["shin_L", "shin_R"] },
          { label: "Hands (L/R)", pins: ["hand_L", "hand_R"] },
        ]
      : [
          { label: "Sit Bones", pins: ["sit_bones"] },
          { label: "Foot L", pins: ["foot_L"] },
          { label: "Foot R", pins: ["foot_R"] },
          { label: "Heel L", pins: ["heel_L"] },
          { label: "Heel R", pins: ["heel_R"] },
          { label: "Shin L", pins: ["shin_L"] },
          { label: "Shin R", pins: ["shin_R"] },
          { label: "Hand L", pins: ["hand_L"] },
          { label: "Hand R", pins: ["hand_R"] },
        ];

    for (const spec of pinSpecs) {
      const chipBtn = document.createElement("button");
      chipBtn.type = "button";
      chipBtn.className = "pin-chip";
      chipBtn.textContent = spec.label;
      chipBtn.addEventListener("click", () => togglePins(spec.pins));
      pinsGrid.appendChild(chipBtn);
      this.floorPinChipRefs.push({ pins: spec.pins, btnEl: chipBtn });
    }
    pinsBlock.append(pinsHeader, pinsGrid);
    bodyEl.appendChild(pinsBlock);

    // Self Pins (per-keyframe hand/elbow -> body landmark anchors)
    const selfBlock = document.createElement("div");
    selfBlock.className = "self-pins-block";

    const selfHeader = document.createElement("div");
    selfHeader.className = "floor-pins-header";
    const selfLbl = document.createElement("span");
    selfLbl.className = "dof-label";
    selfLbl.textContent = "Self Pins (Keyframe)";
    selfLbl.title = "Anchor a hand or elbow to another body landmark on this keyframe";

    const selfApplyAllBtn = document.createElement("button");
    selfApplyAllBtn.type = "button";
    selfApplyAllBtn.className = "btn-apply-pins";
    selfApplyAllBtn.textContent = "Apply to All";
    selfApplyAllBtn.title = "Apply this keyframe's self pins across all keyframes";
    selfApplyAllBtn.addEventListener("click", () => {
      const doc = this.activeDraft;
      if (!doc) return;
      this.pushUndoSnapshot();
      const active = normalizeSelfPins(resolveKeyframeSelfPins(doc, this.selectedKfIndex));
      if (active.length > 0) {
        doc.self_pins = cloneSelfPins(active);
        const sides = new Set<"L" | "R">(active.map((sp) => (sp.effector.endsWith("_L") ? "L" : "R")));
        const stripFloor = (arr?: FloorPinId[]) =>
          orderFloorPins((arr ?? []).filter((fp) => !(fp === "hand_L" && sides.has("L")) && !(fp === "hand_R" && sides.has("R"))));
        const stripSurf = (arr?: SurfacePinSpec[]) =>
          normalizeSurfacePins(
            (arr ?? []).filter(
              (sp) =>
                !(sides.has("L") && (sp.effector === "hand_L" || sp.effector === "elbow_L")) &&
                !(sides.has("R") && (sp.effector === "hand_R" || sp.effector === "elbow_R"))
            )
          );
        if (doc.floor_pins) {
          const nextFl = stripFloor(doc.floor_pins);
          if (nextFl.length > 0) doc.floor_pins = nextFl;
          else delete doc.floor_pins;
        }
        if (doc.surface_pins) {
          const nextSf = stripSurf(doc.surface_pins);
          if (nextSf.length > 0) doc.surface_pins = nextSf;
          else delete doc.surface_pins;
        }
        for (const k of doc.keyframes) {
          if (k.floor_pins) {
            const nextFl = stripFloor(k.floor_pins);
            if (nextFl.length > 0 || (doc.floor_pins?.length ?? 0) > 0) k.floor_pins = nextFl;
            else delete k.floor_pins;
          }
          if (k.surface_pins) {
            const nextSf = stripSurf(k.surface_pins);
            if (nextSf.length > 0 || (doc.surface_pins?.length ?? 0) > 0) k.surface_pins = nextSf;
            else delete k.surface_pins;
          }
        }
      } else {
        delete doc.self_pins;
      }
      for (const k of doc.keyframes) {
        delete k.self_pins;
      }
      this.commitDraftUpdate({ recomputeAnchors: true, rebuildJoints: this.authoredOnly, seekToSelectedKf: true });
      this.callbacks.onToast(
        active.length > 0
          ? `Applied self pins to all keyframes (${active.map((p) => `${p.effector}→${p.target}`).join(", ")})`
          : "Cleared self pins across all keyframes",
        "info"
      );
    });
    selfHeader.append(selfLbl, selfApplyAllBtn);
    selfBlock.appendChild(selfHeader);

    const mutateSelfPin = (
      eff: SelfPinEffector,
      patch: Partial<SelfPinSpec> | null,
      options: { pushUndo?: boolean; recomputeAnchors?: boolean } = {}
    ) => {
      const doc = this.activeDraft;
      const kf = doc?.keyframes[this.selectedKfIndex];
      if (!doc || !kf) return;
      if (options.pushUndo ?? true) this.pushUndoSnapshot();
      materializeKeyframeSelfPins(doc);
      const list = new Map<SelfPinEffector, SelfPinSpec>();
      for (const sp of kf.self_pins ?? []) list.set(sp.effector, sp);

      const applySingle = (e: SelfPinEffector, p: Partial<SelfPinSpec> | null) => {
        const side: "L" | "R" = e.endsWith("_L") ? "L" : "R";
        const otherEff: SelfPinEffector = e.startsWith("hand_") ? `elbow_${side}` : `hand_${side}`;
        if (!p) {
          list.delete(e);
          return;
        }
        const prev = list.get(e);
        const target = p.target ?? prev?.target;
        if (!target) return;
        list.delete(otherEff);
        const effIsElbow = e.startsWith("elbow_");
        const mode: SelfPinMode = effIsElbow ? "touch" : (p.mode ?? prev?.mode ?? "grab");
        const weight = p.weight ?? prev?.weight ?? 1.0;
        const offsetM = p.offset_m ?? prev?.offset_m ?? [0, 0, 0];
        list.set(e, {
          effector: e,
          target,
          mode,
          weight,
          offset_m: [...offsetM] as [number, number, number],
        });
        if (resolveKeyframePins(doc, this.selectedKfIndex).has(`hand_${side}` as FloorPinId)) {
          materializeKeyframeFloorPins(doc);
          kf.floor_pins = orderFloorPins((kf.floor_pins ?? []).filter((fp) => fp !== `hand_${side}`));
        }
        clearConflictingSurfacePinsForSelf(doc, this.selectedKfIndex, side);
      };

      applySingle(eff, patch);
      if (this.symmetryLock) {
        const mirEff = mirrorSideSuffix(eff) as SelfPinEffector;
        if (patch === null) {
          applySingle(mirEff, null);
        } else {
          const mirPatch: Partial<SelfPinSpec> = {
            ...(patch.target !== undefined ? { target: mirrorSideSuffix(patch.target) as SelfPinTarget } : {}),
            ...(patch.mode !== undefined ? { mode: patch.mode } : {}),
            ...(patch.weight !== undefined ? { weight: patch.weight } : {}),
            ...(patch.offset_m !== undefined
              ? { offset_m: [-patch.offset_m[0], patch.offset_m[1], patch.offset_m[2]] }
              : {}),
          };
          if (mirPatch.target && list.has(mirEff)) {
            applySingle(mirEff, mirPatch);
          } else if (patch.target !== undefined) {
            const mirTarget = mirrorSideSuffix(patch.target) as SelfPinTarget;
            if (!SAME_ARM_FORBIDDEN_TARGETS[mirEff.endsWith("_L") ? "L" : "R"].has(mirTarget)) {
              const basePin = list.get(eff);
              if (basePin) {
                applySingle(mirEff, {
                  target: mirTarget,
                  mode: basePin.mode,
                  weight: basePin.weight,
                  offset_m: basePin.offset_m ? [-basePin.offset_m[0], basePin.offset_m[1], basePin.offset_m[2]] : [0, 0, 0],
                });
              }
            }
          } else if (list.has(mirEff)) {
            applySingle(mirEff, mirPatch);
          }
        }
      }

      kf.self_pins = normalizeSelfPins(list.values());
      this.commitDraftUpdate({ recomputeAnchors: options.recomputeAnchors ?? true, seekToSelectedKf: true });
    };

    for (const eff of SELF_PIN_EFFECTORS) {
      const side: "L" | "R" = eff.endsWith("_L") ? "L" : "R";
      const effIsElbow = eff.startsWith("elbow_");

      const row = document.createElement("div");
      row.className = "self-pin-row";

      const top = document.createElement("div");
      top.className = "self-pin-top";

      const lbl = document.createElement("span");
      lbl.className = "dof-label self-pin-lbl";
      lbl.textContent = SELF_PIN_EFFECTOR_LABELS[eff];

      const tgtSel = document.createElement("select");
      tgtSel.setAttribute("aria-label", `${lbl.textContent} self pin target`);
      tgtSel.className = "studio-select compact self-pin-select";
      const noneOpt = document.createElement("option");
      noneOpt.value = "";
      noneOpt.textContent = "None";
      tgtSel.appendChild(noneOpt);
      for (const tgt of SELF_PIN_TARGETS) {
        if ((eff as string) === (tgt as string) || SAME_ARM_FORBIDDEN_TARGETS[side].has(tgt)) continue;
        const opt = document.createElement("option");
        opt.value = tgt;
        opt.textContent = SELF_PIN_TARGET_LABELS[tgt];
        tgtSel.appendChild(opt);
      }

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "dof-reset";
      clearBtn.textContent = "×";
      clearBtn.title = "Clear self pin";
      clearBtn.setAttribute("aria-label", `Clear ${lbl.textContent} self pin`);

      const subEl = document.createElement("div");
      subEl.className = "self-pin-sub";
      subEl.hidden = true;

      const modeRow = document.createElement("div");
      modeRow.className = "self-pin-mode-row";
      const modeSel = document.createElement("select");
      modeSel.setAttribute("aria-label", `${lbl.textContent} self pin mode`);
      modeSel.className = "studio-select compact";
      for (const m of SELF_PIN_MODES) {
        if (effIsElbow && m !== "touch") continue;
        const opt = document.createElement("option");
        opt.value = m;
        opt.textContent = m === "grab" ? "Grab" : m === "palm" ? "Palm" : "Touch";
        modeSel.appendChild(opt);
      }
      if (effIsElbow) {
        modeSel.value = "touch";
        modeSel.disabled = true;
      }

      const wSlider = document.createElement("input");
      wSlider.type = "range";
      wSlider.className = "dof-slider self-pin-weight";
      wSlider.min = "0";
      wSlider.max = "1";
      wSlider.step = "0.05";
      wSlider.value = "1";
      wSlider.setAttribute("aria-label", `${lbl.textContent} self pin weight`);

      const wValEl = document.createElement("span");
      wValEl.className = "dof-val";
      wValEl.textContent = "1.00";
      modeRow.append(modeSel, wSlider, wValEl);

      const offRow = document.createElement("div");
      offRow.className = "self-pin-offsets";
      const offInputs: HTMLInputElement[] = [];
      for (const axisLbl of ["X", "Y", "Z"]) {
        const wrap = document.createElement("label");
        wrap.className = "self-pin-off-item";
        const ax = document.createElement("span");
        ax.textContent = axisLbl;
        const inp = document.createElement("input");
        inp.type = "number";
        inp.className = "studio-input compact self-pin-off-inp";
        inp.min = "-0.25";
        inp.max = "0.25";
        inp.step = "0.005";
        inp.value = "0.000";
        wrap.append(ax, inp);
        offRow.appendChild(wrap);
        offInputs.push(inp);
      }
      subEl.append(modeRow, offRow);

      tgtSel.addEventListener("change", () => {
        if (!tgtSel.value) mutateSelfPin(eff, null);
        else mutateSelfPin(eff, { target: tgtSel.value as SelfPinTarget });
      });
      clearBtn.addEventListener("click", () => mutateSelfPin(eff, null));
      modeSel.addEventListener("change", () => {
        mutateSelfPin(eff, { mode: modeSel.value as SelfPinMode }, { recomputeAnchors: false });
      });
      wSlider.addEventListener("input", () => {
        this.beginDragEdit();
        mutateSelfPin(eff, { weight: parseFloat(wSlider.value) }, { pushUndo: false, recomputeAnchors: false });
      });
      wSlider.addEventListener("change", () => this.commitDragEdit());
      for (const axIdx of [0, 1, 2] as const) {
        const inp = offInputs[axIdx];
        inp.addEventListener("focus", () => this.beginDragEdit());
        inp.addEventListener("input", () => {
          const next: [number, number, number] = [
            parseFloat(offInputs[0].value) || 0,
            parseFloat(offInputs[1].value) || 0,
            parseFloat(offInputs[2].value) || 0,
          ];
          next[axIdx] = Math.max(-0.25, Math.min(0.25, next[axIdx]));
          mutateSelfPin(eff, { offset_m: next }, { pushUndo: false, recomputeAnchors: false });
        });
        inp.addEventListener("change", () => this.commitDragEdit());
      }

      top.append(lbl, tgtSel, clearBtn);
      row.append(top, subEl);
      selfBlock.appendChild(row);
      this.selfPinRowRefs.push({
        effector: eff,
        rowEl: row,
        targetSelect: tgtSel,
        subEl,
        modeSelect: modeSel,
        weightSlider: wSlider,
        weightValEl: wValEl,
        offsetInputs: offInputs as [HTMLInputElement, HTMLInputElement, HTMLInputElement],
        clearBtn,
      });
    }
    bodyEl.appendChild(selfBlock);

    // Apparatus (motion-level equipment props & planes)
    const appBlock = document.createElement("div");
    appBlock.className = "apparatus-block";

    const appHeader = document.createElement("div");
    appHeader.className = "floor-pins-header";
    const appLbl = document.createElement("span");
    appLbl.className = "dof-label";
    appLbl.textContent = "Apparatus (Motion)";
    appLbl.title = "World-fixed equipment props and planes referenced by Surface Pins";

    const appAddBar = document.createElement("div");
    appAddBar.className = "apparatus-add-bar";
    const appKindSel = document.createElement("select");
    appKindSel.setAttribute("aria-label", "New apparatus type");
    appKindSel.className = "studio-select compact apparatus-kind-select";
    for (const kind of APPARATUS_KINDS) {
      const opt = document.createElement("option");
      opt.value = kind;
      opt.textContent = APPARATUS_KIND_LABELS[kind];
      appKindSel.appendChild(opt);
    }
    const appAddBtn = document.createElement("button");
    appAddBtn.type = "button";
    appAddBtn.className = "btn-apply-pins";
    appAddBtn.textContent = "+ Add";
    appAddBtn.setAttribute("aria-label", "Add apparatus");
    appAddBtn.title = "Add a new apparatus prop to this movement";
    appAddBtn.addEventListener("click", () => {
      const doc = this.activeDraft;
      if (!doc) return;
      const kind = appKindSel.value as ApparatusKind;
      const defs = APPARATUS_NEW_DEFAULTS[kind];
      this.pushUndoSnapshot();
      const existing = doc.apparatus ?? [];
      const nextApp: ApparatusSpec = {
        id: uniqueApparatusId(kind, existing),
        kind,
        position_m: [...defs.position_m] as [number, number, number],
        size_m: [...defs.size_m] as [number, number, number],
        yaw_deg: 0,
        ...(kind === "slant_board" ? { slope_deg: defs.slope_deg ?? 20 } : {}),
      };
      doc.apparatus = [...existing, nextApp];
      this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
      this.callbacks.onToast(`Added ${APPARATUS_KIND_LABELS[kind]} (${nextApp.id})`, "info");
    });
    appAddBar.append(appKindSel, appAddBtn);
    appHeader.append(appLbl, appAddBar);

    const appListHost = document.createElement("div");
    appListHost.className = "apparatus-list";
    this.apparatusListHostEl = appListHost;
    appBlock.append(appHeader, appListHost);
    bodyEl.appendChild(appBlock);

    // Accessories (motion-level equipment held in hands or worn around thighs/knees)
    const accBlock = document.createElement("div");
    accBlock.className = "accessories-block";

    const accHeader = document.createElement("div");
    accHeader.className = "floor-pins-header";
    const accLbl = document.createElement("span");
    accLbl.className = "dof-label";
    accLbl.textContent = "Accessories (Motion)";
    accLbl.title = "Handheld weights/props and bands rendered live with the skeleton";

    const accAddBar = document.createElement("div");
    accAddBar.className = "apparatus-add-bar";
    const accKindSel = document.createElement("select");
    accKindSel.setAttribute("aria-label", "New accessory type");
    accKindSel.className = "studio-select compact apparatus-kind-select";
    for (const kind of ACCESSORY_KINDS) {
      const opt = document.createElement("option");
      opt.value = kind;
      opt.textContent = ACCESSORY_KIND_LABELS[kind];
      accKindSel.appendChild(opt);
    }
    const accAddBtn = document.createElement("button");
    accAddBtn.type = "button";
    accAddBtn.className = "btn-apply-pins";
    accAddBtn.textContent = "+ Add";
    accAddBtn.setAttribute("aria-label", "Add accessory");
    accAddBtn.title = "Add an accessory prop to this movement";
    accAddBtn.addEventListener("click", () => {
      const doc = this.activeDraft;
      if (!doc) return;
      const kind = accKindSel.value as AccessoryKind;
      const existing = doc.accessories ?? [];
      const validAttaches = ACCESSORY_VALID_ATTACHES[kind];
      const nextAttach = validAttaches.find(
        (att) => (!requiresBandPole(att) || doc.apparatus?.some(a => a.kind === "pole")) &&
          !existing.some((item) => item.kind === kind && item.attach === att)
      );
      if (!nextAttach) {
        this.callbacks.onToast(`All ${ACCESSORY_KIND_LABELS[kind]} attachments are already added`, "warn");
        return;
      }
      this.pushUndoSnapshot();
      doc.accessories = [...existing, {
        kind, attach: nextAttach,
        // Start planted beside the foot. Later keys come from the motion file.
        ...(kind === "cane" && { tip_track: [{ t: 0, position_m: [nextAttach === "hand_L" ? 0.3 : -0.3, 0, 0] }] }),
      }];
      this.commitDraftUpdate({
        recomputeAnchors: false,
        rebuildJoints: this.authoredOnly,
        seekToSelectedKf: true,
      });
      this.callbacks.onToast(`Added ${ACCESSORY_KIND_LABELS[kind]} (${ACCESSORY_ATTACH_LABELS[nextAttach]})`, "info");
    });
    accAddBar.append(accKindSel, accAddBtn);
    accHeader.append(accLbl, accAddBar);

    const accListHost = document.createElement("div");
    accListHost.className = "accessories-list";
    this.accessoriesListHostEl = accListHost;
    accBlock.append(accHeader, accListHost);
    bodyEl.appendChild(accBlock);

    // Surface Pins (per-keyframe effector -> apparatus plane / bar grip anchors)
    const surfBlock = document.createElement("div");
    surfBlock.className = "surface-pins-block";

    const surfHeader = document.createElement("div");
    surfHeader.className = "floor-pins-header";
    const surfLbl = document.createElement("span");
    surfLbl.className = "dof-label";
    surfLbl.textContent = "Surface Pins (Keyframe)";
    surfLbl.title = "Anchor sit bones, feet, heels, shins, hands, or elbows onto an apparatus";

    const surfApplyAllBtn = document.createElement("button");
    surfApplyAllBtn.type = "button";
    surfApplyAllBtn.className = "btn-apply-pins";
    surfApplyAllBtn.textContent = "Apply to All";
    surfApplyAllBtn.title = "Apply this keyframe's surface pins across all keyframes";
    surfApplyAllBtn.addEventListener("click", () => {
      const doc = this.activeDraft;
      if (!doc) return;
      this.pushUndoSnapshot();
      const active = normalizeSurfacePins(resolveKeyframeSurfacePins(doc, this.selectedKfIndex));
      if (active.length > 0) {
        doc.surface_pins = cloneSurfacePins(active);
        const sfEffs = new Set<SurfacePinEffector>(active.map((sp) => sp.effector));
        const hasSfLegL = active.some((sp) => isLeftLegPin(sp.effector));
        const hasSfLegR = active.some((sp) => isRightLegPin(sp.effector));
        const armSides = new Set<"L" | "R">(
          active
            .filter((sp) => sp.effector.startsWith("hand_") || sp.effector.startsWith("elbow_"))
            .map((sp) => (sp.effector.endsWith("_L") ? "L" : "R"))
        );
        const stripFloor = (arr?: FloorPinId[]) =>
          orderFloorPins(
            (arr ?? []).filter((fp) => {
              if (sfEffs.has(fp as SurfacePinEffector)) return false;
              if (hasSfLegL && LEFT_LEG_PINS.includes(fp)) return false;
              if (hasSfLegR && RIGHT_LEG_PINS.includes(fp)) return false;
              return true;
            })
          );
        const stripSelf = (arr?: SelfPinSpec[]) =>
          normalizeSelfPins(
            (arr ?? []).filter(
              (sp) => !armSides.has(sp.effector.endsWith("_L") ? "L" : "R")
            )
          );
        if (doc.floor_pins) {
          const nextFl = stripFloor(doc.floor_pins);
          if (nextFl.length > 0) doc.floor_pins = nextFl;
          else delete doc.floor_pins;
        }
        if (doc.self_pins) {
          const nextSelf = stripSelf(doc.self_pins);
          if (nextSelf.length > 0) doc.self_pins = nextSelf;
          else delete doc.self_pins;
        }
        for (const k of doc.keyframes) {
          if (k.floor_pins) {
            const nextFl = stripFloor(k.floor_pins);
            if (nextFl.length > 0 || (doc.floor_pins?.length ?? 0) > 0) k.floor_pins = nextFl;
            else delete k.floor_pins;
          }
          if (k.self_pins) {
            const nextSelf = stripSelf(k.self_pins);
            if (nextSelf.length > 0 || (doc.self_pins?.length ?? 0) > 0) k.self_pins = nextSelf;
            else delete k.self_pins;
          }
        }
      } else {
        delete doc.surface_pins;
      }
      for (const k of doc.keyframes) {
        delete k.surface_pins;
      }
      this.commitDraftUpdate({ recomputeAnchors: true, rebuildJoints: this.authoredOnly, seekToSelectedKf: true });
      this.callbacks.onToast(
        active.length > 0
          ? `Applied surface pins to all keyframes (${active.map((p) => `${p.effector}→${p.surface}`).join(", ")})`
          : "Cleared surface pins across all keyframes",
        "info"
      );
    });
    surfHeader.append(surfLbl, surfApplyAllBtn);

    const surfListHost = document.createElement("div");
    surfListHost.className = "surface-pins-list";
    this.surfacePinsListHostEl = surfListHost;
    surfBlock.append(surfHeader, surfListHost);
    bodyEl.appendChild(surfBlock);

    // Pelvic Tuck Post – Ant (Isolated): rotates pelvis while counter-rotating lumbar & hips
    const pelvisSpec = this.schema.dofs["pelvis_anterior_tilt"];
    const minTuck = pelvisSpec ? Math.max(pelvisSpec.min_deg, -35) : -35;
    const maxTuck = pelvisSpec ? Math.min(pelvisSpec.max_deg, 45) : 45;

    const tuckRow = document.createElement("div");
    tuckRow.className = "dof-row isolated-tuck-row";
    const tuckTop = document.createElement("div");
    tuckTop.className = "dof-row-top";
    const tuckTitle = document.createElement("div");
    tuckTitle.className = "dof-row-title";
    const tuckLbl = document.createElement("span");
    tuckLbl.className = "dof-label";
    tuckLbl.textContent = "Pelvic Tuck Post – Ant (Isolated)";
    const tuckBadge = document.createElement("span");
    tuckBadge.className = "dof-chip macro";
    tuckBadge.textContent = "ISO";
    tuckBadge.title = "Isolates pelvic tilt from torso and thighs";
    tuckTitle.append(tuckLbl, tuckBadge);

    const tuckMeta = document.createElement("div");
    tuckMeta.className = "dof-row-meta";
    const tuckValEl = document.createElement("span");
    tuckValEl.className = "dof-val";
    tuckValEl.textContent = "0.0°";
    const tuckResetBtn = document.createElement("button");
    tuckResetBtn.type = "button";
    tuckResetBtn.className = "dof-reset";
    tuckResetBtn.textContent = "×";
    tuckResetBtn.title = "Reset pelvic tilt to 0° while keeping torso & thighs steady";
    tuckResetBtn.setAttribute("aria-label", "Reset isolated pelvic tuck");
    tuckMeta.append(tuckValEl, tuckResetBtn);
    tuckTop.append(tuckTitle, tuckMeta);

    const tuckHint = document.createElement("div");
    tuckHint.className = "dof-hint";
    tuckHint.textContent = "Rotates pelvis while counter-rotating lumbar & hips";

    const tuckSlider = document.createElement("input");
    tuckSlider.type = "range";
    tuckSlider.setAttribute("aria-label", `${tuckLbl.textContent} in degrees`);
    tuckSlider.className = "dof-slider";
    tuckSlider.min = String(minTuck);
    tuckSlider.max = String(maxTuck);
    tuckSlider.step = "0.5";
    tuckSlider.value = "0";

    interface TuckDragSnap {
      p0: number;
      useMicroLumbar: boolean;
      l0: number;
      lLower0: number;
      lUpper0: number;
      hL0: number;
      hR0: number;
    }
    let tuckSnap: TuckDragSnap | null = null;
    const captureTuckSnap = (dofs: Record<string, number>): TuckDragSnap => ({
      p0: dofs.pelvis_anterior_tilt ?? 0,
      useMicroLumbar: "lumbar_lower_flexion" in dofs || "lumbar_upper_flexion" in dofs,
      l0: dofs.lumbar_flexion ?? 0,
      lLower0: dofs.lumbar_lower_flexion ?? 0,
      lUpper0: dofs.lumbar_upper_flexion ?? 0,
      hL0: dofs.hip_flexion_L ?? 0,
      hR0: dofs.hip_flexion_R ?? 0,
    });

    const applyIsolatedTuck = (targetP: number, snap: TuckDragSnap) => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      let minD = (pelvisSpec?.min_deg ?? -120) - snap.p0;
      let maxD = (pelvisSpec?.max_deg ?? 105) - snap.p0;
      if (!snap.useMicroLumbar) {
        const lSpec = this.schema.macro_dofs?.lumbar_flexion;
        if (lSpec) {
          minD = Math.max(minD, snap.l0 - lSpec.max_deg);
          maxD = Math.min(maxD, snap.l0 - lSpec.min_deg);
        }
      } else {
        const ll = this.schema.dofs.lumbar_lower_flexion;
        const lu = this.schema.dofs.lumbar_upper_flexion;
        if (ll) {
          minD = Math.max(minD, (snap.lLower0 - ll.max_deg) / 0.45);
          maxD = Math.min(maxD, (snap.lLower0 - ll.min_deg) / 0.45);
        }
        if (lu) {
          minD = Math.max(minD, (snap.lUpper0 - lu.max_deg) / 0.55);
          maxD = Math.min(maxD, (snap.lUpper0 - lu.min_deg) / 0.55);
        }
      }
      const d = Math.max(minD, Math.min(maxD, targetP - snap.p0));
      kf.dofs.pelvis_anterior_tilt = roundNum(snap.p0 + d, 1);
      if (!snap.useMicroLumbar) {
        kf.dofs.lumbar_flexion = roundNum(snap.l0 - d, 1);
      } else {
        kf.dofs.lumbar_lower_flexion = roundNum(snap.lLower0 - 0.45 * d, 1);
        kf.dofs.lumbar_upper_flexion = roundNum(snap.lUpper0 - 0.55 * d, 1);
      }
      const hLSpec = this.schema.dofs.hip_flexion_L;
      const hRSpec = this.schema.dofs.hip_flexion_R;
      const nextHL = snap.hL0 + d;
      const nextHR = snap.hR0 + d;
      kf.dofs.hip_flexion_L = roundNum(
        hLSpec ? Math.max(hLSpec.min_deg, Math.min(hLSpec.max_deg, nextHL)) : nextHL,
        1
      );
      kf.dofs.hip_flexion_R = roundNum(
        hRSpec ? Math.max(hRSpec.min_deg, Math.min(hRSpec.max_deg, nextHR)) : nextHR,
        1
      );
      this.commitDraftUpdate({
        recomputeAnchors: this.selectedKfIndex === 0 || this.draftUsesFloorPins(),
        seekToSelectedKf: true,
      });
    };

    tuckSlider.addEventListener("pointerdown", () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      this.beginDragEdit();
      tuckSnap = captureTuckSnap(kf.dofs);
    });
    tuckSlider.addEventListener("input", () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      if (!tuckSnap) {
        this.beginDragEdit();
        tuckSnap = captureTuckSnap(kf.dofs);
      }
      applyIsolatedTuck(parseFloat(tuckSlider.value), tuckSnap);
    });
    tuckSlider.addEventListener("change", () => {
      tuckSnap = null;
      this.commitDragEdit();
    });
    const resetIsolatedTuck = () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf || !("pelvis_anterior_tilt" in kf.dofs)) return;
      this.pushUndoSnapshot();
      const snap = captureTuckSnap(kf.dofs);
      applyIsolatedTuck(0, snap);
      if (Math.abs(kf.dofs.pelvis_anterior_tilt ?? 0) < 0.05) {
        delete kf.dofs.pelvis_anterior_tilt;
        this.commitDraftUpdate({
          recomputeAnchors: this.selectedKfIndex === 0 || this.draftUsesFloorPins(),
          seekToSelectedKf: true,
        });
      }
    };
    tuckResetBtn.addEventListener("click", resetIsolatedTuck);
    tuckSlider.addEventListener("dblclick", resetIsolatedTuck);

    tuckRow.append(tuckTop, tuckHint, tuckSlider);
    bodyEl.appendChild(tuckRow);
    this.pelvisTuckRefs = {
      rowEl: tuckRow,
      sliderEl: tuckSlider,
      valueEl: tuckValEl,
      resetBtn: tuckResetBtn,
    };

    const axisLabels: Array<[0 | 1 | 2, string]> = [
      [0, "Pelvis Offset X (m)"],
      [1, "Pelvis Offset Y (m)"],
      [2, "Pelvis Offset Z (m)"],
    ];
    for (const [axisIdx, label] of axisLabels) {
      const row = document.createElement("div");
      row.className = "dof-row";

      const top = document.createElement("div");
      top.className = "dof-row-top";

      const nameEl = document.createElement("span");
      nameEl.className = "dof-label";
      nameEl.textContent = label;

      const right = document.createElement("div");
      right.className = "dof-row-meta";

      const valEl = document.createElement("span");
      valEl.className = "dof-val";
      valEl.textContent = "0.000m";

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "dof-reset";
      resetBtn.textContent = "×";
      resetBtn.title = "Reset axis offset to 0";
      resetBtn.setAttribute("aria-label", `Reset ${label}`);
      resetBtn.addEventListener("click", () => {
        const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
        if (!kf?.pelvis_offset_m) return;
        this.pushUndoSnapshot();
        kf.pelvis_offset_m[axisIdx] = 0;
        if (kf.pelvis_offset_m.every((v) => Math.abs(v) < 1e-5)) {
          delete kf.pelvis_offset_m;
        }
        this.commitDraftUpdate({
          recomputeAnchors: this.selectedKfIndex === 0 || this.draftUsesFloorPins(),
          seekToSelectedKf: true,
        });
      });

      right.append(valEl, resetBtn);
      top.append(nameEl, right);

      const slider = document.createElement("input");
      slider.type = "range";
      slider.setAttribute("aria-label", label);
      slider.className = "dof-slider";
      slider.min = "-0.5";
      slider.max = "0.5";
      slider.step = "0.005";
      slider.value = "0";
      slider.addEventListener("input", () => {
        const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
        if (!kf) return;
        this.beginDragEdit();
        const val = roundNum(parseFloat(slider.value), 3);
        if (!kf.pelvis_offset_m) kf.pelvis_offset_m = [0, 0, 0];
        kf.pelvis_offset_m[axisIdx] = val;
        if (kf.pelvis_offset_m.every((v) => Math.abs(v) < 1e-5)) {
          delete kf.pelvis_offset_m;
        }
        this.commitDraftUpdate({
          recomputeAnchors: this.selectedKfIndex === 0 || this.draftUsesFloorPins(),
          seekToSelectedKf: true,
        });
      });
      slider.addEventListener("change", () => this.commitDragEdit());
      slider.addEventListener("dblclick", () => resetBtn.click());

      row.append(top, slider);
      bodyEl.appendChild(row);
      this.pelvisOffsetRefs.push({ axisIdx, rowEl: row, sliderEl: slider, valueEl: valEl, resetBtn });
    }
  }

  private createDofSliderRow(
    entry: {
      item: DofControlItem;
      sideMode: "single" | "pair" | "L" | "R";
      primaryKey: string;
      secondaryKey: string | null;
      label: string;
    },
    min: number,
    max: number
  ): DofRowRefs {
    const shape = entry.item.shape;
    const unit = shape ? "" : "°";
    const rowEl = document.createElement("div");
    rowEl.className = "dof-row";

    const top = document.createElement("div");
    top.className = "dof-row-top";

    const left = document.createElement("div");
    left.className = "dof-row-title";

    const nameEl = document.createElement("span");
    nameEl.className = "dof-label";
    nameEl.textContent = entry.label;
    nameEl.title = `${entry.primaryKey} [${min}${unit}, ${max}${unit}]`;
    left.appendChild(nameEl);

    if (entry.item.isMacro) {
      const mTag = document.createElement("span");
      mTag.className = "dof-chip macro";
      mTag.textContent = "macro";
      left.appendChild(mTag);
    } else if (entry.item.isIk) {
      const ikTag = document.createElement("span");
      ikTag.className = "dof-chip ik";
      ikTag.textContent = "IK";
      left.appendChild(ikTag);
    }

    let symBadgeEl: HTMLElement | null = null;
    if (entry.sideMode === "pair") {
      symBadgeEl = document.createElement("span");
      symBadgeEl.className = "dof-chip sym";
      symBadgeEl.textContent = "L=R";
      left.appendChild(symBadgeEl);
    }

    const right = document.createElement("div");
    right.className = "dof-row-meta";

    const coupledEl = document.createElement("span");
    coupledEl.className = "dof-coupled-val";
    coupledEl.hidden = true;

    const valueEl = document.createElement("span");
    valueEl.className = "dof-val";
    valueEl.textContent = shape ? "0.00" : "0.0°";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "dof-reset";
    resetBtn.textContent = "×";
    resetBtn.title = "Clear authored value on this keyframe";
    resetBtn.setAttribute("aria-label", `Reset ${entry.label}`);

    right.append(coupledEl, valueEl, resetBtn);
    top.append(left, right);

    const sliderEl = document.createElement("input");
    sliderEl.type = "range";
    sliderEl.setAttribute("aria-label", shape ? entry.label : `${entry.label} in degrees`);
    sliderEl.className = "dof-slider";
    sliderEl.min = String(min);
    sliderEl.max = String(max);
    sliderEl.step = shape ? "0.01" : "0.5";
    sliderEl.value = "0";

    const applyValue = (value: number) => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      const v = roundNum(value, 2);
      if (shape) {
        (kf.shape_weights ??= {})[shape] = v;
      } else {
        kf.dofs[entry.primaryKey] = v;
        if (entry.secondaryKey) kf.dofs[entry.secondaryKey] = v;
      }
      this.commitDraftUpdate({
        recomputeAnchors: this.selectedKfIndex === 0 || this.draftUsesFloorPins(),
        seekToSelectedKf: true,
      });
    };

    const clearAuthored = () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      if (shape) {
        if (kf.shape_weights?.[shape] === undefined) return;
        this.pushUndoSnapshot();
        delete kf.shape_weights[shape];
        if (!Object.keys(kf.shape_weights).length) delete kf.shape_weights;
      } else {
        if (!(entry.primaryKey in kf.dofs) && !(entry.secondaryKey && entry.secondaryKey in kf.dofs)) return;
        this.pushUndoSnapshot();
        delete kf.dofs[entry.primaryKey];
        if (entry.secondaryKey) delete kf.dofs[entry.secondaryKey];
      }
      this.commitDraftUpdate({
        recomputeAnchors: this.selectedKfIndex === 0 || this.draftUsesFloorPins(),
        rebuildJoints: this.authoredOnly,
        seekToSelectedKf: true,
      });
    };

    sliderEl.addEventListener("input", () => {
      this.beginDragEdit();
      applyValue(parseFloat(sliderEl.value));
    });
    sliderEl.addEventListener("change", () => this.commitDragEdit());
    sliderEl.addEventListener("dblclick", clearAuthored);
    resetBtn.addEventListener("click", clearAuthored);

    rowEl.append(top, sliderEl);
    return {
      item: entry.item,
      sideMode: entry.sideMode,
      primaryKey: entry.primaryKey,
      secondaryKey: entry.secondaryKey,
      rowEl,
      sliderEl,
      valueEl,
      coupledEl,
      symBadgeEl,
      resetBtn,
    };
  }

  private syncJointRowValues(): void {
    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    if (!doc || !kf) return;

    if (this.headingInput && document.activeElement !== this.headingInput) {
      this.headingInput.value = String(kf.heading_deg ?? 0);
    }
    if (this.groundContactSelect) {
      this.groundContactSelect.value = doc.ground_contact ?? "both_feet";
    }

    const activePins = resolveKeyframePins(doc, this.selectedKfIndex);
    for (const chip of this.floorPinChipRefs) {
      const allActive = chip.pins.every((p) => activePins.has(p));
      const anyActive = chip.pins.some((p) => activePins.has(p));
      const isAsym = !allActive && anyActive;
      chip.btnEl.classList.toggle("active", allActive);
      chip.btnEl.setAttribute("aria-pressed", isAsym ? "mixed" : String(allActive));
      chip.btnEl.classList.toggle("asym", isAsym);
      chip.btnEl.title = isAsym
        ? "Only one side is currently pinned; click to pin both L/R"
        : allActive
          ? "Pinned to floor on this keyframe (click to release)"
          : "Click to pin to Z=0 on this keyframe";
    }

    const activeSelfPins = new Map<SelfPinEffector, SelfPinSpec>();
    for (const sp of resolveKeyframeSelfPins(doc, this.selectedKfIndex)) {
      activeSelfPins.set(sp.effector, sp);
    }
    for (const ref of this.selfPinRowRefs) {
      const sp = activeSelfPins.get(ref.effector);
      const isActive = Boolean(sp);
      ref.rowEl.classList.toggle("active", isActive);
      ref.subEl.hidden = !isActive;
      ref.clearBtn.hidden = !isActive;
      ref.targetSelect.value = sp ? sp.target : "";
      if (sp) {
        const effIsElbow = ref.effector.startsWith("elbow_");
        ref.modeSelect.value = effIsElbow ? "touch" : (sp.mode ?? "grab");
        const w = sp.weight ?? 1.0;
        ref.weightSlider.value = String(w);
        ref.weightValEl.textContent = w.toFixed(2);
        const off = sp.offset_m ?? [0, 0, 0];
        for (let i = 0; i < 3; i++) {
          if (document.activeElement !== ref.offsetInputs[i]) {
            ref.offsetInputs[i].value = roundNum(off[i], 3).toFixed(3);
          }
        }
      }
    }

    this.syncApparatusSection();
    this.syncAccessoriesSection();
    this.syncSurfacePinsSection();

    if (this.pelvisTuckRefs) {
      const ptVal = kf.dofs.pelvis_anterior_tilt ?? 0;
      const authoredTilt = "pelvis_anterior_tilt" in kf.dofs;
      const clampedVal = Math.max(
        parseFloat(this.pelvisTuckRefs.sliderEl.min),
        Math.min(parseFloat(this.pelvisTuckRefs.sliderEl.max), ptVal)
      );
      this.pelvisTuckRefs.sliderEl.value = String(clampedVal);
      this.pelvisTuckRefs.valueEl.textContent = `${roundNum(ptVal, 1).toFixed(1)}°`;
      this.pelvisTuckRefs.rowEl.classList.toggle("authored", authoredTilt);
      this.pelvisTuckRefs.resetBtn.hidden = !authoredTilt;
    }

    for (const ref of this.pelvisOffsetRefs) {
      const val = kf.pelvis_offset_m?.[ref.axisIdx] ?? 0;
      const isAuthored = Math.abs(val) >= 1e-4;
      ref.sliderEl.value = String(val);
      ref.valueEl.textContent = `${val >= 0 ? "" : ""}${val.toFixed(3)}m`;
      ref.rowEl.classList.toggle("authored", isAuthored);
      ref.resetBtn.hidden = !isAuthored;
    }

    const sampled = this.viewer.sampleDraftAt(kf.t);
    for (const ref of this.dofRowRefs) {
      if (ref.item.shape) {
        const weight = kf.shape_weights?.[ref.item.shape];
        ref.sliderEl.value = String(weight ?? 0);
        ref.valueEl.textContent = (weight ?? 0).toFixed(2);
        ref.rowEl.classList.toggle("authored", weight !== undefined);
        ref.resetBtn.hidden = weight === undefined;
        continue;
      }
      const hasPrimary = ref.primaryKey in kf.dofs;
      const hasSecondary = ref.secondaryKey ? ref.secondaryKey in kf.dofs : false;
      const authored = hasPrimary || hasSecondary;

      const rawPrimary = kf.dofs[ref.primaryKey] ?? 0;
      const rawSecondary = ref.secondaryKey ? (kf.dofs[ref.secondaryKey] ?? 0) : rawPrimary;
      const isAsymmetric =
        ref.sideMode === "pair" &&
        (hasPrimary !== hasSecondary || Math.abs(rawPrimary - rawSecondary) > 0.05);

      const authoredVal = hasPrimary ? rawPrimary : rawSecondary;
      const coupledVal = !ref.item.isMacro
        ? (ref.item.isIk ? sampled?.ikVals[ref.primaryKey] : sampled?.microVals[ref.primaryKey]) ?? 0
        : 0;
      const hasCoupled = !authored && Math.abs(coupledVal) >= 0.05;

      const displayVal = authored ? authoredVal : hasCoupled ? coupledVal : 0;
      ref.sliderEl.value = String(displayVal);
      ref.valueEl.textContent = `${roundNum(authored ? authoredVal : 0, 1).toFixed(1)}°`;
      ref.coupledEl.hidden = !hasCoupled;
      if (hasCoupled) {
        ref.coupledEl.textContent = `~${roundNum(coupledVal, 1).toFixed(1)}°`;
        ref.coupledEl.title = "Driven automatically by a macro DOF or coupled rhythm";
      }

      if (ref.symBadgeEl) {
        ref.symBadgeEl.textContent = isAsymmetric ? "L≠R" : "L=R";
        ref.symBadgeEl.classList.toggle("asym", isAsymmetric);
        ref.symBadgeEl.title = isAsymmetric
          ? `Currently asymmetric (${rawPrimary.toFixed(1)}° L vs ${rawSecondary.toFixed(1)}° R); dragging slider aligns both sides`
          : "Symmetric pair (L/R move together)";
      }

      ref.rowEl.classList.toggle("authored", authored);
      ref.rowEl.classList.toggle("coupled", hasCoupled);
      ref.rowEl.classList.toggle("asymmetric", isAsymmetric);
      ref.resetBtn.hidden = !authored;
    }

    this.syncAsymmetryHint();
  }

  private renderRollerTravel(card: HTMLElement, doc: MotionDocument, app: ApparatusSpec): void {
    const track = app.travel;
    const ball = app.kind === "stability_ball", name = ball ? "ball" : "roller";
    const commit = (next: ApparatusSpec["travel"]) => {
      this.pushUndoSnapshot();
      if (next) app.travel = next;
      else {
        delete app.travel;
        delete app.travel_axis;
      }
      this.commitDraftUpdate({ recomputeAnchors: false });
    };
    const row = document.createElement("div");
    row.className = "surface-pin-offset-toggle";
    const label = document.createElement("label");
    label.className = "surface-pin-offset-label";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = !!track;
    toggle.addEventListener("change", () => {
      if (!toggle.checked) return commit(undefined);
      if ([doc, ...doc.keyframes].some(k => k.surface_pins?.some(p => p.surface === app.id))) {
        toggle.checked = false;
        this.callbacks.onToast(`Remove this ${name}’s surface pins before adding travel`, "warn");
        return;
      }
      if (app.size_m && (app.size_m[1] !== app.size_m[2] || (ball && app.size_m[0] !== app.size_m[1]))) {
        toggle.checked = false;
        this.callbacks.onToast(ball ? "Set three equal ball sizes before adding travel" : "Set equal roller depth and height before adding travel", "warn");
        return;
      }
      commit([{ t: 0, distance_m: 0 }, { t: doc.duration_s, distance_m: 0 }]);
    });
    label.append(toggle, ball ? "Ball travel" : "Roller travel");
    row.append(label);
    card.append(row);
    if (!track) return;

    if (ball) {
      const axis = document.createElement("select");
      axis.className = "studio-select compact";
      axis.setAttribute("aria-label", "Ball travel direction");
      axis.add(new Option("Along the floor", "forward"));
      axis.add(new Option("Up a wall behind it", "up"));
      axis.value = app.travel_axis ?? "forward";
      axis.addEventListener("change", () => {
        this.pushUndoSnapshot();
        if (axis.value === "up") app.travel_axis = "up";
        else delete app.travel_axis;
        this.commitDraftUpdate({ recomputeAnchors: false });
      });
      row.append(axis);
    }

    const add = document.createElement("button");
    add.type = "button";
    add.className = "btn-apply-pins";
    add.textContent = "+ Key at playhead";
    add.addEventListener("click", () => {
      const t = roundNum(this.viewer.getFrameState()?.time ?? 0, 3);
      if (track.some(k => k.t === t)) {
        this.callbacks.onToast(`A ${name} key already exists here. Scrub to another time.`, "info");
        return;
      }
      const key = { t, distance_m: roundNum(sampleTravel(track, t), 4) };
      commit([...track, key].sort((a, b) => a.t - b.t));
    });
    row.append(add);
    const grid = document.createElement("div");
    grid.className = "roller-keys";
    for (const title of ["Time (s)", "Travel (m)", "Easing", ""]) {
      const heading = document.createElement("span");
      heading.textContent = title;
      grid.append(heading);
    }
    track.forEach((key, i) => {
      for (const field of ["t", "distance_m"] as const) {
        const input = document.createElement("input");
        input.className = "studio-input compact";
        input.type = "number";
        input.step = "0.001";
        input.disabled = field === "t" && i === 0;
        input.value = String(key[field]);
        input.setAttribute("aria-label", `Roller key ${i + 1} ${field === "t" ? "time (s)" : "travel (m)"}`);
        input.addEventListener("change", () => {
          const value = input.valueAsNumber;
          if (!Number.isFinite(value) || (field === "t" &&
            (value <= track[i - 1].t || value > doc.duration_s || value >= (track[i + 1]?.t ?? Infinity)))) {
            input.value = String(key[field]);
            this.callbacks.onToast("Use a number and keep times in order within the motion", "warn");
            return;
          }
          this.pushUndoSnapshot();
          key[field] = value;
          this.commitDraftUpdate({ recomputeAnchors: false });
        });
        grid.append(input);
      }
      const easing = document.createElement("select");
      easing.className = "studio-select compact";
      easing.setAttribute("aria-label", `Roller key ${i + 1} easing`);
      for (const mode of VALID_EASINGS) easing.add(new Option(mode.replace("_", " "), mode));
      easing.value = key.easing ?? "smooth";
      easing.disabled = i === 0;
      easing.addEventListener("change", () => {
        this.pushUndoSnapshot();
        key.easing = easing.value as EasingMode;
        this.commitDraftUpdate({ recomputeAnchors: false });
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "dof-reset";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove roller key ${i + 1}`);
      remove.disabled = !i || track.length <= 2;
      remove.addEventListener("click", () => commit(track.filter(k => k !== key)));
      grid.append(easing, remove);
    });
    card.append(grid);
  }

  private renderApparatusCards(): void {
    const doc = this.activeDraft;
    const host = this.apparatusListHostEl;
    if (!doc || !host) return;
    host.innerHTML = "";
    this.apparatusCardRefs = [];

    const list = doc.apparatus ?? [];
    if (list.length === 0) {
      const hint = document.createElement("div");
      hint.className = "pin-empty-hint";
      hint.textContent = "No apparatus yet. Add a bench, box, wall, bar, slant board, yoga block, or pole above.";
      host.appendChild(hint);
      return;
    }

    list.forEach((app, index) => {
      const card = document.createElement("div");
      card.className = "apparatus-card";

      const top = document.createElement("div");
      top.className = "apparatus-card-top";

      const idInp = document.createElement("input");
      idInp.type = "text";
      idInp.className = "studio-input compact mono apparatus-id-inp";
      idInp.value = app.id;
      idInp.title = "Unique apparatus ID (lowercase letters, digits, _ or -; cannot be 'floor')";
      idInp.addEventListener("change", () => {
        const curDoc = this.activeDraft;
        const item = curDoc?.apparatus?.[index];
        if (!curDoc || !item) return;
        const nextId = idInp.value.trim();
        if (!nextId || !APPARATUS_ID_RE.test(nextId) || nextId === "floor") {
          idInp.value = item.id;
          this.callbacks.onToast("Apparatus ID must match ^[a-z0-9_-]+$ and cannot be 'floor'", "warn");
          return;
        }
        if ((curDoc.apparatus ?? []).some((other, j) => j !== index && other.id === nextId)) {
          idInp.value = item.id;
          this.callbacks.onToast(`Duplicate apparatus ID '${nextId}'`, "warn");
          return;
        }
        if (nextId !== item.id) {
          this.pushUndoSnapshot();
          const oldId = item.id;
          item.id = nextId;
          renameApparatusReferences(curDoc, oldId, nextId);
          this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
        }
      });

      const inUseByBand = (doc: MotionDocument) => {
        if (doc.apparatus?.[index].kind !== "pole" || doc.apparatus.some((a, j) => j !== index && a.kind === "pole") ||
            !doc.accessories?.some(a => requiresBandPole(a.attach))) return false;
        this.callbacks.onToast("Change or remove the anchored band before removing its pole.", "warn");
        return true;
      };
      const kindSel = document.createElement("select");
      kindSel.setAttribute("aria-label", `Apparatus type for ${app.id}`);
      kindSel.className = "studio-select compact apparatus-kind-inp";
      for (const kind of APPARATUS_KINDS) {
        const opt = document.createElement("option");
        opt.value = kind;
        opt.textContent = kind === app.kind ? apparatusLabel(app) : APPARATUS_KIND_LABELS[kind];
        kindSel.appendChild(opt);
      }
      kindSel.value = app.kind;
      kindSel.addEventListener("change", () => {
        const curDoc = this.activeDraft;
        const item = curDoc?.apparatus?.[index];
        if (!curDoc || !item) return;
        const nextKind = kindSel.value as ApparatusKind;
        if (nextKind === item.kind) return;
        if (inUseByBand(curDoc)) {
          kindSel.value = item.kind;
          return;
        }
        this.pushUndoSnapshot();
        const defs = APPARATUS_NEW_DEFAULTS[nextKind];
        item.kind = nextKind;
        delete item.travel;
        delete item.travel_axis;
        delete item.look;
        item.size_m = [...defs.size_m] as [number, number, number];
        if (nextKind === "slant_board") {
          item.slope_deg = item.slope_deg ?? defs.slope_deg ?? 20;
        } else {
          delete item.slope_deg;
        }
        this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
      });

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "dof-reset";
      rmBtn.textContent = "×";
      rmBtn.title = `Remove ${app.id} (and prune referencing surface pins)`;
      rmBtn.setAttribute("aria-label", rmBtn.title);
      rmBtn.addEventListener("click", () => {
        const curDoc = this.activeDraft;
        const item = curDoc?.apparatus?.[index];
        if (!curDoc || !item || inUseByBand(curDoc)) return;
        this.pushUndoSnapshot();
        const removedId = item.id;
        const remaining = (curDoc.apparatus ?? []).filter((_, j) => j !== index);
        if (remaining.length > 0) curDoc.apparatus = remaining;
        else delete curDoc.apparatus;
        const pruned = pruneApparatusSurfacePins(curDoc, removedId);
        this.commitDraftUpdate({ recomputeAnchors: true, rebuildJoints: this.authoredOnly, seekToSelectedKf: true });
        if (pruned > 0) {
          this.callbacks.onToast(`Removed ${removedId} and cleared ${pruned} surface pin${pruned > 1 ? "s" : ""}`, "info");
        }
      });

      top.append(idInp, kindSel, rmBtn);

      const mkTripletRow = (
        labelText: string,
        axisLabels: [string, string, string],
        minVal: number,
        maxVal: number,
        stepVal: string,
        onAxisInput: (axisIdx: 0 | 1 | 2, parsed: number) => void
      ): [HTMLElement, [HTMLInputElement, HTMLInputElement, HTMLInputElement]] => {
        const row = document.createElement("div");
        row.className = "apparatus-field-row";
        const lbl = document.createElement("span");
        lbl.className = "apparatus-field-lbl";
        lbl.textContent = labelText;

        const grid = document.createElement("div");
        grid.className = "self-pin-offsets";
        const inputs: HTMLInputElement[] = [];
        ([0, 1, 2] as const).forEach((axIdx) => {
          const wrap = document.createElement("label");
          wrap.className = "self-pin-off-item";
          const ax = document.createElement("span");
          ax.textContent = axisLabels[axIdx];
          const inp = document.createElement("input");
          inp.type = "number";
          inp.className = "studio-input compact self-pin-off-inp";
          inp.min = String(minVal);
          inp.max = String(maxVal);
          inp.step = stepVal;
          inp.addEventListener("focus", () => this.beginDragEdit());
          inp.addEventListener("input", () => {
            const parsed = parseFloat(inp.value);
            if (!Number.isFinite(parsed)) return;
            onAxisInput(axIdx, Math.max(minVal, Math.min(maxVal, parsed)));
          });
          inp.addEventListener("change", () => this.commitDragEdit());
          wrap.append(ax, inp);
          grid.appendChild(wrap);
          inputs.push(inp);
        });
        row.append(lbl, grid);
        return [row, inputs as [HTMLInputElement, HTMLInputElement, HTMLInputElement]];
      };

      const pad = isKneePad(app);
      const [posRow, posInputs] = mkTripletRow("Pos", ["X", "Y", "Z"], -4, 4, pad ? "0.0001" : "0.01", (axIdx, val) => {
        const curDoc = this.activeDraft;
        const item = curDoc?.apparatus?.[index];
        if (!curDoc || !item) return;
        const defs = APPARATUS_SOLVER_DEFAULTS[item.kind];
        const basePos = item.position_m ?? defs.position_m;
        const nextPos: [number, number, number] = [basePos[0], basePos[1], basePos[2]];
        nextPos[axIdx] = roundNum(val, 4);
        item.position_m = nextPos;
        this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
      });

      const [sizeRow, sizeInputs] = mkTripletRow("Size", ["W", "D", "H"], pad ? 0.001 : 0.02, 5, pad ? "0.00001" : "0.01", (axIdx, val) => {
        const curDoc = this.activeDraft;
        const item = curDoc?.apparatus?.[index];
        if (!curDoc || !item) return;
        const defs = APPARATUS_SOLVER_DEFAULTS[item.kind];
        const baseSz = item.size_m ?? defs.size_m;
        const nextSz: [number, number, number] = [baseSz[0], baseSz[1], baseSz[2]];
        nextSz[axIdx] = roundNum(val, pad && axIdx === 2 ? 5 : 4);
        if (item.travel && item.kind === "stability_ball") nextSz.fill(nextSz[axIdx]);
        else if (item.travel && axIdx !== 0) nextSz[1] = nextSz[2] = nextSz[axIdx];
        item.size_m = nextSz;
        this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
      });

      const anglesRow = document.createElement("div");
      anglesRow.className = "apparatus-angles-row";

      const yawWrap = document.createElement("label");
      yawWrap.className = "self-pin-off-item";
      const yawLbl = document.createElement("span");
      yawLbl.textContent = "Yaw°";
      const yawInp = document.createElement("input");
      yawInp.type = "number";
      yawInp.className = "studio-input compact self-pin-off-inp";
      yawInp.min = "-180";
      yawInp.max = "180";
      yawInp.step = "1";
      yawInp.addEventListener("focus", () => this.beginDragEdit());
      yawInp.addEventListener("input", () => {
        const curDoc = this.activeDraft;
        const item = curDoc?.apparatus?.[index];
        if (!curDoc || !item) return;
        const parsed = parseFloat(yawInp.value);
        if (!Number.isFinite(parsed)) return;
        item.yaw_deg = roundNum(Math.max(-180, Math.min(180, parsed)), 1);
        this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
      });
      yawInp.addEventListener("change", () => this.commitDragEdit());
      yawWrap.append(yawLbl, yawInp);
      anglesRow.appendChild(yawWrap);

      let slopeInp: HTMLInputElement | null = null;
      if (app.kind === "slant_board") {
        const slopeWrap = document.createElement("label");
        slopeWrap.className = "self-pin-off-item";
        const slopeLbl = document.createElement("span");
        slopeLbl.textContent = "Slope°";
        slopeInp = document.createElement("input");
        slopeInp.type = "number";
        slopeInp.className = "studio-input compact self-pin-off-inp";
        slopeInp.min = "5";
        slopeInp.max = "85";
        slopeInp.step = "1";
        slopeInp.addEventListener("focus", () => this.beginDragEdit());
        slopeInp.addEventListener("input", () => {
          const curDoc = this.activeDraft;
          const item = curDoc?.apparatus?.[index];
          if (!curDoc || !item || !slopeInp) return;
          const parsed = parseFloat(slopeInp.value);
          if (!Number.isFinite(parsed)) return;
          item.slope_deg = roundNum(Math.max(5, Math.min(85, parsed)), 1);
          this.commitDraftUpdate({ recomputeAnchors: true, seekToSelectedKf: true });
        });
        slopeInp.addEventListener("change", () => this.commitDragEdit());
        slopeWrap.append(slopeLbl, slopeInp);
        anglesRow.appendChild(slopeWrap);
      }

      card.append(top, posRow, sizeRow, anglesRow);
      if (app.kind === "foam_roller" || app.kind === "stability_ball") this.renderRollerTravel(card, doc, app);
      host.appendChild(card);
      this.apparatusCardRefs.push({
        index,
        idInput: idInp,
        kindSelect: kindSel,
        posInputs,
        sizeInputs,
        yawInput: yawInp,
        slopeInput: slopeInp,
      });
    });
  }

  private syncApparatusSection(): void {
    const doc = this.activeDraft;
    if (!doc || !this.apparatusListHostEl) return;
    const list = doc.apparatus ?? [];
    const sig = JSON.stringify(list.map(a => [a.id, a.kind, a.look, a.travel?.length, a.travel_axis, a.travel && doc.duration_s]));
    if (sig !== this.apparatusSignature) {
      this.apparatusSignature = sig;
      this.renderApparatusCards();
    }
    for (const ref of this.apparatusCardRefs) {
      const app = list[ref.index];
      if (!app) continue;
      const defs = APPARATUS_SOLVER_DEFAULTS[app.kind];
      const pos = app.position_m ?? defs.position_m;
      const sz = app.size_m ?? defs.size_m;
      const pad = isKneePad(app);
      if (document.activeElement !== ref.idInput) ref.idInput.value = app.id;
      if (document.activeElement !== ref.kindSelect) ref.kindSelect.value = app.kind;
      for (let i = 0; i < 3; i++) {
        if (document.activeElement !== ref.posInputs[i]) {
          ref.posInputs[i].value = pad ? String(pos[i]) : roundNum(pos[i], 3).toFixed(2);
        }
        if (document.activeElement !== ref.sizeInputs[i]) {
          ref.sizeInputs[i].value = pad ? String(sz[i]) : roundNum(sz[i], 3).toFixed(2);
        }
      }
      if (document.activeElement !== ref.yawInput) {
        ref.yawInput.value = String(roundNum(app.yaw_deg ?? 0, 1));
      }
      if (ref.slopeInput && document.activeElement !== ref.slopeInput) {
        ref.slopeInput.value = String(roundNum(app.slope_deg ?? defs.slope_deg ?? 20, 1));
      }
    }
  }

  private renderAccessoryRows(): void {
    const doc = this.activeDraft;
    const host = this.accessoriesListHostEl;
    if (!doc || !host) return;
    host.innerHTML = "";

    const list = doc.accessories ?? [];
    if (list.length === 0) {
      const hint = document.createElement("div");
      hint.className = "pin-empty-hint";
      hint.textContent = "No accessories yet. Add a dumbbell, kettlebell, block, club, band, dowel, or cane.";
      host.appendChild(hint);
      return;
    }

    list.forEach((acc, index) => {
      const row = document.createElement("div");
      row.className = "accessory-row";

      const lbl = document.createElement("span");
      lbl.className = "dof-label accessory-kind-lbl";
      lbl.textContent = ACCESSORY_KIND_LABELS[acc.kind];

      const attSel = document.createElement("select");
      attSel.setAttribute("aria-label", `Attach ${lbl.textContent} to`);
      attSel.className = "studio-select compact accessory-attach-select";
      for (const att of ACCESSORY_VALID_ATTACHES[acc.kind]) {
        const opt = document.createElement("option");
        opt.value = att;
        opt.textContent = ACCESSORY_ATTACH_LABELS[att];
        attSel.appendChild(opt);
      }
      // One dumbbell shared by both hands is a hold on the same attachment.
      if (acc.kind === "dumbbell") attSel.add(new Option("Both Hands (One, by the Ends)", ENDS_HOLD));
      attSel.value = heldByEnds(acc) ? ENDS_HOLD : acc.attach;
      attSel.addEventListener("change", () => {
        const curDoc = this.activeDraft;
        const item = curDoc?.accessories?.[index];
        if (!curDoc || !item) return;
        const ends = attSel.value === ENDS_HOLD;
        const nextAttach = ends ? "both_hands" : attSel.value as AccessoryAttach;
        const revert = () => { attSel.value = heldByEnds(item) ? ENDS_HOLD : item.attach; };
        if (nextAttach === item.attach && ends === heldByEnds(item)) return;
        if (requiresBandPole(nextAttach) && !curDoc.apparatus?.some(a => a.kind === "pole")) {
          revert();
          this.callbacks.onToast("Add a pole under Apparatus for the band anchor first.", "warn");
          return;
        }
        if ((curDoc.accessories ?? []).some((other, j) => j !== index && other.kind === item.kind && other.attach === nextAttach)) {
          revert();
          this.callbacks.onToast(`${ACCESSORY_KIND_LABELS[item.kind]} (${nextAttach}) is already added`, "warn");
          return;
        }
        this.pushUndoSnapshot();
        if (nextAttach !== item.attach) for (const key of item.tip_track ?? []) key.position_m[0] *= -1;
        item.attach = nextAttach;
        if (ends) item.hold = "ends";
        else delete item.hold;
        this.commitDraftUpdate({ recomputeAnchors: false, seekToSelectedKf: true });
      });

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "dof-reset";
      rmBtn.textContent = "×";
      rmBtn.title = `Remove ${ACCESSORY_KIND_LABELS[acc.kind]}`;
      rmBtn.setAttribute("aria-label", rmBtn.title);
      rmBtn.addEventListener("click", () => {
        const curDoc = this.activeDraft;
        if (!curDoc?.accessories) return;
        this.pushUndoSnapshot();
        const remaining = curDoc.accessories.filter((_, j) => j !== index);
        if (remaining.length > 0) curDoc.accessories = remaining;
        else delete curDoc.accessories;
        this.commitDraftUpdate({
          recomputeAnchors: false,
          rebuildJoints: this.authoredOnly,
          seekToSelectedKf: true,
        });
      });

      row.append(lbl, attSel);
      // Accessories span the whole motion. Mirror them independently of Flip Pose.
      const mirrored = mirrorSideSuffix(acc.attach);
      if (mirrored !== acc.attach) {
        const flip = document.createElement("button");
        flip.type = "button";
        flip.className = "dof-reset";
        flip.textContent = "↔";
        flip.title = `Mirror ${lbl.textContent} attachment for the whole motion`;
        flip.setAttribute("aria-label", flip.title);
        flip.addEventListener("click", () => {
          attSel.value = mirrored;
          attSel.dispatchEvent(new Event("change"));
        });
        row.appendChild(flip);
      }
      row.appendChild(rmBtn);
      host.appendChild(row);
    });
  }

  private syncAccessoriesSection(): void {
    const doc = this.activeDraft;
    if (!doc || !this.accessoriesListHostEl) return;
    const list = doc.accessories ?? [];
    const sig = list.length === 0 ? "none" : list.map((a) => `${a.kind}:${a.attach}:${a.hold ?? ""}`).join("|");
    if (sig !== this.accessoriesSignature) {
      this.accessoriesSignature = sig;
      this.renderAccessoryRows();
    }
  }

  private mutateSurfacePin(
    eff: SurfacePinEffector,
    patch: (Partial<SurfacePinSpec> & { clearContact?: boolean; clearOffset?: boolean }) | null,
    options: { pushUndo?: boolean; recomputeAnchors?: boolean; isAdd?: boolean } = {}
  ): void {
    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    if (!doc || !kf) return;
    if (options.pushUndo ?? true) this.pushUndoSnapshot();
    materializeKeyframeSurfacePins(doc);
    const list = new Map<SurfacePinEffector, SurfacePinSpec>();
    for (const sp of kf.surface_pins ?? []) {
      const cloned = cloneSurfacePins([sp])?.[0];
      if (cloned) list.set(sp.effector, cloned);
    }

    const applySingle = (
      e: SurfacePinEffector,
      p: (Partial<SurfacePinSpec> & { clearContact?: boolean; clearOffset?: boolean }) | null
    ) => {
      if (!p) {
        list.delete(e);
        return;
      }
      const prev = list.get(e);
      const surface = p.surface ?? prev?.surface;
      if (!surface) return;
      if (isLeftLegPin(e)) {
        for (const leg of LEFT_LEG_PINS) {
          if (leg !== e) list.delete(leg as SurfacePinEffector);
        }
      } else if (isRightLegPin(e)) {
        for (const leg of RIGHT_LEG_PINS) {
          if (leg !== e) list.delete(leg as SurfacePinEffector);
        }
      }
      const nextPin: SurfacePinSpec = {
        effector: e,
        surface,
      };
      const nextContact = p.clearContact ? undefined : (p.contact ?? prev?.contact);
      if (nextContact !== undefined) nextPin.contact = nextContact;
      if (!p.clearOffset) {
        const nextOff = p.offset_m ?? prev?.offset_m;
        if (nextOff !== undefined) {
          nextPin.offset_m = [nextOff[0], nextOff[1], nextOff[2]];
        }
      }
      const nextWeight = p.weight ?? prev?.weight;
      if (nextWeight !== undefined) nextPin.weight = nextWeight;
      list.set(e, nextPin);
      clearConflictingPinsForSurface(doc, this.selectedKfIndex, e);
    };

    applySingle(eff, patch);
    if (this.symmetryLock && eff !== "sit_bones") {
      const mirEff = mirrorSideSuffix(eff) as SurfacePinEffector;
      if (patch === null) {
        applySingle(mirEff, null);
      } else if (options.isAdd || list.has(mirEff)) {
        const mirPatch: Partial<SurfacePinSpec> & { clearContact?: boolean; clearOffset?: boolean } = {
          ...(patch.surface !== undefined ? { surface: patch.surface } : {}),
          ...(patch.clearContact ? { clearContact: true } : patch.contact !== undefined ? { contact: patch.contact } : {}),
          ...(patch.weight !== undefined ? { weight: patch.weight } : {}),
          ...(patch.clearOffset
            ? { clearOffset: true }
            : patch.offset_m !== undefined
              ? { offset_m: [-patch.offset_m[0], patch.offset_m[1], patch.offset_m[2]] }
              : {}),
        };
        applySingle(mirEff, mirPatch);
      }
    }

    kf.surface_pins = normalizeSurfacePins(list.values());
    this.commitDraftUpdate({
      recomputeAnchors: options.recomputeAnchors ?? true,
      rebuildJoints: this.authoredOnly,
      seekToSelectedKf: true,
    });
  }

  private renderSurfacePinsList(): void {
    const doc = this.activeDraft;
    const host = this.surfacePinsListHostEl;
    if (!doc || !host) return;
    host.innerHTML = "";
    this.surfacePinRowRefs = [];

    const apparatuses = (doc.apparatus ?? []).filter(a => !a.travel);
    if (apparatuses.length === 0) {
      const hint = document.createElement("div");
      hint.className = "pin-empty-hint";
      hint.textContent = "Add fixed equipment above to pin limbs to props.";
      host.appendChild(hint);
      return;
    }

    const activePins = normalizeSurfacePins(resolveKeyframeSurfacePins(doc, this.selectedKfIndex));
    const activeMap = new Map<SurfacePinEffector, SurfacePinSpec>(activePins.map((p) => [p.effector, p]));

    for (const sp of activePins) {
      const row = document.createElement("div");
      row.className = "self-pin-row active surface-pin-row";

      const top = document.createElement("div");
      top.className = "self-pin-top";

      const lbl = document.createElement("span");
      lbl.className = "dof-label self-pin-lbl";
      lbl.textContent = SURFACE_PIN_EFFECTOR_LABELS[sp.effector];

      const surfSel = document.createElement("select");
      surfSel.setAttribute("aria-label", `${lbl.textContent} surface`);
      surfSel.className = "studio-select compact self-pin-select";
      for (const app of apparatuses) {
        const opt = document.createElement("option");
        opt.value = app.id;
        opt.textContent = `${app.id} (${apparatusLabel(app)})`;
        surfSel.appendChild(opt);
      }

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "dof-reset";
      clearBtn.textContent = "×";
      clearBtn.title = `Remove surface pin for ${SURFACE_PIN_EFFECTOR_LABELS[sp.effector]}`;
      clearBtn.setAttribute("aria-label", clearBtn.title);

      const subEl = document.createElement("div");
      subEl.className = "self-pin-sub";

      const modeRow = document.createElement("div");
      modeRow.className = "self-pin-mode-row";
      const contactSel = document.createElement("select");
      contactSel.setAttribute("aria-label", `${lbl.textContent} contact`);
      contactSel.className = "studio-select compact";
      const autoOpt = document.createElement("option");
      autoOpt.value = "";
      autoOpt.textContent = "Auto";
      contactSel.appendChild(autoOpt);
      const validContacts = [...SURFACE_PIN_CONTACTS_FOR_EFFECTOR[sp.effector]];
      if (sp.contact && !validContacts.includes(sp.contact)) validContacts.push(sp.contact);
      for (const c of validContacts) {
        const opt = document.createElement("option");
        opt.value = c;
        opt.textContent = SURFACE_PIN_CONTACT_LABELS[c];
        contactSel.appendChild(opt);
      }

      const wSlider = document.createElement("input");
      wSlider.type = "range";
      wSlider.className = "dof-slider self-pin-weight";
      wSlider.min = "0";
      wSlider.max = "1";
      wSlider.step = "0.05";
      wSlider.value = String(sp.weight ?? 1.0);
      wSlider.setAttribute("aria-label", `${lbl.textContent} surface pin weight`);

      const wValEl = document.createElement("span");
      wValEl.className = "dof-val";
      wValEl.textContent = (sp.weight ?? 1.0).toFixed(2);
      modeRow.append(contactSel, wSlider, wValEl);

      const offToggleRow = document.createElement("div");
      offToggleRow.className = "surface-pin-offset-toggle";
      const offToggleLbl = document.createElement("label");
      offToggleLbl.className = "surface-pin-offset-label";
      const customOffCheck = document.createElement("input");
      customOffCheck.type = "checkbox";
      const customOffText = document.createElement("span");
      customOffText.textContent = "Custom Offset (m)";
      offToggleLbl.append(customOffCheck, customOffText);
      const offHintEl = document.createElement("span");
      offHintEl.className = "surface-pin-hint";
      offToggleRow.append(offToggleLbl, offHintEl);

      const offRow = document.createElement("div");
      offRow.className = "self-pin-offsets";
      const offInputs: HTMLInputElement[] = [];
      for (const axisLbl of ["X", "Y", "Z"]) {
        const wrap = document.createElement("label");
        wrap.className = "self-pin-off-item";
        const ax = document.createElement("span");
        ax.textContent = axisLbl;
        const inp = document.createElement("input");
        inp.type = "number";
        inp.className = "studio-input compact self-pin-off-inp";
        inp.min = "-2.5";
        inp.max = "2.5";
        inp.step = "0.01";
        wrap.append(ax, inp);
        offRow.appendChild(wrap);
        offInputs.push(inp);
      }
      subEl.append(modeRow, offToggleRow, offRow);

      surfSel.addEventListener("change", () => {
        this.mutateSurfacePin(sp.effector, { surface: surfSel.value });
      });
      clearBtn.addEventListener("click", () => {
        this.mutateSurfacePin(sp.effector, null);
      });
      contactSel.addEventListener("change", () => {
        if (!contactSel.value) {
          this.mutateSurfacePin(sp.effector, { clearContact: true });
        } else {
          this.mutateSurfacePin(sp.effector, { contact: contactSel.value as SurfacePinContact });
        }
      });
      wSlider.addEventListener("input", () => {
        this.beginDragEdit();
        this.mutateSurfacePin(
          sp.effector,
          { weight: parseFloat(wSlider.value) },
          { pushUndo: false, recomputeAnchors: false }
        );
      });
      wSlider.addEventListener("change", () => this.commitDragEdit());
      customOffCheck.addEventListener("change", () => {
        if (customOffCheck.checked) {
          this.mutateSurfacePin(sp.effector, { offset_m: [0, 0, 0] });
        } else {
          this.mutateSurfacePin(sp.effector, { clearOffset: true });
        }
      });
      for (const axIdx of [0, 1, 2] as const) {
        const inp = offInputs[axIdx];
        inp.addEventListener("focus", () => this.beginDragEdit());
        inp.addEventListener("input", () => {
          const curDoc = this.activeDraft;
          if (!curDoc) return;
          const parsed = parseFloat(inp.value);
          if (!Number.isFinite(parsed)) return;
          const curPin = resolveKeyframeSurfacePins(curDoc, this.selectedKfIndex).find(
            (p) => p.effector === sp.effector
          );
          const baseOff = curPin?.offset_m ?? [0, 0, 0];
          const nextOff: [number, number, number] = [baseOff[0], baseOff[1], baseOff[2]];
          nextOff[axIdx] = roundNum(Math.max(-2.5, Math.min(2.5, parsed)), 4);
          this.mutateSurfacePin(sp.effector, { offset_m: nextOff }, { pushUndo: false, recomputeAnchors: true });
        });
        inp.addEventListener("change", () => this.commitDragEdit());
      }

      top.append(lbl, surfSel, clearBtn);
      row.append(top, subEl);
      host.appendChild(row);
      this.surfacePinRowRefs.push({
        effector: sp.effector,
        rowEl: row,
        surfaceSelect: surfSel,
        contactSelect: contactSel,
        weightSlider: wSlider,
        weightValEl: wValEl,
        customOffsetCheck: customOffCheck,
        offsetHintEl: offHintEl,
        offsetRowEl: offRow,
        offsetInputs: offInputs as [HTMLInputElement, HTMLInputElement, HTMLInputElement],
      });
    }

    const unpinned = SURFACE_PIN_EFFECTORS.filter((eff) => !activeMap.has(eff));
    if (unpinned.length > 0) {
      const addRow = document.createElement("div");
      addRow.className = "surface-pin-add-row";

      const effSel = document.createElement("select");
      effSel.setAttribute("aria-label", "Body area to pin");
      effSel.className = "studio-select compact surface-pin-eff-select";
      for (const eff of unpinned) {
        const opt = document.createElement("option");
        opt.value = eff;
        opt.textContent = SURFACE_PIN_EFFECTOR_LABELS[eff];
        effSel.appendChild(opt);
      }

      const appSel = document.createElement("select");
      appSel.setAttribute("aria-label", "Apparatus to pin to");
      appSel.className = "studio-select compact surface-pin-app-select";
      for (const app of apparatuses) {
        const opt = document.createElement("option");
        opt.value = app.id;
        opt.textContent = app.id;
        appSel.appendChild(opt);
      }

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn-apply-pins";
      addBtn.textContent = "+ Pin";
      addBtn.title = "Pin selected effector to selected apparatus on this keyframe";
      addBtn.addEventListener("click", () => {
        this.mutateSurfacePin(effSel.value as SurfacePinEffector, { surface: appSel.value }, { isAdd: true });
      });

      addRow.append(effSel, appSel, addBtn);
      host.appendChild(addRow);
    }
  }

  private syncSurfacePinsSection(): void {
    const doc = this.activeDraft;
    if (!doc || !this.surfacePinsListHostEl) return;
    const parts = (doc.apparatus ?? []).filter(a => !a.travel).map(a => `${a.id} ${apparatusLabel(a)}`).join(",");
    const activePins = normalizeSurfacePins(resolveKeyframeSurfacePins(doc, this.selectedKfIndex));
    const sig = `${parts}::${activePins.map((p) => p.effector).join(",")}`;
    if (sig !== this.surfacePinsSignature) {
      this.surfacePinsSignature = sig;
      this.renderSurfacePinsList();
    }
    const byEff = new Map<SurfacePinEffector, SurfacePinSpec>(activePins.map((p) => [p.effector, p]));
    for (const ref of this.surfacePinRowRefs) {
      const sp = byEff.get(ref.effector);
      if (!sp) continue;
      if (document.activeElement !== ref.surfaceSelect) ref.surfaceSelect.value = sp.surface;
      if (document.activeElement !== ref.contactSelect) ref.contactSelect.value = sp.contact ?? "";
      const w = sp.weight ?? 1.0;
      ref.weightSlider.value = String(w);
      ref.weightValEl.textContent = w.toFixed(2);
      const hasOff = sp.offset_m !== undefined;
      ref.customOffsetCheck.checked = hasOff;
      ref.offsetHintEl.textContent = hasOff ? "Local [X, Y, Z]" : "Auto-project / glide";
      ref.offsetRowEl.hidden = !hasOff;
      if (hasOff && sp.offset_m) {
        for (let i = 0; i < 3; i++) {
          if (document.activeElement !== ref.offsetInputs[i]) {
            ref.offsetInputs[i].value = roundNum(sp.offset_m[i], 3).toFixed(3);
          }
        }
      }
    }
  }

  private syncAsymmetryHint(): void {
    const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
    if (!kf || !this.symmetryLock) {
      this.asymHintEl.hidden = true;
      return;
    }
    let hasAsym = false;
    for (const [k, v] of Object.entries(kf.dofs)) {
      if (k.endsWith("_L")) {
        const rk = `${k.slice(0, -2)}_R`;
        if (!(rk in kf.dofs) || Math.abs(v - kf.dofs[rk]) > 0.05) {
          hasAsym = true;
          break;
        }
      } else if (k.endsWith("_R")) {
        const lk = `${k.slice(0, -2)}_L`;
        if (!(lk in kf.dofs)) {
          hasAsym = true;
          break;
        }
      }
    }
    this.asymHintEl.hidden = !hasAsym;
    this.asymHintEl.title =
      "This keyframe contains L/R differences; uncheck L/R Symmetry to edit left and right independently";
  }

  private buildMusclesPane(): void {
    const pane = this.musclesPaneEl;
    pane.innerHTML = "";

    const toolbar = document.createElement("div");
    toolbar.className = "muscle-painter-toolbar";

    const hint = document.createElement("span");
    hint.className = "painter-hint";
    hint.textContent = "Click to cycle: Off → Primary → Secondary";

    const btns = document.createElement("div");
    btns.className = "painter-btn-row";

    const btnApplyAll = document.createElement("button");
    btnApplyAll.type = "button";
    btnApplyAll.className = "btn btn-sm";
    btnApplyAll.textContent = "Apply to Whole Motion";
    btnApplyAll.addEventListener("click", () => {
      if (!this.activeDraft) return;
      const srcKf = this.activeDraft.keyframes[this.selectedKfIndex];
      if (!srcKf) return;
      const base = srcKf.active_muscles ?? this.activeDraft.muscles ?? { primary: [], secondary: [] };
      this.pushUndoSnapshot();
      const copied: MuscleActivation = {
        primary: [...base.primary],
        secondary: [...base.secondary],
      };
      this.activeDraft.muscles = { primary: [...copied.primary], secondary: [...copied.secondary] };
      for (const kf of this.activeDraft.keyframes) {
        kf.active_muscles = { primary: [...copied.primary], secondary: [...copied.secondary] };
      }
      this.commitDraftUpdate({ recomputeAnchors: false });
      this.callbacks.onToast("Applied active muscles to all keyframes", "info");
    });

    const btnClear = document.createElement("button");
    btnClear.type = "button";
    btnClear.className = "btn btn-sm btn-danger-subtle";
    btnClear.textContent = "Clear Phase";
    btnClear.addEventListener("click", () => {
      const kf = this.activeDraft?.keyframes[this.selectedKfIndex];
      if (!kf) return;
      this.pushUndoSnapshot();
      kf.active_muscles = { primary: [], secondary: [] };
      this.commitDraftUpdate({ recomputeAnchors: false });
    });

    btns.append(btnApplyAll, btnClear);
    toolbar.append(hint, btns);

    const listEl = document.createElement("div");
    listEl.className = "muscle-painter-list";

    const zones = this.schema.muscle_zones;
    const validIds = new Set(zones.map((z) => z.id));
    const groups = getOrderedMuscleGroups(zones);
    const byGroup = new Map<string, MuscleZoneSpec[]>();
    for (const g of groups) byGroup.set(g, []);
    for (const z of zones) byGroup.get(z.group ?? "Other")?.push(z);

    for (const groupName of groups) {
      const groupWrap = document.createElement("div");
      groupWrap.className = "muscle-group";

      const hdr = document.createElement("div");
      hdr.className = "muscle-group-header static";
      const titleEl = document.createElement("span");
      titleEl.className = "group-title";
      titleEl.textContent = groupName;
      hdr.appendChild(titleEl);

      const itemsEl = document.createElement("div");
      itemsEl.className = "muscle-group-items";

      for (const mz of byGroup.get(groupName) ?? []) {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "muscle-row";

        const lbl = document.createElement("span");
        lbl.className = "muscle-label";
        lbl.textContent = mz.label;

        const badge = document.createElement("span");
        badge.className = "muscle-badge";

        row.append(lbl, badge);
        row.addEventListener("click", () => this.cycleMuscleZone(mz.id, validIds));
        this.muscleRowEls.set(mz.id, row);
        itemsEl.appendChild(row);
      }

      groupWrap.append(hdr, itemsEl);
      listEl.appendChild(groupWrap);
    }

    pane.append(toolbar, listEl);
  }

  private cycleMuscleZone(id: string, validIds: Set<string>): void {
    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    if (!doc || !kf) return;

    this.pushUndoSnapshot();
    const cur = kf.active_muscles ?? doc.muscles ?? { primary: [], secondary: [] };
    const prim = new Set(cur.primary);
    const sec = new Set(cur.secondary);

    const nextState: "primary" | "secondary" | "off" = prim.has(id)
      ? "secondary"
      : sec.has(id)
        ? "off"
        : "primary";

    const targetIds = [id];
    if (this.symmetryLock && (id.endsWith("_L") || id.endsWith("_R"))) {
      const mirror = id.endsWith("_L") ? `${id.slice(0, -2)}_R` : `${id.slice(0, -2)}_L`;
      if (validIds.has(mirror)) targetIds.push(mirror);
    }

    for (const tid of targetIds) {
      prim.delete(tid);
      sec.delete(tid);
      if (nextState === "primary") prim.add(tid);
      else if (nextState === "secondary") sec.add(tid);
    }

    kf.active_muscles = { primary: Array.from(prim), secondary: Array.from(sec) };
    this.commitDraftUpdate({ recomputeAnchors: false });
  }

  private syncMusclePainterRows(): void {
    const doc = this.activeDraft;
    const kf = doc?.keyframes[this.selectedKfIndex];
    if (!doc || !kf) return;
    const active = kf.active_muscles ?? doc.muscles ?? { primary: [], secondary: [] };
    const pSet = new Set(active.primary);
    const sSet = new Set(active.secondary);

    this.tabMusclesCountEl.textContent = String(pSet.size + sSet.size);

    for (const [id, row] of this.muscleRowEls.entries()) {
      const isP = pSet.has(id);
      const isS = !isP && sSet.has(id);
      row.classList.toggle("primary", isP);
      row.classList.toggle("secondary", isS);
      const badge = row.querySelector(".muscle-badge");
      if (badge) badge.textContent = isP ? "Primary" : isS ? "Secondary" : "";
    }
  }

  private renderDiagnostics(diag: PoseDiagnostics | null): void {
    const bar = this.diagBarEl;
    bar.innerHTML = "";
    if (!diag) return;

    const gc = this.activeDraft?.ground_contact ?? "both_feet";
    const addPill = (text: string, tone: "ok" | "warn" | "danger", title = "") => {
      const pill = document.createElement("span");
      pill.className = `diag-pill ${tone}`;
      pill.textContent = text;
      if (title) pill.title = title;
      bar.appendChild(pill);
    };

    const floorMm = diag.minFloorZ * 1000;
    const floorTone = Math.abs(floorMm) <= 5 ? "ok" : Math.abs(floorMm) <= 20 ? "warn" : "danger";
    addPill(`Floor Z: ${floorMm >= 0 ? "+" : ""}${floorMm.toFixed(1)}mm`, floorTone, "Lowest foot/hand/body vertex above floor (mm)");

    if (gc === "hands_and_feet") {
      const handMm = diag.handDriftM * 1000;
      addPill(`Hand Lock: ${handMm.toFixed(1)}mm`, handMm <= 1.5 ? "ok" : handMm <= 6 ? "warn" : "danger");
      const footMm = diag.footDriftM * 1000;
      addPill(`Foot Lock: ${footMm.toFixed(1)}mm`, footMm <= 2 ? "ok" : footMm <= 8 ? "warn" : "danger");
      const faMax = Math.max(diag.forearmTiltDeg.L, diag.forearmTiltDeg.R);
      addPill(
        `Forearm: ${Math.round(diag.forearmTiltDeg.L)}°/${Math.round(diag.forearmTiltDeg.R)}°`,
        faMax <= 18 ? "ok" : faMax <= 28 ? "warn" : "danger",
        "Forearm tilt from vertical (L / R)"
      );
    } else if (gc === "both_feet" || gc === "left_foot" || gc === "right_foot") {
      const footMm = diag.footDriftM * 1000;
      addPill(`Foot Lock: ${footMm.toFixed(1)}mm`, footMm <= 2 ? "ok" : footMm <= 8 ? "warn" : "danger");
    }

    const maxStretch = Math.max(diag.legStretch.L, diag.legStretch.R, diag.armStretch.L, diag.armStretch.R);
    if (maxStretch >= 0.994) {
      addPill("IK Clamped", "danger", `Limb stretch reached ${(maxStretch * 100).toFixed(1)}%`);
    } else if (maxStretch >= 0.97) {
      addPill(`Stretch ${(maxStretch * 100).toFixed(0)}%`, "warn", "IK limb near full extension");
    } else {
      addPill("Stretch OK", "ok");
    }

    if (diag.selfPinActive) {
      const spMm = (diag.selfPinErrorM ?? 0) * 1000;
      const spTone = spMm <= 15 ? "ok" : spMm <= 40 ? "warn" : "danger";
      addPill(`Self Pin: ${spMm.toFixed(1)}mm`, spTone, "Max active self-pin contact residual (mm)");
    }

    if (diag.surfacePinActive) {
      const sfMm = (diag.surfacePinErrorM ?? 0) * 1000;
      const sfTone = sfMm <= 10 ? "ok" : sfMm <= 25 ? "warn" : "danger";
      addPill(`Surface Pin: ${sfMm.toFixed(1)}mm`, sfTone, "Max active apparatus surface-pin residual (mm)");
    }

    if (diag.clampedDofs.length > 0) {
      addPill(
        `ROM Clamped (${diag.clampedDofs.length})`,
        "warn",
        `Clamped DOFs: ${diag.clampedDofs.join(", ")}`
      );
    }
  }

  private updateHistoryButtons(): void {
    this.btnUndo.disabled = this.undoStack.length === 0;
    this.btnRedo.disabled = this.redoStack.length === 0;
    this.btnReset.disabled = !this.activeDraft || !this.baselineDraft || !this.isDirty(this.activeDraft.id);
    this.syncSaveButtons();
  }

  private async probeDevApi(): Promise<void> {
    try {
      const res = await fetch("/api/studio/capabilities");
      const ctype = res.headers.get("content-type") ?? "";
      if (!res.ok || !ctype.includes("application/json")) return;
      const data = (await res.json()) as {
        devApi?: boolean;
        hasBaseRig?: boolean;
      };
      if (data.devApi) {
        this.devApiAvailable = true;
        this.hasBaseRig = Boolean(data.hasBaseRig);
        this.syncSaveButtons();
      }
    } catch {
      // Static build / embedded host has no local Vite middleware
    }
  }

  private syncSaveButtons(): void {
    if (!this.devApiAvailable) {
      this.btnSaveDraft.disabled = true;
      this.btnSaveBake.disabled = true;
      this.btnSaveDraft.textContent = "Save Draft";
      this.btnSaveBake.textContent = "Save & Bake";
      this.btnExportJson.classList.add("primary");
      this.btnSaveBake.classList.remove("primary");
      return;
    }

    const noDraft = !this.activeDraft;
    const busy = this.busyAction !== null;
    this.btnExportJson.classList.remove("primary");
    this.btnSaveBake.classList.add("primary");
    this.btnSaveDraft.textContent = this.busyAction === "save" ? "Saving…" : "Save Draft";
    this.btnSaveBake.textContent = this.busyAction === "bake" ? "Baking…" : "Save & Bake";
    this.btnSaveDraft.disabled = noDraft || busy;
    this.btnSaveBake.disabled = noDraft || busy || !this.hasBaseRig;
    this.btnSaveDraft.title = "Validate and save motions/<id>.json (Cmd/Ctrl+S)";
    this.btnSaveBake.title = this.hasBaseRig
      ? "Save JSON and single-clip bake .glb via Blender (~1s)"
      : "Missing dist/base-figure.blend — run 'make build-rig' first";
  }

  public async saveDraft(): Promise<boolean> {
    if (!this.activeDraft || !this.devApiAvailable || this.busyAction !== null) {
      return false;
    }
    const id = this.activeDraft.id;
    if (!SLUG_RE.test(id)) {
      this.callbacks.onToast("Slug ID must match ^[a-z0-9-]+$", "error");
      return false;
    }

    this.busyAction = "save";
    this.syncSaveButtons();
    try {
      const payload = serializeMotionDocument(this.activeDraft);
      const res = await fetch(`/api/motions/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        errors?: string[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        if (Array.isArray(data.errors) && data.errors.length > 0) {
          console.error("Save validation failed:", data.errors);
        }
        const msg = data.errors?.[0] ?? data.error ?? `HTTP ${res.status}`;
        this.callbacks.onToast(`Save failed: ${msg}`, "error");
        return false;
      }

      this.baselineDraft = cloneMotionDocument(this.activeDraft);
      this.saveToCache();
      this.updateHistoryButtons();
      this.callbacks.onDraftChanged(this.activeDraft, false);
      this.callbacks.onToast(`Saved motions/${id}.json`, "info");
      return true;
    } catch (err) {
      this.callbacks.onToast(`Save error: ${String(err)}`, "error");
      return false;
    } finally {
      this.busyAction = null;
      this.syncSaveButtons();
    }
  }

  public async saveAndBake(): Promise<boolean> {
    if (!this.activeDraft || !this.devApiAvailable || this.busyAction !== null) {
      return false;
    }
    const id = this.activeDraft.id;
    const saved = await this.saveDraft();
    if (!saved) return false;

    this.busyAction = "bake";
    this.syncSaveButtons();
    try {
      const res = await fetch(`/api/motions/${encodeURIComponent(id)}/bake`, {
        method: "POST",
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        durationMs?: number;
        entry?: MotionEntry | null;
        error?: string;
        log?: string;
      };
      if (!res.ok || !data.ok || !data.entry) {
        if (data.log) console.error("Blender bake log:\n", data.log);
        const msg = data.error ?? `HTTP ${res.status}`;
        this.callbacks.onToast(`Bake failed: ${msg}`, "error");
        return false;
      }

      this.callbacks.onMotionBaked?.(data.entry);
      const secs = ((data.durationMs ?? 0) / 1000).toFixed(2);
      this.callbacks.onToast(`Baked ${id}.glb in ${secs}s`, "info");
      return true;
    } catch (err) {
      this.callbacks.onToast(`Bake error: ${String(err)}`, "error");
      return false;
    } finally {
      this.busyAction = null;
      this.syncSaveButtons();
    }
  }

  private syncAllUi(rebuildJoints: boolean): void {
    this.syncMetadataFields();
    this.renderKeyframeHandles();
    this.syncTimelineInputs();
    if (rebuildJoints) {
      this.renderJointAccordions();
    } else {
      this.syncJointRowValues();
    }
    this.syncMusclePainterRows();
    this.renderDiagnostics(this.viewer.getDiagnostics());
    this.updateHistoryButtons();
  }

  private downloadJson(): void {
    if (!this.activeDraft) return;
    const json = serializeMotionDocument(this.activeDraft);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${this.activeDraft.id}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    this.callbacks.onToast(`Exported ${this.activeDraft.id}.json`, "info");
  }

  private async copyJson(): Promise<void> {
    if (!this.activeDraft) return;
    const json = serializeMotionDocument(this.activeDraft);
    try {
      await navigator.clipboard.writeText(json);
      this.callbacks.onToast(`Copied ${this.activeDraft.id}.json to clipboard`, "info");
    } catch {
      this.downloadJson();
    }
  }
}
