import type { Comparison } from "./comparisons";
import type { CameraPreset } from "./registry";
import type { MotionDocument, MotionKeyframe } from "./solver";

/** One visible change that drifts from the goal of an exercise. See docs/research/compensations.md. */
export interface Compensation {
  clip: string;
  /** What you see: body part, then verb. */
  label: string;
  look: string;
  goal: string;
  close: string;
  /** B shows the whole change from here until `release`, which defaults to the same instant. */
  moment: number;
  release?: number;
  /** Degrees added to the source. A list gives one value per source key, where holding the contacts is not proportional. */
  changes: Record<string, number | number[]>;
  /** Degrees a planted knee turns toward the midline, or away when negative. The hip and foot stay where they are. */
  kneeIn?: { L?: number; R?: number };
  /** A ring at the same landmark on both figures. The offset is in metres in the bone's own axes. */
  marker: { bone: string; offset: [number, number, number] };
  view: CameraPreset;
  /** Landmarks kept in the close-up. */
  focus: string[];
  /** Open on the close-up too, for a change that is hard to see in the whole figure. */
  opensClose?: true;
  /** Kept here because the teaching review of the clip does not cover its example. */
  status: "draft";
}

const both = (name: string, degrees: number | number[]) => ({ [name + "_L"]: degrees, [name + "_R"]: degrees });

export const compensations: Compensation[] = [
  {
    clip: "dumbbell-stiff-leg-deadlift",
    label: "Low back rounds",
    look: "Look at the low back. In B it curves as the weights lower, and the hips travel back less.",
    goal: "The goal here is to move from the hips while the back keeps its shape. B drifts from that.",
    close: "People move differently. This is an enlarged illustration, not a picture of right and wrong.",
    moment: 2.3,
    changes: {
      lumbar_flexion: 55, thoracic_flexion: 5, pelvis_anterior_tilt: -40,
      ...both("hip_flexion", -44), ...both("ankle_dorsiflexion", 4),
      neck_flexion: -12, ...both("shoulder_flexion", 20),
    },
    marker: { bone: "spine_lumbar_upper", offset: [0, -0.005, -0.066] },
    view: "side_right",
    focus: ["pelvis", "head", "hand_R"],
    status: "draft",
  },
  {
    clip: "staggered-stance-arm-raise",
    label: "Low back arches",
    look: "Look at the low front ribs. In B they lift and the low back arches as the arms rise.",
    goal: "The goal here is to lift the arms while the ribs stay over the hips. B drifts from that.",
    close: "Backs normally move a little when the arms rise, and people differ. This is an enlarged illustration.",
    moment: 2,
    release: 3,
    changes: {
      lumbar_flexion: -28, pelvis_anterior_tilt: 8, ...both("hip_flexion", 8),
      neck_flexion: 15, ...both("shoulder_flexion", -20),
    },
    marker: { bone: "spine_thoracic_lower", offset: [-0.052, -0.008, 0.106] },
    view: "side_right",
    focus: ["pelvis", "head", "middle_03_R"],
    status: "draft",
  },
  {
    clip: "dumbbell-lateral-raise",
    label: "Shoulders rise toward the ears",
    look: "Look at the space between the shoulder and the ear. In B it gets smaller as the arms lift.",
    goal: "The goal here is to raise the arms with a long neck. B drifts from that.",
    close: "Shoulders normally lift a little, and people differ. This is an enlarged illustration.",
    moment: 1.3,
    release: 1.85,
    changes: {
      ...both("clavicle_elevation", 24), ...both("shoulder_flexion", -16), ...both("shoulder_axial_rotation", 13),
    },
    marker: { bone: "clavicle_R", offset: [0.029, 0.164, -0.027] },
    view: "front",
    focus: ["head", "upper_arm_L", "upper_arm_R"],
    status: "draft",
  },
  {
    clip: "forearm-plank",
    label: "Low back sags",
    look: "Look at the low back. In B it dips and the hips hang lower, while the forearms and toes stay down.",
    goal: "The goal here is to keep the head, hips and heels in one long line. B drifts from that.",
    close: "People hold this differently. This is an enlarged illustration.",
    moment: 1.7,
    release: 4.3,
    changes: {
      lumbar_flexion: -18, neck_flexion: 12,
      pelvis_anterior_tilt: [0, 0.6, 1.2, 1.9, 2.6, 2.6, 2.3, 1.7, 0.9, 0],
      ...both("hip_flexion", [0, -1, -2, -3.1, -4.4, -4.4, -4, -2.9, -1.7, 0]),
      ...both("ankle_dorsiflexion", [0, 2, 4, 6, 7.9, 7.9, 7.1, 5.4, 3.2, 0]),
      ...both("shoulder_flexion", [0, -2.6, -5.5, -8.2, -11, -11, -9.8, -7.4, -4.2, 0]),
      ...both("shoulder_external_rotation", [0, 0.1, 0.3, 0.6, 1, 1, 0.9, 0.6, 0.3, 0]),
      ...both("elbow_flexion", [0, -0.6, -1.5, -2.7, -4.4, -4.4, -3.9, -2.5, -1.1, 0]),
    },
    marker: { bone: "spine_lumbar_lower", offset: [0.01, -0.015, -0.068] },
    view: "side_right",
    focus: ["hand_R", "pelvis", "shin_R"],
    status: "draft",
  },
  {
    clip: "glute-bridge",
    label: "Low back arches",
    look: "Look at the low back. In B it curves farther off the floor and the belly lifts, while the hips stay more bent.",
    goal: "The goal here is to lift from the hips and stop before the low back arches. B drifts from that.",
    close: "Backs differ in shape and movement. This is an enlarged illustration.",
    moment: 2,
    release: 4,
    changes: {
      lumbar_flexion: -25,
      pelvis_anterior_tilt: [0, 10, 19.9, 19.9, 10, 0],
      ...both("hip_flexion", [0, 10.2, 19.9, 19.9, 10.2, 0]),
      ...both("knee_flexion", [0, 0, -0.7, -0.7, 0, 0]),
      ...both("ankle_dorsiflexion", [0, -0.1, -0.7, -0.7, -0.2, 0]),
      neck_flexion: [0, 4, 8.4, 8.4, 4, 0],
      ...both("shoulder_flexion", [0, -2.5, -5.1, -5.1, -2.5, 0]),
    },
    marker: { bone: "spine_lumbar_lower", offset: [0.009, -0.014, -0.068] },
    view: "side_right",
    focus: ["spine_thoracic_lower", "pelvis"],
    opensClose: true,
    status: "draft",
  },
  {
    clip: "single-arm-dumbbell-row",
    label: "Chest twists open",
    look: "Look at the breastbone. In B it turns toward the weight as the elbow rises, and the elbow ends higher.",
    goal: "The goal here is to pull with the arm while the chest stays nearly still. B drifts from that.",
    close: "A small turn is part of this row, and people differ. This is an enlarged illustration.",
    moment: 1.35,
    release: 2,
    changes: { thoracic_rotation_left: -24, neck_rotation_left: 20 },
    marker: { bone: "spine_thoracic_upper", offset: [0.014, 0.009, 0.124] },
    view: "three_quarter",
    focus: ["pelvis", "head", "forearm_R", "hand_L", "hand_R"],
    status: "draft",
  },
  {
    clip: "suitcase-carry",
    label: "Body leans to one side",
    look: "Look at the upper chest. In B it tips toward the weight and stays there from step to step.",
    goal: "The goal here is to walk tall while one side is loaded. B drifts from that.",
    close: "Bodies normally sway a little in walking, and people differ. This is an enlarged illustration.",
    moment: 1.733333,
    release: 4,
    changes: {
      lumbar_lateral_flexion_left: 9, thoracic_lateral_flexion_left: 7,
      shoulder_abduction_L: 16, shoulder_abduction_R: -15, neck_lateral_flexion_left: -8,
    },
    marker: { bone: "spine_thoracic_upper", offset: [0, 0.007, 0.124] },
    view: "front",
    focus: ["head", "pelvis", "hand_L", "hand_R"],
    status: "draft",
  },
  {
    clip: "lateral-step-down",
    label: "Standing knee drifts inward",
    look: "Look at the standing knee. In B it moves toward the midline as the body lowers, while the foot stays flat.",
    goal: "The goal here is to keep the knee pointing the same way as the toes. B drifts from that.",
    close: "Knees normally move a little from side to side, and people differ. This is an enlarged illustration.",
    moment: 2,
    release: 2.375,
    changes: {},
    kneeIn: { L: 18 },
    marker: { bone: "patella_L", offset: [0, 0, 0.03] },
    view: "front",
    focus: ["pelvis", "shin_L", "hindfoot_L", "hindfoot_R"],
    status: "draft",
  },
  {
    clip: "single-leg-balance",
    label: "Free-side hip drops",
    look: "Look at the front of the pelvis on the lifted-leg side. In B that side sits lower.",
    goal: "The goal here is to stand on one leg with the hips level. B drifts from that.",
    close: "A small tilt is common and people differ. This is an enlarged illustration.",
    moment: 2,
    release: 6,
    changes: {
      pelvis_lateral_tilt: -14, lumbar_lateral_flexion_left: -14, hip_abduction_R: -14.6,
      hip_abduction_L: 4.4, hip_external_rotation_L: -13.5,
    },
    marker: { bone: "pelvis", offset: [0.125, 0.023, 0.085] },
    view: "front",
    focus: ["spine_thoracic_lower", "pelvis", "shin_L", "shin_R"],
    status: "draft",
  },
  {
    clip: "bodyweight-squat",
    label: "Hips shift to one side",
    look: "Look at the pelvis from behind. In B it moves toward one foot as the body lowers.",
    goal: "The goal here is to lower straight down between both feet. B drifts from that.",
    close: "Small shifts are common in squats, and people differ. This is an enlarged illustration.",
    moment: 1.85,
    release: 2.3,
    changes: {
      hip_external_rotation_L: 18, hip_external_rotation_R: -18,
      lumbar_lateral_flexion_left: -18, thoracic_lateral_flexion_left: 15, neck_lateral_flexion_left: 3,
    },
    kneeIn: { L: 11, R: -15 },
    marker: { bone: "pelvis", offset: [0.005, 0.053, -0.088] },
    view: "back",
    focus: ["spine_thoracic_lower", "pelvis", "hindfoot_L", "hindfoot_R"],
    status: "draft",
  },
];

/** Copy a movement and add the same joint changes to its keys, each scaled by that key's weight. */
export function overlay(
  source: MotionDocument, changes: Compensation["changes"], weightAt: (frame: MotionKeyframe) => number,
): MotionDocument {
  const motion = structuredClone(source);
  for (const [i, frame] of motion.keyframes.entries()) {
    const weight = weightAt(frame);
    if (!weight) continue;
    for (const [dof, degrees] of Object.entries(changes)) {
      frame.dofs[dof] = (frame.dofs[dof] ?? 0) + (Array.isArray(degrees) ? degrees[i] : degrees * weight);
    }
  }
  return motion;
}

/** Ease from no change at setup to the whole change at the moment, and back out by the end. */
export function compensate(source: MotionDocument, { changes, kneeIn, moment, release = moment }: Compensation) {
  const weightAt = ({ t }: MotionKeyframe) => {
    const u = Math.max(0, Math.min(1, t / moment, (source.duration_s - t) / (source.duration_s - release)));
    return u * u * (3 - 2 * u);
  };
  const motion = overlay(source, changes, weightAt);
  if (kneeIn) for (const frame of motion.keyframes) {
    const { L = 0, R = 0 } = kneeIn, weight = weightAt(frame);
    frame.knee_in_deg = { L: L * weight, R: R * weight };
  }
  return motion;
}

const examples = new Map(compensations.map((example): [string, Comparison] => [example.clip, {
  left: "Original", right: example.label,
  cue: [example.look, example.goal, example.close].join(" "),
  moment: example.moment, jump: "See the change", compensation: example,
  vary: source => compensate(source, example),
}]));

export function compensationFor(id: string) {
  return examples.get(id);
}
