import * as THREE from "three";
import type { AnkleTissue, AnkleTissues } from "./ankle-tissues.js";
import atlas from "./ankle-atlas.json";

type Bone = Exclude<keyof typeof atlas, "credit">;
const groups = {
  tibia: ["tibia"], fibula: ["fibula"], talus: ["talus"], calcaneus: ["calcaneus"],
  navicular: ["navicular"], cuboid: ["cuboid"], cuneiforms: ["medial", "intermediate", "lateral"],
  metatarsals: ["met1", "met2", "met3", "met4", "met5"],
  hallux: ["prox1", "tip1"],
  toes: ["prox2", "middle2", "tip2", "prox3", "middle3", "tip3", "prox4", "middle4", "tip4", "prox5", "middle5", "tip5"],
} satisfies Record<string, Bone[]>;

type AnkleBone = keyof typeof groups;
export type AnkleStructure = AnkleBone | AnkleTissue;
export interface AnkleView {
  side: "left" | "right";
  layer?: "bones" | "achilles" | "fascia" | "lateral" | "medial";
  focus?: AnkleStructure;
}

const colors = {
  tibia: 0xaed4e4, fibula: 0x5dcac4, talus: 0xff7659, calcaneus: 0xffbf67,
  navicular: 0x9aadee, cuboid: 0x78d6bb, cuneiforms: 0xa3dfd8,
  metatarsals: 0xffdfab, hallux: 0xffac86, toes: 0xffc994,
};
const { smoothstep, radToDeg } = THREE.MathUtils;

function risesOnBall(id?: string) {
  return id === "standing-calf-raise" || !!id?.endsWith("-heel-drop-off-a-step");
}

function segment(part: AnkleBone, bone: Bone) {
  if (part === "tibia" || part === "fibula") return "shin";
  if (part === "talus" || part === "calcaneus") return "hindfoot";
  if (part === "hallux" || part === "toes") return `toe_${bone.slice(-1)}_${bone.startsWith("prox") ? "01" : "02"}`;
  return "midfoot";
}

// One draw per selectable structure, with one rigid transform per bone.
// The forefoot pivot turns the toes at the ball. The metatarsals travel
// with the arch all the way to their heads.
class Surface extends THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  constructor(readonly part: AnkleBone, mirror: boolean) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
      roughness: 0.68, vertexColors: true, transparent: true, alphaTest: 0.001,
    }));
    this.name = part;
    this.frustumCulled = false;
    const tint = new THREE.Color(colors[part]);
    const positions = [], indices = [], shades = [], weights = [];
    for (const bone of groups[part]) {
      const data = atlas[bone];
      const start = positions.length / 3;
      // Atlas units are 0.1 mm.
      for (const i of data.indices) indices.push(start + i);
      for (let i = 0; i < data.ambient.length; i++) {
        const x = data.positions[3 * i], y = data.positions[3 * i + 1], z = data.positions[3 * i + 2];
        positions.push(x * (mirror ? -0.0001 : 0.0001), y * 0.0001, z * 0.0001);
        const light = data.ambient[i] / 100;
        shades.push(tint.r * light, tint.g * light, tint.b * light, 1 - smoothstep(y, 1720, 2350));
        weights.push(1, 0, 0, 0);
      }
    }
    this.geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    this.geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 4));
    this.geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(weights.length), 4));
    this.geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
    this.geometry.setIndex(mirror ? indices.reverse() : indices);
    this.geometry.computeVertexNormals();
  }

  bindFigure(rig: THREE.Skeleton, suffix: string) {
    const index = (name: string) => rig.bones.indexOf(rig.getBoneByName(name + suffix)!);
    const joints = this.geometry.attributes.skinIndex;
    let offset = 0;
    for (const bone of groups[this.part]) {
      const joint = index(segment(this.part, bone));
      for (let i = 0; i < atlas[bone].ambient.length; i++) joints.setX(offset++, joint);
    }
    joints.needsUpdate = true;
    this.bind(rig, new THREE.Matrix4());
  }
}

export class AnkleCutaway extends THREE.Group {
  readonly region = "ankle";
  readonly sign: number;
  readonly center = new THREE.Vector3();
  private readonly parts: Surface[];
  private readonly shin = new THREE.Matrix4();
  private readonly hindfoot = new THREE.Matrix4();
  private readonly shinUp = new THREE.Vector3();
  private readonly forward = new THREE.Vector3();
  private readonly foot = new THREE.Vector3();
  private readonly shinLeft = new THREE.Vector3();
  private readonly footLeft = new THREE.Vector3();
  private readonly footUp = new THREE.Vector3();
  private circleFit = false;
  private rig!: THREE.Skeleton;
  private shinIndex!: number;
  private footIndex!: number;
  private ball!: THREE.Bone;
  layer: NonNullable<AnkleView["layer"]> = "bones";
  private tissues?: AnkleTissues;
  private focus?: AnkleStructure;

  constructor(root: THREE.Object3D, readonly side: AnkleView["side"]) {
    super();
    this.sign = side === "left" ? 1 : -1;
    this.parts = (Object.keys(groups) as AnkleBone[]).map(part => new Surface(part, this.sign > 0));
    this.add(...this.parts);
    this.bindFigure(root);
  }

  bindFigure(root: THREE.Object3D) {
    const rig = this.rig = (root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh).skeleton;
    const suffix = this.sign > 0 ? "_L" : "_R";
    this.shinIndex = rig.bones.indexOf(rig.getBoneByName("shin" + suffix)!);
    this.footIndex = rig.bones.indexOf(rig.getBoneByName("hindfoot" + suffix)!);
    this.ball = rig.getBoneByName("forefoot" + suffix)!;
    for (const part of this.parts) part.bindFigure(rig, suffix);
    this.tissues?.bindFigure(rig, suffix);
  }

  // The rigid talus travels with the heel through the entire roll. Round
  // the dome's shoulders inside the socket for this wider sweep. Fit once
  // in bind space, keeping the ligament footprints and the pivot fixed.
  private fitTalus(circle: boolean) {
    this.circleFit = circle;
    const { geometry } = this.parts.find(mesh => mesh.part === "talus")!;
    const { position } = geometry.attributes;
    const { positions } = atlas.talus;
    for (let i = 0; i < position.count; i++) {
      // Atlas tenths of a millimeter. Center the taper on the ankle pivot.
      const x = positions[3 * i] / 10, y = positions[3 * i + 1] / 10;
      const dx = x + 115.3;
      const dome = circle ? smoothstep(y, 81, 93) : 0;
      const outer = dome * smoothstep(-dx, 0, 10);
      const inner = dome * smoothstep(dx, 3, 14);
      const rim = circle ? 0.6 * smoothstep(-dx, 10, 14) * smoothstep(y, 62, 70) : 0;
      position.setXY(i, -this.sign * (x + rim + 4.8 * outer - 2 * inner) / 1000,
        (y - 2.8 * outer - 1.8 * inner) / 1000);
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  update(motionId?: string) {
    const circle = motionId === "seated-ankle-cars";
    if (this.circleFit !== circle) this.fitTalus(circle);
    const { bones, boneInverses } = this.rig;
    bones[this.footIndex].updateWorldMatrix(true, true);
    this.shin.multiplyMatrices(bones[this.shinIndex].matrixWorld, boneInverses[this.shinIndex]);
    this.hindfoot.multiplyMatrices(bones[this.footIndex].matrixWorld, boneInverses[this.footIndex]);
    this.tissues?.pose(this.rig);
    this.shinUp.setFromMatrixColumn(this.shin, 1).normalize();
    this.forward.setFromMatrixColumn(this.shin, 2).normalize();
    this.foot.setFromMatrixColumn(this.hindfoot, 2).normalize();
    // Keep the moving end free to travel across the frame. The ball of the
    // foot stays down on the step or floor. Both seated clips have a steady ankle.
    if (this.layer === "lateral" || this.layer === "medial") {
      this.center.setFromMatrixPosition(bones[this.footIndex].matrixWorld).addScaledVector(this.shinUp, -0.007);
    } else if (this.layer === "achilles") {
      this.center.set(this.sign * 0.112, 0.079, -0.026).applyMatrix4(this.shin);
    } else if (this.layer === "fascia") {
      this.center.set(this.sign * 0.115, 0.025, 0.068).applyMatrix4(this.hindfoot);
    } else if (risesOnBall(motionId)) {
      this.center.setFromMatrixPosition(this.ball.matrixWorld);
      this.center.y += 0.045;
      this.center.z -= 0.055;
    } else {
      this.center.setFromMatrixPosition(bones[this.footIndex].matrixWorld);
      if ((circle || motionId === "ankle-pump") && this.side === "right") {
        this.center.z += 0.065;
        if (circle) this.center.y += 0.009;
      } else {
        this.center.addScaledVector(this.foot, 0.065);
        this.center.y -= 0.013;
      }
    }
    this.updateMatrixWorld(true);
  }

  angles() {
    // Project the shin's transverse axis onto the plane across the foot.
    // Positive rolls the sole inward on either side, even while pointing.
    this.shinLeft.setFromMatrixColumn(this.shin, 0);
    this.footLeft.setFromMatrixColumn(this.hindfoot, 0);
    this.footUp.setFromMatrixColumn(this.hindfoot, 1);
    return {
      flexion: radToDeg(Math.atan2(this.foot.dot(this.shinUp), this.foot.dot(this.forward))),
      roll: radToDeg(Math.atan2(this.sign * this.footUp.dot(this.shinLeft), this.footLeft.dot(this.shinLeft))),
      pitch: radToDeg(Math.atan2(this.foot.y, Math.hypot(this.foot.x, this.foot.z))),
      shin: radToDeg(this.shinUp.angleTo(THREE.Object3D.DEFAULT_UP)),
    };
  }

  distance(aspect: number) {
    if (this.layer === "lateral" || this.layer === "medial") return Math.max(this.circleFit ? 0.215 : 0.19, 0.195 / aspect);
    if (this.layer === "achilles") return Math.max(0.41, 0.31 / aspect);
    if (this.layer === "fascia") return Math.max(0.37, 0.42 / aspect);
    return Math.max(0.44, 0.49 / aspect);
  }

  viewDirection(motionId?: string) {
    // Look down the foot to separate its edges. Keep the same view on the return.
    if (motionId === "seated-ankle-cars" && this.side === "right") {
      if (this.layer === "bones") return new THREE.Vector3(-0.16, 0.07, 1).normalize();
      if (this.layer === "fascia") return new THREE.Vector3(0.68, -1, 0.35).normalize();
    }
    // The kneeling foot points back with its sole facing up.
    const trailing = motionId === "knee-to-wall-ankle-rock" && this.side === "left";
    if (this.layer === "achilles") return trailing
      ? new THREE.Vector3(this.sign, 0.85, 0.2).normalize()
      : new THREE.Vector3(this.sign * 0.62, 0.16, -1).normalize();
    if (this.layer === "lateral") return new THREE.Vector3(this.sign, 0.13, 0.19).normalize();
    if (this.layer === "medial") return new THREE.Vector3(-this.sign, 0.12, -0.52).normalize();
    if (this.layer === "fascia") return trailing
      ? new THREE.Vector3(this.sign * 0.42, -1, 0).transformDirection(this.hindfoot)
      : new THREE.Vector3(-this.sign * 0.49, -1, motionId === "ankle-pump" && this.side === "right" ? 0.37 : 0).normalize();
    if (motionId === "knee-to-wall-ankle-rock") return new THREE.Vector3(this.sign, 0.26, 0.1).normalize();
    if (risesOnBall(motionId)) return new THREE.Vector3(this.sign, 0.11, 0.18).normalize();
    return new THREE.Vector3(this.sign, 0.28, 0.33).normalize();
  }

  show(view: AnkleView, Layer?: typeof AnkleTissues) {
    const { focus, layer = "bones" } = view;
    this.focus = focus;
    this.layer = layer;
    if (Layer && !this.tissues) {
      this.tissues = new Layer(this.sign, atlas, this.shin, this.hindfoot);
      this.tissues.bindFigure(this.rig, this.sign > 0 ? "_L" : "_R");
      this.add(this.tissues);
    }
    this.tissues?.show(view);

    // The PTFL starts behind the outer ankle bump. Draw the translucent
    // fibula after the talus and before its three attachments.
    for (const mesh of this.parts) {
      const behind = layer === "lateral" && mesh.part === "fibula";
      const active = focus ? mesh.part === focus : !behind;
      mesh.material.opacity = active ? 1 : focus ? 0.18 : 0.6;
      mesh.material.depthWrite = active;
      mesh.renderOrder = focus ? (active ? -1 : -2) : (behind ? -2 : -3);
    }
  }

  pick(ray: THREE.Raycaster) {
    // Skinned bounds can move between taps, including on reverse seeks.
    for (const part of this.parts) part.computeBoundingSphere();
    const hits = ray.intersectObjects<Surface>(this.parts, false);
    if (this.focus && hits.some(hit => hit.object.part === this.focus)) return this.focus;
    const tissue = this.tissues?.pick(ray);
    const bone = hits[0];
    if (tissue && (!bone || !bone.object.material.depthWrite || tissue.distance < bone.distance)) return tissue.object.part;
    return bone?.object.part ?? null;
  }

  dispose() {
    this.removeFromParent();
    this.tissues?.dispose();
    for (const mesh of this.parts) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
