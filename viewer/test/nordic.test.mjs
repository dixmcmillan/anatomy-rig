import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { AnimationMixer, Box3, Group, LoopOnce, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MovementViewer, RigSolver } from "../dist-lib/index.js";

const root = new URL("../../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const motion = read("motions/partial-nordic-hamstring-curl.json");

test("the partial curl leans forward from the knees with the hamstrings primary in both phases", () => {
  assert.equal(motion.ground_contact, "floor");
  assert.ok(motion.equipment.includes("bar"));
  assert.equal(motion.apparatus[0].kind, "bar");
  assert.equal(motion.duration_s, 6);
  assert.deepEqual(motion.keyframes.map(k => [k.t, k.dofs.pelvis_anterior_tilt ?? 0]), [[0, 0], [4, 17], [6, 0]]);
  assert.deepEqual(motion.muscles.primary, ["hamstrings_L", "hamstrings_R"]);
  for (const { dofs, active_muscles } of motion.keyframes) {
    assert.deepEqual(active_muscles.primary, motion.muscles.primary);
    for (const side of ["L", "R"]) {
      assert.equal(dofs["hip_flexion_" + side] ?? 0, 0);
      assert.equal(dofs["knee_flexion_" + side] + (dofs.pelvis_anterior_tilt ?? 0), 96);
    }
  }
});

// Below a horizontal sleeve the nearest point in the YZ projection is on
// a triangle edge. Keep its X coordinate to reject contact beyond either end.
function checkHeel(edges, sleeve, where) {
  const center = sleeve.getWorldPosition(new Vector3());
  const { radiusTop: radius, height: length } = sleeve.geometry.parameters;
  assert.ok(Math.abs(radius - 0.0448) < 1e-6);
  const heel = new Vector3();
  let distance = Infinity;
  for (const [a, b] of edges) {
    assert.ok(a.y < center.y, where + " heel above sleeve axis");
    const y = a.y - center.y, z = a.z - center.z;
    const dy = b.y - a.y, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, -(y * dy + z * dz) / (dy * dy + dz * dz || 1)));
    const d = Math.hypot(y + t * dy, z + t * dz);
    if (d < distance) {
      distance = d;
      heel.lerpVectors(a, b, t);
    }
  }
  assert.ok(Math.abs(heel.x - center.x) < length / 2, where + " outside sleeve");
  assert.ok(Math.abs(distance - radius) < 0.0006, where + " heel gap " + (distance - radius));

  // A flat face of the rendered sleeve can leave a larger gap than its nominal radius.
  const ray = new Raycaster(new Vector3(heel.x, 0, heel.z), new Vector3(0, 1, 0));
  const [hit] = ray.intersectObject(sleeve);
  assert.ok(hit && Math.abs(hit.point.y - heel.y) < 0.0006, where + " rendered sleeve gap");
}

for (const baked of [false, true]) {
  const file = new URL(baked ? "dist/motions/" + motion.id + ".glb" : "dist/base-figure.glb", root);
  test("partial Nordic " + (baked ? "baked" : "live") + " keeps both heels under the sleeves and knees down", {
    skip: !existsSync(file) && "run make build for skinned figures",
  }, async () => {
    const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(file)).buffer, "");
    const solver = baked ? null : new RigSolver(read("schemas/rig-schema.json"), scene);
    const anchors = solver?.captureAnchors(motion);
    const mixer = new AnimationMixer(scene);
    if (baked) {
      const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
    }

    const viewer = Object.assign(Object.create(MovementViewer.prototype), {
      currentMotion: motion, showProps: true, apparatusGroup: new Group(),
    });
    viewer.syncApparatusProps();
    const bar = viewer.apparatusGroup.children[0];
    bar.updateMatrixWorld(true);
    const [, right, left, ...posts] = bar.children;
    const supports = posts.map(part => new Box3().setFromObject(part, true));
    assert.equal(supports.length, 4, "two uprights and their bases");
    const mesh = scene.getObjectByName("AnatomyFigure");
    const { index, attributes: { skinIndex } } = mesh.geometry;
    const skin = Array.from({ length: skinIndex.count }, () => new Vector3());
    const bone = i => mesh.skeleton.bones[skinIndex.getX(i)].name;
    const legs = ["L", "R"].map(side => {
      const edges = [];
      for (let i = 0; i < index.count; i += 3) {
        const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
        if (tri.some(j => bone(j) === "hindfoot_" + side)) {
          const [a, b, c] = tri.map(j => skin[j]);
          edges.push([a, b], [b, c], [c, a]);
        }
      }
      const shin = skin.filter((_, i) => bone(i) === "shin_" + side);
      const ankle = scene.getObjectByName("hindfoot_" + side);
      const knee = scene.getObjectByName("shin_" + side);
      return { side, edges, shin, ankle, knee, sleeve: side === "L" ? left : right };
    });

    // Check each baked frame and halfway to the next, including the loop seam.
    const hz = motion.fps * 2;
    for (let i = 0; i <= motion.duration_s * hz; i++) {
      const t = i / hz;
      if (solver) solver.applyMotionAt(motion, anchors, t);
      else mixer.setTime(t);
      scene.updateMatrixWorld(true);
      skin.forEach((p, j) => mesh.getVertexPosition(j, p).applyMatrix4(mesh.matrixWorld));
      assert.ok(skin.every(p => p.y >= -0.0001), "floor penetration at " + t);
      for (const box of supports) assert.ok(skin.every(p => !box.containsPoint(p)), "post or base at " + t);
      for (const leg of legs) {
        const where = leg.side + " at " + t;
        const ankle = leg.ankle.getWorldPosition(new Vector3());
        const knee = leg.knee.getWorldPosition(new Vector3());
        leg.start ??= { ankle, knee };
        assert.ok(leg.start.ankle.distanceTo(ankle) < 0.0011, where + " ankle drift");
        assert.ok(leg.start.knee.distanceTo(knee) < 0.0011, where + " knee drift");
        assert.ok(leg.shin.some(p => p.y < 0.0004), where + " knee lift");
        checkHeel(leg.edges, leg.sleeve, where);
      }
    }
  });
}
