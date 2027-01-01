#!/usr/bin/env node
// Measure what each figure build changes against the original
// through a whole rep: how far the drawn surface goes under the floor, how much
// of it is pressed flat there, how far it enters or leaves equipment, and how close
// each hand comes to the rest of the body. It selects each build in the viewer
// and reads the surface back, then renders the figure from the side to confirm
// that the shader draws the same depth.
// The skeleton, hands and feet are shared, so grips, fingertips and foot
// contacts cannot differ, except that the viewer carries a hand resting on the
// body with the build's skin. The check reports how far. See docs/figure-builds.md.
//
// Usage: node scripts/check_figure_builds.mjs [--samples 32] [--coverage [--check]] [movement-id ...]
// Without IDs it checks the movements and builds offered in
// viewer/src/figure-builds/motions.json and fails when one exceeds a limit.
// With IDs it reports every build for those movements, to qualify a new one.
// With --coverage it measures every build, offered or not, on each reviewed
// movement and writes docs/figure-builds/coverage.md. Add --check to compare
// with that file instead and fail when it is out of date.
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
// "Pressed" is how much added surface the viewer lays flat on the floor. Nothing
// deeper than its limit has been reviewed by eye. "Drawn" is how far the
// rendered depth may differ from the measured one.
// Listed builds add at most 8.7 mm of clearance. The two known losses of
// upper-back support add at least 12.3 mm.
// "Carried" is how far a resting hand's wrist moves with the skin. Further, or
// faster in mm/s, and the hand slides over the body instead of resting on it.
export const LIMITS_MM = { floor: 5, pressed: 25, equipment: 5, equipmentGap: 10, hand: 5, carried: 30, carriedSpeed: 60, drawn: 1 };
// A hand's depth is read against surface vertices within this distance of it.
const HAND_REACH_M = 0.03;

// Reviewed movements that offer no other build. Coverage lists why.
const NOT_OFFERED = ["seated-shin-grab-stretch", "side-lying-hip-ir-isometric"];
// Builds within the limits that the review by eye turned down.
const DECLINED = {
  "side-lying-clamshell waist": "Within the limits. Turned down by eye: the left forearm sinks into the waist",
  "side-lying-adduction-extension waist": "Within the limits. Turned down by eye: the left thumb sinks into the waist",
  "side-lying-hip-ir-isometric waist": "Within the limits. Turned down by eye: the left thumb sinks into the waist",
};
const COVERAGE = path.join(ROOT, "docs", "figure-builds", "coverage.md");

const args = process.argv.slice(2);
const flag = name => args.includes(name) && !!args.splice(args.indexOf(name), 1);
const coverage = flag("--coverage"), check = flag("--check");
const at = args.indexOf("--samples");
const samples = at < 0 ? 32 : Number(args.splice(at, 2)[1]);
const listed = JSON.parse(fs.readFileSync(path.join(BUILDS, "motions.json"), "utf8"));
if (check && !coverage || coverage && args.length) throw new Error("--check needs --coverage, which takes no movement IDs");
const ids = coverage ? [...Object.keys(listed), ...NOT_OFFERED] : args.length ? args : Object.keys(listed);
const builds = ["fuller", "female", "soft_torso", "waist", "legs"];

const TYPES = { ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".glb": "model/gltf-binary" };
const PAGE = `<!doctype html><script type="importmap">${JSON.stringify({
  imports: { three: "/three/build/three.module.js", "three/": "/three/" },
})}</script><div id="stage" style="width:64px;height:64px"></div>`;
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

// Each browser renders in software on its own core.
const queue = [...ids.entries()], results = [];
async function work() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("pageerror", error => console.error(String(error)));
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  for (let next; (next = queue.shift());) {
    const [index, id] = next;
    results[index] = await page.evaluate(measure, { id, builds: coverage || args.length ? builds : listed[id], samples, reach: HAND_REACH_M });
    console.error("checked", id);
  }
  await browser.close();
}
await Promise.all(Array.from({ length: Math.min(3, ids.length) }, work));
server.close();
const rows = results.flat();

async function measure({ id, builds, samples, reach }) {
  const THREE = await import("three");
  const { MovementViewer } = await import("/lib/index.js");
  const viewer = window.viewer ??= new MovementViewer(document.getElementById("stage"), { autoPlay: false });
  if (!window.ready) {
    await viewer.loadManifest("/assets/motions/manifest.json", "/assets");
    window.ready = true;
  }
  await viewer.loadMotion(id);
  const offers = MovementViewer.prototype.getFigureBuilds.call(viewer);
  // Qualify a build before motions.json offers it.
  viewer.getFigureBuilds = () => ["original", ...builds];
  viewer.pause();
  const body = viewer.currentRoot.getObjectByName("AnatomyFigure");
  const { position, normal, skinIndex, skinWeight } = body.geometry.attributes;
  const count = position.count;
  const bones = body.skeleton.bones.map(bone => bone.name);
  const lead = Array.from({ length: count }, (_, i) => {
    let best = 0;
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k;
    return bones[skinIndex.getComponent(i, best)];
  });
  const HAND = /^(hand|palm|thumb|index|middle|ring|pinky)/, ARM = /^(clavicle|scapula|upper_arm|forearm)/;
  const hands = [...lead.keys()].filter(i => HAND.test(lead[i])).filter((_, k) => k % 3 === 0);
  // Neighbouring bones of one region: a slimmer build can rest on either.
  const region = lead.map(name => name.replace(/_(twist|lower|mid|upper)(?=_|$)/g, ""));
  const groups = [viewer.propGroup, viewer.apparatusGroup, viewer.accessoryGroup, viewer.barbellGroup, viewer.trxGroup].filter(Boolean);
  const ray = new THREE.Raycaster();
  const p = new THREE.Vector3(), q = new THREE.Vector3(), toward = new THREE.Vector3();

  // World positions the viewer draws at the current pose.
  function pose() {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) body.getVertexPosition(i, p).applyMatrix4(body.matrixWorld).toArray(out, i * 3);
    return out;
  }
  // The same vertex before the floor presses it flat.
  const free = (i, target) => THREE.SkinnedMesh.prototype.getVertexPosition.call(body, i, target).applyMatrix4(body.matrixWorld);
  // How far a point sits out along the posed normal of vertex i, in metres.
  function along(i, out, point) {
    THREE.Mesh.prototype.getVertexPosition.call(body, i, p);
    q.fromBufferAttribute(normal, i).multiplyScalar(0.001).add(p);
    body.applyBoneTransform(i, p).applyMatrix4(body.matrixWorld);
    body.applyBoneTransform(i, q).applyMatrix4(body.matrixWorld).sub(p).normalize();
    return (out[point * 3] - out[i * 3]) * q.x + (out[point * 3 + 1] - out[i * 3 + 1]) * q.y + (out[point * 3 + 2] - out[i * 3 + 2]) * q.z;
  }

  function worldTriangles(mesh) {
    const { index, attributes } = mesh.geometry;
    const points = attributes.position.clone().applyMatrix4(mesh.matrixWorld);
    const vertex = k => index ? index.getX(k) : k;
    const triangles = [];
    for (let k = 0; k < (index ?? points).count; k += 3) {
      const triangle = new THREE.Triangle().setFromAttributeAndIndices(points, vertex(k), vertex(k + 1), vertex(k + 2));
      triangles.push({ triangle, box: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]) });
    }
    return triangles;
  }

  // Compare the nearest points of each region to the same equipment mesh.
  // The point of contact can move to a neighbouring vertex on the build.
  const parts = Object.entries(Object.groupBy(lead.keys(), i => region[i]));
  // `fitted` holds equipment that changes with the build, as Original wears it.
  function equipmentGaps(mesh, poses, row, at, fitted) {
    const near = 0.005;
    const shape = { box: new THREE.Box3().setFromObject(mesh) };
    function closest(vertices, out, best, shape) {
      for (const i of vertices) {
        p.fromArray(out, i * 3);
        if (shape.box.distanceToPoint(p) >= best) continue;
        shape.triangles ??= worldTriangles(mesh);
        for (const { triangle, box } of shape.triangles) {
          if (box.distanceToPoint(p) < best) best = Math.min(best, triangle.closestPointToPoint(p, q).distanceTo(p));
        }
      }
      return best;
    }
    for (const [part, vertices] of parts) {
      // A region the build leaves alone, such as a hand on a grip, has no gap.
      if (!fitted && vertices.every(i => [0, 1, 2].every(k => poses[0][i * 3 + k] === poses[1][i * 3 + k]))) continue;
      const original = closest(vertices, poses[0], near, fitted ?? shape);
      if (original >= near) continue;
      const gap = closest(vertices, poses[1], Infinity, shape) - original;
      if (gap > row.equipmentGap) {
        row.equipmentGap = gap;
        row.equipmentGapAt = at(part);
      }
    }
  }

  // Each hand against the changed surface elsewhere on the body: the distance
  // to its nearest vertex, and how deep the hand sits under that surface.
  // Search outward along one axis and stop once it alone exceeds the best.
  function hand(surface, out) {
    let gap = Infinity, depth = 0;
    for (const side of ["_L", "_R"]) {
      const others = surface.filter(s => !(lead[s].endsWith(side) && (HAND.test(lead[s]) || ARM.test(lead[s]))))
        .sort((a, b) => out[a * 3] - out[b * 3]);
      const xs = Float32Array.from(others, s => out[s * 3]);
      for (const h of hands) {
        if (!lead[h].endsWith(side) || !others.length) continue;
        const x = out[h * 3], y = out[h * 3 + 1], z = out[h * 3 + 2];
        let start = 0, end = xs.length;
        while (start < end) { const middle = (start + end) >> 1; if (xs[middle] < x) start = middle + 1; else end = middle; }
        let best = Infinity, nearest = -1;
        for (const step of [-1, 1]) {
          for (let k = step < 0 ? start - 1 : start; k >= 0 && k < xs.length && (xs[k] - x) ** 2 < best; k += step) {
            const s = others[k];
            const d = (x - out[s * 3]) ** 2 + (y - out[s * 3 + 1]) ** 2 + (z - out[s * 3 + 2]) ** 2;
            if (d < best) { best = d; nearest = s; }
          }
        }
        gap = Math.min(gap, Math.sqrt(best));
        if (best < reach ** 2) depth = Math.max(depth, -along(nearest, out, h));
      }
    }
    return { gap, depth };
  }

  // Render only the figure, from the side, in the 60 mm below the floor.
  const WIDTH = 1024, HEIGHT = 120, BELOW = 0.06;
  const target = new THREE.WebGLRenderTarget(WIDTH, HEIGHT), pixels = new Uint8Array(WIDTH * HEIGHT * 4);
  const camera = new THREE.OrthographicCamera(-2, 2, 0, -BELOW, 0.1, 20);
  camera.layers.set(5);
  body.layers.enable(5);
  function drawn() {
    const { renderer, scene } = viewer;
    const background = scene.background, alpha = renderer.getClearAlpha();
    viewer.pelvisBone.getWorldPosition(p);
    camera.position.set(p.x, 0, p.z + 10);
    camera.updateMatrixWorld();
    scene.background = null;
    renderer.setClearAlpha(0);
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, WIDTH, HEIGHT, pixels);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    renderer.setClearAlpha(alpha);
    scene.background = background;
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
      if (pixels[i * 4 + 3]) return BELOW * (1 - Math.floor(i / WIDTH) / HEIGHT);
    }
    return 0;
  }
  async function select(name) {
    const { version } = position;
    if (!viewer.setFigureBuild(name)) throw new Error(`${id} refused ${name}`);
    for (let k = 0; k < 1000 && position.version === version; k++) await new Promise(resolve => setTimeout(resolve, 5));
    if (viewer.getFigureBuild() !== name || position.version === version) throw new Error(`${name} did not load for ${id}`);
  }
  function seek(k) {
    const time = viewer.getCurrentMotion().duration_s * k / samples;
    viewer.seek(time);
    viewer.scene.updateMatrixWorld(true);
    return time;
  }

  // The thigh band refits to the build's skin. Keep the shape Original wears, and
  // look for skin outside the band along a line from the thigh bone.
  const bands = viewer.accessoryBindings.map(binding => binding.bandMesh).filter(Boolean);
  const fitted = [];
  const wear = mesh => {
    mesh.updateWorldMatrix(true, false);
    mesh.geometry.computeBoundingBox();
    return { box: new THREE.Box3().setFromObject(mesh), triangles: worldTriangles(mesh) };
  };
  const femurs = Object.fromEntries(["_L", "_R"].map(side => [side, ["thigh", "shin"].map(name => viewer.currentRoot.getObjectByName(name + side))]));
  function throughBand(surface, out, row, at) {
    const lines = {};
    for (const [side, ends] of Object.entries(femurs)) lines[side] = new THREE.Line3(...ends.map(bone => bone.getWorldPosition(new THREE.Vector3())));
    for (const i of surface) {
      if (!/^(thigh|patella)_/.test(lead[i])) continue;
      p.fromArray(out, i * 3);
      lines[lead[i].slice(-2)].closestPointToPoint(p, true, q);
      const length = q.distanceTo(p);
      ray.set(q, toward.subVectors(p, q).normalize());
      ray.far = length;
      const [hit] = ray.intersectObjects(bands, false);
      if (hit && length - hit.distance > row.equipment) {
        row.equipment = length - hit.distance;
        row.equipmentAt = at(lead[i]);
      }
    }
  }

  const base = Float32Array.from(position.array);
  const wrists = () => ["hand_L", "hand_R"].map(name => viewer.currentRoot.getObjectByName(name).getWorldPosition(new THREE.Vector3()));
  const neutral = [], held = [];
  for (let k = 0; k <= samples; k++) { seek(k); neutral.push(pose()); held.push(wrists()); fitted.push(bands.map(wear)); }
  const rows = [];
  for (const name of builds) {
    await select(name);
    const shift = i => Math.hypot(...[0, 1, 2].map(k => position.array[i * 3 + k] - base[i * 3 + k]));
    const surface = [...lead.keys()].filter(i => shift(i) > 0.001);
    const row = {
      id, build: name, offered: offers.includes(name), floor: [0, 0], hand: [0, 0], gap: [Infinity, Infinity], drawn: 0,
      pressed: 0, pressedAt: "", lifted: 0, liftedAt: "", equipment: 0, equipmentAt: null,
      equipmentGap: 0, equipmentGapAt: "", carried: 0, carriedSpeed: 0,
    };
    let last;
    for (let k = 0; k <= samples; k++) {
      const time = seek(k), poses = [neutral[k], pose()];
      const at = name => `${name} at ${time.toFixed(2)} s`;
      poses.forEach((out, which) => {
        for (const i of surface) row.floor[which] = Math.max(row.floor[which], -out[i * 3 + 1]);
        const { gap, depth } = hand(surface, out);
        row.gap[which] = Math.min(row.gap[which], gap);
        row.hand[which] = Math.max(row.hand[which], depth);
      });
      const carried = wrists().map((wrist, i) => wrist.sub(held[k][i]));
      carried.forEach((by, i) => {
        row.carried = Math.max(row.carried, by.length());
        if (last) row.carriedSpeed = Math.max(row.carriedSpeed, by.distanceTo(last[i]) * samples / viewer.getCurrentMotion().duration_s);
      });
      last = carried;
      const lows = [{}, {}];
      let deepest = 0;
      for (let i = 0; i < count; i++) {
        const y = poses[1][i * 3 + 1];
        deepest = Math.max(deepest, -y);
        lows.forEach((low, which) => { low[region[i]] = Math.min(low[region[i]] ?? Infinity, poses[which][i * 3 + 1]); });
        if (y > 0.0001) continue;
        const pressed = y - free(i, p).y;
        if (pressed > row.pressed) { row.pressed = pressed; row.pressedAt = at(lead[i]); }
      }
      // A slimmer build can leave the floor where Original rests on it.
      for (const [part, low] of Object.entries(lows[0])) {
        if (low < 0.002 && lows[1][part] - Math.max(0, low) > row.lifted) {
          row.lifted = lows[1][part] - Math.max(0, low);
          row.liftedAt = at(part);
        }
      }
      row.drawn = Math.max(row.drawn, Math.abs(drawn() - deepest));
      // Equipment is fitted to the original. Follow each vertex from there to the build.
      const props = [];
      for (const group of groups) {
        if (!group.parent) continue;
        group.traverseVisible(object => {
          if (!object.isMesh) return;
          // A band or strap is one sheet. Count a crossing from either side.
          for (const material of [object.material].flat()) material.side = THREE.DoubleSide;
          const band = bands.indexOf(object);
          if (band < 0) props.push(object);
          else {
            object.geometry.computeBoundingBox();
            object.geometry.computeBoundingSphere();
          }
          equipmentGaps(object, poses, row, at, fitted[k][band]);
        });
      }
      if (bands.length) throughBand(surface, poses[1], row, at);
      for (const i of props.length ? surface : []) {
        p.fromArray(poses[0], i * 3);
        const length = toward.fromArray(poses[1], i * 3).sub(p).length();
        ray.set(p, toward.normalize());
        ray.far = length;
        const [hit] = ray.intersectObjects(props, false);
        if (hit && length - hit.distance > row.equipment) {
          row.equipment = length - hit.distance;
          row.equipmentAt = at(lead[i]);
        }
      }
    }
    rows.push(row);
  }
  target.dispose();
  return rows;
}

const mm = metres => (metres * 1000).toFixed(1).replace(/^-0\.0$/, "0.0");
const where = (metres, at) => mm(metres) + (metres > 0.001 ? ` (${at})` : "");
for (const row of rows) {
  const over = row.over = [];
  if ((row.floor[1] - row.floor[0]) * 1000 > LIMITS_MM.floor) over.push("floor");
  if (row.pressed * 1000 > LIMITS_MM.pressed) over.push("pressed");
  if (row.drawn * 1000 > LIMITS_MM.drawn) over.push(`drawn depth differs by ${mm(row.drawn)}`);
  if (row.equipment * 1000 > LIMITS_MM.equipment) over.push(`equipment (${row.equipmentAt})`);
  if (row.equipmentGap * 1000 > LIMITS_MM.equipmentGap) over.push(`equipment gap (${row.equipmentGapAt})`);
  if ((row.hand[1] - row.hand[0]) * 1000 > LIMITS_MM.hand) over.push("hand in body");
  // Depth is only read near the surface, so a hand this deep cannot be compared.
  else if (row.hand[1] > HAND_REACH_M * 0.9) over.push("hand too deep to compare");
  if (row.carried * 1000 > LIMITS_MM.carried) over.push("hand carried too far");
  if (row.carriedSpeed * 1000 > LIMITS_MM.carriedSpeed) over.push(`hand slides at ${Math.round(row.carriedSpeed * 1000)} mm/s`);
}
let failed = rows.some(row => row.over.length && row.offered);
if (coverage) {
  const text = coverageText();
  if (check) {
    const stale = differences(fs.existsSync(COVERAGE) ? fs.readFileSync(COVERAGE, "utf8") : "", text);
    for (const line of stale) console.error(line);
    if (stale.length) console.error("docs/figure-builds/coverage.md is out of date. Run node scripts/check_figure_builds.mjs --coverage");
    failed ||= stale.length > 0;
  } else {
    fs.mkdirSync(path.dirname(COVERAGE), { recursive: true });
    fs.writeFileSync(COVERAGE, text);
  }
} else {
  console.log("| Movement | Build | Under floor, mm | Pressed flat, mm | Lifted off floor, mm | Into equipment, mm | Equipment gap, mm | Nearest hand, mm | Hand in body, mm | Hand carried, mm | Result |");
  console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const row of rows) {
    console.log(`| ${row.id} | ${row.build} | ${mm(row.floor[0])} to ${mm(row.floor[1])} | ${where(row.pressed, row.pressedAt)} | ${where(row.lifted, row.liftedAt)} | ${mm(row.equipment)} | `
      + `${where(row.equipmentGap, row.equipmentGapAt)} | ${mm(row.gap[0])} to ${mm(row.gap[1])} | ${mm(row.hand[0])} to ${mm(row.hand[1])} | ${mm(row.carried)} | `
      + `${row.over.length ? "Over: " + row.over.join(", ") : "Pass"} |`);
  }
}

function coverageText() {
  const LABELS = { fuller: "Fuller figure", female: "Female frame", soft_torso: "Softer torso", waist: "Fuller waist", legs: "Fuller legs" };
  const total = test => rows.filter(test).length;
  const line = cells => `| ${cells.join(" | ")} |`;
  const count = (label, mine) => line([label, total(row => mine(row) && row.offered && !row.over.length), total(row => mine(row) && row.offered && row.over.length),
    total(row => mine(row) && !row.offered && row.over.length), total(row => mine(row) && !row.offered && !row.over.length)]);
  return `# Figure build coverage

Generated by \`node scripts/check_figure_builds.mjs --coverage\`. Do not edit by hand. [Figure builds](../figure-builds.md#coverage) explains the check and its limits.

The check covers ${ids.length} movements at ${samples + 1} instants each. Any movement not listed here offers only **Original** because no other build has been reviewed on it.

| Build | Offered, passes | Offered, fails | Not offered, fails | Not offered, passes |
| --- | --- | --- | --- | --- |
${builds.map(name => count(LABELS[name], row => row.build === name)).join("\n")}
${count("All", () => true)}

## Every movement and build

Each value is the largest difference from Original at the same instant, in mm, with the region and time in brackets where it exceeds 1 mm. **Nearest hand** is the change in the smallest distance from a hand to the changed surface, so a negative value is closer.

| Movement | Build | Offered | Contact | Deeper under floor | Pressed flat | Lifted off floor | Into equipment | Equipment gap | Nearest hand | Hand deeper in body | Hand carried | Why not offered |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.map(row => line([`\`${row.id}\``, LABELS[row.build], row.offered ? "Yes" : "No", row.over.length ? "Fails" : "Passes",
    mm(Math.max(0, row.floor[1] - row.floor[0])), where(row.pressed, row.pressedAt), where(row.lifted, row.liftedAt), where(row.equipment, row.equipmentAt),
    where(row.equipmentGap, row.equipmentGapAt), mm(row.gap[1] - row.gap[0]), mm(Math.max(0, row.hand[1] - row.hand[0])), mm(row.carried),
    row.offered ? "" : row.over.length ? `Over the limit: ${row.over.join(", ")}` : DECLINED[`${row.id} ${row.build}`] ?? "Within the limits, not reviewed by eye"])).join("\n")}
`;
}

// Lines that differ. A rebuilt clip can shift a reading slightly or move a tied
// peak, so allow 0.3 mm and ignore the bracketed region and time.
function differences(saved, fresh) {
  const split = text => text.trimEnd().split("\n").map(line => line.replace(/ \([^)|]* at [\d.]+ s\)/g, "").split(/(-?\d+\.\d+)/));
  const a = split(saved), b = split(fresh), out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const same = a[i]?.length === b[i]?.length && a[i].every((part, k) => k % 2 ? Math.abs(part - b[i][k]) < 0.301 : part === b[i][k]);
    if (!same) out.push(`- ${a[i]?.join("") ?? ""}\n+ ${b[i]?.join("") ?? ""}`);
  }
  return out;
}
process.exit(failed ? 1 : 0);
