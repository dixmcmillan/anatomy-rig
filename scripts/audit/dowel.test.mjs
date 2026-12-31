import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { equipment } from "./equipment.mjs";
import { loadClip, skinReader } from "./geometry.mjs";
import { scanMotion, timeline } from "./scan.mjs";

const { motions } = JSON.parse(readFileSync("dist/motions/manifest.json"));
const passthrough = motions.find(m => m.id === "dowel-shoulder-passthrough");

test("a grip at each end of the dowel still requires a clear shaft", async () => {
  const { checked, events, peaks } = await scanMotion(passthrough.id);
  assert.ok(checked.includes("shaft:dowel0"));
  assert.deepEqual(events.filter(e => ["shaft", "jump", "velocity", "slide", "seam"].includes(e.kind)), []);
  for (const side of ["L", "R"]) {
    assert.ok(peaks["grip:dowel0/hand_" + side].value < 2);
    assert.ok(peaks["axial:dowel0/hand_" + side].value < 4);
    assert.ok(peaks["support:foot_" + side].value < 4);
  }
});

test("the dowel crosses above the head in both directions and returns to the waist", async () => {
  const clip = await loadClip(passthrough);
  const skin = skinReader(clip.mesh);
  const viewer = equipment(passthrough, clip);
  const position = obj => obj.getWorldPosition(new Vector3());
  let start, previous, length, behind = false, passes = 0;
  for (const [t] of timeline(passthrough)) {
    clip.action.time = t;
    clip.mixer.update(0);
    clip.scene.updateMatrixWorld(true);
    skin.read();
    viewer.updateProps();
    viewer.propGroup.updateMatrixWorld(true);
    const { capL, capR } = viewer.accessoryBindings[0];
    const left = position(capL), right = position(capR);
    const center = left.clone().lerp(right, 0.5);
    start ??= center;
    length ??= left.distanceTo(right);
    assert.ok(Math.abs(left.distanceTo(right) - length) < 0.002, "rigid shaft at " + t);
    assert.ok(Math.abs(left.y - right.y) < 0.005, "level at " + t);
    if (previous) {
      assert.ok(center.distanceTo(previous) < 0.04, "smooth half-frame at " + t);
      if ((previous.z > 0) !== (center.z > 0)) {
        assert.ok(center.y > skin.groups.head.box.max.y + 0.05, "overhead at " + t);
        passes++;
      }
    }
    if (center.z < -0.15 && center.y < 1.2) behind = true;
    previous = center;
  }
  assert.ok(start.z > 0.15 && start.y < 1.15 && behind);
  assert.equal(passes, 2);
  assert.ok(previous.distanceTo(start) < 0.001);
});
