import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import test from "node:test";
import { Quaternion, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { scan } from "./arm-depth.mjs";
import { loadClip } from "./geometry.mjs";

// The left arm reaches in front of the chest, so only the armpit fold is deep.
const entry = JSON.parse(readFileSync("dist/motions/manifest.json")).motions
  .find(m => m.id === "single-leg-cross-body-reach");
const t = 2, options = { distalTrunk: true, times: [t] };

test("an armpit fold stays out of the peak and is listed for a look", async () => {
  const { mm, look } = await scan(entry, options);
  assert.ok(mm < 10, `${mm} mm`);
  assert.equal(look?.source, "upper_arm_L");
  assert.ok(look.mm > 30, `${look.mm} mm`);
});

// Turn that arm 15° into the ribs. A made-up pose survives pose repairs.
test("an upper arm pressed into the ribs past the armpit is still reported", async () => {
  const { scene, action, mixer } = await loadClip(entry);
  action.time = t;
  mixer.update(0);
  const inward = new Quaternion().setFromAxisAngle(new Vector3(-1, 0, 0), Math.PI / 12);
  const turned = scene.getObjectByName("upper_arm_L").quaternion.multiply(inward);

  const glb = readFileSync("dist/" + entry.glb), end = 20 + glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, end));
  const node = gltf.nodes.findIndex(n => n.name === "upper_arm_L");
  gltf.nodes[node].rotation = turned.toArray();
  const [animation] = gltf.animations;
  animation.channels = animation.channels.filter(c => c.target.node !== node || c.target.path !== "rotation");
  let json = JSON.stringify(gltf);
  while (Buffer.byteLength(json) % 4) json += " ";
  const out = Buffer.concat([glb.subarray(0, 20), Buffer.from(json), glb.subarray(end)]);
  out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(Buffer.byteLength(json), 12);

  const dir = mkdtempSync(join(tmpdir(), "arm-depth-"));
  try {
    writeFileSync(join(dir, "turned.glb"), out);
    const { source, target, mm } = await scan({ ...entry, glb: relative("dist", join(dir, "turned.glb")) }, options);
    assert.deepEqual([source, target], ["upper_arm_L", "trunk"]);
    assert.ok(mm > 10, `${mm} mm`);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
