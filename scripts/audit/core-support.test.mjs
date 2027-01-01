import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Box3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { insideCount, loadClip, skinReader } from "./geometry.mjs";
import { timeline } from "./scan.mjs";
import { convex, dumbbellIntersection, solid } from "./solids.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const sides = ["L", "R"];
const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Sample the exported skin and the same prop meshes used during playback.
// All distances are in metres. Include half frames, off-grid keys and both ends.
async function sample(id, check) {
  const entry = motions.find(m => m.id === id);
  const clip = await loadClip(entry);
  const skin = skinReader(clip.mesh);
  const viewer = equipment(entry, clip);
  const bone = name => clip.scene.getObjectByName(name).getWorldPosition(new Vector3());
  const points = pattern => skin.vertices.filter(v => pattern.test(v.bone)).map(v => v.p);
  const palms = { L: points(/^(hand|palm.*)_L$/), R: points(/^(hand|palm.*)_R$/) };
  const start = {};
  const drift = name => horizontal(bone(name), start[name]);
  const weights = entry.accessories?.[0].kind === "dumbbell";
  const fixed = entry.apparatus?.some(a => a.kind === "bench");
  const crossing = (fixed || weights) && dumbbellIntersection(clip.mesh, skin);
  const apparatus = {};
  let firstPose;
  for (const [t] of timeline(entry)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    if (!t) for (const { name } of clip.mesh.skeleton.bones) start[name] = bone(name);
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const at = id + " at " + t;
    if (!t) firstPose = skin.vertices.map(v => v.p.clone());
    if (t === entry.duration_s)
      assert.ok(skin.vertices.every(v => v.p.distanceTo(firstPose[v.i]) < 0.0001), "wrap " + at);
    const g = skin.groups;
    const down = (...names) => {
      for (const name of names)
        assert.ok(g[name].low >= -0.0002 && g[name].low < 0.0025, name + " " + at);
    };
    const palm = s => {
      down("hand_" + s);
      assert.ok(Math.min(...palms[s].map(p => p.y)) < 0.001, "palm " + s + " " + at);
      assert.ok(drift("hand_" + s) < 0.001, "wrist " + s + " " + at);
    };
    if (fixed) {
      // A pad edge or a post can cross a triangle without enclosing a vertex.
      // No hand exemption for fixed supports.
      for (const elbow of [g.elbow_L, g.elbow_R])
        assert.equal(insideCount(elbow, g.trunk) + insideCount(g.trunk, elbow), 0, "arm through trunk " + at);
      for (const [i, item] of entry.apparatus.entries()) {
        const shapes = apparatus[item.id] ??= viewer.apparatusGroup.children[i].children.map(convex);
        assert.equal(crossing(shapes), null, item.id + " " + at);
      }
    }
    const objects = viewer.accessoryBindings[0]?.objs;
    if (weights) {
      for (const [i, obj] of objects.entries()) {
        const s = i || entry.accessories[0].attach === "hand_R" ? "R" : "L";
        const hand = g["hand_" + s];
        const pieces = obj.children.map(convex);
        assert.ok(pieces[0].distance(hand.points) < 0.002, "grip " + at);
        assert.equal(crossing(pieces, hand), null, "weight " + at);
      }
    }
    check({ t, at, g, down, palm, drift, bone, points, apparatus, objects, viewer });
  }
}

test("Roman chair supports the thigh, restrains the upper shin and carries both feet on its plate", async () => {
  let thigh, shin, shins, soles;
  await sample("incline-roman-chair-side-bend", ({ apparatus, points, g, drift, at, t, viewer }) => {
    const { bench, thigh_pad: pad, bar, footplate } = apparatus;
    const [, roller, post] = bar;
    if (!t) {
      thigh = points(/^thigh_twist_R$/);
      shin = points(/^shin_L$/);
      shins = points(/^shin_[LR]$/);
      // Heel and ball separately, so a foot cannot rest on its toes alone.
      soles = sides.flatMap(s => [points(new RegExp("^hindfoot_" + s)), points(new RegExp("^(forefoot|toe).*_" + s))]);
      assert.deepEqual(viewer.getProps().map(p => p.label), ["Chair frame", "Thigh pad", "Leg restraint", "Footplate"]);
      assert.equal(bar.length, 3, "one post");
      // The beam holds the post, and an arm reaches into the pad and the plate.
      const middle = piece => piece.bounds.getCenter(new Vector3());
      const joint = middle(post).setY(post.bounds.min.y);
      assert.ok(bench[0].distance([joint]) < 0, "detached post");
      for (const [name, plate] of [["pad", pad[0]], ["footplate", footplate[0]]])
        assert.ok(bench.some(piece => piece.distance([middle(plate)]) < 0.012), "detached " + name);
      assert.ok([...bench, post].every(piece => piece.bounds.min.y > -0.001), "frame through floor");
      // Nothing stands between the front camera and the feet.
      const nearest = Math.min(g.foot_L.box.min.z, g.foot_R.box.min.z);
      assert.ok(post.bounds.max.z < nearest, "post in front of the feet");
    }
    assert.ok(post.distance(shins) > 0.12, "shin near post " + at);
    for (const sole of soles) assert.ok(footplate[1].distance(sole, true) < 0.003, "sole off plate " + at);
    for (const s of sides) for (const part of ["hindfoot_", "forefoot_"]) assert.ok(drift(part + s) < 0.001, "foot slid " + at);
    assert.ok(pad[1].distance(thigh, true) < 0.002, "inclined deck " + at);
    // Only the padded roller counts, never the axle or post.
    assert.ok(roller.distance(shin) < 0.003, "restraint " + at);
    assert.equal(insideCount(g.hand_L, g.hand_R) + insideCount(g.hand_R, g.hand_L), 0, at);
    assert.equal(insideCount(g.shin_L, g.shin_R) + insideCount(g.foot_L, g.foot_R), 0, "legs overlap " + at);
  });
});

test("twist crunch supports both calves and heels on the finite bench top", async () => {
  let contacts;
  await sample("thoracic-twist-crunch", ({ apparatus, points, drift, at }) => {
    contacts ??= ["shin_L", "shin_R", "hindfoot_L", "hindfoot_R"].map(
      name => [name, points(new RegExp("^" + name + "$"))]);
    for (const [name, skin] of contacts) {
      assert.ok(apparatus.bench[0].distance(skin, true) < 0.002, name + " " + at);
      assert.ok(drift(name) < 0.001, at);
    }
  });
});

for (const variant of ["anti-rotation-row", "band-press-hold", "single-arm-dumbbell-press", "ball-twist-press", "side-bend"]) {
  test("half-kneeling " + variant + " stays on the rear knee and front foot", async () => {
    let heel, toes;
    await sample("half-kneeling-" + variant, ({ points, down, drift, at }) => {
      down("shin_R", "foot_L");
      heel ??= points(/^hindfoot_L$/);
      toes ??= points(/^toe_.*_L$/);
      for (const patch of [heel, toes]) assert.ok(patch.some(p => p.y < 0.002), at);
      for (const name of ["shin_R", "hindfoot_L", "forefoot_L"]) assert.ok(drift(name) < 0.001, at);
    });
  });
}

test("kneeling plank lengthens over planted elbows and knees", async () => {
  let height;
  await sample("kneeling-forearm-plank", ({ t, down, drift, bone, at }) => {
    down("shin_L", "shin_R", "elbow_L", "elbow_R");
    for (const name of ["shin_L", "shin_R", "forearm_L", "forearm_R"]) assert.ok(drift(name) < 0.002, at);
    height ??= bone("pelvis").y;
    if (t >= 1.4 && t <= 4.4) assert.ok(bone("pelvis").y < height - 0.04, at);
  });
});

test("loaded bird dog releases the left knee and returns without sinking", async () => {
  await sample("loaded-bird-dog", ({ t, down, palm, g, at }) => {
    down("shin_R");
    palm("L");
    assert.ok(g.shin_L.low >= 0 && g.foot_L.low >= 0, at);
    if (t === 0 || t === 6.3) down("shin_L");
    if (t >= 2.6 && t <= 3.9) assert.ok(g.shin_L.low > 0.35, at);
  });
});

for (const id of ["alternating-leg-lifts", "bent-knee-fallout", "supine-march", "double-knee-fold",
  "single-arm-floor-press", "single-arm-pullover-hold"]) {
  test(id + " keeps the resting supports down", async () => {
    let pivot;
    const lifts = id === "alternating-leg-lifts", fold = id === "double-knee-fold", march = id === "supine-march";
    await sample(id, ({ t, down, g, drift, at, objects, bone }) => {
      down("head", "trunk");
      assert.ok(g.sit_bones.low >= 0 && g.sit_bones.low < 0.005, "seat " + at);
      if (!fold && (!lifts || t <= 2.3)) down("foot_L");
      if (!fold && !march && (!lifts || t >= 2.3)) down("foot_R");
      if (!t) down("foot_L", "foot_R");
      if (lifts || march || fold) {
        if (t === (lifts ? 1.2 : 2)) assert.ok(g.foot_R.low > 0.25, at);
        if ((lifts && t === 3.5) || (fold && t === 2)) assert.ok(g.foot_L.low > 0.25, at);
      }
      if (id === "bent-knee-fallout") {
        // Keep the same patch of sole down while the knee opens.
        pivot ??= g.foot_R.points.filter(p => p.y < 0.006).map(p => [p, p.clone()]);
        pivot = pivot.filter(([p, start]) => p.y < 0.006 && horizontal(p, start) < 0.005);
        assert.ok(pivot.length >= 3, "right foot pivot " + at);
        assert.ok(drift("forefoot_R") < 0.002 && drift("hindfoot_R") < 0.004, at);
        if (t === 2) assert.ok(drift("shin_R") > 0.14, at);
      }
      if (objects) {
        const handle = objects[0].getWorldPosition(new Vector3());
        const press = id === "single-arm-floor-press";
        if (press) {
          if (!t) down("elbow_R");
          assert.ok(horizontal(handle, bone("forearm_R")) < 0.04, "handle over elbow " + at);
        }
        if (press ? t >= 2 && t <= 4 : !t) assert.ok(horizontal(handle, bone("upper_arm_R")) < 0.005, at);
      }
    });
  });
}

test("dead bug keeps one diagonal on the ball as the other releases", async () => {
  let ball;
  await sample("stability-ball-dead-bug", ({ t, down, viewer, g, at }) => {
    down("head", "trunk", "sit_bones");
    const root = viewer.apparatusGroup.children[0];
    ball ??= solid(root.getObjectByProperty("type", "Mesh"), "stability_ball");
    for (const [hand, knee] of [["L", "R"], ["R", "L"]]) {
      const moving = t < 3.4 ? hand === "R" : hand === "L";
      for (const group of [g["hand_" + hand], g["shin_" + knee]]) {
        const gap = ball.distance(group.points);
        assert.ok(gap >= -0.001, group.name + " " + at);
        if (!moving || [0, 3.4, 6.8].includes(t)) assert.ok(gap < 0.001, group.name + " " + at);
        else if (t === 1.8 || t === 5.2) assert.ok(gap > 0.2, at);
      }
    }
  });
});

test("climbers drive each disc while palms and the opposite disc stay planted", async () => {
  await sample("slider-mountain-climbers", ({ t, palm, objects, g, drift, bone, at }) => {
    for (const [i, s] of sides.entries()) {
      palm(s);
      const disc = objects[i], center = disc.getWorldPosition(new Vector3());
      const { radiusTop, height } = disc.geometry.parameters;
      const over = g["foot_" + s].points.filter(p => horizontal(p, center) < radiusTop);
      const gap = Math.min(...over.map(p => p.y)) - center.y - height / 2;
      assert.ok(Math.abs(gap) < 0.0023, s + " disc " + at);
      const foot = "forefoot_" + s;
      assert.ok(horizontal(center, bone(foot)) < 0.001, at);
      const travel = drift(foot);
      if (s === "L" ? t <= 1.5 : t >= 1.5) assert.ok(travel < 0.001, at);
      if (t === (s === "L" ? 2.25 : 0.75)) assert.ok(travel > 0.5, at);
    }
  });
});

test("incline bench supports the press and clears the bar and forearms", async () => {
  let head, hips, chest, shoulders, arms, width;
  await sample("incline-barbell-bench-press", ({ apparatus, points, g, down, at, t, viewer }) => {
    const { seat, backrest } = apparatus;
    const bar = viewer.barbellGroup;
    const span = viewer.getHandBasis("L").palmCenter.x - viewer.getHandBasis("R").palmCenter.x;
    if (!t) {
      head = points(/^head/);
      hips = points(/^pelvis/);
      chest = points(/^spine_thoracic/);
      shoulders = [-1, 1].map(sign => chest.filter(p => sign * p.x > 0.06));
      arms = points(/^forearm/);
      width = span;
      assert.deepEqual(viewer.getProps().map(p => p.label), ["Barbell", "Seat and frame", "Backrest", "Rack"]);
      const cushion = viewer.apparatusGroup.children[1].children[1];
      const edge = cushion.geometry.boundingBox.max.clone().setX(0).applyMatrix4(cushion.matrixWorld);
      assert.ok(seat[0].distance([edge], true) < 0.005, "open seat seam");
      const mount = seat.at(-1).bounds;
      assert.ok(backrest[0].distance([mount.getCenter(new Vector3()).setY(mount.max.y)]) < 0, "loose backing");
    }
    const pad = backrest[1];
    const radius = bar.children[0].geometry.parameters.radiusTop;
    const gap = skin => Math.min(...skin.map(p => Math.hypot(p.y - bar.position.y, p.z - bar.position.z))) - radius;
    const frame = [...seat, ...backrest];
    // The shaft clears vertically. Plates and collars pass outside the frame and head.
    for (const piece of [...bar.children.slice(1, 3), ...viewer.barbellPlates.children]) {
      const box = new Box3().setFromObject(piece);
      for (const obstacle of [g.head.box, ...frame.map(piece => piece.bounds)])
        assert.ok(box.max.x < obstacle.min.x || box.min.x > obstacle.max.x, "bar end " + at);
    }
    const elbow = Math.min(...frame.map(piece => piece.distance(arms)));
    const lateral = Math.min(...arms.map(p => Math.abs(p.x))) - Math.max(g.head.box.max.x, -g.head.box.min.x);
    const overhead = bar.position.y - radius - Math.max(...frame.map(piece => piece.bounds.max.y));
    down("foot_L", "foot_R");
    assert.ok(seat[0].distance(hips, true) < 0.002, "seat " + at);
    for (const area of [head, ...shoulders]) assert.ok(pad.distance(area, true) < 0.004, "backrest " + at);
    assert.ok(elbow > 0.04 && lateral > 0.04, "forearm clearance " + at);
    assert.ok(overhead > 0.05 && gap(g.head.points) > 0.09, "shaft clearance " + at);
    assert.ok(gap(chest) > 0, "shaft through chest " + at);
    if (t >= 2.1 && t <= 2.433333) assert.ok(gap(chest) < 0.004, "chest pause " + at);
    assert.ok(Math.abs(span - width) < 0.004, "grip width " + at);
    for (const side of sides) assert.ok(Math.abs(gap(g["hand_" + side].points)) < 0.002, "grip " + at);
  });
});
