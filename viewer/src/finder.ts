/**
 * Shared movement finder. It starts from what the person is doing (an exercise name, a body area,
 * a goal) and narrows the library from there. Free of Three.js and the DOM, so a host can run it
 * on a server or in a worker. The viewer app's library and the embeddable picker both use it.
 */
import { formatEquipment, indexMovement, isPrototype, normalize, search, simplify } from "./discovery.js";
import { relationships } from "./relationships.js";
import type { MotionEntry } from "./registry.js";

/**
 * Equipment and difficulty come from the manifest. Body area, position and goal come from the
 * curated catalog that ships with this package, with the manifest's focus, category and tags
 * added. A clip the catalog does not know yet still gets an area and a goal, but no position.
 */
export const FINDER_FACETS = ["area", "equipment", "position", "goal", "difficulty"] as const;
export type FinderFacetKey = typeof FINDER_FACETS[number];
export type FinderFilters = Partial<Record<FinderFacetKey, string>>;

export const FINDER_FACET_LABELS: Record<FinderFacetKey, string> = {
  area: "Body area",
  equipment: "Equipment",
  position: "Position",
  goal: "Goal",
  difficulty: "Difficulty",
};

export interface FinderFacetOption {
  value: string;
  label: string;
  /** Clips that would be listed if this option were chosen, given the search text and the other filters. */
  count: number;
  selected: boolean;
}

export interface FinderFacet {
  key: FinderFacetKey;
  label: string;
  options: FinderFacetOption[];
}

export interface FinderResult {
  motion: MotionEntry;
  /** Why the clip is listed, for example "Squat · Standing · Strength". Empty when nothing narrows the list. */
  reason: string;
}

export interface FinderSuggestion {
  label: string;
  query: string;
}

export interface FinderSearch {
  results: FinderResult[];
  /** Clips in the library, leaving out hidden prototypes. */
  total: number;
  facets: FinderFacet[];
  /** Shown in place of or above the results, for example when the text describes pain. */
  message?: string;
  suggestions?: FinderSuggestion[];
}

export interface FinderRequest {
  /** The exercise as the host names it, for example "DB Romanian Deadlift". */
  name: string;
  /** Anything else the host knows: a pattern ("squat"), a body area ("knee"), a position ("seated"). */
  tags?: string[];
  /** Equipment the person has, as manifest IDs or plain names ("dumbbell", "band"). */
  equipment?: string[];
}

export type FinderConfidence = "exact" | "close" | "related" | "weak";

export interface FinderMatch {
  motion: MotionEntry;
  /** A short plain label: "Closest name match", "Same pattern, easier". */
  reason: string;
  /** A curated sentence on how this clip differs from the first match, when one exists. */
  detail?: string;
  /** "weak" means only part of the name matched. Offer the filters as well. */
  confidence: FinderConfidence;
  score: number;
}

export interface FinderSummary {
  area?: string;
  position?: string;
  pattern?: string;
  goal?: string;
}

export interface MovementFinder {
  /** Clips in the library, leaving out hidden prototypes. */
  readonly total: number;
  /** A short ranked list for one exercise name, best first, each with a reason. */
  bestMatches(request: FinderRequest | string, limit?: number): FinderMatch[];
  /** Text search combined with filters, plus the filters still worth offering and their counts. */
  search(query?: string, filters?: FinderFilters): FinderSearch;
  /** One line of context for a row: where the clip sits in the library. */
  summarize(id: string): FinderSummary | undefined;
}

type Entry = ReturnType<typeof indexMovement<MotionEntry>>;
/**
 * What the filters read from an indexed clip. A Studio draft has these too. Spelled out, not derived
 * from the index, so the published types do not pull in the viewer's internal modules.
 */
export type FacetEntry = {
  areas: Iterable<string | undefined>;
  goals: Iterable<string | undefined>;
  position?: string;
  equipment: readonly string[];
  motion: { difficulty?: string };
};

const DIFFICULTY_ORDER = ["foundational", "intermediate", "advanced"];

const stopWords = new Set("a an and at for from in into of off on or the to with".split(" "));

// Gym shorthand and common other names. Applied to the request and to clip names alike.
const nameAliases: [RegExp, string][] = [
  [/\bdbs?\b/g, "dumbbell"],
  [/\bkbs?\b/g, "kettlebell"],
  [/\bbb\b/g, "barbell"],
  [/\bbw\b/g, "bodyweight"],
  [/\bsl\b/g, "single leg"],
  [/\bsa\b/g, "single arm"],
  [/\b(one|1) (arm|leg)\b/g, "single $2"],
  [/\bunilateral\b/g, "single"],
  [/\bohp\b/g, "overhead press"],
  [/\b(military|strict) press\b/g, "overhead press"],
  [/\brfess\b|\brear foot elevated split squat\b/g, "bulgarian split squat"],
  [/\bbss\b/g, "bulgarian split squat"],
  [/\b(sldl|stiff leg(?:ged)? deadlift)\b/g, "romanian deadlift"],
  [/\bchin up\b/g, "pull up"],
  [/\b(lat )?pull ?down\b/g, "lat pull"],
  [/\bhip (?:thruster|thrusts)\b/g, "hip thrust"],
  [/\b(trx|ring|rings|strap)\b/g, "suspension"],
  [/\bband(ed)?\b/g, "band"],
  [/\bbench dip\b/g, "dip"],
  [/\bstep ?ups?\b/g, "step up"],
  [/\bsit ups?\b/g, "curl up"],
  [/\bsuperman\b/g, "prone arch"],
  [/\bgood mornings?\b/g, "good morning"],
  [/\bpallof\b/g, "anti rotation"],
  [/\b90 90\b/g, "9090"],
];

// The load or strap in a name. "Dumbbell" narrows a deadlift less than "Romanian" or "single leg" does.
const implementWords = new Set("dumbbell kettlebell barbell band bodyweight suspension cable machine weighted loaded".split(" "));

// How people name a clip's main muscles, so "hamstring curl" finds the curls that train them.
const muscleWords: Record<string, string> = {
  gluteus_maximus: "glute", gluteus_medius: "glute", quadriceps: "quad quadriceps", hamstrings: "hamstring",
  latissimus: "lat", pectoralis: "pec chest", deltoid: "delt deltoid", abdominals: "ab abdominal core",
  obliques: "oblique core", calves: "calf", triceps: "tricep", biceps: "bicep", erector_spinae: "back extension",
};

function canonical(text: string): string {
  let out = simplify(normalize(text));
  for (const [pattern, replacement] of nameAliases) out = out.replace(pattern, replacement);
  return out;
}

function singular(word: string): string {
  return word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word) ? word.slice(0, -1) : word;
}

function tokens(text: string): string[] {
  return [...new Set(canonical(text).split(" ").filter(word => word && !stopWords.has(word)).map(singular))];
}

function article(label: string): string {
  if (/^[A-Z]{2,}\b/.test(label)) return label;
  const lower = label.toLowerCase();
  return (/^[aeiou]/.test(lower) ? "an " : "a ") + lower;
}

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function facetValues(entry: FacetEntry, key: FinderFacetKey): string[] {
  switch (key) {
    case "area": return [...entry.areas] as string[];
    case "goal": return [...entry.goals] as string[];
    case "position": return entry.position ? [entry.position] : [];
    case "difficulty": return entry.motion.difficulty ? [entry.motion.difficulty] : [];
    case "equipment": {
      // Bodyweight and the floor are not things to filter by. "No equipment" covers both.
      const own = entry.equipment.filter(eq => eq !== "none" && eq !== "bodyweight" && eq !== "floor");
      return own.length ? own : ["none"];
    }
  }
}

function facetLabel(key: FinderFacetKey, value: string): string {
  if (key === "equipment") return formatEquipment(value);
  if (key === "difficulty") return titleCase(value);
  return value;
}

/**
 * The filters worth offering and how many clips each choice would list. `list` runs the caller's
 * own search, so the viewer's library can count against everything else it has applied.
 */
export function facetsFor(list: (filters: FinderFilters) => Iterable<FacetEntry>, filters: FinderFilters): FinderFacet[] {
  return FINDER_FACETS.map(key => {
    // Count against the search text and every other filter, so each number is what choosing it would list.
    const { [key]: chosen, ...others } = filters;
    const counts = new Map<string, number>();
    for (const entry of list(others)) {
      for (const value of facetValues(entry, key)) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    if (chosen && !counts.has(chosen)) counts.set(chosen, 0);
    const options = [...counts].map(([value, count]) => ({
      value, label: facetLabel(key, value), count, selected: value === chosen,
    }));
    options.sort((a, b) => key === "difficulty"
      ? DIFFICULTY_ORDER.indexOf(a.value) - DIFFICULTY_ORDER.indexOf(b.value)
      : Number(b.value === "none") - Number(a.value === "none") || b.count - a.count || a.label.localeCompare(b.label));
    return { key, label: FINDER_FACET_LABELS[key], options };
  });
}

export function createMovementFinder(motions: readonly MotionEntry[]): MovementFinder {
  const index: Entry[] = motions.filter(motion => !isPrototype(motion)).map(motion => indexMovement(motion));
  const byId = new Map(index.map(entry => [entry.motion.id, entry]));

  // Words in a clip's name, and the words its ID, tags, equipment and main muscles add ("rfess", "hamstring").
  // A bracketed qualifier, as in "Pull-Up (Overhand Bar Grip)", describes the clip without being its name.
  const nameWords = new Map<Entry, Set<string>>();
  const extraWords = new Map<Entry, Set<string>>();
  const muscles = new Map<Entry, Set<string>>();
  const frequency = new Map<string, number>();
  for (const entry of index) {
    const { id, name, tags = [] } = entry.motion;
    const words = new Set(tokens(name.replace(/\([^)]*\)/g, " ")));
    nameWords.set(entry, words);
    extraWords.set(entry, new Set(tokens([
      name, id, ...tags, ...[...entry.gear].flatMap(gear => [gear, formatEquipment(gear)]),
    ].join(" "))));
    muscles.set(entry, new Set(tokens([...entry.primary].map(key => muscleWords[key] ?? key).join(" "))));
    for (const word of words) frequency.set(word, (frequency.get(word) ?? 0) + 1);
  }
  // A rare word ("goblet") says more about which clip is meant than a common one ("seated"),
  // and the implement says less than the movement: a dumbbell and a barbell deadlift are close.
  const weight = (word: string) =>
    Math.log(1 + index.length / (frequency.get(word) ?? 0.5)) * (implementWords.has(word) ? 0.5 : 1);

  const patterns = new Map<string, string>();
  for (const entry of index) if (entry.pattern) patterns.set(normalize(entry.pattern), entry.pattern);

  /** `score` ranks the clip. `named` is how much of the request its own name covers. */
  function nameScore(entry: Entry, words: string[]): { score: number; named: number } {
    const name = nameWords.get(entry)!;
    const extra = extraWords.get(entry)!;
    let asked = 0;
    let found = 0;
    let inName = 0;
    let named = 0;
    for (const word of words) {
      const w = weight(word);
      asked += w;
      if (name.has(word)) {
        found += w;
        inName += w;
      } else if (muscles.get(entry)!.has(word)) {
        // "Bicep curl" names the muscle a curl trains, even though no clip is called that.
        found += w;
        named += w;
      } else if (extra.has(word)) {
        found += w * 0.6;
      }
    }
    if (!asked || !found) return { score: 0, named: 0 };
    let whole = 0;
    for (const word of name) whole += weight(word);
    // Covering the request matters most. A name with little else in it is the closer one.
    return { score: (found / asked) * (0.55 + 0.45 * (whole ? inName / whole : 0)), named: (inName + named) / asked };
  }

  /** The pattern most clips share when their names use the request's words: "row" means a pull. */
  function votedPattern(words: string[]): string | undefined {
    const votes = new Map<string, number>();
    let cast = 0;
    for (const word of words) {
      // A word no clip uses ("Copenhagen") still counts, so the words left over cannot decide alone.
      cast += weight(word);
      const named = index.filter(entry => nameWords.get(entry)!.has(word));
      for (const entry of named) {
        if (entry.pattern) votes.set(entry.pattern, (votes.get(entry.pattern) ?? 0) + weight(word) / named.length);
      }
    }
    const [winner] = [...votes].sort((a, b) => b[1] - a[1]);
    return winner && winner[1] >= cast * 0.5 ? winner[0] : undefined;
  }

  function matchesEquipment(entry: Entry, wanted: string[]): boolean {
    return wanted.some(item => entry.gear.has(item) || [...entry.gear].some(id =>
      normalize(id) === item || normalize(formatEquipment(id)) === item || normalize(id).split(" ").includes(item)));
  }

  /** How a clip differs from the first match, in the order a coach would say it. */
  function difference(entry: Entry, anchor: Entry): string {
    const rank = (e: Entry) => DIFFICULTY_ORDER.indexOf(e.motion.difficulty ?? "foundational");
    if (rank(entry) < rank(anchor)) return "easier";
    if (rank(entry) > rank(anchor)) return "harder";
    const [area] = entry.areas as Set<string>;
    const [anchorArea] = anchor.areas as Set<string>;
    if (area && area !== anchorArea && !(anchor.areas as Set<string>).has(area)) return "more " + area.toLowerCase();
    const loaded = (e: Entry) => e.equipment.filter(eq => eq !== "bodyweight" && eq !== "floor" && eq !== "none");
    const own = loaded(entry);
    const added = own.filter(eq => !anchor.equipment.includes(eq));
    if (added.length) return "with " + article(formatEquipment(added[0]).split(/ [/(]/)[0]);
    if (!own.length && loaded(anchor).length) return "no equipment";
    if (entry.position && entry.position !== anchor.position) return entry.position.toLowerCase();
    return "";
  }

  function bestMatches(request: FinderRequest | string, limit = 3): FinderMatch[] {
    const { name, tags = [], equipment = [] } = typeof request === "string" ? { name: request } : request;
    const words = tokens(name);
    const hints = tags.map(tag => canonical(tag)).filter(Boolean);
    const wanted = equipment.map(item => singular(canonical(item))).filter(Boolean);
    if (!words.length && !hints.length) return [];

    const bonus = (entry: Entry) => {
      const hits = hints.filter(hint => (" " + entry.keywords + " ").includes(" " + hint + " ")).length;
      if (!wanted.length) return hits * 6;
      const unloaded = entry.equipment.every(eq => eq === "bodyweight" || eq === "floor");
      return hits * 6 + (matchesEquipment(entry, wanted) ? 12 : unloaded ? 0 : -6);
    };
    const scored = index.map(entry => ({ entry, ...nameScore(entry, words), bonus: bonus(entry) }));
    const best = Math.max(...scored.map(row => row.score));
    const exact = best > 0.999;
    // Among near-equal names, the hints and the equipment on hand decide. A clip is only "close"
    // when its own name covers most of the request, not when a tag happens to share a word.
    const anchor = scored.filter(row => row.score >= 0.6 && row.named >= 0.6 && row.score >= best - 0.05)
      .sort((a, b) => b.score * 100 + b.bonus - (a.score * 100 + a.bonus))[0]?.entry;

    // Without a name to go on, a tag can name the pattern: { name: "Leg Press", tags: ["squat"] }.
    const hinted = hints.map(hint => patterns.get(hint) ?? patterns.get(singular(hint))).find(Boolean);
    const pattern = anchor?.pattern ?? hinted ?? votedPattern(words);
    const links = anchor && relationships.get(anchor.motion.id);

    const rows: (FinderMatch & { entry: Entry })[] = [];
    for (const row of scored) {
      const { entry } = row;
      const samePattern = Boolean(pattern && entry.pattern === pattern);
      const link = links?.find(l => l.id === entry.motion.id);
      const isAnchor = entry === anchor;
      if (!isAnchor && !samePattern && !link && row.score < (anchor ? 0.35 : 0.2) && !(row.bonus > 0 && !anchor)) continue;

      let score = row.score * 100 + row.bonus;
      if (samePattern) score += 25;
      if (link) score += link.kind === "Progression" || link.kind === "Regression" ? 15 : 8;
      if (anchor && !isAnchor) {
        if (entry.position && entry.position === anchor.position) score += 3;
        if ([...(entry.areas as Set<string>)].some(area => (anchor.areas as Set<string>).has(area))) score += 3;
      }

      let reason: string;
      let detail: string | undefined;
      let confidence: FinderConfidence;
      if (isAnchor) {
        reason = exact ? "Exact name match" : "Closest name match";
        confidence = exact ? "exact" : "close";
      } else if (anchor && (samePattern || link)) {
        const kind = link?.kind === "Regression" ? "easier" : link?.kind === "Progression" ? "harder" : "";
        const differs = kind || difference(entry, anchor);
        reason = samePattern
          ? "Same pattern" + (differs ? ", " + differs : "")
          : kind ? titleCase(kind) + " option" : link!.kind === "Alternative" ? "Alternative" : "Related";
        if (samePattern && !differs && row.score >= 0.6) reason = "Similar name";
        detail = link?.reason;
        confidence = "related";
      } else if (anchor) {
        reason = "Similar name";
        confidence = "related";
      } else if (samePattern) {
        reason = "Same pattern: " + pattern!.toLowerCase();
        confidence = "related";
      } else {
        const shared = words.filter(word => nameWords.get(entry)!.has(word));
        reason = shared.length ? `Shares “${shared.join(" ")}” in the name` : "Matches a tag";
        confidence = "weak";
      }
      rows.push({ entry, motion: entry.motion, reason, detail, confidence, score });
    }

    const rank = (e: Entry) => DIFFICULTY_ORDER.indexOf(e.motion.difficulty ?? "foundational");
    rows.sort((a, b) => Number(b.entry === anchor) - Number(a.entry === anchor) || b.score - a.score ||
      rank(a.entry) - rank(b.entry) || a.motion.name.localeCompare(b.motion.name));
    return rows.slice(0, Math.max(0, limit)).map(({ entry: _entry, ...match }) => match);
  }

  function run(query: string, filters: FinderFilters) {
    return search(index, query, filters);
  }

  const facets = (query: string, filters: FinderFilters) =>
    facetsFor(others => run(query, others).results.map(row => row.entry), filters);

  return {
    total: index.length,
    bestMatches,
    search(query = "", filters = {}) {
      const found = run(query, filters);
      return {
        results: found.results.map(({ entry, reason }) => ({ motion: entry.motion, reason })),
        total: index.length,
        facets: facets(query, filters),
        message: found.guide?.message,
        suggestions: found.guide?.choices?.map(([label, next]) => ({ label, query: next })),
      };
    },
    summarize(id) {
      const entry = byId.get(id);
      if (!entry) return undefined;
      const [area] = entry.areas as Set<string>;
      const [goal] = entry.goals as Set<string>;
      return { area, position: entry.position, pattern: entry.pattern, goal };
    },
  };
}
