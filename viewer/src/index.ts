export type { PropItem } from "./prop-items.js";
export type { FigureAppearance } from "./appearance.js";
export type { FigureBuild } from "./figure-build.js";
export type { SpineStructure, SpineView } from "./spine.js";
export type { AnkleStructure, AnkleView } from "./ankle.js";
export type { KneeStructure, KneeView } from "./knee.js";
export type { HipStructure, HipView } from "./hip.js";
export type { ShoulderStructure, ShoulderView } from "./shoulder.js";
export { motionGuideFor, type MotionGuideLayers } from "./motion-guides.js";

export {
  MovementViewer,
  type CameraPreset,
  type CaptureSnapshotOptions,
  type FrameState,
  type LoopRange,
  type MotionCategory,
  type MotionDifficulty,
  type MotionEntry,
  type MotionManifest,
  type MotionPhase,
  type MotionProp,
  type MovementViewerOptions,
  type MuscleActivation,
  type MuscleZoneSpec,
  type ViewerThemePalette,
  type ViewerThemePreset,
} from "./viewer.js";

export {
  CAMERA_PRESET_IDS,
  MOTION_CATEGORIES,
  MOTION_DIFFICULTIES,
  MOTION_PROPS,
  MOTION_SLUG_PATTERN,
  VIEWER_THEME_PALETTES,
  createMotionRegistry,
  fetchMotionManifest,
  isCameraPreset,
  isMotionSlug,
  parseMotionManifest,
  parseMotionRegistry,
  resolveAssetUrl,
  resolveViewerThemePalette,
  validateMotionManifest,
  type GazeKey,
  type ManifestValidationResult,
  type MotionRegistry,
  type MotionTeaching,
  type RollerTravelKey,
  type TravelAxis,
  type TipKey,
  type ShapeWeights,
  type TeachingMistake,
} from "./registry.js";

export {
  attachPostMessageBridge,
  mountMovementViewer,
  type MountedMovementViewer,
  type MountViewerConfig,
  type PostMessageBridgeOptions,
  type ViewerCommand,
  type ViewerEvent,
} from "./embed.js";

export {
  RigSolver,
  type AccessoryAttach,
  type AccessoryKind,
  type AccessorySpec,
  type ApparatusKind,
  type ApparatusSpec,
  type EasingMode,
  type ElbowPinAnchor,
  type FloorPinId,
  type GroundContactMode,
  type HandPinAnchor,
  type KfPinAnchor,
  type LegPinAnchor,
  type MotionAnchors,
  type MotionDocument,
  type MotionKeyframe,
  type PoseDiagnostics,
  type QuadLockHandSide,
  type ResolvedApparatus,
  type ResolvedSelfPin,
  type ResolvedSurfacePin,
  type RigBiomechanicsSpec,
  type RigBoneSpec,
  type RigCoupledRhythmSpec,
  type RigDofSpec,
  type RigIkDofSpec,
  type RigMacroDofSpec,
  type RigMacroTarget,
  type SelfPinEffector,
  type SelfPinMode,
  type SelfPinSpec,
  type SelfPinTarget,
  type SurfacePinContact,
  type SurfacePinEffector,
  type SurfacePinSpec,
  type RigSchema,
  type SampledPose,
  type StanceLockSide,
} from "./solver.js";
