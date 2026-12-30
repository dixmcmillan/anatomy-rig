import * as THREE from "three";
import hip from "./hip-atlas.json";
import atlas from "./spine-atlas.json";

export type SpineStructure = "pelvis" | "sacrum" | "lumbar" | "thoracic";
export interface SpineView {
  focus?: SpineStructure;
}

const colors = { pelvis: 0x8dcdf3, sacrum: 0x58d5c5, lumbar: 0xffc465, thoracic: 0xff9279 };

// Adjacent controls bracket a group of rigid bones. Only the five end
// orientations come from the rig. The turns between them are illustrative.
const groups = [
  ["spine_lumbar_lower", ["L5", "L4"]],
  ["spine_lumbar_upper", ["L3", "L2", "L1"]],
  ["spine_thoracic_lower", ["T12", "T11", "T10", "T9"]],
  ["spine_thoracic_mid", ["T8", "T7", "T6", "T5"]],
  ["spine_thoracic_upper", ["T4", "T3", "T2", "T1"]],
] as const;

class Surface extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  constructor(name: string, readonly part: SpineStructure, data: typeof hip.pelvis, mirror = false) {
    super(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({
      color: colors[part], roughness: 0.7, vertexColors: true, transparent: true,
    }));
    this.name = name;
    this.matrixAutoUpdate = false;
    this.geometry.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
    if (part === "pelvis") {
      for (const [i, x, y, z] of atlas.crest) this.geometry.attributes.position.setXYZ(i, x, y, z);
    }
    this.geometry.scale(mirror ? -0.0001 : 0.0001, 0.0001, 0.0001);
    this.geometry.setIndex(mirror ? data.indices.slice().reverse() : data.indices);
    // Keep the shared hip atlas intact. In this window tuck the front
    // crests under the skin in Cow and ease the sacral wings off the ilia.
    const p = this.geometry.attributes.position;
    const { smoothstep } = THREE.MathUtils;
    if (part === "pelvis") {
      for (let i = 0; i < p.count; i++) {
        const crest = smoothstep(p.getY(i), 0.95, 0.99) * smoothstep(p.getZ(i), 0.015, 0.04);
        p.setX(i, p.getX(i) + (mirror ? -0.004 : 0.004) * crest);
      }
    } else if (part === "sacrum") {
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setX(i, x - Math.sign(x) * 0.003 * smoothstep(Math.abs(x), 0.045, 0.065));
      }
    }
    this.geometry.computeVertexNormals();
    const shades = new THREE.Float32BufferAttribute(new Float32Array(data.ambient.length * 3), 3);
    data.ambient.forEach((value, i) => shades.setXYZ(i, value / 100, value / 100, value / 100));
    this.geometry.setAttribute("color", shades);
  }
}

// Project the reference up vector into the moving sagittal plane. Looking
// down or up past horizontal must retain the sign and the full angle.
function pitch(reference: THREE.Vector3, frame: THREE.Matrix4) {
  const up = new THREE.Vector3().setFromMatrixColumn(frame, 1);
  const forward = new THREE.Vector3().setFromMatrixColumn(frame, 2);
  return THREE.MathUtils.radToDeg(Math.atan2(-reference.dot(forward), reference.dot(up)));
}

export class SpineCutaway extends THREE.Group {
  readonly region = "spine";
  readonly center = new THREE.Vector3();
  private readonly ring = [
    new Surface("pelvis_R", "pelvis", hip.pelvis),
    new Surface("pelvis_L", "pelvis", hip.pelvis, true),
    new Surface("sacrum", "sacrum", hip.sacrum),
  ];
  // Bias the interpolation toward the base where each rig pivot lies.
  private readonly levels = groups.flatMap(([, names], i) => names.map((name, j) => ({
    mesh: new Surface(name, i < 2 ? "lumbar" : "thoracic", atlas[name]),
    pivot: new THREE.Vector3().fromArray(atlas[name].pivot).multiplyScalar(0.0001),
    from: i, fraction: Math.sqrt((j + 1) / names.length),
  })));
  private readonly parts = [...this.ring, ...this.levels.map(level => level.mesh)];
  private controls!: { bone: THREE.Bone; inverse: THREE.Matrix4; delta: THREE.Matrix4; turn: THREE.Quaternion }[];
  private readonly joint = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();

  constructor(root: THREE.Object3D) {
    super();
    this.add(...this.parts);
    this.bindFigure(root);
  }

  bindFigure(root: THREE.Object3D) {
    const rig = (root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh).skeleton;
    this.controls = ["pelvis", ...groups.map(([name]) => name)].map(name => {
      const bone = rig.getBoneByName(name)!;
      return { bone, inverse: rig.boneInverses[rig.bones.indexOf(bone)], delta: new THREE.Matrix4(), turn: new THREE.Quaternion() };
    });
  }

  update() {
    this.controls[5].bone.updateWorldMatrix(true, false);
    for (const { bone, inverse, delta, turn } of this.controls) {
      delta.multiplyMatrices(bone.matrixWorld, inverse);
      turn.setFromRotationMatrix(delta).normalize();
    }
    let below = this.controls[0].delta;
    for (const bone of this.ring) bone.matrix.copy(below);
    this.center.set(0, 0.921, 0).applyMatrix4(below);
    for (const { mesh, pivot, from, fraction } of this.levels) {
      // Place the same disc center in both frames. Interpolating the two
      // world translations instead would open gaps as the spine bends.
      this.joint.copy(pivot).applyMatrix4(below);
      this.turn.slerpQuaternions(this.controls[from].turn, this.controls[from + 1].turn, fraction);
      mesh.position.copy(pivot).applyQuaternion(this.turn).negate().add(this.joint);
      mesh.matrix.makeRotationFromQuaternion(this.turn).setPosition(mesh.position);
      below = mesh.matrix;
    }
    this.center.lerp(this.joint, 0.46);
    this.updateMatrixWorld(true);
  }

  angles() {
    const [pelvis, , lumbar, , , thoracic] = this.controls;
    const up = new THREE.Vector3();
    return {
      pelvis: pitch(THREE.Object3D.DEFAULT_UP, pelvis.delta),
      lumbar: pitch(up.setFromMatrixColumn(pelvis.delta, 1), lumbar.delta),
      thoracic: pitch(up.setFromMatrixColumn(lumbar.delta, 1), thoracic.delta),
    };
  }

  distance(aspect: number, id?: string) {
    return id === "barbell-romanian-deadlift" ? Math.max(1.17, 0.98 / aspect) : Math.max(0.73, 1.02 / aspect);
  }

  viewDirection(id?: string) {
    return new THREE.Vector3(-1, id === "lumbar-roll-up" ? 0.25 : 0.11, -0.22).normalize();
  }

  show({ focus }: SpineView) {
    for (const mesh of this.parts) {
      // See the sacral base and L5 through the nearer iliac wing.
      const solid = focus ? mesh.part === focus : mesh.part !== "pelvis";
      mesh.material.opacity = solid ? 1 : focus ? 0.11 : 0.45;
      mesh.material.depthWrite = !focus || solid;
      mesh.renderOrder = solid ? -2 : -1;
    }
  }

  pick(ray: THREE.Raycaster): SpineStructure | null {
    const hits = ray.intersectObjects<Surface>(this.parts, false);
    const solid = hits.find(hit => hit.object.material.opacity === 1);
    return solid?.object.part ?? hits[0]?.object.part ?? null;
  }

  dispose() {
    this.removeFromParent();
    for (const mesh of this.parts) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
