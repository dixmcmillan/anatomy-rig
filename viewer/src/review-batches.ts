import { catalog } from "./catalog";
import { MOTION_DIFFICULTIES, type MotionEntry } from "./registry";

export type ReviewBatch = { title: string; entries: MotionEntry[] };

// Keep small families with their neighbors, even in a partial library.
const order = [
  "Lunge", "Hinge", "Squat", "Bridge", "Push", "Pull", "Trunk stability", "Calf raise",
  "Step", "Walk & carry", "Balance", "Jump", "Ground movement",
  "Hip rotation", "Hip flexion & extension", "Hip abduction & adduction",
  "Knee bend & extend", "Knee rotation", "Ankle motion", "Foot & toe control",
  "Shoulder rotation", "Traction & foam rolling", "Reach overhead", "Scapular control", "Arm raise & fly",
  "Elbow bend & extend", "Forearm rotation", "Wrist control", "Hand & grip",
  "Trunk rotation", "Diagonals & punches", "Side bend", "Spine & torso", "Neck & gaze", "Nerve glide",
];

const families: Record<string, string> = {
  Transfer: "Ground movement",
  "Hip traction": "Traction & foam rolling",
  "Knee traction": "Traction & foam rolling",
  "Shoulder traction": "Traction & foam rolling",
  "Foam rolling": "Traction & foam rolling",
  Diagonal: "Diagonals & punches",
  Punch: "Diagonals & punches",
  "Spinal flexion & extension": "Spine & torso",
  "Pelvic control": "Spine & torso",
  "Torso surface motion": "Spine & torso",
  "Neck control": "Neck & gaze",
  Gaze: "Neck & gaze",
};

/** Partition the full manifest before applying progress. Saving a review must never reshuffle a batch. */
export function reviewBatches(motions: MotionEntry[]): ReviewBatch[] {
  const patterns = new Map<string, MotionEntry[]>(order.map(name => [name, []]));
  for (const entry of motions) {
    const pattern = catalog[entry.id]?.[2] ?? "Other";
    const family = families[pattern] ?? pattern;
    if (!patterns.has(family)) patterns.set(family, []);
    patterns.get(family)!.push(entry);
  }

  const groups: ReviewBatch[] = [];
  for (const [pattern, entries] of patterns) {
    if (!entries.length) continue;
    const previous = groups.at(-1);
    if (previous && (entries.length < 5 || previous.entries.length < 5)) {
      previous.title += " + " + pattern;
      previous.entries.push(...entries);
    } else {
      groups.push({ title: pattern, entries });
    }
  }

  const count = (entries: MotionEntry[]) => Math.ceil(entries.length / 10);
  const batches: ReviewBatch[] = [];
  function split(title: string, entries: MotionEntry[]) {
    const n = count(entries);
    for (let i = 0; i < n; i++) {
      batches.push({
        title: n === 1 ? title : `${title} · ${i + 1} of ${n}`,
        entries: entries.slice(Math.ceil(entries.length * i / n), Math.ceil(entries.length * (i + 1) / n)),
      });
    }
  }

  for (const { title, entries } of groups) {
    // Prefer named difficulty groups when they fit without creating extra or undersized sessions.
    const levels = MOTION_DIFFICULTIES.map(level => entries.filter(m => m.difficulty === level)).filter(g => g.length);
    if (levels.length > 1 && levels.every(g => g.length >= 5) && entries.every(m => m.difficulty)
        && levels.reduce((sum, g) => sum + count(g), 0) === count(entries)) {
      for (const level of levels) {
        const name = level[0].difficulty!;
        split(title + " · " + name[0].toUpperCase() + name.slice(1), level);
      }
    } else {
      split(title, entries);
    }
  }
  return batches;
}

/** Start at a bookmark or just after the current demo. Wrap once to pick up skips. */
export function nextPending(entries: MotionEntry[], seen: (id: string) => boolean, bookmark?: string, advance = false) {
  const start = entries.findIndex(entry => entry.id === bookmark);
  const offset = start < 0 ? 0 : start + Number(advance);
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[(offset + i) % entries.length];
    if (!seen(entry.id)) return entry;
  }
}
