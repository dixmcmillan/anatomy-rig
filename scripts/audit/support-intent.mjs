// Compare a narrow set of positive support instructions with the baked skin.
// Keep these leads out of the constraint audit. Cues themselves can be late.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { loadClip, skinReader } from "./geometry.mjs";
import { inventory } from "./inventory.mjs";
import { limits, sliding, timeline } from "./scan.mjs";

const json = path => JSON.parse(readFileSync(path));

// Only the opening pose is implied by setup text. Continuing instructions
// in the description and Learn checks are sampled per interval.
export function supportIntents(motion) {
  const rows = [];
  const phases = inventory(motion);
  const setupText = [motion.teaching?.setup, motion.description].join(" ").toLowerCase();
  const benches = motion.apparatus?.filter(a => a.kind === "bench" && a.size_m);
  const benchHeel = setupText.match(/\b(?:(left|right) heel|heels) on (?:a|the) bench\b/);
  function match(text, source, i) {
    if (!text) return;
    const phase = phases[i];
    const start = phase.start;
    const end = source === "cue" || source === "continuous" ? phase.end : start;
    function add(part, surface = "floor", until = end) {
      if (rows.some(r => r.part === part && r.surface === surface && r.start === start && r.end === until)) return;
      const side = part.slice(-1);
      const sameLimb = name => name.split("/")[0].endsWith("_" + side) &&
        /^(foot|heel|shin)_/.test(name);
      let skip;
      if (surface === "floor") {
        if (until > start && [...phase.release, ...phase.acquire].some(sameLimb)) skip = "transfer";
        else if (phase.surfaceStart.some(p => sameLimb(p.effector)) ||
          motion.accessories?.some(a => a.kind === "slider") ||
          motion.apparatus?.some(a => a.kind.startsWith("balance_")) ||
          /\b(?:feet|heels?) (?:flat )?on the wall\b/.test(setupText)) skip = "equipment";
        else if (part.startsWith("heel") && benches?.length === 1 && benchHeel) {
          if (!benchHeel[1] || benchHeel[1][0].toUpperCase() === side) surface = benches[0].id;
          else skip = "equipment";
        } else if (part.startsWith("heel") && motion.keyframes.slice(i, i + (until > start ? 2 : 1))
          .some(k => k.dofs["foot_roll_" + side] > 0)) skip = "heel rise";
      }
      rows.push({ source, text, start, end: until, part, surface, skip });
    }
    const line = text.toLowerCase();
    if (/\bupper back (?:resting |anchored )?(?:on|across) (?:the |a |your )?(?:edge of (?:a |the )?)?(?:low )?(?:aerobic )?(?:step|bench)\b/.test(line)) {
      const tops = motion.apparatus?.filter(a => ["box", "bench"].includes(a.kind) && a.size_m);
      if (tops?.length === 1) add("thoracic", tops[0].id);
    }
    // Resolve "upper" only in an unchanging side-lying pose. A trunk that
    // slopes down toward the hips sits a few degrees short of 90.
    const ankle = line.match(/\b(left|right|upper) (?:inner )?ankle (?:resting |downward |stays )?(?:on|atop|onto) (?:the|a) (?:low )?step\b/);
    const boxes = motion.apparatus?.filter(a => a.kind === "box" && a.size_m);
    if (ankle && boxes?.length === 1) {
      const tilt = motion.keyframes[0].dofs.pelvis_lateral_tilt;
      if (ankle[1] !== "upper") add(ankle[1] === "left" ? "ankle_L" : "ankle_R", boxes[0].id);
      else if (Math.abs(tilt) >= 80 && motion.keyframes.every(k => k.dofs.pelvis_lateral_tilt === tilt))
        add(tilt > 0 ? "ankle_L" : "ankle_R", boxes[0].id);
    }
    // Split off "with both feet flat" even if the upper body is on a bench.
    const clauses = line.split(/[.!?]|\b(?:while|with|and) (?=(?:your |the |both )?(?:left |right )?(?:feet|foot|heels?) (?:flat|grounded|planted|stays? ))/);
    for (const sentence of clauses) {
      if (/\b(?:step|block|bench|box|platform|wall|slider|pad|ball of|balls of|toes?|forefoot|jump|hop|land|spring)\b/.test(sentence)) continue;
      for (const hit of sentence.matchAll(/\b(?:(left|right) (foot|sole|leg|heel)|(?:both |the |your )?(feet|heels))\b/g)) {
        const before = sentence.slice(0, hit.index);
        const after = sentence.slice(hit.index + hit[0].length);
        const part = (hit[2] ?? hit[3]).startsWith("heel") ? "heel" : "foot";
        if (/\b(?:not|don't|avoid|without|never)\b/.test(before)) continue;
        if (/\b(?:set|put|bring|lower|return|place) (?:your |the )?$/.test(before) && !/^ flat\b/.test(after)) continue;
        if (/^ (?:off|clear|up|raised|free|lifts?|rises?|stays clear)\b/.test(after)) continue;
        const stance = /^ (?:stay(?:s)? )?(?:flat|down|planted|grounded|on the floor)\b/.test(after) ||
          /\b(?:stand|balance|weight|pressure|dip(?: straight)?(?: down)?) on (?:the |your |a bent )?$|\bplanted $/.test(before);
        const effort = /\b(?:load|push through|press through|drive through|driving down through|pressure through|weight through) (?:the |your )?$/.test(before);
        const setup = start === 0 && (/\bplant (?:the |your )?$/.test(before) ||
          (stance && /^(?:start|begin) with /.test(line)));
        if (!stance && !(source === "cue" && effort) && !setup) continue;
        for (const side of hit[1] ? [hit[1] === "right" ? "R" : "L"] : ["L", "R"]) {
          add(part + "_" + side, "floor", setup ? start : end);
          if (part === "foot" && /^ (?:stay(?:s)? )?flat\b/.test(after))
            add("heel_" + side, "floor", setup ? start : end);
        }
      }
    }
  }
  match(motion.teaching?.setup, "setup", 0);
  match(motion.description?.split(/[.!?]/)[0], "description", 0);
  const sustained = [motion.description, ...(motion.teaching?.watch_for ?? [])]
    .filter(text => text && !/\b(?:not|don't|avoid|without|never|until)\b/i.test(text))
    .flatMap(text => text.match(/\b(?:keep(?:ing)? (?:both|the) (?:feet|heels)|(?:both|the|your) (?:feet|heels) stay|(?:left|right) (?:foot|heel) stays) (?:planted|down|flat|grounded|on the floor)\b/gi) ?? []);
  motion.keyframes.forEach((k, i) => {
    if (phases[i].end <= k.t) return;
    match(k.cue, "cue", i);
    for (const claim of sustained) match(claim, "continuous", i);
  });
  return rows;
}

// Extra intervals established by reading the exercise and watching both
// sides. These are independent controls, never discoveries by the text rules.
export function reviewedSupports(id, end) {
  const rows = [];
  function expect(part, start = 0, stop = end, surface = "floor") {
    rows.push({ source: "review", start, end: stop, part, surface });
  }
  switch (id) {
    case "adductor-twist-squat":
    case "banded-twist-squat":
      expect("foot_L"); expect("foot_R");
      break;
    case "balancing-hip-dip":
      expect("foot_R", 0, 1.9); expect("foot_L", 1.9, 4.2); expect("foot_R", 4.2);
      break;
    case "hip-flexion-twist-bridge":
      expect("heel_L"); expect("foot_L"); expect("heel_R", 0, 0); expect("heel_R", 4);
      break;
    case "single-hip-step-bridge":
      expect("thoracic", 0, end, "aerobic_step"); expect("foot_L"); expect("foot_R");
      break;
    case "side-supported-hip-extension-adduction":
    case "side-supported-hip-flexion":
      for (const part of ["ankle_L", "distal_shin_L", "foot_L"]) expect(part, 0, end, "box");
      break;
    case "side-lying-adduction-extension":
      for (const part of ["ankle_L", "distal_shin_L", "foot_L"]) expect(part, 0, end, "adduction_step");
      expect("arm_R"); expect("shin_R");
      break;
    case "lumbar-roll-up":
      for (const side of ["L", "R"]) {
        for (const part of ["foot_", "heel_"]) {
          expect(part + side, 0, 0);
          expect(part + side, end);
        }
        expect("arm_" + side); expect("elbow_" + side); expect("hand_" + side);
      }
      break;
  }
  return rows;
}

// Test the top inside the actual footprint. A contact on the side or the
// bench frame cannot count. An empty footprint is unknown, never a zero.
function reader(row, entry, skin, scene) {
  const { part, surface } = row;
  const side = part.slice(-1);
  const ankle = scene.getObjectByName("hindfoot_" + side);
  let points;
  if (part === "thoracic") {
    points = skin.vertices.filter(v => /^spine_thoracic_/.test(v.bone)).map(v => v.p);
  } else if (part.startsWith("heel_")) {
    points = skin.vertices.filter(v => v.bone === "hindfoot_" + side).map(v => v.p);
  } else if (part.startsWith("ankle_") || part.startsWith("distal_shin_")) {
    points = skin.vertices.filter(v => v.bone === "shin_" + side ||
      (part.startsWith("ankle_") && v.bone === "hindfoot_" + side)).map(v => v.p);
  } else points = skin.groups[part].points;
  const patch = { points };
  let update;
  if (surface !== "floor") {
    const item = entry.apparatus.find(a => a.id === surface);
    const [cx, cy, base] = item.position_m ?? [0, 0, 0];
    const [w, d, h] = item.size_m;
    const yaw = (item.yaw_deg ?? 0) * Math.PI / 180;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const center = new Vector3();
    const radius = part.startsWith("ankle_") ? 0.06 : part.startsWith("distal_shin_") ? 0.12 : null;
    patch.points = points.map(() => new Vector3());
    update = () => {
      if (radius) ankle.getWorldPosition(center);
      points.forEach((p, i) => {
        const x = p.x - cx, z = p.z + cy;
        const inside = Math.abs(x*c - z*s) <= w/2 && Math.abs(x*s + z*c) <= d/2 &&
          (!radius || p.distanceToSquared(center) <= radius*radius);
        patch.points[i].set(p.x, inside ? p.y - base - h : Infinity, p.z);
      });
    };
  }
  return t => {
    update?.();
    let y = Infinity;
    for (const p of patch.points) y = Math.min(y, p.y);
    const slide = sliding(patch, t, true);
    return { t, mm: Number.isFinite(y) ? y*1000 : null, slide: slide === undefined ? null : slide*1000 };
  };
}

export async function measureSupports(entry, rows, inspect) {
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const checks = rows.filter(r => !r.skip).map(row => {
    row.samples = [];
    return { row, read: reader(row, entry, skin, clip.scene) };
  });
  for (const [t] of timeline(entry)) {
    const active = checks.filter(({ row }) => t >= row.start && t <= row.end);
    if (!active.length && !inspect) continue;
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    for (const { row, read } of active) row.samples.push(read(t));
    inspect?.(t, skin, clip.scene);
  }
  for (const { row } of checks) {
    for (const p of row.samples) {
      if (p.mm === null) row.unknown = true;
      else if (!row.peak || p.mm > row.peak.mm) row.peak = p;
      if (p.slide !== null && (!row.travel || p.slide > row.travel.slide)) row.travel = p;
    }
    if (!row.samples.length) row.unknown = true;
    row.gap = row.peak?.mm > limits.support;
    row.slide = row.travel?.slide > limits.slide;
  }
  return rows;
}

if (process.argv[1] === import.meta.filename) {
  const ids = process.argv.slice(2);
  const manifest = json("dist/motions/manifest.json").motions;
  const results = [];
  for (const file of readdirSync("motions").filter(f => f.endsWith(".json")).sort()) {
    const motion = json("motions/" + file);
    const { id, duration_s } = motion;
    if (ids.length && !ids.includes(id)) continue;
    const entry = manifest.find(m => m.id === id);
    if (entry?.duration_s !== duration_s || entry.phases.length !== motion.keyframes.length ||
        entry.phases.some((p, i) => p.t !== motion.keyframes[i].t || p.cue !== motion.keyframes[i].cue))
      throw Error("Rebuild before checking support instructions for " + id);
    const rows = [...supportIntents(motion), ...reviewedSupports(id, duration_s)];
    if (rows.some(row => !row.skip)) await measureSupports(entry, rows);
    results.push({ id, rows });
  }
  if (ids.length && ids.length !== results.length) throw Error("Check motion IDs");
  mkdirSync("dist/audit", { recursive: true });
  writeFileSync("dist/audit/support-intent.json", JSON.stringify(results,
    (_, value) => typeof value === "number" ? +value.toFixed(6) : value));
  for (const { id, rows } of results) for (const r of rows) {
    if (r.gap || r.slide || r.unknown) console.log(id, r.source, r.start, r.end, r.part, r.surface,
      r.gap ? "gap " + r.peak.mm.toFixed(2) + " mm at " + r.peak.t : "",
      r.slide ? "slide " + r.travel.slide.toFixed(2) + " mm at " + r.travel.t : "", r.unknown ? "unknown" : "");
  }
  console.log(results.length, "sources");
  for (const review of [false, true]) {
    const groups = results.map(({ rows }) => rows.filter(r => (r.source === "review") === review && !r.skip));
    console.log(review ? "Reviewed" : "Text", groups.flat().length, "checks in",
      groups.filter(rows => rows.length).length, "clips,",
      groups.filter(rows => rows.some(r => r.gap || r.slide || r.unknown)).length, "flagged clips");
  }
}
