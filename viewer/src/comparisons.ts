import { travelLimits } from "./travel-limits";
import type { MotionDocument } from "./solver";

export interface Comparison {
  left: string;
  right: string;
  cue: string;
  moment: number;
  // Compared from the right side, or looking from another direction (X left, Y up, Z forward).
  profile?: { lines: [string, string][]; focus?: string[]; from?: [number, number, number] };
  limit?: boolean;
  // The pause events of a limit the learner can adjust. See knee-limit.ts.
  explore?: { arrival: number; departure: number; reset: number };
  jump: string;
  // Hold one named event on each figure, with no shared playback.
  still?: [left: string, right: string];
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

// Match the two edges of each pause separately so the figures start
// rising together. Keep the mapping invertible for either entry point.
type Events = [arrival: number, departure: number, end: number];

function phaseMap(from: Events, to: Events) {
  return (time: number) => {
    const i = time < from[0] ? 0 : time < from[1] ? 1 : 2;
    const start = i ? from[i - 1] : 0;
    const other = i ? to[i - 1] : 0;
    return other + (time - start) / (from[i] - start) * (to[i] - other);
  };
}

function pair(
  a: [id: string, label: string, events: Events],
  b: [id: string, label: string, events: Events],
  lesson: Pick<Comparison, "profile" | "jump" | "cue"> & { moment?: number },
  examples = comparisons,
) {
  for (const [first, second] of [[a, b], [b, a]]) {
    examples.set(first[0], {
      moment: first[2][0], ...lesson, left: first[1], right: second[1], clip: second[0],
      timeAt: phaseMap(first[2], second[2]),
    });
  }
}

const drop: Events = [4.5, 5, 6.75];
pair(
  ["straight-knee-heel-drop-off-a-step", "Straight knee", drop],
  ["bent-knee-heel-drop-off-a-step", "Bent knee", drop],
  {
    jump: "See low point",
    cue: "At the low pause the ankles line up. The bent knee sits farther forward over the same step. Both options keep their chosen bend.",
    profile: {
      lines: [["thigh_R", "shin_R"], ["shin_R", "hindfoot_R"]],
      focus: ["thigh_R", "shin_R", "hindfoot_R", "toe_1_02_R"],
    },
  },
);
pair(
  ["hip-led-squat", "Hip-led", [2.6, 3.5, 6]],
  ["bodyweight-squat", "Deeper squat", [1.85, 2.3, 4]],
  {
    jump: "See bottom",
    cue: "Both are squat options. For a near-upright shin, watch the hip-led one. The deeper squat adds knee travel and changes the arm reach.",
    profile: { lines: [["hindfoot_R", "shin_R"], ["pelvis", "spine_thoracic_upper"]] },
  },
);
pair(
  ["push-up", "Hands on floor", [1.65, 2.15, 4]],
  ["incline-push-up", "Hands on bench", [2.3, 2.7, 4.6]],
  {
    jump: "See bottom",
    cue: "How steep is the line from ankle to shoulder? It starts and stays steeper with the hands on the bench. Hand spacing, stance and elbow angle differ too.",
    profile: { lines: [["hindfoot_R", "upper_arm_R"]] },
  },
);
const rock: Events = [2.75, 4.25, 6];
pair(
  ["banded-ankle-dorsiflexion-mobilization", "On floor", rock],
  ["elevated-foot-banded-ankle-rock", "On step", rock],
  {
    jump: "See band",
    cue: "In profile, the band on the step slopes more. Tie height, rear support and trunk lean also differ. Arrows show direction only.",
    profile: { lines: [["shin_R", "hindfoot_R"]] },
  },
);

// Both step-ups turn at 2 s without a pause. The lesson is where they begin.
const step: Events = [2, 2, 5];
pair(
  ["forward-step-up", "Forward step", step],
  ["lateral-step-up", "Lateral step", step],
  {
    moment: 0,
    jump: "See start",
    cue: "Find the right foot at the start. The forward step begins behind the box, the lateral step beside it. The knee lift differs too.",
    profile: {
      lines: [["hindfoot_L", "hindfoot_R"]],
      focus: ["shin_L", "shin_R", "hindfoot_L", "hindfoot_R", "toe_1_02_L", "toe_1_02_R"],
      from: [-1.45, 0.85, 1.24],
    },
  },
);

// The reach holds its toe tap while the lunge turns at an instant, so no
// shared playhead fits both. Pin the middle of the tap and the lowest point.
const tap = { id: "hip-hinge-reverse-lunge", label: "Backward reach", event: "Toe tap", moment: 2.1 };
const turn = { id: "reverse-lunge", label: "Reverse lunge", event: "Lowest point", moment: 2.4 };
for (const [first, second] of [[tap, turn], [turn, tap]]) {
  comparisons.set(first.id, {
    left: first.label, right: second.label, still: [first.event, second.event],
    clip: second.id, moment: first.moment, timeAt: () => second.moment,
    jump: "See rear knee",
    cue: "Where does the rear knee go? In the reach it stays high and nearly straight. In the lunge it bends and drops near the floor. Step length, trunk lean and hip height differ too.",
    profile: {
      lines: [["thigh_R", "shin_R"], ["shin_R", "hindfoot_R"]],
      // Keep the trunk in view so the rear leg reads against the whole pose.
      focus: ["spine_thoracic_upper", "pelvis", "thigh_R", "shin_R", "hindfoot_R", "toe_1_02_R"],
    },
  });
}

// A second example for a movement that already opens another one.
const alternates = new Map<string, Comparison>();
pair(
  ["wall-reach-hip-hinge", "Wall hinge", [2.5, 3.5, 6]],
  ["bodyweight-squat", "Squat", [1.85, 2.3, 4]],
  {
    jump: "See hips",
    cue: "Both send the pelvis behind the heels. The squat goes a little farther back and much lower. Stance, knee bend, arms and the wall differ too.",
    profile: { lines: [["pelvis", "hindfoot_R"]] },
  },
  alternates,
);

/** The example that opens by default. */
export function comparisonFor(id: string) {
  return comparisons.get(id) ?? travelLimits.get(id);
}

export function alternateFor(id: string) {
  return alternates.get(id);
}

/** A shorter path reuses the same clip. A reach variation uses a live draft. */
export function comparisonKind({ limit, clip }: Comparison) {
  return limit ? "limit" : clip ? "pair" : "variation";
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
