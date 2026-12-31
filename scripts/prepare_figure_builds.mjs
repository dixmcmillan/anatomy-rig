#!/usr/bin/env node
// Prepare the whole-body figure builds in viewer/src/figure-builds/ from the
// CC0 MPFB2 source. Each build is the per-vertex difference between a target
// recipe in rig/builds/ and the neutral recipe, both prepared and rigged by
// the same scripts, so only the recipe changes. Hands and feet keep the
// original surface so grips, palms and soles stay where the clips put them.
//
// Usage: node scripts/prepare_figure_builds.mjs [--mpfb-data <dir>] [--work <dir>]
// Needs Blender, the MPFB2 data named in rig/README.md and a finished
// `make build-rig` for the original figure.
// Another machine can round a few values differently, by a few thousandths of
// a millimetre. Commit only the builds you mean to change.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Vector3 } from "../viewer/node_modules/three/build/three.module.js";
import { GLTFLoader } from "../viewer/node_modules/three/examples/jsm/loaders/GLTFLoader.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const mpfb = option("--mpfb-data");
const work = option("--work", fs.mkdtempSync(path.join(os.tmpdir(), "figure-builds-")));
const blender = process.env.BLENDER ?? "blender";
const OUT = path.join(ROOT, "viewer", "src", "figure-builds");
// The wrist and ankle blend back to the original surface over this distance.
const BLEND_M = 0.08;
const PROTECTED = /^(hand|palm|thumb|index|middle|ring|pinky|hindfoot|midfoot|forefoot|toe)/;

function rig(name, recipe) {
  const bundle = path.join(work, name + ".json.gz");
  const dir = path.join(work, name);
  const run = (script, ...rest) => execFileSync(blender, [
    "--background", "--python-exit-code", "1", "--python", path.join(ROOT, "scripts", script), "--",
    "--schema", path.join(ROOT, "schemas", "rig-schema.json"), ...rest,
  ], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });
  run("prepare_mpfb_source.py", "--out", bundle, ...(mpfb ? ["--mpfb-data", mpfb] : []),
    ...(recipe ? ["--targets", recipe, "--report-clearance"] : []));
  run("build_rig.py", "--rig-source", bundle, "--out-dir", dir);
  return path.join(dir, "base-figure.glb");
}

async function body(file) {
  const bytes = fs.readFileSync(file);
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
  scene.updateMatrixWorld(true);
  return scene.getObjectByName("AnatomyFigure");
}

/** FNV-1a over the UV bytes. The viewer refuses a build made for another mesh. */
export function fingerprint(uv) {
  const bytes = new Uint8Array(uv.array.buffer, uv.array.byteOffset, uv.array.byteLength);
  let hash = 0x811c9dc5;
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, "0");
}

// One where the build applies in full, zero on the hands and feet, easing
// between them along the forearm and shin.
function mask(original) {
  const { skinIndex, skinWeight, position } = original.geometry.attributes;
  const bones = original.skeleton.bones;
  const joint = name => bones.find(bone => bone.name === name).getWorldPosition(new Vector3());
  const limbs = ["L", "R"].flatMap(side => [
    { test: new RegExp(`^(forearm|forearm_twist|hand|palm|thumb|index|middle|ring|pinky).*_${side}$`), end: joint("hand_" + side), from: joint("forearm_" + side) },
    { test: new RegExp(`^(shin|hindfoot|midfoot|forefoot|toe).*_${side}$`), end: joint("hindfoot_" + side), from: joint("shin_" + side) },
  ]).map(limb => ({ ...limb, axis: limb.from.clone().sub(limb.end).normalize() }));
  const point = new Vector3();
  return Float32Array.from({ length: position.count }, (_, i) => {
    let kept = 0;
    const share = limbs.map(() => 0);
    for (let k = 0; k < 4; k++) {
      const name = bones[skinIndex.getComponent(i, k)].name, weight = skinWeight.getComponent(i, k);
      if (PROTECTED.test(name)) kept += weight;
      limbs.forEach((limb, j) => { if (limb.test.test(name)) share[j] += weight; });
    }
    let amount = 1 - Math.min(1, kept);
    point.fromBufferAttribute(position, i).applyMatrix4(original.matrixWorld);
    limbs.forEach((limb, j) => {
      if (share[j] <= 0.5) return;
      const t = Math.max(0, Math.min(1, point.clone().sub(limb.end).dot(limb.axis) / BLEND_M));
      amount *= t * t * (3 - 2 * t);
    });
    return amount;
  });
}

// A source shape can also move where the knees, elbows and shoulders sit. The
// skeleton is shared, so find how far the surface around each joint drifted
// and take that out along the limb. Hip and shoulder width stay with the shape.
const CHAINS = [
  ["pelvis", "spine_lumbar_lower", "spine_lumbar_upper", "spine_thoracic_lower", "spine_thoracic_mid", "spine_thoracic_upper", "neck_lower", "neck_upper", "head"],
  ...["L", "R"].flatMap(side => [["upper_arm_", "forearm_", "hand_"], ["thigh_", "shin_", "hindfoot_"]].map(chain => chain.map(name => name + side))),
];
const RING_M = 0.03;
const STEPS = 4;

function fit(original, moved) {
  const { skinIndex, skinWeight, position } = original.geometry.attributes;
  const bones = original.skeleton.bones;
  const chainOf = bones.map(bone => {
    for (let at = bone; at; at = at.parent) {
      const found = CHAINS.findIndex(chain => chain.includes(at.name));
      if (found >= 0) return found;
    }
    return 0;
  });
  const count = position.count;
  const points = Array.from({ length: count }, (_, i) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(original.matrixWorld));
  const share = (i, chain) => {
    let total = 0;
    for (let k = 0; k < 4; k++) if (chainOf[skinIndex.getComponent(i, k)] === chain) total += skinWeight.getComponent(i, k);
    return total;
  };
  const out = Float32Array.from(moved);
  let worst = 0;
  CHAINS.forEach((names, chain) => {
    const ends = names.map(name => bones.find(bone => bone.name === name).getWorldPosition(new Vector3()));
    // Between the joints of a limb, hold each level of the surface at its own
    // height too, so hems, joint bands and muscle regions stay put.
    const joints = chain ? ends.flatMap((end, k) => k + 1 < ends.length
      ? Array.from({ length: STEPS }, (_, step) => end.clone().lerp(ends[k + 1], step / STEPS)) : [end]) : ends;
    const axes = joints.map((joint, k) => joints[Math.min(k + 1, joints.length - 1)].clone().sub(joints[Math.min(k, joints.length - 2)]).normalize());
    const members = [...points.keys()].filter(i => share(i, chain) > 0);
    const measured = joints.map((joint, k) => {
      const sum = new Vector3();
      let ring = 0;
      for (const i of members) {
        if (share(i, chain) < 0.5 || Math.abs(points[i].clone().sub(joint).dot(axes[k])) > RING_M) continue;
        sum.add(new Vector3().fromArray(moved, i * 3));
        ring++;
      }
      if (!ring) throw Error(`no surface along ${names.join(", ")}`);
      sum.divideScalar(ring);
      if (!chain || !k) sum.x = 0;
      return sum;
    });
    const drift = measured.map((sum, k) => {
      if (!chain || k % STEPS === 0) {
        worst = Math.max(worst, sum.length());
        return sum;
      }
      // Across the limb, follow the joints at either end.
      const from = k - k % STEPS;
      const across = measured[from].clone().lerp(measured[from + STEPS], (k % STEPS) / STEPS);
      return across.addScaledVector(axes[k], sum.dot(axes[k]) - across.dot(axes[k]));
    });
    for (const i of members) {
      // Nearest stretch of the chain, held at its ends.
      let best = Infinity, shift;
      for (let k = 0; k + 1 < joints.length; k++) {
        const span = joints[k + 1].clone().sub(joints[k]);
        const t = Math.max(0, Math.min(1, points[i].clone().sub(joints[k]).dot(span) / span.lengthSq()));
        const distance = points[i].distanceToSquared(joints[k].clone().addScaledVector(span, t));
        if (distance < best) { best = distance; shift = drift[k].clone().lerp(drift[k + 1], t); }
      }
      const weight = share(i, chain);
      out[i * 3] -= shift.x * weight; out[i * 3 + 1] -= shift.y * weight; out[i * 3 + 2] -= shift.z * weight;
    }
  });
  return { fitted: out, worst };
}

const base64 = typed => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString("base64");

const original = await body(path.join(ROOT, "dist", "base-figure.glb"));
const amount = mask(original);
const uv = fingerprint(original.geometry.attributes.uv);
console.log("Preparing the neutral reference in " + work);
const neutral = await body(rig("neutral"));
fs.mkdirSync(OUT, { recursive: true });
for (const file of fs.readdirSync(path.join(ROOT, "rig", "builds")).filter(name => name.endsWith(".json")).sort()) {
  const id = path.basename(file, ".json");
  const target = await body(rig(id, path.join(ROOT, "rig", "builds", file)));
  for (const mesh of [neutral, target]) {
    if (fingerprint(mesh.geometry.attributes.uv) !== uv) throw Error(id + ": vertex order differs from the original figure");
  }
  const count = amount.length;
  const moved = new Float32Array(count * 3), turned = new Float32Array(count * 3);
  let reach = 0;
  for (const [out, key] of [[moved, "position"], [turned, "normal"]]) {
    const a = neutral.geometry.attributes[key].array, b = target.geometry.attributes[key].array;
    for (let i = 0; i < out.length; i++) out[i] = b[i] - a[i];
  }
  // Skin weights blend neighbouring corrections, so repeat until it settles.
  let { fitted, worst: left } = fit(original, moved);
  const worst = left;
  for (let pass = 0; pass < 4; pass++) ({ fitted, worst: left } = fit(original, fitted));
  for (let i = 0; i < moved.length; i++) {
    moved[i] = fitted[i] * amount[i / 3 | 0];
    turned[i] *= amount[i / 3 | 0];
  }
  for (const value of moved) reach = Math.max(reach, Math.abs(value));
  const scale = reach / 32767;
  const build = {
    vertices: count, uv, scale,
    position: base64(Int16Array.from(moved, value => Math.round(value / scale))),
    normal: base64(Int8Array.from(turned, value => Math.round(Math.max(-1, Math.min(1, value / 2)) * 127))),
  };
  fs.writeFileSync(path.join(OUT, id + ".json"), JSON.stringify(build) + "\n");
  const changed = amount.reduce((n, a, i) => n + (a > 0 && Math.hypot(moved[i * 3], moved[i * 3 + 1], moved[i * 3 + 2]) > 1e-5), 0);
  let farthest = 0;
  for (let i = 0; i < moved.length; i += 3) farthest = Math.max(farthest, Math.hypot(moved[i], moved[i + 1], moved[i + 2]));
  console.log(`${id}: ${changed} of ${count} vertices move, up to ${(farthest * 1000).toFixed(1)} mm. `
    + `Joints were up to ${(worst * 1000).toFixed(1)} mm off the skeleton, now ${(left * 1000).toFixed(1)} mm`);
}
