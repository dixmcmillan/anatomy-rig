import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { PullArrow, supportPatches, type GuideEquipment } from "./guide-geometry.js";
import { addGuideBlade, ScapulaPose } from "./shoulder.js";

export interface MotionGuideLayers {
  path: boolean;
  steady: boolean;
  start: boolean;
  fade?: boolean;
  /** Direction only, from the visible load or ankle strap. */
  resistance?: boolean;
  /** Intended supports confirmed at the current pose. */
  support?: boolean;
  /** One of the movement's offered points. Defaults to the first. */
  landmark?: string;
  frame?: "room" | "chest";
}

interface Landmark {
  moving: string;
  path: string;
}

interface Guide {
  moving: string;
  /** Omit when the lesson is that the landmark stays put. Only the steady marker is offered. */
  path?: string;
  alternatives?: readonly Landmark[];
  chestFrame?: boolean;
  question?: (phase: string) => string;
  reference?: string;
  steady?: string;
  resistance?: "dumbbell" | "kettlebell" | "band";
  support?: "floor" | "chair";
  surface?: "abdominal_excursion" | "lateral_rib_expansion";
  cue?: (phase: string) => string;
}

const reach = { moving: "hand_R", path: "Wrist path", reference: "spine_thoracic_mid", steady: "Steady ribs" };
const knee = { moving: "shin_R", path: "Right knee" };
const pelvis = { moving: "pelvis", path: "Pelvis" };
const upperChest = { moving: "spine_thoracic_upper", path: "Upper chest" };
const elbow = { moving: "forearm_R", path: "Right elbow" };
const bar = {
  moving: "inferior_angle_R", path: "Right blade tip", alternatives: [elbow], chestFrame: true,
  reference: "middle_01_R", steady: "Bar hand",
};
const stance = { reference: "hindfoot_R", steady: "R ankle" };
const hips = { ...pelvis, ...stance, alternatives: [knee] };
const rock = { moving: "shin_R", path: "Knee path", reference: "hindfoot_R", steady: "Ankle" };
const drop = { moving: "hindfoot_R", path: "Ankle path", reference: "toe_1_01_R", steady: "Big toe" };
const breath = (phase: string) => {
  switch (phase) {
    case "Forward": case "Widen": return "Inhale as the outline expands";
    case "Pause": return "Pause at the expanded outline";
    case "Return": return "Exhale as the outline returns";
    case "Still outline": case "Still profile": return "Rest at the starting outline";
    default: return "";
  }
};

const guides = new Map<string, Guide>([
  ["scapular-pull-up", {
    ...bar, question: () => "How far does the blade slide with long arms?",
  }],
  ["pull-up", {
    ...bar, question: phase => phase === "Lower" ? "When do the arms straighten again?"
      : "What moves before the elbows bend?",
  }],
  ["single-arm-dumbbell-row", {
    ...bar, alternatives: [elbow, { moving: "hand_R", path: "Right wrist" }],
    reference: "middle_01_L", steady: "Bench hand",
    question: () => "What changes when you follow the chest turn?",
  }],
  ["bench-sit-to-stand", {
    ...upperChest, ...stance, alternatives: [pelvis],
    question: () => "Does the chest move before the hips rise?",
  }],
  ["half-kneel-to-stand", {
    ...knee, alternatives: [{ moving: "toe_1_01_R", path: "Right big toe" }],
    reference: "hindfoot_L", steady: "L ankle",
    question: phase => ["Shift left", "Step back", "Lower"].includes(phase)
      ? "When does the right foot step back?"
      : "Does the knee lift before the foot steps in?",
  }],
  ["single-leg-romanian-deadlift", {
    moving: "hindfoot_L", path: "Left ankle", ...stance, alternatives: [upperChest],
    question: () => "Where does the ankle go as the chest tips forward?",
  }],
  ["hand-supported-mini-squat", {
    moving: "hand_R", reference: "hand_R", steady: "Right wrist",
    question: () => "Does the wrist stay level on the pole as the hips move?",
  }],
  ["bodyweight-squat", hips],
  ["hip-led-squat", hips],
  ["wall-reach-hip-hinge", hips],
  ["kettlebell-goblet-squat", {
    ...hips, resistance: "kettlebell", cue: () => "Gravity pulls the bell down · The band pulls inward",
  }],
  ["dumbbell-arm-bar-roll", {
    moving: "upper_arm_R", path: "R shoulder path", resistance: "dumbbell",
    cue: () => "Gravity pulls the right dumbbell down",
  }],
  ["loaded-bird-dog", { moving: "shin_L", path: "L knee path", support: "floor" }],
  ["incline-roman-chair-side-bend", { moving: "spine_thoracic_upper", path: "Chest path", support: "chair" }],
  ["knee-to-wall-ankle-rock", rock],
  ["banded-ankle-dorsiflexion-mobilization", {
    ...rock, resistance: "band", cue: () => "Band pulls back toward the low pole",
  }],
  ["elevated-foot-banded-ankle-rock", {
    ...rock, resistance: "band", cue: () => "Band pulls down and back toward the low pole",
  }],
  ["straight-knee-heel-drop-off-a-step", drop],
  ["bent-knee-heel-drop-off-a-step", drop],
  ["seated-ankle-cars", {
    moving: "toe_1_01_R", path: "Toe path", reference: "shin_R", steady: "Knee",
  }],
  ["abdominal-excursion", {
    moving: "spine_lumbar_upper", surface: "abdominal_excursion", path: "Abdomen",
    reference: "spine_lumbar_upper", steady: "Spine", cue: breath,
  }],
  ["lateral-rib-expansion", {
    moving: "spine_thoracic_lower", surface: "lateral_rib_expansion", path: "Rib path",
    reference: "spine_thoracic_lower", steady: "Spine", cue: breath,
  }],
  ["shoulder-car", reach],
  ["wall-slide", reach],
  ["overhead-press", reach],
  ["overhead-shoulder-axial-rotation", {
    moving: "middle_01_R", path: "Hand path", reference: "forearm_R", steady: "Steady elbow",
  }],
  ["quadruped-scapular-push-up", {
    moving: "spine_thoracic_upper", path: "Chest path", reference: "hand_R", steady: "Planted wrist",
  }],
]);

export function motionGuideFor(id: string): Readonly<Guide> | undefined {
  return guides.get(id);
}

export function rightBladeTip(blade: ScapulaPose, point: THREE.Vector3) {
  blade.update();
  // First lowest vertex of the right blade in the bind atlas (metres).
  return point.set(-0.1014, 1.294, -0.0442).applyMatrix4(blade.plate.matrixWorld);
}

// The breath demonstrations deform the surface while the spine stays still.
// Find the largest displacement on the right half of the named GLB target.
// Track that same skinned vertex throughout the clip, even on reverse seeks.
function landmark(root: THREE.Object3D, body: THREE.SkinnedMesh, guide: Guide) {
  const index = guide.surface && body.morphTargetDictionary?.[guide.surface];
  const offsets = index === undefined ? undefined : body.geometry.morphAttributes.position?.[index];
  if (offsets && body.geometry.morphTargetsRelative) {
    const delta = new THREE.Vector3();
    let peak = 0, vertex = 0;
    for (let i = 0; i < offsets.count; i++) {
      const size = delta.fromBufferAttribute(offsets, i).lengthSq();
      if (size > peak && body.geometry.attributes.position.getX(i) <= 0) {
        peak = size;
        vertex = i;
      }
    }
    if (peak) return (point: THREE.Vector3) => {
      root.updateMatrixWorld(true);
      return body.getVertexPosition(vertex, point).applyMatrix4(body.matrixWorld);
    };
  }
  const bone = root.getObjectByName(guide.moving)!;
  return (point: THREE.Vector3) => bone.getWorldPosition(point);
}

// Freeze the deformed surface once, including pose correctives. It shares
// neither a skeleton nor disposable geometry with the playing figure.
function startingPose(body: THREE.SkinnedMesh) {
  const geometry = new THREE.BufferGeometry();
  const count = body.geometry.attributes.position.count;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    body.getVertexPosition(i, v).applyMatrix4(body.matrixWorld);
    positions.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.setAttribute("position", positions);
  geometry.setIndex(body.geometry.index?.clone() ?? null);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: 0x869ee7, roughness: 0.85, transparent: true, opacity: 0.38,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
  }));
  mesh.name = "start";
  return mesh;
}

// Screen-sized marks stay legible when the model is small. Use an outlined
// ring for the fixed target and a solid dot for the actual joint.
function mark(size: number, color: number, shape: "ring" | "dot" | "diamond" = "dot") {
  const ring = shape === "ring";
  const material = new THREE.PointsMaterial({
    size, color, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_particle_fragment>", `
      vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
      float r = ${shape === "diamond" ? "p.x + p.y" : "length(p)"};
      float edge = fwidth(r) * 0.55;
      ${ring ? "r = abs(r - 0.74) / 0.26; edge /= 0.26;" : ""}
      float border = ${ring ? "0.60" : "0.78"};
      diffuseColor.a *= 1.0 - smoothstep(1.0 - edge, 1.0 + edge, r);
      float rim = smoothstep(border - edge, border + edge, r);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.008, 0.023, 0.044), rim);
    `);
  };
  material.customProgramCacheKey = () => "guide-" + shape;
  const point = new THREE.Points(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]), material);
  point.renderOrder = 5;
  return point;
}

function line(points: THREE.Vector3[], color: number, width: number, order: number) {
  const geometry = new LineGeometry().setPositions(points.flatMap(p => p.toArray()));
  const material = new LineMaterial({
    color, linewidth: width, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
  });
  const stroke = new Line2(geometry, material);
  stroke.renderOrder = order;
  stroke.frustumCulled = false;
  return stroke;
}

const cyan = 0x44edff;
const gold = 0xffc45b;

class GuideGroup extends THREE.Group {
  dispose() {
    this.removeFromParent();
    this.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    this.clear();
  }
}

/** Screen-width segments between live landmarks on each comparison figure. */
export class ComparisonLines extends GuideGroup {
  private readonly segments: Array<() => void> = [];

  constructor(root: THREE.Object3D, pairs: [string, string][], color: number) {
    super();
    for (const [from, to] of pairs) {
      const a = root.getObjectByName(from);
      const b = root.getObjectByName(to);
      if (!a || !b) continue;
      const start = mark(10, color);
      const end = mark(10, color);
      const points = [start.position, end.position];
      const strokes = [line(points, 0x13243b, 4.5, 1), line(points, color, 2, 2)];
      this.add(...strokes, start, end);
      this.segments.push(() => {
        a.getWorldPosition(start.position);
        b.getWorldPosition(end.position);
        for (const stroke of strokes) {
          const { instanceStart, instanceEnd } = stroke.geometry.attributes;
          instanceStart.setXYZ(0, start.position.x, start.position.y, start.position.z);
          instanceEnd.setXYZ(0, end.position.x, end.position.y, end.position.z);
          instanceStart.needsUpdate = instanceEnd.needsUpdate = true;
        }
      });
    }
  }

  update() {
    for (const update of this.segments) update();
  }
}

/** One ring that follows a point on a bone. The offset is in metres in the bone's own axes. */
export class ComparisonMarker extends GuideGroup {
  constructor(private readonly bone: THREE.Object3D, private readonly offset: [number, number, number]) {
    super();
    this.add(mark(22, gold, "ring"));
  }

  update() {
    this.bone.localToWorld(this.children[0].position.set(...this.offset));
  }
}

export class MotionGuides extends GuideGroup {
  readonly worldPoint = new THREE.Vector3();
  private readonly path = new THREE.Group();
  readonly hasPath: boolean;
  private readonly route = new THREE.Group();
  private readonly chest?: THREE.Object3D;
  private readonly sweep = new THREE.Box3();
  private readonly steady = new THREE.Group();
  private readonly cursor: ReturnType<typeof mark>;
  private readonly margin: number;
  private readonly anchor = mark(21, gold, "ring");
  private readonly referencePoint = mark(8, gold);
  private readonly start: THREE.Mesh;
  private readonly trail: Line2;
  private readonly samples: THREE.Vector3[] = [];
  private readonly moving: (point: THREE.Vector3) => THREE.Vector3;
  private readonly reference?: THREE.Object3D;
  private readonly arrow?: PullArrow;
  private readonly supports: {
    mark: ReturnType<typeof mark>;
    anchored: (point: THREE.Vector3) => boolean;
    changing: boolean;
  }[] = [];
  private resistance?: boolean;
  private support = false;
  cue?: string;
  private readonly rate: number;
  private readonly tail: number;

  constructor(
    private readonly root: THREE.Object3D, guide: Guide, layers: MotionGuideLayers,
    duration: number, pose: (time: number) => void, equipment: GuideEquipment,
  ) {
    super();
    this.hasPath = !!guide.path;
    const body = root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh;
    const selected = guide.alternatives?.find(p => p.moving === layers.landmark) ?? guide;
    if (selected.moving === "inferior_angle_R") {
      const blade = new ScapulaPose(body.skeleton, -1);
      this.moving = point => rightBladeTip(blade, point);
      void addGuideBlade(this.path, blade).catch(error => console.warn("Could not load the blade illustration", error));
    } else {
      this.moving = landmark(root, body, { ...guide, ...selected });
    }
    const chest = guide.chestFrame && root.getObjectByName("spine_thoracic_upper");
    if (chest && layers.frame === "chest") this.chest = chest;
    this.route.matrixAutoUpdate = !this.chest;
    // Breath moves the outline by less than a centimetre. Keep the two
    // endpoints distinct even when focusing on a narrow phone screen.
    this.cursor = mark(guide.surface ? 6 : guide.chestFrame ? 11 : 14, cyan);
    this.margin = guide.surface ? 0.016 : 0.11;
    if (guide.reference) this.reference = root.getObjectByName(guide.reference);
    pose(0);
    root.updateMatrixWorld(true);
    this.start = startingPose(body);
    this.reference?.getWorldPosition(this.anchor.position);
    if (guide.resistance) {
      this.arrow = new PullArrow(guide.resistance, equipment, guide.cue?.(""));
      this.add(this.arrow);
    }
    if (guide.support) {
      for (const patch of supportPatches(guide.support, body, this.start.geometry, equipment)) {
        const point = mark(22, 0x79ffd3, "diamond");
        point.name = patch.label;
        point.renderOrder = 6;
        this.add(point);
        this.supports.push({ mark: point, anchored: patch.anchored, changing: patch.changing });
      }
    }
    // Bounded sampling is independent of frame rate, seek order and playback speed.
    const steps = THREE.MathUtils.clamp(Math.ceil(duration * 16), 32, 180);
    this.rate = steps / duration;
    const localBounds = new THREE.Box3();
    const chestPoses = [];
    for (let i = 0; i <= steps; i++) {
      if (i) pose(duration * i / steps);
      const point = this.moving(new THREE.Vector3());
      // Remove both rotation and translation at *each* sample. Only the
      // route rides the current chest. The setup and support stay in the room.
      if (chest) {
        localBounds.expandByPoint(chest.worldToLocal(this.chest ? point : point.clone()));
        chestPoses.push(chest.matrixWorld.clone());
      }
      this.arrow?.update(true);
      this.samples.push(point);
    }
    // Fit both frames at the same scale, even as the chest turns. The
    // envelope of the moving path also contains the entire room path.
    for (const matrix of chestPoses) this.sweep.union(localBounds.clone().applyMatrix4(matrix));
    this.tail = Math.ceil(this.rate * Math.min(1.6, duration / 5));
    const outline = line(this.samples, 0x102b40, 4, 1);
    const route = line(this.samples, 0x7ac9df, 2, 2);
    this.trail = line(this.samples.slice(0, this.tail + 1), cyan, 4, 3);
    this.route.add(outline, route, this.trail, this.cursor);
    this.path.add(this.route);
    if (guide.surface || guide.chestFrame) {
      const origin = mark(guide.surface ? 9 : 15, cyan, "ring");
      origin.position.copy(this.samples[0]);
      this.route.add(origin);
    }
    this.steady.add(this.anchor, this.referencePoint);
    this.add(this.path, this.steady, this.start);
  }

  show(layers: MotionGuideLayers) {
    this.path.visible = layers.path && this.hasPath;
    this.steady.visible = !!this.reference && layers.steady;
    this.resistance = layers.resistance;
    this.support = !!layers.support;
    this.start.visible = layers.start;
  }

  framingPoints(): Float32Array {
    // Include the whole path and enough of the limb around each landmark
    // for short movements like the overhead turn to make sense in context.
    const points: number[] = [];
    const addBox = (min: THREE.Vector3, max = min) => {
      const m = this.margin;
      for (const x of [min.x - m, max.x + m]) for (const y of [min.y - m, max.y + m]) {
        points.push(x, y, min.z - m, x, y, max.z + m);
      }
    };
    if (this.steady.visible) addBox(this.anchor.position);
    if (this.arrow?.visible) addBox(this.arrow.bounds.min, this.arrow.bounds.max);
    for (const { mark } of this.supports) if (mark.visible) addBox(mark.position);
    if (this.sweep.isEmpty()) {
      for (const sample of this.samples) addBox(sample);
    } else addBox(this.sweep.min, this.sweep.max);
    return new Float32Array(points);
  }

  update(time: number) {
    if (this.steady.visible) this.reference?.getWorldPosition(this.referencePoint.position);
    if (this.arrow) {
      this.arrow.update(this.resistance);
      this.cue = this.resistance ? this.arrow.cue : undefined;
    }
    if (this.supports.length) {
      if (this.support) this.root.updateMatrixWorld(true);
      const active = [];
      for (const { mark, anchored, changing } of this.supports) {
        mark.visible = this.support && anchored(mark.position);
        if (changing) active.push(mark.name + (mark.visible ? " down" : " free"));
        else if (mark.visible) active.push(mark.name);
      }
      this.cue = this.support ? active.join(" · ") || "No visible support confirmed" : undefined;
    }
    if (!this.path.visible) return;
    this.moving(this.worldPoint);
    this.cursor.position.copy(this.worldPoint);
    if (this.chest) {
      this.chest.worldToLocal(this.cursor.position);
      this.route.matrix.copy(this.chest.matrixWorld);
      this.route.matrixWorldNeedsUpdate = true;
    }
    // End the bright segment on the exact current pose, even between samples.
    const last = Math.min(Math.ceil(time * this.rate), this.samples.length - 1);
    const first = Math.max(0, last - this.tail);
    const geometry = this.trail.geometry;
    const { instanceStart, instanceEnd } = geometry.attributes;
    geometry.instanceCount = last - first;
    for (let i = first; i < last; i++) {
      const a = this.samples[i];
      const b = i === last - 1 ? this.cursor.position : this.samples[i + 1];
      instanceStart.setXYZ(i - first, a.x, a.y, a.z);
      instanceEnd.setXYZ(i - first, b.x, b.y, b.z);
    }
    instanceStart.needsUpdate = true;
    instanceEnd.needsUpdate = true;
  }
}
