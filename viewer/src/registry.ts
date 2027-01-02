export type CameraPreset =
  | "three_quarter"
  | "front"
  | "side_right"
  | "side_left"
  | "back"
  | "top";

export const CAMERA_PRESET_IDS: readonly CameraPreset[] = [
  "three_quarter",
  "front",
  "side_right",
  "side_left",
  "back",
  "top",
] as const;

export type MotionCategory =
  | "strength"
  | "cars"
  | "pails_rails"
  | "mobility"
  | "locomotion"
  | "articulation";

export const MOTION_CATEGORIES: readonly MotionCategory[] = [
  "strength",
  "cars",
  "pails_rails",
  "mobility",
  "locomotion",
  "articulation",
] as const;

export type MotionDifficulty = "foundational" | "intermediate" | "advanced";

export const MOTION_DIFFICULTIES: readonly MotionDifficulty[] = [
  "foundational",
  "intermediate",
  "advanced",
] as const;

export const MOTION_PROPS = ["none", "barbell", "trx", "landmine"] as const;
export type MotionProp = typeof MOTION_PROPS[number];

export type GroundContactMode =
  | "none"
  | "both_feet"
  | "left_foot"
  | "right_foot"
  | "floor"
  | "hands_and_feet";

const GROUND_CONTACT_MODES: readonly GroundContactMode[] = [
  "none",
  "both_feet",
  "left_foot",
  "right_foot",
  "floor",
  "hands_and_feet",
] as const;

export type FloorPinId =
  | "sit_bones"
  | "foot_L"
  | "foot_R"
  | "heel_L"
  | "heel_R"
  | "shin_L"
  | "shin_R"
  | "hand_L"
  | "hand_R";

export type ApparatusKind = "bench" | "box" | "wall" | "bar" | "slant_board" | "yoga_block" | "pole" | "stability_ball" | "balance_dome" | "balance_platform" | "foam_roller";

export type AccessoryKind =
  | "dumbbell"
  | "kettlebell"
  | "yoga_block"
  | "indian_club"
  | "thigh_band"
  | "dowel"
  | "sandbag"
  | "sled"
  | "cane"
  | "stability_ball"
  | "ankle_weight"
  | "slider"
  | "resistance_band";

export type AccessoryAttach =
  | "hand_L"
  | "hand_R"
  | "both_hands"
  | "between_hands"
  | "between_knees"
  | "thighs"
  | "hip_L"
  | "hip_R"
  | "pelvis"
  | "foot_R"
  | "foot_L"
  | "both_feet"
  | "between_toes"
  | "toe_R"
  | "toe_L"
  | "heel_R"
  | "heel_L"
  | "both_heels"
  | "ankle_R"
  | "ankle_L"
  | "wrist_to_pole_R"
  | "wrist_to_pole_L"
  | "foot_over_shoulder_R"
  | "foot_over_shoulder_L"
  | "ankle_to_pole_R"
  | "ankle_to_pole_L"
  | "ankle_glide_to_pole_R"
  | "ankle_glide_to_pole_L"
  | "forefoot_to_pole_R"
  | "forefoot_to_pole_L"
  | "forefoot_to_hands_R"
  | "forefoot_to_hands_L"
  | "between_forefeet"
  | "behind_shins"
  | "proximal_thigh_to_pole_R"
  | "proximal_thigh_to_pole_L";

/** One dumbbell shared by both hands, in place of one in each. */
export function heldByEnds(spec: AccessorySpec): boolean {
  return spec.kind === "dumbbell" && spec.attach === "both_hands" && spec.hold === "ends";
}

export function requiresBandPole(attach: string): boolean {
  return attach === "behind_shins" || attach.startsWith("ankle_to_pole_") || attach.startsWith("ankle_glide_to_pole_") ||
    attach.startsWith("wrist_to_pole_") || attach.startsWith("forefoot_to_pole_") ||
    attach.startsWith("proximal_thigh_to_pole_");
}

export interface AccessorySpec {
  kind: AccessoryKind;
  attach: AccessoryAttach;
  /** On a `dumbbell` attached to `both_hands`: one dumbbell between the palms, a hand on the outer face of each head. Viewers that do not know a hold draw a dumbbell in each hand. */
  hold?: "ends";
  /** Required for a cane: where the lowest point of its rounded tip is. Equal consecutive positions are a plant. */
  tip_track?: TipKey[];
}

/** World-space target in Blender metres (+X left, -Y forward, +Z up). */
export interface GazeKey {
  t: number;
  position_m: [number, number, number];
  easing?: EasingMode;
}

/** World position in the same axes as a gaze key. */
export type TipKey = GazeKey;

export interface TravelKey {
  t: number;
  /** Position along the direction of travel, in metres. */
  distance_m: number;
  easing?: EasingMode;
}

/** Roller and ball distances are relative to the footprint, along local -Y unless `travel_axis` is `up`. */
export type RollerTravelKey = TravelKey;
export type TravelAxis = "forward" | "up";

export interface ApparatusSpec {
  id: string;
  kind: ApparatusKind;
  position_m?: [number, number, number];
  size_m?: [number, number, number];
  yaw_deg?: number;
  slope_deg?: number;
  /** Draw a `yoga_block` as a folded towel of the same size. Viewers that do not know a look draw the plain part. */
  look?: "towel";
  travel?: RollerTravelKey[];
  /** A `stability_ball` with `up` rolls up a wall on its local +Y side. The default rolls along the floor. */
  travel_axis?: TravelAxis;
}

export type SurfacePinEffector =
  | "sit_bones"
  | "foot_L"
  | "foot_R"
  | "heel_L"
  | "heel_R"
  | "shin_L"
  | "shin_R"
  | "hand_L"
  | "hand_R"
  | "elbow_L"
  | "elbow_R";

export type SurfacePinContact =
  | "sole"
  | "instep"
  | "heel"
  | "shin"
  | "palm"
  | "grip"
  | "elbow"
  | "sit";

export interface SurfacePinSpec {
  effector: SurfacePinEffector;
  surface: string;
  contact?: SurfacePinContact;
  offset_m?: [number, number, number];
  weight?: number;
}

export type SelfPinEffector = "hand_L" | "hand_R" | "elbow_L" | "elbow_R";

export type SelfPinTarget =
  | "hand_L"
  | "hand_R"
  | "forearm_L"
  | "forearm_R"
  | "foot_L"
  | "foot_R"
  | "ankle_L"
  | "ankle_R"
  | "shin_L"
  | "shin_R"
  | "knee_L"
  | "knee_R"
  | "thigh_L"
  | "thigh_R"
  | "hip_L"
  | "hip_R"
  | "chest"
  | "occiput";

export type SelfPinMode = "grab" | "palm" | "touch";

export interface SelfPinSpec {
  effector: SelfPinEffector;
  target: SelfPinTarget;
  mode?: SelfPinMode;
  offset_m?: [number, number, number];
  weight?: number;
}

export type EasingMode = "smooth" | "linear" | "ease_in" | "ease_out";

export interface MuscleZoneSpec {
  id: string;
  label: string;
  group?: string;
  bone: string;
  material: string;
}

export interface MuscleActivation {
  primary: string[];
  secondary: string[];
}

export interface TeachingMistake {
  mistake: string;
  fix: string;
}

/** Optional teaching text. `reviewed_hash` is written by `scripts/validate.py --mark-reviewed`. */
export interface MotionTeaching {
  status: "draft" | "reviewed";
  reviewed_hash?: string;
  /** What the exercise is for. */
  goal?: string;
  /** Why the movement is done this way to reach the goal. */
  why?: string;
  setup?: string;
  /** Signs that the movement serves its goal. */
  watch_for?: string[];
  /** A sound way to move that trains something else. */
  off_goal?: string;
  mistakes?: TeachingMistake[];
  other_side?: string;
  next_step?: string;
  deeper?: string;
  support?: string;
  substitutes?: string[];
}

export const SHAPE_NAMES = ["abdominal_excursion", "lateral_rib_expansion"] as const;
export type ShapeWeights = Partial<Record<typeof SHAPE_NAMES[number], number>>;

export function isShapeWeights(value: unknown): value is ShapeWeights {
  return isPlainObject(value) && Object.entries(value).every(([name, weight]) =>
    SHAPE_NAMES.some(key => key === name) && isFiniteNumber(weight) && weight >= 0 && weight <= 1);
}

export interface MotionPhase {
  t: number;
  label: string;
  cue: string;
  /** Best camera view for the step that starts here. */
  best_view?: CameraPreset;
  easing?: EasingMode;
  heading_deg?: number;
  shape_weights?: ShapeWeights;
  pelvis_offset_m?: [number, number, number];
  floor_pins?: FloorPinId[];
  self_pins?: SelfPinSpec[];
  surface_pins?: SurfacePinSpec[];
  active_muscles: MuscleActivation;
  dofs?: Record<string, number>;
}

export interface MotionEntry {
  id: string;
  name: string;
  description: string;
  glb: string;
  fps: number;
  duration_s: number;
  loop: boolean;
  ground_contact?: GroundContactMode | string;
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
  recommended_views: CameraPreset[];
  muscles: MuscleActivation;
  teaching?: MotionTeaching;
  phases: MotionPhase[];
}

export interface MotionManifest {
  schema_version: string;
  base_figure: string;
  muscle_mask?: string;
  muscle_zones: MuscleZoneSpec[];
  motions: MotionEntry[];
}

export interface LoopRange {
  start: number;
  end: number;
  label?: string;
}

export type ViewerThemePreset = "dark" | "light" | "style-a2";

export interface ViewerThemePalette {
  id: "dark" | "style-a2";
  backdrop: string | null;
  bodyClay: string;
  jointBand: string | null;
  primaryMuscle: string;
  secondaryMuscle: string;
  floor: string;
  gridPrimary: string;
  gridSecondary: string;
}

export const VIEWER_THEME_PALETTES: Record<"dark" | "style-a2", ViewerThemePalette> = {
  dark: {
    id: "dark",
    backdrop: null,
    bodyClay: "#b5aba6",
    jointBand: null,
    primaryMuscle: "#f96348",
    secondaryMuscle: "#f5b642",
    floor: "#141a24",
    gridPrimary: "#2d3a4f",
    gridSecondary: "#1c2433",
  },
  "style-a2": {
    id: "style-a2",
    backdrop: "#f5f6f8",
    bodyClay: "#beb6ac",
    jointBand: "#2a313d",
    primaryMuscle: "#2850c8",
    secondaryMuscle: "#6d8fe0",
    floor: "#eceff3",
    gridPrimary: "#cfd6e0",
    gridSecondary: "#dfe4ec",
  },
};

export function resolveViewerThemePalette(theme?: ViewerThemePreset): ViewerThemePalette {
  if (theme === "light" || theme === "style-a2") {
    return VIEWER_THEME_PALETTES["style-a2"];
  }
  return VIEWER_THEME_PALETTES.dark;
}

export const MOTION_SLUG_PATTERN = /^[a-z0-9-]+$/;

const CAMERA_PRESET_SET = new Set<string>(CAMERA_PRESET_IDS);
const CATEGORY_SET = new Set<string>(MOTION_CATEGORIES);
const DIFFICULTY_SET = new Set<string>(MOTION_DIFFICULTIES);
const PROP_SET = new Set<string>(MOTION_PROPS);
const GROUND_CONTACT_SET = new Set<string>(GROUND_CONTACT_MODES);
const APPARATUS_KINDS = new Set<string>(["bench", "box", "wall", "bar", "slant_board", "yoga_block", "pole", "stability_ball", "balance_dome", "balance_platform", "foam_roller"]);
export const ACCESSORY_VALID_ATTACHES: Record<AccessoryKind, AccessoryAttach[]> = {
  dumbbell: ["both_hands", "hand_L", "hand_R"],
  kettlebell: ["both_hands", "hand_L", "hand_R"],
  yoga_block: ["between_hands", "between_knees", "both_hands", "hand_L", "hand_R"],
  indian_club: ["both_hands", "hand_L", "hand_R"],
  thigh_band: ["thighs"],
  dowel: ["both_hands", "hand_L", "hand_R"],
  stability_ball: ["between_hands", "between_knees"],
  slider: ["foot_R", "foot_L", "both_feet", "heel_R", "heel_L", "both_heels"],
  ankle_weight: ["ankle_R", "ankle_L"],
  resistance_band: [
    "hand_R", "hand_L", "between_hands", "between_toes", "toe_R", "toe_L",
    "ankle_to_pole_R", "ankle_to_pole_L", "ankle_glide_to_pole_R", "ankle_glide_to_pole_L",
    "wrist_to_pole_R", "wrist_to_pole_L", "foot_over_shoulder_R", "foot_over_shoulder_L",
    "forefoot_to_pole_R", "forefoot_to_pole_L", "forefoot_to_hands_R", "forefoot_to_hands_L",
    "between_forefeet", "behind_shins",
    "proximal_thigh_to_pole_R", "proximal_thigh_to_pole_L",
  ],
  sled: ["pelvis"],
  cane: ["hand_R", "hand_L"],
  sandbag: ["hip_L", "hip_R", "pelvis"],
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Shared by Studio imports and the Three-free manifest reader. */
export function readRollerTravel(
  app: Record<string, unknown>, duration: unknown, ctx: string, errors: string[]
): RollerTravelKey[] | undefined {
  const ball = app.kind === "stability_ball";
  if (app.travel_axis !== undefined && !(ball && app.travel !== undefined && ["forward", "up"].includes(app.travel_axis as string))) {
    errors.push(`${ctx}.travel_axis: must be forward or up, on a stability_ball with travel`);
  }
  if (app.travel === undefined) return;
  if (app.kind !== "foam_roller" && !ball) errors.push(`${ctx}.travel: requires a foam_roller or stability_ball`);
  if (Array.isArray(app.size_m) && (app.size_m[1] !== app.size_m[2] || (ball && app.size_m[0] !== app.size_m[1]))) {
    errors.push(`${ctx}.travel: roller depth and height must be the same diameter, and a ball round`);
  }
  return readTrack(app.travel, "distance_m", duration, `${ctx}.travel`, errors) as RollerTravelKey[] | undefined;
}

export function readGazeTarget(
  track: unknown, duration: unknown, ctx: string, errors: string[]
): GazeKey[] | undefined {
  if (track === undefined) return;
  return readTrack(track, "position_m", duration, ctx, errors) as GazeKey[] | undefined;
}

export function readCaneTip(
  acc: Record<string, unknown>, duration: unknown, ctx: string, errors: string[]
): TipKey[] | undefined {
  if (acc.kind !== "cane") {
    if (acc.tip_track !== undefined) errors.push(`${ctx}.tip_track: requires a cane`);
    return;
  }
  const track = readTrack(acc.tip_track, "position_m", duration, `${ctx}.tip_track`, errors) as TipKey[] | undefined;
  if (track?.some(key => key.position_m[2] < 0)) errors.push(`${ctx}.tip_track: the tip must stay on or above the floor`);
  return track;
}

function readTrack(
  track: unknown, field: "position_m" | "distance_m", duration: unknown, ctx: string, errors: string[]
): unknown[] | undefined {
  const gaze = field === "position_m";
  if (!Array.isArray(track) || track.length < (gaze ? 1 : 2)) {
    errors.push(`${ctx}: expected at least ${gaze ? "one key" : "two keys"}`);
    return;
  }
  let prev = -1;
  for (const [i, key] of track.entries()) {
    const where = `${ctx}[${i}]`;
    if (!isPlainObject(key) || Object.keys(key).some(k => !["t", field, "easing"].includes(k)) ||
        !(gaze ? isFiniteVector3(key.position_m) : isFiniteNumber(key.distance_m))) {
      errors.push(`${where}: expected t, finite ${field} and optional easing`);
      return;
    }
    if (!isFiniteNumber(key.t) || (i === 0 && key.t !== 0) || key.t <= prev ||
        (isFiniteNumber(duration) && key.t > duration)) {
      errors.push(`${where}: times must start at zero, strictly increase and stay within duration_s`);
      return;
    }
    if (key.easing !== undefined && !["smooth", "linear", "ease_in", "ease_out"].includes(key.easing as string)) {
      errors.push(`${where}: invalid easing`);
      return;
    }
    prev = key.t;
  }
  return track;
}

export function isMotionSlug(value: unknown): value is string {
  return typeof value === "string" && MOTION_SLUG_PATTERN.test(value);
}

export function isCameraPreset(value: unknown): value is CameraPreset {
  return typeof value === "string" && CAMERA_PRESET_SET.has(value);
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function isSafeRelativeAssetPath(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false;
  if (value.trim() !== value || /\s/.test(value) || hasControlChars(value)) return false;
  if (value.includes("%") || value.includes("\\") || value.includes("?") || value.includes("#")) return false;
  if (value.startsWith("/")) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return false;
  const segments = value.split("/");
  return segments.every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

function isFiniteVector3(value: unknown, positiveOnly = false): value is [number, number, number] {
  if (!Array.isArray(value) || value.length !== 3) return false;
  return value.every((item) => isFiniteNumber(item) && (!positiveOnly || item > 0));
}

function validateMuscleActivation(
  raw: unknown,
  ctx: string,
  validMuscleIds: Set<string>,
  errors: string[]
): void {
  if (!isPlainObject(raw)) {
    errors.push(`${ctx}: must be an object with primary and secondary arrays`);
    return;
  }
  for (const tier of ["primary", "secondary"] as const) {
    const arr = raw[tier];
    if (!Array.isArray(arr)) {
      errors.push(`${ctx}.${tier}: must be an array`);
      continue;
    }
    for (let i = 0; i < arr.length; i++) {
      const id = arr[i];
      if (!isNonEmptyString(id)) {
        errors.push(`${ctx}.${tier}[${i}]: must be a non-empty string`);
      } else if (!validMuscleIds.has(id)) {
        errors.push(`${ctx}.${tier}[${i}]: unknown muscle zone '${id}'`);
      }
    }
  }
}

/**
 * Short hash of the text a teaching review covers. It must match reviewed_text_hash in scripts/validate.py:
 * CRC-32 over compact JSON with sorted keys.
 */
export function teachingHash(
  teaching: MotionTeaching, description: string, steps: ReadonlyArray<{ label?: string; cue?: string }>
): string {
  const { deeper, goal, mistakes, next_step, off_goal, other_side, setup, substitutes, support, watch_for, why } = teaching;
  const text = JSON.stringify([
    description,
    steps.map((step) => [step.label ?? "", step.cue ?? ""]),
    {
      deeper, goal, mistakes: mistakes?.map(({ fix, mistake }) => ({ fix, mistake })), next_step, off_goal, other_side,
      setup, substitutes, support, watch_for, why,
    },
  ]);
  let crc = 0xffffffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, "0");
}

const TEACHING_TEXT_KEYS = ["goal", "why", "setup", "off_goal", "other_side", "next_step", "deeper", "support"] as const;
const TEACHING_KEYS: string[] = ["status", "reviewed_hash", ...TEACHING_TEXT_KEYS, "watch_for", "mistakes", "substitutes"];

/** `strict` rejects unknown keys while authoring. Published viewers ignore them so later fields stay compatible. */
export function validateTeaching(raw: unknown, ctx: string, errors: string[], strict = false): raw is MotionTeaching {
  if (!isPlainObject(raw)) {
    errors.push(`${ctx}: must be an object`);
    return false;
  }
  const before = errors.length;
  if (raw.status !== "draft" && raw.status !== "reviewed") {
    errors.push(`${ctx}.status: must be 'draft' or 'reviewed'`);
  }
  if (raw.status === "reviewed" && !(typeof raw.reviewed_hash === "string" && /^[0-9a-f]{8}$/.test(raw.reviewed_hash))) {
    errors.push(`${ctx}.reviewed_hash: must be 8 hex characters when reviewed`);
  }
  if (raw.status === "draft" && raw.reviewed_hash !== undefined) {
    errors.push(`${ctx}.reviewed_hash: must be absent from a draft`);
  }
  for (const key of TEACHING_TEXT_KEYS) {
    if (raw[key] !== undefined && !isNonEmptyString(raw[key])) {
      errors.push(`${ctx}.${key}: must be a non-empty string`);
    }
  }
  for (const key of ["watch_for", "substitutes"] as const) {
    const list = raw[key];
    if (list !== undefined && !(Array.isArray(list) && list.every(isNonEmptyString))) {
      errors.push(`${ctx}.${key}: must be an array of non-empty strings`);
    }
  }
  const mistakes = raw.mistakes;
  if (mistakes !== undefined && !(Array.isArray(mistakes) &&
    mistakes.every((m) => isPlainObject(m) && isNonEmptyString(m.mistake) && isNonEmptyString(m.fix)))) {
    errors.push(`${ctx}.mistakes: must be an array of { mistake, fix } strings`);
  }
  if (strict) {
    const unknown = Object.keys(raw).filter((key) => !TEACHING_KEYS.includes(key));
    if (Array.isArray(mistakes)) {
      unknown.push(...mistakes.flatMap((m) => (isPlainObject(m) ? Object.keys(m) : []))
        .filter((key) => key !== "mistake" && key !== "fix").map((key) => `mistakes.${key}`));
    }
    if (unknown.length > 0) errors.push(`${ctx}: unknown property ${unknown.join(", ")}`);
  }
  return errors.length === before;
}

export type ManifestValidationResult =
  | { ok: true; manifest: MotionManifest }
  | { ok: false; errors: string[] };

export function validateMotionManifest(input: unknown): ManifestValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(input)) {
    return { ok: false, errors: ["manifest: root value must be an object"] };
  }

  if (!isNonEmptyString(input.schema_version)) {
    errors.push("manifest.schema_version: must be a non-empty string");
  }
  if (!isSafeRelativeAssetPath(input.base_figure)) {
    errors.push("manifest.base_figure: must be a safe relative asset path");
  }
  if (input.muscle_mask !== undefined && !isSafeRelativeAssetPath(input.muscle_mask)) {
    errors.push("manifest.muscle_mask: must be a safe relative asset path");
  }

  const validMuscleIds = new Set<string>();
  if (!Array.isArray(input.muscle_zones)) {
    errors.push("manifest.muscle_zones: must be an array");
  } else {
    input.muscle_zones.forEach((zone, idx) => {
      const ctx = `manifest.muscle_zones[${idx}]`;
      if (!isPlainObject(zone)) {
        errors.push(`${ctx}: must be an object`);
        return;
      }
      if (!isNonEmptyString(zone.id)) {
        errors.push(`${ctx}.id: must be a non-empty string`);
      } else if (validMuscleIds.has(zone.id)) {
        errors.push(`${ctx}.id: duplicate muscle zone '${zone.id}'`);
      } else {
        validMuscleIds.add(zone.id);
      }
      if (!isNonEmptyString(zone.label)) {
        errors.push(`${ctx}.label: must be a non-empty string`);
      }
      if (zone.group !== undefined && !isNonEmptyString(zone.group)) {
        errors.push(`${ctx}.group: must be a non-empty string`);
      }
      if (!isNonEmptyString(zone.bone)) {
        errors.push(`${ctx}.bone: must be a non-empty string`);
      }
      if (!isNonEmptyString(zone.material)) {
        errors.push(`${ctx}.material: must be a non-empty string`);
      }
    });
  }

  const seenMotionIds = new Set<string>();
  if (!Array.isArray(input.motions)) {
    errors.push("manifest.motions: must be an array");
  } else {
    input.motions.forEach((motion, idx) => {
      const ctx = `manifest.motions[${idx}]`;
      if (!isPlainObject(motion)) {
        errors.push(`${ctx}: must be an object`);
        return;
      }

      if (!isMotionSlug(motion.id)) {
        errors.push(`${ctx}.id: must match ${MOTION_SLUG_PATTERN}`);
      } else if (seenMotionIds.has(motion.id)) {
        errors.push(`${ctx}.id: duplicate motion id '${motion.id}'`);
      } else {
        seenMotionIds.add(motion.id);
      }

      if (!isNonEmptyString(motion.name)) {
        errors.push(`${ctx}.name: must be a non-empty string`);
      }
      if (typeof motion.description !== "string") {
        errors.push(`${ctx}.description: must be a string`);
      }
      if (!isSafeRelativeAssetPath(motion.glb)) {
        errors.push(`${ctx}.glb: must be a safe relative asset path`);
      }
      if (typeof motion.fps !== "number" || !Number.isInteger(motion.fps) || motion.fps < 12 || motion.fps > 120) {
        errors.push(`${ctx}.fps: must be an integer between 12 and 120`);
      }
      const durationValid = isFiniteNumber(motion.duration_s) && motion.duration_s > 0;
      if (!durationValid) {
        errors.push(`${ctx}.duration_s: must be a finite number > 0`);
      }
      if (typeof motion.loop !== "boolean") {
        errors.push(`${ctx}.loop: must be a boolean`);
      }
      if (
        motion.ground_contact !== undefined &&
        (typeof motion.ground_contact !== "string" || !GROUND_CONTACT_SET.has(motion.ground_contact))
      ) {
        errors.push(`${ctx}.ground_contact: invalid ground contact mode`);
      }
      if (motion.category !== undefined && (typeof motion.category !== "string" || !CATEGORY_SET.has(motion.category))) {
        errors.push(`${ctx}.category: invalid category`);
      }
      if (
        motion.difficulty !== undefined &&
        (typeof motion.difficulty !== "string" || !DIFFICULTY_SET.has(motion.difficulty))
      ) {
        errors.push(`${ctx}.difficulty: invalid difficulty`);
      }
      if (motion.prop !== undefined && (typeof motion.prop !== "string" || !PROP_SET.has(motion.prop))) {
        errors.push(`${ctx}.prop: invalid prop`);
      }
      for (const listField of ["equipment", "focus", "tags"] as const) {
        const listVal = motion[listField];
        if (listVal !== undefined) {
          if (!Array.isArray(listVal) || !listVal.every((item) => isNonEmptyString(item))) {
            errors.push(`${ctx}.${listField}: must be an array of non-empty strings`);
          }
        }
      }
      readGazeTarget(motion.gaze_target, motion.duration_s, `${ctx}.gaze_target`, errors);
      const moving = new Set<string>();
      const checkMovingPins = (pins: unknown, where: string) => {
        if (Array.isArray(pins) && pins.some(p => isPlainObject(p) && typeof p.surface === "string" && moving.has(p.surface))) {
          errors.push(`${where}.surface_pins: cannot pin to a moving roller or ball`);
        }
      };
      if (motion.apparatus !== undefined) {
        if (!Array.isArray(motion.apparatus)) {
          errors.push(`${ctx}.apparatus: must be an array`);
        } else {
          motion.apparatus.forEach((app, appIdx) => {
            const aCtx = `${ctx}.apparatus[${appIdx}]`;
            if (!isPlainObject(app) || !isNonEmptyString(app.id) || typeof app.kind !== "string" || !APPARATUS_KINDS.has(app.kind)) {
              errors.push(`${aCtx}: invalid apparatus entry`);
              return;
            }
            if (readRollerTravel(app, motion.duration_s, aCtx, errors)) moving.add(app.id);
            if (app.position_m !== undefined && !isFiniteVector3(app.position_m)) {
              errors.push(`${aCtx}.position_m: must be a 3-number tuple`);
            }
            if (app.size_m !== undefined && !isFiniteVector3(app.size_m, true)) {
              errors.push(`${aCtx}.size_m: must be a 3-positive-number tuple`);
            }
            if (app.yaw_deg !== undefined && (!isFiniteNumber(app.yaw_deg) || app.yaw_deg < -180 || app.yaw_deg > 180)) {
              errors.push(`${aCtx}.yaw_deg: must be within [-180, 180]`);
            }
            if (app.slope_deg !== undefined && (!isFiniteNumber(app.slope_deg) || app.slope_deg < 5 || app.slope_deg > 85)) {
              errors.push(`${aCtx}.slope_deg: must be within [5, 85]`);
            }
          });
        }
      }
      checkMovingPins(motion.surface_pins, ctx);
      if (motion.accessories !== undefined) {
        if (!Array.isArray(motion.accessories)) {
          errors.push(`${ctx}.accessories: must be an array`);
        } else {
          motion.accessories.forEach((acc, accIdx) => {
            if (
              !isPlainObject(acc) ||
              typeof acc.kind !== "string" ||
              !Object.hasOwn(ACCESSORY_VALID_ATTACHES, acc.kind) ||
              typeof acc.attach !== "string" ||
              !ACCESSORY_VALID_ATTACHES[acc.kind as AccessoryKind].includes(acc.attach as AccessoryAttach)
            ) {
              errors.push(`${ctx}.accessories[${accIdx}]: invalid accessory entry`);
            } else if (requiresBandPole(acc.attach) &&
              !(Array.isArray(motion.apparatus) && motion.apparatus.some(a => isPlainObject(a) && a.kind === "pole"))) {
              errors.push(`${ctx}.accessories[${accIdx}]: ${acc.attach} requires a pole apparatus`);
            } else {
              readCaneTip(acc, motion.duration_s, `${ctx}.accessories[${accIdx}]`, errors);
            }
          });
        }
      }

      if (!Array.isArray(motion.recommended_views) || !motion.recommended_views.every((v) => isCameraPreset(v))) {
        errors.push(`${ctx}.recommended_views: must be an array of valid camera presets`);
      }

      validateMuscleActivation(motion.muscles, `${ctx}.muscles`, validMuscleIds, errors);

      if (motion.teaching !== undefined) {
        validateTeaching(motion.teaching, `${ctx}.teaching`, errors);
      }

      if (!Array.isArray(motion.phases) || motion.phases.length === 0) {
        errors.push(`${ctx}.phases: must be a non-empty array`);
      } else {
        let prevT = -Infinity;
        motion.phases.forEach((phase, pIdx) => {
          const pCtx = `${ctx}.phases[${pIdx}]`;
          if (!isPlainObject(phase)) {
            errors.push(`${pCtx}: must be an object`);
            return;
          }
          checkMovingPins(phase.surface_pins, pCtx);
          if (!isFiniteNumber(phase.t) || phase.t < 0 || (durationValid && phase.t > (motion.duration_s as number) + 1e-6)) {
            errors.push(`${pCtx}.t: must be within [0, duration_s]`);
          } else if (phase.t <= prevT) {
            errors.push(`${pCtx}.t: must strictly increase`);
          } else {
            prevT = phase.t;
          }
          if (typeof phase.label !== "string") {
            errors.push(`${pCtx}.label: must be a string`);
          }
          if (typeof phase.cue !== "string") {
            errors.push(`${pCtx}.cue: must be a string`);
          }
          if (phase.best_view !== undefined && !isCameraPreset(phase.best_view)) {
            errors.push(`${pCtx}.best_view: must be a valid camera preset`);
          }
          validateMuscleActivation(phase.active_muscles, `${pCtx}.active_muscles`, validMuscleIds, errors);
          if (phase.heading_deg !== undefined && !isFiniteNumber(phase.heading_deg)) {
            errors.push(`${pCtx}.heading_deg: must be a finite number when present`);
          }
          if (phase.shape_weights !== undefined && !isShapeWeights(phase.shape_weights)) {
            errors.push(`${pCtx}.shape_weights: expected named torso weights in [0, 1]`);
          }
          if (phase.dofs !== undefined) {
            if (!isPlainObject(phase.dofs) || !Object.values(phase.dofs).every((v) => isFiniteNumber(v))) {
              errors.push(`${pCtx}.dofs: must be a map of finite numbers when present`);
            }
          }
        });
      }
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, manifest: input as unknown as MotionManifest };
}

export function parseMotionManifest(input: unknown): MotionManifest {
  const result = validateMotionManifest(input);
  if (!result.ok) {
    throw new Error(`Invalid motion manifest:\n- ${result.errors.join("\n- ")}`);
  }
  return result.manifest;
}

export function resolveAssetUrl(assetBaseUrl: string, relativePath: string): string {
  if (!isSafeRelativeAssetPath(relativePath)) {
    throw new Error(`Invalid relative asset path: ${String(relativePath)}`);
  }
  if (typeof assetBaseUrl !== "string") {
    throw new Error(`Invalid assetBaseUrl: ${String(assetBaseUrl)}`);
  }
  const trimmedBase = assetBaseUrl.trim();
  if (hasControlChars(trimmedBase) || trimmedBase.includes("\\") || trimmedBase.includes("?") || trimmedBase.includes("#")) {
    throw new Error(`Invalid assetBaseUrl: ${assetBaseUrl}`);
  }
  if (trimmedBase.startsWith("//")) {
    throw new Error(`Protocol-relative assetBaseUrl is not allowed: ${assetBaseUrl}`);
  }

  const SYNTHETIC_ORIGIN = "https://anatomy-rig.invalid";
  const isAbsoluteUrl = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmedBase);
  if (isAbsoluteUrl) {
    let parsedBase: URL;
    try {
      parsedBase = new URL(trimmedBase);
    } catch {
      throw new Error(`Malformed assetBaseUrl: ${assetBaseUrl}`);
    }
    if (parsedBase.origin === "null" || (parsedBase.protocol !== "http:" && parsedBase.protocol !== "https:")) {
      throw new Error(`Unsupported assetBaseUrl protocol: ${assetBaseUrl}`);
    }
    const basePathname = parsedBase.pathname.endsWith("/") ? parsedBase.pathname : `${parsedBase.pathname}/`;
    const baseDirUrl = new URL(`${parsedBase.origin}${basePathname}`);
    const resolved = new URL(relativePath, baseDirUrl);
    if (resolved.origin !== baseDirUrl.origin || !resolved.pathname.startsWith(baseDirUrl.pathname)) {
      throw new Error(`Resolved asset URL escapes assetBaseUrl: ${relativePath}`);
    }
    return resolved.href;
  }

  if (!trimmedBase) {
    const resolved = new URL(relativePath, `${SYNTHETIC_ORIGIN}/`);
    if (resolved.origin !== SYNTHETIC_ORIGIN || !resolved.pathname.startsWith("/")) {
      throw new Error(`Resolved asset path escapes root: ${relativePath}`);
    }
    return relativePath;
  }

  const isRootRelative = trimmedBase.startsWith("/");
  const baseHref = isRootRelative ? `${SYNTHETIC_ORIGIN}${trimmedBase}` : `${SYNTHETIC_ORIGIN}/${trimmedBase}`;
  const baseWithSlash = baseHref.endsWith("/") ? baseHref : `${baseHref}/`;
  const baseDirUrl = new URL(baseWithSlash);
  const resolved = new URL(relativePath, baseDirUrl);
  if (resolved.origin !== SYNTHETIC_ORIGIN || !resolved.pathname.startsWith(baseDirUrl.pathname)) {
    throw new Error(`Resolved asset path escapes assetBaseUrl: ${relativePath}`);
  }
  return isRootRelative ? resolved.pathname : resolved.pathname.slice(1);
}

export interface MotionRegistry {
  readonly manifest: MotionManifest;
  getMotion(id: string): MotionEntry | undefined;
  hasMotion(id: string): boolean;
  listMotions(): readonly MotionEntry[];
  listMotionIds(): string[];
  getMuscleZone(id: string): MuscleZoneSpec | undefined;
  hasMuscleZone(id: string): boolean;
  resolveAssetUrl(assetBaseUrl: string, relativePath: string): string;
  resolveMotionGlbUrl(assetBaseUrl: string, motionId: string): string;
  resolveMuscleMaskUrl(assetBaseUrl: string): string | null;
}

export function createMotionRegistry(manifest: MotionManifest): MotionRegistry {
  const motionsById = new Map<string, MotionEntry>();
  for (const entry of manifest.motions) {
    motionsById.set(entry.id, entry);
  }
  const zonesById = new Map<string, MuscleZoneSpec>();
  for (const zone of manifest.muscle_zones) {
    zonesById.set(zone.id, zone);
  }

  return {
    manifest,
    getMotion: (id: string) => motionsById.get(id),
    hasMotion: (id: string) => motionsById.has(id),
    listMotions: () => manifest.motions,
    listMotionIds: () => manifest.motions.map((m) => m.id),
    getMuscleZone: (id: string) => zonesById.get(id),
    hasMuscleZone: (id: string) => zonesById.has(id),
    resolveAssetUrl: (assetBaseUrl: string, relativePath: string) =>
      resolveAssetUrl(assetBaseUrl, relativePath),
    resolveMotionGlbUrl: (assetBaseUrl: string, motionId: string) => {
      const entry = motionsById.get(motionId);
      if (!entry) {
        throw new Error(`Unknown motion id: ${motionId}`);
      }
      return resolveAssetUrl(assetBaseUrl, entry.glb);
    },
    resolveMuscleMaskUrl: (assetBaseUrl: string) =>
      manifest.muscle_mask ? resolveAssetUrl(assetBaseUrl, manifest.muscle_mask) : null,
  };
}

export function parseMotionRegistry(input: unknown): MotionRegistry {
  return createMotionRegistry(parseMotionManifest(input));
}

export async function fetchMotionManifest(
  manifestUrl: string,
  fetchImpl?: typeof fetch
): Promise<MotionManifest> {
  const fetcher = fetchImpl ?? (typeof globalThis.fetch === "function" ? globalThis.fetch : undefined);
  if (!fetcher) {
    throw new Error("No fetch implementation available");
  }
  const res = await fetcher(manifestUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
  }
  const raw: unknown = await res.json();
  return parseMotionManifest(raw);
}

// The shared movement finder: best matches for an exercise name, search and filters with counts.
export {
  FINDER_FACETS,
  FINDER_FACET_LABELS,
  createMovementFinder,
  type FinderConfidence,
  type FinderFacet,
  type FinderFacetKey,
  type FinderFacetOption,
  type FinderFilters,
  type FinderMatch,
  type FinderRequest,
  type FinderResult,
  type FinderSearch,
  type FinderSuggestion,
  type FinderSummary,
  type MovementFinder,
} from "./finder.js";
