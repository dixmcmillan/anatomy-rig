import assert from "node:assert/strict";
import { Ray, Triangle, Vector3 } from "three";

// Pass the anchor at the sample time. It can be a fixed pivot or a moving tool tip.
// Measure from the posed hand independently of the rendered handle transform.
export function checkGripDistance(hand, anchor, lengthM, toleranceM, where) {
  const grip = hand.palmCenter.clone()
    .addScaledVector(hand.palmNormal, 0.008)
    .addScaledVector(hand.fingerDir, 0.006);
  const error = grip.distanceTo(anchor) - lengthM;
  assert.ok(Math.abs(error) <= toleranceM, where + " grip distance error (mm) " + error * 1000);
  return grip;
}

// Minimum distance from a finite segment to the skin, minus the radius.
// Rounded ends give a conservative bound for a flat-ended handle.
export function capsuleGap(triangles, start, end, radius) {
  const lengthSq = start.distanceToSquared(end);
  const ray = new Ray(start, end.clone().sub(start).normalize());
  const face = new Triangle(), near = new Vector3();
  let minSq = Infinity;
  for (const [a, b, c] of triangles) {
    if (ray.intersectTriangle(a, b, c, false, near) && near.distanceToSquared(start) <= lengthSq) {
      return -radius;
    }
    // Without a crossing the nearest pair includes an endpoint or an edge.
    face.set(a, b, c);
    minSq = Math.min(minSq,
      face.closestPointToPoint(start, near).distanceToSquared(start),
      face.closestPointToPoint(end, near).distanceToSquared(end));
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const dSq = ray.distanceSqToSegment(p, q, near);
      if (near.distanceToSquared(start) <= lengthSq) minSq = Math.min(minSq, dSq);
    }
  }
  return Math.sqrt(Math.max(0, minSq)) - radius;
}
