// From the sacrum up. The first name in each interval is the bone above it.
export const intervals = [
  "L5-S1", "L4-L5", "L3-L4", "L2-L3", "L1-L2", "T12-L1",
  "T11-T12", "T10-T11", "T9-T10", "T8-T9", "T7-T8", "T6-T7",
  "T5-T6", "T4-T5", "T3-T4", "T2-T3", "T1-T2",
] as const;

export type Disc = typeof intervals[number];
