import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Triangle, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";

const clips = JSON.parse(readFileSync("dist/motions/manifest.json")).motions
  .filter(m => m.accessories?.some(a => a.kind === "thigh_band"));
// Points round the loop, left thigh then right. Rows across its width come first.
const AROUND = 36;
const KNEE = 0.474; // rest height of the knee joint, in metres

/** The band's outer gap on each thigh and how far skin passes through it, in mm. */
function reader(entry, clip) {
  const skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  const { position } = clip.mesh.geometry.attributes, index = clip.mesh.geometry.index.array;
  const faces = { L: [], R: [] };
  for (let i = 0; i < index.length; i += 3) {
    const corners = [0, 1, 2].map(k => skin.vertices[index[i + k]]);
    const side = corners[0].bone.at(-1);
    if (corners.every(v => /^(thigh|shin|patella)_/.test(v.bone) && v.bone.endsWith(side) && position.getY(v.i) > KNEE)) {
      faces[side].push(new Triangle(...corners.map(v => v.p)));
    }
  }
  const near = new Vector3();
  return time => {
    clip.action.time = time;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    const points = viewer.accessoryBindings.find(b => b.bandMesh).bandMesh.geometry.attributes.position;
    const rows = points.count / AROUND;
    const at = (i, row) => new Vector3().fromBufferAttribute(points, (i % AROUND) * rows + row);
    const outer = { L: [8, 9], R: [26, 27] }, gaps = {};
    for (const side of ["L", "R"]) {
      const middle = new Vector3();
      // The middle of the strip, whether or not a row runs there.
      for (const i of outer[side]) for (const row of [Math.floor((rows - 1) / 2), Math.ceil((rows - 1) / 2)]) middle.addScaledVector(at(i, row), 1 / 4);
      gaps[side] = 1000 * Math.min(...faces[side].map(f => f.closestPointToPoint(middle, near).distanceTo(middle)));
    }
    // Cut the skin and the band at the same heights and compare the outlines.
    const origin = at(0, 0), lateral = at(9, 0).sub(at(27, 0)).normalize();
    const up = lateral.clone().cross(at(18, 0).sub(origin)).normalize(), forward = lateral.clone().cross(up);
    const flat = p => { const d = p.clone().sub(origin); return [d.dot(lateral), d.dot(forward), d.dot(up)]; };
    const rings = Array.from({ length: rows }, (_, row) => Array.from({ length: AROUND }, (_, i) => flat(at(i, row))));
    const width = rings[rows - 1][0][2], skinFlat = [...faces.L, ...faces.R].map(f => [f.a, f.b, f.c].map(flat));
    let depth = 0;
    for (let k = 1; k < 16; k++) {
      const across = k / 16 * (rows - 1), row = Math.min(rows - 2, Math.floor(across)), t = across - row, height = width * k / 16;
      const ring = rings[row].map((p, i) => p.map((x, q) => x + (rings[row + 1][i][q] - x) * t));
      for (const f of skinFlat) for (let e = 0; e < 3; e++) {
        const a = f[e], b = f[(e + 1) % 3];
        if (a[2] > height === b[2] > height) continue;
        const s = (height - a[2]) / (b[2] - a[2]), x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s;
        let inside = false, distance = Infinity;
        for (const [i, p] of ring.entries()) {
          const q = ring[(i + 1) % AROUND], dx = q[0] - p[0], dy = q[1] - p[1];
          const u = Math.min(1, Math.max(0, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)));
          distance = Math.min(distance, Math.hypot(x - p[0] - u * dx, y - p[1] - u * dy));
          if (p[1] > y !== q[1] > y && x < p[0] + dx * (y - p[1]) / dy) inside = !inside;
        }
        if (!inside) depth = Math.max(depth, distance * 1000);
      }
    }
    return { ...gaps, depth };
  };
}

test("#217 the thigh band lies on both thighs at every half frame of every clip that uses it", async t => {
  assert.ok(clips.length >= 12);
  for (const entry of clips) await t.test(entry.id, async () => {
    const read = reader(entry, await loadClip(entry)), frames = Math.round(entry.duration_s * entry.fps * 2);
    const worst = { L: 0, R: 0, depth: 0 };
    for (let k = 0; k <= frames; k++) {
      const now = read(Math.min(k / entry.fps / 2, entry.duration_s));
      for (const key in worst) worst[key] = Math.max(worst[key], now[key]);
    }
    assert.ok(worst.L < 8 && worst.R < 8, `band stands ${worst.L.toFixed(1)} and ${worst.R.toFixed(1)} mm off the thighs`);
    assert.ok(worst.depth < 0.5, `skin passes ${worst.depth.toFixed(1)} mm through the band`);
  });
});
