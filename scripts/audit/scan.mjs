import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { propReader } from "./equipment.mjs";
import { palmReader } from "./palms.mjs";
import { inventory } from "./inventory.mjs";

export function timeline(entry) {
  const n = 2 * Math.round(entry.duration_s * entry.fps);
  const times = new Map(entry.phases.map(p => [p.t, null]));
  for (let i = 0; i <= n; ++i) times.set(i === n ? entry.duration_s : i/(2*entry.fps), i);
  return [...times].sort(([a],[b]) => a-b);
}

// Unit for distances is mm. A body overlap is a count, a velocity
// discontinuity is in mm/s. These are review thresholds, not ROM limits.
export const limits = {
  floor: 4, hover: 30, support: 20, palm: 8, slide: 25, jump: 100, velocity: 2000,
  seam: 20, body: 8, box: 12, equipmentFloor: 5, surface: 20,
  grip: 12, axial: 25, barTravel: 25, strap: 50, shaft: 5, attachment: 30, ball: 30,
};

function motionReader(vertices, fps) {
  const start = vertices.map(v => v.p.clone()), prev = start.map(p => p.clone());
  const velocity = start.map(p => p.clone()), step = new Vector3();
  return (frame, end, record) => {
    let travel = 0, change = 0, seam = 0, fast, jerk, wrap;
    for (const { i, p, bone } of vertices) {
      if (!frame) start[i].copy(p);
      if (end) {
        const d = p.distanceToSquared(start[i]);
        if (d > seam) { seam = d; wrap = bone; }
      }
      step.subVectors(p, prev[i]);
      const dist = step.lengthSq();
      if (dist > travel) { travel = dist; fast = bone; }
      const delta = step.distanceToSquared(velocity[i]);
      if (delta > change) { change = delta; jerk = bone; }
      velocity[i].copy(step);
      prev[i].copy(p);
    }
    if (frame) record("jump", "skin", Math.sqrt(travel), fast);
    if (frame > 1) record("velocity", "skin", Math.sqrt(change)*2*fps, jerk);
    if (end) record("seam", "skin", Math.sqrt(seam), wrap);
  };
}

// Follow the SAME vertices throughout a plant. Require at least three
// continuously grounded points, including the least displaced (pivot).
export function sliding(group, t, active) {
  if (!active) { group.patch = null; return; }
  const touching = p => Math.abs(p.y) <= 0.006;
  if (group.patch) group.patch = group.patch.filter(({p}) => touching(p));
  if (!group.patch || group.patch.length < 3) {
    group.since = t;
    group.patch = group.points.filter(touching).map(p => ({ p, x: p.x, z: p.z }));
    return;
  }
  if (t - group.since < 0.15) return;
  let distance = Infinity;
  for (const {p, x, z} of group.patch) distance = Math.min(distance, (p.x-x)**2 + (p.z-z)**2);
  return Math.sqrt(distance);
}

export function measurements(id) {
  const peaks = {}, events = [], active = new Map();
  let previous;
  function at(t, phaseIndex) {
    for (const [key, event] of active) if (event.end !== previous) active.delete(key);
    previous = t;
    return (kind, name, value, landmark = name, details) => {
      const key = kind + ":" + name;
      const amount = kind === "body" ? value : value*1000;
      if (!Number.isFinite(amount)) throw Error(id + ": invalid " + key);
      if (!peaks[key] || amount > peaks[key].value)
        peaks[key] = { kind, name, value: amount, t, landmark, ...details, phaseIndex };
      if (amount <= limits[kind]) return;
      let event = active.get(key);
      if (!event) {
        event = { kind, name, start: t, value: -Infinity };
        events.push(event);
        active.set(key, event);
      }
      event.end = t;
      if (amount > event.value) Object.assign(event, { value: amount, t, landmark, ...details, phaseIndex });
    };
  }
  function result() {
    return { peaks, events: events.filter(e => e.kind !== "palm" || e.end - e.start >= 0.25) };
  }
  return { at, result };
}

export async function scan(entry, phases, source = { ...entry, keyframes: entry.phases }) {
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const palms = palmReader(source, phases, skin.vertices);
  const props = propReader(entry, clip, skin);
  const motion = motionReader(skin.vertices, entry.fps);
  const samples = timeline(entry);
  const readings = measurements(entry.id), trace = [];
  const pairs = [];
  for (const source of ["hand_L", "hand_R"])
    for (const target of ["foot_L", "foot_R", "shin_L", "shin_R", "head", "trunk"])
      pairs.push([source, target]);
  pairs.push(["foot_L", "foot_R"], ["foot_R", "foot_L"]);
  let phaseIndex = 0;
  const heel = {};
  for (const side of ["L", "R"])
    heel["heel_"+side] = skin.vertices.filter(v => v.bone === "hindfoot_"+side);
  for (const [t, frame] of samples) {
    while (phases[phaseIndex+1]?.start <= t) phaseIndex++;
    const phase = phases[phaseIndex];
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const record = readings.at(t, phaseIndex);
    if (frame !== null) motion(frame, entry.loop && t === entry.duration_s, record);
    const row = [t];
    let low = Infinity, bottom;
    for (const group of skin.parts) {
      row.push(group.low*1000);
      if (group.low < low) { low = group.low; bottom = group.bottom; }
      record("floor", group.name, -group.low, group.bottom.bone);
      const planted = phase.floor.includes(group.name);
      if (planted) record("support", group.name, group.low, group.bottom.bone);
      const slide = sliding(group, t, planted);
      if (slide !== undefined) record("slide", group.name, slide, group.name, { since: group.since });
    }
    for (const name of phase.floor) {
      if (heel[name]) record("support", name, Math.min(...heel[name].map(v => v.p.y)));
    }
    if (entry.ground_contact === "floor" || phase.floor.length || (!entry.apparatus?.length && !phase.surfaces.length)) record("hover", "whole", low, bottom.bone);
    palms.sample(phaseIndex, row, record);
    trace.push(row);
    for (const [a,b] of pairs) {
      const count = insideCount(skin.groups[a], skin.groups[b]);
      record("body", a + "/" + b, count);
    }
    props?.sample(phase, record);
  }
  return { id: entry.id, phases, ...readings.result(), checked: [...palms.checked, ...(props?.checked ?? [])],
    unknown: [...(props?.unknown ?? [])], columns: ["s", ...skin.parts.map(g => g.name), ...palms.columns], trace };
}

let entries;
export function scanMotion(id) {
  entries ??= JSON.parse(readFileSync("dist/motions/manifest.json")).motions;
  const source = JSON.parse(readFileSync("motions/" + id + ".json"));
  return scan(entries.find(m => m.id === id), inventory(source), source);
}

if (process.argv[1] === import.meta.filename) {
  for (const id of process.argv.slice(2)) {
    const row = await scanMotion(id);
    row.sha256 = createHash("sha256").update(readFileSync("dist/motions/" + id + ".glb")).digest("hex");
    writeFileSync("dist/audit/" + id + ".json", JSON.stringify(row,
      (_, value) => typeof value === "number" ? +value.toFixed(6) : value));
    console.log(id, row.trace.length, row.events.length);
  }
}
