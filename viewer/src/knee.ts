import * as THREE from "three";
import atlas from "./knee-atlas.json";

const colors = { femur: 0xffdfab, tibia: 0xaed4e4, fibula: 0x5dcac4, patella: 0xff704e };
type Bone = keyof typeof colors;
export type KneeStructure = Bone | "groove";
export interface KneeView {
  side: "left" | "right";
  focus?: KneeStructure;
}

const { smoothstep, radToDeg } = THREE.MathUtils;
const channel = new THREE.Color(0xff9e37);

// The trochlea is a region of the femur. Use the same boundaries for
// its warm accent, isolation and hits on the exposed part of the channel.
function groove(point: THREE.Vector3): number {
  const x = Math.abs(point.x) - 0.1153, y = point.y - 0.4739, z = point.z - 0.0128;
  return (1 - smoothstep(Math.abs(x), 0.010, 0.017)) * smoothstep(z, 0.009, 0.021)
    * (1 - smoothstep(y, 0.015, 0.031));
}

class KneeBone extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  private readonly tint: THREE.Color;
  private readonly point = new THREE.Vector3();
  private bone!: THREE.Bone;
  private inverse!: THREE.Matrix4;

  constructor(readonly part: Bone, mirror: boolean) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.68, transparent: true, alphaTest: 0.001,
    }));
    this.name = part;
    this.tint = new THREE.Color(colors[part]);
    this.matrixAutoUpdate = false;
    const data = atlas[part];
    const position = new THREE.Float32BufferAttribute(data.positions, 3);
    this.geometry.setAttribute("position", position);
    this.geometry.scale(mirror ? -0.0001 : 0.0001, 0.0001, 0.0001);
    this.geometry.setIndex(mirror ? data.indices.slice().reverse() : data.indices);
    this.geometry.computeVertexNormals();
    this.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(4 * position.count), 4));
  }

  bind(rig: THREE.Skeleton, suffix: string) {
    const segment = this.part === "femur" ? "thigh_twist" : this.part === "patella" ? "patella" : "shin";
    this.bone = rig.getBoneByName(segment + suffix)!;
    this.inverse = rig.boneInverses[rig.bones.indexOf(this.bone)];
  }

  pose() {
    this.bone.updateWorldMatrix(true, false);
    this.matrix.multiplyMatrices(this.bone.matrixWorld, this.inverse);
  }

  structure(hit: THREE.Vector3): KneeStructure {
    if (this.part === "femur" && groove(this.worldToLocal(this.point.copy(hit))) > 0.5) return "groove";
    return this.part;
  }

  show(focus?: KneeStructure) {
    const { position, color } = this.geometry.attributes;
    const tint = new THREE.Color();
    const active = !focus || focus === this.part;
    for (let i = 0; i < position.count; i++) {
      const p = this.point.fromBufferAttribute(position, i);
      const weight = this.part === "femur" ? groove(p) : 0;
      const strength = active ? 1 : focus === "groove" ? weight : 0;
      tint.copy(this.tint).lerp(channel, weight).multiplyScalar(atlas[this.part].ambient[i] / 100);
      const end = 1 - smoothstep(Math.abs(p.y - 0.4739), 0.105, 0.164);
      color.setXYZW(i, tint.r, tint.g, tint.b, end * (0.21 + 0.79 * strength));
    }
    color.needsUpdate = true;
    this.material.depthWrite = active;
    this.renderOrder = active || (focus === "groove" && this.part === "femur") ? -1 : -2;
  }
}

export class KneeCutaway extends THREE.Group {
  readonly region = "knee";
  readonly sign: number;
  readonly center = new THREE.Vector3();
  private readonly parts: KneeBone[];
  private focus?: KneeStructure;
  private readonly thigh = new THREE.Vector3();
  private readonly shin = new THREE.Vector3();
  private readonly axis = new THREE.Vector3();
  private kneeJoint!: THREE.Bone;

  constructor(root: THREE.Object3D, readonly side: KneeView["side"]) {
    super();
    this.sign = side === "left" ? 1 : -1;
    this.parts = [
      new KneeBone("femur", this.sign > 0), new KneeBone("tibia", this.sign > 0),
      new KneeBone("fibula", this.sign > 0), new KneeBone("patella", this.sign > 0),
    ];
    this.add(...this.parts);
    this.bindFigure(root);
  }

  bindFigure(root: THREE.Object3D) {
    const rig = (root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh).skeleton;
    const suffix = this.sign > 0 ? "_L" : "_R";
    this.kneeJoint = rig.getBoneByName("shin" + suffix)!;
    for (const part of this.parts) part.bind(rig, suffix);
  }

  update() {
    // The patella track already contains glide, lateral offset and pitch.
    // Keep each complete bind delta, including distal roll on the femur.
    for (const part of this.parts) part.pose();
    const [femur, tibia] = this.parts;
    this.thigh.setFromMatrixColumn(femur.matrix, 1);
    this.shin.setFromMatrixColumn(tibia.matrix, 1);

    // The rig hinge sits near the anterior skin. Seat the entire assembly
    // inside the bend with a shared offset. Relative movement is unchanged.
    const bend = this.thigh.angleTo(this.shin);
    this.axis.setFromMatrixColumn(femur.matrix, 0);
    this.position.setFromMatrixColumn(femur.matrix, 2).applyAxisAngle(this.axis, 0.9 * bend)
      .multiplyScalar(-0.044 - 0.013 * Math.sin(bend / 2) ** 2);
    this.center.setFromMatrixPosition(this.kneeJoint.matrixWorld).addScaledVector(this.position, 0.8);
    this.updateMatrixWorld(true);
  }

  angles() {
    return {
      bend: radToDeg(this.thigh.angleTo(this.shin)),
      thigh: radToDeg(this.thigh.angleTo(THREE.Object3D.DEFAULT_UP)),
      shin: radToDeg(this.shin.angleTo(THREE.Object3D.DEFAULT_UP)),
    };
  }

  viewDirection() {
    return new THREE.Vector3(this.sign * 1.54, 0.46, 1).normalize();
  }

  show(view: KneeView) {
    this.focus = view.focus;
    for (const part of this.parts) part.show(view.focus);
  }

  pick(ray: THREE.Raycaster): KneeStructure | null {
    const hits = ray.intersectObjects<KneeBone>(this.parts, false);
    // A ghosted bone can lie in front of the isolated structure.
    if (this.focus && hits.some(hit => hit.object.structure(hit.point) === this.focus)) return this.focus;
    const hit = hits[0];
    return hit ? hit.object.structure(hit.point) : null;
  }

  dispose() {
    this.removeFromParent();
    for (const part of this.parts) {
      part.geometry.dispose();
      part.material.dispose();
    }
  }
}
