import * as THREE from "three";

const bones = { scapula: 0xffdd9f, clavicle: 0xfff0ce, humerus: 0xffefd4, ribs: 0xb7c5cb };
const cuff = {
  supraspinatus: 0xe98648, infraspinatus: 0xcd493d, teresMinor: 0x993b56,
  subscapularis: 0xd6695a,
};
const muscles = {
  ...cuff, serratus: 0x30958f, latissimus: 0x9761bd,
};
const colors = { ...bones, ...muscles };
export type ShoulderStructure = keyof typeof colors;
export interface ShoulderView {
  side: "left" | "right";
  layer: "bones" | "muscles";
  focus?: ShoulderStructure;
  showLat?: boolean;
}

type PartData = { positions: number[]; indices: number[]; ambient: number[] };
type Atlas = Record<Exclude<ShoulderStructure, "latissimus">, PartData>;
const { smoothstep } = THREE.MathUtils;
const chest = 0, blade = 1, arm = 2, clavicle = 3, pelvis = 4, lumbar = 5, lowerRibs = 6, latGuide = 7;
const firstWrap = 8, wrapSteps = 10;
const cuffNames = Object.keys(cuff);
const wrapJoint = (step: number, band: number) => step === 0 ? blade : step >= wrapSteps ? arm :
  firstWrap + (step - 1) * cuffNames.length + band;

// Cross-sections from the spine and iliac crest around the back of the
// rib cage, through the axillary fold to the humeral groove, in millimeters.
// Each section runs from the superior to the inferior edge of the fan.
const latSides = 64, latSteps = 40;
function makeLat(): PartData {
  const sections = [
    [[13,1238,-64], [12,1146,-54], [12,1043,-49], [51,977,-70], [97,999,-54], [113,1045,-27]],
    [[47,1251,-72], [48,1180,-59], [53,1101,-42], [73,1052,-40], [105,1069,-29], [124,1107,-12]],
    [[97,1275,-71], [91,1225,-63], [97,1172,-47], [111,1148,-32], [127,1153,-18], [138,1177,-3]],
    [[131,1307,-53], [127,1269,-61], [127,1245,-53], [136,1228,-36], [145,1227,-14], [148,1240,5]],
    [[151,1323,-35], [146,1311,-40], [146,1297,-31], [149,1286,-16], [155,1281,1], [155,1285,15]],
    [[163,1341,-16], [162,1335,-12], [162,1330,-4], [164,1326,6], [166,1320,16], [167,1315,23]],
    [[178,1359,12], [178,1354,15], [178,1349,18], [179,1343,21], [180,1338,24], [180,1335,26]],
    [[190,1377,24], [191,1373,24], [192,1369,24], [193,1365,24], [194,1361,24], [195,1356,24]],
  ].map(row => new THREE.CatmullRomCurve3(row.map(p => new THREE.Vector3(...p)), false, "catmullrom"));
  const positions = [], indices = [], ambient = [];
  for (let j = 0; j < latSides; j++) {
    const angle = 2 * Math.PI * j / latSides;
    const w = (1 - Math.cos(angle)) / 2;
    const fiber = new THREE.CatmullRomCurve3(sections.map(section => section.getPoint(w)), false, "catmullrom");
    for (let i = 0; i <= latSteps; i++) {
      const t = i / latSteps, p = fiber.getPoint(t);
      const belly = Math.sin(Math.PI * t);
      const thickness = (1.6 * t + 8 * belly) * Math.sin(angle);
      const turn = smoothstep(t, 0.55, 0.86);
      p.z -= thickness * (1 - turn);
      p.x += thickness * turn;
      const u = i * latSides + j, v = i * latSides + (j + 1) % latSides;
      positions[3 * u] = -p.x * 10;
      positions[3 * u + 1] = p.y * 10;
      positions[3 * u + 2] = p.z * 10;
      ambient[u] = 78 + 18 * Math.sin(Math.PI * w) + 5 * Math.cos(14 * Math.PI * w);
      if (i < latSteps) indices.push(u, v, u + latSides, v, v + latSides, u + latSides);
    }
  }
  return { positions, indices, ambient };
}

// One guide per muscle at each step between the blade and arm. The same
// skin weights used for drawing give us the center of that cross-section.
class CuffGuide extends THREE.Bone {
  readonly center = new THREE.Vector3();
  total = 0;

  sample(point: THREE.Vector3, weight: number) {
    this.center.addScaledVector(point, weight);
    this.total += weight;
  }
}

// Rig-space anchors are shared by the draft solver and the exported clips.
// Model the attachment regions only. No individual tendon paths or force estimates.
function geometry(data: PartData, name: ShoulderStructure, mirror: boolean, guides: CuffGuide[]) {
  const geo = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(data.positions, 3);
  const joints = [], weights = [], shades = [];
  const base = new THREE.Color(colors[name]);
  const tendon = new THREE.Color(0xf9dfbd);
  const tint = new THREE.Color();
  const band = cuffNames.indexOf(name);
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const x = -position.getX(i) / 10000, y = position.getY(i) / 10000, z = position.getZ(i) / 10000;
    position.setXYZ(i, mirror ? x : -x, y, z);
    let from = chest, to = blade, weight = 0, pale = 0;
    if (name === "ribs") {
      from = lowerRibs;
      to = chest;
      weight = smoothstep(y, 1.17, 1.34);
    }
    if (name === "scapula") weight = 1;
    if (name === "humerus") from = to = arm;
    if (name === "clavicle") {
      from = clavicle;
      weight = smoothstep(x, 0.045, 0.145);
    }
    if (name === "serratus") {
      weight = (1 - smoothstep(z, -0.04, 0.025)) * smoothstep(y, 1.25, 1.32) * (1 - smoothstep(x, 0.11, 0.15));
    }
    if (band >= 0) {
      // The lesser tubercle is more medial than the other three footprints.
      const across = name === "subscapularis" ? smoothstep(x, 0.133, 0.17) : smoothstep(x, 0.148, 0.196);
      const radius = Math.hypot(y - 1.411, z - 0.0153);
      const t = across * (1 - smoothstep(radius, 0.029, 0.052));
      const step = Math.floor(t * wrapSteps);
      from = wrapJoint(step, band);
      to = wrapJoint(step + 1, band);
      weight = t * wrapSteps - step;
      point.fromBufferAttribute(position, i);
      if (from >= firstWrap) guides[from - firstWrap].sample(point, 1 - weight);
      if (to >= firstWrap) guides[to - firstWrap].sample(point, weight);
      pale = smoothstep(t, 0.45, 1);
    }
    if (name === "latissimus") {
      const row = Math.floor(i / latSides) / latSteps;
      if (y < 1.06) {
        from = pelvis; to = lumbar; weight = smoothstep(y, 0.95, 1.06);
      } else if (y < 1.18) {
        from = lumbar; to = lowerRibs; weight = smoothstep(y, 1.06, 1.18);
      } else if (row < 0.74) {
        from = lowerRibs; to = latGuide; weight = smoothstep(row, 0.36, 0.74);
      } else {
        from = latGuide; to = arm; weight = smoothstep(row, 0.74, 0.99);
      }
      pale = 0.42 * (1 - smoothstep(row, 0, 0.22)) + smoothstep(row, 0.78, 0.98);
    }
    tint.copy(base).lerp(tendon, pale * 0.73).multiplyScalar(data.ambient[i] / 100);
    shades.push(tint.r, tint.g, tint.b);
    joints.push(from, to, 0, 0);
    weights.push(1 - weight, weight, 0, 0);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  geo.setAttribute("position", position);
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  geo.setIndex(mirror ? data.indices.slice().reverse() : data.indices);
  geo.computeVertexNormals();
  return geo;
}

// Both the full cutaway and the landmark overlay must use this same fitted
// blade. The short scapula bone on the rig does not reach the inferior angle.
export class ScapulaPose {
  readonly plate = new THREE.Bone();
  readonly socket: THREE.Bone;
  readonly spine: THREE.Bone;
  readonly thorax = new THREE.Matrix4();
  readonly restSocket = new THREE.Vector3();
  readonly center = new THREE.Vector3();
  private readonly scapula: THREE.Bone;
  private readonly inverseSpine: THREE.Matrix4;
  private readonly inverseScapula: THREE.Matrix4;
  private readonly relative = new THREE.Matrix4();
  private readonly tilt = new THREE.Quaternion();
  private readonly axis = new THREE.Vector3();

  constructor(rig: THREE.Skeleton, private readonly sign: number) {
    const suffix = sign > 0 ? "_L" : "_R";
    this.spine = rig.getBoneByName("spine_thoracic_upper")!;
    this.socket = rig.getBoneByName("upper_arm" + suffix)!;
    this.scapula = rig.getBoneByName("scapula" + suffix)!;
    const inverse = (bone: THREE.Bone) => rig.boneInverses[rig.bones.indexOf(bone)];
    this.inverseSpine = inverse(this.spine);
    this.inverseScapula = inverse(this.scapula);
    this.restSocket.setFromMatrixPosition(inverse(this.socket).clone().invert());
  }

  update(): void {
    this.socket.updateWorldMatrix(true, true);
    this.thorax.multiplyMatrices(this.spine.matrixWorld, this.inverseSpine);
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
  }
}

// One rigid, see-through blade gives the point anatomical context. Keep
// the atlas out of ordinary playback and the synchronous path sampler.
export async function addGuideBlade(parent: THREE.Group, pose: ScapulaPose) {
  const { default: atlas } = await import("./shoulder-atlas.json");
  if (!parent.parent) return;
  const mesh = new THREE.Mesh(geometry(atlas.scapula, "scapula", false, []),
    new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.7, transparent: true, opacity: 0.78, depthWrite: false, depthTest: false,
    }));
  mesh.matrixAutoUpdate = false;
  mesh.matrix = pose.plate.matrixWorld;
  mesh.name = "scapula";
  parent.add(mesh);
}

export class ShoulderCutaway extends THREE.Group {
  readonly region = "shoulder";
  private pose!: ScapulaPose;
  private readonly skin = new THREE.Skeleton();
  private readonly wrap = Array.from({ length: (wrapSteps - 1) * cuffNames.length }, () => new CuffGuide());
  private readonly arc = new THREE.Object3D();
  private readonly radial = new THREE.Vector3();
  private readonly armTransform = new THREE.Matrix4();
  private readonly armTurn = new THREE.Quaternion();
  private readonly bladeTurn = new THREE.Quaternion();
  private readonly joint = new THREE.Vector3();
  private readonly lat = new THREE.Bone();
  latVisible = false;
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
      const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
      const source = name === "latissimus" ? makeLat() : atlas[name];
      const mesh = new THREE.SkinnedMesh(geometry(source, name, this.sign > 0, this.wrap), material);
      mesh.name = name;
      mesh.frustumCulled = false;
      mesh.bind(this.skin, new THREE.Matrix4());
      this.parts.set(name, mesh);
      this.add(mesh);
    }
    for (const guide of this.wrap) {
      if (guide.total) guide.center.divideScalar(guide.total);
    }
  }

  bindFigure(root: THREE.Object3D): void {
    const rig = (root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh).skeleton;
    const suffix = this.side === "left" ? "_L" : "_R";
    this.pose = new ScapulaPose(rig, this.sign);
    const collar = rig.getBoneByName("clavicle" + suffix)!;
    const twist = rig.getBoneByName("upper_arm_twist" + suffix)!;
    const inverse = (bone: THREE.Bone) => rig.boneInverses[rig.bones.indexOf(bone)];
    this.skin.bones = [this.pose.spine, this.pose.plate, twist, collar, rig.getBoneByName("pelvis")!,
      rig.getBoneByName("spine_lumbar_upper")!, rig.getBoneByName("spine_thoracic_lower")!, this.lat, ...this.wrap];
    this.skin.boneInverses = this.skin.bones.map(bone => inverse(bone) ?? new THREE.Matrix4());
  }

  update(): void {
    this.pose.update();
    this.center.copy(this.pose.center);
    this.updateAttachments();
    this.center.x -= this.sign * (this.latVisible ? 0.085 : 0.045);
    this.center.y -= this.latVisible ? 0.235 : 0.08;
    this.center.applyMatrix4(this.pose.thorax);
  }

  private updateAttachments(): void {
    // A direct blend from blade to arm collapses into the head on a high turn.
    // Interpolate rotations around the socket, then skin between adjacent arcs.
    this.armTransform.multiplyMatrices(this.skin.bones[arm].matrixWorld, this.skin.boneInverses[arm]);
    this.armTurn.setFromRotationMatrix(this.armTransform).normalize();
    this.bladeTurn.setFromRotationMatrix(this.pose.plate.matrixWorld).normalize();
    this.joint.setFromMatrixPosition(this.pose.socket.matrixWorld);
    // At half a turn the two arcs are equally short. Bend around the back
    // of the head there so scrubbing either way follows the same path.
    const halfTurn = 1 - smoothstep(Math.abs(this.bladeTurn.dot(this.armTurn)), 0, 0.18);
    const bend = this.axis.set(this.sign * 0.008, -0.012, -0.026).applyQuaternion(this.bladeTurn);
    const turn = smoothstep(this.bladeTurn.angleTo(this.armTurn), 0.35, 2);
    const arc = this.arc;
    for (let step = 1; step < wrapSteps; step++) {
      const t = step / wrapSteps;
      arc.quaternion.slerpQuaternions(this.bladeTurn, this.armTurn, t);
      arc.position.copy(this.pose.restSocket).applyQuaternion(arc.quaternion).negate().add(this.joint);
      arc.updateMatrix();
      if (halfTurn > 0) {
        const m = arc.matrix.elements;
        const a = this.pose.plate.matrixWorld.elements, b = this.armTransform.elements;
        for (let j = 0; j < 16; j++) m[j] += halfTurn * (a[j] + t * (b[j] - a[j]) - m[j]);
        arc.position.setFromMatrixPosition(arc.matrix).addScaledVector(bend, halfTurn * 4 * t * (1 - t));
        arc.matrix.setPosition(arc.position);
      }
      // Keep each section clear of an approximate 27 mm head. Only the
      // intermediate guides move, leaving the actual insertions fixed.
      for (let i = 0; i < cuffNames.length; i++) {
        const guide = this.wrap[wrapJoint(step, i) - firstWrap];
        const radial = this.radial.copy(guide.center).applyMatrix4(arc.matrix).sub(this.joint);
        const radius = radial.length();
        const shift = turn * Math.max(0, 0.027 - radius);
        // Limit the correction near the center, where a tiny movement can
        // reverse the radial direction during a fast overhead turn.
        guide.position.copy(arc.position).addScaledVector(radial, shift / Math.max(radius, 0.019));
        guide.matrixWorld.copy(arc.matrix).setPosition(guide.position);
      }
    }
    this.updateLat();
  }

  private updateLat(): void {
    // The broad back stays on the torso. The axillary fold follows part of
    // the travel of the lat insertion without rolling the whole sheet with it.
    const grip = this.axis.set(this.sign * 0.191, 1.367, 0.025);
    this.joint.copy(grip).applyMatrix4(this.armTransform).sub(grip.applyMatrix4(this.pose.thorax));
    this.lat.matrixWorld.copy(this.pose.thorax);
    const lift = this.axis.set(0, 1, 0).transformDirection(this.pose.thorax).dot(this.joint);
    this.joint.multiplyScalar(0.27).addScaledVector(this.axis.set(this.sign, 0, 0).transformDirection(this.pose.thorax), Math.max(0, lift) * 0.17);
    this.lat.position.setFromMatrixPosition(this.pose.thorax).add(this.joint);
    this.lat.matrixWorld.setPosition(this.lat.position);
  }

  viewDirection(): THREE.Vector3 {
    return new THREE.Vector3(0.64 * this.sign, 0.2, -1).transformDirection(this.pose.thorax);
  }

  show({ layer, focus, showLat = false }: ShoulderView): void {
    this.latVisible = showLat;
    for (const [name, mesh] of this.parts) {
      mesh.visible = name === "latissimus" ? showLat : layer === "muscles" || name in bones;
      const faded = !!focus && focus !== name;
      const mat = mesh.material;
      mat.vertexColors = focus !== name;
      mat.color.set(focus === name ? 0xffb333 : 0xffffff);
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
