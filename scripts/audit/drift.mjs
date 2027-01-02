// Find contact faults that scan.mjs cannot see: slip on equipment and on
// contacts whose skin changes, a body balanced on nothing, a still body part
// hanging just off the floor, and short pops in the figure or its gear.
// Distances are mm. Every class is a lead to look at, never a verdict.
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { caneTips, exemption, loadReader, softSupports, untensioned } from "./balance.mjs";
import { boxDistance, equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { inventory } from "./inventory.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";

export const limits = {
  slip: 10,      // least-moving skin on a declared contact, net travel
  turn: 30,      // mean of the touching skin while the slip stays small
  skate: 20,     // the same as slip, for floor contact nobody declared
  gap: 8,        // declared contact away from its floor or equipment
  sink: 8,       // declared contact inside its equipment
  balance: 40,   // centre of mass outside everything that touches
  rest: 12,      // still pelvis, trunk or head just above the floor
  pop: 8,        // skin leaves its own path for one or two samples
  gearPop: 8,    // the same for rendered equipment
  span: 10,      // distance between two hands on one rigid object
  hold: 12,      // club handle or sandbag away from the skin that carries it
};
const TOUCH = 0.006, NEAR = 0.015;
const softName = "ball, roller, dome, platform or sloped pad";

// Add up the movement of the skin that is touching at both ends of each step.
// A rolling or pivoting contact always has some skin standing still, so it
// reads zero even as the patch turns over. A slide moves every touching point.
export function slipReader(points, distance) {
  const last = points.map(() => new Vector3()), step = new Vector3();
  let touching, slip, mean;
  return {
    reset() { touching = undefined; },
    read() {
      const d = points.map(distance);
      const low = Math.min(...d), now = d.map(x => x <= Math.max(low, 0) + TOUCH);
      if (!touching) {
        slip = new Vector3();
        mean = new Vector3();
      } else {
        let least = Infinity, count = 0;
        const move = new Vector3(), sum = new Vector3();
        for (let i = 0; i < points.length; i++) {
          if (!now[i] || !touching[i]) continue;
          step.subVectors(points[i], last[i]);
          sum.add(step);
          count++;
          if (step.lengthSq() < least) { least = step.lengthSq(); move.copy(step); }
        }
        slip.add(move);
        if (count) mean.addScaledVector(sum, 1/count);
      }
      touching = now;
      points.forEach((p, i) => last[i].copy(p));
      return { low, slip: slip.length(), mean: mean.length() };
    },
  };
}

// Distance of p from the named contact surface, in world metres.
export function surfaceDistance(item, meshes) {
  const [cx, cy, base] = item.position_m ?? [0, 0, 0], size = item.size_m;
  const yaw = (item.yaw_deg ?? 0)*Math.PI/180, c = Math.cos(yaw), s = Math.sin(yaw);
  const q = new Vector3();
  const local = p => {
    const x = p.x-cx, z = p.z+cy;
    return q.set(x*c - z*s, p.y-base, x*s + z*c);
  };
  if (!size) return;
  const [w, d, h] = size;
  if (["bench", "box", "yoga_block", "wall"].includes(item.kind)) {
    const box = new Box3(new Vector3(-w/2, 0, -d/2), new Vector3(w/2, h, d/2));
    return p => boxDistance(local(p), box);
  }
  if (item.kind === "pole") return p => {
    local(p);
    const r = Math.hypot(q.x, q.z) - w/2, over = q.y-h;
    return r > 0 && over > 0 ? Math.hypot(r, over) : Math.max(r, over);
  };
  if (item.kind === "bar") return p => {
    local(p);
    return Math.hypot(q.y, q.z, Math.max(0, Math.abs(q.x)-w/2)) - d/2;
  };
  // The sloped wedge carries a separate tread on top.
  if (item.kind === "slant_board" && meshes?.length) {
    const shapes = meshes.map(convex);
    return p => Math.min(...shapes.map(shape => shape.distance([p])));
  }
}

// Winter's segment masses and centres, from joint positions. Trunk includes
// the pelvis and runs from mid-hip to mid-shoulder.
const segments = ["L", "R"].flatMap(s => [
  ["upper_arm_"+s, "forearm_"+s, 0.436, 0.028], ["forearm_"+s, "hand_"+s, 0.43, 0.016],
  ["hand_"+s, "middle_01_"+s, 0.8, 0.006], ["thigh_"+s, "shin_"+s, 0.433, 0.1],
  ["shin_"+s, "hindfoot_"+s, 0.433, 0.0465], ["hindfoot_"+s, "forefoot_"+s, 0.5, 0.0145],
]);
export function massReader(scene) {
  const joint = Object.fromEntries([...new Set(segments.flatMap(s => s.slice(0, 2)).concat("neck_upper", "head"))]
    .map(name => [name, { bone: scene.getObjectByName(name), p: new Vector3() }]));
  return out => {
    for (const { bone, p } of Object.values(joint)) bone.getWorldPosition(p);
    out.set(0, 0, 0);
    for (const [a, b, at, mass] of segments)
      out.addScaledVector(joint[a].p, mass*(1-at)).addScaledVector(joint[b].p, mass*at);
    for (const name of ["thigh_L", "thigh_R", "upper_arm_L", "upper_arm_R"])
      out.addScaledVector(joint[name].p, 0.497/4);
    // The head joint is at the base of the skull. Go one neck length past it.
    out.addScaledVector(joint.head.p, 0.081*1.7).addScaledVector(joint.neck_upper.p, -0.081*0.7);
    return out;
  };
}

// Horizontal distance from p to the convex hull of the touching skin.
export function outsideHull(points, p) {
  const s = points.map(v => [v.x, v.z]).sort((a, b) => a[0]-b[0] || a[1]-b[1]);
  if (!s.length) return Infinity;
  const cross = (a, b, c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
  const half = list => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && cross(out.at(-2), out.at(-1), q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  const hull = s.length < 3 ? s : [...half(s), ...half(s.toReversed())];
  let inside = hull.length > 2, best = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i+1) % hull.length], q = [p.x, p.z];
    if (cross(a, b, q) < 0) inside = false;
    const dx = b[0]-a[0], dz = b[1]-a[1], len = dx*dx + dz*dz;
    const t = len ? Math.min(1, Math.max(0, ((q[0]-a[0])*dx + (q[1]-a[1])*dz)/len)) : 0;
    best = Math.min(best, Math.hypot(a[0]+t*dx-q[0], a[1]+t*dz-q[1]));
  }
  return inside ? 0 : best;
}

// The skin that touches the floor or a flat top, then a wall, pole or bar.
// With nothing below it the body hangs, and need not be over its hands.
export function supportSkin(points, tops, props) {
  const base = points.filter(p => p.y < NEAR || tops.some(d => d(p) < NEAR));
  const lean = base.length ? points.filter(p => props.some(d => d(p) < NEAR)) : [];
  return { base: base.concat(lean), lean: lean.length > 0 };
}

// How far each pose strays from the line between its neighbours, against what
// is usual within half a second of it. A fast swing is unusual for many samples in a
// row, so it raises its own baseline. A pop is unusual for only one or two.
// Across a loop, the neighbours of both ends wrap around.
export function pops(frames, loop) {
  const n = frames.length, out = [];
  if (n < 5) return out;
  const last = n-1, size = frames[0].length/3;
  const bend = Array.from({ length: n }, () => ({ value: 0 }));
  for (let k = loop ? 0 : 1; k < last; k++) {
    const a = frames[k ? k-1 : last-1], b = frames[k], c = frames[k+1];
    let most = 0, at = 0;
    for (let i = 0; i < size; i++) {
      let d = 0;
      for (let j = 3*i; j < 3*i+3; j++) d += (b[j] - (a[j]+c[j])/2)**2;
      if (d > most) { most = d; at = i; }
    }
    bend[k] = { value: Math.sqrt(most), at };
  }
  for (let k = loop ? 0 : 1; k < last; k++) {
    const near = [];
    for (let j = -12; j <= 12; j++) {
      if (Math.abs(j) < 3) continue;
      const i = loop ? (k+j+2*last) % last : k+j;
      if (i > 0 && i < last) near.push(bend[i].value);
    }
    // Half frames are interpolated and nearly straight. Compare with the
    // larger half of the neighbours, which are the baked frames.
    near.sort((a, b) => a-b);
    const usual = near[Math.floor(near.length*0.75)] ?? 0;
    if (bend[k].value > 4*usual) out.push({ k, value: bend[k].value, at: bend[k].at, usual });
  }
  return out;
}

const flats = new Set(["bench", "box", "yoga_block"]);
const leans = new Set(["wall", "pole", "bar"]);

// One reading per pose: the mass of the body and what it carries, and the skin
// that holds it up. Call mass() after the props are up to date.
export function balanceReader(entry, clip, skin, gear) {
  // The viewer builds its props on the first update.
  if (gear) gear.updateProps();
  const body = massReader(clip.scene), loads = loadReader(entry, gear), soft = gear && softSupports(entry, gear);
  const tops = (entry.apparatus ?? []).filter(a => flats.has(a.kind) && a.size_m).map(a => surfaceDistance(a));
  const props = (entry.apparatus ?? []).filter(a => leans.has(a.kind) && a.size_m).map(a => surfaceDistance(a));
  const discs = gear ? gear.accessoryBindings.filter(b => b.spec.kind === "slider").flatMap(b => b.objs) : [];
  const com = new Vector3(), bare = new Vector3(), points = skin.vertices.map(v => v.p);
  return {
    tops, loads, com, bare,
    mass() {
      bare.copy(body(com));
      return loads.add(com, NEAR);
    },
    // `rests` names what the base needed beyond the floor and flat tops.
    support() {
      const plates = discs.map(convex).map(disc => p => disc.distance([p], false, NEAR));
      const shapes = soft ? soft.read(NEAR) : [];
      const { base, lean } = supportSkin(points, [...tops, ...plates, ...shapes], props);
      if (!base.length) return { base, rests: [] };
      const tips = caneTips(gear, NEAR), rests = ["floor"];
      if (lean) rests.push("wall, pole or bar");
      if (tips.length) rests.push("cane");
      if (shapes.length && points.some(p => shapes.some(d => d(p) < NEAR))) rests.push(softName);
      return { base: base.concat(tips), rests };
    },
  };
}

// Every key, frame and half frame of a built clip, moving or not. `off` is how
// far the mass with its loads is outside the support, `body` the same without
// the loads, both in mm.
export async function* balancePoses(entry) {
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const gear = (entry.apparatus?.length || entry.accessories?.length || entry.prop !== "none") && equipment(entry, clip);
  const reader = balanceReader(entry, clip, skin, gear);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    if (gear) {
      gear.updateProps();
      gear.propGroup.updateMatrixWorld(true);
    }
    const kg = reader.mass(), { base, rests } = reader.support();
    yield { t, kg, rests, base, com: reader.com, bare: reader.bare, skin, scene: clip.scene,
      off: outsideHull(base, reader.com)*1000, body: outsideHull(base, reader.bare)*1000 };
  }
}

export async function drift(entry, source, change) {
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const phases = inventory(source), events = [], checked = new Set(), unknown = new Set();
  const active = new Map();
  let t, previous;
  function record(kind, name, metres, more = {}) {
    checked.add(kind);
    const value = metres*1000, key = kind + ":" + name;
    if (!Number.isFinite(value)) throw Error(entry.id + ": invalid " + key);
    if (value <= limits[kind]) return;
    let e = active.get(key);
    if (!e || e.end !== previous) {
      e = { kind, name, start: t, value: -Infinity };
      events.push(e);
      active.set(key, e);
    }
    e.end = t;
    if (value > e.value) Object.assign(e, { value, t, ...more });
  }

  const gear = (entry.apparatus?.length || entry.accessories?.length || entry.prop !== "none") && equipment(entry, clip);
  // The viewer builds its props on the first update.
  if (gear) gear.updateProps();
  const items = new Map((entry.apparatus ?? []).map((item, i) => {
    const meshes = [];
    gear.propGroup.updateMatrixWorld(true);
    gear.apparatusGroup.children[i]?.traverse(m => { if (m.isMesh) meshes.push(m); });
    return [item.id, { item, meshes }];
  }));
  const contacts = new Map();
  const floorPart = name => name.startsWith("heel_") ?
    skin.vertices.filter(v => v.bone === "hindfoot_" + name.at(-1)).map(v => v.p) : skin.groups[name].points;
  function contact(key, points, distance, flat) {
    if (!contacts.has(key)) contacts.set(key, { ...slipReader(points, distance), flat, on: false });
    return contacts.get(key);
  }
  const reader = balanceReader(entry, clip, skin, gear), { tops, loads, com, bare } = reader;
  const lastCom = new Vector3(), velocity = new Vector3(), sway = new Vector3();
  const exempt = exemption(entry), rests = new Set();
  let wasCalm = false, carried = 0;
  // A knee pinned to the floor may be drawn on a pad. Measure to the pad.
  const height = tops.length ? p => Math.min(p.y, ...tops.map(d => d(p))) : p => p.y;
  // The ribs, not the waist, which hangs clear of the floor when sitting.
  const still = new Map([["sit_bones", v => v.group.name === "sit_bones"],
    ["ribs", v => /^(spine_thoracic|scapula)/.test(v.bone)], ["head", v => v.bone === "head"],
  ].map(([name, own]) => [name, { since: 0, points: skin.vertices.filter(own).map(v => v.p) }]));
  const spans = entry.accessories?.filter(a => ["both_hands", "between_hands"].includes(a.attach) &&
    (a.kind === "kettlebell" || a.attach === "between_hands" && /ball|block/.test(a.kind))) ?? [];
  let span;
  const frames = [], gearFrames = [], grid = [], gearNames = [];
  const corner = new Vector3();
  // A pop moves a whole limb. Every fourth vertex keeps long clips in memory.
  const sparse = skin.vertices.filter((_, i) => i % 4 === 0);

  let phaseIndex = 0;
  for (const [time, frame] of timeline(entry)) {
    t = time;
    while (phases[phaseIndex+1]?.start <= t) phaseIndex++;
    const phase = phases[phaseIndex];
    clip.action.time = t;
    clip.mixer.update(0);
    change?.(clip, t);
    clip.scene.updateMatrixWorld(true);
    skin.read();

    const wanted = new Set();
    function follow(key, points, distance, kind, more) {
      wanted.add(key);
      const c = contact(key, points, distance);
      if (!c.on) { c.reset(); c.on = true; c.since = t; }
      const { low, slip, mean } = c.read();
      record(kind, key, slip, { since: c.since, ...more });
      if (kind === "slip" && slip*1000 <= limits.slip) record("turn", key, mean, { since: c.since, ...more });
      return low;
    }
    for (const name of phase.floor) {
      const low = follow(name + "/floor", floorPart(name), height, "slip");
      record("gap", name + "/floor", low);
    }
    for (const pin of phase.surfaces) {
      const key = pin.effector + "/" + pin.surface, { item, meshes } = items.get(pin.surface);
      const distance = surfaceDistance(item, meshes);
      if (!distance) { unknown.add(key); continue; }
      // No offset on a wall means the hand may glide. An offset that
      // changes between keys is an authored slide.
      const glides = !pin.offset_m && item.kind === "wall" || phase.reconfigured.some(k => k.startsWith(key + "/"));
      const points = floorPart(pin.effector);
      const low = glides ? Math.min(...points.map(distance)) : follow(key, points, distance, "slip", { contact: pin.contact });
      record("gap", key, low);
      // Fingers wrap a thin pole or bar, so their skin sits inside its radius.
      if (pin.contact !== "grip") record("sink", key, -low);
    }
    for (const group of skin.parts) {
      const key = group.name + "/floor";
      if (phase.floor.some(n => n.replace("heel", "foot") === group.name) || Math.abs(group.low) > TOUCH) continue;
      follow("free " + key, group.points, height, "skate");
    }
    for (const [key, c] of contacts) if (!wanted.has(key)) c.on = false;

    if (frame === null) { previous = t; continue; }
    const dt = 1/(2*entry.fps);

    // Support has to lie under the mass unless the body is moving. The mass
    // is the body and every weight it carries.
    if (gear) {
      gear.updateProps();
      gear.propGroup.updateMatrixWorld(true);
    }
    const kg = reader.mass();
    if (frame) sway.subVectors(com, lastCom).divideScalar(dt);
    const calm = frame > 1 && sway.length() < 0.12 && sway.distanceTo(velocity)/dt < 1;
    velocity.copy(sway);
    lastCom.copy(com);
    if (!exempt && calm) {
      wasCalm = true;
      const { base, rests: now } = reader.support();
      if (base.length) {
        for (const name of now) rests.add(name);
        carried = Math.max(carried, kg);
        record("balance", kg ? "body and load" : "body", outsideHull(base, com), { body: outsideHull(base, bare)*1000, kg });
      }
    }
    // A part that is meant to lie down and stops just short.
    for (const [name, state] of still) {
      const point = state.points.reduce((a, b) => b.y < a.y ? b : a);
      if (!state.p || state.p.distanceTo(point) > 0.01) { state.p = point.clone(); state.since = t; }
      if (t - state.since < 0.5 || point.y > 0.08) continue;
      if (!tops.some(d => state.points.some(p => d(p) < 0.015))) record("rest", name, point.y, { since: state.since });
    }

    grid.push(t);
    const pose = new Float32Array(sparse.length*3);
    sparse.forEach(({ p }, i) => p.toArray(pose, 3*i));
    frames.push(pose);
    if (gear) {
      if (spans.length) {
        const now = gear.getHandBasis("L").palmCenter.distanceTo(gear.getHandBasis("R").palmCenter);
        span ??= now;
        record("span", spans[0].kind, Math.abs(now-span));
      }
      // Neither has a distance check in equipment.mjs.
      for (const { spec, objs } of gear.accessoryBindings) for (const [i, obj] of objs.entries()) {
        if (spec.kind === "indian_club") {
          const side = spec.attach === "both_hands" ? "LR"[i] : spec.attach.at(-1);
          const near = convex(obj.children[1]).distance(skin.groups["hand_"+side].points);
          record("hold", "club/hand_" + side, Math.max(0, near));
        } else if (spec.kind === "sandbag") {
          // Measure to the faces. The bag only has vertices at its corners, which overhang the thigh.
          record("hold", "sandbag/hip", Math.max(0, convex(obj.children[0]).distance(skin.groups.sit_bones.points)));
        }
      }
      // Corners of each rigid mesh. Bands deform and keep their own checks.
      const row = [];
      gearNames.length = 0;
      const visit = (obj, label) => obj?.traverse(mesh => {
        if (!mesh.isMesh) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const { min, max } = mesh.geometry.boundingBox;
        for (const end of [min, max]) {
          corner.copy(end).applyMatrix4(mesh.matrixWorld).toArray(row, row.length);
          gearNames.push(label);
        }
      });
      entry.apparatus?.forEach((a, i) => visit(gear.apparatusGroup.children[i], a.id));
      for (const { spec, objs } of gear.accessoryBindings)
        if (!/band/.test(spec.kind)) for (const obj of objs) visit(obj, spec.kind);
      if (entry.prop === "barbell") visit(gear.barbellGroup, "barbell");
      if (entry.prop === "landmine") visit(gear.landmine.arm, "landmine");
      if (entry.prop === "trx") for (const s of ["L", "R"]) visit(gear["trxHandle" + s], "handle_" + s);
      gearFrames.push(row);
    }
    previous = t;
  }

  for (const [kind, rows, label] of [["pop", frames, i => sparse[i].bone], ["gearPop", gearFrames, i => gearNames[i]]]) {
    if (!rows.length || !rows[0].length) continue;
    checked.add(kind);
    for (const { k, value, at, usual } of pops(rows, entry.loop)) {
      if (value*1000 <= limits[kind]) continue;
      events.push({ kind, name: label(at), start: grid[k], end: grid[k], t: grid[k], value: value*1000,
        usual: usual*1000, between: k % 2 === 1, seam: k === 0 });
    }
  }
  // Exempt clips are held up by something the scan cannot size. Unknown ones
  // gave it no pose to judge. A clip with a high bar and nothing under it hangs.
  const hangs = entry.apparatus?.some(a => a.kind === "bar");
  const balance = checked.has("balance") ? "checked" : exempt ? "exempt: " + exempt :
    !wasCalm ? "unknown: never still" : hangs ? "exempt: hangs from a bar" : "unknown: in the air whenever still";
  return { id: entry.id, samples: timeline(entry).length, checked: [...checked], unknown: [...unknown], balance,
    // What the reading rests on, what it carries and what it leaves out. Only
    // the floor and flat tops surely carry weight, so a pass that needs a
    // wall, pole, bar, ball or roller is weaker evidence.
    ...(checked.has("balance") && { rests: [...rests], ...(carried && { carries: { kg: carried, kinds: loads.kinds } }),
      ...(untensioned(entry) && { caveat: "band pull not counted" }) }),
    events: events.filter(e => !["balance", "rest"].includes(e.kind) || e.end-e.start >= 0.25 || e.end === entry.duration_s) };
}

// One scan, split over a few processes. AUDIT_JOBS matches run.mjs.
if (process.argv[1] === import.meta.filename) {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const worker = process.argv[2] === "--worker";
  const ids = process.argv.slice(worker ? 3 : 2);
  for (const id of ids) if (!motions.some(m => m.id === id)) throw Error("Unknown motion " + id);
  const entries = motions.filter(m => !ids.length || ids.includes(m.id));
  if (worker) {
    for (const entry of entries) {
      const r = await drift(entry, JSON.parse(readFileSync("motions/" + entry.id + ".json")));
      console.log(JSON.stringify(r, (k, v) => typeof v === "number" ? +v.toFixed(["value", "usual", "body"].includes(k) ? 1 : 4) : v));
    }
  } else {
    const jobs = Math.min(Number(process.env.AUDIT_JOBS ?? 2), entries.length);
    if (!Number.isInteger(jobs) || jobs < 1 || jobs > 4) throw Error("Set AUDIT_JOBS to 1 through 4");
    // Longest first, each to the emptiest worker.
    const loads = Array.from({ length: jobs }, () => ({ poses: 0, ids: [] }));
    for (const m of entries.toSorted((a, b) => b.duration_s*b.fps - a.duration_s*a.fps)) {
      const least = loads.reduce((a, b) => b.poses < a.poses ? b : a);
      least.poses += m.duration_s*m.fps;
      least.ids.push(m.id);
    }
    const results = (await Promise.all(loads.map(async l => {
      const { stdout } = await promisify(execFile)(process.execPath,
        [import.meta.filename, "--worker", ...l.ids], { maxBuffer: 2**28 });
      return stdout.trim().split("\n").map(line => JSON.parse(line));
    }))).flat().sort((a, b) => a.id.localeCompare(b.id, "en"));
    mkdirSync("dist/audit", { recursive: true });
    writeFileSync("dist/audit/drift.json", "[\n" + results.map(r => JSON.stringify(r)).join(",\n") + "\n]\n");
    for (const { id, events } of results) for (const e of events)
      console.log([id, e.kind, e.name, e.value + " mm", e.t + " s"].join("\t"));
    console.log(results.length, "clips,", results.reduce((n, r) => n + r.samples, 0), "poses,",
      results.filter(r => r.events.length).length, "with a lead");
    console.log("Balance (a pass that needs more than the floor and flat tops is weaker evidence):");
    const label = r => r.rests ? "checked: " + r.rests.join("; ") : r.balance;
    for (const [balance, rows] of Object.entries(Object.groupBy(results, label)).sort()) console.log(rows.length + "\t" + balance);
    const checked = results.filter(r => r.rests);
    console.log(checked.filter(r => r.carries).length + "\tof the checked carry a weight, counted at a nominal mass");
    console.log(checked.filter(r => r.caveat).length + "\tof the checked have a band tied to a post, pull not counted");
  }
}
