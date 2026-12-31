import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Bone, Group } from "three";
import { RigSolver } from "../dist-lib/index.js";

const schema = JSON.parse(readFileSync(new URL("../../schemas/rig-schema.json", import.meta.url)));
// Sampling needs the rest bones but no baked mesh.
const root = new Group();
for (const { name } of schema.bones) root.add(Object.assign(new Bone(), { name }));
const solver = new RigSolver(schema, root);
const palm = schema.biomechanics.floor_palm.mcp_flexion_deg;

test("a planted hand opens and interpolates out on release without changing the free hand", () => {
  const dofs = { hand_spread_R: 5, hand_grip_L: 80 };
  const motion = {
    floor_pins: ["hand_R"],
    keyframes: [{ t: 0, dofs }, { t: 1, dofs, floor_pins: [] }],
  };
  const sample = t => solver.sampleMotionAt(motion, t).microVals;
  const free = solver.expandKeyframeDofs(dofs).microDofs;
  assert.equal(sample(0).index_mcp_flexion_L, free.index_mcp_flexion_L);
  for (const [digit, angle] of Object.entries(palm)) {
    const name = digit + "_mcp_flexion_R";
    assert.equal(sample(0)[name], angle);
    assert.equal(sample(0.5)[name], angle / 2);
    assert.equal(sample(1)[name] ?? 0, 0);
  }
});

test("both-hand support respects authored fingers and works with older rig schemas", () => {
  const sample = (dofs, rig = solver) => rig.sampleMotionAt({
    ground_contact: "hands_and_feet", keyframes: [{ t: 0, dofs }],
  }, 0).microVals;
  const posed = sample({ index_mcp_flexion_L: 0 });
  assert.equal(posed.index_mcp_flexion_R, palm.index);
  assert.equal(posed.index_mcp_flexion_L, 0);
  assert.equal(posed.pinky_mcp_flexion_L, undefined);
  const grip = { hand_grip_R: 50 };
  assert.equal(sample(grip).index_mcp_flexion_R, solver.expandKeyframeDofs(grip).microDofs.index_mcp_flexion_R);
  const older = structuredClone(schema);
  delete older.biomechanics.floor_palm;
  assert.equal(sample({}, new RigSolver(older, root)).index_mcp_flexion_R, undefined);
});
