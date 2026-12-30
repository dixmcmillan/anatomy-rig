import * as THREE from "three";
import atlas from "./hip-muscle-atlas.json";
import type { HipView } from "./hip.js";

const glutes = {
  gluteusMaximus: 0xcd4747, gluteusMedius: 0xf08a4c, gluteusMinimus: 0xae507d,
};
const colors = {
  ...glutes, piriformis: 0xe66142, superiorGemellus: 0xffab54,
  obturatorInternus: 0x28a6a1, inferiorGemellus: 0xe5994b, quadratusFemoris: 0xb54771,
};
export type HipMuscle = keyof typeof colors;

// Guide centers near the upper shaft, the gluteal fan and the two levels
// of short rotators. Neutral coordinates in mm, lateral X on either side.
// These steer the bend only. The atlas supplies the actual attachment areas.
const steps = 16;
const paths = {
  outer: [141, 876, 1],
  fan: [150, 903, 9],
  short: [139, 905, 4],
  lower: [138, 881, -7],
};
type Path = keyof typeof paths;
const pathNames = Object.keys(paths) as Path[];

function pathFor(name: HipMuscle): Path {
  if (name === "gluteusMaximus") return "outer";
  if (name in glutes) return "fan";
  if (name === "quadratusFemoris") return "lower";
  return "short";
}

function surface(name: HipMuscle, mirror: boolean) {
  const data = atlas[name];
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(data.positions, 3);
  geometry.setAttribute("position", position);
  geometry.scale(mirror ? -0.0001 : 0.0001, 0.0001, 0.0001);
  geometry.setIndex(mirror ? data.indices.slice().reverse() : data.indices);
  geometry.computeVertexNormals();
  const first = pathNames.indexOf(pathFor(name)) * (steps + 1);
  const indices = [], weights = [], shades = [], uv = [];
  const base = new THREE.Color(colors[name]), tendon = new THREE.Color(0xffe5c6);
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const t = data.weights[i] / 255;
    const x = Math.abs(position.getX(i)), y = position.getY(i), z = position.getZ(i);
    // Broad oblique fibres in maximus, converging fans on the outer
    // ilium and short transverse fibres running toward the trochanter.
    const across = name === "gluteusMaximus" ? (y + 0.85 * x + 0.51 * z) * 0.76
      : name in glutes ? Math.atan2(z + x * 0.42 - 0.062, y - 0.87) * 0.07
      : y + 0.21 * x - z * 0.18;
    uv.push(across * 8, t);
    const joint = Math.min(steps - 1, Math.floor(t * steps));
    const fraction = t * steps - joint;
    indices.push(first + joint, first + joint + 1, 0, 0);
    weights.push(1 - fraction, fraction, 0, 0);
    const pale = THREE.MathUtils.smoothstep(t, name === "gluteusMaximus" ? 0.85 : 0.69, 1);
    tint.copy(base).lerp(tendon, pale * 0.77).multiplyScalar(data.ambient[i] / 100);
    shades.push(tint.r, tint.g, tint.b);
  }
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 }));
  mesh.name = name;
  mesh.frustumCulled = false;
  return mesh;
}

export class HipMuscles extends THREE.Group {
  private readonly fibers: THREE.DataTexture;
  private readonly skin = new THREE.Skeleton(Array.from({ length: pathNames.length * (steps + 1) }, () => new THREE.Bone()));
  private readonly parts = new Map<HipMuscle, ReturnType<typeof surface>>();
  private readonly from = new THREE.Quaternion();
  private readonly to = new THREE.Quaternion();
  private readonly start = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private readonly anchors: THREE.Vector3[];
  private readonly axis = new THREE.Vector3();
  private readonly inverse = new THREE.Quaternion();
  private readonly bow = new THREE.Vector3();

  constructor(mirror: boolean) {
    super();
    // A single repeating strip adds fine surface detail along the fibres.
    const pixels = new Uint8Array(512 * 4);
    for (let i = 0; i < 512; i++) {
      const a = 2 * Math.PI * i / 512;
      const tone = 228 + 8 * Math.sin(30 * a + 0.8 * Math.sin(7 * a)) + 7 * Math.sin(63 * a) + 5 * Math.sin(19 * a);
      pixels.set([tone, tone, tone, 255], 4 * i);
    }
    this.fibers = new THREE.DataTexture(pixels, 512, 1);
    this.fibers.wrapS = THREE.RepeatWrapping;
    this.fibers.generateMipmaps = true;
    this.fibers.magFilter = THREE.LinearFilter;
    this.fibers.minFilter = THREE.LinearMipmapLinearFilter;
    this.fibers.needsUpdate = true;
    this.anchors = Object.values(paths).map(([x, y, z]) => new THREE.Vector3(mirror ? x : -x, y, z).multiplyScalar(0.001));
    for (const name of Object.keys(colors) as HipMuscle[]) {
      const mesh = surface(name, mirror);
      mesh.material.map = this.fibers;
      mesh.bind(this.skin, new THREE.Matrix4());
      this.parts.set(name, mesh);
      this.add(mesh);
    }
  }

  update(ring: THREE.Matrix4, thigh: THREE.Matrix4, joint: THREE.Vector3) {
    if (!this.visible) return;
    const guides = this.skin.bones;
    // Copy the exact transforms used to draw the bones at both ends,
    // including the distal segment's share of femoral roll.
    this.from.setFromRotationMatrix(ring).normalize();
    this.to.setFromRotationMatrix(thigh).normalize();
    const turn = THREE.MathUtils.smoothstep(this.from.angleTo(this.to), 0.1, 1.7);
    const side = Math.sign(joint.x);
    this.axis.set(0, -1, 0).applyQuaternion(this.to).applyQuaternion(this.inverse.copy(this.from).invert());
    const out = Math.max(0, this.axis.x * side);
    // Bow the bellies around the back of the socket as the thigh rises.
    // The outer fan spreads laterally with abduction. For the shorter
    // tendons concentrate the turn near the tip to avoid twisting the belly.
    for (let index = 0; index < this.anchors.length; index++) {
      const anchor = this.anchors[index];
      const first = index * (steps + 1);
      guides[first].matrixWorld.copy(ring);
      guides[first + steps].matrixWorld.copy(thigh);
      const path = pathNames[index];
      this.start.copy(anchor).applyMatrix4(ring);
      this.end.copy(anchor).applyMatrix4(thigh);
      if (path === "outer") this.bow.set(side * (0.012 + 0.017 * out), -0.006 + 0.025 * out, 0.002 + 0.009 * out);
      if (path === "fan") this.bow.set(side * 0.006, 0, 0.004);
      if (path === "short") this.bow.set(side * 0.009, 0.003, -0.008);
      if (path === "lower") this.bow.set(side * 0.006, -0.008, -0.012);
      this.bow.applyQuaternion(this.from).multiplyScalar(turn);
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const guide = guides[first + i];
        const spin = path === "outer" ? t : t ** 3;
        guide.quaternion.slerpQuaternions(this.from, this.to, spin);
        guide.position.copy(anchor).applyQuaternion(guide.quaternion).negate()
          .addScaledVector(this.start, 1 - t).addScaledVector(this.end, t)
          .addScaledVector(this.bow, 4 * t * (1 - t));
        guide.matrixWorld.compose(guide.position, guide.quaternion, guide.scale);
      }
    }
  }

  /** Fade the superficial layer without letting it intercept deep picks. */
  show({ layer, focus }: HipView): boolean {
    this.visible = !!layer && layer !== "bones";
    let muscleFocus = false;
    for (const [name, mesh] of this.parts) {
      const outer = name in glutes;
      mesh.visible = this.visible && (outer || layer === "deep");
      if (mesh.visible && focus === name) muscleFocus = true;
      const faded = focus ? focus !== name : outer && layer === "deep";
      mesh.renderOrder = faded ? -1 : 0;
      mesh.material.transparent = faded;
      mesh.material.opacity = faded ? 0.09 : 1;
      mesh.material.depthWrite = !faded;
      mesh.material.needsUpdate = true;
    }
    return muscleFocus;
  }

  pick(ray: THREE.Raycaster) {
    const selectable = [...this.parts.values()].filter(mesh => mesh.visible && !mesh.material.transparent);
    for (const mesh of selectable) mesh.computeBoundingSphere();
    return ray.intersectObjects(selectable, false)[0];
  }

  dispose() {
    for (const mesh of this.parts.values()) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.skin.dispose();
    this.fibers.dispose();
  }
}
