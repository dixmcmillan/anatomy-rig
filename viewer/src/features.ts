import { alternateFor, comparisonFor, comparisonKind } from "./comparisons";
import { compensationFor } from "./compensations";
import { buildsFor, type FigureBuild } from "./figure-build";
import { motionGuideFor } from "./motion-guides";
import type { MotionEntry } from "./registry";

export const buildLabels = {
  original: "Original", fuller: "Fuller figure", female: "Female frame", soft_torso: "Softer torso",
  waist: "Fuller waist", legs: "Fuller legs",
} satisfies Record<FigureBuild, string>;

export const featureLabels = {
  fuller: buildLabels.fuller,
  female: buildLabels.female,
  soft_torso: buildLabels.soft_torso,
  waist: buildLabels.waist,
  legs: buildLabels.legs,
  guides: "Motion guides",
  anatomy: "Shoulder anatomy",
  hip: "Hip anatomy",
  knee: "Knee anatomy",
  ankle: "Ankle anatomy",
  spine: "Spine anatomy",
  learn: "Learn",
  pair: "Paired comparison",
  variation: "Illustrated variation",
  limit: "What if?",
  compensation: "See a compensation",
};

export type Feature = keyof typeof featureLabels;

export function hasHipCutaway(id: string) {
  return id === "hip-car" || id === "bodyweight-squat" || id === "hip-led-squat";
}

export function hasKneeCutaway(id: string) {
  return id === "forward-step-down" || id === "long-arc-knee-extension"
    || id === "bodyweight-squat" || id === "reverse-lunge";
}

export function hasAnkleCutaway(id: string) {
  return id === "ankle-pump" || id === "seated-ankle-cars" || id === "knee-to-wall-ankle-rock"
    || id === "straight-knee-heel-drop-off-a-step" || id === "bent-knee-heel-drop-off-a-step"
    || id === "standing-calf-raise";
}

export function hasSpineCutaway(id: string) {
  return id === "cat-cow" || id === "lumbar-roll-up" || id === "prone-press-up"
    || id === "barbell-romanian-deadlift" || id === "wall-reach-hip-hinge";
}

// Describe the movement independently of the active view. The shoulder
// cutaway attaches to the shared rig, including on unbaked Studio drafts.
export function featuresFor(motion: Pick<MotionEntry, "id" | "teaching">, customDraft = false): Feature[] {
  const features: Feature[] = ["anatomy"];
  if (customDraft) return features;
  const { id, teaching } = motion;
  if (hasHipCutaway(id)) features.push("hip");
  if (hasKneeCutaway(id)) features.push("knee");
  if (hasAnkleCutaway(id)) features.push("ankle");
  if (hasSpineCutaway(id)) features.push("spine");
  for (const build of buildsFor(id)) {
    if (build !== "original") features.push(build);
  }
  if (motionGuideFor(id)) features.push("guides");
  if (teaching) features.push("learn");
  for (const comparison of [comparisonFor(id), alternateFor(id), compensationFor(id)]) {
    const kind = comparison && comparisonKind(comparison);
    if (kind && !features.includes(kind)) features.push(kind);
  }
  return features;
}
