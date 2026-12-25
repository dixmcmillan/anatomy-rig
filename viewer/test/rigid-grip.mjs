import assert from "node:assert/strict";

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
