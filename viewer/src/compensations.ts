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
  {
    clip: "kettlebell-goblet-squat",
    label: "Heels lift",
    look: "Look at the heels. In B they come off the floor near the bottom, so the front of each foot holds the squat.",
    goal: "The goal here is to keep the whole foot down while the hips and knees bend. B drifts from that.",
    close: "Feet and ankles differ, and some squats raise the heels on purpose. This is an enlarged illustration.",
    moment: 1.65,
    release: 2.3,
    changes: { ...both("foot_roll", 22) },
    marker: { bone: "hindfoot_R", offset: [0.032, -0.022, -0.048] },
    view: "side_right",
    focus: ["shin_R", "hindfoot_R", "toe_1_02_R", "hindfoot_L"],
    opensClose: true,
    status: "draft",
  },
  {
    clip: "conventional-barbell-deadlift",
    label: "Body leans back at the top",
    look: "Look at the low back. In B the chest travels behind the hips at the top, and the low back arches to get there.",
    goal: "The goal here is to finish tall with the ribs over the hips. B drifts from that.",
    close: "People finish this lift differently. This is an enlarged illustration.",
    moment: 2.5,
    release: 2.833333,
    changes: {
      lumbar_flexion: -16, thoracic_flexion: -4, pelvis_anterior_tilt: -6, ...both("hip_flexion", -6),
      neck_flexion: 16,
      ...both("shoulder_flexion", [
        0, -1.9, -2.7, -3.4, -4.2, -5, -5.7, -6.4, -7, -7.1, -6.9, -6.4, -5.8, -5.3, -4.9, -4.6, -4.3, -4, -3.8, -3.5,
        -3.4, -3.3, -3.3, -3.4, -3.5, -3.8, -4, -4.3, -4.6, -4.9, -5.3, -5.8, -6.4, -6.9, -7.1, -7, -6.4, -5.7, -5,
        -4.2, -3.4, -2.7, -1.9, 0,
      ]),
    },
    marker: { bone: "spine_lumbar_upper", offset: [0, -0.005, -0.066] },
    view: "side_right",
    focus: ["pelvis", "head", "hand_R"],
    status: "draft",
  },
  {
    clip: "half-kneeling-single-arm-dumbbell-press",
    label: "Front ribs lift",
    look: "Look at the low front ribs. In B they lift as the weight goes up, so the shoulder moves less to get there.",
    goal: "The goal here is to press overhead while the ribs stay over the hips. B drifts from that.",
    close: "Backs move a little when an arm rises, and people differ. This is an enlarged illustration.",
    moment: 2,
    release: 4,
    changes: {
      lumbar_flexion: -26, pelvis_anterior_tilt: 12, neck_flexion: 10, shoulder_flexion_R: -14,
      hip_flexion_L: [0, 11.9, 11.9, 0], hip_flexion_R: [0, 12.7, 12.7, 0], knee_flexion_L: [0, -0.8, -0.8, 0],
      knee_flexion_R: [0, 0.7, 0.7, 0], ankle_dorsiflexion_L: [0, -0.7, -0.7, 0],
      ankle_dorsiflexion_R: [0, -0.1, -0.1, 0],
    },
    marker: { bone: "spine_thoracic_lower", offset: [-0.052, -0.008, 0.106] },
    view: "side_right",
    focus: ["pelvis", "head", "hand_R"],
    status: "draft",
  },
  {
    clip: "reverse-lunge",
    label: "Front heel lifts",
    look: "Look at the front heel. In B it comes off the floor as the body lowers, so the front of the foot carries the push.",
    goal: "The goal here is to keep the front foot flat and push through all of it. B drifts from that.",
    close: "Feet and ankles differ. This is an enlarged illustration.",
    moment: 2.4,
    changes: {
      foot_roll_L: 22,
      hip_flexion_R: [
        0, -0.1, -0.1, -0.1, 0.1, 0.8, -1.1, -1.1, -0.9, -0.5, -0.1, 0.5, -0.1, -0.6, -0.9, -1.2, -1.2, 0.8, 0.2,
        -0.1, -0.1, -0.1, 0,
      ],
      knee_flexion_R: [
        0, -0.3, -0.6, -1.2, -1.7, -1.6, -5.5, -5.8, -5.8, -5.8, -5.7, -5.7, -5.8, -6, -6, -6.2, -5.9, -1.7, -1.8,
        -1.3, -0.7, -0.3, 0,
      ],
      ankle_dorsiflexion_R: [
        0, -0.8, -1.8, -3.2, -6, -8.6, -8.1, -7, -6.5, -6.2, -5.8, -5.5, -5.9, -6.4, -6.8, -7.4, -8.6, -9.2, -6.4,
        -3.4, -1.9, -0.9, 0,
      ],
    },
    marker: { bone: "hindfoot_L", offset: [-0.02, -0.027, -0.051] },
    view: "side_left",
    focus: ["shin_L", "hindfoot_L", "toe_1_02_L"],
    opensClose: true,
    status: "draft",
  },
  {
    clip: "split-squat",
    label: "Front knee drifts inward",
    look: "Look at the front knee. In B it moves toward the midline as the body lowers, while the foot stays flat.",
    goal: "The goal here is to keep the front knee pointing the same way as the toes. B drifts from that.",
    close: "Knees normally move a little from side to side, and people differ. This is an enlarged illustration.",
    moment: 1.95,
    release: 2.4,
    changes: {},
    kneeIn: { L: 18 },
    marker: { bone: "patella_L", offset: [0, 0, 0.03] },
    view: "front",
    focus: ["pelvis", "shin_L", "hindfoot_L", "hindfoot_R"],
    status: "draft",
  },
  {
    clip: "forward-step-up",
    label: "Chest stays tipped forward",
    look: "Look at the upper chest. In B it is still ahead of the hips at the top of the step, and the standing hip stays bent.",
    goal: "The goal here is to finish tall on the step. B drifts from that.",
    close: "Some forward tip is part of stepping up, and people differ. This is an enlarged illustration.",
    moment: 1.98,
    release: 2,
    changes: { pelvis_anterior_tilt: 24, ...both("hip_flexion", 24), neck_flexion: -10 },
    marker: { bone: "spine_thoracic_upper", offset: [0, 0.007, 0.124] },
    view: "side_right",
    focus: ["head", "pelvis", "hindfoot_L"],
    status: "draft",
  },
  {
    clip: "standing-hip-abduction-hold",
    label: "Body leans over the standing leg",
    look: "Look at the upper chest. In B it tips over the standing leg, so the foot gets as high with less movement at the hip.",
    goal: "The goal here is to lift the leg from the hip while the trunk stays tall. B drifts from that.",
    close: "A small lean is common and people differ. This is an enlarged illustration.",
    moment: 2,
    release: 5,
    changes: {
      pelvis_lateral_tilt: 12, hip_abduction_R: 12, hip_abduction_L: -12, neck_lateral_flexion_left: 8,
    },
    marker: { bone: "spine_thoracic_upper", offset: [0, 0.007, 0.124] },
    view: "front",
    focus: ["head", "pelvis", "hindfoot_L", "hindfoot_R"],
    status: "draft",
  },
  {
    clip: "push-up",
    label: "Head drops toward the floor",
    look: "Look at the back of the head. In B it hangs below the line of the back, so the face gets near the floor before the chest does.",
    goal: "The goal here is to keep the head, hips and heels in one long line. B drifts from that.",
    close: "People hold the head differently. This is an enlarged illustration.",
    moment: 0.85,
    release: 3.05,
    changes: { neck_flexion: [0, 14, 36, 9, 9, 36, 14, 0], head_flexion: [0, 5, 14, 3.5, 3.5, 14, 5, 0] },
    marker: { bone: "head", offset: [0, 0.064, -0.098] },
    view: "side_right",
    focus: ["head", "hand_R", "pelvis"],
    status: "draft",
  },
  {
    clip: "bridge-march",
    label: "Lifted-side hip drops",
    look: "Look at the front of the pelvis on the lifted-leg side. In B that side sinks toward the floor when the foot comes up.",
    goal: "The goal here is to keep both hips level and high as one foot lifts. B drifts from that.",
    close: "A small dip is common and people differ. This is an enlarged illustration.",
    moment: 2,
    release: 3,
    changes: {
      pelvis_rotation_left: -18, hip_flexion_L: [0, 2.2, 2.2, 0], hip_abduction_L: [0, 0.2, 0.2, 0],
      hip_external_rotation_L: [0, 18.1, 18.1, 0], lumbar_rotation_left: [0, 9, 9, 0],
      thoracic_rotation_left: [0, 9, 9, 0], lumbar_lateral_flexion_left: [0, -0.5, -0.5, 0],
      thoracic_lateral_flexion_left: [0, 0.9, 0.9, 0], lumbar_flexion: [0, 2.5, 2.5, 0],
      thoracic_flexion: [0, -6, -6, 0], neck_flexion: [0, -0.8, -0.8, 0], pelvis_anterior_tilt: [0, 4, 4, 0],
      pelvis_lateral_tilt: [0, 0.8, 0.8, 0],
    },
    marker: { bone: "pelvis", offset: [-0.125, 0.023, 0.085] },
    view: "front",
    focus: ["pelvis", "shin_L", "shin_R", "spine_thoracic_lower"],
    status: "draft",
  },
  {
    clip: "dumbbell-front-rack-carry",
    label: "Body leans back",
    look: "Look at the low back. In B the chest sits behind the hips from step to step, and the low back arches under the weights.",
    goal: "The goal here is to stay tall while weight sits in front of the shoulders. B drifts from that.",
    close: "People carry a front load differently. This is an enlarged illustration.",
    moment: 0.6,
    release: 3.64,
    changes: { lumbar_flexion: -16, thoracic_flexion: -4, neck_flexion: 8 },
    marker: { bone: "spine_lumbar_upper", offset: [0, -0.005, -0.066] },
    view: "side_right",
    focus: ["pelvis", "head", "hand_R"],
    status: "draft",
  },
  {
    clip: "single-leg-romanian-deadlift",
    label: "Hips turn open",
    look: "Look at the back of the pelvis. In B the lifted-leg side turns up toward the ceiling as the chest lowers.",
    goal: "The goal here is to hinge on one leg while both hips face the floor. B drifts from that.",
    close: "A small turn is common and people differ. This is an enlarged illustration.",
    moment: 3.98,
    release: 4,
    changes: {
      pelvis_rotation_left: 22, hip_flexion_R: [0, -0.8, 0], hip_abduction_R: [0, 21, 0],
      hip_external_rotation_R: [0, 6.5, 0], shoulder_abduction_L: [0, -43.4, 0],
      shoulder_abduction_R: [0, 22.5, 0],
    },
    marker: { bone: "pelvis", offset: [0.005, 0.053, -0.088] },
    view: "back",
    focus: ["pelvis", "spine_thoracic_upper", "hindfoot_L", "hindfoot_R"],
    status: "draft",
  },
  {
    clip: "farmers-walk",
    label: "Shoulders rise toward the ears",
    look: "Look at the space between the shoulder and the ear. In B it stays smaller from step to step.",
    goal: "The goal here is to let the arms hang long while the body walks tall. B drifts from that.",
    close: "Shoulders sit at different heights from person to person. This is an enlarged illustration.",
    moment: 0.6,
    release: 3.64,
    changes: { ...both("clavicle_elevation", 22) },
    marker: { bone: "clavicle_R", offset: [0.029, 0.164, -0.027] },
    view: "front",
    focus: ["head", "upper_arm_L", "upper_arm_R", "pelvis"],
    status: "draft",
  },
  {
    clip: "two-handed-floor-to-waist-kettlebell-lift",
    label: "Hips rise first",
    look: "Look at the hips. In B they come up ahead of the chest as the weight leaves the floor, so the trunk tips further forward.",
    goal: "The goal here is to bring the hips and the chest up together. B drifts from that.",
    close: "People lift from the floor differently. This is an enlarged illustration.",
    moment: 0.875,
    release: 1.25,
    changes: {
      ...both("knee_flexion", [0, -25, -28, -23, -13, -3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ...both("ankle_dorsiflexion", [0, -10.1, -13.8, -12.5, -7.5, -1.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      pelvis_anterior_tilt: [0, 15.4, 14.5, 10.9, 7.3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ...both("hip_flexion", [0, 0.5, 0.3, 0.4, 1.8, 1.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ...both("shoulder_flexion", [0, 7.9, 6, 2.9, 0.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    },
    marker: { bone: "pelvis", offset: [0.005, 0.053, -0.088] },
    view: "side_right",
    focus: ["pelvis", "head", "hand_R", "shin_R"],
    status: "draft",
  },
  {
    clip: "lateral-kickstand-squat",
    label: "Body leans over the bending leg",
    look: "Look at the upper chest. In B it tips sideways over the bending knee as the hips sit back.",
    goal: "The goal here is to sit into one hip while the shoulders stay level. B drifts from that.",
    close: "A small lean is common and people differ. This is an enlarged illustration.",
    moment: 1.4,
    release: 2,
    changes: {
      lumbar_lateral_flexion_left: -12, thoracic_lateral_flexion_left: -12, neck_lateral_flexion_left: 10,
      shoulder_abduction_L: -19.9, shoulder_abduction_R: 18.3, shoulder_flexion_L: -2.9, shoulder_flexion_R: 9.1,
    },
    marker: { bone: "spine_thoracic_upper", offset: [0, 0.007, 0.124] },
    view: "front",
    focus: ["head", "pelvis", "hand_L", "hand_R"],
    status: "draft",
  },
  {
    clip: "standing-single-arm-anti-rotation-press",
    label: "Hips turn toward the band",
    look: "Look at the front of the pelvis. In B it turns toward the anchor as the hand presses out, and the chest and the hand go with it.",
    goal: "The goal here is to press straight ahead while the hips and chest stay square. B drifts from that.",
    close: "A small turn is common and people differ. This is an enlarged illustration.",
    moment: 2,
    release: 4,
    changes: { pelvis_rotation_left: -18, lumbar_rotation_left: -5, thoracic_rotation_left: -8, neck_rotation_left: 24 },
    marker: { bone: "pelvis", offset: [-0.125, 0.023, 0.085] },
    view: "three_quarter",
    focus: ["head", "pelvis", "hand_R", "shin_L"],
    status: "draft",
  },
  {
    clip: "high-plank-shoulder-taps",
    label: "Hips ride high",
    look: "Look at the hips. In B they sit above the line from the shoulders to the heels while the hands take turns lifting.",
    goal: "The goal here is to keep the shoulders, hips and heels in one long line. B drifts from that.",
    close: "People hold a plank differently. This is an enlarged illustration.",
    moment: 1.5,
    release: 4.5,
    changes: {
      ...both("hip_flexion", [0, 14.4, 18, 24, 24, 24, 24, 24, 24, 24, 14.4, 3.6, 0]),
      pelvis_anterior_tilt: [0, 9.7, 11.8, 15.7, 15.7, 15.6, 15.6, 15.6, 15.7, 15.7, 9.5, 2.4, 0],
      ...both("ankle_dorsiflexion", [0, -13.7, -18.2, -25.3, -25.3, -25.3, -25.4, -25.4, -25.3, -25.3, -14.4, -3.4, 0]),
      ...both("hip_abduction", [0, -0.4, -0.5, -0.7, -0.7, -0.7, -0.7, -0.7, -0.7, -0.7, -0.4, -0.1, 0]),
      shoulder_flexion_L: [0, 5, 9, 13.1, 13.1, 13.2, 13.4, 13.4, 13.9, 15.6, 9.4, 1.9, 0],
      shoulder_flexion_R: [0, 4, 9.9, 15.6, 15.6, 14, 13.4, 13.4, 13.1, 13.1, 7.2, 1.7, 0],
      elbow_flexion_L: [0, 7, 3.1, 2.8, 2.8, 2.5, 2.2, 2.1, 0.9, 0.7, 0.6, 0, 0],
      elbow_flexion_R: [0, 9.1, 1.2, 0.9, 0.9, 0.6, 2.1, 2.2, 2.8, 2.7, 2.1, 0.5, 0],
      shoulder_abduction_L: [0, -0.1, 0, 0, 0, 0, 0, 0, -0.1, 0.2, 0.2, 0, 0],
      shoulder_abduction_R: [0, -0.1, -0.1, 0.4, 0.4, -0.1, 0, 0, 0, 0, 0, 0, 0],
    },
    marker: { bone: "pelvis", offset: [0.005, 0.053, -0.088] },
    view: "side_right",
    focus: ["hand_R", "pelvis", "hindfoot_R"],
    status: "draft",
  },
  {
    clip: "squat-jump-to-stick",
    label: "Knees move inward on landing",
    look: "Look at the knees. In B they move toward each other as the landing is absorbed, while the feet stay flat.",
    goal: "The goal here is to land with each knee pointing the same way as the toes. B drifts from that.",
    close: "Knees normally move a little from side to side, and people differ. This is an enlarged illustration.",
    moment: 2.6,
    release: 4.2,
    changes: {},
    kneeIn: { L: 13, R: 13 },
    marker: { bone: "patella_L", offset: [0, 0, 0.03] },
    view: "front",
    focus: ["pelvis", "shin_L", "shin_R", "hindfoot_L", "hindfoot_R"],
    status: "draft",
  },
  {
    clip: "pull-up",
    label: "Shoulders stay near the ears",
    look: "Look at the space between the shoulder and the ear. In B it stays small at the top, and the chin ends lower against the bar.",
    goal: "The goal here is to draw the shoulders down as the elbows bend. B drifts from that.",
    close: "Shoulders move differently from person to person. This is an enlarged illustration.",
    moment: 1.8,
    release: 2.5,
    changes: { ...both("clavicle_elevation", 22) },
    marker: { bone: "clavicle_R", offset: [0.029, 0.164, -0.027] },
    view: "back",
    focus: ["head", "upper_arm_L", "upper_arm_R", "hand_L", "hand_R"],
    opensClose: true,
    status: "draft",
  },
  {
    clip: "dumbbell-bent-over-row",
    label: "Chest lifts as the weights come up",
    look: "Look at the upper chest. In B it rises as the elbows pull back, so the hips open and the weights travel higher.",
    goal: "The goal here is to hold the hinge while the arms pull. B drifts from that.",
    close: "Some trunk movement is common in a row, and people differ. This is an enlarged illustration.",
    moment: 1.38,
    changes: { pelvis_anterior_tilt: -18, ...both("hip_flexion", -18), neck_flexion: 8 },
    marker: { bone: "spine_thoracic_upper", offset: [0, 0.007, 0.124] },
    view: "side_right",
    focus: ["pelvis", "head", "hand_R"],
    status: "draft",
  },
  {
    clip: "wall-reach-hip-hinge",
    label: "Knees keep bending",
    look: "Look at the knees. In B they keep bending as the chest lowers, so the hips sink toward the floor.",
    goal: "The goal here is to send the hips back while the knees stay soft and quiet. B drifts from that.",
    close: "Some knee bend is part of a hinge, and people differ. This is an enlarged illustration.",
    moment: 2.5,
    release: 3.5,
    changes: { ...both("knee_flexion", 36), ...both("ankle_dorsiflexion", 18), ...both("hip_flexion", 18) },
    marker: { bone: "patella_R", offset: [0, 0, 0.03] },
    view: "side_right",
    focus: ["pelvis", "head", "hindfoot_R"],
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
