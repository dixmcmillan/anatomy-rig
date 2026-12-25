import { CATEGORY_LABELS, formatEquipment, indexMovement, muscleKey, muscleLabels, search, type Filters, type Guide, type Related } from "./discovery";
import { relationships, type Relation } from "./relationships";
import { trainingMethods } from "./methods";
import type { MotionEntry, MuscleZoneSpec } from "./registry";
import type { MotionDocument } from "./solver";

const el = (id: string) => document.getElementById(id)!;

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
  const index = motions.map(m => indexMovement(m));
  const facets = new Map<keyof Filters, HTMLSelectElement>();
  let anchor: Related | undefined;
  let currentId = "";
  let shown: Related | undefined;
  let kept = "";

  function facet(key: keyof Filters, label: string, values: (string | undefined)[], format = (v: string) => v) {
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

    const entries = [...index, ...drafts.map(draft => indexMovement(draft))];
    const result = search(entries, input.value, filters, support.checked, anchor);
    shown = result.related;
    kept = result.kept;
    const active = Boolean(input.value || shown || chips.length);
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
    return { matches, custom, reasons, active, guide: result.guide && describeGuide(result.guide) };
  }

  function upsert(entry: MotionEntry) {
    const at = index.findIndex(e => e.motion.id === entry.id);
    index[at < 0 ? index.length : at] = indexMovement(entry);
  }

  return { find, clear, showMuscle, related, showRelated, upsert };
}
