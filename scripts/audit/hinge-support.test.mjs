import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { freeWeightReader } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";
import { measureSupports } from "./support-intent.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const motion = id => motions.find(m => m.id === id);
const position = obj => obj.getWorldPosition(new Vector3());

// World metres, +Z forward. Read the rendered weights, including their
// offsets from the wrist. The GLB contains only the animated figure.
async function checkLoads(id, check) {
  const entry = motion(id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const readLoads = freeWeightReader(entry, clip);
  const leg = v => /^(thigh|shin|patella|pelvis)/.test(v.bone);
  const legs = skin.vertices.filter(leg).map(v => v.p);
  const triangles = [], bounds = new Box3();
  if (id === "seated-loaded-hip-flexion") {
    // Include mixed faces where the thigh meets the knee.
    const index = clip.mesh.geometry.index.array;
    for (let i = 0; i < index.length; i += 3) {
      const face = [0, 1, 2].map(j => skin.vertices[index[i + j]]);
      if (face.some(leg)) triangles.push(face.map(v => v.p));
    }
    assert.ok(triangles.length);
  }
  const bone = name => position(clip.scene.getObjectByName(name));
  const bar = entry.prop === "barbell";
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const loads = readLoads();
    assert.equal(loads.length, entry.accessories?.[0].attach === "both_hands" ? 2 : 1);
    for (const { pieces, hands, width } of loads) {
      assert.equal(pieces.length, bar ? 1 : 5);
      const center = position(pieces[0]);
      for (const piece of pieces) {
        assert.equal(piece.geometry.type, "CylinderGeometry");
        assert.ok(piece.getWorldScale(new Vector3()).distanceTo(new Vector3(1, 1, 1)) < 1e-5);
        const shape = convex(piece);
        if (piece === pieces[0]) {
          for (const side of hands)
            assert.ok(shape.distance(skin.groups["hand_" + side].points) < 0.002, side + " grip at " + t);
        }
        for (const face of triangles) {
          if (bounds.setFromPoints(face).intersectsBox(shape.bounds))
            assert.ok(!shape.intersectsTriangle(face), "dumbbell crosses skin at " + t);
        }
        assert.ok(shape.distance(legs, false, 0.003) > 0.001, id + " leg clearance at " + t);
      }
      check({ t, center, side: hands[0], width, skin, bone });
    }
  }
}

test("seated dumbbell stays beside the rising knee without cutting into either leg", async () => {
  await checkLoads("seated-loaded-hip-flexion", ({ t, center, skin, bone }) => {
    const knee = bone("shin_R");
    assert.ok(center.x < knee.x && Math.abs(center.z - knee.z) < 0.04, "beside knee at " + t);
    assert.ok(Math.abs(skin.groups.foot_L.low) < 0.002 && skin.groups.foot_R.low > 0.07);
    if (t >= 1.4 && t <= 2) assert.ok(skin.groups.foot_R.low > 0.25 && center.y > 0.83);
  });
});

for (const [id, turn] of [
  ["barbell-romanian-deadlift", 2],
  ["suitcase-hip-hinge", 2],
  ["dumbbell-stiff-leg-deadlift", 2.3],
]) {
  test(id + " lowers the load over the feet with the hips moving back", async () => {
    let start;
    assert.ok(motion(id).phases.some(p => p.t === turn));
    await checkLoads(id, ({ t, center, skin, bone, side, width }) => {
      const hip = bone("pelvis");
      start ??= { hip, center, width };
      for (const s of ["L", "R"]) {
        const foot = skin.groups["foot_" + s];
        assert.ok(Math.abs(foot.low) < 0.003, s + " foot at " + t);
        assert.ok(center.z >= foot.box.min.z && center.z <= foot.box.max.z, "load at " + t);
      }
      if (width !== undefined) {
        assert.ok(Math.abs(width - start.width) < 0.005, "grip width at " + t);
      } else {
        assert.ok(Math.abs(center.z - bone("upper_arm_" + side).z) < 0.09, "hanging arm at " + t);
      }
      if (t === turn) assert.ok(start.hip.z - hip.z > 0.15 && start.center.y - center.y > 0.24);
    });
  });
}

for (const [id, turn] of [
  ["kickstand-hip-hinge", 2.667],
  ["kickstand-kettlebell-deadlift", 2.667],
  ["kickstand-dumbbell-hinge", 2.667],
]) {
  test(id + " keeps the rear toes down and heel raised through the hinge", async () => {
    let start, heel, toes;
    assert.ok(motion(id).phases.some(p => p.t === turn));
    await measureSupports(motion(id), [], (t, skin, scene) => {
      heel ??= skin.vertices.filter(v => v.bone === "hindfoot_R");
      toes ??= skin.vertices.filter(v => /^toe_.*_R$/.test(v.bone));
      const pelvis = position(scene.getObjectByName("pelvis"));
      start ??= pelvis;
      assert.ok(Math.abs(skin.groups.foot_L.low) < 0.003, "front sole at " + t);
      assert.ok(heel.length && heel.every(v => v.p.y > 0.05), "rear heel at " + t);
      assert.ok(Math.abs(Math.min(...toes.map(v => v.p.y))) < 0.001, "rear toes at " + t);
      if (t === turn) assert.ok(pelvis.z < start.z - 0.025, "hips back");
    });
  });
}

test("single-leg RDL clears the floor on the way out and back", async () => {
  await measureSupports(motion("single-leg-romanian-deadlift"), [], (t, { groups }) => {
    assert.ok(Math.abs(groups.foot_R.low) < 0.002, "stance at " + t);
    assert.ok(groups.foot_L.low > 0.003, "free toes at " + t);
    if (t === 4) assert.ok(groups.foot_L.low > 0.55);
  });
});

for (const id of ["seated-ball-adduction", "banded-glute-bridge"]) {
  test(id + " keeps both feet planted as the knee spacing changes", async () => {
    const entry = motion(id);
    const bridge = id === "banded-glute-bridge";
    const checks = ["foot_L", "foot_R"].map(part => ({
      part, surface: "floor", start: 0, end: entry.duration_s,
    }));
    if (bridge) checks.push({ ...checks[0], part: "thoracic" });
    else checks.push({ ...checks[0], part: "sit_bones", surface: "bench" });
    let start;
    await measureSupports(entry, checks, (t, _, scene) => {
      const bone = name => position(scene.getObjectByName(name));
      const width = bone("shin_L").x - bone("shin_R").x;
      const height = bone("pelvis").y;
      start ??= { width, height };
      if (t === entry.phases.find(p => p.label === "Hold").t) {
        if (bridge) assert.ok(width > start.width + 0.13 && height > start.height + 0.12);
        else assert.ok(width < start.width - 0.05);
      }
    });
    for (const row of checks) {
      assert.ok(!row.unknown && row.samples.every(p => Math.abs(p.mm) < 4), row.part);
      if (row.part.startsWith("foot")) assert.ok(row.travel?.slide < 12, row.part + " travel");
    }
  });
}
