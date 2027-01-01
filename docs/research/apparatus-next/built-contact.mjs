// Distance in mm between the figure and the wall cable unit and the upright
// bench, at every key, frame and half frame of their two reference clips.
// A negative number means the skin is inside the part. Writes
// built-contact.json. Run from the repository root after the build.
import { readFileSync, writeFileSync } from "node:fs";
import { Line3, Vector3 } from "../../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull } from "../../../scripts/audit/drift.mjs";
import { equipment } from "../../../scripts/audit/equipment.mjs";
import { loadClip, skinReader } from "../../../scripts/audit/geometry.mjs";
import { timeline } from "../../../scripts/audit/scan.mjs";
import { convex, dumbbellIntersection } from "../../../scripts/audit/solids.mjs";

// Pass another folder, such as dist/mock, to measure a scratch compile.
const src = process.argv[2] ?? "dist";
const { motions } = JSON.parse(readFileSync(src + "/motions/manifest.json"));
const round = x => Math.round(x * 100) / 100;
const out = {};

// Walk one clip. `measure` returns { row: value } for the pose it is given.
async function walk(id, measure) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip({ ...entry, glb: src.replace(/^dist\/?/, "") + (src === "dist" ? "" : "/") + entry.glb });
  const skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  const points = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  const samples = timeline(entry), rows = {}, keys = {};
  const extra = { clip, skin, crosses: dumbbellIntersection(clip.mesh, skin), mass: massReader(clip.scene) };
  skin.read();
  for (const [t] of samples) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const at = measure(viewer, points, extra);
    for (const [name, value] of Object.entries(at)) {
      const row = rows[name] ??= [Infinity, -Infinity];
      rows[name] = [Math.min(row[0], value), Math.max(row[1], value)];
    }
    if (entry.phases.some(p => p.t === t)) keys[t] = Object.fromEntries(Object.entries(at).map(([k, v]) => [k, round(v)]));
  }
  for (const name in rows) rows[name] = rows[name].map(round);
  out[id] = { samples: samples.length, rows, keys };
  console.log(id, samples.length, "samples");
  console.table(Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, { least: r[0], most: r[1] }])));
}

// A straight part as its axis and radius.
function rod(mesh) {
  const half = mesh.geometry.parameters.height / 2;
  const line = new Line3(new Vector3(0, -half, 0), new Vector3(0, half, 0)).applyMatrix4(mesh.matrixWorld);
  return { line, radius: mesh.geometry.parameters.radiusTop * mesh.scale.x };
}
const p = new Vector3();
const off = ({ line, radius }, points) => 1000 * (Math.min(...points.map(q => line.closestPointToPoint(q, true, p).distanceTo(q))) - radius);
const solids = (shapes, points) => 1000 * shapes.reduce((least, s) => Math.min(least, s.distance(points, false, least)), Infinity);
const fingers = "(hand|palm|thumb|index|middle|ring|pinky)";

let cable;
await walk("half-kneeling-anti-rotation-cable-row", (viewer, points) => {
  const [line, grip, strapA, strapB, ring] = viewer.accessoryBindings[0].objs;
  if (!cable) {
    const [wall, rail] = viewer.apparatusGroup.children, fixed = [];
    rail.traverse(mesh => { if (mesh.isMesh && mesh.parent.name !== "cable_pulley") fixed.push(mesh); });
    const housing = rail.getObjectByName("cable_pulley"), still = [...fixed, ...wall.children];
    cable = {
      housing, nip: housing.getObjectByName("cable_nip"), still, unit: [...fixed, ...housing.children.filter(m => m.isMesh)].map(convex),
      home: housing.getWorldPosition(new Vector3()), start: still.map(part => part.matrixWorld.clone()),
      hand: points(RegExp("^" + fingers + ".*_R$")), body: points(RegExp("^(?!" + fingers + ".*_R$)")),
    };
  }
  const { housing, nip, still, home, start, hand, body, unit } = cable, wire = rod(line), straps = [strapA, strapB].map(rod);
  // The housing turns about its swivel. Nothing else in the unit may move at all.
  const moved = Math.max(housing.getWorldPosition(new Vector3()).distanceTo(home),
    ...still.map((part, i) => Math.max(...part.matrixWorld.elements.map((e, j) => Math.abs(e - start[i].elements[j])))));
  const exit = nip.getWorldPosition(new Vector3()), aim = new Vector3(0, 0, 1).transformDirection(housing.matrixWorld);
  const [near, far] = [wire.line.start, wire.line.end].sort((a, b) => a.distanceTo(exit) - b.distanceTo(exit));
  return {
    "line from the pulley to the handle ring": 1000 * wire.line.distance(),
    "line end to the pulley exit": 1000 * near.distanceTo(exit),
    "line end to the handle ring": 1000 * far.distanceTo(ring.position),
    "pulley housing off the line's direction (degrees)": aim.angleTo(far.clone().sub(near)) * 180 / Math.PI,
    "rail, carriage, swivel and wall moved": 1000 * moved,
    "holding hand to the grip": off(rod(grip), hand),
    "holding hand to the straps": Math.min(...straps.map(s => off(s, hand))),
    "rest of the body to the grip": off(rod(grip), body),
    "rest of the body to the straps": Math.min(...straps.map(s => off(s, body))),
    "holding hand to the line": off(wire, hand),
    "rest of the body to the line": off(wire, body),
    "whole body to the rail and pulley": solids(unit, [...body, ...hand]),
  };
});

let bench;
await walk("seated-dumbbell-shoulder-press", (viewer, points, { clip, skin, crosses, mass }) => {
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  if (!bench) {
    const meshes = viewer.apparatusGroup.children.map(g => g.children), frame = meshes.flat().map(convex);
    const back = points(/^(spine_thoracic|scapula)/);
    bench = {
      seat: [convex(meshes[0][0])], pad: [convex(meshes[1][1])], frame,
      feet: frame.filter(s => s.bounds.min.y < 0.001).flatMap(({ bounds: { min, max } }) =>
        [min.x, max.x].flatMap(x => [min.z, max.z].map(z => new Vector3(x, 0, z)))),
      hips: points(/^(pelvis|thigh)/), low: points(/^spine_lumbar/), left: back.filter(q => q.x > 0.04), right: back.filter(q => q.x < -0.04),
      head: points(/^head/), arms: points(RegExp("^(forearm|upper_arm|" + fingers.slice(1))), calves: points(/^shin/),
      body: points(/^(head|neck|spine|scapula|clavicle|pelvis|thigh|shin|upper_arm)/),
    };
  }
  const { seat, pad, frame, feet, hips, low, left, right, head, arms, calves, body } = bench;
  const weights = viewer.accessoryBindings[0].objs.map(o => o.children.map(convex)), ends = weights.flatMap(w => w.slice(1));
  const inner = weights.map((w, i) => (i ? Math.max : Math.min)(...w.map(s => s.bounds[i ? "max" : "min"].x)));
  const support = [...feet, ...skin.vertices.filter(v => v.p.y < 0.015).map(v => v.p)];
  const lean = side => { const w = bone("hand_" + side), e = bone("forearm_" + side); return 1000 * Math.hypot(w.x - e.x, w.z - e.z); };
  return {
    "hips to the seat pad": solids(seat, hips),
    "lower back to the back pad": solids(pad, low),
    "left upper back to the back pad": solids(pad, left),
    "right upper back to the back pad": solids(pad, right),
    "head to the back pad": solids(pad, head),
    "arms and hands to the bench": solids(frame, arms),
    "calves to the bench": solids(frame, calves),
    "left sole to the floor": 1000 * skin.groups.foot_L.low,
    "right sole to the floor": 1000 * skin.groups.foot_R.low,
    "weight heads to the head, trunk and upper arms": solids(ends, body),
    "gap between the two weights": 1000 * (inner[0] - inner[1]),
    "wrist off the line above the elbow, left": lean("L"),
    "wrist off the line above the elbow, right": lean("R"),
    "left wrist above the shoulder": 1000 * (bone("hand_L").y - bone("upper_arm_L").y),
    "skin crossing the bench or a weight head (0 is none)": crosses([...frame, ...ends]) === null ? 0 : 1,
    "balance point outside the feet and bench (0 is inside)": outsideHull(support, mass(new Vector3())),
  };
});

writeFileSync(new URL("built-contact.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
