#!/usr/bin/env node
import fs from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import * as THREE from "../viewer/node_modules/three/build/three.module.js";
import { GLTFLoader } from "../viewer/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { RigSolver } from "../viewer/dist-lib/index.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const MOTIONS_DIR = path.join(ROOT, "motions");
const POS_TOL_MM = 3.0;
const ROT_TOL_DEG = 1.0;
const PSD_TOL = 0.02;

async function loadGlb(glbPath) {
  const buf = fs.readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(ab, "", resolve, reject);
  });
}

function collectRigNodes(root) {
  const bones = new Map();
  let skinned = null;
  root.traverse((obj) => {
    if (obj.isBone) bones.set(obj.name, obj);
    if (!skinned && obj.isSkinnedMesh) skinned = obj;
  });
  return { bones, skinned };
}

async function main() {
  const schemaPath = path.join(DIST_DIR, "rig-schema.json");
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Missing ${schemaPath}; run 'make build' first`);
  }
  const rigSchema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const baseGltf = await loadGlb(path.join(DIST_DIR, "base-figure.glb"));
  const { bones: tsBones, skinned: tsSkinned } = collectRigNodes(baseGltf.scene);
  const solver = new RigSolver(rigSchema, baseGltf.scene);
  const shapes = Object.keys(rigSchema.shape_weights);
  const liveTargets = tsSkinned.morphTargetDictionary;
  for (const name of shapes) assert.ok(Object.hasOwn(liveTargets, name), `Base rig missing ${name}`);

  const motionFiles = fs
    .readdirSync(MOTIONS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const qA = new THREE.Quaternion();
  const qB = new THREE.Quaternion();

  let globalMaxPosMm = 0;
  let globalMaxRotDeg = 0;
  let globalMaxPsd = 0;
  const failures = [];

  for (const fname of motionFiles) {
    const motion = JSON.parse(fs.readFileSync(path.join(MOTIONS_DIR, fname), "utf8"));
    const glbPath = path.join(DIST_DIR, "motions", `${motion.id}.glb`);
    const bakedGltf = await loadGlb(glbPath);
    const { bones: bakedBones, skinned: bakedSkinned } = collectRigNodes(bakedGltf.scene);
    const bakedTargets = bakedSkinned.morphTargetDictionary;
    const used = shapes.filter(name => motion.keyframes.some(k => k.shape_weights?.[name] > 0));
    const expected = Object.keys(liveTargets).filter(name => !shapes.includes(name) || used.includes(name));
    assert.deepEqual(Object.keys(bakedTargets).sort(), expected.sort(), `${motion.id} morph target names`);

    const mixer = new THREE.AnimationMixer(bakedGltf.scene);
    const clip = bakedGltf.animations[0];
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();

    const fps = Number(motion.fps ?? 30);
    const dur = Number(motion.duration_s);
    const totalFrames = Math.max(2, Math.round(dur * fps));

    // Quantize sample timestamps to exact baked glTF frames
    const rawTimes = [
      ...motion.keyframes.map((k) => k.t),
      0.25 * dur,
      0.5 * dur,
      0.75 * dur,
    ];
    // Matching endpoints alone can hide a reversed or missing revolution.
    if (used.length || motion.keyframes.some((k) => k.heading_deg !== undefined)) {
      for (let i = 0; i <= totalFrames; i++) rawTimes.push((i / totalFrames) * dur);
    }
    const seenFrames = new Set();
    const sampleTimes = [];
    for (const rawT of rawTimes) {
      const frame = Math.max(0, Math.min(totalFrames, Math.round((rawT / dur) * totalFrames)));
      if (seenFrames.has(frame)) continue;
      seenFrames.add(frame);
      sampleTimes.push((frame / totalFrames) * dur);
    }
    sampleTimes.sort((a, b) => a - b);

    const anchors = solver.captureAnchors(motion);

    let maxPosMm = 0;
    let maxPosInfo = "";
    let maxRotDeg = 0;
    let maxRotInfo = "";
    let maxPsd = 0;
    let maxPsdInfo = "";

    for (const t of sampleTimes) {
      action.reset();
      action.play();
      action.paused = false;
      const tBaked = Math.min(t, clip.duration);
      mixer.setTime(0);
      action.time = tBaked;
      mixer.update(0);
      bakedGltf.scene.updateMatrixWorld(true);
      solver.applyMotionAt(motion, anchors, t);

      for (const bSpec of rigSchema.bones) {
        const bName = bSpec.name;
        const tb = tsBones.get(bName);
        const bb = bakedBones.get(bName);
        if (!tb || !bb) {
          failures.push(`${motion.id}: missing bone ${bName}`);
          continue;
        }
        pA.setFromMatrixPosition(tb.matrixWorld);
        pB.setFromMatrixPosition(bb.matrixWorld);
        const dMm = pA.distanceTo(pB) * 1000;
        if (dMm > maxPosMm) {
          maxPosMm = dMm;
          maxPosInfo = `${bName}@t=${t.toFixed(2)}`;
        }

        tb.getWorldQuaternion(qA);
        bb.getWorldQuaternion(qB);
        const dot = Math.min(1, Math.abs(qA.dot(qB)));
        const dDeg = THREE.MathUtils.radToDeg(2 * Math.acos(dot));
        if (dDeg > maxRotDeg) {
          maxRotDeg = dDeg;
          maxRotInfo = `${bName}@t=${t.toFixed(2)}`;
        }
      }

      for (const [mName, idx] of Object.entries(liveTargets)) {
        const live = tsSkinned.morphTargetInfluences[idx];
        const baked = Object.hasOwn(bakedTargets, mName) ? bakedSkinned.morphTargetInfluences[bakedTargets[mName]] : 0;
        const diff = Math.abs(live - baked);
        assert.ok(Number.isFinite(diff), `${motion.id} invalid ${mName} at ${t}`);
        if (diff > maxPsd) {
          maxPsd = diff;
          maxPsdInfo = `${mName}@t=${t.toFixed(2)}`;
        }
      }
    }

    globalMaxPosMm = Math.max(globalMaxPosMm, maxPosMm);
    globalMaxRotDeg = Math.max(globalMaxRotDeg, maxRotDeg);
    globalMaxPsd = Math.max(globalMaxPsd, maxPsd);

    const ok = maxPosMm < POS_TOL_MM && maxRotDeg < ROT_TOL_DEG && maxPsd < PSD_TOL;
    const tag = ok ? "PASS" : "FAIL";
    console.log(
      `[${tag}] ${motion.id.padEnd(28)} pos=${maxPosMm.toFixed(3)}mm (${maxPosInfo})  rot=${maxRotDeg.toFixed(3)}deg (${maxRotInfo})  psd=${maxPsd.toFixed(4)} (${maxPsdInfo})`
    );
    if (!ok) {
      failures.push(
        `${motion.id}: pos=${maxPosMm.toFixed(3)}mm (tol ${POS_TOL_MM}), rot=${maxRotDeg.toFixed(3)}deg (tol ${ROT_TOL_DEG}), psd=${maxPsd.toFixed(4)} (tol ${PSD_TOL})`
      );
    }
  }

  console.log(
    `\nSummary (${motionFiles.length} motions): max_pos=${globalMaxPosMm.toFixed(3)}mm (<${POS_TOL_MM}mm), max_rot=${globalMaxRotDeg.toFixed(3)}deg (<${ROT_TOL_DEG}deg), max_psd=${globalMaxPsd.toFixed(4)} (<${PSD_TOL})`
  );

  if (failures.length > 0) {
    console.error("PARITY FAILURES:\n" + failures.map((f) => `  - ${f}`).join("\n"));
    process.exit(1);
  }
  console.log("ALL_SOLVER_PARITY_CHECKS_PASSED");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
