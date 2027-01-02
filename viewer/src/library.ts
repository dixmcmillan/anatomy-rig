import { CATEGORY_LABELS, formatEquipment, indexMovement, isPrototype, muscleKey, muscleLabels, search, type Filters, type Guide, type Related } from "./discovery";
import { relationships, type Relation } from "./relationships";
import { trainingMethods } from "./methods";
import { buildLabels, featureLabels, featuresFor, type Feature } from "./features";
import type { MotionEntry, MuscleZoneSpec } from "./registry";
import type { MotionDocument } from "./solver";

const el = (id: string) => document.getElementById(id)!;

type Facet = Exclude<keyof Filters, "feature">;

const featureHints: Record<Feature, string> = {
  waist: "Open a result in View with Fuller waist.",
  legs: "Open a result in View with Fuller legs.",
  fuller: "Open a result in View with Fuller figure.",
  female: "Open a result in View with Female frame.",
  soft_torso: "Open a result in View with Softer torso.",
  guides: "Choose a movement to trace a point. Try Pull-Up to switch between the blade tip and elbow.",
  anatomy: "Open any movement to inspect either shoulder.",
  hip: "Inspect either hip during a hip CAR or a bodyweight squat.",
  knee: "Follow the kneecap with the foot supported or free. Try the step down and seated extension.",
  spine: "Compare pelvic tilt and back bending in Cat-Cow, Lumbar Roll-Up and the barbell hip hinge.",
  ankle: "Compare a free foot in Ankle Pump with a planted foot in the wall rock or either heel drop.",
  learn: "Choose a movement to open its step-by-step lesson in View.",
  pair: "Choose a movement to compare two different exercises in View.",
  variation: "Choose the shoulder circle to compare it with an illustrated change in trunk position.",
  compensation: "Choose a movement to see it beside a copy with one visible change. These examples are drafts.",
  limit: "Choose a movement to see it stop sooner. This illustration cannot assess your range of motion.",
};

function action(label: string, run: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = label;
  button.onclick = run;
  return button;
}

export function mountDiscovery(motions: MotionEntry[], refresh: () => void, openLibrary: () => void) {
  const input = el("library-search") as HTMLInputElement;
  const dialog = el("discovery-filters") as HTMLDialogElement;
  const support = el("include-support") as HTMLInputElement;
  const relatedButton = el("related-exercises") as HTMLButtonElement;
  const kind = el("relationship-filter") as HTMLSelectElement;
  const examples = el("examples");
  const index = motions.filter(m => !isPrototype(m)).map(m => indexMovement(m, { features: featuresFor(m) }));
  const facets = new Map<Facet, HTMLSelectElement>();
  const feature = el("feature-filter") as HTMLSelectElement;
  const groups = feature.querySelectorAll("optgroup");
  const options = new Map<Feature, HTMLOptionElement>();
  for (const key of Object.keys(featureLabels) as Feature[]) {
    const option = new Option(featureLabels[key], key);
    groups[key in buildLabels ? 0 : 1].append(option);
    options.set(key, option);
  }
  feature.onchange = refresh;
  const selectedFeature = () => feature.value as Feature | "";
  const shoulders = action("Show shoulder movements", () => {
    facets.get("area")!.value = "Shoulder";
    refresh();
    feature.focus();
  });
  el("feature-hint").after(shoulders);
  let anchor: Related | undefined;
  let currentId = "";
  let shown: Related | undefined;
  let kept = "";

  function facet(key: Facet, label: string, values: (string | undefined)[], format = (v: string) => v) {
    const field = document.createElement("label");
    field.textContent = label;
    const select = document.createElement("select");
    select.id = key + "-filter";
    select.add(new Option("All", ""));
    const unique = new Set(values.filter((v): v is string => Boolean(v)));
    for (const value of [...unique].sort((a, b) => format(a).localeCompare(format(b)))) {
      select.add(new Option(format(value), value));
    }
    select.onchange = () => {
      if (key === "muscle") support.checked = false;
      refresh();
    };
    facets.set(key, select);
    field.append(select);
    dialog.querySelector(".facet-grid")!.append(field);
  }

  facet("area", "Body area", index.flatMap(e => [...e.areas]));
  facet("muscle", "Primary muscle", Object.keys(muscleLabels), k => muscleLabels[k]);
  facet("goal", "Training goal", index.flatMap(e => [...e.goals]));
  facet("pattern", "Movement pattern", index.map(e => e.pattern));
  facet("method", "Training method", index.flatMap(e => [...e.methods.keys()]), key => trainingMethods[key].label);
  facet("technique", "Technique", index.map(e => e.technique));
  facet("position", "Starting position", index.map(e => e.position));
  facet("difficulty", "Difficulty", index.map(e => e.motion.difficulty), v => v[0].toUpperCase() + v.slice(1));
  facet("equipment", "Equipment", ["none", ...index.flatMap(e => e.equipment)], formatEquipment);
  facet("category", "Category", Object.keys(CATEGORY_LABELS), v => CATEGORY_LABELS[v as keyof typeof CATEGORY_LABELS]);

  function showExamples(open: boolean) {
    examples.hidden = !open;
    el("search-examples").setAttribute("aria-expanded", String(open));
  }

  function resetFilters() {
    for (const select of facets.values()) select.value = "";
    feature.value = "";
    support.checked = false;
  }

  function clear() {
    resetFilters();
    input.value = "";
    anchor = undefined;
    showExamples(false);
  }

  function focusResults() {
    // Keep the phone keyboard closed when the user browses by tapping.
    el("open-filters").focus({ preventScroll: true });
  }

  function ask(query: string) {
    input.value = query;
    input.dispatchEvent(new Event("input"));
    focusResults();
  }

  el("open-filters").onclick = () => dialog.showModal();
  el("reset-filters").onclick = () => {
    resetFilters();
    refresh();
  };
  el("search-examples").onclick = () => showExamples(examples.hidden);
  for (const prompt of ["Glute med", "FRS hips", "McGill Big Three", "Otago walking", "Improve my squat", "I want to improve my ankle mobility",
    "Easier than a hip airplane", "What comes after a glute bridge?", "Glutes without equipment", "My knee hurts"]) {
    examples.append(action(prompt, () => { clear(); ask(prompt); }));
  }
  input.oninput = () => {
    anchor = undefined;
    support.checked = false;
    showExamples(false);
    refresh();
  };
  support.onchange = refresh;
  // Leaving equipment out still applies when the results change to related movements.
  function relate(id: string, link?: Relation) {
    clear();
    input.value = kept;
    anchor = { id, kind: link };
  }

  relatedButton.onclick = () => {
    if (shown?.id === currentId) clear();
    else relate(currentId);
    refresh();
  };
  kind.onchange = () => {
    if (!shown) return;
    const selected = relationships.get(shown.id)?.find(link => link.kind === kind.value);
    anchor = { id: shown.id, kind: selected?.kind };
    input.value = kept;
    refresh();
  };

  function showMuscle(zone: MuscleZoneSpec) {
    clear();
    facets.get("muscle")!.value = muscleKey(zone.id);
    openLibrary();
    refresh();
    focusResults();
  }

  /** Curated links of one type that respect the equipment left out of the search. */
  function related(id: string, link: Relation) {
    return search(index, kept, {}, false, { id, kind: link }).results
      .map(({ entry, reason }) => ({ entry: entry.motion, reason }));
  }

  function showRelated(id: string, link: Relation) {
    relate(id, link);
    openLibrary();
    refresh();
    focusResults();
  }

  function describeGuide(guide: Guide) {
    const info = document.createElement("div");
    info.className = "search-guide";
    if (guide.safety) {
      const label = document.createElement("strong");
      label.textContent = "Before you exercise";
      info.append(label);
    }
    const description = document.createElement("p");
    description.textContent = guide.message;
    info.append(description);
    for (const [label, query] of guide.choices ?? []) info.append(action(label, () => ask(query)));
    return info;
  }

  function find(drafts: MotionDocument[], motionId: string, reviewFiltered: boolean) {
    currentId = motionId;
    const filters: Filters = {};
    const chips: HTMLElement[] = [];
    for (const [key, select] of facets) {
      if (!select.value) continue;
      filters[key] = select.value;
      const label = select.selectedOptions[0].text;
      const chip = action(label + " ×", () => {
        select.value = "";
        select.dispatchEvent(new Event("change"));
        el("open-filters").focus();
      });
      chip.setAttribute("aria-label", "Remove " + label);
      chips.push(chip);
    }
    el("active-filters").replaceChildren(...chips);
    el("open-filters").textContent = chips.length ? "Filters (" + chips.length + ")" : "Filters";

    const selected = selectedFeature();
    if (selected) filters.feature = selected;
    const entries = [...index, ...drafts.map(draft => indexMovement(draft, { features: featuresFor(draft, true) }))];
    const result = search(entries, input.value, filters, support.checked, anchor);
    for (const [key, option] of options) {
      const label = featureLabels[key];
      const text = reviewFiltered ? label : `${label} (${result.featureCounts.get(key) ?? 0})`;
      if (option.text !== text) option.text = text;
    }
    const hint = el("feature-hint");
    const message = selected && result.results.length ? featureHints[selected] : "";
    if (hint.textContent !== message) hint.textContent = message;
    shoulders.hidden = selected !== "anatomy" || !!filters.area || !result.results.some(r => r.entry.areas.has("Shoulder"));
    shown = result.related;
    kept = result.kept;
    const active = Boolean(input.value || shown || chips.length || selected);
    el("related-controls").hidden = !shown;
    relatedButton.disabled = !relationships.has(currentId);
    relatedButton.textContent = shown?.id === currentId ? "All exercises" : "Related";
    relatedButton.title = shown?.id === currentId ? "Return to the full library" : "Explore variations of the current exercise";
    if (shown) {
      const { id, kind: selected } = shown;
      el("related-anchor").textContent = "Related to " + entries.find(e => e.motion.id === id)?.motion.name;
      const types = new Set(relationships.get(id)?.map(link => link.kind));
      if (selected) types.add(selected);
      kind.replaceChildren(new Option("All connections", ""));
      for (const type of types) kind.add(new Option(type, type));
      kind.value = selected ?? "";
    }
    el("support-options").hidden = !result.supporting;
    el("support-options").querySelector("span")!.textContent = reviewFiltered
      ? "Include secondary matches" : "Include secondary matches (" + result.supporting + ")";
    const reasons = new Map(result.results.map(({entry, reason}) => [entry.motion.id, reason]));
    const matches: MotionEntry[] = [];
    const custom: MotionDocument[] = [];
    for (const {entry} of result.results) {
      if ("glb" in entry.motion) matches.push(entry.motion);
      else custom.push(entry.motion);
    }
    let guide = result.guide && describeGuide(result.guide);
    if (selected && !result.results.length && result.featureCounts.size && !reviewFiltered) {
      guide = describeGuide({ message: `No matches for “${featureLabels[selected]}” with these filters.` });
      guide.append(action("Show all builds & tools", () => {
        feature.value = "";
        refresh();
        feature.focus();
      }));
    }
    return { matches, custom, reasons, active, guide };
  }

  function upsert(entry: MotionEntry) {
    if (isPrototype(entry)) return;
    const at = index.findIndex(e => e.motion.id === entry.id);
    index[at < 0 ? index.length : at] = indexMovement(entry, { features: featuresFor(entry) });
  }

  function showFeatures() {
    openLibrary();
    feature.focus();
  }

  return { find, clear, showMuscle, related, showRelated, upsert, selectedFeature, showFeatures };
}
