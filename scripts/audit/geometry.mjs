import { readFileSync } from "node:fs";
import { AnimationMixer, Box3, LoopOnce, Matrix4, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { GLTFLoader } from "../../viewer/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

export async function loadClip(entry) {
  const bytes = readFileSync("dist/" + entry.glb);
  const { scene, animations: [clip] } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
  const mesh = scene.getObjectByName("AnatomyFigure");
  if (!mesh?.isSkinnedMesh || !clip || Math.abs(clip.duration - entry.duration_s) > 0.001)
    throw Error("Missing or mismatched clip for " + entry.id);
  const mixer = new AnimationMixer(scene);
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  return { mesh, scene, action, mixer };
}

function region(bone) {
  const side = bone.slice(-2);
  if (/^(hand|palm|thumb|index|middle|ring|pinky)/.test(bone)) return "hand" + side;
  if (/foot|^toe/.test(bone)) return "foot" + side;
  if (/^(shin|patella|thigh_twist)/.test(bone)) return "shin" + side;
  if (/^(pelvis|thigh)/.test(bone)) return "sit_bones";
  if (/^(forearm|upper_arm_twist)/.test(bone)) return "elbow" + side;
  if (/^upper_arm/.test(bone)) return "arm" + side;
  if (/^head|^neck/.test(bone)) return "head";
  return "trunk";
}

// Same relative morphs and linear blend as SkinnedMesh.getVertexPosition.
// Cache the joint matrices once per pose, instead of per influence per vertex.
export function skinReader(mesh) {
  const { geometry, skeleton } = mesh;
  const { skinIndex, skinWeight, position } = geometry.attributes;
  const matrices = skeleton.bones.map(() => new Matrix4());
  const world = new Matrix4(), temp = new Vector3();
  // Read through the accessors once, which also undo any normalization.
  const unpack = (a, size) => Float64Array.from({ length: a.count*size }, (_, i) => a.getComponent(Math.floor(i/size), i % size));
  const rest = unpack(position, 3), weights = unpack(skinWeight, 4), joints = unpack(skinIndex, 4);
  const base = new Float64Array(rest.length);
  const groups = {};
  const vertices = Array.from({ length: position.count }, (_, i) => {
    const bone = skeleton.bones[skinIndex.getX(i)].name;
    const name = region(bone);
    const group = groups[name] ??= { name, points: [], box: new Box3(), faces: [] };
    const p = new Vector3();
    group.points.push(p);
    return { p, bone, group, i };
  });
  const indices = geometry.index.array;
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertices[indices[i]], b = vertices[indices[i+1]], c = vertices[indices[i+2]];
    if (a.group === b.group && b.group === c.group) a.group.faces.push([a.p, b.p, c.p]);
  }
  const parts = Object.values(groups);
  function read() {
    world.multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse);
    for (let i = 0; i < matrices.length; ++i) {
      matrices[i].multiplyMatrices(skeleton.bones[i].matrixWorld, skeleton.boneInverses[i]).premultiply(world);
    }
    for (const group of parts) {
      group.box.makeEmpty();
      group.low = Infinity;
    }
    // Basis plus the active morphs, in the space the mesh was bound in.
    base.set(rest);
    for (const [m, { array }] of (geometry.morphAttributes.position ?? []).entries()) {
      const w = mesh.morphTargetInfluences[m];
      if (w) for (let i = 0; i < base.length; i++) base[i] += w*array[i];
    }
    for (const v of vertices) {
      const { p, i, group } = v;
      temp.fromArray(base, 3*i).applyMatrix4(mesh.bindMatrix);
      const { x, y, z } = temp;
      let px = 0, py = 0, pz = 0;
      for (let j = 4*i; j < 4*i+4; j++) {
        const w = weights[j];
        if (!w) continue;
        const e = matrices[joints[j]].elements;
        px += w*(e[0]*x + e[4]*y + e[8]*z + e[12]);
        py += w*(e[1]*x + e[5]*y + e[9]*z + e[13]);
        pz += w*(e[2]*x + e[6]*y + e[10]*z + e[14]);
      }
      p.set(px, py, pz);
      group.box.expandByPoint(p);
      if (p.y < group.low) {
        group.low = p.y;
        group.bottom = v;
      }
    }
  }
  return { read, vertices, groups, parts };
}

// Shoot a line parallel to X through each candidate vertex. Require the
// closest triangles on BOTH sides to face out. Open group edges and points
// merely touching a surface don't count. The optional callback receives each enclosed
// point and its shorter ray exit distance (an upper bound on depth).
export function insideCount(source, target, onInside) {
  if (!source.box.intersectsBox(target.box)) return 0;
  const possible = source.points.filter(p => target.box.containsPoint(p));
  if (!possible.length) return 0;
  const left = new Float64Array(possible.length).fill(-Infinity);
  const right = new Float64Array(possible.length).fill(Infinity);
  const exits = new Uint8Array(possible.length);
  const { min, max } = source.box;
  for (const [a, b, c] of target.faces) {
    const y0 = Math.min(a.y,b.y,c.y), y1 = Math.max(a.y,b.y,c.y);
    const z0 = Math.min(a.z,b.z,c.z), z1 = Math.max(a.z,b.z,c.z);
    if (y0 > max.y || y1 < min.y || z0 > max.z || z1 < min.z) continue;
    const by = b.y-a.y, bz = b.z-a.z, cy = c.y-a.y, cz = c.z-a.z;
    const normal = by*cz - bz*cy;
    if (Math.abs(normal) < 1e-12) continue;
    for (let i = 0; i < possible.length; i++) {
      const p = possible[i];
      if (p.y < y0 || p.y > y1 || p.z < z0 || p.z > z1) continue;
      const y = p.y-a.y, z = p.z-a.z;
      const u = (y*cz-z*cy)/normal, v = (z*by-y*bz)/normal;
      if (u < 0 || v < 0 || u+v > 1) continue;
      const x = a.x + u*(b.x-a.x) + v*(c.x-a.x) - p.x;
      if (x <= 0 && x > left[i]) {
        left[i] = x;
        exits[i] = (exits[i] & 2) | Number(normal < 0);
      }
      if (x >= 0 && x < right[i]) {
        right[i] = x;
        exits[i] = (exits[i] & 1) | (normal > 0 ? 2 : 0);
      }
    }
  }
  let count = 0;
  for (let i = 0; i < possible.length; i++)
    if (exits[i] === 3 && left[i] < -0.001 && right[i] > 0.001) {
      count++;
      onInside?.(possible[i], Math.min(-left[i], right[i]));
    }
  return count;
}
