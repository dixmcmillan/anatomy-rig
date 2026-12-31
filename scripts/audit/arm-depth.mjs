import { readFileSync } from "node:fs";
import { Box3, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";

function region({ bone, group }) {
  if (/^(upper_arm|forearm|thigh)/.test(bone)) return bone.replace("_twist", "");
  if (bone.startsWith("neck")) return "neck";
  if (bone === "pelvis") return bone;
  return group.name;
}

// Every arm folds into the chest near the armpit. Judge the upper arm against
// the trunk only past this share of the way from shoulder to elbow.
const ARMPIT = 0.6;
// Deep contact on the skipped mid-arm skin still deserves a look.
const LOOK_MM = 30;

// Upper-arm vertices still inside the armpit share, measured in the rest pose.
function armpitSkin({ geometry, skeleton }, vertices) {
  const joint = name => {
    const i = skeleton.bones.findIndex(b => b.name === name);
    return new Vector3().setFromMatrixPosition(skeleton.boneInverses[i].clone().invert());
  };
  const axes = Object.fromEntries(["L", "R"].map(side => {
    const shoulder = joint("upper_arm_" + side);
    return [side, { shoulder, arm: joint("forearm_" + side).sub(shoulder) }];
  }));
  const rest = new Vector3();
  return vertices.filter(v => {
    if (!v.bone.startsWith("upper_arm")) return false;
    const { shoulder, arm } = axes[v.bone.slice(-1)];
    rest.fromBufferAttribute(geometry.attributes.position, v.i).sub(shoulder);
    return rest.dot(arm) < ARMPIT * arm.lengthSq();
  });
}

// Deepest arm or hand contact over the given times, by default at 5% intervals.
// With distalTrunk, `look` holds any deep mid-arm contact that the peak skips.
// Add midArm to count that skin in the peak, for poses that should clear it.
export async function scan(entry, { distalTrunk = false, midArm = false, times } = {}) {
  times ??= Array.from({ length: 21 }, (_, step) => entry.duration_s * step / 20);
  const { mesh, scene, action, mixer } = await loadClip(entry);
  const skin = skinReader(mesh);
  const labels = new Map(skin.vertices.map(v => [v.p, region(v)]));
  const armpit = new Set(), middle = new Set();
  if (distalTrunk) for (const { p, bone } of armpitSkin(mesh, skin.vertices)) {
    const mid = bone.startsWith("upper_arm_twist");
    if (mid && midArm) continue;
    armpit.add(p);
    if (mid) middle.add(p);
  }
  const index = mesh.geometry.index.array;
  const triangle = new Triangle(), closest = new Vector3(), normal = new Vector3();

  // Same signed closest-point test as self-contact.test.mjs. Cull batches
  // of adjacent mesh faces before checking individual triangles.
  function nearest(p, exit, blocks) {
    let distance = exit + 1e-9, target, inside;
    for (const block of blocks) {
      if (block.box.distanceToPoint(p) >= distance) continue;
      for (const face of block.faces) {
        triangle.set(...face);
        triangle.closestPointToPoint(p, closest);
        const d = p.distanceTo(closest);
        if (d >= distance) continue;
        distance = d;
        inside = closest.sub(p).dot(triangle.getNormal(normal)) > 0;
        const [a, b, c] = face.map(v => labels.get(v));
        target = b === c ? b : a;
      }
    }
    return { distance, inside, target };
  }

  let peak = { id: entry.id, mm: 0 }, look = { mm: LOOK_MM };

  // Keep triangles across group boundaries, especially the hip crease.
  const sides = ["L", "R"].map(side => {
    const own = p => /^(upper_arm|forearm|hand)_/.test(labels.get(p)) && labels.get(p).endsWith(side);
    const faces = [];
    for (let i = 0; i < index.length; i += 3) {
      const face = [0, 1, 2].map(j => skin.vertices[index[i + j]].p);
      if (!face.some(own)) faces.push(face);
    }
    const sources = ["hand", "forearm", "upper_arm"].map(part => {
      const name = part + "_" + side;
      return { name, points: [...labels.keys()].filter(p => labels.get(p) === name), box: new Box3() };
    });
    const blocks = [];
    for (let i = 0; i < faces.length; i += 64)
      blocks.push({ box: new Box3(), faces: faces.slice(i, i + 64) });
    const parts = skin.parts.filter(g => !own(g.points[0]));
    return { sources, faces, blocks, parts };
  });

  for (const t of times) {
    action.time = t;
    mixer.update(0);
    scene.updateMatrixWorld(true);
    skin.read();
    for (const { sources, faces, blocks, parts } of sides) {
      let ready = false;
      for (const source of sources) {
        source.box.setFromPoints(source.points);
        const points = source.points.filter(p => parts.some(g => g.box.containsPoint(p)));
        if (!points.length) continue;
        insideCount({ ...source, points }, { faces, box: source.box }, (p, exit) => {
          // A ray exit bounds the nearest surface distance from above.
          if (exit * 1000 <= (middle.has(p) ? Math.min(peak.mm, look.mm) : peak.mm)) return;
          if (!ready) {
            for (const block of blocks) {
              block.box.makeEmpty();
              for (const face of block.faces) for (const v of face) block.box.expandByPoint(v);
            }
            ready = true;
          }
          const { distance, inside, target } = nearest(p, exit, blocks);
          if (!inside) return;
          // The upper arm and chest share the armpit. Optionally include
          // the arm past it to review how far contact extends toward the elbow.
          if (target === "trunk" && source.name.startsWith("upper_arm") &&
              (!distalTrunk || armpit.has(p))) {
            if (middle.has(p) && distance * 1000 > look.mm)
              look = { source: source.name, mm: distance * 1000, t };
            return;
          }
          if (distance * 1000 > peak.mm)
            peak = { id: entry.id, source: source.name, target, mm: distance * 1000, t };
        });
      }
    }
  }
  return look.source ? { ...peak, look } : peak;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const ids = args.filter(arg => arg !== "--distal-trunk");
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  for (const id of ids)
    if (!motions.some(entry => entry.id === id)) throw Error("Unknown motion " + id);
  for (const entry of motions)
    if (!ids.length || ids.includes(entry.id)) console.log(JSON.stringify(await scan(entry, { distalTrunk: args.includes("--distal-trunk") })));
}
