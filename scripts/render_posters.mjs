#!/usr/bin/env node
// Render one still per motion into dist/posters/<id>.webp, for lists and rows
// that show many exercises and cannot run a 3D viewer in each one.
//
// Usage: node scripts/render_posters.mjs [motion-id ...]
// Needs a finished `make build`, `make viewer-lib` and Playwright's Chromium.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "../viewer/node_modules/playwright/index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const OUT = path.join(DIST, "posters");
const MOUNTS = {
  "/dist/": DIST,
  "/lib/": path.join(ROOT, "viewer", "dist-lib"),
  "/three/": path.join(ROOT, "viewer", "node_modules", "three"),
};
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".glb": "model/gltf-binary" };
const PAGE = `<!doctype html><script type="importmap">${JSON.stringify({
  imports: { three: "/three/build/three.module.js", "three/": "/three/" },
})}</script><div id="stage" style="width:960px;height:960px"></div>`;

// Runs in the page. The pose furthest from the opening one shows the movement;
// most clips start and end standing, seated or lying still.
async function renderPoster(id) {
  const viewer = globalThis.viewer;
  await viewer.loadMotion(id);
  viewer.pause();
  const motion = viewer.getCurrentMotion();
  const bones = [];
  viewer.scene.traverse((node) => { if (node.isBone) bones.push(node); });
  const pelvis = bones.find((bone) => bone.name === "pelvis") ?? bones[0];
  const pose = (time) => {
    viewer.seek(time);
    viewer.scene.updateMatrixWorld(true);
    const origin = pelvis.getWorldPosition(pelvis.position.clone());
    return bones.map((bone) => bone.getWorldPosition(origin.clone()).sub(origin));
  };
  const start = pose(0);
  let best = { time: 0, distance: 0 };
  for (let step = 1; step < 48; step += 1) {
    const time = (motion.duration_s * step) / 48;
    const distance = pose(time).reduce((sum, point, index) => sum + point.distanceTo(start[index]), 0);
    // Prefer the first arrival when a hold or a second side matches it.
    if (distance > best.distance * 1.02) best = { time, distance };
  }
  const blob = await viewer.captureSnapshot({
    width: 960, height: 960, cameraPreset: motion.recommended_views[0], timeSeconds: best.time,
  });

  // Trim to the figure so it fills whatever box it is shown in.
  const image = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, image.width, image.height);
  let left = image.width, top = image.height, right = -1, bottom = -1;
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      if (data[(y * image.width + x) * 4 + 3] < 16) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  if (right < left) throw new Error("nothing was drawn");
  const width = right - left + 1;
  const height = bottom - top + 1;
  const scale = Math.min(1, 400 / Math.max(width, height));
  const pad = 12;
  const poster = new OffscreenCanvas(Math.round(width * scale) + pad * 2, Math.round(height * scale) + pad * 2);
  const paint = poster.getContext("2d");
  paint.imageSmoothingQuality = "high";
  paint.drawImage(image, left, top, width, height, pad, pad, poster.width - pad * 2, poster.height - pad * 2);
  const bytes = new Uint8Array(await (await poster.convertToBlob({ type: "image/webp", quality: 0.85 })).arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

const server = http.createServer((request, response) => {
  const url = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  if (url === "/") return response.setHeader("Content-Type", "text/html").end(PAGE);
  const mount = Object.keys(MOUNTS).find((prefix) => url.startsWith(prefix));
  const file = mount && path.join(MOUNTS[mount], url.slice(mount.length));
  if (!file?.startsWith(MOUNTS[mount] + path.sep) || !fs.existsSync(file)) return response.writeHead(404).end();
  response.setHeader("Content-Type", TYPES[path.extname(file)] ?? "application/octet-stream");
  fs.createReadStream(file).pipe(response);
});

const manifest = JSON.parse(fs.readFileSync(path.join(DIST, "motions", "manifest.json"), "utf-8"));
const known = manifest.motions.map((motion) => motion.id);
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !known.includes(id));
if (unknown.length) throw new Error(`Unknown motion: ${unknown.join(", ")}`);
const queue = [...(wanted.length ? wanted : known)];
if (!wanted.length) fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist"] : [];
const browser = await chromium.launch({ channel: "chromium", args: gpu });
const failures = [];
let done = 0;
try {
  const pages = Math.min(4, os.availableParallelism(), queue.length);
  await Promise.all(Array.from({ length: pages }, async () => {
    const page = await browser.newPage({ viewport: { width: 960, height: 960 } });
    await page.goto(origin);
    await page.evaluate(async () => {
      const { MovementViewer } = await import("/lib/index.js");
      globalThis.viewer = new MovementViewer(document.getElementById("stage"), {
        showFloor: false, showGrid: false, backgroundColor: null, autoPlay: false,
      });
      await globalThis.viewer.loadManifest("/dist/motions/manifest.json", "/dist");
    });
    for (let id = queue.shift(); id; id = queue.shift()) {
      try {
        fs.writeFileSync(path.join(OUT, `${id}.webp`), Buffer.from(await page.evaluate(renderPoster, id), "base64"));
        done += 1;
      } catch (error) {
        failures.push(`${id}: ${error.message.split("\n")[0]}`);
      }
    }
  }));
} finally {
  await browser.close();
  server.close();
}
console.log(`Rendered ${done} poster(s) into ${path.relative(ROOT, OUT)}`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
}
