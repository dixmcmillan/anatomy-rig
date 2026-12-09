import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type CameraPreset =
  | "three_quarter"
  | "front"
  | "side_right"
  | "side_left"
  | "back"
  | "top";

export interface MuscleZoneSpec {
  id: string;
  label: string;
  bone: string;
  material: string;
}

export interface MuscleActivation {
  primary: string[];
  secondary: string[];
}

export interface MotionPhase {
  t: number;
  label: string;
  cue: string;
  active_muscles: MuscleActivation;
  dofs: Record<string, number>;
}

export interface MotionEntry {
  id: string;
  name: string;
  description: string;
  glb: string;
  fps: number;
  duration_s: number;
  loop: boolean;
  recommended_views: CameraPreset[];
  muscles: MuscleActivation;
  phases: MotionPhase[];
}

export interface MotionManifest {
  schema_version: string;
  base_figure: string;
  muscle_zones: MuscleZoneSpec[];
  motions: MotionEntry[];
}

export interface FrameState {
  time: number;
  duration: number;
  playing: boolean;
  phaseLabel: string;
  cue: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  three_quarter: { pos: [1.95, 1.38, 2.35], target: [0, 0.92, 0] },
  front:         { pos: [0.0,  1.22, 3.05], target: [0, 0.92, 0] },
  side_right:    { pos: [-3.05, 1.22, 0.0], target: [0, 0.92, 0] },
  side_left:     { pos: [3.05,  1.22, 0.0], target: [0, 0.92, 0] },
  back:          { pos: [0.0,  1.22, -3.05], target: [0, 0.92, 0] },
  top:           { pos: [0.0,  3.55, 0.45], target: [0, 0.90, 0] },
};

const REST_MUSCLE_COLOR = new THREE.Color(0xb5aba6);
const PRIMARY_MUSCLE_COLOR = new THREE.Color(0xf96348);
const SECONDARY_MUSCLE_COLOR = new THREE.Color(0xf5b642);
const BLACK = new THREE.Color(0x000000);

/**
 * Self-contained 3D movement viewer designed for standalone use and thin Fable/WebView bindings.
 */
export class MovementViewer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private loader = new GLTFLoader();
  private clock = new THREE.Clock();

  private manifest: MotionManifest | null = null;
  private assetBaseUrl = "/assets";
  private currentMotion: MotionEntry | null = null;
  private currentRoot: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private action: THREE.AnimationAction | null = null;
  private muscleMaterials = new Map<string, THREE.MeshStandardMaterial>();

  private playing = true;
  private speed = 1.0;
  private autoMuscleHighlight = true;
  private manualPrimary = new Set<string>();
  private manualSecondary = new Set<string>();

  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt: THREE.Vector3 | null = null;
  private frameCallback: ((state: FrameState) => void) | null = null;
  private rafId = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement) {
    this.container = container;

    this.scene = new THREE.Scene();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 50);
    this.camera.position.set(...CAMERA_PRESETS.three_quarter.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS.three_quarter.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 6.0;
    this.controls.maxPolarAngle = Math.PI * 0.49; // Keep camera above the floor plane
    this.controls.addEventListener("start", () => {
      // Cancel preset tween if user manually grabs the orbit
      this.targetCamPos = null;
      this.targetLookAt = null;
    });

    this.setupStudioEnvironment();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.tick();
  }

  private setupStudioEnvironment(): void {
    const hemi = new THREE.HemisphereLight(0xdce8ff, 0x262b38, 1.15);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(2.8, 4.2, 3.2);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88b4ff, 0.75);
    rimLight.position.set(-2.5, 2.4, -2.8);
    this.scene.add(rimLight);

    const grid = new THREE.GridHelper(4.0, 16, 0x35435a, 0x202938);
    grid.position.y = 0.001;
    this.scene.add(grid);

    const floorGeo = new THREE.CircleGeometry(2.1, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x151b26,
      roughness: 0.92,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);
  }

  public async loadManifest(manifestUrl: string, assetBaseUrl = "/assets"): Promise<MotionManifest> {
    this.assetBaseUrl = assetBaseUrl.replace(/\/$/, "");
    const res = await fetch(manifestUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
    }
    this.manifest = (await res.json()) as MotionManifest;
    return this.manifest;
  }

  public async loadMotion(motionId: string): Promise<MotionEntry> {
    if (!this.manifest) {
      throw new Error("Call loadManifest() before loadMotion()");
    }
    const entry = this.manifest.motions.find((m) => m.id === motionId);
    if (!entry) {
      throw new Error(`Unknown motion id: ${motionId}`);
    }

    const url = `${this.assetBaseUrl}/${entry.glb}`;
    const gltf = await this.loader.loadAsync(url);

    if (this.currentRoot) {
      this.scene.remove(this.currentRoot);
    }
    if (this.mixer) {
      this.mixer.stopAllAction();
    }
    this.muscleMaterials.clear();

    this.currentRoot = gltf.scene;
    this.scene.add(this.currentRoot);

    this.currentRoot.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial && mat.name.startsWith("mat_muscle_")) {
            const muscleId = mat.name.replace(/^mat_muscle_/, "");
            this.muscleMaterials.set(muscleId, mat);
          }
        }
      }
    });

    this.mixer = new THREE.AnimationMixer(this.currentRoot);
    this.action = null;
    if (gltf.animations.length > 0) {
      this.action = this.mixer.clipAction(gltf.animations[0]);
      this.action.setLoop(entry.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      this.action.clampWhenFinished = !entry.loop;
      this.action.play();
      this.action.paused = !this.playing;
    }

    this.currentMotion = entry;
    if (entry.recommended_views.length > 0) {
      this.setCameraPreset(entry.recommended_views[0]);
    }
    this.emitFrameState();
    return entry;
  }

  public setCameraPreset(preset: CameraPreset): void {
    const cfg = CAMERA_PRESETS[preset];
    if (!cfg) return;
    this.targetCamPos = new THREE.Vector3(...cfg.pos);
    this.targetLookAt = new THREE.Vector3(...cfg.target);
  }

  public play(): void {
    this.playing = true;
    if (this.action) this.action.paused = false;
  }

  public pause(): void {
    this.playing = false;
    if (this.action) this.action.paused = true;
  }

  public togglePlay(): boolean {
    if (this.playing) this.pause();
    else this.play();
    return this.playing;
  }

  public setSpeed(rate: number): void {
    this.speed = Math.max(0.1, Math.min(2.5, rate));
  }

  public seek(timeSeconds: number): void {
    if (!this.action || !this.mixer || !this.currentMotion) return;
    const clamped = Math.max(0, Math.min(this.currentMotion.duration_s, timeSeconds));
    this.action.time = clamped;
    this.mixer.update(0);
    this.emitFrameState();
  }

  public setAutoMuscleHighlight(enabled: boolean): void {
    this.autoMuscleHighlight = enabled;
    this.emitFrameState();
  }

  public toggleManualMuscle(muscleId: string): void {
    if (this.manualPrimary.has(muscleId)) {
      this.manualPrimary.delete(muscleId);
    } else {
      this.manualSecondary.delete(muscleId);
      this.manualPrimary.add(muscleId);
    }
    this.emitFrameState();
  }

  public onFrame(cb: (state: FrameState) => void): void {
    this.frameCallback = cb;
  }

  private getCurrentPhase(t: number): MotionPhase | null {
    if (!this.currentMotion || this.currentMotion.phases.length === 0) return null;
    let active = this.currentMotion.phases[0];
    for (const p of this.currentMotion.phases) {
      if (t >= p.t - 1e-4) active = p;
    }
    return active;
  }

  private applyMuscleHighlights(primary: string[], secondary: string[]): void {
    const pSet = new Set(primary);
    const sSet = new Set(secondary);
    for (const [id, mat] of this.muscleMaterials.entries()) {
      if (pSet.has(id)) {
        mat.color.copy(PRIMARY_MUSCLE_COLOR);
        mat.emissive.copy(PRIMARY_MUSCLE_COLOR);
        mat.emissiveIntensity = 0.42;
      } else if (sSet.has(id)) {
        mat.color.copy(SECONDARY_MUSCLE_COLOR);
        mat.emissive.copy(SECONDARY_MUSCLE_COLOR);
        mat.emissiveIntensity = 0.25;
      } else {
        mat.color.copy(REST_MUSCLE_COLOR);
        mat.emissive.copy(BLACK);
        mat.emissiveIntensity = 0.0;
      }
    }
  }

  private emitFrameState(): void {
    if (!this.currentMotion) return;
    const t = this.action ? this.action.time % Math.max(1e-4, this.currentMotion.duration_s) : 0;
    const phase = this.getCurrentPhase(t);
    const primary = this.autoMuscleHighlight
      ? (phase?.active_muscles.primary ?? this.currentMotion.muscles.primary)
      : Array.from(this.manualPrimary);
    const secondary = this.autoMuscleHighlight
      ? (phase?.active_muscles.secondary ?? this.currentMotion.muscles.secondary)
      : Array.from(this.manualSecondary);

    this.applyMuscleHighlights(primary, secondary);

    if (this.frameCallback) {
      this.frameCallback({
        time: t,
        duration: this.currentMotion.duration_s,
        playing: this.playing,
        phaseLabel: phase?.label ?? this.currentMotion.name,
        cue: phase?.cue ?? this.currentMotion.description,
        primaryMuscles: primary,
        secondaryMuscles: secondary,
      });
    }
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private tick = (): void => {
    this.rafId = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, this.clock.getDelta());

    if (this.mixer && this.playing) {
      this.mixer.update(dt * this.speed);
    }

    if (this.targetCamPos && this.targetLookAt) {
      this.camera.position.lerp(this.targetCamPos, 0.12);
      this.controls.target.lerp(this.targetLookAt, 0.12);
      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.015 &&
        this.controls.target.distanceTo(this.targetLookAt) < 0.015
      ) {
        this.targetCamPos = null;
        this.targetLookAt = null;
      }
    }

    this.controls.update();
    this.emitFrameState();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
