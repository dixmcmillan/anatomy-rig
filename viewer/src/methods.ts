// Only an exact motion tag earns a "Tagged" label. Curated matches describe
// individual demonstrations, without attributing a program or assessment.
type Method = {
  label: string;
  query: RegExp;
  tags?: string[];
  related?: string[];
  adaptations?: Record<string, string>;
};

function tagged(name: string, query: RegExp): Method {
  return { label: name + " (tagged)", query, tags: [name] };
}

export const trainingMethods: Record<string, Method> = {
  frs: { label: "FRS techniques", query: /\b(frs|functional range systems?)\b/, tags: ["FRS", "FRC"] },
  frc: tagged("FRC", /\b(frc|functional range conditioning)\b/),
  pnf: tagged("PNF", /\b(pnf|proprioceptive neuromuscular facilitation)\b/),
  "tai-chi": tagged("Tai chi", /\b(tai ?chi|tai ?ji(?:quan)?)\b/),
  dns: {
    label: "DNS", query: /\b(dns|dynamic neuromuscular stabilization)\b/, tags: ["DNS"],
    adaptations: { "low-to-high-oblique-sit": "Forearm to hand in oblique sitting" },
  },
  pilates: tagged("Pilates", /\bpilates\b/),
  ballet: { label: "Ballet / barre", query: /\b(ballet(?: (?:and )?barre)?|barre)\b/, tags: ["Ballet"] },
  yoga: tagged("Yoga", /(?<!toe )\byoga\b(?! blocks?\b)/),
  feldenkrais: {
    label: "Feldenkrais", query: /\bfeldenkrais\b/, tags: ["Feldenkrais"],
    adaptations: { "head-and-knee-counter-rotation": "Opposing head and knee turns" },
  },
  qigong: tagged("Qigong", /\b(qi ?gong|ba ?duan ?jin|eight brocades)\b/),
  mcgill: {
    label: "McGill-style trunk work",
    query: /\bmcgill(?: style)?(?: big (?:3|three)| trunk work)?\b/,
    related: ["modified-curl-up", "bird-dog"],
    adaptations: { "kneeling-side-bridge": "Bent-knee side bridge" },
  },
  otago: {
    label: "Otago-style exercises",
    query: /\botago(?: style)?(?: strength and balance)?\b/,
    related: [
      "standing-calf-raise", "standing-tibialis-raise", "quiet-tandem-stance", "single-leg-balance",
      "tandem-walking", "heel-walking", "toe-walking", "walking-backward", "unloaded-lateral-walking",
      "figure-eight-walking", "stair-ascent", "stair-descent",
    ],
    adaptations: {
      "bench-sit-to-stand": "Hands-free sit-to-stand",
      "seated-pick-up-to-stand": "Weighted sit-to-stand",
      "long-arc-knee-extension": "Unweighted knee extension",
      "supported-standing-hamstring-curl": "Unweighted knee curl",
      "standing-hip-abduction-hold": "Isometric hip abduction",
    },
  },
  atg: {
    label: "Knees over toes",
    query: /\b(atg|knees? over toes|kneesovertoes)\b/,
    tags: ["knee-over-toes", "knees-over-toes"],
    related: ["standing-tibialis-raise", "reverse-step-up"],
    adaptations: { "seated-tibialis-raise": "Seated toe raise" },
  },
  mckenzie: {
    label: "Repeated spinal movements",
    query: /\b(mckenzie(?: method)?|mdt|repeated spinal (?:movements?|motion))\b/,
    related: ["prone-press-up", "standing-lumbar-extension", "cervical-retraction-into-extension",
      "seated-chin-tuck", "seated-neck-extension"],
  },
  boxing: tagged("Boxing", /\b(?:shadow ?)?boxing\b/),
  calisthenics: {
    label: "Calisthenics",
    query: /\bcalisthenics?\b/,
    related: ["wall-push-up", "incline-push-up", "push-up", "double-push-up", "pike-push-up", "pull-up",
      "scapular-pull-up", "hanging-knee-raise", "tuck-l-sit", "straight-leg-l-sit",
      "bent-knee-hollow-hold", "hollow-rock", "prone-arch-hold", "high-plank-shoulder-taps",
      "kneeling-forearm-plank", "forearm-plank", "side-plank", "bodyweight-squat"],
  },
  ground: {
    label: "Ground movement",
    query: /\bground (?:movements?|flow)\b/,
    related: ["forward-bear-crawl", "backward-crab-walk", "lateral-ape-step", "tripod-get-up",
      "bear-sit-through", "beast-to-loaded-beast", "crab-reach", "crawl-in-place", "quadruped-knee-hover",
      "shin-box-switch", "floor-get-up", "half-kneel-to-stand", "oblique-sit-with-reach", "tripod-weight-transfer",
      "low-to-high-oblique-sit", "side-sit-to-all-fours", "leg-led-segmental-roll"],
  },
};

export function methodsFor(id: string, tags: string[]) {
  const methods = new Map<string, string>();
  const adaptations: string[] = [];
  for (const [key, method] of Object.entries(trainingMethods)) {
    const tag = method.tags?.find(t => tags.includes(t.toLowerCase()));
    if (tag) methods.set(key, "Tagged " + tag);
    else if (method.related?.includes(id)) methods.set(key, "Related · " + method.label);
    else if (method.adaptations && Object.hasOwn(method.adaptations, id)) {
      const variation = method.adaptations[id];
      adaptations.push(variation);
      methods.set(key, "Adaptation · " + method.label + " · " + variation);
    }
  }
  return { methods, adaptations };
}
