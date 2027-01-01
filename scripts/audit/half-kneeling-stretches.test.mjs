import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { solid } from "./solids.mjs";

async function sample(id, check) {
  const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const viewer = equipment(entry, clip);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    check({ t, skin, viewer, bone, at: id + " at " + t });
  }
}

const press = "half-kneeling-ball-hip-flexor-stretch";
for (const id of ["half-kneeling-adductor-stretch", press]) {
  test(id + " keeps the rear knee, rear toes and lead foot planted through the tuck", async () => {
    let patches, start;
    await sample(id, ({ t, skin, bone, at }) => {
      const pelvis = bone("pelvis");
      const { shin_R, foot_R, foot_L } = skin.groups;
      if (!t) {
        start = pelvis;
        // The patella bone has no skin weights. Track skin near the knee joint
        // so a grounded ankle or a different patch rolling into view cannot pass.
        const knee = bone("shin_R");
        const patch = points => points.filter(p => p.y < 0.006).map(p => [p, p.clone()]);
        patches = {
          knee: patch(shin_R.points.filter(p => p.distanceTo(knee) < 0.06)),
          heel: patch(skin.vertices.filter(v => v.bone === "hindfoot_L").map(v => v.p)),
          rearToes: patch(skin.vertices.filter(v => /^toe_.*_R$/.test(v.bone)).map(v => v.p)),
          leadToes: patch(skin.vertices.filter(v => /^toe_.*_L$/.test(v.bone)).map(v => v.p)),
        };
      }
      for (const group of [shin_R, foot_R, foot_L])
        assert.ok(group.low >= -0.0002 && group.low < 0.0025, group.name + " " + at);
      for (const [name, points] of Object.entries(patches)) {
        patches[name] = points.filter(([p, q]) => p.y < 0.006 && Math.hypot(p.x - q.x, p.z - q.z) < 0.005);
        assert.ok(patches[name].length >= 3, name + " " + at);
      }
      if (t >= 1.4 && t <= 3.4)
        assert.ok(id === press ? pelvis.z > start.z + 0.008 : pelvis.y < start.y - 0.015, at);
    });
  });
}

// The lead foot is posed, not pinned, so the knee can leave the line of the foot.
test("the banded lunge keeps the lead foot still while the knee moves in and out", async () => {
  let sole, start, inward = 0, outward = 0;
  await sample("lunge-lateral-hip-distraction", ({ skin, bone, at }) => {
    const { shin_R, foot_R, foot_L } = skin.groups;
    for (const group of [shin_R, foot_R, foot_L])
      assert.ok(group.low >= -0.0005 && group.low < 0.003, group.name + " " + at);
    sole ??= foot_L.points.filter(p => p.y < 0.006);
    start ??= sole.map(p => p.clone());
    assert.ok(sole.every((p, i) => p.distanceTo(start[i]) < 0.003), "lead foot moves, " + at);
    const knee = bone("shin_L").x - bone("hindfoot_L").x;
    inward = Math.min(inward, knee);
    outward = Math.max(outward, knee);
  });
  assert.ok(inward < -0.05 && outward > 0.04, `knee ${inward} to ${outward} of the ankle`);
});

test("both hands cradle the ball with thumbs and fingers", async () => {
  let digits;
  await sample(press, ({ skin, viewer, at }) => {
    const ball = viewer.accessoryBindings[0].objs[0];
    const shell = solid(ball.children[0], "stability_ball");
    // Both thumbs alone used to satisfy the whole-hand attachment check.
    digits ??= ["L", "R"].flatMap(side =>
      ["thumb", "index", "middle", "ring", "pinky"].map(name => ({
        name: name + "_" + side,
        points: skin.vertices.filter(v => v.bone.startsWith(name + "_") && v.bone.endsWith(side)).map(v => v.p),
      })));
    for (const digit of digits)
      assert.ok(Math.abs(shell.distance(digit.points)) < 0.004, digit.name + " " + at);
  });
});

test("the ball reaches the wall during the hold and clears it on release", async () => {
  await sample(press, ({ t, viewer, at }) => {
    const ball = viewer.accessoryBindings[0].objs[0];
    const wall = viewer.apparatusGroup.children[0].children[0];
    // Include the raised equatorial seam on the ball and use the facing panel.
    const panel = new Box3().setFromObject(wall);
    const bounds = new Box3().setFromObject(ball, true);
    const center = bounds.getCenter(new Vector3());
    assert.ok(panel.min.x < center.x && center.x < panel.max.x &&
      panel.min.y < center.y && center.y < panel.max.y, "outside wall " + at);
    const gap = panel.min.z - bounds.max.z;
    assert.ok(gap >= 0, "through wall " + at);
    if (t >= 1.4 && t <= 3.4) assert.ok(gap < 0.002, "short of wall " + at);
    if (t === 0 || t === 5.2) assert.ok(gap > 0.025, "release " + at);
  });
});
