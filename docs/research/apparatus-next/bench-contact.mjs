// Distance in mm from the skin to the bench before and after the hinged look,
// at every key, frame and half frame. A negative number means the skin is
// inside the part. Writes bench-contact.json. Run from the repository root
// after the build, with the 45 degree draft compiled as draft-45.mjs says.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as THREE from "../../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "../../../scripts/audit/equipment.mjs";
import { loadClip, skinReader } from "../../../scripts/audit/geometry.mjs";
import { timeline } from "../../../scripts/audit/scan.mjs";
import { convex, dumbbellIntersection } from "../../../scripts/audit/solids.mjs";
import { benches } from "./benches.mjs";

const load = src => existsSync(src + "/motions/manifest.json") ? JSON.parse(readFileSync(src + "/motions/manifest.json")).motions : [];
const entries = [...load("dist"), ...load("dist/mock").filter(m => m.id.endsWith("-45-draft")).map(m => ({ ...m, glb: "mock/" + m.glb }))]
  .filter(m => ["seat", "backrest"].every(id => m.apparatus?.some(a => a.id === id)));
// name -> [skin, part of the bench]
const probes = { "hips to seat pad": [/^(pelvis|thigh)/, "seat pad"], "upper back to back pad": [/^(spine_thoracic|scapula)/, "back pad"],
  "head to back pad": [/^head/, "back pad"], "hands to bench": [/^(hand|palm|thumb|index|middle|ring|pinky)/, ""],
  "forearms and elbows to bench": [/^(forearm|upper_arm_twist)/, ""], "calves to bench": [/^shin/, ""], "heels and feet to bench": [/foot|^toe/, ""],
  "any skin to the frame under the pads": [/./, "frame"] };
const round = x => Math.round(x * 100) / 100;

// Points at most 10 mm apart along every edge of a weight, in its own space.
function outline(mesh) {
  const { index, attributes: { position } } = mesh.geometry, points = [];
  const at = i => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(i) : i);
  for (let i = 0; i < (index ?? position).count; i += 3) for (const [j, k] of [[0, 1], [1, 2], [2, 0]]) {
    const a = at(i + j), b = at(i + k), n = Math.ceil(a.distanceTo(b) / 0.01);
    for (let s = 0; s < n; s++) points.push(a.clone().lerp(b, s / n));
  }
  return [...new Map(points.map(p => [p.toArray().map(v => v.toFixed(4)).join(), p])).values()];
}

const out = {};
for (const entry of entries) {
  const clip = await loadClip(entry), skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  const crosses = dumbbellIntersection(clip.mesh, skin), samples = timeline(entry), looks = {}, rows = {}, crossing = { before: 0, after: 0 };
  skin.read();
  const points = Object.fromEntries(Object.entries(probes).map(([name, [re]]) => [name, skin.vertices.filter(v => re.test(v.bone)).map(v => v.p)]));
  let weights;
  for (const [t] of samples) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    if (!weights) {
      const held = entry.prop === "barbell" ? viewer.barbellGroup : viewer.accessoryGroup;
      weights = [];
      held.traverse(mesh => { if (mesh.isMesh) weights.push({ mesh, points: outline(mesh) }); });
      const before = benches["bench-welded"](THREE, viewer).group;
      before.updateMatrixWorld(true);
      looks.before = before.children.map(mesh => ({ part: / pad$/.test(mesh.name) ? mesh.name : "frame", shape: convex(mesh) }));
      looks.after = ["seat", "backrest"].flatMap(id => viewer.apparatusGroup.children[entry.apparatus.findIndex(a => a.id === id)].children
        .map((mesh, i) => ({ part: id === "seat" && !i ? "seat pad" : id === "backrest" && i === 1 ? "back pad" : "frame", shape: convex(mesh) })));
    }
    const note = (name, at) => {
      const row = rows[name] ??= { before: [Infinity, -Infinity], after: [Infinity, -Infinity], change: 0 };
      for (const look of ["before", "after"]) row[look] = [Math.min(row[look][0], at[look]), Math.max(row[look][1], at[look])];
      row.change = Math.max(row.change, Math.abs(at.after - at.before));
    };
    const gap = (look, part, points) => 1000 * looks[look].filter(p => !part || p.part === part)
      .reduce((least, p) => Math.min(least, p.shape.distance(points, false, least)), Infinity);
    for (const [name, [, part]] of Object.entries(probes)) note(name, { before: gap("before", part, points[name]), after: gap("after", part, points[name]) });
    const held = weights.flatMap(({ mesh, points }) => points.map(p => p.clone().applyMatrix4(mesh.matrixWorld)));
    note("held weight to bench", { before: gap("before", "", held), after: gap("after", "", held) });
    for (const look of ["before", "after"]) if (crosses(looks[look].map(p => p.shape)) !== null) crossing[look]++;
  }
  for (const row of Object.values(rows)) { row.before = row.before.map(round); row.after = row.after.map(round); row.change = round(row.change); }
  out[entry.id] = { angle: entry.apparatus.find(a => a.id === "backrest").slope_deg, samples: samples.length, crossing, rows };
  console.log(entry.id, samples.length, "samples, crossing", crossing);
  console.table(Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, { before: r.before.join(" to "), after: r.after.join(" to "), change: r.change }])));
}
writeFileSync(new URL("bench-contact.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
