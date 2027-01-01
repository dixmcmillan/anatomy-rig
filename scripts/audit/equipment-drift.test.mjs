import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { massReader, outsideHull } from "./drift.mjs";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, solid } from "./solids.mjs";

const read = path => JSON.parse(readFileSync(path));
const { motions } = read("dist/motions/manifest.json");

// Pose the baked clip and the viewer's own equipment at every half frame.
async function visit(id, check) {
  const entry = motions.find(m => m.id === id), clip = await loadClip(entry);
  const skin = skinReader(clip.mesh), viewer = equipment(entry, clip);
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    check({ t, skin, viewer, scene: clip.scene, bag: viewer.accessoryBindings?.[0]?.objs[0] });
  }
}
const spread = values => Math.max(...values) - Math.min(...values);

test("the scapular circle ball keeps its size with both palms on it", async () => {
  const sizes = [];
  await visit("standing-ball-scapular-cars", ({ t, skin, bag: ball }) => {
    const shell = solid(ball.children[0], "stability_ball");
    sizes.push(2000 * ball.scale.x);
    for (const side of ["L", "R"]) {
      const palm = skin.vertices.filter(v => v.bone === "hand_" + side).map(v => v.p);
      const gap = 1000 * shell.distance(palm);
      assert.ok(Math.abs(gap) < 3, `palm ${side} ${gap} mm from the ball at ${t} s`);
      // The fingers and thumb lie along the curve too.
      const deep = 1000 * shell.distance(skin.groups["hand_" + side].points);
      assert.ok(deep > -4, `hand ${side} ${-deep} mm inside the ball at ${t} s`);
    }
  });
  assert.ok(spread(sizes) < 1, `the diameter changes by ${spread(sizes)} mm`);
});

for (const id of ["half-kneeling-ball-hip-flexor-stretch", "single-leg-overhead-ball-lift", "half-kneeling-ball-twist-press"]) {
  test(id + " keeps one ball size with both palms on it", async () => {
    const sizes = [];
    await visit(id, ({ t, skin, bag: ball }) => {
      const shell = solid(ball.children[0], "stability_ball");
      sizes.push(2000 * ball.scale.x);
      for (const side of ["L", "R"]) {
        const gap = 1000 * shell.distance(skin.vertices.filter(v => v.bone === "hand_" + side).map(v => v.p));
        assert.ok(Math.abs(gap) < 1, `palm ${side} ${gap} mm from the ball at ${t} s`);
        const deep = 1000 * shell.distance(skin.groups["hand_" + side].points);
        assert.ok(deep > -1, `hand ${side} ${-deep} mm inside the ball at ${t} s`);
      }
    });
    assert.ok(spread(sizes) < 1, `the diameter changes by ${spread(sizes)} mm`);
  });
}

test("the squeezed ball narrows and bulges with both knees on it", async () => {
  const widths = [], volumes = [], gaps = [];
  await visit("seated-ball-adduction", ({ t, skin, bag: ball }) => {
    const shell = solid(ball.children[0], "stability_ball"), { x, y, z } = ball.scale;
    widths.push(2000 * x);
    volumes.push(x * y * z);
    for (const side of ["L", "R"]) {
      const leg = skin.vertices.filter(v => /^(thigh|shin|patella)/.test(v.bone) && v.bone.endsWith(side)).map(v => v.p);
      const gap = 1000 * shell.distance(leg);
      gaps.push(gap);
      assert.ok(Math.abs(gap) < 4, `knee ${side} ${gap} mm from the ball at ${t} s`);
    }
  });
  assert.ok(spread(widths) > 12 && spread(widths) < 22, `the squeeze is ${spread(widths)} mm`);
  assert.ok(Math.max(...volumes) / Math.min(...volumes) < 1.005, "a squeeze must not shrink the ball");
  assert.ok(spread(gaps) < 1.5, `the knees move ${spread(gaps)} mm in or out of the ball`);
});

// One pinned hand used to follow the other, which pulled the ball off the midline between keys.
for (const id of ["standing-ball-scapular-cars", "single-leg-overhead-ball-lift"])
  test(id + " keeps the ball on the midline between keys", async () => {
    const sides = [];
    await visit(id, ({ bag: ball }) => sides.push(1000 * ball.position.x));
    assert.ok(spread(sides) < 1, `the ball drifts ${spread(sides)} mm sideways`);
  });

test("the thoracic opener keeps one grip on the pole", async () => {
  const id = "standing-stick-thoracic-opener";
  const [x, y] = read(`motions/${id}.json`).apparatus[0].position_m;
  const angles = [], distances = [], heights = [];
  await visit(id, ({ t, skin, viewer }) => {
    // Blender -Y is glTF +Z. Find the pole's place in the hand's own axes.
    const hand = viewer.getHandBasis("R"), palm = hand.palmCenter;
    const out = new Vector3(x - palm.x, 0, -y - palm.z);
    distances.push(1000 * out.length());
    heights.push(1000 * palm.y);
    // The world angle catches a hand that slides round without turning.
    angles.push(Math.atan2(out.x, out.z) * 180 / Math.PI);
    const pole = viewer.apparatusGroup.children[0].children.map(convex);
    const reach = bones => 1000 * Math.min(...pole.map(p => p.distance(skin.vertices.filter(v => bones.test(v.bone)).map(v => v.p))));
    for (const part of [/^(hand|palm_pinky)_R$/, /^index_03_R$/, /^middle_03_R$/, /^ring_03_R$/, /^pinky_03_R$/, /^thumb_03_R$/]) {
      const gap = reach(part);
      assert.ok(Math.abs(gap) < 3, `${part} ${gap} mm from the pole at ${t} s`);
    }
  });
  assert.ok(spread(angles) < 2, `the hand turns ${spread(angles)} degrees round the pole`);
  assert.ok(spread(distances) < 1, `the palm moves ${spread(distances)} mm in or out`);
  assert.ok(spread(heights) < 2, `the palm slides ${spread(heights)} mm along the pole`);
});

test("the sandbag rests on the hip crease through the whole rep", async () => {
  await visit("single-hip-step-bridge", ({ t, skin, bag }) => {
    // The crease runs from the pelvis to the top of the thigh, which the audit files under the shin.
    const crease = ["sit_bones", "trunk", "shin_L"].flatMap(name => skin.groups[name].points);
    const gap = 1000 * convex(bag.children[0]).distance(crease);
    assert.ok(Math.abs(gap) < 4, `bag ${gap} mm from the hip at ${t} s`);
  });
});

test("the kneeling circle keeps both palms flat on the ball", async () => {
  const sizes = [];
  await visit("kneeling-ball-thoracic-cars", ({ t, skin, bag: ball }) => {
    const shell = solid(ball.children[0], "stability_ball");
    sizes.push(2000 * ball.scale.x);
    for (const side of ["L", "R"]) {
      const gap = 1000 * shell.distance(skin.vertices.filter(v => v.bone === "hand_" + side).map(v => v.p));
      assert.ok(Math.abs(gap) < 1, `palm ${side} ${gap} mm from the ball at ${t} s`);
      const deep = 1000 * shell.distance(skin.groups["hand_" + side].points);
      assert.ok(deep > -1, `hand ${side} ${-deep} mm inside the ball at ${t} s`);
    }
  });
  assert.ok(spread(sizes) < 1, `the diameter changes by ${spread(sizes)} mm`);
});

test("the kickstand hinge keeps both knees on the ball", async () => {
  await visit("kickstand-ball-squeeze-hinge", ({ t, skin, viewer }) => {
    const ball = viewer.accessoryBindings.find(b => b.spec.kind === "stability_ball").objs[0];
    const shell = solid(ball.children[0], "stability_ball");
    for (const side of ["L", "R"]) {
      const leg = skin.vertices.filter(v => /^(thigh|shin|patella)/.test(v.bone) && v.bone.endsWith("_" + side)).map(v => v.p);
      const gap = 1000 * shell.distance(leg);
      assert.ok(Math.abs(gap) < 1.5, `knee ${side} ${gap} mm from the ball at ${t} s`);
    }
  });
});

// The feet used to hang, which left the figure balanced on the fronts of its knees.
test("the kneeling circle rests its shins and feet under its weight", async () => {
  const mass = new Vector3();
  await visit("kneeling-ball-thoracic-cars", ({ t, skin, scene }) => {
    for (const side of ["L", "R"])
      for (const [name, bones, limit] of [["shin", "shin", 3], ["top of the foot", "forefoot", 4], ["toes", "toe_.*", 3]]) {
        const part = new RegExp(`^(${bones})_${side}$`);
        const gap = 1000 * Math.min(...skin.vertices.filter(v => part.test(v.bone)).map(v => v.p.y));
        assert.ok(Math.abs(gap) < limit, `${side} ${name} ${gap} mm from the floor at ${t} s`);
      }
    massReader(scene)(mass);
    const out = 1000 * outsideHull(skin.vertices.filter(v => v.p.y < 0.006).map(v => v.p), mass);
    assert.equal(out, 0, `${out} mm off balance at ${t} s`);
  });
});
