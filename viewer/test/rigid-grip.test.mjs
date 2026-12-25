import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { capsuleGap } from "./rigid-grip.mjs";

test("a finite grip clears a face beyond its end, even on the same axis", () => {
  const start = new Vector3(0, 0, -0.08), end = new Vector3(0, 0, 0.08);
  const face = z => [new Vector3(-1, -1, z), new Vector3(1, -1, z), new Vector3(0, 1, z)];
  assert.equal(capsuleGap([face(0)], start, end, 0.014), -0.014);
  for (const z of [-0.1, 0.1]) {
    assert.ok(Math.abs(capsuleGap([face(z)], start, end, 0.014) - 0.006) < 1e-9);
  }
});

test("a grip can clip an edge between vertices even when both ends clear", () => {
  const face = [new Vector3(-1, 0, 0), new Vector3(1, 0, 0), new Vector3(0, -1, 0)];
  const start = new Vector3(0, 0.013, -0.08), end = new Vector3(0, 0.013, 0.08);
  assert.ok(Math.abs(capsuleGap([face], start, end, 0.014) + 0.001) < 1e-9);
});

test("a rounded end stays tangent to the floor as the shaft tilts", () => {
  const floor = [new Vector3(-1, 0, -1), new Vector3(1, 0, -1), new Vector3(0, 0, 1)];
  const radius = 0.02;
  const center = new Vector3(0, radius, 0);
  for (const angle of [0, 0.25, -0.5]) {
    const top = center.clone().add(new Vector3(Math.sin(angle), Math.cos(angle), 0));
    assert.ok(Math.abs(capsuleGap([floor], center, top, radius)) < 1e-9);
  }
});
