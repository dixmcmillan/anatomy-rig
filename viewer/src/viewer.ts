import { addCableRail, cableUnit, createCableHandle, updateCableHandle } from "./cable.js";
import { addBenchPart, inclineBench } from "./incline-bench.js";
import { addRackPart, rack } from "./rack.js";
import { addTowerPart, tower } from "./tower.js";
import { createTowel } from "./towel.js";
import { addChairFrame, addFootplate, addRestraint, addThighPad, romanChair } from "./roman-chair.js";
import { propItems, type PropItem } from "./prop-items.js";
import { SurfaceStyle, surfaceShader, type FigureAppearance } from "./appearance.js";
import { buildControl, buildsFor, pressMorphed, pressSkinned, type FigureBuild } from "./figure-build.js";
import type { SpineCutaway, SpineStructure, SpineView } from "./spine.js";
import type { AnkleCutaway, AnkleStructure, AnkleView } from "./ankle.js";
import type { KneeCutaway, KneeStructure, KneeView } from "./knee.js";
import type { HipCutaway, HipStructure, HipView } from "./hip.js";
import { ScapulaPose, ShoulderCutaway, type ShoulderStructure, type ShoulderView } from "./shoulder.js";
import { ComparisonLines, ComparisonMarker, MotionGuides, motionGuideFor, rightBladeTip, type MotionGuideLayers } from "./motion-guides.js";
import { Sled, sledTravel } from "./sled.js";
import { Cane } from "./cane.js";
import { GazeOverlay } from "./gaze.js";
import { Examiner, examinerAt } from "./examiner.js";
import { tractionArrow, updateWristArrow } from "./traction-props.js";
import { createLandmine } from "./landmine.js";
import { BAND_ARC_POINTS, BAND_ROWS, thighBand } from "./thigh-band.js";
import { addBallSupport, createFoamRoller, createToePressArrow, createTrainingProp, platformLift, updateFoamRoller, updateRollingBall, updateToePressArrow, updateTrainingProp } from "./training-props.js";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { collectPosePoints, fitPreset } from "./framing.js";
import {
  heldByEnds,
  resolveAssetUrl,
  resolveViewerThemePalette,
  type CameraPreset,
  type LoopRange,
  type MotionCategory,
  type MotionDifficulty,
  type MotionEntry,
  type MotionManifest,
  type MotionPhase,
  type MotionProp,
  type MuscleActivation,
  type MuscleZoneSpec,
  type ViewerThemePalette,
  type ViewerThemePreset,
} from "./registry.js";
import {
  RigSolver,
  type AccessorySpec,
  type MotionAnchors,
  type MotionDocument,
  type PoseDiagnostics,
  type RigSchema,
  type SampledPose,
} from "./solver.js";

export type {
  CameraPreset,
  LoopRange,
  MotionCategory,
  MotionDifficulty,
  MotionEntry,
  MotionManifest,
  MotionPhase,
  MotionProp,
  MuscleActivation,
  MuscleZoneSpec,
  ViewerThemePalette,
  ViewerThemePreset,
};

export interface CaptureSnapshotOptions {
  mimeType?: "image/png" | "image/webp" | "image/jpeg";
  quality?: number;
  width?: number;
  height?: number;
  cameraPreset?: CameraPreset;
  timeSeconds?: number;
  backgroundColor?: string;
}

export interface FrameState {
  guideCue?: string;
  comparison?: { time: number; phaseLabel: string };
  examiner?: NonNullable<ReturnType<typeof examinerAt>>;
  time: number;
  duration: number;
  playing: boolean;
  phaseLabel: string;
  cue: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  diagnostics?: PoseDiagnostics | null;
  loopRange?: LoopRange | null;
}

export interface MovementViewerOptions {
  /** Route orbit gestures through a shared surface, e.g. two adjacent panes. */
  orbitElement?: HTMLElement;
  showFloor?: boolean;
  showGrid?: boolean;
  showProps?: boolean;
  backgroundColor?: string | number | null;
  theme?: ViewerThemePreset;
  appearance?: FigureAppearance;
  initialPreset?: CameraPreset;
  /** Defaults to true, or false when the visitor prefers reduced motion. */
  autoPlay?: boolean;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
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
const BLACK = new THREE.Color(0x000000);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const BARBELL_PLATE_RADIUS = 0.195;
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const TRX_ANCHOR_L = new THREE.Vector3(0.16, 2.40, 1.35);
const TRX_ANCHOR_R = new THREE.Vector3(-0.16, 2.40, 1.35);
const WORLD_DOWN = new THREE.Vector3(0, -1, 0);
const MAX_FRAMING_INTERVALS = 64;
const DEFAULT_MIN_DISTANCE = 0.65;

// These transfers use a horizontal bench constraint. Keep its exact top plane
// and footprint while showing the furniture that supplies the support.
function addTransferSupport(group: THREE.Group, id: string, w: number, d: number, h: number) {
  const bed = id === "bed";
  const upholstery = new THREE.MeshStandardMaterial({ color: bed ? 0x7393a8 : 0x347886, roughness: 0.87 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x344354, roughness: 0.62 });
  function part(material: THREE.Material, size: [number, number, number], x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const pad = h * (bed ? 0.38 : 0.1);
  const leg = Math.min(w, d) * 0.08;
  part(upholstery, [w, pad, d], 0, h - pad / 2, 0);
  part(frame, [w * 0.98, pad / 2, d * 0.98], 0, h - 1.25 * pad, 0);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      part(frame, [leg, h - pad, leg], side * (w / 2 - leg), (h - pad) / 2, end * (d / 2 - leg));
    }
    if (id === "armchair") {
      const x = side * (w / 2 - leg);
      part(frame, [leg, 0.21, leg], x, h + 0.105, d / 2 - leg * 1.5);
      part(upholstery, [0.055, 0.04, d - leg], x, h + 0.23, 0);
    }
    if (!bed) part(frame, [leg, h * 0.8, leg], side * (w / 2 - leg), h * 1.4, leg - d / 2);
  }
  if (!bed) part(upholstery, [w - leg, h * 0.46, leg], 0, h * 1.57, leg - d / 2);
  if (id === "armchair") {
    // Measure to the centre of the stripe from the front edge of the seat.
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.002, 0.075),
      new THREE.MeshBasicMaterial({ color: 0xff9b32, toneMapped: false }));
    stripe.name = "3 m line";
    stripe.position.set(0.22, 0.002, d / 2 + 3);
    group.add(stripe);
  }
}

interface HandBasis {
  palmCenter: THREE.Vector3;
  fingerDir: THREE.Vector3;
  radialDir: THREE.Vector3;
  palmNormal: THREE.Vector3;
  armDir: THREE.Vector3;
}

function isTrainingProp({ kind }: AccessorySpec): boolean {
  return kind === "stability_ball" || kind === "slider" || kind === "ankle_weight" || kind === "resistance_band";
}

interface AccessoryBinding {
  spec: AccessorySpec;
  objs: THREE.Object3D[];
  shaftMesh?: THREE.Mesh;
  capL?: THREE.Mesh;
  capR?: THREE.Mesh;
  bandMesh?: THREE.Mesh;
  /** Drawn as a cable line and handle. The spec itself can be replaced by an equal copy. */
  cable?: boolean;
  bandFit?: { body?: THREE.SkinnedMesh; fit: ReturnType<typeof thighBand> };
}

function tractionDetail(motion: MotionEntry): { bones: RegExp; pos: [number, number, number]; includeProps: boolean } | undefined {
  if (motion.tags?.includes("wrist-traction")) {
    return { bones: /^(hand|palm|thumb|index|middle|ring|pinky|forearm_twist|forearm_R)/, pos: [-0.41, 0.73, 1], includeProps: true };
  }
  if (!motion.tags?.includes("shoulder-traction")) return;
  const route = motion.accessories?.find(a => /^(wrist_to_pole|foot_over_shoulder)_/.test(a.attach))?.attach;
  if (!route) return;
  const side = route.slice(-1);
  const sign = side === "L" ? 1 : -1;
  if (route.startsWith("wrist_to_pole_")) {
    return { bones: new RegExp(`^(forearm|hand).*_${side}$`), pos: [sign, 0.4, -1], includeProps: true };
  }
  // Include all the resting fingers, which fan out beyond the pad on narrow screens.
  return {
    bones: new RegExp(`^((upper_arm|forearm).*_${side}|neck_lower|(hand|thumb|index|middle|ring|pinky).*_[LR])$`),
    pos: [sign * 0.18, 0.18, 1],
    includeProps: false,
  };
}

function thighCuffSide(motion: MotionEntry) {
  if (!motion.tags?.includes("lateral-hip-distraction") && !motion.tags?.includes("directional-hip-mobilization")) return;
  return motion.accessories?.find(a => a.attach.startsWith("proximal_thigh_to_pole_"))?.attach.slice(-1);
}

function createRoundedBlockGeometry(w: number, d: number, h: number): THREE.BufferGeometry {
  const b = Math.max(0.002, Math.min(0.009, w * 0.12, d * 0.12, h * 0.15));
  const hw = Math.max(0.002, 0.5 * w - b);
  const hd = Math.max(0.002, 0.5 * d - b);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, h - 2 * b),
    steps: 1,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
  });
  geo.translate(0, 0, b);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeBasisQuatXFirst(xTarget: THREE.Vector3, yHint: THREE.Vector3): THREE.Quaternion {
  const x = xTarget.clone();
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  else x.normalize();
  const y = yHint.clone().addScaledVector(x, -yHint.dot(x));
  if (y.lengthSq() < 1e-8) {
    const fb = Math.abs(x.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    y.copy(fb).addScaledVector(x, -fb.dot(x));
  }
  y.normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  y.crossVectors(z, x).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

function makeBasisQuatYFirst(yTarget: THREE.Vector3, xHint: THREE.Vector3): THREE.Quaternion {
  const y = yTarget.clone();
  if (y.lengthSq() < 1e-8) y.set(0, 1, 0);
  else y.normalize();
  const x = xHint.clone().addScaledVector(y, -xHint.dot(y));
  if (x.lengthSq() < 1e-8) {
    const fb = Math.abs(y.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    x.copy(fb).addScaledVector(y, -fb.dot(y));
  }
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  x.crossVectors(y, z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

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
  private textureLoader = new THREE.TextureLoader();
  private clock = new THREE.Clock();

  private manifest: MotionManifest | null = null;
  private motionVersion = new Map<string, number>();
  private rigSchema: RigSchema | null = null;
  private assetBaseUrl = "/assets";
  private currentMotion: MotionEntry | null = null;
  private comparison: {
    other: MovementViewer;
    timeAt: (time: number) => number;
    lines?: [ComparisonLines, ComparisonLines];
    markers?: ComparisonMarker[];
    plain?: boolean;
  } | null = null;
  private cutaway: ShoulderCutaway | HipCutaway | KneeCutaway | AnkleCutaway | SpineCutaway | null = null;
  private guides: MotionGuides | null = null;
  private guideLayers: MotionGuideLayers | null = null;
  private readonly guidePoint = { value: new THREE.Vector3() };
  private rightBlade?: ScapulaPose;
  private cutawayRequest = 0;
  private cutawaySide = { value: 0 };
  private cutawayFocus = { value: false };
  private showSpine = { value: false };
  private showSpineMuscles = { value: false };
  private showAnkle = { value: false };
  private showKnee = { value: false };
  private showHip = { value: false };
  private showLat = { value: false };
  private cutawayCamera: ReturnType<MovementViewer["getCameraView"]> | null = null;
  private cutawayMaxPolarAngle = Math.PI * 0.49;
  private cutawayMinDistance = DEFAULT_MIN_DISTANCE;
  private cutawayTarget: THREE.Vector3 | null = null;
  private figureBuild?: FigureBuild;
  private changeBuild?: ReturnType<typeof buildControl>;
  private currentRoot: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private action: THREE.AnimationAction | null = null;
  private solver: RigSolver | null = null;
  private draftMotion: MotionDocument | null = null;
  private draftAnchors: MotionAnchors | null = null;
  private draftTime = 0;
  private motionLoadSeq = 0;
  private lastDiagnostics: PoseDiagnostics | null = null;
  private muscleMaskTexture: THREE.Texture | null = null;
  private fallbackMaskTexture: THREE.DataTexture;
  private muscleMaskUniform: { value: THREE.Texture };
  private muscleTexSizeUniform = { value: new THREE.Vector2(1024, 1024) };
  private hasMuscleMaskUniform = { value: 0.0 };
  private muscleZoneIndex = new Map<string, number>();
  private muscleStateArray = new Float32Array(35);
  private muscleMaterials = new Map<string, THREE.MeshStandardMaterial>();
  private restMuscleColors = new Map<string, THREE.Color>();
  private bodyShellMaterials: Array<{
    material: THREE.MeshStandardMaterial;
    baseColor: THREE.Color;
    baseRoughness: number;
  }> = [];
  private primaryMuscleColor = new THREE.Color(0xf96348);
  private secondaryMuscleColor = new THREE.Color(0xf5b642);
  private jointBandColor = new THREE.Color(0x2a313d);
  private restClayColor = new THREE.Color(0xb5aba6);
  private readonly surface = new SurfaceStyle();
  private jointBandUniform = { value: 0.0 };
  private emissiveScaleUniform = { value: 1.0 };
  private themePalette: ViewerThemePalette;
  private explicitBackgroundColor: string | number | null | undefined;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private keyLight: THREE.DirectionalLight | null = null;
  private contactLight: THREE.DirectionalLight | null = null;
  private fillLight: THREE.DirectionalLight | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private floorMesh: THREE.Mesh | null = null;
  private shadowFloorMesh: THREE.Mesh | null = null;
  private gridHelper: THREE.GridHelper | null = null;
  private gridVisible = true;
  private propGroup = new THREE.Group();
  private head: { bone: THREE.Object3D; inverseRest: THREE.Quaternion } | null = null;
  private gaze: GazeOverlay | null = null;
  private examiner: Examiner | null = null;
  private apparatusGroup = new THREE.Group();
  private apparatusKey = "";
  private wristArrow: THREE.Mesh | null = null;
  private toePressArrow: THREE.Mesh | null = null;
  private accessoryGroup = new THREE.Group();
  private accessoryKey = "";
  private sledTrack: ReturnType<typeof sledTravel> = [];
  private accessoryBindings: AccessoryBinding[] = [];
  private barbellGroup: THREE.Group | null = null;
  private landmine?: ReturnType<typeof createLandmine>;
  private barbellPlates!: THREE.Group;
  private trxAnchorBeam: THREE.Mesh | null = null;
  private trxGroup: THREE.Group | null = null;
  private trxStrapL: THREE.Mesh | null = null;
  private trxStrapR: THREE.Mesh | null = null;
  private trxHandleL: THREE.Mesh | null = null;
  private trxHandleR: THREE.Mesh | null = null;
  private pelvisBone: THREE.Object3D | null = null;
  private spineLumbarBone: THREE.Object3D | null = null;
  private forearmBoneL: THREE.Object3D | null = null;
  private forearmBoneR: THREE.Object3D | null = null;
  private handBoneL: THREE.Object3D | null = null;
  private handBoneR: THREE.Object3D | null = null;
  private middleBoneL: THREE.Object3D | null = null;
  private middleBoneR: THREE.Object3D | null = null;
  private indexBoneL: THREE.Object3D | null = null;
  private indexBoneR: THREE.Object3D | null = null;
  private pinkyBoneL: THREE.Object3D | null = null;
  private pinkyBoneR: THREE.Object3D | null = null;
  private thighBoneL: THREE.Object3D | null = null;
  private thighBoneR: THREE.Object3D | null = null;
  private shinBoneL: THREE.Object3D | null = null;
  private shinBoneR: THREE.Object3D | null = null;

  private playing = true;
  private speed = 1.0;
  private loopRange: LoopRange | null = null;
  private showProps = true;
  private readonly defaultShowProps: boolean;
  private props?: ReturnType<typeof propItems>;
  private autoMuscleHighlight = true;
  private manualPrimary = new Set<string>();
  private manualSecondary = new Set<string>();

  private activePreset: CameraPreset | null = null;
  private framingPoints: { full: Float32Array; detail?: Float32Array } | null = null;
  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt: THREE.Vector3 | null = null;
  private frameListeners = new Set<(state: FrameState) => void>();
  private lastFrameState: FrameState | null = null;
  private lastActivePrimary: string[] = [];
  private lastActiveSecondary: string[] = [];
  private rafId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, options: MovementViewerOptions = {}) {
    this.container = container;
    this.playing = options.autoPlay ?? !prefersReducedMotion();
    this.explicitBackgroundColor = options.backgroundColor;
    this.themePalette = resolveViewerThemePalette(options.theme);
    if (options.appearance) this.surface.apply(options.appearance);
    this.loader.setCrossOrigin("anonymous");
    this.textureLoader.setCrossOrigin("anonymous");

    this.fallbackMaskTexture = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
    this.fallbackMaskTexture.needsUpdate = true;
    this.muscleMaskUniform = { value: this.fallbackMaskTexture };

    this.scene = new THREE.Scene();
    if (options.backgroundColor != null) {
      this.scene.background = new THREE.Color(options.backgroundColor);
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 50);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.00;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, options.orbitElement ?? this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.7;
    this.controls.minDistance = DEFAULT_MIN_DISTANCE;
    this.controls.maxDistance = 6.0;
    this.controls.maxPolarAngle = Math.PI * 0.49; // Keep camera above the floor plane
    // OrbitControls starts on pointerdown, even for a tap to identify a muscle.
    let interacting = false;
    this.controls.addEventListener("start", () => { interacting = true; });
    this.controls.addEventListener("end", () => { interacting = false; });
    this.controls.addEventListener("change", () => {
      if (!interacting) return;
      this.activePreset = null;
      this.targetCamPos = null;
      this.targetLookAt = null;
    });

    this.setCameraPreset(options.initialPreset ?? "three_quarter", true);
    this.setupStudioEnvironment();
    this.setupProps();
    this.scene.add(this.propGroup);
    this.setTheme(options.theme ?? "dark");
    this.setFloorVisible(options.showFloor ?? true);
    this.setGridVisible(options.showGrid ?? true);
    this.defaultShowProps = options.showProps ?? true;
    this.setPropsVisible(this.defaultShowProps);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    this.tick();
  }

  private setupStudioEnvironment(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    this.envRenderTarget = envRT;
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = 0.32;
    pmrem.dispose();
    roomEnv.dispose();

    const hemi = new THREE.HemisphereLight(0xdce6f7, 0x232936, 0.45);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const keyLight = new THREE.DirectionalLight(0xfff6ec, 2.05);
    keyLight.position.set(3.6, 4.1, 2.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -1.5;
    keyLight.shadow.camera.right = 1.5;
    keyLight.shadow.camera.top = 2.2;
    keyLight.shadow.camera.bottom = -0.8;
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 3.5;
    keyLight.shadow.intensity = 0.78;
    this.scene.add(keyLight);
    this.keyLight = keyLight;

    const contactLight = new THREE.DirectionalLight(0xffffff, 0.35);
    contactLight.position.set(0.0, 4.0, 0.15);
    // Only the key light casts a shadow. A second silhouette hides which foot is planted.
    this.scene.add(contactLight);
    this.contactLight = contactLight;

    const fillLight = new THREE.DirectionalLight(0xb8d0f5, 0.38);
    fillLight.position.set(-2.8, 2.2, 1.8);
    this.scene.add(fillLight);
    this.fillLight = fillLight;

    const rimLight = new THREE.DirectionalLight(0x8ab8ff, 1.18);
    rimLight.position.set(-1.8, 2.8, -3.0);
    this.scene.add(rimLight);
    this.rimLight = rimLight;

    const floorGeo = new THREE.CircleGeometry(2.8, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x141a24,
      roughness: 0.92,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floorMesh = floor;

    const shadowGeo = new THREE.CircleGeometry(2.8, 64);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.42 });
    const shadowFloor = new THREE.Mesh(shadowGeo, shadowMat);
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = 0.0005;
    shadowFloor.receiveShadow = true;
    this.scene.add(shadowFloor);
    this.shadowFloorMesh = shadowFloor;

    this.rebuildGridHelper(0x2d3a4f, 0x1c2433, 0.22);
  }

  private rebuildGridHelper(primaryHex: number | string, secondaryHex: number | string, opacity: number): void {
    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
      this.gridHelper.geometry.dispose();
      const gm = this.gridHelper.material;
      if (Array.isArray(gm)) gm.forEach((m) => m.dispose());
      else gm.dispose();
      this.gridHelper = null;
    }
    const grid = new THREE.GridHelper(4.4, 16, primaryHex, secondaryHex);
    const gm = grid.material;
    const mats = Array.isArray(gm) ? gm : [gm];
    for (const m of mats) {
      m.transparent = true;
      m.opacity = opacity;
    }
    grid.position.y = 0.0012;
    grid.visible = this.gridVisible;
    this.scene.add(grid);
    this.gridHelper = grid;
  }

  public getTheme(): "dark" | "style-a2" {
    return this.themePalette.id;
  }

  public getFigureAppearance(): FigureAppearance {
    return this.surface.appearance;
  }

  public setFigureAppearance(style: FigureAppearance): void {
    this.surface.apply(style);
    this.comparison?.other.setFigureAppearance(style);
  }

  public setTheme(theme: ViewerThemePreset): void {
    this.comparison?.other.setTheme(theme);
    const palette = resolveViewerThemePalette(theme);
    this.themePalette = palette;
    const isLight = palette.id === "style-a2";

    if (this.explicitBackgroundColor !== undefined) {
      this.scene.background =
        this.explicitBackgroundColor != null ? new THREE.Color(this.explicitBackgroundColor) : null;
    } else {
      this.scene.background = palette.backdrop ? new THREE.Color(palette.backdrop) : null;
    }

    this.primaryMuscleColor.set(palette.primaryMuscle);
    this.secondaryMuscleColor.set(palette.secondaryMuscle);
    this.restClayColor.set(palette.bodyClay);
    if (palette.jointBand) {
      this.jointBandColor.set(palette.jointBand);
    }
    this.jointBandUniform.value = palette.jointBand ? 1.0 : 0.0;
    this.emissiveScaleUniform.value = isLight ? 0.22 : 1.0;

    for (const entry of this.bodyShellMaterials) {
      if (isLight) {
        entry.material.color.set(palette.bodyClay);
        entry.material.roughness = 0.68;
      } else {
        entry.material.color.copy(entry.baseColor);
        entry.material.roughness = entry.baseRoughness;
      }
      entry.material.needsUpdate = true;
    }

    if (this.hemiLight && this.keyLight && this.contactLight && this.fillLight && this.rimLight) {
      if (isLight) {
        this.scene.environmentIntensity = 0.34;
        this.renderer.toneMappingExposure = 0.98;
        this.hemiLight.color.set(0xffffff);
        this.hemiLight.groundColor.set(0x94a0af);
        this.hemiLight.intensity = 0.60;
        this.keyLight.color.set(0xfffaf4);
        this.keyLight.intensity = 1.85;
        this.contactLight.intensity = 0.30;
        this.fillLight.color.set(0xdbe6f7);
        this.fillLight.intensity = 0.40;
        this.rimLight.color.set(0xeef4ff);
        this.rimLight.intensity = 0.68;
      } else {
        this.scene.environmentIntensity = 0.32;
        this.renderer.toneMappingExposure = 1.00;
        this.hemiLight.color.set(0xdce6f7);
        this.hemiLight.groundColor.set(0x232936);
        this.hemiLight.intensity = 0.45;
        this.keyLight.color.set(0xfff6ec);
        this.keyLight.intensity = 2.05;
        this.contactLight.intensity = 0.35;
        this.fillLight.color.set(0xb8d0f5);
        this.fillLight.intensity = 0.38;
        this.rimLight.color.set(0x8ab8ff);
        this.rimLight.intensity = 1.18;
      }
    }

    if (this.floorMesh && this.floorMesh.material instanceof THREE.MeshStandardMaterial) {
      this.floorMesh.material.color.set(palette.floor);
      this.floorMesh.material.roughness = isLight ? 0.94 : 0.92;
      this.floorMesh.material.metalness = isLight ? 0.0 : 0.04;
      this.floorMesh.material.needsUpdate = true;
    }
    if (this.shadowFloorMesh && this.shadowFloorMesh.material instanceof THREE.ShadowMaterial) {
      this.shadowFloorMesh.material.opacity = isLight ? 0.16 : 0.42;
      this.shadowFloorMesh.material.needsUpdate = true;
    }

    this.rebuildGridHelper(palette.gridPrimary, palette.gridSecondary, isLight ? 0.45 : 0.22);
    this.applyMuscleHighlights(this.lastActivePrimary, this.lastActiveSecondary);
  }

  public async loadManifest(manifestUrl: string, assetBaseUrl = "/assets"): Promise<MotionManifest> {
    this.assetBaseUrl = assetBaseUrl.trim();
    const res = await fetch(manifestUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
    }
    return this.useManifest(await res.json());
  }

  private async useManifest(manifest: MotionManifest): Promise<MotionManifest> {
    this.manifest = manifest;
    this.muscleZoneIndex.clear();
    this.manifest.muscle_zones.forEach((mz, idx) => {
      this.muscleZoneIndex.set(mz.id, idx + 1);
    });

    if (this.muscleMaskTexture) {
      this.muscleMaskTexture.dispose();
      this.muscleMaskTexture = null;
    }
    if (this.manifest.muscle_mask) {
      const maskUrl = resolveAssetUrl(this.assetBaseUrl, this.manifest.muscle_mask);
      const tex = await this.textureLoader.loadAsync(maskUrl);
      if (this.disposed) {
        tex.dispose();
        return manifest;
      }
      tex.flipY = false;
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      this.muscleMaskTexture = tex;
      const texImg = tex.image as { width?: number; height?: number } | undefined;
      this.muscleTexSizeUniform.value.set(texImg?.width || 1024, texImg?.height || 1024);
      this.muscleMaskUniform.value = tex;
      this.hasMuscleMaskUniform.value = 1.0;
    } else {
      this.muscleMaskUniform.value = this.fallbackMaskTexture;
      this.hasMuscleMaskUniform.value = 0.0;
    }

    return this.manifest;
  }

  private attachBodySurfaceShader(mat: THREE.MeshStandardMaterial): void {
    if (!this.bodyShellMaterials.some((entry) => entry.material === mat)) {
      this.bodyShellMaterials.push({
        material: mat,
        baseColor: mat.color.clone(),
        baseRoughness: mat.roughness,
      });
    }
    if (this.themePalette.id === "style-a2") {
      mat.color.set(this.themePalette.bodyClay);
      mat.roughness = 0.68;
    }
    if (mat.userData.__anatomyShaderAttached) {
      mat.needsUpdate = true;
      return;
    }
    mat.userData.__anatomyShaderAttached = true;

    mat.customProgramCacheKey = () => "anatomy-muscle-mask-v5";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFinish = this.surface.finish;
      shader.uniforms.uSkin = this.surface.skin;
      shader.uniforms.uShirt = this.surface.shirt;
      shader.uniforms.uCutawaySide = this.cutawaySide;
      shader.uniforms.uCutawayFocus = this.cutawayFocus;
      shader.uniforms.uShowSpine = this.showSpine;
      shader.uniforms.uShowSpineMuscles = this.showSpineMuscles;
      shader.uniforms.uShowAnkle = this.showAnkle;
      shader.uniforms.uShowKnee = this.showKnee;
      shader.uniforms.uShowHip = this.showHip;
      shader.uniforms.uShowLat = this.showLat;
      shader.uniforms.uGuidePoint = this.guidePoint;
      shader.uniforms.uMuscleMask = this.muscleMaskUniform;
      shader.uniforms.uMuscleTexSize = this.muscleTexSizeUniform;
      shader.uniforms.uHasMuscleMask = this.hasMuscleMaskUniform;
      shader.uniforms.uMuscleState = { value: this.muscleStateArray };
      shader.uniforms.uPrimaryColor = { value: this.primaryMuscleColor };
      shader.uniforms.uSecondaryColor = { value: this.secondaryMuscleColor };
      shader.uniforms.uJointBandColor = { value: this.jointBandColor };
      shader.uniforms.uJointBandStrength = this.jointBandUniform;
      shader.uniforms.uEmissiveScale = this.emissiveScaleUniform;

      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 restPosition;\nvarying vec2 vMuscleUv;\nvarying vec3 vRestPos;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMuscleUv = uv;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRestPos = restPosition;")
        .replace("#include <morphtarget_vertex>", "#include <morphtarget_vertex>" + pressMorphed)
        .replace("#include <skinning_vertex>", "#include <skinning_vertex>" + pressSkinned);

      const fragHeader = `
#include <common>
uniform float uCutawaySide;
uniform bool uCutawayFocus;
uniform bool uShowHip;
uniform bool uShowSpine;
uniform bool uShowSpineMuscles;
uniform bool uShowAnkle;
uniform bool uShowKnee;
uniform bool uShowLat;
uniform vec3 uGuidePoint;
uniform sampler2D uMuscleMask;
uniform vec2 uMuscleTexSize;
uniform float uHasMuscleMask;
uniform float uMuscleState[35];
uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
uniform vec3 uJointBandColor;
uniform float uJointBandStrength;
uniform float uEmissiveScale;
varying vec2 vMuscleUv;
varying vec3 vRestPos;

float bandMask(float dist, float halfWidth, float feather) {
  return 1.0 - smoothstep(halfWidth - feather, halfWidth + feather, abs(dist));
}

float evalJointBand(vec3 p) {
  if (uJointBandStrength < 0.001) return 0.0;
  float ax = abs(p.x);
  float neckGate = 1.0 - smoothstep(0.078, 0.096, ax);
  float neck = bandMask(p.y - 1.522, 0.009, 0.003) * neckGate;
  float waistGate = 1.0 - smoothstep(0.165, 0.195, ax);
  float waist = bandMask(p.y - 0.990, 0.011, 0.003) * waistGate;
  vec2 elbowDir = normalize(vec2(0.165, -0.986));
  float elbowDist = dot(vec2(ax, p.y) - vec2(0.2205, 1.1777), elbowDir);
  float elbowGate = smoothstep(0.155, 0.175, ax);
  float elbow = bandMask(elbowDist, 0.009, 0.003) * elbowGate;
  vec2 wristDir = normalize(vec2(0.140, -0.990));
  float wristDist = dot(vec2(ax, p.y) - vec2(0.2535, 0.9436), wristDir);
  float wristGate = smoothstep(0.195, 0.215, ax);
  float wrist = bandMask(wristDist, 0.008, 0.003) * wristGate;
  float knee = bandMask(p.y - 0.474, 0.010, 0.003);
  float ankle = bandMask(p.y - 0.088, 0.008, 0.003);
  float band = max(max(neck, waist), max(max(elbow, wrist), max(knee, ankle)));
  return clamp(band * uJointBandStrength, 0.0, 1.0);
}

${surfaceShader}
vec3 evalMuscleTexel(vec2 sampleUv) {
  vec3 raw = floor(texture2D(uMuscleMask, sampleUv).rgb * 255.0 + 0.5);
  float w1Lo = floor(raw.r / 64.0);
  float id1 = raw.r - w1Lo * 64.0;
  float w2Lo = floor(raw.g / 64.0);
  float id2 = raw.g - w2Lo * 64.0;
  float w1Hi = floor(raw.b / 16.0);
  float w2Hi = raw.b - w1Hi * 16.0;
  float w1 = (w1Hi * 4.0 + w1Lo) / 63.0;
  float w2 = (w2Hi * 4.0 + w2Lo) / 63.0;

  int i1 = int(clamp(id1 + 0.5, 0.0, 34.0));
  int i2 = int(clamp(id2 + 0.5, 0.0, 34.0));
  float st1 = uMuscleState[i1];
  float st2 = uMuscleState[i2];

  float p = (st1 > 1.5 ? w1 : 0.0) + (st2 > 1.5 ? w2 : 0.0);
  float s = ((st1 > 0.5 && st1 < 1.5) ? w1 : 0.0) + ((st2 > 0.5 && st2 < 1.5) ? w2 : 0.0);
  return vec3(clamp(p, 0.0, 1.0), clamp(s, 0.0, 1.0), max(w1, w2));
}

vec3 sampleMuscleStrength(vec2 uv) {
  if (uHasMuscleMask < 0.5) return vec3(0.0);
  vec2 texCoord = uv * uMuscleTexSize - 0.5;
  vec2 base = floor(texCoord);
  vec2 f = fract(texCoord);
  vec2 invSize = 1.0 / uMuscleTexSize;
  vec3 m00 = evalMuscleTexel((base + vec2(0.5, 0.5)) * invSize);
  vec3 m10 = evalMuscleTexel((base + vec2(1.5, 0.5)) * invSize);
  vec3 m01 = evalMuscleTexel((base + vec2(0.5, 1.5)) * invSize);
  vec3 m11 = evalMuscleTexel((base + vec2(1.5, 1.5)) * invSize);
  return mix(mix(m00, m10, f.x), mix(m01, m11, f.x), f.y);
}
`;

      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", fragHeader)
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
float musclePrim = 0.0, muscleSec = 0.0;
if (uShowSpine || uCutawaySide != 0.0) {
  // Anchor the opening to the same patch of skin through a turn.
  float x = vRestPos.x * uCutawaySide;
  vec2 p = vec2(x, vRestPos.y);
  float window;
  if (uShowSpine) {
    // The arms can cross both the upper spine and the pelvis in profile.
    window = max(smoothstep(0.77, 0.866, p.y) * (1.0 - smoothstep(1.475, 1.545, p.y)),
                 smoothstep(0.155, 0.198, abs(vRestPos.x)));
    // The thighs and heels project through the sacrum from behind.
    if (uShowSpineMuscles) window = max(window, 0.92 * (1.0 - smoothstep(0.82, 0.86, p.y)));
  } else if (uShowAnkle) {
    window = smoothstep(0.015, 0.053, x) * (1.0 - smoothstep(0.164, 0.247, p.y));
  } else if (uShowKnee) {
    window = smoothstep(0.012, 0.048, x) * (1.0 - smoothstep(0.086, 0.162, abs(p.y - 0.474)));
  } else if (uShowHip) {
    float basin = length((p - vec2(0.061, 0.945)) / vec2(0.181, 0.187));
    float thigh = length((p - vec2(0.105, 0.843)) / vec2(0.115, 0.192));
    window = (1.0 - smoothstep(0.67, 1.0, min(basin, thigh))) * (1.0 - smoothstep(0.181, 0.211, x));
  } else {
    float thorax = length((p - vec2(0.144, 1.354)) / vec2(0.158, 0.193));
    float arm = length((p - vec2(0.207, 1.332)) / vec2(0.089, 0.191));
    window = 1.0 - smoothstep(0.64, 1.06, min(thorax, arm));
    if (uShowLat) {
      vec2 trunk = (p - vec2(0.09, 1.18)) / vec2(0.13, 0.295);
      window = max(window, 1.0 - smoothstep(0.66, 1.02, length(trunk)));
    }
  }
  float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
  #ifdef FLIP_SIDED
    // A matte inner wall keeps pale bone legible against both backgrounds.
    diffuseColor.rgb = vec3(0.022, 0.032, 0.05);
    // Fade the back wall only within the gluteal fold, where it can
    // cross the sacrum. Keep the lining behind the entire raised thigh.
    float fold = (1.0 - smoothstep(0.012, 0.044, abs(x))) * smoothstep(0.82, 0.89, p.y)
               * (1.0 - smoothstep(-0.065, -0.012, vRestPos.z));
    float lining = uShowHip ? 1.0 - fold : 1.0 - smoothstep(0.14, 0.18, x);
    // Look through the arms while retaining the wall of the torso.
    if (uShowSpine) lining = 1.0 - smoothstep(0.12, 0.165, abs(vRestPos.x));
    // The inner skin of a nearer toe would hide the bones of its neighbors.
    if (uShowAnkle) lining = 1.0 - 0.94 * smoothstep(0.077, 0.108, vRestPos.z);
    // At deep bends the inner face of the crease can fold across the shaft.
    if (uShowKnee) lining = 1.0 - window * smoothstep(0.124, 0.145, x);
    diffuseColor.a = (uCutawayFocus ? 0.2 : 1.0) * lining;
  #else
    diffuseColor.a *= 1.0 - window * (0.93 - (uShowSpine || uShowHip || uShowKnee || uShowAnkle ? 0.12 : 0.26) * rim);
  #endif
} else {
  // Preserve the surface around the live landmark as the rest fades away.
  if (opacity < 1.0) {
    vec3 point = (viewMatrix * vec4(uGuidePoint, 1.0)).xyz;
    diffuseColor.a = mix(1.0, opacity, smoothstep(0.11, 0.31, distance(point, -vViewPosition)));
  }
  vec3 mStr = sampleMuscleStrength(vMuscleUv);
  diffuseColor.rgb = surfaceColor(diffuseColor.rgb, vRestPos, mStr.z);
  // Soft cavity shading in the hollow above the sculpted clavicle.
  // Follow refine_landmarks in bind space, under the highlight layer.
  if (uFinish == 0 || uFinish == 1) {
    float x = abs(vRestPos.x);
    float span = smoothstep(0.008, 0.043, x) * (1.0 - smoothstep(0.121, 0.173, x));
    float height = vRestPos.y - (1.402 + 0.33 * x);
    float hollow = 1.0 - smoothstep(0.0, 0.026, abs(height - 0.023));
    diffuseColor.rgb *= 1.0 - 0.33 * hollow * span * smoothstep(0.0, 0.065, vRestPos.z);
  }
  float jBand = evalJointBand(vRestPos);
  vec3 bandColor = uJointBandColor;
  if (uFinish == 2 && dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) < 0.12) {
    bandColor = vec3(0.46, 0.50, 0.53);
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, bandColor, jBand);
  musclePrim = clamp(mStr.x, 0.0, 1.0);
  muscleSec = clamp(mStr.y, 0.0, 1.0) * (1.0 - musclePrim);
  diffuseColor.rgb = mix(diffuseColor.rgb, uPrimaryColor, musclePrim * 0.86);
  diffuseColor.rgb = mix(diffuseColor.rgb, uSecondaryColor, muscleSec * 0.78);
}
`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
totalEmissiveRadiance += (uPrimaryColor * (musclePrim * 0.24) + uSecondaryColor * (muscleSec * 0.14)) * uEmissiveScale;
`
        );
    };
    mat.needsUpdate = true;
  }

  private clearCurrentFigure(): void {
    this.rightBlade = undefined;
    this.figureBuild = undefined;
    this.changeBuild = undefined;
    this.clearComparison();
    this.head = null;
    if (this.currentRoot) {
      this.scene.remove(this.currentRoot);
      this.disposeObjectSubtree(this.currentRoot);
      this.currentRoot = null;
    }
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    this.action = null;
    this.bodyShellMaterials = [];
    this.muscleMaterials.clear();
    this.restMuscleColors.clear();
    this.forearmBoneL = null;
    this.forearmBoneR = null;
    this.handBoneL = null;
    this.handBoneR = null;
    this.middleBoneL = null;
    this.pelvisBone = null;
    this.spineLumbarBone = null;
    this.middleBoneR = null;
    this.indexBoneL = null;
    this.indexBoneR = null;
    this.pinkyBoneL = null;
    this.pinkyBoneR = null;
    this.thighBoneL = null;
    this.thighBoneR = null;
    this.shinBoneL = null;
    this.shinBoneR = null;
  }

  private attachLoadedFigure(root: THREE.Object3D): void {
    this.currentRoot = root;
    this.scene.add(this.currentRoot);
    this.cutaway?.bindFigure(root);
    const head = root.getObjectByName("head");
    if (head) {
      // Cancel the head bone's bind tilt before applying the illustrated face offsets.
      this.head = { bone: head, inverseRest: head.getWorldQuaternion(new THREE.Quaternion()).normalize().invert() };
    }
    this.pelvisBone = this.currentRoot.getObjectByName("pelvis") ?? null;
    this.spineLumbarBone = this.currentRoot.getObjectByName("spine_lumbar_lower") ?? null;
    this.forearmBoneL = this.currentRoot.getObjectByName("forearm_L") ?? null;
    this.forearmBoneR = this.currentRoot.getObjectByName("forearm_R") ?? null;
    this.handBoneL = this.currentRoot.getObjectByName("hand_L") ?? null;
    this.handBoneR = this.currentRoot.getObjectByName("hand_R") ?? null;
    this.middleBoneL = this.currentRoot.getObjectByName("middle_01_L") ?? null;
    this.middleBoneR = this.currentRoot.getObjectByName("middle_01_R") ?? null;
    this.indexBoneL = this.currentRoot.getObjectByName("index_01_L") ?? null;
    this.indexBoneR = this.currentRoot.getObjectByName("index_01_R") ?? null;
    this.pinkyBoneL = this.currentRoot.getObjectByName("pinky_01_L") ?? null;
    this.pinkyBoneR = this.currentRoot.getObjectByName("pinky_01_R") ?? null;
    this.thighBoneL = this.currentRoot.getObjectByName("thigh_L") ?? null;
    this.thighBoneR = this.currentRoot.getObjectByName("thigh_R") ?? null;
    this.shinBoneL = this.currentRoot.getObjectByName("shin_L") ?? null;
    this.shinBoneR = this.currentRoot.getObjectByName("shin_R") ?? null;

    this.currentRoot.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (mat.name === "mat_body_shell") {
              // Clothing, joint bands and cutaways follow the original skin under any build.
              if (!mesh.geometry.hasAttribute("restPosition")) {
                mesh.geometry.setAttribute("restPosition", mesh.geometry.getAttribute("position"));
              }
              this.attachBodySurfaceShader(mat);
            } else if (mat.name.startsWith("mat_muscle_")) {
              const muscleId = mat.name.replace(/^mat_muscle_/, "");
              this.muscleMaterials.set(muscleId, mat);
              if (!this.restMuscleColors.has(muscleId)) {
                this.restMuscleColors.set(muscleId, mat.color.clone());
              }
            }
          }
        }
      }
    });
    if (this.cutaway) this.updateBodyShell();
  }

  private toDraftEntry(motion: MotionDocument): MotionEntry {
    const defaultMuscles = motion.muscles ?? { primary: [], secondary: [] };
    return {
      id: motion.id,
      name: motion.name,
      description: motion.description ?? "",
      glb: `${this.manifest?.base_figure ?? "base-figure.glb"}`,
      fps: motion.fps,
      duration_s: motion.duration_s,
      loop: motion.loop ?? true,
      ground_contact: motion.ground_contact ?? "both_feet",
      ...(motion.floor_pins !== undefined ? { floor_pins: motion.floor_pins } : {}),
      ...(motion.self_pins !== undefined ? { self_pins: motion.self_pins } : {}),
      ...(motion.gaze_target && { gaze_target: motion.gaze_target }),
      ...(motion.apparatus !== undefined ? { apparatus: motion.apparatus } : {}),
      ...(motion.surface_pins !== undefined ? { surface_pins: motion.surface_pins } : {}),
      ...(motion.accessories !== undefined ? { accessories: motion.accessories } : {}),
      category: motion.category,
      equipment: motion.equipment,
      focus: motion.focus,
      difficulty: motion.difficulty,
      tags: motion.tags,
      prop: motion.prop ?? "none",
      recommended_views: motion.recommended_views ?? ["three_quarter", "side_right", "front"],
      muscles: defaultMuscles,
      ...(motion.teaching !== undefined ? { teaching: motion.teaching } : {}),
      phases: motion.keyframes.map((kf) => ({
        t: kf.t,
        label: kf.label ?? "",
        cue: kf.cue ?? "",
        ...(kf.best_view !== undefined ? { best_view: kf.best_view } : {}),
        ...(kf.easing !== undefined ? { easing: kf.easing } : {}),
        ...(kf.heading_deg !== undefined ? { heading_deg: kf.heading_deg } : {}),
        ...(kf.shape_weights ? { shape_weights: { ...kf.shape_weights } } : {}),
        ...(kf.pelvis_offset_m !== undefined ? { pelvis_offset_m: kf.pelvis_offset_m } : {}),
        ...(kf.floor_pins !== undefined ? { floor_pins: kf.floor_pins } : {}),
        ...(kf.self_pins !== undefined ? { self_pins: kf.self_pins } : {}),
        ...(kf.surface_pins !== undefined ? { surface_pins: kf.surface_pins } : {}),
        active_muscles: kf.active_muscles ?? defaultMuscles,
        dofs: kf.dofs ?? {},
      })),
    };
  }

  public async loadRigSchema(schemaUrl?: string): Promise<RigSchema> {
    if (this.rigSchema && !schemaUrl) return this.rigSchema;
    const url = schemaUrl ?? resolveAssetUrl(this.assetBaseUrl, "rig-schema.json");
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch rig schema (${res.status}): ${url}`);
    }
    this.rigSchema = (await res.json()) as RigSchema;
    return this.rigSchema;
  }

  public async loadMotion(
    motionId: string,
    options: { preserveCamera?: boolean; isCanceled?: () => boolean } = {}
  ): Promise<MotionEntry> {
    if (!this.manifest) {
      throw new Error("Call loadManifest() before loadMotion()");
    }
    const entry = this.manifest.motions.find((m) => m.id === motionId);
    if (!entry) {
      throw new Error(`Unknown motion id: ${motionId}`);
    }

    if (options.isCanceled?.()) {
      return this.currentMotion ?? entry;
    }
    const seq = ++this.motionLoadSeq;
    const isStale = (): boolean => seq !== this.motionLoadSeq || Boolean(options.isCanceled?.());

    const ver = this.motionVersion.get(entry.id);
    const baseGlbUrl = resolveAssetUrl(this.assetBaseUrl, entry.glb);
    const url = ver ? `${baseGlbUrl}?v=${ver}` : baseGlbUrl;
    const gltf = await this.loader.loadAsync(url);
    if (isStale()) {
      return this.currentMotion ?? entry;
    }

    // Returning from Studio to inspect the same anatomy should keep the
    // displayed moment, even when the edited draft has a longer duration.
    const inspectionTime = this.cutaway && options.preserveCamera && this.draftMotion?.id === motionId
      ? Math.min(this.draftTime, entry.duration_s) : 0;
    this.solver = null;
    this.draftMotion = null;
    this.draftAnchors = null;
    this.lastDiagnostics = null;
    this.loopRange = null;
    this.clearCurrentFigure();
    this.attachLoadedFigure(gltf.scene);

    this.mixer = new THREE.AnimationMixer(this.currentRoot!);
    if (gltf.animations.length > 0) {
      this.action = this.mixer.clipAction(gltf.animations[0]);
      this.action.setLoop(entry.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      this.action.clampWhenFinished = !entry.loop;
      this.mixer.addEventListener("finished", () => {
        if (!this.loopRange) this.playing = false;
      });
      this.action.play();
      this.action.paused = !this.playing;
    }

    this.setMotionProps(entry);
    this.refreshMotionGuides();
    this.prepareExaminer();
    this.prepareSledTrack();
    if (this.action) this.action.time = inspectionTime;
    if (this.mixer) {
      this.mixer.update(0);
    }
    this.updateProps();
    this.frameLoadedMotion(options.preserveCamera);
    this.emitFrameState();
    return entry;
  }

  public async loadMotionDraft(
    motion: MotionDocument,
    options: { preserveCamera?: boolean; initialTime?: number; isCanceled?: () => boolean } = {}
  ): Promise<MotionEntry> {
    if (options.isCanceled?.()) {
      return this.currentMotion ?? this.toDraftEntry(motion);
    }
    const seq = ++this.motionLoadSeq;
    const isStale = (): boolean => seq !== this.motionLoadSeq || Boolean(options.isCanceled?.());

    const schema = await this.loadRigSchema();
    if (isStale()) {
      return this.currentMotion ?? this.toDraftEntry(motion);
    }
    if (!this.solver || !this.currentRoot) {
      const baseRel = this.manifest?.base_figure ?? "base-figure.glb";
      const gltf = await this.loader.loadAsync(resolveAssetUrl(this.assetBaseUrl, baseRel));
      if (isStale()) {
        return this.currentMotion ?? this.toDraftEntry(motion);
      }
      this.clearCurrentFigure();
      this.attachLoadedFigure(gltf.scene);
      this.solver = new RigSolver(schema, this.currentRoot!);
    }
    if (isStale()) {
      return this.currentMotion ?? this.toDraftEntry(motion);
    }

    this.draftMotion = motion;
    this.draftTime = Math.max(0, Math.min(motion.duration_s, options.initialTime ?? 0));
    this.loopRange = null;
    this.draftAnchors = this.solver.captureAnchors(motion);
    const entry = this.toDraftEntry(motion);
    this.setMotionProps(entry);
    this.refreshMotionGuides();
    this.prepareExaminer();
    this.prepareSledTrack();
    this.lastDiagnostics = this.solver.applyMotionAt(motion, this.draftAnchors, this.draftTime);

    this.updateProps();
    this.frameLoadedMotion(options.preserveCamera);
    this.emitFrameState();
    return entry;
  }

  public updateMotionDraft(
    motion: MotionDocument,
    options: { preserveTime?: boolean; recomputeAnchors?: boolean } = {}
  ): void {
    if (!this.solver) {
      throw new Error("Call loadMotionDraft() before updateMotionDraft()");
    }
    const needAnchors = options.recomputeAnchors ?? true;

    this.draftMotion = motion;
    this.setMotionProps(this.toDraftEntry(motion));
    // Keep the editor's view steady. Re-sample only when a fit is requested.
    this.framingPoints = null;
    if (!options.preserveTime) {
      this.draftTime = 0;
    } else {
      this.draftTime = Math.max(0, Math.min(motion.duration_s, this.draftTime));
    }

    if (this.loopRange) {
      const clampedEnd = Math.min(motion.duration_s, this.loopRange.end);
      const clampedStart = Math.min(this.loopRange.start, clampedEnd);
      if (clampedEnd - clampedStart < 0.02) {
        this.loopRange = null;
      } else {
        this.loopRange = {
          ...this.loopRange,
          start: clampedStart,
          end: clampedEnd,
        };
      }
    }

    if (needAnchors) {
      this.draftAnchors = this.solver.captureAnchors(motion);
    }
    this.refreshMotionGuides();
    this.prepareExaminer();
    this.prepareSledTrack();
    this.lastDiagnostics = this.solver.applyMotionAt(motion, this.draftAnchors!, this.draftTime);
    this.updateProps();
    this.emitFrameState();
  }

  public async exitDraftMode(
    motionId?: string,
    options: { preserveCamera?: boolean; isCanceled?: () => boolean } = {}
  ): Promise<void> {
    if (options.isCanceled?.()) {
      return;
    }
    this.motionLoadSeq += 1;
    const targetId = motionId ?? this.draftMotion?.id ?? this.manifest?.motions[0]?.id;
    this.solver = null;
    this.draftMotion = null;
    this.draftAnchors = null;
    this.lastDiagnostics = null;
    this.loopRange = null;
    if (targetId && this.manifest?.motions.some((m) => m.id === targetId)) {
      await this.loadMotion(targetId, options);
    }
  }

  public isDraftMode(): boolean {
    return this.solver !== null && this.draftMotion !== null;
  }

  public getDiagnostics(): PoseDiagnostics | null {
    return this.lastDiagnostics;
  }

  public getRigSchema(): RigSchema | null {
    return this.rigSchema;
  }

  public getDraftMotion(): MotionDocument | null {
    return this.draftMotion;
  }

  public sampleDraftAt(t: number): SampledPose | null {
    return this.solver && this.draftMotion ? this.solver.sampleMotionAt(this.draftMotion, t) : null;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  private setupProps(): void {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xa4aebc, roughness: 0.36, metalness: 0.68 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x5c6674, roughness: 0.48, metalness: 0.55 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x465769, roughness: 0.85, metalness: 0.1 });

    const barGroup = new THREE.Group();
    const shaftGeo = new THREE.CylinderGeometry(0.014, 0.014, 2.0, 24);
    shaftGeo.rotateZ(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeo, steelMat);
    shaft.castShadow = true;
    barGroup.add(shaft);

    const collarGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.036, 20);
    collarGeo.rotateZ(Math.PI / 2);
    this.barbellPlates = new THREE.Group();
    const plateGeo = new THREE.CylinderGeometry(BARBELL_PLATE_RADIUS, BARBELL_PLATE_RADIUS, 0.034, 32);
    plateGeo.rotateZ(Math.PI / 2);
    for (const sign of [-1, 1]) {
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.position.x = sign * 0.58;
      collar.castShadow = true;
      barGroup.add(collar);

      const plate = new THREE.Mesh(plateGeo, plateMat);
      plate.position.x = sign * 0.65;
      plate.castShadow = true;
      plate.receiveShadow = true;
      this.barbellPlates.add(plate);
    }
    barGroup.add(this.barbellPlates);
    barGroup.visible = false;
    this.barbellGroup = barGroup;
    this.propGroup.add(barGroup);

    const strapMat = new THREE.MeshStandardMaterial({ color: 0x2f3747, roughness: 0.82, metalness: 0.08 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xf5b642, roughness: 0.55, metalness: 0.15 });
    const trx = new THREE.Group();

    const anchorBeamGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.64, 16);
    anchorBeamGeo.rotateZ(Math.PI / 2);
    const anchorBeam = new THREE.Mesh(anchorBeamGeo, collarMat);
    anchorBeam.position.set(0, TRX_ANCHOR_L.y, TRX_ANCHOR_L.z);
    this.trxAnchorBeam = anchorBeam;
    trx.add(anchorBeam);

    const strapGeo = new THREE.CylinderGeometry(0.010, 0.010, 1.0, 12);
    this.trxStrapL = new THREE.Mesh(strapGeo, strapMat);
    this.trxStrapR = new THREE.Mesh(strapGeo, strapMat);
    this.trxStrapL.castShadow = true;
    this.trxStrapR.castShadow = true;
    trx.add(this.trxStrapL, this.trxStrapR);

    const handleGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.13, 16);
    handleGeo.rotateZ(Math.PI / 2);
    this.trxHandleL = new THREE.Mesh(handleGeo, handleMat);
    this.trxHandleR = new THREE.Mesh(handleGeo, handleMat);
    this.trxHandleL.castShadow = true;
    this.trxHandleR.castShadow = true;
    trx.add(this.trxHandleL, this.trxHandleR);

    trx.visible = false;
    this.trxGroup = trx;
    this.propGroup.add(trx);
    this.propGroup.add(this.apparatusGroup);
    this.propGroup.add(this.accessoryGroup);
  }

  private syncApparatusProps(): void {
    const list = this.currentMotion?.apparatus ?? [];
    const tilting = this.currentMotion?.tags?.includes("tilting-platform");
    const toePress = this.currentMotion?.tags?.includes("standing-hallux-press");
    const chair = romanChair(this.currentMotion);
    const bench = inclineBench(this.currentMotion);
    const stand = rack(this.currentMotion);
    const cable = cableUnit(this.currentMotion);
    const station = tower(this.currentMotion);
    const key = list.length > 0 ? JSON.stringify([list, tilting, toePress, !!chair, !!cable]) : "";
    if (key !== this.apparatusKey) {
      this.apparatusKey = key;
      this.disposeObjectSubtree(this.apparatusGroup);
      this.apparatusGroup.clear();
      this.toePressArrow = null;

      const defaults: Record<string, { size: [number, number, number]; pos: [number, number, number] }> = {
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

      const padMat = new THREE.MeshStandardMaterial({ color: 0x364250, roughness: 0.76, metalness: 0.08 });
      const boxMat = new THREE.MeshStandardMaterial({ color: 0x495d73, roughness: 0.84, metalness: 0.06 });
      const steelDarkMat = new THREE.MeshStandardMaterial({ color: 0x1c2330, roughness: 0.46, metalness: 0.62 });
      const barMat = new THREE.MeshStandardMaterial({ color: 0xb4becb, roughness: 0.3, metalness: 0.76 });
      const knurlMat = new THREE.MeshStandardMaterial({ color: 0x566070, roughness: 0.52, metalness: 0.5 });
      const wedgeMat = new THREE.MeshStandardMaterial({ color: 0x495d73, roughness: 0.86, metalness: 0.06 });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.94, metalness: 0.02 });
      const yogaBlockMat = new THREE.MeshStandardMaterial({ color: 0x3b6e82, roughness: 0.86, metalness: 0.02 });
      const wallMat = new THREE.MeshStandardMaterial({
        color: 0x6f84a6,
        roughness: 0.35,
        metalness: 0.05,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      });

      for (const item of list) {
        const defs = defaults[item.kind] ?? defaults.box;
        const pos = item.position_m ?? defs.pos;
        const size = item.size_m ?? defs.size;
        const [w, d, h] = size;

        const grp = new THREE.Group();
        grp.position.set(pos[0], pos[2], -pos[1]);
        grp.rotation.y = THREE.MathUtils.degToRad(item.yaw_deg ?? 0);

        if (stand?.parts.has(item)) {
          addRackPart(grp, stand, item);
        } else if (station?.parts.has(item)) {
          addTowerPart(grp, station, item);
        } else if (bench && (item === bench.seat || item === bench.back)) {
          addBenchPart(grp, bench, item === bench.seat, steelDarkMat, padMat);
        } else if (cable && item === cable.rail) {
          addCableRail(grp, cable);
        } else if (chair && item === chair.base) {
          addChairFrame(grp, chair, steelDarkMat);
        } else if (chair && item === chair.pad) {
          addThighPad(grp, chair, w, d, steelDarkMat, padMat);
        } else if (chair && item === chair.plate) {
          addFootplate(grp, chair, w, d, steelDarkMat, gripMat);
        } else if (chair && item === chair.bar) {
          addRestraint(grp, chair, steelDarkMat, barMat, padMat);
        } else if (item.kind === "stability_ball" || item.kind === "balance_dome" || item.kind === "balance_platform") {
          addBallSupport(grp, item.kind, w, d, h);
        } else if (item.kind === "foam_roller") {
          grp.add(createFoamRoller(w, d, h, !!item.travel));
        } else if (item.kind === "bench" && ["bed", "chair_seat", "armchair"].includes(item.id)) {
          addTransferSupport(grp, item.id, w, d, h);
        } else if (item.kind === "bench") {
          const padH = Math.min(0.065, h * 0.4);
          const pad = new THREE.Mesh(new THREE.BoxGeometry(w, padH, d), padMat);
          pad.position.set(0, h - padH * 0.5, 0);
          pad.castShadow = true;
          pad.receiveShadow = true;
          grp.add(pad);

          const frameH = Math.max(0.02, h - padH);
          const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, d * 0.78), steelDarkMat);
          spine.position.set(0, h - padH - 0.025, 0);
          spine.castShadow = true;
          grp.add(spine);

          for (const zSign of [-1, 1]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, frameH, 0.05), steelDarkMat);
            post.position.set(0, frameH * 0.5, zSign * d * 0.34);
            post.castShadow = true;
            grp.add(post);

            const foot = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.024, 0.05), steelDarkMat);
            foot.position.set(0, 0.012, zSign * d * 0.34);
            foot.castShadow = true;
            foot.receiveShadow = true;
            grp.add(foot);
          }
        } else if (item.kind === "box") {
          const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
          box.position.set(0, h * 0.5, 0);
          box.castShadow = true;
          box.receiveShadow = true;
          grp.add(box);
          if (item.id !== "knee_pad") {
            for (const xSign of [-1, 1]) {
              const trim = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, d * 0.32), steelDarkMat);
              trim.position.set(xSign * (w * 0.5 + 0.002), h * 0.78, 0);
              grp.add(trim);
            }
          }
        } else if (item.kind === "wall") {
          const panelGeo = new THREE.BoxGeometry(w, h, d);
          const panel = new THREE.Mesh(panelGeo, wallMat);
          panel.position.set(0, h * 0.5, 0);
          grp.add(panel);

          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(panelGeo),
            new THREE.LineBasicMaterial({ color: 0x8ea7cf, transparent: true, opacity: 0.45 })
          );
          edges.position.copy(panel.position);
          grp.add(edges);

          const tickVerts: number[] = [];
          const zFront = d * 0.5 + 0.002;
          for (let yTick = 0.25; yTick < h - 0.05; yTick += 0.25) {
            tickVerts.push(-w * 0.46, yTick, zFront, w * 0.46, yTick, zFront);
          }
          if (tickVerts.length > 0) {
            const tickGeo = new THREE.BufferGeometry();
            tickGeo.setAttribute("position", new THREE.Float32BufferAttribute(tickVerts, 3));
            grp.add(
              new THREE.LineSegments(
                tickGeo,
                new THREE.LineBasicMaterial({ color: 0x7c97c2, transparent: true, opacity: 0.26 })
              )
            );
          }
        } else if (item.kind === "bar") {
          const barR = Math.max(0.01, 0.5 * d);
          const barGeo = new THREE.CylinderGeometry(barR, barR, w, 24);
          barGeo.rotateZ(Math.PI / 2);
          const bar = new THREE.Mesh(barGeo, barMat);
          bar.castShadow = true;
          grp.add(bar);

          const knurlGeo = new THREE.CylinderGeometry(barR * 1.12, barR * 1.12, 0.16, 20);
          knurlGeo.rotateZ(Math.PI / 2);
          for (const xSign of [-1, 1]) {
            const knurl = new THREE.Mesh(knurlGeo, knurlMat);
            knurl.position.x = xSign * Math.min(0.28, w * 0.3);
            knurl.castShadow = true;
            grp.add(knurl);
          }

          const postH = Math.max(0.2, pos[2]);
          const postGeo = new THREE.CylinderGeometry(0.018, 0.018, postH, 16);
          const flangeGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.016, 20);
          for (const xSign of [-1, 1]) {
            const post = new THREE.Mesh(postGeo, steelDarkMat);
            post.position.set(xSign * (0.5 * w), -0.5 * postH, 0);
            post.castShadow = true;
            grp.add(post);

            const flange = new THREE.Mesh(flangeGeo, steelDarkMat);
            flange.position.set(xSign * (0.5 * w), -postH + 0.008, 0);
            flange.receiveShadow = true;
            grp.add(flange);
          }
        } else if (item.kind === "slant_board") {
          const theta = THREE.MathUtils.degToRad(item.slope_deg ?? 20);
          const rise = d * Math.tan(theta);
          const lip = Math.max(0.008, h - rise);
          const halfD = 0.5 * d;
          const shape = new THREE.Shape();
          shape.moveTo(-halfD, 0);
          shape.lineTo(halfD, 0);
          shape.lineTo(halfD, lip);
          shape.lineTo(-halfD, lip + rise);
          shape.closePath();

          const wedgeGeo = new THREE.ExtrudeGeometry(shape, { depth: w, steps: 1, bevelEnabled: false });
          wedgeGeo.translate(0, 0, -0.5 * w);
          wedgeGeo.rotateY(-Math.PI / 2);
          wedgeGeo.computeVertexNormals();
          const wedge = new THREE.Mesh(wedgeGeo, wedgeMat);
          wedge.castShadow = true;
          wedge.receiveShadow = true;
          grp.add(wedge);

          const deckLen = Math.hypot(d, rise);
          const deck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.004, deckLen * 0.96), gripMat);
          deck.position.set(0, lip + 0.5 * rise + 0.001, 0);
          deck.rotation.x = theta;
          deck.receiveShadow = true;
          grp.add(deck);
        } else if (item.kind === "yoga_block" && item.look === "towel") {
          grp.add(createTowel(w, d, h));
        } else if (item.kind === "yoga_block") {
          const blk = new THREE.Mesh(createRoundedBlockGeometry(w, d, h), yogaBlockMat);
          blk.castShadow = true;
          blk.receiveShadow = true;
          grp.add(blk);
          if (toePress && item.id === "toe_support") {
            this.toePressArrow = createToePressArrow(h, d);
            grp.add(this.toePressArrow);
          }
        } else if (item.kind === "pole") {
          const poleR = Math.max(0.01, 0.5 * Math.max(w, d));
          const isDowel = h <= 1.3;
          const woodMat = new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.72, metalness: 0.02 });
          const shaftMat = isDowel ? woodMat : steelDarkMat;
          const shaftLen = Math.max(0.001, h - 0.02);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(poleR, poleR * (isDowel ? 1.0 : 0.86), shaftLen, 18), shaftMat);
          shaft.position.set(0, 0.5 * shaftLen + 0.01, 0);
          shaft.castShadow = true;
          grp.add(shaft);

          const footCap = new THREE.Mesh(new THREE.CylinderGeometry(poleR * 1.18, poleR * 1.28, 0.026, 16), gripMat);
          footCap.position.set(0, 0.013, 0);
          footCap.castShadow = true;
          grp.add(footCap);

          const topCap = new THREE.Mesh(new THREE.CylinderGeometry(poleR * 1.12, poleR * 1.06, 0.024, 16), gripMat);
          topCap.position.set(0, h - 0.012, 0);
          topCap.castShadow = true;
          grp.add(topCap);

          if (!isDowel) {
            const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.008, 16), gripMat);
            basket.position.set(0, 0.048, 0);
            grp.add(basket);

            const gripTop = h - 0.024;
            const gripBot = Math.max(0.55, h - 0.58);
            const gripLen = Math.max(0.14, gripTop - gripBot);
            const grip = new THREE.Mesh(new THREE.CylinderGeometry(poleR * 1.24, poleR * 1.22, gripLen, 18), gripMat);
            grip.position.set(0, gripBot + 0.5 * gripLen, 0);
            grip.castShadow = true;
            grp.add(grip);
          }
        }

        this.apparatusGroup.add(grp);
      }
    }
    this.apparatusGroup.children.forEach((group, i) => {
      group.visible = this.props?.apparatus[i]?.visible ?? true;
    });
    this.apparatusGroup.visible = this.showProps && list.length > 0;
    this.updateStepOpacity();
  }

  private updateStepOpacity(): void {
    if (!this.currentMotion?.id.endsWith("-heel-drop-off-a-step")) return;
    const sole = this.cutaway?.region === "ankle" && this.cutaway.layer === "fascia";
    const index = this.currentMotion.apparatus?.findIndex(item => item.kind === "box" && item.id === "step");
    const step = this.apparatusGroup.children[index ?? -1];
    step?.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh) || mesh.material.transparent === sole) return;
      mesh.material.transparent = sole;
      mesh.material.depthWrite = !sole;
      mesh.material.opacity = sole ? 0.13 : 1;
      mesh.material.needsUpdate = true;
    });
  }

  private createDumbbellMesh(): THREE.Group {
    const grp = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: 0.34, metalness: 0.72 });
    const hexMat = new THREE.MeshStandardMaterial({ color: 0x405263, roughness: 0.82, metalness: 0.08 });
    const handleGeo = new THREE.CylinderGeometry(0.0155, 0.0155, 0.135, 18);
    handleGeo.rotateZ(Math.PI / 2);
    const handle = new THREE.Mesh(handleGeo, steelMat);
    handle.castShadow = true;
    grp.add(handle);

    const headGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.072, 6);
    headGeo.rotateZ(Math.PI / 2);
    const ringGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.014, 16);
    ringGeo.rotateZ(Math.PI / 2);
    for (const sign of [-1, 1]) {
      const head = new THREE.Mesh(headGeo, hexMat);
      head.position.x = sign * 0.098;
      head.castShadow = true;
      head.receiveShadow = true;
      grp.add(head);

      const collar = new THREE.Mesh(ringGeo, steelMat);
      collar.position.x = sign * 0.064;
      grp.add(collar);
    }
    return grp;
  }

  private createKettlebellMesh(extraHandle = 0): THREE.Group {
    const grp = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x4a6074, roughness: 0.68, metalness: 0.34 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x5c6676, roughness: 0.42, metalness: 0.56 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x2fa4b8, roughness: 0.55, metalness: 0.12 });

    const profile = [
      new THREE.Vector2(0.0, -0.212),
      new THREE.Vector2(0.048, -0.212),
      new THREE.Vector2(0.056, -0.204),
      new THREE.Vector2(0.080, -0.175),
      new THREE.Vector2(0.090, -0.138),
      new THREE.Vector2(0.084, -0.098),
      new THREE.Vector2(0.064, -0.064),
      new THREE.Vector2(0.032, -0.050),
      new THREE.Vector2(0.0, -0.050),
    ];
    const bellGeo = new THREE.LatheGeometry(profile, 24);
    const bell = new THREE.Mesh(bellGeo, ironMat);
    bell.position.y = -extraHandle;
    bell.castShadow = true;
    bell.receiveShadow = true;
    grp.add(bell);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.074, -0.070 - extraHandle, 0),
      new THREE.Vector3(-0.082, -0.026, 0),
      new THREE.Vector3(-0.068, 0.0, 0),
      new THREE.Vector3(0.0, 0.0, 0),
      new THREE.Vector3(0.068, 0.0, 0),
      new THREE.Vector3(0.082, -0.026, 0),
      new THREE.Vector3(0.074, -0.070 - extraHandle, 0),
    ]);
    const handleGeo = new THREE.TubeGeometry(curve, 28, 0.0145, 14, false);
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.castShadow = true;
    grp.add(handle);

    const ringGeo = new THREE.TorusGeometry(0.016, 0.003, 10, 18);
    ringGeo.rotateX(Math.PI / 2);
    for (const sign of [-1, 1]) {
      const ring = new THREE.Mesh(ringGeo, accentMat);
      ring.position.set(sign * 0.075, -0.058 - extraHandle, 0);
      grp.add(ring);
    }
    return grp;
  }

  private createIndianClubMesh(): THREE.Group {
    const grp = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5832, roughness: 0.62, metalness: 0.04 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1d232c, roughness: 0.9, metalness: 0.02 });
    const profile = [
      new THREE.Vector2(0.0, -0.068),
      new THREE.Vector2(0.017, -0.064),
      new THREE.Vector2(0.018, -0.052),
      new THREE.Vector2(0.014, -0.042),
      new THREE.Vector2(0.014, 0.048),
      new THREE.Vector2(0.017, 0.080),
      new THREE.Vector2(0.026, 0.145),
      new THREE.Vector2(0.039, 0.220),
      new THREE.Vector2(0.041, 0.275),
      new THREE.Vector2(0.034, 0.320),
      new THREE.Vector2(0.020, 0.346),
      new THREE.Vector2(0.0, 0.354),
    ];
    const club = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), woodMat);
    club.castShadow = true;
    grp.add(club);

    const gripSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0148, 0.0148, 0.09, 18), gripMat);
    gripSleeve.position.y = 0.003;
    grp.add(gripSleeve);
    return grp;
  }

  private createYogaBlockMesh(w = 0.23, d = 0.15, h = 0.09): THREE.Group {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x3b6e82, roughness: 0.86, metalness: 0.02 });
    const geo = createRoundedBlockGeometry(w, d, h);
    geo.translate(0, -0.5 * h, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
    return grp;
  }

  private createSandbagMesh(): THREE.Group {
    const grp = new THREE.Group();
    const canvasMat = new THREE.MeshStandardMaterial({ color: 0x2d353e, roughness: 0.88, metalness: 0.04 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.82, metalness: 0.08 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x3b6e82, roughness: 0.78, metalness: 0.05 });

    const bodyGeo = createRoundedBlockGeometry(0.22, 0.115, 0.068);
    bodyGeo.translate(0, -0.034, 0);
    const body = new THREE.Mesh(bodyGeo, canvasMat);
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    const strapGeo = new THREE.BoxGeometry(0.022, 0.074, 0.122);
    for (const xOff of [-0.070, 0.070]) {
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.position.set(xOff, 0, 0);
      strap.castShadow = true;
      grp.add(strap);
    }

    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.008, 0.045), accentMat);
    patch.position.set(0, 0.035, 0);
    grp.add(patch);
    return grp;
  }

  private createDowelBinding(spec: AccessorySpec): AccessoryBinding {
    const grp = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.72, metalness: 0.02 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1d232d, roughness: 0.9, metalness: 0.02 });
    const shaftGeo = new THREE.CylinderGeometry(0.0135, 0.0135, 1.0, 18);
    shaftGeo.rotateZ(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeo, woodMat);
    shaft.castShadow = true;
    grp.add(shaft);
    if (this.currentMotion?.tags?.includes("padded-bar")) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.48, 24), capMat);
      pad.rotation.z = Math.PI / 2;
      pad.castShadow = true;
      grp.add(pad);
    }

    const capGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.024, 16);
    capGeo.rotateZ(Math.PI / 2);
    const capL = new THREE.Mesh(capGeo, capMat);
    const capR = new THREE.Mesh(capGeo, capMat);
    capL.castShadow = true;
    capR.castShadow = true;
    grp.add(capL, capR);
    return { spec, objs: [grp], shaftMesh: shaft, capL, capR };
  }

  private createThighBandBinding(spec: AccessorySpec): AccessoryBinding {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(BAND_ARC_POINTS * 2 * BAND_ROWS * 3);
    const indices: number[] = [];
    const ringCount = BAND_ARC_POINTS * 2;
    for (let i = 0; i < ringCount; i++) {
      const a = i * BAND_ROWS, b = ((i + 1) % ringCount) * BAND_ROWS;
      for (let row = 0; row < BAND_ROWS - 1; row++) {
        indices.push(a + row, a + row + 1, b + row, b + row, a + row + 1, b + row + 1);
      }
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2fa4b8,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return { spec, objs: [mesh], bandMesh: mesh };
  }

  // Sample the solved pelvis before restoring the requested pose. Rebuild when a
  // draft changes, even when the accessory list and its meshes stay the same.
  private prepareSledTrack(): void {
    const pelvis = this.pelvisBone;
    this.sledTrack = [];
    if (!pelvis || !this.currentMotion?.accessories?.some(a => a.kind === "sled")) return;
    this.sledTrack = sledTravel(this.currentMotion, time => {
      if (this.solver && this.draftMotion && this.draftAnchors) {
        this.solver.applyMotionAt(this.draftMotion, this.draftAnchors, time);
      } else if (this.action && this.mixer) {
        this.action.time = time;
        this.mixer.update(0);
      }
      return pelvis.getWorldPosition(new THREE.Vector3());
    });
    if (this.action) this.action.time = 0;
  }

  private syncAccessories(): void {
    const list = this.currentMotion?.accessories ?? [];
    const padded = this.currentMotion?.tags?.includes("padded-bar");
    const wrist = this.currentMotion?.tags?.includes("wrist-traction");
    const forefootResistance = this.currentMotion?.tags?.includes("forefoot-resistance");
    const overhead = this.currentMotion?.tags?.includes("kettlebell-overhead");
    const cable = cableUnit(this.currentMotion);
    const key = list.length > 0 || wrist ? JSON.stringify([list, padded, wrist, forefootResistance, overhead, !!cable]) : "";
    if (key !== this.accessoryKey) {
      this.accessoryKey = key;
      this.disposeObjectSubtree(this.accessoryGroup);
      this.accessoryGroup.clear();
      this.wristArrow = wrist ? tractionArrow() : null;
      if (this.wristArrow) this.accessoryGroup.add(this.wristArrow);
      this.accessoryBindings = [];

      for (const spec of list) {
        let binding: AccessoryBinding;
        if (spec === cable?.line) {
          binding = { spec, objs: createCableHandle(), cable: true };
        } else if (isTrainingProp(spec)) {
          binding = { spec, objs: createTrainingProp(spec, forefootResistance) };
        } else if (spec.kind === "dumbbell") {
          const objs =
            spec.attach === "both_hands" && !heldByEnds(spec)
              ? [this.createDumbbellMesh(), this.createDumbbellMesh()]
              : [this.createDumbbellMesh()];
          binding = { spec, objs };
        } else if (spec.kind === "kettlebell") {
          // Leave a hand-sized window between the grip and the iron at lockout.
          const objs = [this.createKettlebellMesh(overhead && spec.attach !== "both_hands" ? 0.044 : 0)];
          binding = { spec, objs };
        } else if (spec.kind === "indian_club") {
          const objs =
            spec.attach === "both_hands"
              ? [this.createIndianClubMesh(), this.createIndianClubMesh()]
              : [this.createIndianClubMesh()];
          binding = { spec, objs };
        } else if (spec.kind === "yoga_block") {
          if (spec.attach === "both_hands") {
            binding = { spec, objs: [this.createYogaBlockMesh(0.23, 0.15, 0.09), this.createYogaBlockMesh(0.23, 0.15, 0.09)] };
          } else if (spec.attach === "between_knees") {
            binding = { spec, objs: [this.createYogaBlockMesh(0.088, 0.18, 0.145)] };
          } else {
            binding = { spec, objs: [this.createYogaBlockMesh(0.23, 0.15, 0.09)] };
          }
        } else if (spec.kind === "thigh_band") {
          binding = this.createThighBandBinding(spec);
        } else if (spec.kind === "sled") {
          binding = { spec, objs: [new Sled()] };
        } else if (spec.kind === "cane") {
          binding = { spec, objs: [new Cane()] };
        } else if (spec.kind === "sandbag") {
          binding = { spec, objs: [this.createSandbagMesh()] };
        } else {
          binding = this.createDowelBinding(spec);
        }

        for (const obj of binding.objs) {
          this.accessoryGroup.add(obj);
        }
        this.accessoryBindings.push(binding);
      }
    }
    this.accessoryGroup.visible =
      this.showProps && this.accessoryGroup.children.length > 0 && Boolean(this.currentRoot);
  }

  private getHandBasis(side: "L" | "R"): HandBasis | null {
    const handB = side === "L" ? this.handBoneL : this.handBoneR;
    const midB = side === "L" ? this.middleBoneL : this.middleBoneR;
    const idxB = side === "L" ? this.indexBoneL : this.indexBoneR;
    const pnkB = side === "L" ? this.pinkyBoneL : this.pinkyBoneR;
    const elbB = side === "L" ? this.forearmBoneL : this.forearmBoneR;
    if (!handB || !midB || !idxB || !pnkB || !elbB) return null;

    const wrist = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const idx = new THREE.Vector3();
    const pnk = new THREE.Vector3();
    const elb = new THREE.Vector3();
    handB.getWorldPosition(wrist);
    midB.getWorldPosition(mid);
    idxB.getWorldPosition(idx);
    pnkB.getWorldPosition(pnk);
    elbB.getWorldPosition(elb);

    const fingerRaw = mid.clone().sub(wrist);
    const radialRaw = idx.clone().sub(pnk);
    if (fingerRaw.lengthSq() < 1e-8 || radialRaw.lengthSq() < 1e-8) return null;
    const fingerDir = fingerRaw.normalize();
    const radialDir = radialRaw.normalize();
    const palmNormal =
      side === "L"
        ? new THREE.Vector3().crossVectors(fingerDir, radialDir).normalize()
        : new THREE.Vector3().crossVectors(radialDir, fingerDir).normalize();
    const fingerOrtho =
      side === "L"
        ? new THREE.Vector3().crossVectors(radialDir, palmNormal).normalize()
        : new THREE.Vector3().crossVectors(palmNormal, radialDir).normalize();
    const palmCenter = wrist.clone().lerp(mid, 0.7).addScaledVector(palmNormal, 0.022);
    const armDir = wrist.clone().sub(elb).normalize();
    return { palmCenter, fingerDir: fingerOrtho, radialDir, palmNormal, armDir };
  }

  private updateThighBandGeometry(binding: AccessoryBinding, bandMesh: THREE.Mesh): void {
    if (!this.thighBoneL || !this.thighBoneR || !this.shinBoneL || !this.shinBoneR) return;
    const thL = new THREE.Vector3();
    const thR = new THREE.Vector3();
    const shL = new THREE.Vector3();
    const shR = new THREE.Vector3();
    this.thighBoneL.getWorldPosition(thL);
    this.thighBoneR.getWorldPosition(thR);
    this.shinBoneL.getWorldPosition(shL);
    this.shinBoneR.getWorldPosition(shR);

    const body = this.currentRoot?.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh | undefined;
    if (!binding.bandFit || binding.bandFit.body !== body) binding.bandFit = { body, fit: thighBand(body) };
    binding.bandFit.fit(bandMesh.geometry.getAttribute("position") as THREE.BufferAttribute, thL, shL, thR, shR);
    bandMesh.geometry.computeVertexNormals();
  }

  private updateAccessories(): void {
    if (!this.showProps || this.accessoryBindings.length === 0 || !this.currentRoot) return;
    this.currentRoot.updateWorldMatrix(true, true);
    const basisL = this.getHandBasis("L");
    const basisR = this.getHandBasis("R");
    const cable = cableUnit(this.currentMotion);

    for (const [i, b] of this.accessoryBindings.entries()) {
      const { spec, objs } = b;
      const visible = this.props?.accessories[i]?.visible ?? true;
      for (const obj of objs) obj.visible = visible;
      if (!visible) continue;
      if (cable && b.cable) {
        const hand = spec.attach === "hand_L" ? basisL : basisR;
        const rail = this.apparatusGroup.children[this.currentMotion!.apparatus!.indexOf(cable.rail)];
        if (hand) updateCableHandle(objs, cable, rail?.getObjectByName("cable_pulley"), hand);
      } else if (isTrainingProp(spec)) {
        if (basisL && basisR) {
          updateTrainingProp(spec, objs, this.currentRoot, basisL.palmCenter, basisR.palmCenter,
            this.currentMotion?.apparatus, this.currentMotion?.tags);
        }
      } else if (heldByEnds(spec)) {
        // One rigid dumbbell midway between the palms, along the line joining them.
        // The hands set the spacing: 268 mm between the outer faces of the heads.
        if (!basisL || !basisR || !objs[0]) continue;
        objs[0].position.copy(basisL.palmCenter).add(basisR.palmCenter).multiplyScalar(0.5);
        objs[0].quaternion.copy(makeBasisQuatXFirst(
          basisL.palmCenter.clone().sub(basisR.palmCenter), basisL.fingerDir.clone().add(basisR.fingerDir)));
      } else if (spec.kind === "dumbbell") {
        const sides: Array<HandBasis | null> =
          spec.attach === "hand_L" ? [basisL] : spec.attach === "hand_R" ? [basisR] : [basisL, basisR];
        sides.forEach((hb, idx) => {
          const obj = objs[idx];
          if (!obj || !hb) return;
          obj.position.copy(hb.palmCenter);
          // Place the 31 mm handle inside the authored curl, clear of the palm.
          if (this.currentMotion?.tags?.includes("dumbbell-grip")) {
            obj.position.addScaledVector(hb.palmNormal, 0.007).addScaledVector(hb.fingerDir, 0.006);
          }
          obj.quaternion.copy(makeBasisQuatXFirst(hb.radialDir, hb.palmNormal));
        });
      } else if (spec.kind === "indian_club") {
        const sides: Array<HandBasis | null> =
          spec.attach === "hand_L" ? [basisL] : spec.attach === "hand_R" ? [basisR] : [basisL, basisR];
        sides.forEach((hb, idx) => {
          const obj = objs[idx];
          if (!obj || !hb) return;
          obj.position.copy(hb.palmCenter);
          obj.quaternion.copy(makeBasisQuatYFirst(hb.radialDir, hb.fingerDir));
        });
      } else if (spec.kind === "kettlebell") {
        const obj = objs[0];
        if (!obj) continue;
        if (spec.attach === "both_hands") {
          if (!basisL || !basisR) continue;
          const mid = basisL.palmCenter.clone().add(basisR.palmCenter).multiplyScalar(0.5);
          const handleAxis = basisL.palmCenter.clone().sub(basisR.palmCenter);
          if (handleAxis.lengthSq() < 1e-6) handleAxis.set(1, 0, 0);
          else handleAxis.normalize();
          const avgArm = basisL.armDir.clone().add(basisR.armDir).normalize();
          const gobletBlend = THREE.MathUtils.smoothstep(avgArm.y, 0.35, 0.55);
          const swingDir = avgArm.clone().multiplyScalar(0.88).addScaledVector(WORLD_DOWN, 0.16).normalize();
          const bellDir = swingDir.lerp(WORLD_DOWN, gobletBlend).normalize();
          const bellUp = bellDir.clone().negate();
          obj.position.copy(mid).addScaledVector(bellUp, 0.03 * gobletBlend);
          obj.quaternion.copy(makeBasisQuatXFirst(handleAxis, bellUp));
        } else {
          const hb = spec.attach === "hand_L" ? basisL : basisR;
          if (!hb) continue;
          if (this.currentMotion?.tags?.includes("kettlebell-overhead")) {
            // Diagonal grip through the palm, with the bell against the back of the forearm.
            const handle = hb.radialDir.clone().addScaledVector(hb.fingerDir, 0.16).addScaledVector(hb.palmNormal, -0.04);
            const up = hb.palmNormal.clone().addScaledVector(hb.fingerDir, 0.7);
            obj.position.copy(hb.palmCenter).addScaledVector(hb.palmNormal, 0.005).addScaledVector(hb.fingerDir, 0.005);
            obj.quaternion.copy(makeBasisQuatXFirst(handle, up));
            continue;
          }
          if (this.currentMotion?.tags?.includes("swing")) {
            // Follow the forearm through the float, even when it rises above horizontal.
            const up = hb.armDir.clone().negate().addScaledVector(WORLD_DOWN, -0.18);
            obj.position.copy(hb.palmCenter);
            obj.quaternion.copy(makeBasisQuatXFirst(hb.radialDir, up));
            continue;
          }
          const bellDir =
            hb.armDir.y < 0.1
              ? hb.armDir.clone().multiplyScalar(0.55).addScaledVector(WORLD_DOWN, 0.65).normalize()
              : hb.palmNormal.clone().multiplyScalar(-0.55).addScaledVector(hb.fingerDir, -0.85).normalize();
          obj.position.copy(hb.palmCenter);
          obj.quaternion.copy(makeBasisQuatXFirst(hb.radialDir, bellDir.clone().negate()));
        }
      } else if (spec.kind === "yoga_block") {
        if (spec.attach === "between_hands") {
          if (!basisL || !basisR || !objs[0]) continue;
          const mid = basisL.palmCenter.clone().add(basisR.palmCenter).multiplyScalar(0.5);
          const lat = basisL.palmCenter.clone().sub(basisR.palmCenter).normalize();
          const avgPalmUp = basisL.fingerDir.clone().add(basisR.fingerDir).normalize();
          objs[0].position.copy(mid);
          objs[0].quaternion.copy(makeBasisQuatXFirst(lat, avgPalmUp));
        } else if (spec.attach === "between_knees") {
          const obj = objs[0];
          if (!obj || !this.thighBoneL || !this.thighBoneR || !this.shinBoneL || !this.shinBoneR) continue;
          const thL = new THREE.Vector3();
          const thR = new THREE.Vector3();
          const shL = new THREE.Vector3();
          const shR = new THREE.Vector3();
          this.thighBoneL.getWorldPosition(thL);
          this.thighBoneR.getWorldPosition(thR);
          this.shinBoneL.getWorldPosition(shL);
          this.shinBoneR.getWorldPosition(shR);
          const pL = thL.clone().lerp(shL, 0.86);
          const pR = thR.clone().lerp(shR, 0.86);
          const lat = pL.clone().sub(pR).normalize();
          const avgFem = thL.sub(shL).add(thR.sub(shR)).normalize();
          obj.position.copy(pL).add(pR).multiplyScalar(0.5);
          obj.quaternion.copy(makeBasisQuatXFirst(lat, avgFem));
        } else {
          const sides: Array<HandBasis | null> =
            spec.attach === "hand_L" ? [basisL] : spec.attach === "hand_R" ? [basisR] : [basisL, basisR];
          sides.forEach((hb, idx) => {
            const obj = objs[idx];
            if (!obj || !hb) return;
            obj.position.copy(hb.palmCenter).addScaledVector(hb.palmNormal, 0.045);
            obj.quaternion.copy(makeBasisQuatXFirst(hb.radialDir, hb.palmNormal));
          });
        }
      } else if (spec.kind === "thigh_band" && b.bandMesh) {
        this.updateThighBandGeometry(b, b.bandMesh);
      } else if (objs[0] instanceof Sled && this.pelvisBone) {
        objs[0].place(this.pelvisBone.getWorldPosition(new THREE.Vector3()), this.sledTrack, this.getCurrentPlaybackTime());
      } else if (objs[0] instanceof Cane && spec.tip_track) {
        const hand = spec.attach === "hand_L" ? basisL : basisR;
        if (hand) objs[0].place(spec.tip_track, this.getCurrentPlaybackTime(), hand);
      } else if (spec.kind === "sandbag" && b.objs[0]) {
        const obj = b.objs[0];
        if (!this.thighBoneL || !this.thighBoneR || !this.pelvisBone || !this.spineLumbarBone) continue;
        const thL = new THREE.Vector3();
        const thR = new THREE.Vector3();
        const pel = new THREE.Vector3();
        const lum = new THREE.Vector3();
        this.thighBoneL.getWorldPosition(thL);
        this.thighBoneR.getWorldPosition(thR);
        this.pelvisBone.getWorldPosition(pel);
        this.spineLumbarBone.getWorldPosition(lum);

        const latDir = thL.clone().sub(thR);
        if (latDir.lengthSq() < 1e-6) continue;
        latDir.normalize();
        const pelUp = lum.clone().sub(pel);
        if (pelUp.lengthSq() < 1e-6) continue;
        pelUp.normalize();
        const pelFwd = new THREE.Vector3().crossVectors(latDir, pelUp);
        if (pelFwd.lengthSq() < 1e-6) continue;
        pelFwd.normalize();
        const pelUpOrtho = new THREE.Vector3().crossVectors(pelFwd, latDir).normalize();

        if (spec.attach === "hip_L" || spec.attach === "hip_R") {
          if (!this.shinBoneL || !this.shinBoneR) continue;
          const sh = new THREE.Vector3();
          const thBase = spec.attach === "hip_L" ? thL : thR;
          (spec.attach === "hip_L" ? this.shinBoneL : this.shinBoneR).getWorldPosition(sh);
          const femAxis = thBase.clone().sub(sh);
          if (femAxis.lengthSq() < 1e-6) continue;
          femAxis.normalize();
          const antDir = new THREE.Vector3().crossVectors(latDir, femAxis);
          if (antDir.lengthSq() < 1e-6) continue;
          // Tip a quarter of the way toward the pelvis so the bag lies across the crease as the hip folds,
          // and 10 degrees down the outside of the thigh, which falls away from the crease.
          antDir.normalize().lerp(pelFwd, 0.25).normalize();
          const outward = spec.attach === "hip_L" ? 1 : -1;
          const along = latDir.clone().addScaledVector(antDir, -0.18 * outward).normalize();
          const up = antDir.clone().addScaledVector(latDir, 0.18 * outward).normalize();
          // Rest the straps on the skin, 20 mm toward the midline where the crease is highest.
          const baseAnchor = thBase.clone().lerp(sh, 0.22).addScaledVector(latDir, -0.02 * outward);
          obj.position.copy(baseAnchor).addScaledVector(up, 0.129);
          obj.quaternion.copy(makeBasisQuatXFirst(along, up));
        } else {
          const baseAnchor = thL.clone().add(thR).multiplyScalar(0.5);
          obj.position
            .copy(baseAnchor)
            .addScaledVector(pelFwd, 0.145)
            .addScaledVector(pelUpOrtho, 0.015);
          obj.quaternion.copy(makeBasisQuatXFirst(latDir, pelFwd));
        }
      } else if (spec.kind === "dowel" && b.objs[0]) {
        const obj = b.objs[0];
        if (spec.attach === "both_hands") {
          if (!basisL || !basisR) continue;
          const axis = basisL.palmCenter.clone().sub(basisR.palmCenter);
          const dist = axis.length();
          if (dist < 1e-4) continue;
          axis.multiplyScalar(1 / dist);
          const len = Math.max(1.32, dist + 0.36);
          obj.position.copy(basisL.palmCenter).add(basisR.palmCenter).multiplyScalar(0.5);
          const avgFinger = basisL.fingerDir.clone().add(basisR.fingerDir).normalize();
          obj.quaternion.copy(makeBasisQuatXFirst(axis, avgFinger));
          if (b.shaftMesh) b.shaftMesh.scale.x = len;
          if (b.capL) b.capL.position.x = 0.5 * len;
          if (b.capR) b.capR.position.x = -0.5 * len;
        } else {
          const hb = spec.attach === "hand_L" ? basisL : basisR;
          if (!hb) continue;
          const len = 1.15;
          obj.position.copy(hb.palmCenter).addScaledVector(hb.radialDir, 0.18);
          obj.quaternion.copy(makeBasisQuatXFirst(hb.radialDir, hb.palmNormal));
          if (b.shaftMesh) b.shaftMesh.scale.x = len;
          if (b.capL) b.capL.position.x = 0.5 * len;
          if (b.capR) b.capR.position.x = -0.5 * len;
        }
      }
    }
  }

  private getPalmGripCenter(side: "L" | "R"): THREE.Vector3 {
    const tags = this.currentMotion?.tags;
    const prop = this.currentMotion?.prop;
    if (prop === "landmine" || (prop === "barbell" && tags?.includes("barbell-grip"))) {
      const hand = this.getHandBasis(side);
      if (hand) {
        // Center the shaft inside the curled fingers. An open front rack supports it farther up the fingers.
        const rack = prop === "barbell" && tags?.includes("front-rack");
        return hand.palmCenter
          .addScaledVector(hand.palmNormal, rack ? 0.019 : 0.008)
          .addScaledVector(hand.fingerDir, rack ? 0.031 : 0.006);
      }
    }
    const handBone = side === "L" ? this.handBoneL! : this.handBoneR!;
    const midBone = side === "L" ? this.middleBoneL : this.middleBoneR;
    const out = handBone.getWorldPosition(new THREE.Vector3());
    if (midBone) {
      const midPos = new THREE.Vector3();
      midBone.getWorldPosition(midPos);
      out.lerp(midPos, 0.55);
    }
    return out;
  }

  private prepareExaminer(): void {
    const motion = this.currentMotion;
    const start = motion?.phases.find(p => p.label === "Walk out");
    const end = motion?.phases.find(p => p.label === "Sit");
    const walk = start && end && start.t < end.t ? { start: start.t, end: end.t } : undefined;
    const enabled = motion?.tags?.includes("examiner") && this.currentRoot;
    const balance = motion?.tags?.includes("four-stage-balance");
    if (this.examiner && !this.examiner.walk && !this.examiner.balance && enabled && !walk && !balance) return;
    if (this.keyLight && (this.examiner?.walk || (enabled && walk))) {
      // Keep the shadow on the floor through the far turn.
      this.keyLight.shadow.camera.zoom = enabled && walk ? 0.4 : 1;
      this.keyLight.shadow.camera.updateProjectionMatrix();
    }
    if (this.examiner) {
      this.propGroup.remove(this.examiner);
      this.examiner.dispose();
      this.disposeObjectSubtree(this.examiner);
      this.examiner = null;
    }
    if (!enabled || !motion || !this.currentRoot) return;

    // Sample before rendering. The caller restores the requested pose.
    const sample = (time: number) => {
      if (this.solver && this.draftMotion && this.draftAnchors) {
        this.solver.applyMotionAt(this.draftMotion, this.draftAnchors, time);
      } else if (this.action && this.mixer) {
        this.action.time = time;
        this.mixer.update(0);
        this.action.time = 0;
      }
    };
    if (walk) sample(walk.start);
    this.examiner = new Examiner(this.currentRoot, walk, balance ? { phases: motion.phases, sample } : undefined);
    this.propGroup.add(this.examiner);
  }

  private updateProps(): void {
    if (this.cutaway) {
      this.cutaway.update(this.currentMotion?.id);
      if (this.cutawayTarget) {
        this.cutawayTarget.sub(this.cutaway.center);
        this.camera.position.sub(this.cutawayTarget);
        this.controls.target.sub(this.cutawayTarget);
        this.cutawayTarget.copy(this.cutaway.center);
      }
    }
    const track = this.currentMotion?.gaze_target;
    if (track?.length && this.head) {
      if (!this.gaze) {
        this.gaze = new GazeOverlay();
        this.propGroup.add(this.gaze);
      }
      this.gaze.visible = true;
      this.gaze.update(this.head.bone, this.head.inverseRest, track, this.getCurrentPlaybackTime());
    } else if (this.gaze) {
      this.gaze.visible = false;
    }
    if (this.examiner && this.currentMotion) {
      this.examiner.visible = this.showProps;
      const time = this.getCurrentPlaybackTime();
      this.examiner.setTime(examinerAt(this.currentMotion.phases, time)?.elapsed ?? 0, time);
    }
    this.syncApparatusProps();
    this.currentMotion?.apparatus?.forEach((app, i) => {
      if (!app.travel) return;
      const prop = this.apparatusGroup.children[i].children[0];
      if (app.kind === "foam_roller") updateFoamRoller(prop, app.travel, this.getCurrentPlaybackTime());
      else if (app.kind === "stability_ball") updateRollingBall(prop, app, this.getCurrentPlaybackTime());
    });
    if (this.toePressArrow && this.currentMotion) {
      updateToePressArrow(this.toePressArrow, this.currentMotion.phases, this.getCurrentPlaybackTime());
    }
    if (this.showProps && this.currentMotion?.tags?.includes("tilting-platform") && this.handBoneL && this.handBoneR) {
      const index = this.currentMotion.apparatus?.findIndex(item => item.kind === "balance_platform") ?? -1;
      const support = this.apparatusGroup.children[index];
      if (support) {
        const left = this.handBoneL.getWorldPosition(new THREE.Vector3());
        const right = this.handBoneR.getWorldPosition(new THREE.Vector3());
        const angle = Math.atan2(left.y - right.y, Math.max(0.05, left.x - right.x));
        support.rotation.z = THREE.MathUtils.clamp(angle, -0.35, 0.35);
        // Keep the center of the deck under the two wrists as the dome rolls.
        const platform = this.currentMotion.apparatus?.[index];
        const [width, , height] = platform?.size_m ?? [0.62, 0.62, 0.23];
        support.position.y = (platform?.position_m?.[2] ?? 0) + platformLift(width, height, support.rotation.z);
        support.position.x = (left.x + right.x) / 2 + height * Math.sin(support.rotation.z);
      }
    }
    this.syncAccessories();
    if (this.wristArrow && this.handBoneR && this.forearmBoneR && this.currentMotion) {
      updateWristArrow(this.wristArrow, this.handBoneR, this.forearmBoneR, this.currentMotion.phases, this.getCurrentPlaybackTime());
    }
    this.updateAccessories();
    this.guides?.update(this.getCurrentPlaybackTime());
    const propKind: MotionProp = this.currentMotion?.prop ?? "none";
    if (this.landmine) this.landmine.station.visible = false;
    const showBuiltIn = this.showProps && this.props?.builtIn?.visible !== false;
    if (propKind === "landmine" && showBuiltIn && this.currentRoot && this.handBoneR) {
      if (!this.landmine) {
        this.landmine = createLandmine();
        this.propGroup.add(this.landmine.station);
      }
      const { station, arm } = this.landmine;
      const axis = this.getPalmGripCenter("R").sub(station.position);
      arm.quaternion.setFromUnitVectors(Y_AXIS, axis.normalize());
      station.visible = true;
    }
    const visible = showBuiltIn && (propKind === "barbell" || propKind === "trx") &&
      !!this.currentRoot && !!this.handBoneL && !!this.handBoneR;
    if (!visible) {
      if (this.barbellGroup) this.barbellGroup.visible = false;
      if (this.trxGroup) this.trxGroup.visible = false;
      return;
    }

    this.currentRoot!.updateWorldMatrix(true, true);
    const gripL = this.getPalmGripCenter("L");
    const gripR = this.getPalmGripCenter("R");

    if (propKind === "barbell" && this.barbellGroup) {
      if (this.trxGroup) this.trxGroup.visible = false;
      const scale = this.currentMotion?.tags?.includes("full-size-plates") ? 0.225 / BARBELL_PLATE_RADIUS : 1;
      this.barbellPlates.scale.set(1, scale, scale);
      const axis = gripL.clone().sub(gripR);
      if (axis.lengthSq() > 1e-6) {
        axis.normalize();
        this.barbellGroup.position.copy(gripL).add(gripR).multiplyScalar(0.5);
        this.barbellGroup.quaternion.setFromUnitVectors(X_AXIS, axis);
        this.barbellGroup.visible = true;
      } else {
        this.barbellGroup.visible = false;
      }
      return;
    }

    if (propKind === "trx" && this.trxGroup && this.trxStrapL && this.trxStrapR && this.trxHandleL && this.trxHandleR) {
      if (this.barbellGroup) this.barbellGroup.visible = false;
      this.trxGroup.visible = true;
      const tags = this.currentMotion?.tags ?? [];
      const anchorL = TRX_ANCHOR_L.clone();
      const anchorR = TRX_ANCHOR_R.clone();
      if (tags.includes("rear-anchor")) {
        anchorL.z *= -1;
        anchorR.z *= -1;
      }
      if (tags.includes("head-height-anchor")) {
        anchorL.y = anchorR.y = 1.75;
      }
      this.trxAnchorBeam?.position.set(0, anchorL.y, anchorL.z);
      this.trxHandleL.visible = this.trxStrapL.visible = !tags.includes("right-strap-only");

      const updateStrap = (
        anchor: THREE.Vector3,
        grip: THREE.Vector3,
        handBone: THREE.Object3D,
        strap: THREE.Mesh,
        handle: THREE.Mesh
      ): void => {
        const diff = anchor.clone().sub(grip);
        const len = Math.max(0.05, diff.length());
        const dir = diff.normalize();
        strap.position.copy(grip).add(anchor).multiplyScalar(0.5);
        strap.scale.set(1, len, 1);
        strap.quaternion.setFromUnitVectors(Y_AXIS, dir);

        const qHand = new THREE.Quaternion();
        handBone.getWorldQuaternion(qHand);
        const radialAxis = Z_AXIS.clone().applyQuaternion(qHand).normalize();
        handle.position.copy(grip);
        handle.quaternion.setFromUnitVectors(X_AXIS, radialAxis);
      };

      updateStrap(anchorL, gripL, this.handBoneL!, this.trxStrapL, this.trxHandleL);
      updateStrap(anchorR, gripR, this.handBoneR!, this.trxStrapR, this.trxHandleR);
    }
  }

  private frameLoadedMotion(preserveCamera = false): void {
    this.framingPoints = null;
    this.updateKneeDetail();
    if (preserveCamera) {
      // Studio and View have different canvas sizes. Keep a named gaze view
      // fitted through both switches, while leaving manual orbits untouched.
      if (this.currentMotion?.gaze_target && (this.activePreset === "front" || this.activePreset === "three_quarter")) {
        this.setCameraPreset(this.activePreset, true);
        return;
      }
      this.activePreset = null;
      this.targetCamPos = null;
      this.targetLookAt = null;
      return;
    }
    this.setCameraPreset(this.currentMotion!.recommended_views[0] ?? this.activePreset ?? "three_quarter", true);
    if (this.cutaway) {
      this.cutawayCamera = this.getCameraView();
      this.cutawayMinDistance = this.controls.minDistance;
      this.frameCutaway();
    }
  }

  private updateKneeDetail(): void {
    const shin = this.shinBoneR;
    if (!shin) return;
    const enabled = !!this.currentMotion?.tags?.includes("right-knee-detail");
    // Draft changes can reuse the same skeleton. Keep at most one marker.
    const existing = shin.getObjectByName("tibial-tuberosity-marker");
    if (existing) {
      existing.visible = enabled;
      return;
    }
    if (!enabled) return;
    // Approximate the surface landmark on this figure. Local +Y runs down
    // the shin, +Z faces anteriorly. The bone alone drives the marker.
    const marker = new THREE.Group();
    marker.name = "tibial-tuberosity-marker";
    marker.position.set(0, 0.047, 0.016);
    for (const [radius, color, z] of [[0.008, 0xfffcf2, 0], [0.0056, 0xd65b04, 0.0002]]) {
      const dot = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 32),
        new THREE.MeshBasicMaterial({ color, toneMapped: false })
      );
      dot.position.z = z;
      marker.add(dot);
    }
    shin.add(marker);
  }

  private fitCameraPreset(preset: CameraPreset, camera: THREE.PerspectiveCamera) {
    const motion = this.currentMotion;
    const gaze = motion?.gaze_target;
    if (gaze && (preset === "front" || preset === "three_quarter")) {
      // Look over the marker from the front. From an angle, give the
      // moving dot room to travel away from the face.
      const side = gaze.some(key => key.position_m[0] > gaze[0].position_m[0]) ? -0.32 : 0.4;
      const pos: [number, number, number] = preset === "front" ? [0, 0.23, 1] : [side, 0.15, 1];
      return fitPreset({ pos, target: [0, 0, 0] }, camera, this.getFramingPoints(preset), 0.28);
    }
    if (this.examiner?.balance && preset === "front") {
      return fitPreset({ pos: [0.31, 0.46, 1], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (this.examiner?.balance && preset === "top") {
      // Look down past the knees at both footprints and the lifted foot.
      return fitPreset({ pos: [0.82, 1, 0.22], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (motion?.tags?.includes("torso-detail") && motion.recommended_views[0] === preset &&
      (preset === "front" || preset === "side_right")) {
      // Look slightly forward of a pure side view so the abdominal peak clears the near flank.
      const pos: [number, number, number] = preset === "front" ? [0, 0.05, 1] : [-1, 0.05, 0.12];
      return fitPreset({ pos, target: [0, 0, 0] }, camera, this.getFramingPoints(preset), DEFAULT_MIN_DISTANCE);
    }
    if (this.examiner?.walk && preset === "side_right") {
      return fitPreset({ pos: [-1, 0.52, 1.04], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (this.examiner?.visible && (preset === "side_left" || preset === "side_right")) {
      // Look slightly past the side so the examiner and participant don't coincide.
      const side = preset === "side_left" ? 1 : -1;
      return fitPreset({ pos: [side, 0.14, 0.72 * side], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (preset === "three_quarter" && motion?.accessories?.some(a => a.kind === "sled")) {
      // Look over the sled to see the hitch behind the swinging arms.
      return fitPreset({ pos: [0.72, 0.47, -1], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (motion?.prop === "landmine" && preset === "side_right") {
      // Look slightly forward from behind the shoulder to separate the grip from the face.
      return fitPreset({ pos: [-1, 0.22, -0.32], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (preset === "three_quarter" && motion?.tags?.includes("ground-locomotion")) {
      // Look down across the path so the near limbs don't hide the far contacts.
      const depth = motion.tags.includes("crab-walk") ? -0.55 : 0.4;
      return fitPreset({ pos: [1, 0.68, depth], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    const traction = motion && tractionDetail(motion);
    if (traction && preset === "side_right" && motion?.tags?.includes("wrist-cuff")) {
      // Look past the head so the arm and pole stay separated.
      return fitPreset({ pos: [-1, 0.1, 0.38], target: [0, 0, 0] },
        camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (traction && preset === motion?.recommended_views[1]) {
      return fitPreset({ pos: traction.pos, target: [0, 0, 0] }, camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (motion?.tags?.includes("forefoot-resistance") && preset === motion.recommended_views[0]) {
      // Look across the pull so the moving foot and tie stay separated.
      const pos: [number, number, number] = preset === "front" ? [0.21, 0.57, 1] : [-1, 0.39, -0.64];
      return fitPreset({ pos, target: [0, 0, 0] }, camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    if (motion?.tags?.includes("ankle-detail") && (preset === "three_quarter" || preset === "side_right")) {
      const detail = preset === "side_right";
      let pos: [number, number, number] | undefined;
      if (motion.tags.includes("en-dehors")) {
        // Look across the working leg to keep the back of the arc visible.
        pos = detail ? [-1, 0.72, 0.34] : [-1, 0.56, 0.74];
      } else if (detail && motion.tags.includes("ballet")) {
        pos = [-0.42, 0.32, -1];
      } else if (motion.apparatus?.some(a => a.kind === "foam_roller")) {
        // Look past the bent knee to show the supported thigh and floating heel.
        pos = detail ? [-1, 0.46, -0.28] : [-1, 0.78, -0.36];
      } else if (motion.tags.includes("knee-traction")) {
        pos = detail ? [-0.35, 0.16, 1] : [-0.55, 0.26, 1];
      } else if (motion.tags.includes("posterior-glide")) {
        // A front oblique can reverse the apparent slope of the floor band.
        // From either entry, show the true side profile for detail and look
        // from behind for the full setup so the far foot clears the straps.
        const paired = this.comparison?.other.currentMotion?.tags?.includes("posterior-glide");
        if (paired && detail) pos = [-1, 0, 0];
        else if (paired || motion.tags.includes("elevated-foot")) pos = [-1, 0.44, -0.52];
        else pos = [-1, 0.4, 0.55];
      } else if (detail) {
        const weighted = motion.accessories?.some(a => a.kind === "ankle_weight");
        pos = weighted ? [-0.15, 0.18, 1] : [-1, 0.72, 0.34];
      }
      if (pos) return fitPreset({ pos, target: [0, 0, 0] }, camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    const cuff = motion && thighCuffSide(motion);
    if (motion && cuff) {
      // Look past the front knee or heels to see the cuff and its line of pull.
      const side = cuff === "R" ? -1 : 1;
      if (preset === "three_quarter" && motion.tags?.includes("directional-hip-mobilization")) {
        // Stay on the cuff side so the opposite leg can't hide a fore-aft pull.
        const pos: [number, number, number] = motion.tags.includes("cross-body") ? [side * 0.32, 1, -0.52] :
          motion.tags.includes("supine") ? [side, 0.82, 0.87] :
          motion.tags.includes("supported") ? [side, 0.35, -0.6] : [side, 0.45, 0.55];
        return fitPreset({ pos, target: [0, 0, 0] },
          camera, this.getFramingPoints(preset), this.controls.minDistance);
      }
      if (preset === motion.recommended_views[1] && preset.startsWith("side_")) {
        return fitPreset({ pos: [side, 0.24, 0.28], target: [0, 0, 0] },
          camera, this.getFramingPoints(preset), this.controls.minDistance);
      }
      if (preset === motion.recommended_views[1] && (preset === "front" || preset === "back")) {
        const pos: [number, number, number] = preset === "back" ? [side * 0.16, 0.52, -1] : [side * 0.45, 0.38, 1];
        return fitPreset({ pos, target: [0, 0, 0] }, camera, this.getFramingPoints(preset), this.controls.minDistance);
      }
      if (preset === "three_quarter" && motion.tags?.includes("internal-rotation")) {
        return fitPreset({ pos: [side, 0.65, -1], target: [0, 0, 0] },
          camera, this.getFramingPoints(preset), this.controls.minDistance);
      }
    }
    if (preset === "front" && this.currentMotion?.recommended_views[0] === preset &&
      this.currentMotion.tags?.includes("right-hand-detail")) {
      // Look slightly down onto the support to separate the resting fingertips.
      return fitPreset({ pos: [-0.25, 0.55, 1], target: [0, 0, 0] }, camera, this.getFramingPoints(preset), this.controls.minDistance);
    }
    const toePress = this.currentMotion?.tags?.includes("standing-hallux-press");
    if (toePress && preset === "front") {
      return fitPreset({ pos: [0, 0.8, 1], target: [0, 0, 0] }, camera, this.getFramingPoints("side_right"), this.controls.minDistance);
    }
    if (toePress && preset === "side_right") {
      // Look across the inside of the right foot so the lesser toes cannot hide the pad.
      const heel = this.currentRoot?.getObjectByName("hindfoot_R");
      if (heel) {
        const foot = heel.getWorldPosition(new THREE.Vector3());
        const points: number[] = [];
        for (const x of [-0.07, 0.07]) for (const y of [0, 0.135]) for (const z of [-0.09, 0.2]) {
          points.push(foot.x + x, y, foot.z + z);
        }
        return fitPreset({ pos: [1, 0.43, 0.46], target: [0, 0, 0] }, camera, new Float32Array(points), this.controls.minDistance);
      }
    }
    if (preset === "front" && this.shinBoneR && this.currentMotion?.tags?.includes("right-knee-detail")) {
      // Center on the joint, independent of the turning landmark or foot.
      const knee = this.shinBoneR.getWorldPosition(new THREE.Vector3());
      const points = new Float32Array([
        knee.x - 0.125, knee.y - 0.14, knee.z,
        knee.x + 0.125, knee.y + 0.10, knee.z,
      ]);
      return fitPreset({ pos: [0, 0.30, 1], target: [0, 0, 0] }, camera, points, this.controls.minDistance);
    }
    return fitPreset(CAMERA_PRESETS[preset], camera, this.getFramingPoints(preset), this.controls.minDistance);
  }

  private getFramingPoints(preset: CameraPreset): Float32Array {
    if (this.comparison?.other.currentMotion) {
      const first = this.figureFramingPoints(preset);
      const second = this.comparison.other.figureFramingPoints(preset);
      const points = new Float32Array(first.length + second.length);
      points.set(first);
      points.set(second, first.length);
      return points;
    }
    return this.figureFramingPoints(preset);
  }

  private figureFramingPoints(preset: CameraPreset): Float32Array {
    if (this.currentMotion?.tags?.includes("foot-detail") && preset === this.currentMotion.recommended_views[0]) {
      const points: number[] = [];
      for (const side of ["L", "R"]) {
        for (const bone of ["hindfoot", "toe_1_02"]) {
          const pos = this.currentRoot?.getObjectByName(bone + "_" + side)?.getWorldPosition(new THREE.Vector3());
          if (!pos) continue;
          for (const x of [-0.09, 0.09]) for (const y of [0, 0.24]) for (const z of [-0.09, 0.09]) {
            points.push(pos.x + x, y, pos.z + z);
          }
        }
      }
      if (points.length) return new Float32Array(points);
    }
    if (!this.currentMotion || !this.currentRoot) return new Float32Array();
    this.framingPoints ??= this.sampleFramingPoints(this.currentMotion, this.currentRoot);
    const motion = this.currentMotion;
    const closeUp = this.examiner?.balance ? "top" : motion.tags?.includes("ankle-detail") ? "side_right" :
      motion.recommended_views[thighCuffSide(motion) || tractionDetail(motion) ? 1 : 0];
    const detailView = motion.gaze_target ? preset === "front" || preset === "three_quarter" : preset === closeUp;
    return detailView && this.framingPoints.detail
      ? this.framingPoints.detail : this.framingPoints.full;
  }

  private sampleFramingPoints(motion: MotionEntry, root: THREE.Object3D) {
    // Include authored extremes and positions between them. Reuse the same
    // world-space samples across presets, viewport changes and snapshots.
    const { phases, duration_s, tags } = motion;
    // Sample detail bounds alongside the full pose so the camera stays still during playback.
    const ankles = tags?.includes("ankle-detail");
    const includeAnchor = ankles || tags?.includes("forefoot-resistance");
    // Rear cuff views include the working foot to show hip rotation.
    const cuff = thighCuffSide(motion);
    const region = cuff && motion.recommended_views[1] === "back" ? "(thigh|shin|hindfoot|toe)" : "thigh";
    const traction = tractionDetail(motion);
    const bones = motion.gaze_target ? /^head$/ :
      this.examiner?.balance ? /^(hindfoot|midfoot|forefoot|toe).*_[LR]$/ :
      traction ? traction.bones : ankles ? /^(shin|hindfoot|midfoot|forefoot|toe).*_[LR]$/ :
      cuff ? new RegExp(`^${region}.*_${cuff}$`) :
      tags?.includes("torso-detail") ? /^spine_(lumbar_upper|thoracic_lower)$/ :
      tags?.includes("right-hand-detail") ? /^(hand|palm|thumb|index|middle|ring|pinky).*_R$/ :
      tags?.includes("right-foot-detail") ? /^(hindfoot|midfoot|forefoot|toe).*_R$/ : null;
    const detail = bones ? { bones, points: [] as number[] } : undefined;
    if (includeAnchor && detail && this.showProps) {
      // Include the low anchor or step, leaving tall hand supports in the wide view.
      this.apparatusGroup.children.forEach((group, i) => {
        const item = motion.apparatus?.[i];
        if (item && (item.size_m?.[2] ?? 1) < 0.5) collectPosePoints(group, detail.points);
      });
    }
    const times = new Set<number>();
    const phaseStride = Math.max(1, Math.ceil(phases.length / MAX_FRAMING_INTERVALS));
    for (let i = 0; i < phases.length; i += phaseStride) times.add(phases[i].t);
    // Eight samples per second catch fast transitions. Cap both loops so
    // long recordings and dense phase lists don't scale with the frame count.
    const intervals = THREE.MathUtils.clamp(Math.ceil(duration_s * 8), 16, MAX_FRAMING_INTERVALS);
    for (let i = 0; i <= intervals; i++) times.add(duration_s * i / intervals);
    const previousTime = this.action?.time ?? this.draftTime;
    const points: number[] = [];
    // The target can reverse independently between two pose samples. Include
    // its extremes without solving the entire body for every target key.
    for (const { position_m: [x, y, z] } of motion.gaze_target ?? []) {
      points.push(x, z, -y);
      detail?.points.push(x, z, -y);
    }
    try {
      for (const time of times) {
        this.applyPoseSilent(time, false);
        collectPosePoints(root, points, detail);
        if (detail && this.gaze?.visible) collectPosePoints(this.gaze, detail.points);
        if (this.showProps) {
          collectPosePoints(this.propGroup, points);
          if ((includeAnchor || cuff || traction?.includeProps) && detail) collectPosePoints(this.accessoryGroup, detail.points);
        }
      }
    } finally {
      this.applyPoseSilent(previousTime, false);
      root.updateMatrixWorld(true);
      this.propGroup.updateMatrixWorld(true);
    }
    return {
      full: new Float32Array(points),
      detail: detail?.points.length ? new Float32Array(detail.points) : undefined,
    };
  }

  /** Capture the selected preset or the exact orbit, pan and zoom for later replay. */
  public getCameraView() {
    return {
      preset: this.activePreset,
      position: this.camera.position.toArray(),
      target: this.controls.target.toArray(),
    };
  }

  /** Restore a temporary view at the saved playhead, including a moving cutaway target. */
  public captureCameraRestore(): () => void {
    const view = this.getCameraView();
    const motion = this.currentMotion;
    const cutaway = this.cutaway;
    const following = !!this.cutawayTarget;
    return () => {
      if (this.currentMotion !== motion || this.cutaway !== cutaway) return;
      this.restoreCameraView(view, true);
      if (following && cutaway) this.cutawayTarget = cutaway.center.clone();
    };
  }

  /** Refit a named view to the current viewport, or restore a manually framed shot. */
  public restoreCameraView(view: ReturnType<MovementViewer["getCameraView"]>, extendZoom = false): void {
    if (view.preset) {
      this.setCameraPreset(view.preset, true);
      return;
    }
    this.activePreset = null;
    this.targetCamPos = null;
    this.targetLookAt = null;
    this.flushOrbitDamping();
    this.cutawayTarget = null;
    this.camera.position.fromArray(view.position);
    this.controls.target.fromArray(view.target);
    // A view saved on a phone can sit farther back than this screen's preset allows.
    if (extendZoom) this.controls.maxDistance = Math.max(this.controls.maxDistance, this.controls.getDistance());
    this.controls.update();
  }

  private flushOrbitDamping(): void {
    if (this.controls.enableDamping) {
      this.controls.enableDamping = false;
      this.controls.update();
      this.controls.enableDamping = true;
    }
  }

  public setCameraPreset(preset: CameraPreset, immediate = prefersReducedMotion()): void {
    if (!CAMERA_PRESETS[preset]) return;
    this.cutawayTarget = null;
    const tags = this.currentMotion?.tags;
    const allowCloseUp = this.currentMotion?.gaze_target || tags?.some(tag =>
      ["wrist-traction", "shoulder-traction", "right-knee-detail", "standing-hallux-press", "right-hand-detail", "right-foot-detail", "ankle-detail", "torso-detail"].includes(tag)
    );
    this.controls.minDistance = allowCloseUp ? 0.28 : DEFAULT_MIN_DISTANCE;
    const { position, target } = this.fitCameraPreset(preset, this.camera);
    if (!this.activePreset) this.flushOrbitDamping();
    this.activePreset = preset;
    this.controls.maxDistance = Math.max(6, position.distanceTo(target) * 1.25);
    if (immediate) {
      this.targetCamPos = null;
      this.targetLookAt = null;
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    this.targetCamPos = position;
    this.targetLookAt = target;
  }

  public getManifest(): MotionManifest | null {
    return this.manifest;
  }

  public upsertManifestMotion(entry: MotionEntry): void {
    if (!this.manifest) return;
    const idx = this.manifest.motions.findIndex((m) => m.id === entry.id);
    if (idx >= 0) {
      this.manifest.motions[idx] = entry;
    } else {
      this.manifest.motions.push(entry);
      this.manifest.motions.sort((a, b) => a.id.localeCompare(b.id));
    }
    this.motionVersion.set(entry.id, Date.now());
  }

  /** Project a right-side pull guide into canvas fractions, measured from the top left. */
  public projectPullLandmark(name: "blade" | "elbow" | "hand") {
    const id = this.currentMotion?.id;
    if (!this.action || (id !== "pull-up" && id !== "scapular-pull-up")) return null;
    const point = new THREE.Vector3();
    if (name === "blade") {
      if (!this.rightBlade) {
        const body = this.currentRoot?.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh | undefined;
        if (!body?.skeleton) return null;
        this.rightBlade = new ScapulaPose(body.skeleton, -1);
      }
      rightBladeTip(this.rightBlade, point);
    } else {
      const bone = name === "elbow" ? this.forearmBoneR : this.middleBoneR;
      if (!bone) return null;
      bone.getWorldPosition(point);
    }
    // Frame callbacks run before the renderer updates the camera matrices.
    this.camera.updateMatrixWorld();
    point.project(this.camera);
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || !(Math.abs(point.z) <= 1)) return null;
    return { x: (1 + point.x) / 2, y: (1 - point.y) / 2 };
  }

  /** Display the current demonstration's guides. Unsupported motions clear the layers. */
  public setMotionGuides(layers: MotionGuideLayers | null): void {
    const previous = this.guideLayers;
    this.guideLayers = layers && { ...layers };
    if (layers && this.guides && layers.landmark === previous?.landmark && layers.frame === previous?.frame) {
      this.guides.show(layers);
      this.guides.update(this.getCurrentPlaybackTime());
      this.updateBodyShell();
    } else {
      this.refreshMotionGuides();
    }
  }

  /** Fit the whole path and steady landmark from the current viewing direction. */
  public frameMotionGuides(): void {
    if (!this.guides) return;
    const pos = this.camera.position.clone().sub(this.controls.target).toArray();
    const { position, target } = fitPreset({ pos, target: [0, 0, 0] },
      this.camera, this.guides.framingPoints(), this.controls.minDistance);
    this.restoreCameraView({ preset: null, position: position.toArray(), target: target.toArray() }, true);
  }

  private refreshMotionGuides(): void {
    if (!this.guides && !this.guideLayers) return;
    this.guides?.dispose();
    this.guides = null;
    const motion = this.currentMotion;
    const guide = motion && motionGuideFor(motion.id);
    if (!this.guideLayers || !motion || !guide || !this.currentRoot) {
      this.guideLayers = null;
      // Restore any ordinary equipment arrow taken over by the guide.
      if (guide?.resistance === "band") this.updateAccessories();
      this.updateBodyShell();
      return;
    }
    const time = this.getCurrentPlaybackTime();
    try {
      this.syncApparatusProps();
      this.syncAccessories();
      const sample = (t: number) => {
        this.applyFigurePose(t);
        if (guide.resistance) this.updateAccessories();
      };
      this.guides = new MotionGuides(this.currentRoot, guide, this.guideLayers, motion.duration_s, sample, {
        accessories: this.accessoryBindings,
        apparatus: motion.apparatus?.map(({ id, kind }, i) => ({ id, kind, group: this.apparatusGroup.children[i] })) ?? [],
      });
    } finally {
      this.applyFigurePose(time);
      this.currentRoot.updateMatrixWorld(true);
      if (guide.resistance) this.updateAccessories();
    }
    this.guides.show(this.guideLayers);
    this.guides.update(time);
    this.scene.add(this.guides);
    this.guidePoint.value = this.guides.worldPoint;
    this.updateBodyShell();
  }

  /** Reveal one shoulder at the current playhead. Passing null restores the surface and camera. */
  public async setShoulderCutaway(view: ShoulderView | null): Promise<void> {
    const request = ++this.cutawayRequest;
    if (!view) return this.closeCutaway();
    if (this.cutaway?.region === "shoulder" && this.cutaway.side === view.side) {
      const previous = this.cutawayDistance();
      const wasVisible = this.cutaway.latVisible;
      this.cutaway.show(view);
      if (this.cutawayTarget && wasVisible !== this.cutaway.latVisible) {
        // Widen the field for the lower back, keeping the user's orbit and zoom.
        this.camera.position.sub(this.controls.target).multiplyScalar(this.cutawayDistance() / previous).add(this.controls.target);
        this.updateProps();
        this.controls.update();
      }
    } else {
      const { default: atlas } = await import("./shoulder-atlas.json");
      if (this.disposed || !this.currentRoot || request !== this.cutawayRequest) return;
      const next = new ShoulderCutaway(atlas, this.currentRoot, view.side);
      next.show(view);
      this.openCutaway(next);
    }
    this.cutawayFocus.value = !!view.focus;
    this.updateBodyShell();
  }

  /** Inspect the joint without interrupting the current clip or draft. */
  public async setHipCutaway(view: HipView | null): Promise<void> {
    const request = ++this.cutawayRequest;
    if (!view) return this.closeCutaway();
    const [{ HipCutaway }, muscles] = await Promise.all([
      import("./hip.js"),
      view.layer && view.layer !== "bones" ? import("./hip-muscles.js") : undefined,
    ]);
    if (this.disposed || !this.currentRoot || request !== this.cutawayRequest) return;
    if (this.cutaway?.region === "hip" && this.cutaway.side === view.side) {
      this.cutaway.show(view, muscles?.HipMuscles);
    } else {
      const next = new HipCutaway(this.currentRoot, view.side);
      next.show(view, muscles?.HipMuscles);
      this.openCutaway(next);
    }
    this.cutawayFocus.value = !!view.focus;
    this.updateBodyShell();
  }

  /** Follow the selected knee without changing the playhead or playback state. */
  public async setKneeCutaway(view: KneeView | null): Promise<void> {
    const request = ++this.cutawayRequest;
    if (!view) return this.closeCutaway();
    const [{ KneeCutaway }, tissues] = await Promise.all([
      import("./knee.js"),
      view.layer && view.layer !== "bones" ? import("./knee-tissues.js") : undefined,
    ]);
    if (this.disposed || !this.currentRoot || request !== this.cutawayRequest) return;
    if (this.cutaway?.region === "knee" && this.cutaway.side === view.side) {
      this.cutaway.show(view, tissues?.KneeTissues);
    } else {
      const next = new KneeCutaway(this.currentRoot, view.side);
      next.show(view, tissues?.KneeTissues);
      this.openCutaway(next);
    }
    // The matte back of the skin would erase the translucent bone context.
    this.cutawayFocus.value = !!view.focus || view.layer === "inside";
    this.updateBodyShell();
  }

  /** Inspect the ankle and foot at the current playhead. Pass null to restore the surface. */
  public async setAnkleCutaway(view: AnkleView | null): Promise<void> {
    const request = ++this.cutawayRequest;
    if (!view) return this.closeCutaway();
    const [{ AnkleCutaway }, tissues] = await Promise.all([
      import("./ankle.js"),
      view.layer && view.layer !== "bones" ? import("./ankle-tissues.js") : undefined,
    ]);
    if (this.disposed || !this.currentRoot || request !== this.cutawayRequest) return;
    if (this.cutaway?.region === "ankle" && this.cutaway.side === view.side) {
      const previous = this.cutaway.layer;
      this.cutaway.show(view, tissues?.AnkleTissues);
      if (previous !== this.cutaway.layer) this.frameCutaway();
    } else {
      const next = new AnkleCutaway(this.currentRoot, view.side);
      next.show(view, tissues?.AnkleTissues);
      this.openCutaway(next);
    }
    // The folded lining behind the trailing heel would mask the tendon.
    this.cutawayFocus.value = !!view.focus || view.layer === "lateral" ||
      (view.layer === "achilles" && view.side === "left" && this.currentMotion?.id === "knee-to-wall-ankle-rock");
    this.updateBodyShell();
  }

  /** Inspect the midline at the current playhead. Pass null to restore the surface. */
  public async setSpineCutaway(view: SpineView | null): Promise<void> {
    const request = ++this.cutawayRequest;
    if (!view) return this.closeCutaway();
    const [{ SpineCutaway }, tissues, muscles] = await Promise.all([
      import("./spine.js"),
      view.layer === "discs" || view.layer === "ligaments" ? import("./spine-tissues.js") : undefined,
      view.layer === "erectors" || view.layer === "multifidus" ? import("./spine-muscles.js") : undefined,
    ]);
    if (this.disposed || !this.currentRoot || request !== this.cutawayRequest) return;
    const next = this.cutaway?.region === "spine" ? this.cutaway : new SpineCutaway(this.currentRoot);
    const { layer, detail } = next;
    next.show(view, tissues?.fitSpine, muscles?.fitMuscles);
    if (next !== this.cutaway) this.openCutaway(next);
    else if (next.layer !== layer || next.detail !== detail) this.frameCutaway();
    this.cutawayFocus.value = !!view.focus || next.layer === "ligaments" || next.muscleLayer;
    this.updateBodyShell();
  }

  private openCutaway(next: NonNullable<MovementViewer["cutaway"]>): void {
    this.setFigureBuild("original");
    if (!this.cutaway) {
      this.cutawayCamera = this.getCameraView();
      this.cutawayMinDistance = this.controls.minDistance;
      this.cutawayMaxPolarAngle = this.controls.maxPolarAngle;
    }
    this.cutaway?.dispose();
    this.cutaway = next;
    this.scene.add(next);
    this.frameCutaway();
  }

  private closeCutaway(): void {
    if (!this.cutaway) return;
    this.cutaway.dispose();
    this.cutaway = null;
    this.cutawayTarget = null;
    this.controls.minDistance = this.cutawayMinDistance;
    this.controls.maxPolarAngle = this.cutawayMaxPolarAngle;
    if (this.cutawayCamera) this.restoreCameraView(this.cutawayCamera);
    this.cutawayCamera = null;
    this.cutawayFocus.value = false;
    this.updateBodyShell();
  }

  private updateBodyShell(): void {
    this.showSpine.value = this.cutaway?.region === "spine";
    this.showSpineMuscles.value = this.cutaway?.region === "spine" && this.cutaway.muscleLayer;
    this.showAnkle.value = this.cutaway?.region === "ankle";
    // Looking up through the step should still show its edge. Leave the
    // user's prop visibility choice intact, including across draft reloads.
    this.updateStepOpacity();
    this.showKnee.value = this.cutaway?.region === "knee";
    this.showHip.value = this.cutaway?.region === "hip";
    this.showLat.value = this.cutaway?.region === "shoulder" && this.cutaway.latVisible;
    this.cutawaySide.value = this.cutaway?.region === "spine" ? 0 : this.cutaway?.sign ?? 0;
    const fade = !this.cutaway && this.guideLayers?.fade && this.guideLayers.path && this.guides?.hasPath;
    for (const { material } of this.bodyShellMaterials) {
      material.opacity = fade ? 0.2 : 1;
      const transparent = !!this.cutaway || !!fade;
      if (material.transparent === transparent) continue;
      material.transparent = transparent;
      material.needsUpdate = true;
    }
  }

  private cutawayDistance(): number {
    if (this.cutaway?.region === "spine") return this.cutaway.distance(this.camera.aspect, this.currentMotion?.id);
    if (this.cutaway?.region === "ankle") return this.cutaway.distance(this.camera.aspect);
    if (this.cutaway?.region === "knee") return this.cutaway.distance(this.camera.aspect, this.currentMotion?.id);
    if (this.cutaway?.region === "hip") return Math.max(0.66, 0.52 / this.camera.aspect);
    return Math.max(this.cutaway?.latVisible ? 1.23 : 0.72, 0.55 / this.camera.aspect);
  }

  /** Return to a close posterior oblique view after orbiting or choosing a preset. */
  public frameShoulder(): void {
    if (this.cutaway?.region === "shoulder") this.frameCutaway();
  }

  public frameSpine(): void {
    if (this.cutaway?.region === "spine") this.frameCutaway();
  }

  public pickSpineStructure(clientX: number, clientY: number): SpineStructure | null {
    const ray = this.pickRay(clientX, clientY);
    return ray && this.cutaway?.region === "spine" ? this.cutaway.pick(ray) : null;
  }

  /** Signed degrees. Pelvis tips forward from upright. Lumbar and thoracic
   * flexion are relative to the region below, measured from bind. */
  public getSpineAngles() {
    return this.cutaway?.region === "spine" ? this.cutaway.angles() : null;
  }

  /** Fitted distances in mm between the selected disc’s front and back rim pairs. */
  public getSpineDiscGaps() {
    return this.cutaway?.region === "spine" ? this.cutaway.gaps() : null;
  }

  public frameAnkle(): void {
    if (this.cutaway?.region === "ankle") this.frameCutaway();
  }

  public pickAnkleStructure(clientX: number, clientY: number): AnkleStructure | null {
    const ray = this.pickRay(clientX, clientY);
    return ray && this.cutaway?.region === "ankle" ? this.cutaway.pick(ray) : null;
  }

  /** Degrees from the displayed pose. Positive flexion approaches the shin,
   * positive roll turns the sole inward relative to the shin and positive
   * hindfoot pitch points up. Shin inclination is unsigned. */
  public getAnkleAngles() {
    return this.cutaway?.region === "ankle" ? this.cutaway.angles() : null;
  }

  public frameKnee(): void {
    if (this.cutaway?.region === "knee") this.frameCutaway();
  }

  public pickKneeStructure(clientX: number, clientY: number): KneeStructure | null {
    const ray = this.pickRay(clientX, clientY);
    return ray && this.cutaway?.region === "knee" ? this.cutaway.pick(ray) : null;
  }

  /** Unsigned bend and inclinations from vertical, in degrees. */
  public getKneeAngles() {
    return this.cutaway?.region === "knee" ? this.cutaway.angles() : null;
  }

  public frameHip(): void {
    if (this.cutaway?.region === "hip") this.frameCutaway();
  }

  private frameCutaway(): void {
    if (!this.cutaway) return;
    this.cutaway.update(this.currentMotion?.id);
    this.flushOrbitDamping();
    this.activePreset = null;
    this.targetCamPos = this.targetLookAt = null;
    const sole = this.cutaway.region === "ankle" && this.cutaway.layer === "fascia";
    const frontBand = this.cutaway.region === "spine" && this.cutaway.detail === "anterior";
    const dorsal = this.cutaway.region === "spine" && this.cutaway.muscleLayer;
    this.controls.maxPolarAngle = sole || dorsal ? Math.PI : frontBand ? Math.PI * 0.63 : this.cutawayMaxPolarAngle;
    this.controls.minDistance = (this.cutaway.region === "ankle" || this.cutaway.region === "spine") && this.cutaway.layer !== "bones" ? 0.12 : 0.22;
    this.cutawayTarget = this.cutaway.center.clone();
    this.controls.target.copy(this.cutawayTarget);
    this.camera.position.copy(this.cutaway.viewDirection(this.currentMotion?.id)).multiplyScalar(this.cutawayDistance()).add(this.cutawayTarget);
    this.controls.update();
  }

  public pickShoulderStructure(clientX: number, clientY: number): ShoulderStructure | null {
    const ray = this.pickRay(clientX, clientY);
    return ray && this.cutaway?.region === "shoulder" ? this.cutaway.pick(ray) : null;
  }

  public pickHipStructure(clientX: number, clientY: number): HipStructure | null {
    const ray = this.pickRay(clientX, clientY);
    return ray && this.cutaway?.region === "hip" ? this.cutaway.pick(ray) : null;
  }

  /** Unsigned angles in degrees, measured from the actual rig transforms. */
  public getHipAngles() {
    return this.cutaway?.region === "hip" ? this.cutaway.angles() : null;
  }

  private pickRay(clientX: number, clientY: number): THREE.Raycaster | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(
      2 * (clientX - rect.left) / rect.width - 1,
      1 - 2 * (clientY - rect.top) / rect.height,
    ), this.camera);
    return ray;
  }

  /** Identify the visible muscle at a client point using the rendered pose and shader mask. */
  public pickMuscle(clientX: number, clientY: number): MuscleZoneSpec | null {
    const other = this.comparison?.other;
    if (other && clientX >= other.container.getBoundingClientRect().left) return other.pickMuscle(clientX, clientY);
    if (this.cutaway || !this.currentRoot || !this.manifest) return null;
    const ray = this.pickRay(clientX, clientY);
    if (!ray) return null;
    // A skinned mesh can have moved outside the bounds of its previous pose.
    this.currentRoot.traverse(obj => {
      if (obj instanceof THREE.SkinnedMesh) obj.computeBoundingSphere();
    });
    const hit = ray.intersectObject(this.currentRoot, true)[0];
    if (!hit || !(hit.object instanceof THREE.Mesh)) return null;
    const material = Array.isArray(hit.object.material)
      ? hit.object.material[hit.face?.materialIndex ?? 0] : hit.object.material;
    const zones = this.manifest.muscle_zones;
    if (material.name !== "mat_body_shell") return zones.find(zone => zone.material === material.name) ?? null;
    const image = this.muscleMaskTexture?.image as HTMLImageElement | undefined;
    if (!image || !hit.uv) return null;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const x = Math.min(image.width - 1, Math.floor(hit.uv.x * image.width));
    const y = Math.min(image.height - 1, Math.floor(hit.uv.y * image.height));
    ctx.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
    // Mirror evalMuscleTexel's two six-bit zone IDs and their split weights.
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    const first = (b >> 4) * 4 + (r >> 6);
    const second = (b & 15) * 4 + (g >> 6);
    if (!first && !second) return null;
    return zones[((first >= second ? r : g) & 63) - 1] ?? null;
  }

  /** Verified builds for the current compiled clip. Comparisons, cutaways and drafts use the original. */
  public getFigureBuilds(): readonly FigureBuild[] {
    // A draft can have the same ID, even during a failed return to a compiled clip.
    return buildsFor(this.action && !this.comparison && !this.cutaway ? this.currentMotion?.id : undefined);
  }

  public getFigureBuild(): FigureBuild {
    return this.figureBuild ?? "original";
  }

  /** Returns false for an unsupported combination, leaving the current build intact. */
  public setFigureBuild(build: FigureBuild): boolean {
    if (!this.getFigureBuilds().includes(build)) return false;
    if (build === this.getFigureBuild()) return true;
    const body = this.currentRoot?.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh | undefined;
    if (!this.action || !body?.isSkinnedMesh || !body.geometry.morphTargetsRelative) return false;
    const change = this.changeBuild ??= buildControl(body, this.action);
    const previous = this.figureBuild;
    this.figureBuild = build;
    const done = (applied: boolean) => {
      if (this.changeBuild !== change) return;
      if (applied) {
        this.framingPoints = null;
        this.updateAccessories();
        this.refreshMotionGuides();
      } else if (this.figureBuild === build) {
        this.figureBuild = previous;
      }
    };
    // A whole-body build loads on first use. A later choice or movement replaces it.
    const applied = change(build);
    if (typeof applied === "boolean") done(applied);
    else void applied.catch(() => false).then(done);
    return true;
  }

  public getCurrentMotion(): MotionEntry | null {
    return this.currentMotion;
  }

  public getFrameState(): FrameState | null {
    return this.lastFrameState;
  }

  public setFloorVisible(visible: boolean): void {
    this.comparison?.other.setFloorVisible(visible);
    if (this.floorMesh) this.floorMesh.visible = visible;
    if (this.shadowFloorMesh) this.shadowFloorMesh.visible = visible;
  }

  public setGridVisible(visible: boolean): void {
    this.comparison?.other.setGridVisible(visible);
    this.gridVisible = visible;
    if (this.gridHelper) this.gridHelper.visible = visible;
  }

  private setMotionProps(entry: MotionEntry): void {
    if (this.currentMotion?.id !== entry.id) this.guideLayers = null;
    const previous = this.currentMotion?.id === entry.id ? this.props : undefined;
    if (this.currentMotion && !previous) this.showProps = this.defaultShowProps ?? true;
    this.currentMotion = entry;
    this.props = propItems(entry);
    for (const item of this.props.items.values()) {
      item.visible = previous?.items.get(item.id)?.visible ?? this.showProps;
    }
  }

  /** Matching items share a toggle. Label items exclusive to one pane. */
  public getProps(): PropItem[] {
    const items = Array.from(this.props?.items.values() ?? [], item => ({ ...item }));
    const other = this.comparison?.other.props;
    if (other) {
      for (const item of items) {
        if (!other.items.has(item.id)) item.label += " (A)";
      }
      for (const item of other.items.values()) {
        if (!this.props?.items.has(item.id)) items.push({ ...item, label: item.label + " (B)" });
      }
    }
    return items;
  }

  public setPropVisible(id: string, visible: boolean): void {
    const item = this.props?.items.get(id);
    const other = this.comparison?.other;
    const otherItem = other?.props?.items.get(id);
    if (!item && !otherItem) throw new Error("Unknown prop: " + id);
    if (typeof visible !== "boolean") throw new Error("Expected a visibility flag");
    if (!item && otherItem?.visible === visible) return;
    if (otherItem) other?.setPropVisible(id, visible);
    if (!item) {
      if (this.activePreset) this.setCameraPreset(this.activePreset, true);
      return;
    }
    if (item.visible === visible) return;
    item.visible = visible;
    if (visible) this.showProps = true;
    this.refreshPropVisibility();
  }

  public setPropsVisible(visible: boolean): void {
    const changed = this.showProps !== visible || this.getProps().some(item => item.visible !== visible);
    this.comparison?.other.setPropsVisible(visible);
    this.showProps = visible;
    this.props?.items.forEach(item => { item.visible = visible; });
    if (changed) this.refreshPropVisibility();
  }

  private refreshPropVisibility(): void {
    this.updateProps();
    this.framingPoints = null;
    if (this.activePreset) this.setCameraPreset(this.activePreset, true);
  }

  public play(): void {
    const motion = this.currentMotion;
    if (motion && !motion.loop && !this.loopRange && this.getCurrentPlaybackTime() >= motion.duration_s - 1e-5) {
      this.seek(0);
    }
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

  public setLoopRange(range: LoopRange | null): void {
    if (!range || !this.currentMotion) {
      this.loopRange = null;
      this.emitFrameState();
      return;
    }
    const dur = Math.max(0.02, this.currentMotion.duration_s);
    const start = Math.max(0, Math.min(dur, range.start));
    const end = Math.max(0, Math.min(dur, range.end));
    if (end - start < 0.02) {
      this.loopRange = null;
      this.emitFrameState();
      return;
    }
    this.loopRange = {
      start,
      end,
      ...(range.label ? { label: range.label } : {}),
    };
    const curTime = this.lastFrameState?.time ?? 0;
    if (curTime < start - 1e-4 || curTime > end + 1e-4) {
      this.seek(start);
    } else {
      this.emitFrameState();
    }
  }

  public getLoopRange(): LoopRange | null {
    return this.loopRange ? { ...this.loopRange } : null;
  }

  public stepFrame(deltaFrames: number): void {
    if (!this.currentMotion) return;
    this.pause();
    const fps = Math.max(12, this.currentMotion.fps || 30);
    const dur = Math.max(1e-4, this.currentMotion.duration_s);
    const cur = this.lastFrameState?.time ?? 0;
    const step = deltaFrames / fps;
    const lo = this.loopRange ? this.loopRange.start : 0;
    const hi = this.loopRange ? this.loopRange.end : dur;
    const isLooped = Boolean(this.loopRange || (this.currentMotion.loop ?? true));
    let next = cur + step;
    if (isLooped) {
      if (next < lo - 1e-5) {
        next = Math.max(lo, hi - 1 / fps);
      } else if (next > hi + 1e-5) {
        next = lo;
      }
    } else {
      next = Math.max(lo, Math.min(hi, next));
    }
    this.seek(next);
  }

  public seek(timeSeconds: number): void {
    if (!this.currentMotion) return;
    const clamped = Math.max(0, Math.min(this.currentMotion.duration_s, timeSeconds));
    if (this.solver && this.draftMotion && this.draftAnchors) {
      this.draftTime = clamped;
      this.lastDiagnostics = this.solver.applyMotionAt(this.draftMotion, this.draftAnchors, this.draftTime);
      this.updateProps();
      this.emitFrameState();
      return;
    }
    if (!this.action || !this.mixer) return;
    this.action.time = clamped;
    this.mixer.update(0);
    this.updateProps();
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

  public clearManualMuscles(): void {
    this.manualPrimary.clear();
    this.manualSecondary.clear();
    this.emitFrameState();
  }

  public setHighlightedMuscles(primary: string[], secondary: string[] = []): void {
    this.autoMuscleHighlight = false;
    this.manualPrimary = new Set(primary);
    this.manualSecondary = new Set(secondary.filter((id) => !this.manualPrimary.has(id)));
    this.emitFrameState();
  }

  public onFrame(cb: (state: FrameState) => void): () => void {
    this.frameListeners.add(cb);
    if (this.lastFrameState) {
      cb(this.lastFrameState);
    }
    return () => {
      this.frameListeners.delete(cb);
    };
  }

  private getCurrentPhase(t: number): MotionPhase | null {
    if (!this.currentMotion || this.currentMotion.phases.length === 0) return null;
    let active = this.currentMotion.phases[0];
    // A phase counts from just before its start. A loop wraps only at its
    // exact end, so until then that end still belongs to the loop.
    const loopEnd = this.loopRange && t <= this.loopRange.end + 1e-4 ? this.loopRange.end : Infinity;
    for (const p of this.currentMotion.phases) {
      if (t >= p.t - (this.examiner ? 0 : 1e-4) && p.t < loopEnd - 1e-4) active = p;
    }
    return active;
  }

  private applyMuscleHighlights(primary: string[], secondary: string[]): void {
    this.lastActivePrimary = [...primary];
    this.lastActiveSecondary = [...secondary];
    this.muscleStateArray.fill(0.0);
    for (const id of secondary) {
      const idx = this.muscleZoneIndex.get(id);
      if (idx !== undefined && idx < this.muscleStateArray.length) {
        this.muscleStateArray[idx] = 1.0;
      }
    }
    for (const id of primary) {
      const idx = this.muscleZoneIndex.get(id);
      if (idx !== undefined && idx < this.muscleStateArray.length) {
        this.muscleStateArray[idx] = 2.0;
      }
    }

    const pSet = new Set(primary);
    const sSet = new Set(secondary);
    const emissiveMult = this.themePalette.id === "style-a2" ? 0.22 : 1.0;
    for (const [id, mat] of this.muscleMaterials.entries()) {
      if (pSet.has(id)) {
        mat.color.copy(this.primaryMuscleColor);
        mat.emissive.copy(this.primaryMuscleColor);
        mat.emissiveIntensity = 0.42 * emissiveMult;
      } else if (sSet.has(id)) {
        mat.color.copy(this.secondaryMuscleColor);
        mat.emissive.copy(this.secondaryMuscleColor);
        mat.emissiveIntensity = 0.25 * emissiveMult;
      } else {
        const restColor =
          this.themePalette.id === "style-a2"
            ? this.restClayColor
            : (this.restMuscleColors.get(id) ?? REST_MUSCLE_COLOR);
        mat.color.copy(restColor);
        mat.emissive.copy(BLACK);
        mat.emissiveIntensity = 0.0;
      }
    }
  }

  private getCurrentPlaybackTime(): number {
    if (!this.currentMotion) return 0;
    if (this.solver && this.draftMotion) {
      return this.draftTime;
    }
    // Three.js wraps the action when playback advances. A seek can sample the
    // exact endpoint, so keep that time for the final phase and highlights.
    return Math.min(this.action?.time ?? 0, this.currentMotion.duration_s);
  }

  private resolveHighlightsAt(t: number): { phase: MotionPhase | null; primary: string[]; secondary: string[] } {
    if (!this.currentMotion) {
      return { phase: null, primary: [], secondary: [] };
    }
    const phase = this.getCurrentPhase(t);
    if (this.comparison?.plain) return { phase, primary: [], secondary: [] };
    const primary = this.autoMuscleHighlight
      ? (phase?.active_muscles.primary ?? this.currentMotion.muscles.primary)
      : Array.from(this.manualPrimary);
    const secondary = this.autoMuscleHighlight
      ? (phase?.active_muscles.secondary ?? this.currentMotion.muscles.secondary)
      : Array.from(this.manualSecondary);
    return { phase, primary, secondary };
  }

  private applyFigurePose(time: number): void {
    if (this.solver && this.draftMotion && this.draftAnchors) {
      this.draftTime = time;
      this.solver.applyMotionAt(this.draftMotion, this.draftAnchors, time);
    } else if (this.action && this.mixer) {
      this.action.time = time;
      this.mixer.update(0);
    }
  }

  private applyPoseSilent(timeSeconds: number, updateHighlights = true): void {
    if (!this.currentMotion) return;
    const clamped = Math.max(0, Math.min(this.currentMotion.duration_s, timeSeconds));
    this.applyFigurePose(clamped);
    if (updateHighlights) {
      const { primary, secondary } = this.resolveHighlightsAt(clamped);
      this.applyMuscleHighlights(primary, secondary);
    }
    this.updateProps();
  }

  private renderSnapshotCanvas(options: CaptureSnapshotOptions = {}): HTMLCanvasElement {
    if (this.disposed) {
      throw new Error("Cannot capture snapshot after MovementViewer has been disposed");
    }

    const validateDim = (val: number | undefined, label: string): number | undefined => {
      if (val === undefined) return undefined;
      if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) {
        throw new Error(`Invalid snapshot ${label}: ${String(val)}`);
      }
      return Math.max(1, Math.min(4096, Math.round(val)));
    };

    const reqWidth = validateDim(options.width, "width");
    const reqHeight = validateDim(options.height, "height");
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevPixelRatio = this.renderer.getPixelRatio();
    const prevTime = this.getCurrentPlaybackTime();
    const prevActionTime = this.action?.time ?? 0;
    const prevSceneBg = this.scene.background;
    const snapCamera = this.camera.clone();

    try {
      if (options.timeSeconds !== undefined && this.currentMotion) {
        this.applyPoseSilent(options.timeSeconds);
      } else {
        this.updateProps();
      }

      if (reqWidth !== undefined || reqHeight !== undefined) {
        const aspect = prevSize.x > 0 && prevSize.y > 0 ? prevSize.x / prevSize.y : 1;
        const outW = reqWidth ?? Math.max(1, Math.round((reqHeight as number) * aspect));
        const outH = reqHeight ?? Math.max(1, Math.round((reqWidth as number) / aspect));
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(outW, outH, false);
        snapCamera.aspect = outW / outH;
      }
      const preset = options.cameraPreset ?? (snapCamera.aspect !== this.camera.aspect ? this.activePreset : null);
      if (preset && CAMERA_PRESETS[preset]) {
        const fit = this.fitCameraPreset(preset, snapCamera);
        snapCamera.position.copy(fit.position);
        snapCamera.lookAt(fit.target);
      }
      snapCamera.updateProjectionMatrix();
      snapCamera.updateMatrixWorld();

      if (options.backgroundColor !== undefined) {
        this.scene.background = new THREE.Color(options.backgroundColor);
      } else if (options.mimeType === "image/jpeg" && this.scene.background === null) {
        this.scene.background = new THREE.Color(0x0f131a);
      }

      this.renderer.render(this.scene, snapCamera);

      // Copy pixels synchronously in the same JS turn so preserveDrawingBuffer: false remains safe.
      const glCanvas = this.renderer.domElement;
      const outCanvas = document.createElement("canvas");
      outCanvas.width = Math.max(1, glCanvas.width);
      outCanvas.height = Math.max(1, glCanvas.height);
      const ctx = outCanvas.getContext("2d");
      if (!ctx) {
        throw new Error("Failed to acquire 2D canvas context for snapshot capture");
      }
      if (options.backgroundColor !== undefined) {
        ctx.fillStyle = options.backgroundColor;
        ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
      } else if (options.mimeType === "image/jpeg") {
        ctx.fillStyle = this.themePalette.backdrop ?? "#0f131a";
        ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
      }
      ctx.drawImage(glCanvas, 0, 0, outCanvas.width, outCanvas.height);
      return outCanvas;
    } finally {
      this.scene.background = prevSceneBg;
      this.renderer.setPixelRatio(prevPixelRatio);
      this.renderer.setSize(Math.max(1, prevSize.x), Math.max(1, prevSize.y), false);
      if (options.timeSeconds !== undefined && this.currentMotion) {
        if (this.solver && this.draftMotion && this.draftAnchors) {
          this.applyPoseSilent(prevTime);
        } else if (this.action && this.mixer) {
          this.action.time = prevActionTime;
          this.mixer.update(0);
          const restoredTime = Math.max(0, Math.min(this.currentMotion.duration_s, prevActionTime));
          const { primary, secondary } = this.resolveHighlightsAt(restoredTime);
          this.applyMuscleHighlights(primary, secondary);
          this.updateProps();
        }
      }
      this.renderer.render(this.scene, this.camera);
    }
  }

  /**
   * Render and capture the current (or requested) frame as an image Blob.
   * Copies synchronously from the WebGL drawing buffer so it works with preserveDrawingBuffer: false.
   */
  public async captureSnapshot(options: CaptureSnapshotOptions = {}): Promise<Blob> {
    const mimeType = options.mimeType ?? "image/png";
    const outCanvas = this.renderSnapshotCanvas(options);
    return await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error(`Failed to encode snapshot as ${mimeType}`));
            return;
          }
          resolve(blob);
        },
        mimeType,
        options.quality
      );
    });
  }

  /**
   * Synchronous convenience wrapper returning a data URL for the captured frame.
   */
  public captureSnapshotDataUrl(options: CaptureSnapshotOptions = {}): string {
    const mimeType = options.mimeType ?? "image/png";
    const outCanvas = this.renderSnapshotCanvas(options);
    return outCanvas.toDataURL(mimeType, options.quality);
  }

  private emitFrameState(): void {
    if (!this.currentMotion) return;
    const t = this.getCurrentPlaybackTime();
    const { phase, primary, secondary } = this.resolveHighlightsAt(t);

    this.applyMuscleHighlights(primary, secondary);

    const examiner = this.examiner && examinerAt(this.currentMotion.phases, t);
    const state: FrameState = {
      ...(examiner && { examiner }),
      ...(this.guides?.cue && { guideCue: this.guides.cue }),
      time: t,
      duration: this.currentMotion.duration_s,
      playing: this.playing,
      phaseLabel: phase?.label ?? this.currentMotion.name,
      cue: phase?.cue ?? this.currentMotion.description,
      primaryMuscles: primary,
      secondaryMuscles: secondary,
      diagnostics: this.lastDiagnostics,
      loopRange: this.loopRange ? { ...this.loopRange } : null,
    };
    const other = this.syncComparisonPose();
    if (other?.currentMotion) {
      const time = other.getCurrentPlaybackTime();
      state.comparison = { time, phaseLabel: other.getCurrentPhase(time)?.label ?? other.currentMotion.name };
    }
    this.lastFrameState = state;
    for (const listener of this.frameListeners) {
      listener(state);
    }
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspectChanged = this.camera.aspect !== width / height;
    const previousDistance = aspectChanged && this.cutawayTarget &&
      (this.cutaway?.region === "ankle" || this.cutaway?.region === "spine")
      ? this.cutawayDistance() : 0;
    this.camera.aspect = width / height;
    if (previousDistance) {
      this.camera.position.sub(this.controls.target).multiplyScalar(this.cutawayDistance() / previousDistance).add(this.controls.target);
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (aspectChanged && this.activePreset) this.setCameraPreset(this.activePreset, true);
  }

  /** Draw a second motion in an equal-sized pane from the same camera and playhead. */
  public async compareWith(container: HTMLElement, motion: string | MotionDocument, timeAt = (t: number) => t): Promise<void> {
    if (!this.currentMotion || !this.manifest) throw new Error("Load a motion before comparing");
    this.clearComparison();
    this.setFigureBuild("original");
    const other = new MovementViewer(container, {
      autoPlay: false, theme: this.getTheme(), showProps: this.showProps, appearance: this.getFigureAppearance(),
      showFloor: this.floorMesh?.visible, showGrid: this.gridVisible, backgroundColor: this.explicitBackgroundColor,
    });
    // Only the primary tick drives the pair, including when paused or stepping backward.
    cancelAnimationFrame(other.rafId);
    other.controls.enabled = false;
    other.assetBaseUrl = this.assetBaseUrl;
    other.rigSchema = this.rigSchema;
    other.motionVersion = this.motionVersion;
    this.comparison = { other, timeAt };
    const isCanceled = () => this.comparison?.other !== other;
    try {
      await other.useManifest(this.manifest);
      if (isCanceled()) return;
      if (typeof motion === "string") await other.loadMotion(motion, { isCanceled });
      else await other.loadMotionDraft(motion, { isCanceled });
      if (isCanceled()) return;
      // The primary controls can change while the second clip is loading.
      other.setPropsVisible(this.showProps);
      for (const item of this.props?.items.values() ?? []) {
        if (other.props?.items.has(item.id)) other.setPropVisible(item.id, item.visible);
      }
      if (this.activePreset) this.setCameraPreset(this.activePreset, true);
      this.emitFrameState();
    } catch (error) {
      if (isCanceled()) return;
      this.clearComparison();
      throw error;
    }
  }

  /** Swap the draft in the second pane, and how it follows the playhead, without rebuilding the pane. */
  public updateComparison(motion: MotionDocument, timeAt = (t: number) => t): void {
    const other = this.comparison?.other;
    if (!this.comparison || !other?.isDraftMode()) return;
    this.comparison.timeAt = timeAt;
    other.updateMotionDraft(motion);
    this.emitFrameState();
  }

  /** Solve one pose of a candidate draft on the second figure, measure it, then restore the pose on show. */
  public probeComparison<T>(motion: MotionDocument, time: number, measure: (figure: THREE.Object3D) => T): T | undefined {
    const other = this.comparison?.other;
    if (!other?.solver || !other.currentRoot || !other.draftMotion || !other.draftAnchors) return;
    other.solver.applyMotionAt(motion, other.solver.captureAnchors(motion), time);
    const result = measure(other.currentRoot);
    other.solver.applyMotionAt(other.draftMotion, other.draftAnchors, other.draftTime);
    return result;
  }

  /** Measure both figures as posed at the playhead: the first pane, then the second. */
  public measureComparison<T>(measure: (figure: THREE.Object3D) => T): [T, T] | undefined {
    const other = this.syncComparisonPose();
    if (!this.currentRoot || !other?.currentRoot) return;
    return [measure(this.currentRoot), measure(other.currentRoot)];
  }

  public clearComparison(): void {
    if (!this.comparison) return;
    this.setComparisonLines([]);
    this.setComparisonMarker(null);
    this.comparison.other.dispose();
    this.comparison.other.renderer.forceContextLoss();
    this.comparison = null;
    if (!this.disposed && this.activePreset) this.setCameraPreset(this.activePreset, true);
  }

  /** Connect the same pairs of bone origins on both figures. An empty list hides the lines. */
  public setComparisonLines(pairs: [string, string][]): void {
    if (!this.comparison) return;
    const { other, lines } = this.comparison;
    lines?.forEach(line => line.dispose());
    this.comparison.lines = undefined;
    if (!pairs.length || !this.currentRoot || !other.currentRoot) return;
    const left = new ComparisonLines(this.currentRoot, pairs, 0x76e8ff);
    const right = new ComparisonLines(other.currentRoot, pairs, 0xd4baff);
    this.scene.add(left);
    other.scene.add(right);
    this.comparison.lines = [left, right];
  }

  /** Ring the same point on both figures, given in metres in the bone's own axes. Null removes the rings. */
  public setComparisonMarker(bone: string | null, offset: [number, number, number] = [0, 0, 0]): void {
    if (!this.comparison) return;
    this.comparison.markers?.forEach(marker => marker.dispose());
    this.comparison.markers = [this, this.comparison.other].flatMap(({ scene, currentRoot }) => {
      const target = bone && currentRoot?.getObjectByName(bone);
      if (!target) return [];
      const marker = new ComparisonMarker(target, offset);
      scene.add(marker);
      return marker;
    });
  }

  /** Muscle highlights follow the first figure. Turn them off on both until the comparison closes. */
  public setComparisonHighlights(visible: boolean): void {
    if (!this.comparison) return;
    this.comparison.plain = !visible;
    this.emitFrameState();
  }

  /**
   * Fit the current pose around the specified landmarks, keeping both figures at one scale.
   * Without landmarks, fit both whole movements. Look from a preset or from a direction.
   */
  public frameComparison(from: CameraPreset | [number, number, number], bones?: string[]): void {
    const other = this.syncComparisonPose();
    if (!other) return;
    const view = typeof from === "string" ? CAMERA_PRESETS[from] : { pos: from, target: [0, 0, 0] as [number, number, number] };
    const points: number[] = bones ? [] : [...this.getFramingPoints("three_quarter")];
    for (const root of [this.currentRoot, other.currentRoot]) {
      for (const name of bones ?? []) {
        const p = root?.getObjectByName(name)?.getWorldPosition(new THREE.Vector3());
        if (!p) continue;
        for (const x of [-0.1, 0.1]) for (const y of [-0.1, 0.1]) for (const z of [-0.1, 0.1]) {
          points.push(p.x + x, p.y + y, p.z + z);
        }
      }
    }
    if (!points.length) return;
    const { position, target } = fitPreset(view, this.camera, new Float32Array(points), this.controls.minDistance);
    this.restoreCameraView({ preset: null, position: position.toArray(), target: target.toArray() }, true);
  }

  private syncComparisonPose() {
    if (!this.comparison?.other.currentMotion) return;
    const { other, timeAt } = this.comparison;
    const time = timeAt(this.getCurrentPlaybackTime());
    if (time !== other.getCurrentPlaybackTime()) other.applyPoseSilent(time, false);
    this.comparison.lines?.forEach(line => line.update());
    this.comparison.markers?.forEach(marker => marker.update());
    return other;
  }

  private renderComparison(): void {
    const other = this.comparison?.other;
    if (!other?.currentMotion) return;
    // The muscle panel controls the same selection on both figures.
    other.applyMuscleHighlights(this.lastActivePrimary, this.lastActiveSecondary);
    other.camera.copy(this.camera);
    other.renderer.render(other.scene, other.camera);
  }

  private advancePlayback(dt: number): void {
    if (this.solver && this.draftMotion && this.draftAnchors && this.playing) {
      const dur = Math.max(1e-4, this.draftMotion.duration_s);
      const next = this.draftTime + dt * this.speed;
      if (this.loopRange) {
        const span = Math.max(0.02, this.loopRange.end - this.loopRange.start);
        if (next < this.loopRange.start || next >= this.loopRange.end) {
          this.draftTime = this.loopRange.start + ((((next - this.loopRange.start) % span) + span) % span);
        } else {
          this.draftTime = next;
        }
      } else if (this.draftMotion.loop ?? true) {
        this.draftTime = next % dur;
      } else if (next >= dur) {
        this.draftTime = dur;
        this.playing = false;
      } else {
        this.draftTime = next;
      }
      this.lastDiagnostics = this.solver.applyMotionAt(this.draftMotion, this.draftAnchors, this.draftTime);
    } else if (this.mixer && this.playing) {
      this.mixer.update(dt * this.speed);
      if (this.loopRange && this.action) {
        // LoopOnce clamps at the last Float32 sample, which can fall just
        // short of the manifest end. LoopRepeat already wraps in the mixer.
        const end = Math.min(this.loopRange.end, this.action.getClip().duration);
        if (this.action.time < this.loopRange.start - 1e-4 || this.action.time >= end) {
          this.action.paused = false;
          this.action.time = this.loopRange.start;
          this.mixer.update(0);
        }
      }
    }
  }

  private tick = (): void => {
    this.rafId = requestAnimationFrame(this.tick);
    this.advancePlayback(Math.min(0.05, this.clock.getDelta()));

    if (this.targetCamPos && this.targetLookAt) {
      this.camera.position.lerp(this.targetCamPos, 0.12);
      this.controls.target.lerp(this.targetLookAt, 0.12);
      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.015 &&
        this.controls.target.distanceTo(this.targetLookAt) < 0.015
      ) {
        this.camera.position.copy(this.targetCamPos);
        this.controls.target.copy(this.targetLookAt);
        this.targetCamPos = null;
        this.targetLookAt = null;
      }
    }

    this.controls.update();
    // Keep high-bar views above standing height even after orbiting or reopening a link.
    const overhead = this.guides || this.currentMotion?.tags?.includes("wrist-cuff") ||
      this.currentMotion?.equipment?.includes("pullup_bar");
    const clampedTargetY = THREE.MathUtils.clamp(this.controls.target.y, 0.05, overhead ? 2.5 : 1.75);
    if (clampedTargetY !== this.controls.target.y) {
      this.camera.position.y += clampedTargetY - this.controls.target.y;
      this.controls.target.y = clampedTargetY;
      this.camera.lookAt(this.controls.target);
    }
    this.updateProps();
    this.emitFrameState();
    this.renderComparison();
    this.renderer.render(this.scene, this.camera);
  };

  private disposeObjectSubtree(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          mat?.dispose();
        }
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.clearComparison();
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.frameListeners.clear();
    this.controls.dispose();
    this.guides?.dispose();
    this.cutaway?.dispose();
    if (this.currentRoot) {
      this.disposeObjectSubtree(this.currentRoot);
    }
    this.examiner?.dispose();
    this.disposeObjectSubtree(this.propGroup);
    if (this.floorMesh) {
      this.floorMesh.geometry.dispose();
      (this.floorMesh.material as THREE.Material).dispose();
    }
    if (this.shadowFloorMesh) {
      this.shadowFloorMesh.geometry.dispose();
      (this.shadowFloorMesh.material as THREE.Material).dispose();
    }
    if (this.gridHelper) {
      this.gridHelper.geometry.dispose();
      const gm = this.gridHelper.material;
      if (Array.isArray(gm)) gm.forEach((m) => m.dispose());
      else gm.dispose();
    }
    this.muscleMaskTexture?.dispose();
    this.fallbackMaskTexture.dispose();
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
