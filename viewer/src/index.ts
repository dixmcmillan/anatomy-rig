export {
  MovementViewer,
  type CameraPreset,
  type FrameState,
  type MotionCategory,
  type MotionDifficulty,
  type MotionEntry,
  type MotionManifest,
  type MotionPhase,
  type MotionProp,
  type MovementViewerOptions,
  type MuscleActivation,
  type MuscleZoneSpec,
} from "./viewer";

export {
  attachPostMessageBridge,
  mountMovementViewer,
  type MountedMovementViewer,
  type MountViewerConfig,
  type PostMessageBridgeOptions,
  type ViewerCommand,
  type ViewerEvent,
} from "./embed";
