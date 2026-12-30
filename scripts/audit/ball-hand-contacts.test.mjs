import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { propReader } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

for (const [id, part, maxDepth] of [
  ["kneeling-ball-thoracic-cars", "hand", 12],
  ["half-kneeling-ball-twist-press", "hand", 8],
  ["seated-ball-adduction", "shin", 6],
]) {
  test(id + " keeps both contacts with shallow ball compression", async () => {
    const { peaks } = await scanMotion(id);
    const depth = peaks["ball:stability_ball0"];
    assert.ok(!depth || depth.value < maxDepth, JSON.stringify(depth));
    for (const side of ["L", "R"]) {
      const gap = peaks["attachment:stability_ball0/" + part + "_" + side];
      assert.ok(gap.value < 4, JSON.stringify(gap));
    }
  });
}

test("the carried block stays on the open left hand through depression and reset", async () => {
  const { peaks } = await scanMotion("seated-scapular-depression");
  assert.ok((peaks["box:yoga_block0"]?.value ?? 0) < 5);
  assert.ok(peaks["attachment:yoga_block0/hand_L"].value < 3);
});

// Probe the intended supports even where the motion holds them by pose alone.
// The audit measures the finite top on blocks and the cap for pole palms.
async function contacts(id, surface, effectors, check) {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const props = propReader(entry, clip, skin);
  const surfaces = effectors.map(effector => ({ surface, effector, contact: "palm" }));
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const gap = {};
    let depth = 0;
    props.sample({ surfaces }, (kind, name, meters) => {
      if (kind === "surface") gap[name.split("/")[1]] = meters * 1000;
      if ((kind === "box" || kind === "ball") && name === surface) depth = Math.max(depth, meters * 1000);
    });
    check(gap, depth, skin, t);
  }
}

test("prone shoulder circle keeps the chest and hugging hand on the fixed ball", async () => {
  await contacts("prone-ball-shoulder-car", "stability_ball", ["trunk", "hand_L"], (gap, depth, _, t) => {
    assert.ok(gap.hand_L > -8 && gap.hand_L < 4, `hug at ${t} s`);
    assert.ok(depth < 20 && gap.trunk <= 0, `chest support at ${t} s`);
  });
});

test("the lower palm presses the dowel and the other rests on its back", async () => {
  await contacts("seated-hip-ir-liftoff", "tension_dowel", ["hand_R"], (gap, _, skin, t) => {
    assert.ok(gap.hand_R < 2, `lower palm at ${t} s`);
    const { hand_L: upper, hand_R: lower } = skin.groups;
    const palm = side => skin.vertices.filter(v => v.bone === "hand_" + side);
    const right = palm("R");
    assert.ok(upper.low > lower.low && palm("L").some(a =>
      right.some(b => a.p.distanceToSquared(b.p) < 0.004 ** 2)), `stack at ${t} s`);
    assert.equal(insideCount(upper, lower) + insideCount(lower, upper), 0, `hands intersect at ${t} s`);
  });
});

test("the prone press stays on top of the pad including during the sustained effort", async () => {
  await contacts("prone-shoulder-abduction-pails", "pad", ["hand_R"], (gap, depth, _, t) => {
    assert.ok(depth < 5 && gap.hand_R < 3, `hand at ${t} s`);
  });
});

test("the swimmer clears the pads in both directions and keeps the torso down", async () => {
  const { checked, peaks, trace, columns } = await scanMotion("prone-block-swimmer");
  for (const pad of ["pad", "rear"]) {
    assert.ok(checked.includes("box:" + pad));
    assert.equal(peaks["box:" + pad], undefined);
  }
  assert.ok(trace.every(row => row[columns.indexOf("trunk")] < 10));
});
