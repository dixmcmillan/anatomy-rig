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
  /** Degrees added to the source. */
  changes: Record<string, number>;
  /** A ring at the same landmark on both figures. The offset is in metres in the bone's own axes. */
  marker: { bone: string; offset: [number, number, number] };
  view: CameraPreset;
  /** Landmarks kept in the close-up. */
  focus: string[];
  /** Kept here because the teaching review of the clip does not cover its example. */
  status: "draft";
}

const both = (name: string, degrees: number) => ({ [name + "_L"]: degrees, [name + "_R"]: degrees });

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
];

/** Copy a movement and add the same joint changes to its keys, each scaled by that key's weight. */
export function overlay(
  source: MotionDocument, changes: Record<string, number>, weightAt: (frame: MotionKeyframe) => number,
): MotionDocument {
  const motion = structuredClone(source);
  for (const frame of motion.keyframes) {
    const weight = weightAt(frame);
    if (!weight) continue;
    for (const [dof, degrees] of Object.entries(changes)) {
      frame.dofs[dof] = (frame.dofs[dof] ?? 0) + degrees * weight;
    }
  }
  return motion;
}

/** Ease from no change at setup to the whole change at the moment, and back out by the end. */
export function compensate(source: MotionDocument, { changes, moment, release = moment }: Compensation) {
  return overlay(source, changes, ({ t }) => {
    const u = Math.max(0, Math.min(1, t / moment, (source.duration_s - t) / (source.duration_s - release)));
    return u * u * (3 - 2 * u);
  });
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
