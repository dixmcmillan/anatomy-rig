import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { parseMotionManifest, SHAPE_NAMES } from "../dist-lib/registry.js";

const assets = new URL("../../dist/", import.meta.url);
const manifest = new URL("motions/manifest.json", assets);

test("each compiled demo moves and looped clips return to the first pose", {
  skip: !existsSync(manifest) && "run make build to generate GLBs",
}, async () => {
  const vite = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
  });
  const { GazeOverlay } = await vite.ssrLoadModule("/src/gaze.ts");
  await vite.close();
  const loader = new GLTFLoader();
  for (const entry of parseMotionManifest(JSON.parse(readFileSync(manifest, "utf8"))).motions) {
    const bytes = readFileSync(new URL(entry.glb, assets));
    const { scene, animations } = await loader.parseAsync(Uint8Array.from(bytes).buffer, "");
    assert.equal(animations.length, 1, entry.id);
    const clip = animations[0];
    assert.ok(Math.abs(clip.duration - entry.duration_s) <= 1 / entry.fps, entry.id);
    const bones = [];
    scene.traverse(node => { if (node.isBone) bones.push(node); });
    // Surface demonstrations deliberately keep every joint still.
    const skin = scene.getObjectByName("AnatomyFigure");
    const hasSurfaceMotion = SHAPE_NAMES.some(name => skin.morphTargetDictionary[name] !== undefined);
    // Eye tracking can leave both the skeleton and skin still. Sample the
    // viewer's illustrated pupils and target against the baked head pose.
    const gaze = entry.gaze_target && new GazeOverlay();
    const head = gaze && scene.getObjectByName("head");
    const inverseRest = head && head.getWorldQuaternion(new THREE.Quaternion()).normalize().invert();
    const mixer = new THREE.AnimationMixer(scene);
    const action = mixer.clipAction(clip);
    // Sample the actual last frame before the player wraps back to zero.
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    const sample = time => {
      action.paused = false;
      mixer.setTime(time);
      scene.updateMatrixWorld(true);
      const points = bones.map(bone => new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld));
      if (gaze) {
        gaze.update(head, inverseRest, entry.gaze_target, time);
        points.push(gaze.marker.position.clone());
        for (const { pupil } of gaze.eyes) points.push(pupil.getWorldPosition(new THREE.Vector3()));
      }
      if (hasSurfaceMotion) {
        for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
          points.push(skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(skin.matrixWorld));
        }
      }
      return points;
    };
    const initial = sample(0);
    const times = new Set([...entry.phases.map(phase => phase.t), clip.duration / 2, clip.duration]);
    for (const key of entry.gaze_target ?? []) times.add(key.t);
    let excursion = 0;
    for (const time of [...times].sort((a, b) => a - b)) {
      const points = sample(Math.min(time, clip.duration));
      const distance = Math.max(...points.map((point, i) => point.distanceTo(initial[i])));
      assert.ok(Number.isFinite(distance), entry.id);
      excursion = Math.max(excursion, distance);
      if (entry.loop && time === clip.duration) {
        assert.ok(distance < 0.001, `${entry.id} loop jumps ${distance * 1000} mm`);
      }
    }
    assert.ok(excursion > 0.001, `${entry.id} has no visible motion`);
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
  }
});
