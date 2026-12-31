import * as THREE from "three";
import hip from "./hip-atlas.json";
import atlas from "./spine-atlas.json";
import { intervals, type Disc } from "./spine-levels.js";
import type { fitMuscles, SpineMuscle } from "./spine-muscles.js";
import type { fitSpine, Ligament } from "./spine-tissues.js";

type SpineBone = "pelvis" | "sacrum" | "lumbar" | "thoracic";
export type SpineStructure = SpineBone | Disc | Ligament | SpineMuscle;
export interface SpineView {
  layer?: "bones" | "discs" | "ligaments" | "erectors" | "multifidus";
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
  constructor(name: string, readonly part: SpineBone, data: typeof hip.pelvis, mirror = false) {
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
  layer: NonNullable<SpineView["layer"]> = "bones";
  detail?: Disc | Ligament | SpineMuscle;
  private readonly muscles: Partial<Record<"erectors" | "multifidus", ReturnType<typeof fitMuscles>>> = {};

  get muscleLayer() {
    return this.layer === "erectors" || this.layer === "multifidus";
  }

  // The usual studio lights face down. Supply fill for the underside of
  // the supine cutaway without changing the surface or the other layers.
  private readonly fill = new THREE.DirectionalLight(0xfff6ed, 1.3);
  private discIndex = -1;
  private tissues?: ReturnType<typeof fitSpine>;
  private readonly ring = [
    new Surface("pelvis_R", "pelvis", hip.pelvis),
    new Surface("pelvis_L", "pelvis", hip.pelvis, true),
    new Surface("sacrum", "sacrum", hip.sacrum),
  ];
  private readonly levels = groups.flatMap(([, names], i) => names.map((name, j) => ({
    mesh: new Surface(name, i < 2 ? "lumbar" : "thoracic", atlas[name]),
    pivot: new THREE.Vector3().fromArray(atlas[name].pivot).multiplyScalar(0.0001),
    from: i, step: (j + 1) / names.length,
  })));
  private readonly parts = [...this.ring, ...this.levels.map(level => level.mesh)];
  private controls!: { bone: THREE.Bone; inverse: THREE.Matrix4; delta: THREE.Matrix4; turn: THREE.Quaternion }[];
  private readonly joint = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();

  constructor(root: THREE.Object3D) {
    super();
    this.fill.position.set(-0.4, -1, 0.3);
    this.fill.visible = false;
    this.add(...this.parts, this.fill);
    this.bindFigure(root);
  }

  bindFigure(root: THREE.Object3D) {
    const rig = (root.getObjectByName("AnatomyFigure") as THREE.SkinnedMesh).skeleton;
    this.controls = ["pelvis", ...groups.map(([name]) => name)].map(name => {
      const bone = rig.getBoneByName(name)!;
      return { bone, inverse: rig.boneInverses[rig.bones.indexOf(bone)], delta: new THREE.Matrix4(), turn: new THREE.Quaternion() };
    });
  }

  update(id?: string) {
    this.controls[5].bone.updateWorldMatrix(true, false);
    for (const { bone, inverse, delta, turn } of this.controls) {
      delta.multiplyMatrices(bone.matrixWorld, inverse);
      turn.setFromRotationMatrix(delta).normalize();
    }
    let below = this.controls[0].delta;
    for (const bone of this.ring) bone.matrix.copy(below);
    this.center.set(0, 0.921, 0).applyMatrix4(below);
    const pressUp = id === "prone-press-up";
    for (const { mesh, pivot, from, step } of this.levels) {
      // Place the same disc center in both frames. Interpolating the two
      // world translations instead would open gaps as the spine bends.
      this.joint.copy(pivot).applyMatrix4(below);
      // Bias the turn toward the base where each rig pivot lies. The deep
      // press-up shares it evenly to keep the L3 and L4 processes apart.
      this.turn.slerpQuaternions(this.controls[from].turn, this.controls[from + 1].turn, pressUp ? step : Math.sqrt(step));
      mesh.position.copy(pivot).applyQuaternion(this.turn).negate().add(this.joint);
      mesh.matrix.makeRotationFromQuaternion(this.turn).setPosition(mesh.position);
      below = mesh.matrix;
    }
    this.center.lerp(this.joint, 0.46);
    this.fill.visible = this.muscleLayer && id === "lumbar-roll-up";
    if (this.layer === "erectors" || this.layer === "multifidus") {
      for (const mesh of this.muscles[this.layer]!) mesh.pose();
      if (this.detail?.startsWith("multifidusUpper")) {
        this.center.set(0, 1.285, -0.035).applyMatrix4(this.levels[9].mesh.matrix);
      } else if (this.detail?.startsWith("multifidusLower") || this.detail?.startsWith("iliocostalis")) {
        this.center.set(0, 1.064, -0.025).applyMatrix4(this.levels[2].mesh.matrix);
      } else {
        this.center.set(0, 0.966, -0.04).applyMatrix4(this.ring[2].matrix);
        this.joint.set(0, 1.419, -0.02).applyMatrix4(this.levels[14].mesh.matrix);
        this.center.lerp(this.joint, 0.5);
      }
    } else if (this.layer !== "bones" && this.tissues) {
      for (const surface of this.tissues.discs) surface.pose();
      if (this.layer === "ligaments") for (const surface of this.tissues.ligaments) surface.pose();
      if (this.discIndex >= 0) {
        const { pivot, mesh } = this.levels[this.discIndex];
        this.center.copy(pivot).applyMatrix4(mesh.matrix);
      } else if (this.detail === "interspinous") {
        this.center.set(0, 1.073, -0.016).applyMatrix4(this.levels[2].mesh.matrix);
      } else {
        this.center.copy(this.levels[0].pivot).applyMatrix4(this.ring[2].matrix).lerp(this.joint, 0.5);
      }
    }
    // Hold the view above the floor beside the resting pelvis, so a lift of
    // either the chest or the pelvis would travel across the frame.
    if (pressUp && !this.detail) {
      this.center.set(0, 0.921, 0).applyMatrix4(this.ring[2].matrix);
      this.center.y = 0.2;
      this.center.z += 0.24;
    }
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
    if (this.muscleLayer) {
      if (this.detail?.startsWith("multifidusUpper")) return Math.max(0.49, 0.47 / aspect);
      if (this.detail && !this.detail.startsWith("longissimus")) return Math.max(0.4, 0.38 / aspect);
      return Math.max(0.95, (this.detail || id === "cat-cow" ? 0.84 : 0.52) / aspect);
    }
    if (this.detail === "interspinous") return Math.max(0.25, 0.24 / aspect);
    if (this.discIndex >= 0) return Math.max(0.165, 0.155 / aspect);
    if (id === "wall-reach-hip-hinge") {
      return this.layer === "bones" ? Math.max(1.23, 0.98 / aspect) : Math.max(0.99, 0.82 / aspect);
    }
    if (this.layer !== "bones" && (this.detail || id !== "prone-press-up")) return Math.max(id === "barbell-romanian-deadlift" ? 0.94 : 0.55, 0.82 / aspect);
    return id === "barbell-romanian-deadlift" ? Math.max(1.17, 0.98 / aspect) : Math.max(0.73, 1.02 / aspect);
  }

  viewDirection(id?: string) {
    if (this.muscleLayer) {
      // Look at the dorsal surface, including from under the supine trunk.
      const x = this.detail?.endsWith("Left") ? 0.42 : this.detail ? -0.42 : -0.025;
      if (id === "lumbar-roll-up") return new THREE.Vector3(x, -1, -0.13).normalize();
      // Split the difference between the flat and the lifted upper back.
      if (id === "prone-press-up" && this.detail) return new THREE.Vector3(x, 1, -0.45).normalize();
      if (id === "cat-cow" || id === "prone-press-up") {
        // The oblique overview keeps both columns and the change in curvature legible.
        return (this.detail ? new THREE.Vector3(x, 1, -0.13) : new THREE.Vector3(-0.65, 1, -0.44)).normalize();
      }
      return new THREE.Vector3(x, 0.6, -1).normalize();
    }
    if (this.detail === "anterior" || this.detail === "posterior" || this.detail === "supraspinous") {
      // Keep the near plate and shaft away from the sacral attachment.
      if (id === "barbell-romanian-deadlift" && this.detail !== "anterior") {
        return new THREE.Vector3(-1, 0.06, -0.32).normalize();
      }
      const turn = this.detail === "anterior" ? 1 : -1;
      const oblique = new THREE.Vector3(-1, 0, turn * 1.1).transformDirection(this.levels[6].mesh.matrix);
      if (id === "lumbar-roll-up") oblique.y = Math.max(0.08, oblique.y);
      // Keep an upward look at the front of a horizontal trunk shallow.
      oblique.y = Math.max(oblique.y, -0.36);
      return oblique.normalize();
    }
    if (this.layer !== "bones") {
      const hingeOverview = id === "barbell-romanian-deadlift" && this.discIndex < 0;
      return new THREE.Vector3(-1, 0.06, hingeOverview ? -0.14 : 0.1).normalize();
    }
    // Keep the front edge of the wall close to profile at the tap.
    if (id === "wall-reach-hip-hinge") return new THREE.Vector3(-1, 0.04, -0.25).normalize();
    return new THREE.Vector3(-1, id === "lumbar-roll-up" ? 0.25 : 0.11, -0.22).normalize();
  }

  show({ focus, layer = "bones" }: SpineView, fit?: typeof fitSpine, muscleFit?: typeof fitMuscles) {
    if (fit && !this.tissues) {
      this.tissues = fit(this.ring[2], this.levels);
      this.add(...this.tissues.discs, ...this.tissues.ligaments);
    }
    if (muscleFit && (layer === "erectors" || layer === "multifidus") && !this.muscles[layer]) {
      this.muscles[layer] = muscleFit(this.ring, this.levels, layer);
      this.add(...this.muscles[layer]);
    }
    this.layer = layer;
    this.detail = undefined;
    const attachments = new Set<THREE.Mesh>();
    for (const [name, paths] of Object.entries(this.muscles)) {
      for (const mesh of paths) {
        mesh.visible = layer === name;
        if (mesh.visible && mesh.part === focus) {
          this.detail = mesh.part;
          for (const bone of mesh.attachments) attachments.add(bone);
        }
        const active = !focus || mesh.part === focus;
        mesh.material.opacity = active ? 1 : 0.12;
        mesh.material.depthWrite = active;
        mesh.renderOrder = active ? -1 : -2;
      }
    }
    if (this.tissues) {
      const { discs, ligaments } = this.tissues;
      for (const mesh of [...discs, ...ligaments]) {
        const disc = discs.some(d => d === mesh);
        mesh.visible = layer === "ligaments" || (layer === "discs" && disc);
        if (mesh.visible && mesh.part === focus) this.detail = mesh.part;
        const active = focus ? mesh.part === focus : layer === "discs" || !disc;
        mesh.material.opacity = active ? 1 : focus ? 0.14 : 0.66;
        mesh.material.depthWrite = active;
        mesh.renderOrder = active ? -1 : -2;
      }
    }
    this.discIndex = intervals.findIndex(id => id === this.detail);
    const above = this.levels[this.discIndex]?.mesh;
    const below = this.discIndex === 0 ? this.ring[2] : this.levels[this.discIndex - 1]?.mesh;
    for (const mesh of this.parts) {
      // Look through the iliac wing at L5 and through the arches at the
      // posterior longitudinal ligament on the canal side of the bodies.
      const solid = focus ? mesh.part === focus : !this.muscleLayer && layer !== "ligaments" && mesh.part !== "pelvis";
      let opacity = focus ? 0.11 : 0.45;
      if (this.muscleLayer && (!focus || this.detail)) {
        opacity = attachments.has(mesh) ? 0.85 : mesh.part === "pelvis" ? 0.28 : focus ? 0.21 : 0.58;
      } else if (layer !== "bones" && (!focus || this.detail)) {
        opacity = mesh.part === "pelvis" ? 0.08 : !this.detail || mesh === above || mesh === below ? 0.56 : 0.26;
      }
      mesh.material.opacity = solid ? 1 : opacity;
      mesh.material.depthWrite = solid || (!focus && layer === "bones");
      mesh.renderOrder = solid ? -2 : layer === "bones" ? -1 : -3;
    }
  }

  gaps() {
    return this.tissues?.discs[this.discIndex]?.gaps() ?? null;
  }

  pick(ray: THREE.Raycaster): SpineStructure | null {
    const candidates = this.surfaces();
    const hits = ray.intersectObjects<typeof candidates[number]>(candidates.filter(m => m.visible), false);
    const solid = hits.find(hit => hit.object.material.opacity === 1);
    return solid?.object.part ?? hits[0]?.object.part ?? null;
  }

  private surfaces() {
    return [...this.parts, ...(this.tissues?.discs ?? []), ...(this.tissues?.ligaments ?? []),
      ...Object.values(this.muscles).flat()];
  }

  dispose() {
    this.removeFromParent();
    for (const paths of Object.values(this.muscles)) paths[0].material.map?.dispose();
    for (const mesh of this.surfaces()) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
