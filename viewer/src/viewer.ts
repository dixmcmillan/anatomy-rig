import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  RigSolver,
  type AccessorySpec,
  type ApparatusSpec,
  type EasingMode,
  type FloorPinId,
  type MotionAnchors,
  type MotionDocument,
  type PoseDiagnostics,
  type RigSchema,
  type SampledPose,
  type SelfPinSpec,
  type SurfacePinSpec,
} from "./solver";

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
  group?: string;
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
  easing?: EasingMode;
  pelvis_offset_m?: [number, number, number];
  floor_pins?: FloorPinId[];
  self_pins?: SelfPinSpec[];
  surface_pins?: SurfacePinSpec[];
  active_muscles: MuscleActivation;
  dofs: Record<string, number>;
}

export type MotionCategory =
  | "strength"
  | "cars"
  | "pails_rails"
  | "mobility"
  | "locomotion"
  | "articulation";

export type MotionDifficulty = "foundational" | "intermediate" | "advanced";

export type MotionProp = "none" | "barbell" | "trx";

export interface MotionEntry {
  id: string;
  name: string;
  description: string;
  glb: string;
  fps: number;
  duration_s: number;
  loop: boolean;
  ground_contact?: string;
  floor_pins?: FloorPinId[];
  self_pins?: SelfPinSpec[];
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

export interface FrameState {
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
  showFloor?: boolean;
  showGrid?: boolean;
  showProps?: boolean;
  backgroundColor?: string | number | null;
  initialPreset?: CameraPreset;
  autoPlay?: boolean;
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
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const TRX_ANCHOR_L = new THREE.Vector3(0.16, 2.40, 1.35);
const TRX_ANCHOR_R = new THREE.Vector3(-0.16, 2.40, 1.35);
const WORLD_DOWN = new THREE.Vector3(0, -1, 0);
const BAND_RADIAL_SEGS = 18;
const BAND_VERT_COUNT = BAND_RADIAL_SEGS * 4;

interface HandBasis {
  palmCenter: THREE.Vector3;
  fingerDir: THREE.Vector3;
  radialDir: THREE.Vector3;
  palmNormal: THREE.Vector3;
  armDir: THREE.Vector3;
}

interface AccessoryBinding {
  spec: AccessorySpec;
  objs: THREE.Object3D[];
  shaftMesh?: THREE.Mesh;
  capL?: THREE.Mesh;
  capR?: THREE.Mesh;
  bandMesh?: THREE.Mesh;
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
  private currentRoot: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private action: THREE.AnimationAction | null = null;
  private solver: RigSolver | null = null;
  private draftMotion: MotionDocument | null = null;
  private draftAnchors: MotionAnchors | null = null;
  private draftTime = 0;
  private lastDiagnostics: PoseDiagnostics | null = null;
  private muscleMaskTexture: THREE.Texture | null = null;
  private muscleZoneIndex = new Map<string, number>();
  private muscleStateArray = new Float32Array(35);
  private muscleMaterials = new Map<string, THREE.MeshStandardMaterial>();
  private restMuscleColors = new Map<string, THREE.Color>();
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private floorMesh: THREE.Mesh | null = null;
  private shadowFloorMesh: THREE.Mesh | null = null;
  private gridHelper: THREE.GridHelper | null = null;
  private propGroup = new THREE.Group();
  private apparatusGroup = new THREE.Group();
  private apparatusKey = "";
  private accessoryGroup = new THREE.Group();
  private accessoryKey = "";
  private accessoryBindings: AccessoryBinding[] = [];
  private barbellGroup: THREE.Group | null = null;
  private trxGroup: THREE.Group | null = null;
  private trxStrapL: THREE.Mesh | null = null;
  private trxStrapR: THREE.Mesh | null = null;
  private trxHandleL: THREE.Mesh | null = null;
  private trxHandleR: THREE.Mesh | null = null;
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
  private autoMuscleHighlight = true;
  private manualPrimary = new Set<string>();
  private manualSecondary = new Set<string>();

  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt: THREE.Vector3 | null = null;
  private frameListeners = new Set<(state: FrameState) => void>();
  private lastFrameState: FrameState | null = null;
  private rafId = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, options: MovementViewerOptions = {}) {
    this.container = container;
    this.playing = options.autoPlay ?? true;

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
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.7;
    this.controls.minDistance = 0.65;
    this.controls.maxDistance = 6.0;
    this.controls.maxPolarAngle = Math.PI * 0.49; // Keep camera above the floor plane
    this.controls.addEventListener("start", () => {
      // Cancel preset tween if user manually grabs the orbit
      this.targetCamPos = null;
      this.targetLookAt = null;
    });

    this.setCameraPreset(options.initialPreset ?? "three_quarter", true);
    this.setupStudioEnvironment();
    this.setupProps();
    this.scene.add(this.propGroup);
    this.setFloorVisible(options.showFloor ?? true);
    this.setGridVisible(options.showGrid ?? true);
    this.setPropsVisible(options.showProps ?? true);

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
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();
    roomEnv.dispose();

    const hemi = new THREE.HemisphereLight(0xdce6f7, 0x232936, 0.45);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6ec, 1.65);
    keyLight.position.set(2.6, 4.4, 3.0);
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
    this.scene.add(keyLight);

    const contactLight = new THREE.DirectionalLight(0xffffff, 0.35);
    contactLight.position.set(0.0, 4.0, 0.15);
    contactLight.castShadow = true;
    contactLight.shadow.mapSize.set(1024, 1024);
    contactLight.shadow.camera.left = -1.1;
    contactLight.shadow.camera.right = 1.1;
    contactLight.shadow.camera.top = 1.1;
    contactLight.shadow.camera.bottom = -1.1;
    contactLight.shadow.camera.near = 0.5;
    contactLight.shadow.camera.far = 8.0;
    contactLight.shadow.camera.updateProjectionMatrix();
    contactLight.shadow.bias = -0.0003;
    contactLight.shadow.normalBias = 0.015;
    contactLight.shadow.radius = 5.0;
    this.scene.add(contactLight);

    const fillLight = new THREE.DirectionalLight(0xb8d0f5, 0.55);
    fillLight.position.set(-2.8, 2.2, 1.8);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x8ab8ff, 0.95);
    rimLight.position.set(-1.8, 2.8, -3.0);
    this.scene.add(rimLight);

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

    const grid = new THREE.GridHelper(4.4, 16, 0x2d3a4f, 0x1c2433);
    grid.material.transparent = true;
    grid.material.opacity = 0.22;
    grid.position.y = 0.0012;
    this.scene.add(grid);
    this.gridHelper = grid;
  }

  public async loadManifest(manifestUrl: string, assetBaseUrl = "/assets"): Promise<MotionManifest> {
    this.assetBaseUrl = assetBaseUrl.replace(/\/$/, "");
    const res = await fetch(manifestUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
    }
    this.manifest = (await res.json()) as MotionManifest;

    this.muscleZoneIndex.clear();
    this.manifest.muscle_zones.forEach((mz, idx) => {
      this.muscleZoneIndex.set(mz.id, idx + 1);
    });

    if (this.muscleMaskTexture) {
      this.muscleMaskTexture.dispose();
      this.muscleMaskTexture = null;
    }
    if (this.manifest.muscle_mask) {
      const tex = await this.textureLoader.loadAsync(`${this.assetBaseUrl}/${this.manifest.muscle_mask}`);
      tex.flipY = false;
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      this.muscleMaskTexture = tex;
    }

    return this.manifest;
  }

  private attachMuscleMaskShader(mat: THREE.MeshStandardMaterial, maskTex: THREE.Texture): void {
    const texImg = maskTex.image as { width?: number; height?: number } | undefined;
    const texSize = new THREE.Vector2(texImg?.width || 1024, texImg?.height || 1024);

    mat.customProgramCacheKey = () => "anatomy-muscle-mask-v1";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMuscleMask = { value: maskTex };
      shader.uniforms.uMuscleTexSize = { value: texSize };
      shader.uniforms.uMuscleState = { value: this.muscleStateArray };
      shader.uniforms.uPrimaryColor = { value: PRIMARY_MUSCLE_COLOR };
      shader.uniforms.uSecondaryColor = { value: SECONDARY_MUSCLE_COLOR };

      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vMuscleUv;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMuscleUv = uv;");

      const fragHeader = `
#include <common>
uniform sampler2D uMuscleMask;
uniform vec2 uMuscleTexSize;
uniform float uMuscleState[35];
uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
varying vec2 vMuscleUv;

vec2 evalMuscleTexel(vec2 sampleUv) {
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
  return vec2(clamp(p, 0.0, 1.0), clamp(s, 0.0, 1.0));
}

vec2 sampleMuscleStrength(vec2 uv) {
  vec2 texCoord = uv * uMuscleTexSize - 0.5;
  vec2 base = floor(texCoord);
  vec2 f = fract(texCoord);
  vec2 invSize = 1.0 / uMuscleTexSize;
  vec2 m00 = evalMuscleTexel((base + vec2(0.5, 0.5)) * invSize);
  vec2 m10 = evalMuscleTexel((base + vec2(1.5, 0.5)) * invSize);
  vec2 m01 = evalMuscleTexel((base + vec2(0.5, 1.5)) * invSize);
  vec2 m11 = evalMuscleTexel((base + vec2(1.5, 1.5)) * invSize);
  return mix(mix(m00, m10, f.x), mix(m01, m11, f.x), f.y);
}
`;

      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", fragHeader)
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
vec2 mStr = sampleMuscleStrength(vMuscleUv);
float musclePrim = clamp(mStr.x, 0.0, 1.0);
float muscleSec = clamp(mStr.y, 0.0, 1.0) * (1.0 - musclePrim);
diffuseColor.rgb = mix(diffuseColor.rgb, uPrimaryColor, musclePrim * 0.86);
diffuseColor.rgb = mix(diffuseColor.rgb, uSecondaryColor, muscleSec * 0.78);
`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
totalEmissiveRadiance += uPrimaryColor * (musclePrim * 0.24) + uSecondaryColor * (muscleSec * 0.14);
`
        );
    };
    mat.needsUpdate = true;
  }

  private clearCurrentFigure(): void {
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
    this.muscleMaterials.clear();
    this.restMuscleColors.clear();
    this.forearmBoneL = null;
    this.forearmBoneR = null;
    this.handBoneL = null;
    this.handBoneR = null;
    this.middleBoneL = null;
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
            if (this.muscleMaskTexture && mat.name === "mat_body_shell") {
              this.attachMuscleMaskShader(mat, this.muscleMaskTexture);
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
      phases: motion.keyframes.map((kf) => ({
        t: kf.t,
        label: kf.label ?? "",
        cue: kf.cue ?? "",
        ...(kf.easing !== undefined ? { easing: kf.easing } : {}),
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
    const url = schemaUrl ?? `${this.assetBaseUrl}/rig-schema.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch rig schema (${res.status}): ${url}`);
    }
    this.rigSchema = (await res.json()) as RigSchema;
    return this.rigSchema;
  }

  public async loadMotion(
    motionId: string,
    options: { preserveCamera?: boolean } = {}
  ): Promise<MotionEntry> {
    if (!this.manifest) {
      throw new Error("Call loadManifest() before loadMotion()");
    }
    const entry = this.manifest.motions.find((m) => m.id === motionId);
    if (!entry) {
      throw new Error(`Unknown motion id: ${motionId}`);
    }

    const ver = this.motionVersion.get(entry.id);
    const url = ver
      ? `${this.assetBaseUrl}/${entry.glb}?v=${ver}`
      : `${this.assetBaseUrl}/${entry.glb}`;
    const gltf = await this.loader.loadAsync(url);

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
      this.action.play();
      this.action.paused = !this.playing;
    }

    this.currentMotion = entry;
    if (this.mixer) {
      this.mixer.update(0);
    }
    this.updateProps();
    if (!options.preserveCamera && entry.recommended_views.length > 0) {
      this.setCameraPreset(entry.recommended_views[0]);
    }
    this.emitFrameState();
    return entry;
  }

  public async loadMotionDraft(
    motion: MotionDocument,
    options: { preserveCamera?: boolean; initialTime?: number } = {}
  ): Promise<MotionEntry> {
    const schema = await this.loadRigSchema();
    if (!this.solver || !this.currentRoot) {
      const baseRel = this.manifest?.base_figure ?? "base-figure.glb";
      const gltf = await this.loader.loadAsync(`${this.assetBaseUrl}/${baseRel}`);
      this.clearCurrentFigure();
      this.attachLoadedFigure(gltf.scene);
      this.solver = new RigSolver(schema, this.currentRoot!);
    }

    this.draftMotion = motion;
    this.draftTime = Math.max(0, Math.min(motion.duration_s, options.initialTime ?? 0));
    this.loopRange = null;
    this.draftAnchors = this.solver.captureAnchors(motion);
    this.currentMotion = this.toDraftEntry(motion);
    this.lastDiagnostics = this.solver.applyMotionAt(motion, this.draftAnchors, this.draftTime);

    this.updateProps();
    if (!options.preserveCamera && this.currentMotion.recommended_views.length > 0) {
      this.setCameraPreset(this.currentMotion.recommended_views[0]);
    }
    this.emitFrameState();
    return this.currentMotion;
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
    this.currentMotion = this.toDraftEntry(motion);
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
    this.lastDiagnostics = this.solver.applyMotionAt(motion, this.draftAnchors!, this.draftTime);
    this.updateProps();
    this.emitFrameState();
  }

  public async exitDraftMode(
    motionId?: string,
    options: { preserveCamera?: boolean } = {}
  ): Promise<void> {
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
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x252d3b, roughness: 0.85, metalness: 0.1 });

    const barGroup = new THREE.Group();
    const shaftGeo = new THREE.CylinderGeometry(0.014, 0.014, 2.0, 24);
    shaftGeo.rotateZ(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeo, steelMat);
    shaft.castShadow = true;
    barGroup.add(shaft);

    const collarGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.036, 20);
    collarGeo.rotateZ(Math.PI / 2);
    const plateGeo = new THREE.CylinderGeometry(0.195, 0.195, 0.034, 32);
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
      barGroup.add(plate);
    }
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
    const key = list.length > 0 ? JSON.stringify(list) : "";
    if (key !== this.apparatusKey) {
      this.apparatusKey = key;
      this.disposeObjectSubtree(this.apparatusGroup);
      this.apparatusGroup.clear();

      const defaults: Record<string, { size: [number, number, number]; pos: [number, number, number] }> = {
        bench: { size: [0.32, 1.15, 0.45], pos: [0, 0, 0] },
        box: { size: [0.55, 0.55, 0.4], pos: [0, 0, 0] },
        wall: { size: [1.8, 0.08, 2.3], pos: [0, 0, 0] },
        bar: { size: [1.3, 0.032, 0.032], pos: [0, -0.05, 2.18] },
        slant_board: { size: [0.46, 0.4, 0.16], pos: [0, 0, 0] },
        yoga_block: { size: [0.23, 0.15, 0.09], pos: [0, 0, 0] },
      };

      const padMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.76, metalness: 0.08 });
      const boxMat = new THREE.MeshStandardMaterial({ color: 0x2d3542, roughness: 0.84, metalness: 0.06 });
      const steelDarkMat = new THREE.MeshStandardMaterial({ color: 0x1c2330, roughness: 0.46, metalness: 0.62 });
      const barMat = new THREE.MeshStandardMaterial({ color: 0xb4becb, roughness: 0.3, metalness: 0.76 });
      const knurlMat = new THREE.MeshStandardMaterial({ color: 0x566070, roughness: 0.52, metalness: 0.5 });
      const wedgeMat = new THREE.MeshStandardMaterial({ color: 0x2a323e, roughness: 0.86, metalness: 0.06 });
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

        if (item.kind === "bench") {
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
          for (const xSign of [-1, 1]) {
            const trim = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, d * 0.32), steelDarkMat);
            trim.position.set(xSign * (w * 0.5 + 0.002), h * 0.78, 0);
            grp.add(trim);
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
        } else if (item.kind === "yoga_block") {
          const blk = new THREE.Mesh(createRoundedBlockGeometry(w, d, h), yogaBlockMat);
          blk.castShadow = true;
          blk.receiveShadow = true;
          grp.add(blk);
        }

        this.apparatusGroup.add(grp);
      }
    }
    this.apparatusGroup.visible = this.showProps && list.length > 0;
  }

  private createDumbbellMesh(): THREE.Group {
    const grp = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: 0.34, metalness: 0.72 });
    const hexMat = new THREE.MeshStandardMaterial({ color: 0x232933, roughness: 0.82, metalness: 0.08 });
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

  private createKettlebellMesh(): THREE.Group {
    const grp = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x212730, roughness: 0.68, metalness: 0.34 });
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
    bell.castShadow = true;
    bell.receiveShadow = true;
    grp.add(bell);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.074, -0.070, 0),
      new THREE.Vector3(-0.082, -0.026, 0),
      new THREE.Vector3(-0.068, 0.0, 0),
      new THREE.Vector3(0.0, 0.0, 0),
      new THREE.Vector3(0.068, 0.0, 0),
      new THREE.Vector3(0.082, -0.026, 0),
      new THREE.Vector3(0.074, -0.070, 0),
    ]);
    const handleGeo = new THREE.TubeGeometry(curve, 28, 0.0145, 14, false);
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.castShadow = true;
    grp.add(handle);

    const ringGeo = new THREE.TorusGeometry(0.016, 0.003, 10, 18);
    ringGeo.rotateX(Math.PI / 2);
    for (const sign of [-1, 1]) {
      const ring = new THREE.Mesh(ringGeo, accentMat);
      ring.position.set(sign * 0.075, -0.058, 0);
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

  private createDowelBinding(spec: AccessorySpec): AccessoryBinding {
    const grp = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.72, metalness: 0.02 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1d232d, roughness: 0.9, metalness: 0.02 });
    const shaftGeo = new THREE.CylinderGeometry(0.0135, 0.0135, 1.0, 18);
    shaftGeo.rotateZ(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeo, woodMat);
    shaft.castShadow = true;
    grp.add(shaft);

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
    const positions = new Float32Array(BAND_VERT_COUNT * 3);
    const indices: number[] = [];
    const ringCount = BAND_RADIAL_SEGS * 2;
    for (let i = 0; i < ringCount; i++) {
      const iNext = (i + 1) % ringCount;
      const a0 = i * 2;
      const a1 = i * 2 + 1;
      const b0 = iNext * 2;
      const b1 = iNext * 2 + 1;
      indices.push(a0, a1, b0, b0, a1, b1);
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

  private syncAccessories(): void {
    const list = this.currentMotion?.accessories ?? [];
    const key = list.length > 0 ? JSON.stringify(list) : "";
    if (key !== this.accessoryKey) {
      this.accessoryKey = key;
      this.disposeObjectSubtree(this.accessoryGroup);
      this.accessoryGroup.clear();
      this.accessoryBindings = [];

      for (const spec of list) {
        let binding: AccessoryBinding;
        if (spec.kind === "dumbbell") {
          const objs =
            spec.attach === "both_hands"
              ? [this.createDumbbellMesh(), this.createDumbbellMesh()]
              : [this.createDumbbellMesh()];
          binding = { spec, objs };
        } else if (spec.kind === "kettlebell") {
          const objs = [this.createKettlebellMesh()];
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
            binding = { spec, objs: [this.createYogaBlockMesh(0.09, 0.23, 0.15)] };
          } else {
            binding = { spec, objs: [this.createYogaBlockMesh(0.23, 0.15, 0.09)] };
          }
        } else if (spec.kind === "thigh_band") {
          binding = this.createThighBandBinding(spec);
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
      this.showProps && this.accessoryBindings.length > 0 && Boolean(this.currentRoot);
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

  private updateThighBandGeometry(bandMesh: THREE.Mesh): void {
    if (!this.thighBoneL || !this.thighBoneR || !this.shinBoneL || !this.shinBoneR) return;
    const thL = new THREE.Vector3();
    const thR = new THREE.Vector3();
    const shL = new THREE.Vector3();
    const shR = new THREE.Vector3();
    this.thighBoneL.getWorldPosition(thL);
    this.thighBoneR.getWorldPosition(thR);
    this.shinBoneL.getWorldPosition(shL);
    this.shinBoneR.getWorldPosition(shR);

    const pL = thL.clone().lerp(shL, 0.70);
    const pR = thR.clone().lerp(shR, 0.70);
    const latVec = pL.clone().sub(pR);
    const dist = latVec.length();
    if (dist < 1e-4) return;
    const dHalf = 0.5 * dist;
    const latDir = latVec.multiplyScalar(1 / dist);
    const center = pL.clone().add(pR).multiplyScalar(0.5);

    const femL = thL.clone().sub(shL).normalize();
    const femR = thR.clone().sub(shR).normalize();
    const avgAxis = femL.add(femR).normalize();
    const fwdDir = new THREE.Vector3().crossVectors(latDir, avgAxis);
    if (fwdDir.lengthSq() < 1e-6) fwdDir.set(0, 0, 1);
    else fwdDir.normalize();
    const bandUp = new THREE.Vector3().crossVectors(fwdDir, latDir).normalize();

    const rx = 0.076;
    const rz = 0.082;
    const halfW = 0.028;
    const posAttr = bandMesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const p = new THREE.Vector3();

    let vIdx = 0;
    const emitVert = (u: number, v: number) => {
      for (const s of [1, -1]) {
        p.copy(center)
          .addScaledVector(latDir, u)
          .addScaledVector(fwdDir, v)
          .addScaledVector(bandUp, s * halfW);
        arr[vIdx++] = p.x;
        arr[vIdx++] = p.y;
        arr[vIdx++] = p.z;
      }
    };

    for (let i = 0; i < BAND_RADIAL_SEGS; i++) {
      const phi = -0.5 * Math.PI + (Math.PI * i) / (BAND_RADIAL_SEGS - 1);
      emitVert(dHalf + rx * Math.cos(phi), rz * Math.sin(phi));
    }
    for (let i = 0; i < BAND_RADIAL_SEGS; i++) {
      const phi = 0.5 * Math.PI + (Math.PI * i) / (BAND_RADIAL_SEGS - 1);
      emitVert(-dHalf + rx * Math.cos(phi), rz * Math.sin(phi));
    }

    posAttr.needsUpdate = true;
    bandMesh.geometry.computeVertexNormals();
  }

  private updateAccessories(): void {
    if (!this.showProps || this.accessoryBindings.length === 0 || !this.currentRoot) return;
    this.currentRoot.updateWorldMatrix(true, true);
    const basisL = this.getHandBasis("L");
    const basisR = this.getHandBasis("R");

    for (const b of this.accessoryBindings) {
      const { spec, objs } = b;
      if (spec.kind === "dumbbell") {
        const sides: Array<HandBasis | null> =
          spec.attach === "hand_L" ? [basisL] : spec.attach === "hand_R" ? [basisR] : [basisL, basisR];
        sides.forEach((hb, idx) => {
          const obj = objs[idx];
          if (!obj || !hb) return;
          obj.position.copy(hb.palmCenter);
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
          const pL = thL.clone().lerp(shL, 0.74);
          const pR = thR.clone().lerp(shR, 0.74);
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
        this.updateThighBandGeometry(b.bandMesh);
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

  private getPalmGripCenter(handBone: THREE.Object3D, midBone: THREE.Object3D | null, out: THREE.Vector3): THREE.Vector3 {
    handBone.getWorldPosition(out);
    if (midBone) {
      const midPos = new THREE.Vector3();
      midBone.getWorldPosition(midPos);
      out.lerp(midPos, 0.55);
    }
    return out;
  }

  private updateProps(): void {
    this.syncApparatusProps();
    this.syncAccessories();
    this.updateAccessories();
    const propKind: MotionProp = this.currentMotion?.prop ?? "none";
    const visible = this.showProps && propKind !== "none" && !!this.currentRoot && !!this.handBoneL && !!this.handBoneR;
    if (!visible) {
      if (this.barbellGroup) this.barbellGroup.visible = false;
      if (this.trxGroup) this.trxGroup.visible = false;
      return;
    }

    this.currentRoot!.updateWorldMatrix(true, true);
    const gripL = this.getPalmGripCenter(this.handBoneL!, this.middleBoneL, new THREE.Vector3());
    const gripR = this.getPalmGripCenter(this.handBoneR!, this.middleBoneR, new THREE.Vector3());

    if (propKind === "barbell" && this.barbellGroup) {
      if (this.trxGroup) this.trxGroup.visible = false;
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

      updateStrap(TRX_ANCHOR_L, gripL, this.handBoneL!, this.trxStrapL, this.trxHandleL);
      updateStrap(TRX_ANCHOR_R, gripR, this.handBoneR!, this.trxStrapR, this.trxHandleR);
    }
  }

  public setCameraPreset(preset: CameraPreset, immediate = false): void {
    const cfg = CAMERA_PRESETS[preset];
    if (!cfg) return;
    if (immediate) {
      this.targetCamPos = null;
      this.targetLookAt = null;
      this.camera.position.set(...cfg.pos);
      this.controls.target.set(...cfg.target);
      this.controls.update();
      return;
    }
    this.targetCamPos = new THREE.Vector3(...cfg.pos);
    this.targetLookAt = new THREE.Vector3(...cfg.target);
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

  public getCurrentMotion(): MotionEntry | null {
    return this.currentMotion;
  }

  public getFrameState(): FrameState | null {
    return this.lastFrameState;
  }

  public setFloorVisible(visible: boolean): void {
    if (this.floorMesh) this.floorMesh.visible = visible;
    if (this.shadowFloorMesh) this.shadowFloorMesh.visible = visible;
  }

  public setGridVisible(visible: boolean): void {
    if (this.gridHelper) this.gridHelper.visible = visible;
  }

  public setPropsVisible(visible: boolean): void {
    this.showProps = visible;
    this.updateProps();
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
    for (const p of this.currentMotion.phases) {
      if (t >= p.t - 1e-4) active = p;
    }
    return active;
  }

  private applyMuscleHighlights(primary: string[], secondary: string[]): void {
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
        const restColor = this.restMuscleColors.get(id) ?? REST_MUSCLE_COLOR;
        mat.color.copy(restColor);
        mat.emissive.copy(BLACK);
        mat.emissiveIntensity = 0.0;
      }
    }
  }

  private emitFrameState(): void {
    if (!this.currentMotion) return;
    const dur = Math.max(1e-4, this.currentMotion.duration_s);
    const t =
      this.solver && this.draftMotion
        ? this.draftTime
        : this.action
          ? this.action.time % dur
          : 0;
    const phase = this.getCurrentPhase(t);
    const primary = this.autoMuscleHighlight
      ? (phase?.active_muscles.primary ?? this.currentMotion.muscles.primary)
      : Array.from(this.manualPrimary);
    const secondary = this.autoMuscleHighlight
      ? (phase?.active_muscles.secondary ?? this.currentMotion.muscles.secondary)
      : Array.from(this.manualSecondary);

    this.applyMuscleHighlights(primary, secondary);

    const state: FrameState = {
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
    this.lastFrameState = state;
    for (const listener of this.frameListeners) {
      listener(state);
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
      if (this.loopRange && this.action && this.currentMotion) {
        const dur = Math.max(1e-4, this.currentMotion.duration_s);
        const cur = ((this.action.time % dur) + dur) % dur;
        if (cur < this.loopRange.start - 1e-4 || cur >= this.loopRange.end) {
          this.action.paused = false;
          this.action.time = this.loopRange.start;
          this.mixer.update(0);
        }
      }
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
    const clampedTargetY = THREE.MathUtils.clamp(this.controls.target.y, 0.05, 1.75);
    if (clampedTargetY !== this.controls.target.y) {
      this.camera.position.y += clampedTargetY - this.controls.target.y;
      this.controls.target.y = clampedTargetY;
      this.camera.lookAt(this.controls.target);
    }
    this.emitFrameState();
    this.updateProps();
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
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.frameListeners.clear();
    this.controls.dispose();
    if (this.currentRoot) {
      this.disposeObjectSubtree(this.currentRoot);
    }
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
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
