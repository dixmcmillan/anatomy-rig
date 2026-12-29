import type { MotionDocument } from "./solver";

export interface Comparison {
  left: string;
  right: string;
  cue: string;
  moment: number;
  jump: string;
  // Omit the second clip for an illustrative variation of the first.
  clip?: string;
  timeAt?: (seconds: number) => number;
}

// Both clips take 2.5 s to slide up and 2.5 s to return. Stretch only
// the interval between arrival at the top and the start of the descent.
function matchSlide(time: number, hold: number, otherHold: number) {
  const elapsed = Math.max(0, Math.min(time - 2.5, hold));
  return time + elapsed * (otherHold / hold - 1);
}

const reach = {
  left: "Steady trunk",
  right: "Trunk tips back",
  cue: "Watch the ribs above the pelvis. In B, the trunk tips back and the arms lift less relative to the chest.",
  jump: "See reach",
};
const lift = {
  left: "Wall contact",
  right: "Lift-off",
  cue: "Watch the gap at the top. In the lift-off, the forearms leave the wall and return before sliding down.",
  jump: "See lift-off",
};

const comparisons = new Map<string, Comparison>([
  ["shoulder-car", {
    ...reach, moment: 5.6,
    cue: "Compare the ribs over the pelvis. In B, the trunk tips back and the arm lifts less relative to the chest.",
  }],
  ["staggered-stance-arm-raise", { ...reach, moment: 2.5 }],
  ["wall-slide", {
    left: "Palms on wall", right: "Forearms on wall", clip: "forearm-wall-slide",
    moment: 3, jump: "See top",
    cue: "Watch the elbows. In A, the arms straighten farther. In B, the elbows stay bent against the wall.",
  }],
  ["forearm-wall-slide", {
    ...lift, clip: "wall-slide-with-lift-off", moment: 3, timeAt: t => matchSlide(t, 1, 3.5),
  }],
  ["wall-slide-with-lift-off", {
    ...lift, left: lift.right, right: lift.left, clip: "forearm-wall-slide",
    moment: 4, timeAt: t => matchSlide(t, 3.5, 1),
  }],
]);

export function comparisonFor(id: string) {
  return comparisons.get(id);
}

/** Shift part of the overhead lift to the trunk, leaving setup and stance unchanged. */
export function trunkVariation(source: MotionDocument): MotionDocument {
  const motion = structuredClone(source);
  for (const { dofs } of motion.keyframes) {
    // Fade out before the lateral sweep of the CAR. Its flexion angle alone
    // stays high even after the arm has moved well out of the sagittal plane.
    const rise = Math.min(1, Math.max(0, ((dofs.shoulder_flexion_R ?? 0) - 70) / 75));
    const forward = Math.max(0, 1 - Math.max(0, Math.abs(dofs.shoulder_abduction_R ?? 0) - 10) / 50);
    const amount = rise * forward;
    if (!amount) continue;
    dofs.lumbar_flexion = -10 * amount;
    dofs.thoracic_flexion = -10 * amount;
    dofs.shoulder_flexion_R -= 20 * amount;
    // Counter the trunk tilt on both sides so the resting arm in the CAR stays down.
    dofs.shoulder_flexion_L = (dofs.shoulder_flexion_L ?? 0) - 20 * amount;
  }
  return motion;
}
