import * as THREE from "three";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

export interface MotionGuideLayers {
  path: boolean;
  steady: boolean;
  start: boolean;
}

interface Guide {
  moving: string;
  path: string;
  reference: string;
  steady: string;
}

const reach = { moving: "hand_R", path: "Wrist path", reference: "spine_thoracic_mid", steady: "Steady ribs" };
const guides = new Map<string, Guide>([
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
function mark(size: number, color: number, ring = false) {
  const material = new THREE.PointsMaterial({
    size, color, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_particle_fragment>", `
      float r = length(gl_PointCoord * 2.0 - 1.0);
      float edge = fwidth(r) * 0.55;
      ${ring ? "r = abs(r - 0.74) / 0.26; edge /= 0.26;" : ""}
      float border = ${ring ? "0.60" : "0.78"};
      diffuseColor.a *= 1.0 - smoothstep(1.0 - edge, 1.0 + edge, r);
      float rim = smoothstep(border - edge, border + edge, r);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.008, 0.023, 0.044), rim);
    `);
  };
  material.customProgramCacheKey = () => ring ? "guide-ring" : "guide-dot";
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

export class MotionGuides extends GuideGroup {
  private readonly path = new THREE.Group();
  private readonly steady = new THREE.Group();
  private readonly cursor = mark(14, cyan);
  private readonly anchor = mark(21, gold, true);
  private readonly referencePoint = mark(8, gold);
  private readonly start: THREE.Mesh;
  private readonly trail: Line2;
  private readonly samples: THREE.Vector3[] = [];
  private readonly moving: THREE.Object3D;
  private readonly reference: THREE.Object3D;
  private readonly rate: number;
  private readonly tail: number;

  constructor(root: THREE.Object3D, guide: Guide, duration: number, pose: (time: number) => void) {
    super();
    this.moving = root.getObjectByName(guide.moving)!;
    this.reference = root.getObjectByName(guide.reference)!;
    pose(0);
    root.updateMatrixWorld(true);
    this.start = startingPose(root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh);
    this.reference.getWorldPosition(this.anchor.position);
    // Bounded sampling is independent of frame rate, seek order and playback speed.
    const steps = THREE.MathUtils.clamp(Math.ceil(duration * 16), 32, 180);
    this.rate = steps / duration;
    for (let i = 0; i <= steps; i++) {
      if (i) pose(duration * i / steps);
      this.samples.push(this.moving.getWorldPosition(new THREE.Vector3()));
    }
    this.tail = Math.ceil(this.rate * Math.min(1.6, duration / 5));
    const outline = line(this.samples, 0x102b40, 4, 1);
    const route = line(this.samples, 0x7ac9df, 2, 2);
    this.trail = line(this.samples.slice(0, this.tail + 1), cyan, 4, 3);
    this.path.add(outline, route, this.trail, this.cursor);
    this.steady.add(this.anchor, this.referencePoint);
    this.add(this.path, this.steady, this.start);
  }

  show(layers: MotionGuideLayers) {
    this.path.visible = layers.path;
    this.steady.visible = layers.steady;
    this.start.visible = layers.start;
  }

  framingPoints(): Float32Array {
    // Include the whole path and enough of the limb around each landmark
    // for short movements like the overhead turn to make sense in context.
    const points = [];
    for (const p of [this.anchor.position, ...this.samples]) {
      for (const x of [-0.11, 0.11]) for (const y of [-0.11, 0.11]) for (const z of [-0.11, 0.11]) {
        points.push(p.x + x, p.y + y, p.z + z);
      }
    }
    return new Float32Array(points);
  }

  update(time: number) {
    if (this.steady.visible) this.reference.getWorldPosition(this.referencePoint.position);
    if (!this.path.visible) return;
    this.moving.getWorldPosition(this.cursor.position);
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
