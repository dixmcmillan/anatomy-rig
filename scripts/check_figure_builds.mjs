#!/usr/bin/env node
// Measure what each whole-body figure build changes against the original
// through a whole rep: how far the surface goes under the floor, how far it
// pushes into equipment, and how close each hand comes to the rest of the body.
// The skeleton, hands and feet are shared, so grips, fingertips and foot
// contacts cannot differ. See docs/figure-builds.md.
//
// Usage: node scripts/check_figure_builds.mjs [--samples 32] [movement-id ...]
// Without IDs it checks the movements and builds offered in
// viewer/src/figure-builds/motions.json and fails when one exceeds a limit.
// With IDs it reports every build for those movements, to qualify a new one.
// Needs `make build` and `npm run build:lib` in viewer/.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "../viewer/node_modules/playwright/index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILDS = path.join(ROOT, "viewer", "src", "figure-builds");
// Added depth under the floor or into equipment, and added depth of a hand in
// the body, that a listed movement may not exceed.
export const LIMITS_MM = { floor: 5, equipment: 5, hand: 5 };

const args = process.argv.slice(2);
const at = args.indexOf("--samples");
const samples = at < 0 ? 32 : Number(args.splice(at, 2)[1]);
const listed = JSON.parse(fs.readFileSync(path.join(BUILDS, "motions.json"), "utf8"));
const ids = args.length ? args : Object.keys(listed);
const builds = Object.fromEntries(fs.readdirSync(BUILDS).filter(name => name !== "motions.json")
  .map(name => [path.basename(name, ".json"), JSON.parse(fs.readFileSync(path.join(BUILDS, name), "utf8"))]));

const TYPES = { ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".glb": "model/gltf-binary" };
const PAGE = `<!doctype html><script type="importmap">${JSON.stringify({
  imports: { three: "/three/build/three.module.js", "three/": "/three/" },
})}</script><div id="stage" style="width:400px;height:400px"></div>`;
const folders = { lib: "viewer/dist-lib", three: "viewer/node_modules/three", assets: "dist" };
const server = http.createServer((request, response) => {
  const [, folder, ...rest] = decodeURIComponent(new URL(request.url, "http://localhost").pathname).split("/");
  if (!folder) return response.setHeader("Content-Type", "text/html").end(PAGE);
  const file = folders[folder] && path.join(ROOT, folders[folder], ...rest);
  if (!file || !fs.existsSync(file)) return response.writeHead(404).end();
  response.setHeader("Content-Type", TYPES[path.extname(file)] ?? "application/octet-stream");
  fs.createReadStream(file).pipe(response);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));

const browser = await chromium.launch();
const page = await browser.newPage();
page.on("pageerror", error => console.error(String(error)));
await page.goto(`http://127.0.0.1:${server.address().port}`);

const rows = [];
for (const id of ids) {
  const wanted = args.length ? builds : Object.fromEntries(listed[id].map(name => [name, builds[name]]));
  rows.push(...await page.evaluate(measure, { id, builds: wanted, samples }));
  console.error("checked", id);
}
await browser.close();
server.close();

async function measure({ id, builds, samples }) {
  const THREE = await import("three");
  const { MovementViewer } = await import("/lib/index.js");
  const viewer = window.viewer ??= new MovementViewer(document.getElementById("stage"), { autoPlay: false });
  if (!viewer.getManifest?.() && !window.ready) {
    await viewer.loadManifest("/assets/motions/manifest.json", "/assets");
    window.ready = true;
  }
  await viewer.loadMotion(id);
  viewer.pause();
  const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
  const { position, normal, skinIndex, skinWeight } = body.geometry.attributes;
  const count = position.count;
  const morphs = body.geometry.morphAttributes.position ?? [];
  const bones = body.skeleton.bones.map(bone => bone.name);
  const lead = Array.from({ length: count }, (_, i) => {
    let best = 0;
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k;
    return bones[skinIndex.getComponent(i, best)];
  });
  const HAND = /^(hand|palm|thumb|index|middle|ring|pinky)/, ARM = /^(clavicle|scapula|upper_arm|forearm)/;
  const hands = [...lead.keys()].filter(i => HAND.test(lead[i])).filter((_, k) => k % 3 === 0);
  const bytes = text => Uint8Array.from(atob(text), char => char.charCodeAt(0));
  const groups = [viewer.propGroup, viewer.apparatusGroup, viewer.accessoryGroup, viewer.barbellGroup, viewer.trxGroup].filter(Boolean);
  const ray = new THREE.Raycaster();
  const p = new THREE.Vector3(), q = new THREE.Vector3(), toward = new THREE.Vector3();

  // World positions and a point a millimetre along each normal, at the current pose.
  function pose(rest, normals) {
    const out = new Float32Array(count * 3), up = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p.fromArray(rest, i * 3);
      morphs.forEach((morph, k) => {
        const weight = body.morphTargetInfluences[k];
        if (weight) p.addScaledVector(q.fromBufferAttribute(morph, i), weight);
      });
      q.fromArray(normals, i * 3).multiplyScalar(0.001).add(p);
      body.applyBoneTransform(i, p).applyMatrix4(body.matrixWorld).toArray(out, i * 3);
      body.applyBoneTransform(i, q).applyMatrix4(body.matrixWorld).toArray(up, i * 3);
    }
    return { out, up };
  }

  // Each hand against the changed surface elsewhere on the body: the distance
  // to its nearest vertex, and how deep the hand sits under that surface.
  function hand(surface, { out, up }) {
    let gap = Infinity, depth = 0;
    for (const h of hands) {
      const side = lead[h].slice(-2);
      let best = Infinity, nearest = -1;
      for (const s of surface) {
        if (lead[s].endsWith(side) && (HAND.test(lead[s]) || ARM.test(lead[s]))) continue;
        const d = (out[h * 3] - out[s * 3]) ** 2 + (out[h * 3 + 1] - out[s * 3 + 1]) ** 2 + (out[h * 3 + 2] - out[s * 3 + 2]) ** 2;
        if (d < best) { best = d; nearest = s; }
      }
      if (nearest < 0) continue;
      const along = ((out[h * 3] - out[nearest * 3]) * (up[nearest * 3] - out[nearest * 3])
        + (out[h * 3 + 1] - out[nearest * 3 + 1]) * (up[nearest * 3 + 1] - out[nearest * 3 + 1])
        + (out[h * 3 + 2] - out[nearest * 3 + 2]) * (up[nearest * 3 + 2] - out[nearest * 3 + 2])) * 1000;
      gap = Math.min(gap, Math.sqrt(best));
      if (best < 0.03 ** 2) depth = Math.max(depth, -along);
    }
    return { gap, depth };
  }

  const base = Float32Array.from(position.array), baseNormals = Float32Array.from(normal.array);
  const rows = [];
  for (const [name, data] of Object.entries(builds)) {
    if (data.vertices !== count) throw new Error(`${name} was prepared for another mesh`);
    const moved = new Int16Array(bytes(data.position).buffer), turned = new Int8Array(bytes(data.normal).buffer);
    const rest = base.map((value, i) => value + moved[i] * data.scale);
    const normals = baseNormals.map((value, i) => value + turned[i] * 2 / 127);
    const surface = [...lead.keys()].filter(i => Math.hypot(moved[i * 3], moved[i * 3 + 1], moved[i * 3 + 2]) * data.scale > 0.001);
    const row = { id, build: name, floor: [0, 0], hand: [0, 0], gap: [Infinity, Infinity], equipment: 0, equipmentAt: null };
    for (let k = 0; k <= samples; k++) {
      const time = viewer.getCurrentMotion().duration_s * k / samples;
      viewer.seek(time);
      viewer.scene.updateMatrixWorld(true);
      const poses = [pose(base, baseNormals), pose(rest, normals)];
      poses.forEach((posed, which) => {
        for (const i of surface) row.floor[which] = Math.max(row.floor[which], -posed.out[i * 3 + 1]);
        const { gap, depth } = hand(surface, posed);
        row.gap[which] = Math.min(row.gap[which], gap);
        row.hand[which] = Math.max(row.hand[which], depth);
      });
      // Equipment is fitted to the original. Follow each vertex from there to the build.
      const props = [];
      for (const group of groups) {
        if (!group.parent) continue;
        group.traverseVisible(object => {
          if (!object.isMesh) return;
          // A band or strap is one sheet. Count a crossing from either side.
          for (const material of [object.material].flat()) material.side = THREE.DoubleSide;
          props.push(object);
        });
      }
      for (const i of surface) {
        p.fromArray(poses[0].out, i * 3);
        const length = toward.fromArray(poses[1].out, i * 3).sub(p).length();
        ray.set(p, toward.normalize());
        ray.far = length;
        const [hit] = ray.intersectObjects(props, false);
        if (hit && length - hit.distance > row.equipment) {
          row.equipment = length - hit.distance;
          row.equipmentAt = `${lead[i]} at ${time.toFixed(2)} s`;
        }
      }
    }
    rows.push(row);
  }
  return rows;
}

const mm = metres => (metres * 1000).toFixed(1);
let failed = false;
console.log("| Movement | Build | Under floor, mm | Into equipment, mm | Nearest hand, mm | Hand in body, mm | Result |");
console.log("| --- | --- | --- | --- | --- | --- | --- |");
for (const row of rows) {
  const over = [];
  if ((row.floor[1] - row.floor[0]) * 1000 > LIMITS_MM.floor) over.push("floor");
  if (row.equipment * 1000 > LIMITS_MM.equipment) over.push(`equipment (${row.equipmentAt})`);
  if (row.hand[1] - row.hand[0] > LIMITS_MM.hand) over.push("hand");
  if (over.length && listed[row.id]?.includes(row.build)) failed = true;
  console.log(`| ${row.id} | ${row.build} | ${mm(row.floor[0])} to ${mm(row.floor[1])} | ${mm(row.equipment)} | `
    + `${mm(row.gap[0])} to ${mm(row.gap[1])} | ${row.hand[0].toFixed(1)} to ${row.hand[1].toFixed(1)} | `
    + `${over.length ? "Over: " + over.join(", ") : "Pass"} |`);
}
process.exit(failed ? 1 : 0);
