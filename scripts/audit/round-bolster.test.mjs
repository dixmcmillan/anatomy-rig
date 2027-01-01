import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));

// Distance from the bolster's axis to a skin triangle, seen along the axis.
// A bolster lies across the leg, so its round section is all that matters.
function reach(tri, y, z) {
  let least = Infinity, turns = 0;
  for (const [i, a] of tri.entries()) {
    const b = tri[(i + 1) % 3], dy = b.y - a.y, dz = b.z - a.z;
    const u = Math.max(0, Math.min(1, ((y - a.y)*dy + (z - a.z)*dz) / (dy*dy + dz*dz || 1)));
    least = Math.min(least, Math.hypot(y - a.y - u*dy, z - a.z - u*dz));
    turns += Math.sign(dy*(z - a.z) - dz*(y - a.y));
  }
  return Math.abs(turns) === 3 ? 0 : least;
}

for (const [id, part, heel] of [
  ["short-arc-knee-extension", /^(thigh|shin|patella).*_R/, { down: [0, 6], up: [2, 3], rise: 0.1 }],
  ["banded-ankle-plantarflexion", /^shin.*_R/, { free: 0.02 }],
]) {
  test(id + " rests the right leg on a round bolster throughout the rep", async () => {
    const entry = motions.find(m => m.id === id);
    const { kind, position_m: [x, y, floor], size_m: [width, depth, height] } = entry.apparatus[0];
    const clip = await loadClip(entry), skin = skinReader(clip.mesh);
    const index = clip.mesh.geometry.index.array, faces = [];
    for (let i = 0; i < index.length; i += 3) faces.push([0, 1, 2].map(j => skin.vertices[index[i + j]]));
    for (const [t] of timeline(entry)) {
      clip.action.time = t;
      clip.mixer.update(0);
      clip.scene.updateMatrixWorld(true);
      skin.read();
      let gap = Infinity, bone;
      for (const face of faces) {
        const tri = face.map(v => v.p);
        if (tri.every(p => Math.abs(p.x - x) > width / 2) || tri.every(p => p.y > floor + 2*height)) continue;
        const d = reach(tri, floor + height / 2, -y) - height / 2;
        if (d < gap) [gap, bone] = [d, face[0].bone];
      }
      assert.ok(gap > -0.0005 && gap < 0.003, `bolster gap ${(gap*1000).toFixed(1)} mm at ${t} s`);
      assert.match(bone, part, "resting part at " + t);
      const low = Math.min(...skin.vertices.filter(v => v.bone === "hindfoot_R").map(v => v.p.y));
      if (heel.free) assert.ok(low > heel.free, "heel free at " + t);
      if (heel.down?.includes(t)) assert.ok(Math.abs(low) < 0.005, `heel down ${low} at ${t} s`);
      if (heel.up && t >= heel.up[0] && t <= heel.up[1]) assert.ok(low > heel.rise, `heel lift ${low} at ${t} s`);
    }
    assert.equal(kind, "foam_roller");
    assert.equal(depth, height, "round section");
    assert.equal(floor, 0, "bolster on the floor");
  });
}
