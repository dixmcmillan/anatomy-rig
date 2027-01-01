import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { CylinderGeometry, Mesh, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { drift, limits, outsideHull, pops, slipReader, supportSkin, surfaceDistance, unknownSupport } from "./drift.mjs";
import { convex } from "./solids.mjs";

const mm = x => Math.round(x*1000);

test("slip follows a slide as the patch turns over and ignores a roll and a pivot", () => {
  // A wheel of skin. Rolling moves its centre by angle times radius.
  const run = slideBy => {
    const points = Array.from({ length: 360 }, () => new Vector3());
    const contact = slipReader(points, p => p.y);
    let out;
    for (let k = 0; k <= 60; k++) {
      const a = k*Math.PI/60;
      points.forEach((p, i) => {
        const b = i*Math.PI/180 - a;
        p.set(0.1*a + slideBy*k/60 + 0.1*Math.sin(b), 0.1 - 0.1*Math.cos(b), 0);
      });
      out = contact.read();
    }
    return out;
  };
  assert.ok(mm(run(0).slip) <= 2);
  assert.ok(Math.abs(mm(run(0.05).slip) - 50) <= 2);

  const palm = [0, 1, 2, 3].map(i => new Vector3(i*0.02, 0, 0)), contact = slipReader(palm, p => p.y);
  contact.read();
  palm.forEach((p, i) => p.set(0, 0, i*0.02));
  const turned = contact.read();
  assert.equal(mm(turned.slip), 0);
  assert.ok(mm(turned.mean) > 20);
});

test("surface distance handles yaw, the far side of a wall, a pole and a bar", () => {
  const bench = surfaceDistance({ kind: "bench", position_m: [1, -2, 0], size_m: [0.3, 1.2, 0.4], yaw_deg: 90 });
  assert.equal(mm(bench(new Vector3(1.5, 0.41, 2))), 10);
  assert.equal(mm(bench(new Vector3(1, 0.4, 2.25))), 100);
  const wall = surfaceDistance({ kind: "wall", position_m: [0, 0.5, 0], size_m: [2, 0.08, 2.3] });
  assert.equal(mm(wall(new Vector3(0, 1, -0.45))), 10);
  const pole = surfaceDistance({ kind: "pole", position_m: [0, 0, 0], size_m: [0.03, 0.03, 1.5] });
  assert.equal(mm(pole(new Vector3(0.025, 1, 0))), 10);
  const bar = surfaceDistance({ kind: "bar", position_m: [0, 0, 2], size_m: [1.3, 0.03, 0.03] });
  assert.equal(mm(bar(new Vector3(0.4, 1.975, 0))), 10);
});

test("mass counts as supported only inside the hull of the contacts", () => {
  const feet = [[-0.1, 0], [0.1, 0], [-0.1, 0.25], [0.1, 0.25], [0, 0.1]].map(([x, z]) => new Vector3(x, 0, z));
  assert.equal(outsideHull(feet, new Vector3(0, 1, 0.1)), 0);
  assert.equal(mm(outsideHull(feet, new Vector3(0, 1, 0.33))), 80);
  assert.equal(mm(outsideHull(feet.slice(0, 1), new Vector3(0, 1, 0))), 100);
});

test("only an item that can carry weight from outside stops the balance check", () => {
  const why = more => unknownSupport({ prop: "none", ...more });
  for (const kind of ["thigh_band", "resistance_band", "dowel", "stability_ball", "slider"])
    assert.equal(why({ accessories: [{ kind }] }), undefined, kind);
  for (const kind of ["wall", "pole", "bar", "bench"]) assert.equal(why({ apparatus: [{ kind }] }), undefined, kind);
  assert.match(why({ prop: "trx" }), /straps/);
  assert.match(why({ accessories: [{ kind: "sled" }] }), /sled/);
  assert.match(why({ apparatus: [{ kind: "foam_roller" }] }), /roller/);
  assert.match(why({ accessories: [{ kind: "resistance_band" }], apparatus: [{ kind: "pole" }] }), /band/);
});

test("skin on a wall or a sliding disc widens the support, and a hanging body has none", () => {
  const wall = surfaceDistance({ kind: "wall", position_m: [0, 0.5, 0], size_m: [2, 0.08, 2.3] });
  const foot = [-0.1, 0.1].map(x => new Vector3(x, 0, 0)), hand = new Vector3(0, 1, -0.45), com = new Vector3(0, 1, -0.3);
  assert.equal(mm(outsideHull(supportSkin([...foot, hand], [], []).base, com)), 300);
  const leant = supportSkin([...foot, hand], [], [wall]);
  assert.equal(outsideHull(leant.base, com), 0);
  assert.ok(leant.lean);
  assert.deepEqual(supportSkin([hand], [], [wall]), { base: [], lean: false });

  const disc = new Mesh(new CylinderGeometry(0.105, 0.11, 0.012, 40));
  disc.position.set(0.5, 0.006, 0);
  disc.updateMatrixWorld();
  const shape = convex(disc), sole = new Vector3(0.5, 0.02, 0);
  assert.equal(supportSkin([sole], [], []).base.length, 0);
  assert.equal(supportSkin([sole], [p => shape.distance([p])], []).base.length, 1);
});

test("a one-sample pop stands out at the seam and a fast swing does not", () => {
  const swing = speed => Array.from({ length: 101 }, (_, k) => [Math.sin(2*Math.PI*speed*k/100), 0, 0]);
  assert.deepEqual(pops(swing(3), true), []);
  const snag = swing(1);
  snag[40] = [snag[40][0] + 0.02, 0, 0];
  const found = pops(snag, true);
  assert.equal(found.reduce((a, b) => b.value > a.value ? b : a).k, 40);
  const seam = swing(1);
  for (let k = 1; k < 101; k++) seam[k][0] += 0.03*k/100;
  assert.ok(pops(seam, true).some(p => p.k === 0));
  assert.deepEqual(pops(seam, false), []);
});

// The feet stand on the board's tread, not on the wedge beneath it.
test("a slant board is measured to its tread", { skip: !existsSync("dist/motions/slant-board-squat.glb") && "needs built clips" }, async () => {
  const report = await planted("slant-board-squat");
  assert.ok(report.checked.includes("sink"));
  assert.deepEqual(report.events.filter(e => e.name.endsWith("/wedge")), []);
});

// Start from a clip that scans clean and break one thing at a time.
const built = { skip: !existsSync("dist/motions/bodyweight-squat.glb") && "needs built clips" };
async function planted(id, change) {
  const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions.find(m => m.id === id);
  return drift(entry, JSON.parse(readFileSync("motions/" + id + ".json")), change);
}
const ramp = t => Math.min(1, Math.max(0, (t-0.5)/0.5));

test("a built squat is clean until its figure is slid, lifted, leant or jolted", built, async () => {
  const kinds = r => new Set(r.events.map(e => e.kind));
  assert.deepEqual((await planted("bodyweight-squat")).events, []);
  const slid = await planted("bodyweight-squat", ({ scene }, t) => { scene.position.x = 0.03*ramp(t); });
  for (const side of ["L", "R"]) {
    const e = slid.events.find(x => x.kind === "slip" && x.name === "foot_" + side + "/floor");
    assert.ok(Math.abs(e.value - 30) < 3, String(e.value));
  }
  const lifted = await planted("bodyweight-squat", ({ scene }, t) => { scene.position.y = 0.015*ramp(t); });
  assert.ok(lifted.events.some(e => e.kind === "gap" && Math.abs(e.value - 15) < 2));
  const leant = await planted("bodyweight-squat", ({ scene }, t) => { scene.rotation.x = 0.25*ramp(t); });
  assert.ok(kinds(leant).has("balance"));
  const jolt = await planted("bodyweight-squat", ({ scene }, t) => { scene.position.x = Math.abs(t-1) < 0.01 ? 0.02 : 0; });
  assert.ok(jolt.events.some(e => e.kind === "pop" && Math.abs(e.t-1) < 0.05 && e.value > limits.pop));
});

test("built clips with an item report what their balance rests on", { skip: !existsSync("dist/motions/pull-up.glb") && "needs built clips" }, async () => {
  const balance = async id => {
    const { balance, events } = await planted(id);
    return [balance, events.some(e => e.kind === "balance")];
  };
  assert.deepEqual(await balance("band-pull-apart"), ["floor", false]);
  assert.deepEqual(await balance("standing-slider-adduction"), ["floor and a wall, pole or bar", false]);
  assert.deepEqual(await balance("pull-up"), ["not judged: nothing on the floor", false]);
  assert.deepEqual(await balance("forward-sled-drag"), ["not judged: straps, landmine, sled or cane", false]);
});
