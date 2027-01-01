// Measure every option against the compiled skin and write measurements.json.
// Run from the repository root after the build and draft-clip.mjs. Millimetres.
// Each row gives start, middle and end, then the least and greatest over every
// frame. `crossing` counts frames in which skin cuts any mock part.
import { readFileSync, writeFileSync } from "node:fs";
import * as THREE from "../../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "../../../scripts/audit/equipment.mjs";
import { loadClip, skinReader } from "../../../scripts/audit/geometry.mjs";
import { convex, dumbbellIntersection } from "../../../scripts/audit/solids.mjs";
import { mocks } from "./mocks.mjs";

const manifest = src => JSON.parse(readFileSync(src + "/motions/manifest.json")).motions;
const entries = new Map([...manifest("dist"), ...manifest("dist/mock").map(m => ({ ...m, glb: "mock/" + m.glb }))].map(m => [m.id, m]));
const mm = x => Math.round(x * 10000) / 10;
const bones = re => v => re.test(v.bone);
const not = re => v => !re.test(v.bone);
const near = (shape, points, within) => points.filter(p => shape.distance([p], false, within) < within);
const spread = (points, axis) => points.length ? Math.max(...points.map(p => p.dot(axis))) - Math.min(...points.map(p => p.dot(axis))) : 0;
const ends = [0, 0.5, 1];

// probes: name -> [skin filter, mock part name]
const back = { "upper back to back pad": [bones(/^spine_thoracic|^scapula/), "back pad"],
  "pelvis to seat pad": [bones(/^pelvis|^thigh/), "seat pad"], "head to back pad": [bones(/^head/), "back pad"],
  "arms to any part": [bones(/arm|hand|palm|thumb|index|middle|ring|pinky/), ""], "feet to any part": [bones(/foot|^toe/), ""] };
const pull = { "holding hand to grip": [bones(/^(hand|palm|thumb|index|middle|ring|pinky).*_R/), "handle grip"],
  "cable to body": [not(/^(hand|palm|thumb|index|middle|ring|pinky|wrist).*_R/), "cable"], "tower to body": [() => true, "tower"] };
const under = { "right leg to bolster": [bones(/^(thigh|shin|patella).*_R/), "bolster"] };
const sole = { "heel to wedge": [bones(/^hindfoot/), "wedge"], "ball and toes to wedge": [bones(/^forefoot|^toe/), "wedge"], "midfoot to wedge": [bones(/^midfoot/), "wedge"] };
const trunk = /^spine|^scapula|^clavicle/;
const hip = part => ({ ["hip and thigh to " + part]: [bones(/^thigh|^pelvis/), part], ["waist and ribs to " + part]: [bones(trunk), part] });
const plan = [
  ["bench existing parts at 30", "incline-dumbbell-press-draft", null, back, [0, 1.8, 3.4]],
  ["bench hinged", "incline-dumbbell-press-draft", "bench-hinged", back, [0, 1.8, 3.4]],
  ["bench tilted seat", "incline-dumbbell-press-knees-up-draft", "bench-tilted-seat", back, [0, 1.8, 3.4]],
  ...["column", "station", "wall"].map(o => ["cable " + o, "half-kneeling-anti-rotation-row", "cable-" + o, pull, [0, 2, 4]]),
  ["bolster block now", "short-arc-knee-extension", null, { "right leg to bolster": [under["right leg to bolster"][0], ""] }, [0, 2, 6]],
  ...["round", "half", "wedge"].map(o => ["bolster " + o, "short-arc-knee-extension", "bolster-" + o, under, [0, 2, 6]]),
  ["wedge board now", "slant-board-squat", null, { "heel to wedge": [sole["heel to wedge"][0], ""], "ball and toes to wedge": [sole["ball and toes to wedge"][0], ""], "midfoot to wedge": [sole["midfoot to wedge"][0], ""] }, [0, 2.2, 4.4]],
  ["wedge pair", "slant-board-squat", "wedge-pair", sole, [0, 2.2, 4.4]],
  ["wedge heel only", "slant-board-squat", "wedge-heel", sole, [0, 2.2, 4.4]],
  ["head block now", "prone-y-raise", null, { "head to support": [bones(/^head/), ""] }, [0, 0.5, 1]],
  ["head towel", "prone-y-raise", "head-towel", { "head to support": [bones(/^head/), ""] }, [0, 0.5, 1]],
  ["side head blocks now", "side-lying-clamshell", null, { "head to support": [bones(/^head/), ""] }, [0, 0.5, 1]],
  ["side head pillow", "side-lying-clamshell", "head-pillow", { "head to support": [bones(/^head/), ""] }, [0, 0.5, 1]],
  ["chair thigh pad now", "incline-roman-chair-side-bend", null, hip("thigh pad"), [0, 1.7, 3.8]],
  ["chair separate hip pad", "incline-roman-chair-side-bend", "hip-separate", hip("hip pad"), [0, 1.7, 3.8]],
  ["chair long pad", "incline-roman-chair-side-bend", "hip-long", hip("long pad"), [0, 1.7, 3.8]],
];

const wanted = process.argv[2], out = {};
for (const [name, id, mock, probes, times] of plan) {
  if (wanted && !name.includes(wanted)) continue;
  const entry = entries.get(id), clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const viewer = equipment(entry, clip), crosses = dumbbellIntersection(clip.mesh, skin);
  const moving = mock?.startsWith("cable"), frames = Math.round(entry.duration_s * entry.fps);
  const keys = times[2] === 1 ? times.map(x => x * entry.duration_s) : times;
  const grid = moving || entry.duration_s < 5 ? 1 : 2;
  const samples = [...new Set([...keys, ...Array.from({ length: Math.floor(frames / grid) + 1 }, (_, i) => i * grid / entry.fps)])].sort((a, b) => a - b);
  const rows = {}, hits = new Set();
  let crossed = 0, parts;
  const note = (key, t, value) => {
    const r = rows[key] ??= { at: [], least: Infinity, most: -Infinity };
    if (keys.includes(t)) r.at.push(mm(value));
    r.least = Math.min(r.least, mm(value));
    r.most = Math.max(r.most, mm(value));
  };
  for (const t of samples) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    if (!parts || moving) {
      let meshes = [];
      if (mock) {
        const made = mocks[mock](THREE, viewer);
        made.group.updateMatrixWorld(true);
        meshes = made.group.children.map(m => [m.name, m]);
        if (moving) { note("span from grip to pulley", t, made.span); note("stack rise", t, mock === "cable-wall" ? 0 : made.rise); }
      } else viewer.apparatusGroup.children.forEach((g, i) => {
        const part = entry.apparatus[i].id;
        const label = { seat: "seat pad", backrest: "back pad", thigh_pad: "thigh pad" }[part] ?? part;
        g.children.forEach((m, j) => meshes.push([["seat pad", "back pad", "thigh pad"].includes(label) && (label === "seat pad" ? j : j !== 1) ? "frame" : label, m]));
      });
      parts = meshes.map(([part, m]) => ({ part, shape: convex(m) }));
    }
    for (const [key, [filter, part]] of Object.entries(probes)) {
      const points = skin.vertices.filter(filter).map(v => v.p), chosen = parts.filter(p => !part || p.part === part);
      note(key, t, chosen.reduce((least, p) => Math.min(least, p.shape.distance(points, false, least)), Infinity));
      if (/bolster|hip and thigh/.test(key)) {
        const axis = /bolster/.test(key) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(-Math.cos(35 * Math.PI / 180), Math.sin(35 * Math.PI / 180), 0);
        note(key + ": length of contact within 6 mm", t, spread(chosen.flatMap(p => near(p.shape, points, 0.006)), axis));
      }
    }
    // The hand wraps the grip, so leave the handle out of the crossing count.
    const solid = parts.filter(p => !/^handle|^cable$/.test(p.part));
    const hit = crosses(solid.map(p => p.shape));
    if (hit !== null) { crossed++; hits.add(solid[hit].part); }
  }
  out[name] = { clip: id, times: keys.map(t => +t.toFixed(2)), samples: samples.length, crossing: crossed, hits: [...hits], rows };
  console.log(name, "| crossing", crossed + "/" + samples.length, [...hits].join());
  for (const [k, r] of Object.entries(rows)) console.log("   ", k, r.at.join(" / "), "| least", r.least, "most", r.most);
}
if (!wanted) writeFileSync(new URL("measurements.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
