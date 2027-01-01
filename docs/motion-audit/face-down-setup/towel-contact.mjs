// Distance from the head to the support the viewer really draws, in mm, for
// every clip with a towel. Samples each key, frame and half frame. A negative
// number means the skin is inside the part.
// node docs/motion-audit/face-down-setup/towel-contact.mjs [folder with the earlier motions/]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { loadClip, skinReader } from "../../../scripts/audit/geometry.mjs";
import { boxDistance, equipment } from "../../../scripts/audit/equipment.mjs";
import { timeline } from "../../../scripts/audit/scan.mjs";
import { Box3, Triangle, Vector3 } from "../../../viewer/node_modules/three/build/three.module.js";

const entries = JSON.parse(readFileSync("dist/motions/manifest.json")).motions
  .filter(m => m.apparatus?.some(a => a.look === "towel"));
const earlier = process.argv[2];

// Signed distance to a closed mesh: nearest triangle, and a downward ray to
// tell inside from outside.
function reader(mesh) {
  const { index, attributes: { position } } = mesh.geometry, tris = [];
  const at = i => new Vector3().fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
  for (let i = 0; i < (index ?? position).count; i += 3) {
    const t = new Triangle(at(i), at(i + 1), at(i + 2));
    if (t.getArea() > 1e-14) tris.push(t);
  }
  const near = new Vector3();
  return p => {
    let least = Infinity, crossings = 0;
    for (const t of tris) {
      least = Math.min(least, t.closestPointToPoint(p, near).distanceTo(p));
      const { a, b, c } = t, area = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
      if (Math.abs(area) < 1e-14) continue;
      const u = ((b.x - p.x) * (c.z - p.z) - (b.z - p.z) * (c.x - p.x)) / area;
      const v = ((c.x - p.x) * (a.z - p.z) - (c.z - p.z) * (a.x - p.x)) / area;
      if (u > 0 && v > 0 && u + v < 1 && u * a.y + v * b.y + (1 - u - v) * c.y < p.y) crossings++;
    }
    return 1000 * (crossings % 2 ? -least : least);
  };
}

async function gaps(entry) {
  const clip = await loadClip(entry), skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  const head = skin.vertices.filter(v => v.bone === "head"), i = entry.apparatus.findIndex(a => a.id === "head_towel");
  const [x, y, z] = entry.apparatus[i].position_m, [w, d, h] = entry.apparatus[i].size_m;
  const box = new Box3(new Vector3(x-w/2, z, -y-d/2), new Vector3(x+w/2, z+h, -y+d/2));
  viewer.updateProps();
  viewer.propGroup.updateMatrixWorld(true);
  const signed = reader(viewer.apparatusGroup.children[i].children[0]), seen = new Map(), out = new Map();
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const ranked = head.map(v => [boxDistance(v.p, box), v.p]).sort((a, b) => a[0] - b[0]);
    // The drawn part is never more than 4 mm inside the box it fills.
    const close = ranked.filter(([gap]) => gap < ranked[0][0] + 0.006).map(([, p]) => p);
    const key = close.map(p => p.toArray().map(v => v.toFixed(6))).join();
    if (!seen.has(key)) seen.set(key, Math.min(...close.map(signed)));
    out.set(t, { box: 1000 * ranked[0][0], drawn: seen.get(key) });
  }
  return out;
}

const range = values => [Math.min(...values), Math.max(...values)].map(v => +v.toFixed(2));
const rows = {};
for (const entry of entries) {
  const plain = { ...entry, apparatus: entry.apparatus.map(({ look, ...part }) => part) };
  const old = earlier && pathToFileURL(earlier + "/motions/").href;
  if (old && existsSync(new URL(entry.id + ".glb", old)))
    if (!readFileSync(new URL(entry.id + ".glb", old)).equals(readFileSync("dist/motions/" + entry.id + ".glb")))
      throw new Error(entry.id + " does not play the same as before");
  const before = await gaps(plain), after = await gaps(entry), times = [...after.keys()];
  const change = times.map(t => after.get(t).drawn - before.get(t).drawn);
  const resting = times.filter(t => before.get(t).box < 1);
  rows[entry.id] = { samples: times.length, resting: resting.length,
    boxBefore: range(times.map(t => before.get(t).box)), boxAfter: range(times.map(t => after.get(t).box)),
    blockAtRest: range(resting.map(t => before.get(t).drawn)), towelAtRest: range(resting.map(t => after.get(t).drawn)),
    change: range(change) };
  console.log(entry.id, JSON.stringify(rows[entry.id]));
}
writeFileSync(new URL("towel-contact.json", import.meta.url), JSON.stringify(rows, null, 1) + "\n");
