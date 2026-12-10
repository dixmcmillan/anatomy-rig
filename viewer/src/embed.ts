import {
  CameraPreset,
  FrameState,
  MotionEntry,
  MotionManifest,
  MovementViewer,
  MovementViewerOptions,
} from "./viewer";

export interface MountViewerConfig extends MovementViewerOptions {
  manifestUrl: string;
  assetBaseUrl?: string;
  initialMotion?: string;
  onFrame?: (state: FrameState) => void;
}

export interface MountedMovementViewer {
  viewer: MovementViewer;
  manifest: MotionManifest;
  motion: MotionEntry | null;
  unsubscribeFrame?: () => void;
}

export type ViewerCommand =
  | { channel: string; type: "command"; id?: string; command: "loadManifest"; payload: { manifestUrl: string; assetBaseUrl?: string } }
  | { channel: string; type: "command"; id?: string; command: "loadMotion"; payload: { motionId: string } }
  | { channel: string; type: "command"; id?: string; command: "play" }
  | { channel: string; type: "command"; id?: string; command: "pause" }
  | { channel: string; type: "command"; id?: string; command: "togglePlay" }
  | { channel: string; type: "command"; id?: string; command: "seek"; payload: { timeSeconds: number } }
  | { channel: string; type: "command"; id?: string; command: "setSpeed"; payload: { rate: number } }
  | { channel: string; type: "command"; id?: string; command: "setCameraPreset"; payload: { preset: CameraPreset; immediate?: boolean } }
  | { channel: string; type: "command"; id?: string; command: "setAutoMuscleHighlight"; payload: { enabled: boolean } }
  | { channel: string; type: "command"; id?: string; command: "setHighlightedMuscles"; payload: { primary: string[]; secondary?: string[] } }
  | { channel: string; type: "command"; id?: string; command: "toggleManualMuscle"; payload: { muscleId: string } }
  | { channel: string; type: "command"; id?: string; command: "clearManualMuscles" }
  | { channel: string; type: "command"; id?: string; command: "setFloorVisible"; payload: { visible: boolean } }
  | { channel: string; type: "command"; id?: string; command: "setGridVisible"; payload: { visible: boolean } }
  | { channel: string; type: "command"; id?: string; command: "setPropsVisible"; payload: { visible: boolean } };

export type ViewerEvent =
  | { channel: string; type: "event"; event: "frame"; payload: FrameState }
  | { channel: string; type: "event"; event: "motionLoaded"; payload: MotionEntry }
  | { channel: string; type: "event"; event: "ack"; id?: string; command: string; payload?: unknown }
  | { channel: string; type: "event"; event: "error"; id?: string; command?: string; message: string };

export interface PostMessageBridgeOptions {
  channel?: string;
  targetOrigin?: string;
  targetWindow?: Window;
  frameThrottleMs?: number;
}

/**
 * Convenience factory for host apps / Fable pages: creates a MovementViewer,
 * loads manifest.json and its decoded muscle mask, and optionally loads the initial clip.
 */
export async function mountMovementViewer(
  container: HTMLElement,
  config: MountViewerConfig
): Promise<MountedMovementViewer> {
  const viewer = new MovementViewer(container, config);
  const unsubscribeFrame = config.onFrame ? viewer.onFrame(config.onFrame) : undefined;
  const manifest = await viewer.loadManifest(config.manifestUrl, config.assetBaseUrl ?? "/assets");
  const initialId = config.initialMotion ?? manifest.motions[0]?.id;
  const motion = initialId ? await viewer.loadMotion(initialId) : null;
  return { viewer, manifest, motion, unsubscribeFrame };
}

/**
 * Attach a bidirectional window.postMessage command/event bridge for WebView or iframe hosts.
 */
export function attachPostMessageBridge(
  viewer: MovementViewer,
  options: PostMessageBridgeOptions = {}
): () => void {
  const channel = options.channel ?? "anatomy-rig-viewer";
  const targetOrigin = options.targetOrigin ?? "*";
  const outWindow = options.targetWindow ?? (typeof window !== "undefined" ? window.parent || window : undefined);
  const throttleMs = Math.max(0, options.frameThrottleMs ?? 33);

  const post = (msg: ViewerEvent): void => {
    outWindow?.postMessage(msg, targetOrigin);
  };

  let lastEmitMs = 0;
  const unsubFrame = viewer.onFrame((state) => {
    const now = performance.now();
    if (throttleMs > 0 && now - lastEmitMs < throttleMs) return;
    lastEmitMs = now;
    post({ channel, type: "event", event: "frame", payload: state });
  });

  const handleMessage = async (ev: MessageEvent): Promise<void> => {
    const raw = ev.data as { channel?: unknown; type?: unknown; command?: unknown; id?: string } | null;
    if (!raw || raw.channel !== channel || raw.type !== "command" || typeof raw.command !== "string") {
      return;
    }
    const data = raw as ViewerCommand;

    const requirePayload = <T>(payload: T | undefined, cmd: string): T => {
      if (payload === undefined || payload === null) {
        throw new Error(`Missing payload for command '${cmd}'`);
      }
      return payload;
    };

    try {
      switch (data.command) {
        case "loadManifest": {
          const p = requirePayload(data.payload, data.command);
          const manifest = await viewer.loadManifest(p.manifestUrl, p.assetBaseUrl);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command, payload: manifest });
          break;
        }
        case "loadMotion": {
          const p = requirePayload(data.payload, data.command);
          const entry = await viewer.loadMotion(p.motionId);
          post({ channel, type: "event", event: "motionLoaded", payload: entry });
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command, payload: entry });
          break;
        }
        case "play":
          viewer.play();
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "pause":
          viewer.pause();
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "togglePlay":
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command, payload: viewer.togglePlay() });
          break;
        case "seek":
          viewer.seek(requirePayload(data.payload, data.command).timeSeconds);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "setSpeed":
          viewer.setSpeed(requirePayload(data.payload, data.command).rate);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "setCameraPreset": {
          const p = requirePayload(data.payload, data.command);
          viewer.setCameraPreset(p.preset, p.immediate);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        }
        case "setAutoMuscleHighlight":
          viewer.setAutoMuscleHighlight(requirePayload(data.payload, data.command).enabled);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "setHighlightedMuscles": {
          const p = requirePayload(data.payload, data.command);
          viewer.setHighlightedMuscles(p.primary, p.secondary);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        }
        case "toggleManualMuscle":
          viewer.toggleManualMuscle(requirePayload(data.payload, data.command).muscleId);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "clearManualMuscles":
          viewer.clearManualMuscles();
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "setFloorVisible":
          viewer.setFloorVisible(requirePayload(data.payload, data.command).visible);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "setGridVisible":
          viewer.setGridVisible(requirePayload(data.payload, data.command).visible);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        case "setPropsVisible":
          viewer.setPropsVisible(requirePayload(data.payload, data.command).visible);
          post({ channel, type: "event", event: "ack", id: data.id, command: data.command });
          break;
        default: {
          const unknownCmd = String(raw.command);
          post({
            channel,
            type: "event",
            event: "error",
            id: raw.id,
            command: unknownCmd,
            message: `Unknown viewer command: ${unknownCmd}`,
          });
        }
      }
    } catch (err) {
      post({
        channel,
        type: "event",
        event: "error",
        id: data.id,
        command: data.command,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const listener = (ev: MessageEvent): void => {
    void handleMessage(ev);
  };
  if (typeof window !== "undefined") {
    window.addEventListener("message", listener);
  }

  return () => {
    unsubFrame();
    if (typeof window !== "undefined") {
      window.removeEventListener("message", listener);
    }
  };
}
