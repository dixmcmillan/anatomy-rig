#!/usr/bin/env node
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { inventory, supportHint } from "./inventory.mjs";

const out = "dist/audit/";
const json = path => JSON.parse(readFileSync(path));
const args = process.argv.slice(2);
const sourceOnly = args[0] === "--inventory";
if (sourceOnly) args.shift();
const all = readdirSync("motions").filter(f => f.endsWith(".json")).sort().map(f => json("motions/" + f));
const sources = all.filter(m => !args.length || args.includes(m.id));
if (!sources.length || (args.length && sources.length !== args.length)) throw Error("Check motion IDs");
mkdirSync(out, { recursive: true });

function csv(name, rows) {
  const quote = v => '"' + String(v ?? "").replaceAll('"','""') + '"';
  writeFileSync(out + name + ".csv", rows.map(r => r.map(quote).join(",")).join("\n") + "\n");
}
const pins = list => list.map(p => [p.effector,p.surface ?? p.target,p.contact ?? p.mode,p.weight ?? 1].join("/")).join(" ");
const phases = [["motion","start_s","end_s","phase","ground","floor throughout","surface throughout",
  "release","acquire","changing offset","surface at start","self at start","support unclear","review hint","prop",
  "apparatus","accessories","equipment","loop"]];
// Combine adjacent keys with the same label or support for the review copy.
// The full table retains every key, including the exact terminal pose.
function windows(intervals, describe) {
  const runs = [];
  for (const p of intervals) {
    if (p.start === p.end) continue;
    const text = describe(p);
    if (runs.at(-1)?.text === text) runs.at(-1).end = p.end;
    else runs.push({ start: p.start, end: p.end, text });
  }
  return runs.map(r => r.start + "-" + r.end + " " + r.text).join(" | ");
}
const catalog = [["motion", "loop", "ground", "phases (s)", "continuous floor or surface (s)",
  "contact changes (s)", "review hint", "prop", "apparatus", "accessories", "equipment"]];
for (const m of sources) {
  const intervals = inventory(m);
  const gear = [m.prop ?? "none", m.apparatus?.map(a => a.id + "/" + a.kind).join(" "),
    m.accessories?.map(a => a.kind + "/" + a.attach).join(" "), m.equipment.join(" ")];
  const changes = [];
  for (const p of intervals) {
    phases.push([m.id, p.start, p.end, p.label, m.ground_contact, p.floor.join(" "), pins(p.surfaces),
      p.release.join(" "), p.acquire.join(" "), p.reconfigured.join(" "), pins(p.surfaceStart), pins(p.self),
      p.uncertain, p.uncertain ? supportHint(m) : "", ...gear, m.loop]);
    if (p.release.length || p.acquire.length)
      changes.push([p.start + "-" + p.end, ...p.release.map(c => "-" + c), ...p.acquire.map(c => "+" + c)].join(" "));
  }
  const contacts = p => [...p.floor, pins(p.surfaces), p.uncertain ? "?" : ""].filter(Boolean).join(" ");
  catalog.push([m.id, m.loop, m.ground_contact, windows(intervals, p => p.label), windows(intervals, contacts),
    changes.join(" | "), intervals.some(p => p.uncertain && p.end > p.start) ? supportHint(m) : "", ...gear]);
}
csv("inventory", catalog);
csv("phases", phases);
console.log(sources.length, "sources,", phases.length-1, "keys including endpoints");
if (sourceOnly) process.exit(0);

// Reuse the compiler's exact slim-manifest rules. A slim manifest alone
// cannot identify stale baked DOFs: always run against a clean export.
execFileSync("python3", ["-c", `
import json, sys
from pathlib import Path
sys.path.insert(0, "scripts")
from manifest_utils import build_runtime_manifest
read = lambda p: json.loads(Path(p).read_text())
schema = read("schemas/rig-schema.json")
expected = build_runtime_manifest(schema, [read(f) for f in sorted(Path("motions").glob("*.json"))])
actual = read("dist/motions/manifest.json")
for doc in (actual, expected):
    doc["motions"].sort(key=lambda m: m["id"])
if expected != actual or schema != read("dist/rig-schema.json"):
    sys.exit("Rebuild: manifest or rig schema differs from sources")
`], {stdio:"inherit"});

const { limits } = await import("./scan.mjs");
const jobs = Number(process.env.AUDIT_JOBS ?? 2);
if (!Number.isInteger(jobs) || jobs < 1 || jobs > 4) throw Error("Set AUDIT_JOBS to 1 through 4");
const pending = sources.map(m => m.id);
await Promise.all(Array.from({length: jobs}, async () => {
  while (pending.length) {
    const batch = pending.splice(0, 12);
    const { stdout } = await promisify(execFile)(process.execPath,
      ["--max-old-space-size=512","scripts/audit/scan.mjs",...batch]);
    console.log("Scanned",stdout.trim().split("\n").length,"clips through",batch.at(-1));
  }
}));

const totals = Object.fromEntries(Object.keys(limits).map(k => [k,{checked:0, flagged:0}]));
const summary = { motions: sources.length, samples: 0, flagged: 0, unclear: 0, totals };
const auditHash = createHash("sha256");
const flags = [], coverage = [["motion","samples","checked","flags","untested equipment","unclear phases",
  "measured floor contacts within 6 mm (start-end s)","glb sha256"]];
for (const m of sources) {
  const r = json(out + m.id + ".json");
  auditHash.update(m.id + " " + r.sha256 + "\n");
  const checked = new Set([...Object.values(r.peaks).map(p => p.kind), ...r.checked.map(k => k.split(":")[0])]);
  const flagged = new Set(r.events.map(e => e.kind));
  for (const k of checked) totals[k].checked++;
  for (const k of flagged) totals[k].flagged++;
  if (flagged.size) summary.flagged++;
  summary.samples += r.trace.length;
  if (r.phases.some(p => p.uncertain && p.end > p.start)) summary.unclear++;
  const intervals = [];
  for (let i = 1; i < r.columns.length; i++) {
    let start;
    for (const [j,row] of r.trace.entries()) {
      const close = Math.abs(row[i]) <= 6;
      if (close) start ??= row[0];
      if (start !== undefined && (!close || j === r.trace.length-1)) {
        intervals.push(r.columns[i] + " " + start + "-" + (close ? row : r.trace[j-1])[0]);
        start = undefined;
      }
    }
  }
  coverage.push([m.id,r.trace.length,[...checked].join(" "),[...flagged].join(" "),r.unknown.join(" "),
    r.phases.filter(p => p.uncertain && p.end > p.start).length,intervals.join(" | "),r.sha256]);
  for (const e of r.events) {
    const phase = r.phases[e.phaseIndex];
    const hint = e.kind === "palm" ? e.intent + ", fingertip " + e.tipMm.toFixed(2) + " mm" :
      phase.uncertain ? supportHint(m) : "";
    const view = e.kind === "palm" ? (e.name === "hand_L" ? "side_left" : "side_right") :
      ["floor","hover","slide","equipmentFloor","support"].includes(e.kind) ? "side_right" : "three_quarter";
    const pose = new URLSearchParams({motion:m.id, t:String(+e.t.toFixed(3)), view});
    flags.push([m.id,e.kind,e.name,e.landmark,e.t,e.value,e.kind === "body" ? "vertices" : e.kind === "velocity" ? "mm/s" : "mm",
      limits[e.kind],e.start,e.end,e.since,phase.label,phase.start,phase.end,phase.floor.join(" "),pins(phase.surfaces),
      phase.release.join(" "),phase.acquire.join(" "),hint,view,"?"+pose]);
  }
}
summary.glbIndexSha256 = auditHash.digest("hex");
csv("coverage",coverage);
const header = ["motion","class","contact","landmark","peak_s","observed","unit","threshold",
  "start_s","end_s","patch_since_s","phase","phase_start_s","phase_end_s","floor","surface","release","acquire","review hint","view","pose"];
flags.sort((a,b) => a[1].localeCompare(b[1], "en") || b[5]-a[5]);
csv("flags", [header, ...flags]);
const strongest = new Map();
for (const row of flags) {
  const key = row[0] + "/" + row[1];
  if (!strongest.has(key)) strongest.set(key, row);
}
csv("candidates", [header, ...strongest.values()]);
writeFileSync(out + "summary.json", JSON.stringify(summary,null,2) + "\n");
console.log(summary);
