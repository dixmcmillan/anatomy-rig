import type { Comparison } from "./comparisons";

interface TravelLimit {
  id: string;
  arrival: number;
  departure: number;
  reset: number;
  cue: string;
  jump: string;
  lines: [string, string][];
  focus: string[];
  // Let the learner move the limit and try another way to the same target.
  explore?: boolean;
}

// Illustrate a smaller excursion along the same supported path. The
// endpoint is a source time, not an angle, a torque or a person's limit.
// Rewind that same segment for the return, easing into and out of the stop.
function limit({ id, arrival, departure, reset, cue, jump, lines, focus, explore }: TravelLimit): Comparison {
  return {
    left: "Source", right: "Shorter range", clip: id,
    moment: arrival, cue, jump, limit: true, profile: { lines, focus },
    timeAt: stopSooner(arrival, departure, reset),
    ...(explore && { explore: { arrival, departure, reset } }),
  };
}

/** Follow the source for a share of its approach, wait through its pause and retrace the same segment. */
export function stopSooner(arrival: number, departure: number, reset: number, share = 0.5) {
  return (time: number) => {
    const progress = Math.max(0, Math.min(1, time / arrival, (reset - time) / (reset - departure)));
    return arrival * share * progress * (2 - progress);
  };
}

const examples: TravelLimit[] = [
  {
    id: "knee-to-wall-ankle-rock", arrival: 1.75, departure: 2.5, reset: 4.25,
    jump: "See gap",
    cue: "Suppose the rock stops earlier. With the foot in place, B leaves more space between knee and wall. The gap alone cannot explain why.",
    lines: [["shin_R", "hindfoot_R"]],
    focus: ["shin_R", "hindfoot_R", "toe_1_02_R", "hand_R"],
  },
  {
    id: "wall-reach-hip-hinge", arrival: 2.5, departure: 3.5, reset: 6,
    jump: "See gap",
    cue: "Suppose B stops on the same path once its knees reach the limit. Watch the space left at the wall. That matters only for a wall tap.",
    lines: [["pelvis", "spine_thoracic_upper"], ["thigh_R", "shin_R"], ["shin_R", "hindfoot_R"]],
    focus: ["pelvis", "shin_R", "hindfoot_R", "spine_thoracic_upper"],
    explore: true,
  },
  {
    id: "mini-squat", arrival: 2, departure: 2, reset: 4,
    jump: "See depth",
    cue: "Suppose the bend ends sooner. B stays higher and the knees travel less. Both depths can be ordinary choices. Intent is unknown.",
    lines: [["thigh_R", "shin_R"], ["shin_R", "hindfoot_R"]],
    focus: ["pelvis", "shin_R", "hindfoot_R", "toe_1_02_R"],
  },
];

export const travelLimits = new Map(examples.map(example => [example.id, limit(example)]));
