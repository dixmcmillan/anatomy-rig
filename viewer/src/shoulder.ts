import * as THREE from "three";

const bones = { scapula: 0xffdd9f, clavicle: 0xfff0ce, humerus: 0xffefd4, ribs: 0xb7c5cb };
const muscles = {
  supraspinatus: 0xe98648, infraspinatus: 0xcd493d, teresMinor: 0x993b56,
  subscapularis: 0xd6695a, serratus: 0x30958f,
};
const colors = { ...bones, ...muscles };
export type ShoulderStructure = keyof typeof colors;
export interface ShoulderView {
  side: "left" | "right";
  layer: "bones" | "muscles";
  focus?: ShoulderStructure;
}

type Atlas = Record<ShoulderStructure, { positions: number[]; indices: number[]; ambient: number[] }>;
const { smoothstep } = THREE.MathUtils;
const chest = 0, blade = 1, arm = 2, clavicle = 3;

// Rig-space anchors are shared by the draft solver and the exported clips.
// Model the attachment regions only. No individual tendon paths or force estimates.
function geometry(data: Atlas[ShoulderStructure], name: ShoulderStructure, mirror: boolean) {
  const geo = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(data.positions, 3);
  const joints = [], weights = [];
  for (let i = 0; i < position.count; i++) {
    const x = -position.getX(i) / 10000, y = position.getY(i) / 10000, z = position.getZ(i) / 10000;
    position.setXYZ(i, mirror ? x : -x, y, z);
    let from = chest, to = blade, weight = 0;
    if (name === "scapula") weight = 1;
    if (name === "humerus") from = to = arm;
    if (name === "clavicle") {
      from = clavicle;
      weight = smoothstep(x, 0.045, 0.145);
    }
    if (name === "serratus") {
      weight = (1 - smoothstep(z, -0.04, 0.025)) * smoothstep(y, 1.25, 1.32) * (1 - smoothstep(x, 0.11, 0.15));
    }
    if (name in muscles && name !== "serratus") {
      from = blade;
      to = arm;
      // Leave the broad cuff on the blade, with limited travel over the
      // rounded head. Full linear twist would pull it through the joint.
      weight = 0.12 * smoothstep(x, 0.14, 0.196);
    }
    joints.push(from, to, 0, 0);
    weights.push(1 - weight, weight, 0, 0);
  }
  const shade = data.ambient.flatMap(value => Array(3).fill(value / 100));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
  geo.setAttribute("position", position);
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  geo.setIndex(mirror ? data.indices.slice().reverse() : data.indices);
  geo.computeVertexNormals();
  return geo;
}

export class ShoulderCutaway extends THREE.Group {
  private readonly plate = new THREE.Bone();
  private readonly skin = new THREE.Skeleton();
  private socket!: THREE.Bone;
  private scapula!: THREE.Bone;
  private readonly inverseScapula = new THREE.Matrix4();
  private readonly restSocket = new THREE.Vector3();
  private readonly thorax = new THREE.Matrix4();
  private readonly relative = new THREE.Matrix4();
  private readonly tilt = new THREE.Quaternion();
  private readonly axis = new THREE.Vector3();
  private readonly parts = new Map<ShoulderStructure, THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>();
  readonly center = new THREE.Vector3();
  readonly sign: number;

  constructor(atlas: Atlas, root: THREE.Object3D, readonly side: ShoulderView["side"]) {
    super();
    this.sign = side === "left" ? 1 : -1;
    this.bindFigure(root);
    this.skin.init();
    for (const name of Object.keys(colors) as ShoulderStructure[]) {
      const material = new THREE.MeshStandardMaterial({ color: colors[name], vertexColors: true, roughness: 0.7 });
      const mesh = new THREE.SkinnedMesh(geometry(atlas[name], name, this.sign > 0), material);
      mesh.name = name;
      mesh.frustumCulled = false;
      mesh.bind(this.skin, new THREE.Matrix4());
      this.parts.set(name, mesh);
      this.add(mesh);
    }
  }

  bindFigure(root: THREE.Object3D): void {
    const rig = (root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh).skeleton;
    const suffix = this.side === "left" ? "_L" : "_R";
    const spine = rig.getBoneByName("spine_thoracic_upper")!;
    this.socket = rig.getBoneByName("upper_arm" + suffix)!;
    this.scapula = rig.getBoneByName("scapula" + suffix)!;
    const collar = rig.getBoneByName("clavicle" + suffix)!;
    const twist = rig.getBoneByName("upper_arm_twist" + suffix)!;
    const inverse = (bone: THREE.Bone) => rig.boneInverses[rig.bones.indexOf(bone)];
    this.inverseScapula.copy(inverse(this.scapula));
    this.restSocket.setFromMatrixPosition(inverse(this.socket).clone().invert());
    this.skin.bones = [spine, this.plate, twist, collar];
    this.skin.boneInverses = [inverse(spine), new THREE.Matrix4(), inverse(twist), inverse(collar)];
  }

  update(): void {
    this.socket.updateWorldMatrix(true, true);
    this.thorax.multiplyMatrices(this.skin.bones[chest].matrixWorld, this.skin.boneInverses[chest]);
    this.relative.copy(this.thorax).invert();
    this.center.setFromMatrixPosition(this.socket.matrixWorld).applyMatrix4(this.relative);
    this.relative.multiply(this.scapula.matrixWorld).multiply(this.inverseScapula);
    // The short rig segment includes clavicle elevation. Apply only the blade's
    // share in the plane of the back, around the moving socket. Follow the
    // shoulder around the rib cage as it protracts, independently of trunk lean.
    const m = this.relative.elements;
    const rise = this.sign * Math.atan2(m[1], m[0]) * 0.57;
    const wrap = -this.sign * Math.atan2(this.center.z - this.restSocket.z, 0.14);
    this.tilt.setFromAxisAngle(this.axis.set(-0.68, 0, 0.74 * this.sign).normalize(), rise);
    this.plate.quaternion.setFromAxisAngle(this.axis.set(0, 1, 0), wrap).multiply(this.tilt);
    this.plate.quaternion.premultiply(this.tilt.setFromAxisAngle(this.axis.set(1, 0, 0), rise * 0.36));
    this.plate.position.copy(this.restSocket).applyQuaternion(this.plate.quaternion).negate().add(this.center);
    this.plate.updateMatrix();
    this.plate.matrixWorld.multiplyMatrices(this.thorax, this.plate.matrix);
    this.center.x -= this.sign * 0.045;
    this.center.y -= 0.08;
    this.center.applyMatrix4(this.thorax);
  }

  viewDirection(): THREE.Vector3 {
    return new THREE.Vector3(0.64 * this.sign, 0.2, -1).transformDirection(this.thorax);
  }

  show({ layer, focus }: ShoulderView): void {
    for (const [name, mesh] of this.parts) {
      mesh.visible = layer === "muscles" || name in bones;
      const faded = !!focus && focus !== name;
      const mat = mesh.material;
      mat.color.set(focus === name ? 0xffb333 : colors[name]);
      mesh.renderOrder = faded ? -1 : 0;
      mat.transparent = faded;
      mat.opacity = faded ? 0.19 : 1;
      mat.depthWrite = !faded;
      mat.needsUpdate = true;
    }
  }

  pick(ray: THREE.Raycaster): ShoulderStructure | null {
    const visible = [...this.parts.values()].filter(mesh => mesh.visible);
    for (const mesh of visible) mesh.computeBoundingSphere();
    const hit = ray.intersectObjects(visible, false)[0];
    return hit ? hit.object.name as ShoulderStructure : null;
  }

  dispose(): void {
    this.removeFromParent();
    for (const mesh of this.parts.values()) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.skin.dispose();
  }
}
