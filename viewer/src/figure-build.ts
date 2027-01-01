import { type AnimationAction, BufferAttribute, Mesh, SkinnedMesh, Vector3 } from "three";
import checked from "./figure-builds/motions.json";
import { restingHands } from "./resting-hands.js";

export type FigureBuild = "original" | "waist" | "legs" | "fuller" | "female" | "soft_torso";

// Whole-body shapes prepared from the same CC0 source as the original figure.
// See scripts/prepare_figure_builds.mjs. Each loads on first use.
const wholeBody = {
  fuller: () => import("./figure-builds/fuller.json"),
  female: () => import("./figure-builds/female.json"),
  soft_torso: () => import("./figure-builds/soft_torso.json"),
} satisfies Partial<Record<FigureBuild, unknown>>;
type WholeBody = keyof typeof wholeBody;
type Offsets = { position: Float32Array; normal: Float32Array };

const bytes = (text: string) => Uint8Array.from(atob(text), char => char.charCodeAt(0));

/** FNV-1a over the UV bytes, matching the preparation script. */
function fingerprint(body: SkinnedMesh) {
  const { array } = body.geometry.attributes.uv;
  let hash = 0x811c9dc5;
  for (const byte of new Uint8Array(array.buffer, array.byteOffset, array.byteLength)) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

async function offsets(id: WholeBody, body: SkinnedMesh): Promise<Offsets | null> {
  const data = (await wholeBody[id]()).default;
  // A build belongs to one vertex order. Never apply it to another mesh.
  if (data.vertices !== body.geometry.attributes.position.count || data.uv !== fingerprint(body)) return null;
  const moved = new Int16Array(bytes(data.position).buffer), turned = new Int8Array(bytes(data.normal).buffer);
  return {
    position: Float32Array.from(moved, value => value * data.scale),
    normal: Float32Array.from(turned, value => value * 2 / 127),
  };
}

const supported = new Set([
  "bodyweight-squat", "hip-led-squat", "kettlebell-goblet-squat",
  "overhead-press", "wall-slide", "shoulder-car",
  "straight-knee-heel-drop-off-a-step", "bent-knee-heel-drop-off-a-step",
]);

// Whole-body builds that stayed clear of the floor, equipment and hands through
// the rep. scripts/check_figure_builds.mjs measures them.
const whole: Record<string, string[] | undefined> = checked;

const original: readonly FigureBuild[] = Object.freeze(["original"]);
const lists = new Map<string, readonly FigureBuild[]>();

export function buildsFor(id?: string): readonly FigureBuild[] {
  if (!id || !(supported.has(id) || whole[id])) return original;
  let list = lists.get(id);
  if (!list) {
    const builds = ["original", ...whole[id] ?? []] as FigureBuild[];
    if (supported.has(id)) builds.push("waist");
    // Held back with the loop band until reviewed by eye.
    if (supported.has(id) && id !== "kettlebell-goblet-squat") builds.push("legs");
    lists.set(id, list = Object.freeze(builds));
  }
  return list;
}

// The canonical GLB is in metres, Y up. Vary the cross section between
// joints, tapering both the displacement and its slope to zero at the ends.
function section(build: FigureBuild, point: Vector3, normal: Vector3) {
  const { x, y, z } = point;
  const waist = build === "waist";
  if (Math.abs(x) > (waist ? 0.17 : 0.2)) return;
  const calf = y < 0.48;
  const [bottom, top, cx, cz, amount] = waist
    ? [0.94, 1.225, 0, 0.03, 0.14]
    : calf
      ? [0.15, 0.45, Math.sign(x) * 0.12, -0.03, 0.12]
      : [0.51, 0.79, Math.sign(x) * 0.10, 0.015, 0.10];
  if (y <= bottom || y >= top) return;
  const angle = Math.PI * (y - bottom) / (top - bottom);
  const scale = 1 + amount * Math.sin(angle) ** 2;
  const slope = amount * Math.PI * Math.sin(2 * angle) / (top - bottom);
  point.set(cx + (x - cx) * scale, y, cz + (z - cz) * scale);
  // Inverse transpose of the same deformation. Preserve smooth UV seams.
  normal.x /= scale;
  normal.z /= scale;
  normal.y -= slope * ((x - cx) * normal.x + (z - cz) * normal.z);
  normal.normalize();
}

// A larger build would sink into the floor where Original rests on it, because
// both share one skeleton. Lay the added surface flat on the floor instead,
// like soft tissue under load. Vertices a build leaves alone never move, and
// none is held higher than Original has it.
export const pressMorphed = `
vec3 restMorphed = transformed + restPosition - position;`;
export const pressSkinned = `
#ifdef USE_SKINNING
if (restPosition != position) {
  vec4 restVertex = bindMatrix * vec4(restMorphed, 1.0);
  restVertex = bindMatrixInverse * (boneMatX * restVertex * skinWeight.x + boneMatY * restVertex * skinWeight.y
    + boneMatZ * restVertex * skinWeight.z + boneMatW * restVertex * skinWeight.w);
  vec4 worldUp = vec4(modelMatrix[0].y, modelMatrix[1].y, modelMatrix[2].y, modelMatrix[3].y);
  float sunk = min(0.0, dot(worldUp, restVertex)) - dot(worldUp, vec4(transformed, 1.0));
  if (sunk > 0.0) transformed += worldUp.xyz * sunk / dot(worldUp.xyz, worldUp.xyz);
}
#endif`;

/** Match the shader for everything that reads the surface: guides, framing, picking and the contact check. */
function pressOnRead(body: SkinnedMesh, base: BufferAttribute) {
  const { position } = body.geometry.attributes;
  const rest = new Vector3(), moved = new Vector3(), up = new Vector3();
  body.getVertexPosition = (i, target) => {
    Mesh.prototype.getVertexPosition.call(body, i, target);
    moved.fromBufferAttribute(position, i);
    rest.fromBufferAttribute(base, i);
    const same = rest.equals(moved);
    rest.add(target).sub(moved);
    body.applyBoneTransform(i, target);
    if (same) return target;
    body.applyBoneTransform(i, rest);
    const e = body.matrixWorld.elements;
    up.set(e[1], e[5], e[9]);
    const sunk = Math.min(0, up.dot(rest) + e[13]) - up.dot(target) - e[13];
    return sunk > 0 ? target.addScaledVector(up, sunk / up.lengthSq()) : target;
  };
}

// Snapshot once, on first use. Always start from the original bind pose, so
// switching builds never compounds edits or changes the skeleton or UVs.
// A whole-body build loads first. It resolves false when it does not belong
// to this mesh, or a later choice replaced it meanwhile.
export function buildControl(body: SkinnedMesh, action: AnimationAction) {
  const { position, normal } = body.geometry.attributes;
  const base = position.clone() as BufferAttribute;
  const normals = normal.clone();
  // Clothing, joint bands and muscle regions stay where the original skin has them.
  body.geometry.setAttribute("restPosition", base);
  pressOnRead(body, base);
  const fitHands = restingHands(body, action, base, normals);
  const p = new Vector3(), n = new Vector3();
  let latest = 0;
  function apply(build: FigureBuild, whole?: Offsets) {
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(base, i);
      n.fromBufferAttribute(normals, i);
      if (whole) {
        p.x += whole.position[i * 3]; p.y += whole.position[i * 3 + 1]; p.z += whole.position[i * 3 + 2];
        n.x += whole.normal[i * 3]; n.y += whole.normal[i * 3 + 1]; n.z += whole.normal[i * 3 + 2];
        n.normalize();
      } else if (build !== "original") section(build, p, n);
      position.setXYZ(i, p.x, p.y, p.z);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    position.needsUpdate = normal.needsUpdate = true;
    fitHands(!!whole);
    body.geometry.computeBoundingBox();
    body.geometry.computeBoundingSphere();
    if (body.boundingBox) body.computeBoundingBox();
    if (body.boundingSphere) body.computeBoundingSphere();
    return true;
  }
  return (build: FigureBuild): boolean | Promise<boolean> => {
    const request = ++latest;
    if (!(build in wholeBody)) return apply(build);
    return offsets(build as WholeBody, body).then(whole => request === latest && !!whole && apply(build, whole));
  };
}
