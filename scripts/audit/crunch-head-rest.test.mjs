import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull, surfaceDistance } from "./drift.mjs";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex } from "./solids.mjs";

// Between reps these two used to hold the head 66 mm up and balance on the
// seat and low back.
const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const parts = {
  head: /^head$/,
  "upper back": /^(spine_thoracic_upper|scapula)/,
  ribs: /^(spine_thoracic|scapula)/,
  "low back": /^spine_lumbar/,
  seat: /^pelvis$/,
  "left elbow": /^(upper_arm|forearm).*_L$/,
  "right elbow": /^(upper_arm|forearm).*_R$/,
  "left calf": /^(shin|hindfoot).*_L$/,
  "right calf": /^(shin|hindfoot).*_R$/,
};

// Curl right from 0 s and left from 2.3 s, with the top at 1.2 and 3.5 s.
async function visit(id, check) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry), skin = skinReader(clip.mesh);
  const mass = massReader(clip.scene), centre = new Vector3();
  const bench = entry.apparatus?.length ? surfaceDistance(entry.apparatus[0]) : () => Infinity;
  const groups = Object.entries(parts).map(([name, own]) => {
    const points = skin.vertices.filter(v => own.test(v.bone)).map(v => v.p);
    assert.ok(points.length, name);
    return [name, points];
  });
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    const height = name => 1000*Math.min(...groups.find(g => g[0] === name)[1].map(p => p.y));
    const down = (...names) => {
      for (const name of names) {
        const low = height(name);
        assert.ok(low > -1 && low < 6, `${name} ${low.toFixed(1)} mm from the floor at ${t} s`);
      }
    };
    down("ribs", "low back", "seat");
    const base = skin.vertices.filter(v => v.p.y < 0.015 || bench(v.p) < 0.015).map(v => v.p);
    const off = 1000*outsideHull(base, mass(centre));
    assert.ok(off < 1, `${off.toFixed(0)} mm off balance at ${t} s`);
    if ([0, 2.3, 4.6].includes(t)) down("head", "upper back");
    if ([1.2, 3.5].includes(t)) assert.ok(height("head") > 150, `head only ${height("head").toFixed(0)} mm up at ${t} s`);
    check({ t, down, clip, entry, skin, groups: Object.fromEntries(groups), bench });
  }
}

test("thoracic-twist-crunch lies back between reps with both calves on the bench", () =>
  visit("thoracic-twist-crunch", ({ t, groups, bench }) => {
    for (const name of ["left calf", "right calf"]) {
      const gap = 1000*Math.min(...groups[name].map(bench));
      assert.ok(gap > -1 && gap < 4, `${name} ${gap.toFixed(1)} mm from the bench at ${t} s`);
    }
  }));

test("knees-up-cross-crunch lies back between reps with the weights above resting elbows", async () => {
  let gear, block, bells;
  await visit("knees-up-cross-crunch", ({ t, down, clip, entry, skin }) => {
    // The side that is not pressing keeps its elbow down all the way through.
    if (t <= 2.3) down("right elbow");
    if (t >= 2.3) down("left elbow");
    if ([0, 2.3, 4.6].includes(t)) for (const side of ["L", "R"]) {
      const [elbow, hand] = ["forearm_", "hand_"].map(name => clip.scene.getObjectByName(name + side).getWorldPosition(new Vector3()));
      const aside = 1000*Math.hypot(hand.x - elbow.x, hand.z - elbow.z);
      assert.ok(hand.y > elbow.y && aside < 30, `hand ${side} is ${aside.toFixed(0)} mm to the side of its elbow at ${t} s`);
    }
    // The pressed weight passes close to the knees.
    if (!gear) {
      gear = equipment(entry, clip);
      gear.updateProps();
      const objects = kind => gear.accessoryBindings.filter(b => b.spec.kind === kind).flatMap(b => b.objs);
      [block, bells] = [objects("yoga_block"), objects("dumbbell")];
      assert.ok(block.length === 1 && bells.length === 2);
    }
    gear.updateProps();
    gear.propGroup.updateMatrixWorld(true);
    const legs = skin.vertices.filter(v => /^(thigh|shin|patella)/.test(v.bone)).map(v => v.p);
    const solid = [];
    block[0].traverse(mesh => { if (mesh.isMesh) solid.push(convex(mesh)); });
    for (const bell of bells) bell.traverse(mesh => {
      if (!mesh.isMesh) return;
      const { position } = mesh.geometry.attributes;
      const surface = Array.from({ length: position.count }, (_, i) =>
        new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
      const gap = 1000*Math.min(convex(mesh).distance(legs), ...solid.map(s => s.distance(surface)));
      assert.ok(gap > 20, `dumbbell ${gap.toFixed(0)} mm from the legs or block at ${t} s`);
    });
  });
});
