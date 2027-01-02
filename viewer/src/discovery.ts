import type { MotionCategory, MotionEntry } from "./registry";
import type { MotionDocument } from "./solver";
import { catalog } from "./catalog";
import { methodsFor, trainingMethods } from "./methods";
import { relationships, type Relation } from "./relationships";
import type { Feature } from "./features";

export const CATEGORY_LABELS: Record<MotionCategory, string> = {
  strength: "Strength",
  cars: "CARs",
  pails_rails: "PAILs / RAILs",
  mobility: "Mobility",
  locomotion: "Flow",
  articulation: "Articulation",
};

const EQUIPMENT_LABELS: Record<string, string> = {
  none: "No equipment",
  bodyweight: "Bodyweight",
  barbell: "Barbell",
  trx: "TRX",
  floor: "Floor",
  bench: "Bench",
  box: "Box",
  wall: "Wall",
  pullup_bar: "Pull-Up Bar",
  slant_board: "Slant Board",
  dumbbell: "Dumbbell",
  kettlebell: "Kettlebell",
  yoga_block: "Yoga Block",
  indian_club: "Indian Club",
  thigh_band: "Thigh Band",
  dowel: "Dowel",
  pole: "Pole / Dowel",
  stability_ball: "Stability Ball",
  balance_dome: "Balance Dome",
  balance_platform: "Balance Dome (Flat Side Up)",
  slider: "Slider",
  resistance_band: "Resistance Band",
  sandbag: "Sandbag",
  step: "Aerobic Step",
};

export function formatEquipment(eq: string): string {
  return (
    EQUIPMENT_LABELS[eq] ??
    eq
      .split("_")
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
      .join(" ")
  );
}

// Other names people use when leaving equipment out. IDs, labels and the last word
// of an ID ("band", "ball") are added automatically.
const equipmentAliases: Record<string, string[]> = {
  barbell: ["bar"],
  trx: ["suspension", "suspension trainer", "suspension strap", "strap"],
  pullup_bar: ["chin up bar", "chinup bar"],
  bench: ["weight bench"],
  box: ["plyo box"],
  step: ["stair"],
  dumbbell: ["db", "dumb bell"],
  kettlebell: ["kb", "kettle bell"],
  slant_board: ["wedge"],
  yoga_block: ["yoga brick", "brick"],
  thigh_band: ["hip band", "mini band", "loop band", "booty band"],
  resistance_band: ["exercise band", "loop band", "tubing"],
  dowel: ["stick", "broomstick"],
  pole: ["dowel", "stick"],
  stability_ball: ["swiss ball", "exercise ball", "gym ball"],
  balance_dome: ["bosu", "bosu ball"],
  balance_platform: ["bosu", "bosu ball", "balance dome", "dome"],
  slider: ["glider", "sliding disc"],
  sandbag: ["sand bag"],
};

type Movement = MotionEntry | MotionDocument;
export type Filters = Partial<Record<
  "area" | "muscle" | "method" | "technique" | "pattern" | "position" |
  "goal" | "difficulty" | "category" | "equipment", string
>> & { feature?: Feature };

export function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export const muscleLabels: Record<string, string> = {
  abdominals: "Abdominals", biceps: "Biceps", calves: "Calves", deltoid: "Deltoid",
  erector_spinae: "Erector spinae", foot_intrinsics: "Foot intrinsics", forearm_flexors: "Forearm flexors",
  gluteus_maximus: "Gluteus maximus", gluteus_medius: "Gluteus medius", hamstrings: "Hamstrings",
  latissimus: "Latissimus dorsi", obliques: "Obliques", pectoralis: "Pectoralis major",
  quadriceps: "Quadriceps", serratus: "Serratus anterior", tibialis_anterior: "Tibialis anterior",
  trapezius_upper: "Upper trapezius", triceps: "Triceps",
};

export function muscleKey(id: string) {
  return id.replace(/_[LR]$/, "");
}

const muscleAliases: Record<string, string> = {
  "glute med": "gluteus_medius", "glute medius": "gluteus_medius", "glute max": "gluteus_maximus",
  "glute maximus": "gluteus_maximus", "side glutes": "gluteus_medius", "glute meds": "gluteus_medius",
  glutes: "glutes", gluteals: "glutes", quads: "quadriceps", quad: "quadriceps",
  hamstring: "hamstrings", hammies: "hamstrings", abs: "abdominals", lats: "latissimus",
  delts: "deltoid", pecs: "pectoralis", calf: "calves", "upper traps": "trapezius_upper",
  serratus: "serratus", "tib ant": "tibialis_anterior", deltoids: "deltoid",
};
for (const [key, label] of Object.entries(muscleLabels)) muscleAliases[normalize(label)] = key;
const aliases = Object.keys(muscleAliases).sort((a, b) => b.length - a.length);

const focusAreas: Record<string, string> = {
  hip: "Hip", knee: "Knee", core: "Core", shoulder: "Shoulder",
  thoracic_spine: "Thoracic spine", posterior_chain: "Posterior chain", full_body: "Full body",
};

/** Clips awaiting review open from their link or a review batch, not from the library. */
export const isPrototype = ({ tags }: Movement) => tags?.includes("prototype") ?? false;

// Use whole-exercise targets, never an incidental highlight from a setup phase.
// The caller supplies `features` (see `featuresFor`), which keeps this module free of Three.js
// so the shared finder in the registry entry point can use the same index and search.
export function indexMovement<T extends Movement>(motion: T, { features = [] as Feature[] } = {}) {
  const { id, name, category = "mobility", tags = [], equipment = ["bodyweight"], focus = [] } = motion;
  const [area, position, pattern, goal, technique] = Object.hasOwn(catalog, id) ? catalog[id] : [];
  const areas = new Set([area, ...focus.map(f => focusAreas[f])].filter(Boolean));
  if (area === "Neck") areas.delete("Thoracic spine");
  const goals = new Set([goal].filter(Boolean));
  if (category === "strength" && goal !== "Balance") goals.add("Strength");
  if (category === "mobility" || category === "cars" || category === "pails_rails") goals.add("Mobility");
  if (tags.includes("balance")) goals.add("Balance");
  if (tags.includes("motor-control")) goals.add("Motor control");
  const { methods, adaptations } = methodsFor(id, tags);
  if (!methods.has("frs") && (category === "cars" || category === "pails_rails")) {
    methods.set("frs", "Related technique · " + CATEGORY_LABELS[category]);
  }
  const title = normalize(name);
  return {
    motion, title, slug: normalize(id), category, equipment, areas,
    features,
    // Some ball and band setups draw a wall or anchor pole without listing it as equipment.
    gear: new Set([...equipment, ...(motion.apparatus ?? []).map(a => a.kind).filter(k => k === "wall" || k === "pole")]),
    goals, position, pattern, technique, methods,
    primary: new Set(motion.muscles?.primary.map(muscleKey)),
    secondary: new Set(motion.muscles?.secondary.map(muscleKey)),
    keywords: normalize([id, ...areas, position, pattern, technique, ...goals, category,
      CATEGORY_LABELS[category], ...tags, ...adaptations, ...focus, ...equipment, ...equipment.map(formatEquipment), motion.difficulty].join(" ")),
    description: normalize(motion.description ?? ""),
  };
}

/** Holds are shortened in the clips, so their length isn't a dose to copy. */
export function isHeldEffort({ id, name, category, tags = [] }: Movement) {
  const technique = Object.hasOwn(catalog, id) ? catalog[id][4] : undefined;
  return category === "pails_rails" || technique === "Isometric" || tags.includes("isometric") || tags.includes("hold-relax")
    || /\b(hold|isometric)\b/i.test(name);
}

type Entry = ReturnType<typeof indexMovement>;
type Choice = [label: string, query: string];
export type Guide = { message: string; choices?: Choice[]; safety?: boolean };

const relations: [RegExp, Relation][] = [
  [/\b(easier|regress(?:ion|ions)?|simpler|less difficult|less challenging|step down from)\b/, "Regression"],
  [/\b(harder|progress(?:ion|ions)?|more difficult|more challenging|next|after|advance)\b/, "Progression"],
  [/\b(alternatives?|instead of|similar to|substitute)\b/, "Alternative"],
  [/\b(prerequisites?|before|prepare for)\b/, "Prepare with"],
  [/\b(complement(?:ary|s)?|pair with|goes with)\b/, "Complement"],
];

function safetyGuide(text: string): Guide | undefined {
  if (/\b(shortness of breath|cant breathe|bladder|bowel|cant walk|cannot walk|unable to walk|(?:unable to|cant|cannot) (?:put|bear) (?:any )?weight)\b/.test(text)) {
    return { safety: true, message: "Seek emergency medical help now. This library cannot assess those symptoms." };
  }
  if (/\bchest\b/.test(text) && /\b(pain|hurts?|discomfort|pressure|aches?|tightness)\b/.test(text)) {
    return { safety: true, message: "Seek medical advice for chest pain. Call emergency services for sudden persistent pain or pain with breathlessness, sweating or nausea." };
  }
  if (/\b(swollen|swelling|fever|severe pain|numbness|numb|injury|injured|trauma|gave way|locked up)\b/.test(text)) {
    return { safety: true, message: "Seek prompt medical advice before exercising. This library cannot assess an injury or new symptoms." };
  }
  if (!/\b(pain\w*|hurts?|hurting|sore\w*|(?:back|head|tooth)?aches?|aching|twinge|tingling|discomfort|pinching|bothers?)\b/.test(text)) return;
  const area = text.match(/\b(knee|hip|shoulder|wrist|back|neck|ankle|foot|elbow|hand)s?\b/)?.[1];
  const choices: Choice[] = [];
  if (area === "knee") choices.push(["Squatting", "squat"], ["Going downstairs", "step down"], ["Chair rise", "sit to stand"]);
  if (area === "shoulder") choices.push(["Overhead reach", "overhead"], ["Rotation", "shoulder rotation"]);
  if (area) choices.push(["Browse " + area + " movements", area]);
  return {
    safety: true, choices,
    message: "Pain can have many causes. Ask a clinician what is safe for you. Seek urgent help for severe pain or a hot, swollen joint. These are movement demonstrations only.",
  };
}

const refinements: Record<string, Choice[]> = {
  squat: [["Depth", "squat depth"], ["Single-leg control", "single leg squat"], ["Add weight", "loaded squat"]],
  hip: [["Rotation", "hip rotation"], ["Mobility", "hip mobility"], ["Strength", "hip strength"]],
  shoulder: [["Reaching overhead", "overhead reach"], ["Rotation", "shoulder rotation"], ["Stability", "shoulder stability"]],
  ankle: [["Knee over toes", "ankle dorsiflexion"], ["Mobility", "ankle mobility"], ["Strength", "ankle strength"]],
  overhead: [["Mobility", "overhead mobility"], ["Strength", "overhead strength"]],
  balance: [["One leg", "single leg balance"], ["Narrow stance", "stance balance"]],
};

export function simplify(text: string) {
  return text
    // Match the numbered tags before dropping "I" as filler or matching "II" inside "III".
    .replace(/\bwarrior (i|one)\b/g, "warrior 1")
    .replace(/\bwarrior (ii|two)\b/g, "warrior 2")
    .replace(/\bwarrior (iii|three)\b/g, "warrior 3")
    .replace(/\b(hips|knees|ankles|wrists|shoulders|squats|bridges|hands|elbows|legs)\b/g, word => word.slice(0, -1))
    .replace(/\b(dumbbells|kettlebells|bands|blocks|rows|push ups|pull ups|step ups|press ups|raises|lunges|deadlifts|planks|rocks|stretches)\b/g, word => word === "stretches" ? "stretch" : word.slice(0, -1))
    .replace(/\b(push|pull)ups?\b/g, "$1 up")
    .replace(/\b(lower back|low back|lumbar)\b/g, "lower back")
    .replace(/\b(t spine|upper spine)\b/g, "thoracic")
    .replace(/\b(on one leg|one leg|on one foot)\b/g, "single leg")
    .replace(/\b(outer hip|side of (?:my |the )?hip)\b/g, "hip abduction")
    .replace(/\b(ir|er)\b/g, term => term === "ir" ? "internal rotation" : "external rotation")
    .replace(/\b(downstairs|down (?:the )?stairs|descending stairs)\b/g, "step down")
    .replace(/\b(upstairs|up (?:the )?stairs|climbing stairs)\b/g, "step up")
    .replace(/\b(overhead reach|reach(?:ing)? overhead|lift (?:my )?arms? overhead)\b/g, "overhead")
    .replace(/\b30s? ?(?:cst|sts)\b/g, "30 second chair stand")
    .replace(/\b(?:tug|timed up (?:and )?go)(?: test)?\b/g, "timed up and go")
    .replace(/\b(?:4 ?stage balance(?: test)?|4sbt)\b/g, "four stage balance test")
    .replace(/\bchair stand test\b/g, "chair stand")
    .replace(/\b(get(?:ting)? (?:up |out )?(?:of |from )(?:a )?chair|chair rise)\b/g, "sit to stand")
    .replace(/\bget(?:ting)? up (?:off|from) (?:the )?floor\b/g, "floor get up")
    .replace(/\bu turn\b|^walk(?:ing)? (?:and )?turn$/, "180 turn")
    .replace(/^(kb|kettlebell) get ?up$/, "turkish get up")
    .replace(/\b(one|single) hand(ed)? (kettlebell )?swing\b/, "one arm $3swing")
    .replace(/\bcarries\b/g, "carry")
    .replace(/^(dumbbell |bilateral )?farmers? (?:walks?|carry)$/, "$1farmers walk")
    .replace(/^(dumbbell )?overhead walks?$/, "$1single arm overhead carry")
    .replace(/^high (?:and )?low carry$/, "mixed carry")
    .replace(/\b(stronger|strengthen(?:ing)?|build strength)\b/g, "strength")
    .replace(/\b(flexible|flexibility|stiff|stiffness|tight|tightness|range of motion|more mobile)\b/g, "mobility")
    .replace(/\b(beginner|easy)\b/g, "foundational")
    .replace(/\bsitting\b/g, "seated")
    .replace(/\btoes to shin\b/g, "dorsiflexion")
    .replace(/\b(lying on (?:my |the )?back)\b/g, "supine")
    .replace(/\b(on all fours)\b/g, "quadruped")
    .replace(/\brdl\b/g, "romanian deadlift");
}

const filler = new Set(("i im id whats what best like want need looking for to find me help show give some good a an the of my on " +
  "with using do can how could would should improve improving increase work target targeting exercises exercise train training " +
  "drills drill moves movements movement better more get getting build going walk walking downwards feel feels really very " +
  "something please struggle struggling have having and or but just only use that is are when while").split(" "));

// Find phrases such as "no bench or bands". Names match as whole words, so "tenodesis" is safe.
function findExclusions(query: string, entries: Entry[]) {
  const ids = new Set([...Object.keys(EQUIPMENT_LABELS), ...entries.flatMap(e => [...e.gear])]);
  ids.delete("none");
  const terms = new Map<string, string[]>();
  for (const id of ids) {
    const name = normalize(id);
    for (const term of new Set([name, name.split(" ").at(-1)!, normalize(formatEquipment(id)), ...(equipmentAliases[id] ?? [])])) {
      if (term) terms.set(term, [...(terms.get(term) ?? []), id]);
    }
  }
  // These ask for the No equipment filter.
  for (const term of ["equipment", "gear", "weight"]) terms.set(term, []);

  const names = [...terms.keys()].sort((a, b) => b.length - a.length).join("|");
  // "No step ups" and "no weight bearing" describe movements.
  const item = `(?:${names})(?:e?s)?\\b(?! (?:ups?|downs?|back|bearing|shifts?|transfers?)\\b)`;
  const extra = "(?:(?:a|an|any|the|my|access|to|use|using|of|need|needing|for) )*";
  // "Or using bands" continues the list, but "and use dumbbells" is a new request.
  const next = "(?:(?:a|an|any|the|my) )*";
  // A comma continues the list only when another separator or the end follows: "no bench, dumbbell row" wants the row.
  const list = `${extra}${item}(?:(?: ,)?(?:(?: and)? (?:or|nor)(?: and)? ${extra}| and ${next})${item}| , ${next}${item}(?= ,| (?:or|and|nor) |$))*(?: (?:needed|required|necessary)\\b)?`;
  const negative = "no|neither|without|avoid|avoiding|exclude|excluding|except|except for|minus|not|not using|not with|not on"
    + "|(?:dont|do not|doesnt|does not|cant|cannot) (?:have|need|use|want|own|require|involve)";
  const phrases = new RegExp(`\\b(?:${negative}) ${list}|\\b${item} free\\b(?! weight)|\\b(?:bodyweight only|only bodyweight)\\b`, "g");

  const excluded = new Set<string>();
  const kept: string[] = [];
  let bodyweight = false;
  const rest = query.split(",").map(normalize).join(" , ").replace(phrases, phrase => {
    kept.push(phrase.replace(/ ,/g, ","));
    if (/^(bodyweight only|only bodyweight)$/.test(phrase)) bodyweight = true;
    else for (const [name] of phrase.matchAll(new RegExp(`\\b${item}`, "g"))) {
      const found = (terms.get(name) ?? terms.get(name.replace(/s$/, "")) ?? terms.get(name.replace(/es$/, "")))!;
      if (!found.length) bodyweight = true;
      for (const id of found) excluded.add(id);
    }
    return " ";
  });
  return { rest: normalize(rest), excluded, bodyweight, kept: kept.join(" ") };
}

function anchorFor(text: string, entries: Entry[]) {
  const words = " " + text + " ";
  // Rank only the words that matched. A long display title can have a short slug like "push up".
  let match: Entry | undefined;
  let longest = 0;
  for (const entry of entries) {
    for (const name of [entry.title, entry.slug]) {
      if (name.length > longest && words.includes(" " + name + " ")) {
        match = entry;
        longest = name.length;
      }
    }
  }
  if (match) return match;
  const common: Record<string, string> = {
    squat: "bodyweight-squat", bridge: "glute-bridge", "hip airplane": "single-leg-hip-airplane",
    "hip car": "hip-car", "shoulder car": "shoulder-car", "push up": "push-up",
  };
  const id = Object.entries(common).find(([key]) => words.includes(" " + key + " "))?.[1];
  return entries.find(e => e.motion.id === id);
}

const unreadable: Guide = {
  message: "No matches. Search uses English names. Try a movement, muscle or goal.",
  choices: [["Squat", "squat"], ["Glutes", "glutes"], ["Hip mobility", "hip mobility"]],
};
const negations = new Set(["no", "not", "without", "avoid", "except"]);

export type Related = { id: string; kind?: Relation };

// The area being rolled can be passive. Resolve it before applying muscle filters.
function foamRollName(query: string) {
  const match = query.match(/^(.+?) (?:foam )?roll(?:er|ing)?$|^(?:foam )?roll(?:er|ing)? (?:the )?(.+)$/);
  if (!match) return query;
  const area = match[1] ?? match[2];
  if (/^(calf|calves)$/.test(area)) return "calf foam roll";
  if (/^(quads?|quadriceps|front of the thigh)$/.test(area)) return "quadriceps foam roll";
  if (/^(glutes?|gluteals?)$/.test(area)) return "gluteal foam roll";
  if (/^(upper back|thoracic(?: spine)?|t spine)$/.test(area)) return "upper back foam roll";
  return query;
}

function interpret(query: string, entries: Entry[], related?: Related) {
  // "Supported Ankle Inversion and Eversion" lost the first word. It never showed a support.
  query = query.replace(/\bsupported (?=ankle (?:inversion|eversion)\b)/i, "");
  const typed = foamRollName(normalize(query));
  if (!typed && query.trim()) return { blocked: true, guide: unreadable, kept: "" } as const;
  const safety = safetyGuide(typed);
  if (safety) return { blocked: true, guide: safety, kept: "" } as const;

  // Resolve names before expanding terms such as "stiff" or "calf".
  const named = (text: string) => !!text && entries.some(e => e.title === text || e.slug === text);
  const { rest, excluded, bodyweight, kept } = named(typed)
    ? { rest: typed, excluded: new Set<string>(), bodyweight: false, kept: "" } : findExclusions(query, entries);
  const raw = foamRollName(rest);
  const exact = named(raw);
  let text = exact ? raw : simplify(raw);
  let guide: Guide | undefined;
  const requested = relations.filter(([re]) => re.test(text)).map(([, kind]) => kind);
  if (!exact && requested.length && !related) {
    const anchor = anchorFor(raw, entries) ?? anchorFor(text, entries);
    if (!anchor) return {
      blocked: true, kept,
      guide: { message: "Which exercise do you mean? Search for it by name, open it and choose Related." },
    } as const;
    related = { id: anchor.motion.id, kind: requested.length === 1 ? requested[0] : undefined };
    text = "";
  }

  // A method in the anchor's name ("prepare for Pilates Hundred") doesn't constrain its links.
  const method = exact ? undefined : Object.keys(trainingMethods).find(key => trainingMethods[key].query.test(text));
  if (method) text = text.replace(trainingMethods[method].query, "");
  const alias = !exact && aliases.find(key => (" " + text + " ").includes(" " + key + " "));
  if (alias) text = text.replace(new RegExp("\\b" + alias + "\\b"), "");

  const tokens = text.split(/\s+/).filter(Boolean);
  // In "crab walk" the second word distinguishes travel from a stationary reach.
  const keepWalk = method || /\b(bear|crab|ape|monkey) walk\b/.test(text);
  const words = tokens.filter(w => exact || !filler.has(w) || (keepWalk && (w === "walk" || w === "walking")));
  if (!words.length && !kept && !alias && !method && !related) words.push(...tokens);
  const phrase = words.join(" ");
  if (!related && !method && !alias && Object.hasOwn(refinements, phrase)) {
    guide = { message: "What would you like to work on?", choices: refinements[phrase] };
  }
  if (phrase === "squat depth" || phrase === "deeper squat") {
    words.splice(0, words.length, "squat");
    guide = { message: "Compare shallow, full and box squats.", choices: [["Shallow", "mini squat"], ["Full", "bodyweight squat"], ["Box", "box squat"]] };
  }
  // Choosing a refinement replaces the query, so carry the exclusion with it.
  if (kept && guide?.choices) guide.choices = guide.choices.map(([label, next]) => [label, next + " " + kept]);
  return { blocked: false, raw, exact, words, guide, related, method, bodyweight, excluded, kept,
    muscle: alias ? muscleAliases[alias] : undefined } as const;
}

function hasMuscle(ids: Set<string>, key: string) {
  return key === "glutes" ? ids.has("gluteus_maximus") || ids.has("gluteus_medius") : ids.has(key);
}

function needsNoEquipment(entry: Entry) {
  return entry.equipment.every(eq => eq === "bodyweight" || eq === "floor");
}

function matches(entry: Entry, f: Filters) {
  return (!f.category || f.category === entry.category)
    && (!f.method || entry.methods.has(f.method))
    && (!f.equipment || (f.equipment === "none" ? needsNoEquipment(entry) : entry.equipment.includes(f.equipment)))
    && (!f.difficulty || f.difficulty === entry.motion.difficulty)
    && (!f.goal || entry.goals.has(f.goal))
    && (!f.area || entry.areas.has(f.area))
    && (!f.position || f.position === entry.position)
    && (!f.pattern || f.pattern === entry.pattern)
    && (!f.technique || f.technique === entry.technique);
}

const areas = new Map(["Hip", "Knee", "Ankle", "Neck", "Elbow", "Shoulder", "Wrist", "Hand", "Foot", "Forearm", "Core"].map(a => [normalize(a), a]));
const goals = new Map(["Strength", "Stability", "Balance", "Mobility", "Coordination", "Gait"].map(g => [normalize(g), g]));

function relevance(entry: Entry, words: string[], exact: string) {
  if (exact && (entry.title === exact || entry.slug === exact)) return 200;
  const phrase = words.join(" ");
  if (!phrase) return 0;
  // Match the letter in L-sit as a word, so "wall sit" doesn't qualify.
  if (/\bl sit\b/.test(phrase) && !/\bl sit\b/.test(entry.title)) return -1;
  let score = entry.title.includes(phrase) ? 20 : 0;
  if (entry.title === phrase || entry.slug === phrase) score += 50;
  for (const word of words) {
    // "No" for anything other than equipment must not match inside another word or a description.
    if (negations.has(word) && !(" " + entry.title + " ").includes(" " + word + " ")) return -1;
    // A body part can name a support or position within an exercise title.
    const describesPose = (word === "forearm" && words.includes("plank")) ||
      (word === "foot" && phrase.includes("two foot") && entry.title.includes("two foot")) ||
      (entry.methods.has("boxing") && ((word === "hand" && /\b(lead|rear) hand\b/.test(phrase)) ||
        (word === "foot" && words.includes("pivot")))) ||
      (entry.motion.id === "kettlebell-get-up-to-elbow" && word === "elbow" &&
        words.some(w => w === "up" || w === "getup" || w === "roll" || w === "tgu")) ||
      (word === "hand" && entry.methods.has("qigong") && (words.includes("sky") ||
        words.includes("heavens") || phrase.includes("single hand lift"))) ||
      (entry.motion.id === "low-to-high-oblique-sit" && (word === "forearm" || word === "hand") &&
        (words.includes("oblique") || phrase.includes("forearm hand"))) ||
      (entry.motion.id === "cloud-hands" && word === "hand" && words.some(w => w === "cloud" || w === "clouds")) ||
      (entry.motion.id === "head-and-knee-counter-rotation" && word === "knee" && words.includes("head")) ||
      (entry.motion.id === "hanging-knee-raise" && word === "knee" && (words.includes("hanging") || words.includes("raise"))) ||
      (word === "knee" && ((phrase.includes("knee wall") && entry.title.includes("knee to wall")) ||
        (phrase.includes("bent knee") && entry.title.includes("bent knee"))));
    const area = describesPose ? undefined : areas.get(word);
    const goal = goals.get(word);
    if (area && !entry.areas.has(area) && (words.length > 1 || !entry.title.includes(word))) return -1;
    if (goal && !entry.goals.has(goal) && (words.length > 1 || !entry.title.includes(word))) return -1;
    if (word === "loaded" && entry.equipment.some(eq => /barbell|dumbbell|kettlebell|sandbag/.test(eq))) score += 6;
    else if (entry.title.includes(word)) score += 10;
    else if (entry.keywords.includes(word)) score += 5;
    else if (entry.description.includes(word)) score += 1;
    else return -1;
    if (entry.motion.tags?.includes(word)) score += 5;
  }
  return score;
}

type SearchResult<T> = {
  results: { entry: T; reason: string; score: number }[];
  featureCounts: Map<Feature, number>;
  guide?: Guide;
  related?: Related;
  supporting: number;
  /** The equipment exclusion, for carrying into a related search. */
  kept: string;
};

export function search<T extends Entry>(
  entries: T[], query: string, filters: Filters = {}, includeSupporting = false, related?: Related,
): SearchResult<T> {
  const plan = interpret(query, entries, related);
  const featureCounts = new Map<Feature, number>();
  if (plan.blocked) return { results: [], featureCounts, guide: plan.guide, supporting: 0, kept: plan.kept };

  const muscle = plan.muscle || filters.muscle;
  const method = plan.method || filters.method;
  const links = plan.related && relationships.get(plan.related.id);
  const results: SearchResult<T>["results"] = [];
  const filtered = plan.words.length > 0 || plan.excluded.size > 0 ||
    Object.entries(filters).some(([key, value]) => key !== "feature" && value);
  let supporting = 0;

  for (const entry of entries) {
    if (!matches(entry, filters)) continue;
    if (plan.bodyweight && !needsNoEquipment(entry)) continue;
    if ([...entry.gear].some(id => plan.excluded.has(id))) continue;
    const link = links?.find(l => l.id === entry.motion.id && (!plan.related?.kind || l.kind === plan.related.kind));
    if (plan.related && !link) continue;
    let score = relevance(entry, plan.words, plan.exact ? plan.raw : "");
    if (score < 0) continue;
    const reasons: string[] = [];
    if (link) {
      reasons.push(link.kind + " · " + link.reason);
      if (link.kind === "Progression" || link.kind === "Regression") score += 30;
      else if (link.kind !== "Alternative") score += 20;
    }
    if (method) {
      const reason = entry.methods.get(method);
      if (!reason) continue;
      reasons.push(reason);
      const filterReason = filters.method && entry.methods.get(filters.method);
      if (filterReason && filterReason !== reason) reasons.push(filterReason);
      if (reason.startsWith("Tagged")) score += 20;
    }
    const compatible = !filters.feature || entry.features.includes(filters.feature);
    if (muscle) {
      if (filters.muscle && filters.muscle !== muscle && !hasMuscle(entry.primary, filters.muscle)) continue;
      const primary = hasMuscle(entry.primary, muscle);
      if (!primary) {
        if (!hasMuscle(entry.secondary, muscle)) continue;
        if (compatible) supporting++;
        if (!includeSupporting) continue;
      }
      reasons.push((muscleLabels[muscle] ?? "Glutes") + (primary ? " · Primary" : " · Supporting"));
      if (primary) score += 100 - entry.primary.size;
      if (muscle === "glutes" && entry.title.includes("glute")) score += 8;
      if (entry.motion.difficulty === "foundational" && entry.category === "strength") score += 2;
    }
    // Count the other choices before applying this selector, with the same
    // search, facets and primary/secondary muscle rules as the results.
    for (const key of entry.features) featureCounts.set(key, (featureCounts.get(key) ?? 0) + 1);
    if (!compatible) continue;
    if (plan.bodyweight || filters.equipment === "none") reasons.push("No equipment");
    if (!reasons.length && filtered) {
      reasons.push([entry.technique ?? entry.pattern, entry.position, filters.goal ?? [...entry.goals][0]].filter(Boolean).join(" · "));
    }
    results.push({ entry, reason: reasons.join(" · "), score });
  }
  let guide = plan.guide;
  if (!results.length && method && !entries.some(e => e.methods.has(method))) {
    guide = { message: "No exercises in this collection yet." };
  }
  if (!results.length && plan.related?.kind && !links?.some(l => l.kind === plan.related?.kind)) {
    guide = { message: "No curated link of this type yet. Try all related movements." };
  }
  if (!results.length && plan.words.some(word => negations.has(word))) {
    guide = { message: "Search can leave out equipment, such as “no bench” or “without bands”. Remove other exclusions." };
  } else if (!results.length && /[^\x00-\x7f]/.test(plan.raw)) {
    guide = unreadable;
  }
  results.sort((a, b) => b.score - a.score);
  return { results, featureCounts, guide, related: plan.related, supporting, kept: plan.kept };
}
