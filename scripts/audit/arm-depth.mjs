import { readFileSync } from "node:fs";
import { Box3, Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";

function region({ bone, group }) {
  if (/^(upper_arm|forearm|thigh)/.test(bone)) return bone.replace("_twist", "");
  if (bone.startsWith("neck")) return "neck";
  if (bone === "pelvis") return bone;
  return group.name;
}

// Deepest arm or hand contact over the given times, by default at 5% intervals.
export async function scan(entry, { distalTrunk = false, times } = {}) {
  times ??= Array.from({ length: 21 }, (_, step) => entry.duration_s * step / 20);
  const { mesh, scene, action, mixer } = await loadClip(entry);
  const skin = skinReader(mesh);
  const labels = new Map(skin.vertices.map(v => [v.p, region(v)]));
  const proximal = new Set(skin.vertices.filter(v => /^upper_arm_[LR]$/.test(v.bone)).map(v => v.p));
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

  let peak = { id: entry.id, mm: 0 };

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
          if (exit * 1000 <= peak.mm) return;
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
          // the twist segment to review how far contact extends toward the elbow.
          if (target === "trunk" && source.name.startsWith("upper_arm") &&
              (!distalTrunk || proximal.has(p))) return;
          if (distance * 1000 > peak.mm)
            peak = { id: entry.id, source: source.name, target, mm: distance * 1000, t };
        });
      }
    }
  }
  return peak;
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
