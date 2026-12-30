import * as THREE from "three";
import atlas from "./hip-atlas.json";
import type { HipMuscle, HipMuscles } from "./hip-muscles.js";

export type HipStructure = HipMuscle | "pelvis" | "acetabulum" | "femur" | "head" | "neck";
export interface HipView {
  side: "left" | "right";
  layer?: "bones" | "glutes" | "deep";
  focus?: HipStructure;
}

const { smoothstep, radToDeg } = THREE.MathUtils;
const pelvis = new THREE.Color(0xaed4e4), cup = new THREE.Color(0x51c4c7);
const femur = new THREE.Color(0xffdfab), head = new THREE.Color(0xffb558);
type Source = "pelvis" | "sacrum" | "femur";

// Use the same soft boundaries for highlighting and picking. The socket,
// head and neck remain regions of continuous bone even when isolated.
class BoneSurface extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  private readonly joint = new THREE.Vector3(-0.1153, 0.9139, 0.0128);
  private readonly axis = new THREE.Vector3(-0.76, -0.615, -0.21).normalize();
  private readonly point = new THREE.Vector3();

  constructor(private readonly source: Source, mirror: boolean, private readonly selected: boolean) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
    this.name = source;
    const data = atlas[source];
    const position = new THREE.Float32BufferAttribute(data.positions, 3);
    if (mirror) {
      this.joint.x *= -1;
      this.axis.x *= -1;
    }
    this.geometry.setAttribute("position", position);
    this.geometry.scale(mirror ? -0.0001 : 0.0001, 0.0001, 0.0001);
    this.geometry.setIndex(mirror ? data.indices.slice().reverse() : data.indices);
    this.geometry.computeVertexNormals();
    this.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(4 * position.count), 4));
  }

  private weight(name: HipStructure, offset: THREE.Vector3): number {
    const leg = this.source === "femur";
    if (name === "pelvis") return leg ? 0 : 1;
    if (name === "femur") return leg ? 1 : 0;
    if (!this.selected) return 0;
    const radius = offset.length();
    if (name === "acetabulum") return leg ? 0 : 1 - smoothstep(radius, 0.025, 0.032);
    if (!leg) return 0;
    const along = offset.dot(this.axis);
    const ball = 1 - smoothstep(along, 0.012, 0.018);
    if (name === "head") return ball * (1 - smoothstep(radius, 0.020, 0.024));
    if (name !== "neck") return 0;
    return (1 - ball) * (1 - smoothstep(along, 0.030, 0.037))
      * (1 - smoothstep(radius * radius - along * along, 0.014 ** 2, 0.021 ** 2));
  }

  structure(hit: THREE.Vector3): HipStructure {
    const offset = this.worldToLocal(this.point.copy(hit)).sub(this.joint);
    for (const name of ["head", "neck", "acetabulum"] as const) {
      if (this.weight(name, offset) > 0.5) return name;
    }
    return this.source === "femur" ? "femur" : "pelvis";
  }

  show(focus?: HipStructure, muscle = false) {
    const leg = this.source === "femur";
    const { position, color } = this.geometry.attributes;
    const tint = new THREE.Color();
    for (let i = 0; i < position.count; i++) {
      const offset = this.point.fromBufferAttribute(position, i).sub(this.joint);
      const accent = this.weight(leg ? "head" : "acetabulum", offset);
      const strength = focus ? this.weight(focus, offset) : 1;
      tint.copy(leg ? femur : pelvis).lerp(leg ? head : cup, accent);
      tint.multiplyScalar(atlas[this.source].ambient[i] / 100);
      // At high flexion the viewer can see along the inside of the thigh.
      // Fade the shaft before the end of the regional mesh enters view.
      const end = leg ? smoothstep(position.getY(i), 0.64, 0.765) : 1;
      color.setXYZW(i, tint.r, tint.g, tint.b, end * (muscle ? 0.49 : 0.15 + strength * 0.85));
    }
    color.needsUpdate = true;
    this.material.transparent = leg || !!focus;
    this.material.depthWrite = !focus || (leg ? focus === "femur" : focus === "pelvis" || focus === "acetabulum");
    this.material.alphaTest = 0.001;
    this.material.needsUpdate = true;
    const foreground = focus === "pelvis" || focus === "acetabulum" ? !leg : leg;
    this.renderOrder = !focus || foreground ? -1 : -2;
  }
}

export class HipCutaway extends THREE.Group {
  readonly region = "hip";
  readonly sign: number;
  readonly center = new THREE.Vector3();
  private readonly ring = new THREE.Group();
  private readonly thigh = new THREE.Group();
  private readonly parts: BoneSurface[];
  private muscles?: HipMuscles;
  private pelvis!: THREE.Bone;
  private twist!: THREE.Bone;
  private inversePelvis!: THREE.Matrix4;
  private inverseTwist!: THREE.Matrix4;
  private readonly restJoint = new THREE.Vector3();

  constructor(root: THREE.Object3D, readonly side: HipView["side"]) {
    super();
    this.sign = side === "left" ? 1 : -1;
    const mirror = this.sign > 0;
    const bone = new BoneSurface("pelvis", mirror, true);
    const opposite = new BoneSurface("pelvis", !mirror, false);
    const sacrum = new BoneSurface("sacrum", false, false);
    const leg = new BoneSurface("femur", mirror, true);
    this.ring.add(bone, opposite, sacrum);
    this.thigh.add(leg);
    this.parts = [bone, opposite, sacrum, leg];
    this.ring.matrixAutoUpdate = this.thigh.matrixAutoUpdate = false;
    this.add(this.ring, this.thigh);
    this.bindFigure(root);
  }

  bindFigure(root: THREE.Object3D): void {
    const rig = (root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh).skeleton;
    const suffix = this.sign > 0 ? "_L" : "_R";
    const inverse = (bone: THREE.Bone) => rig.boneInverses[rig.bones.indexOf(bone)];
    this.pelvis = rig.getBoneByName("pelvis")!;
    this.twist = rig.getBoneByName("thigh_twist" + suffix)!;
    this.inversePelvis = inverse(this.pelvis);
    this.inverseTwist = inverse(this.twist);
    this.restJoint.setFromMatrixPosition(inverse(rig.getBoneByName("thigh" + suffix)!).clone().invert());
  }

  update(): void {
    // The distal segment includes the proximal swing and both shares of
    // axial roll. Apply its rotation rigidly about the pelvic socket.
    this.twist.updateWorldMatrix(true, false);
    this.ring.matrix.multiplyMatrices(this.pelvis.matrixWorld, this.inversePelvis);
    this.thigh.matrix.multiplyMatrices(this.twist.matrixWorld, this.inverseTwist);
    this.center.copy(this.restJoint).applyMatrix4(this.ring.matrix);
    this.thigh.matrix.setPosition(0, 0, 0);
    this.thigh.position.copy(this.restJoint).applyMatrix4(this.thigh.matrix).negate().add(this.center);
    this.thigh.matrix.setPosition(this.thigh.position);
    this.muscles?.update(this.ring.matrix, this.thigh.matrix, this.restJoint);
    this.center.x -= this.sign * 0.035;
    this.center.y -= 0.026;
    this.updateMatrixWorld(true);
  }

  angles() {
    // Compare pelvis up with room up, then thigh down with pelvis down.
    // A pure axial turn does not change either inclination.
    const up = new THREE.Vector3().setFromMatrixColumn(this.ring.matrix, 1);
    const shaft = new THREE.Vector3().setFromMatrixColumn(this.thigh.matrix, 1);
    return { tilt: radToDeg(up.angleTo(THREE.Object3D.DEFAULT_UP)), thigh: radToDeg(shaft.angleTo(up)) };
  }

  viewDirection(): THREE.Vector3 {
    return new THREE.Vector3(this.sign * 1.35, 0.24, -1).normalize();
  }

  show(view: HipView, Layer?: typeof HipMuscles): void {
    if (Layer && !this.muscles) {
      this.muscles = new Layer(this.sign > 0);
      this.add(this.muscles);
    }
    const muscleFocus = this.muscles?.show(view);
    this.muscles?.update(this.ring.matrix, this.thigh.matrix, this.restJoint);
    for (const mesh of this.parts) mesh.show(view.focus, muscleFocus);
  }

  pick(ray: THREE.Raycaster): HipStructure | null {
    const hit = ray.intersectObjects<BoneSurface>(this.parts, false)[0];
    const muscle = this.muscles?.pick(ray);
    if (muscle && (!hit || muscle.distance < hit.distance || !hit.object.material.depthWrite)) {
      return muscle.object.name as HipMuscle;
    }
    return hit ? hit.object.structure(hit.point) : null;
  }

  dispose(): void {
    this.removeFromParent();
    this.muscles?.dispose();
    for (const mesh of this.parts) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
