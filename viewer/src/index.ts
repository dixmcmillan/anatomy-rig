export {
  MovementViewer,
  type CameraPreset,
  type FrameState,
  type MotionEntry,
  type MotionManifest,
  type MotionPhase,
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
