/**
 * Embeddable clip picker for host apps. Given the exercise a coach is working on, it offers the
 * best matching clips, filters to narrow the library, a live preview and the playback options,
 * then hands the choice back through a callback and a DOM event.
 */
import {
  CAMERA_PRESET_IDS,
  FINDER_FACETS,
  createMovementFinder,
  fetchMotionManifest,
  resolveAssetUrl,
  type CameraPreset,
  type FinderFacet,
  type FinderFacetKey,
  type FinderFilters,
  type FinderRequest,
  type MotionEntry,
  type MovementFinder,
  type ViewerThemePreset,
} from "./registry.js";
import { MovementViewer } from "./viewer.js";

export const MOVEMENT_PICKER_EVENT = "anatomy-rig:pick";
export const MOVEMENT_PICKER_CLOSE_EVENT = "anatomy-rig:close";
export const MOVEMENT_PICKER_SPEEDS = [0.25, 0.5, 1, 1.25] as const;

export interface MovementPickerChoice {
  motionId: string;
  cameraPreset: CameraPreset;
  /** Index into the clip's phases. */
  startPhase: number;
  /** Where that phase starts, in seconds. */
  startTime: number;
  speed: number;
  motion: MotionEntry;
}

export interface MovementPickerOptions {
  manifestUrl: string;
  /** Where the clips, and the posters when published, are served from. Defaults to "/assets". */
  assetBaseUrl?: string;
  /** What the person is doing. Omit it to start from the filters. */
  exercise?: string | FinderRequest;
  theme?: ViewerThemePreset;
  /** "sheet" fills the screen. "auto" does so on a phone-width screen. */
  layout?: "auto" | "inline" | "sheet";
  /** Set false to leave out the 3D preview, for example where WebGL is unavailable. */
  preview?: boolean;
  /** Set false when the asset bundle was published without posters. Otherwise they hide themselves when missing. */
  posters?: boolean;
  /** A clip and options chosen earlier, to reopen the picker on them. */
  initial?: Partial<Pick<MovementPickerChoice, "motionId" | "cameraPreset" | "startPhase" | "speed">>;
  onChoose?: (choice: MovementPickerChoice) => void;
  /** Adds a Close button and closes on Escape. */
  onClose?: () => void;
}

export interface MountedMovementPicker {
  element: HTMLElement;
  finder: MovementFinder;
  setExercise(exercise: string | FinderRequest | undefined): void;
  getSelection(): MovementPickerChoice | null;
  destroy(): void;
}

const CAMERA_LABELS: Record<CameraPreset, string> = {
  three_quarter: "3/4 view",
  front: "Front",
  side_right: "Right side",
  side_left: "Left side",
  back: "Back",
  top: "Top",
};

const PAGE = 24;
const FEW = 8;

const STYLE = `
:host { display: block; height: 100%; min-height: 0; }
/* A host sets the --arp-* properties on its container. The values here are only the defaults. */
.arp {
  --_bg: var(--arp-bg, #0f131a); --_panel: var(--arp-panel, #161c26); --_raised: var(--arp-raised, #1f2735);
  --_border: var(--arp-border, #263042); --_text: var(--arp-text, #e6ebf2); --_muted: var(--arp-muted, #9aa6ba);
  --_accent: var(--arp-accent, #4f9cf9); --_on-accent: var(--arp-on-accent, #08101c); --_note: var(--arp-note, #9ecbff);
  box-sizing: border-box; display: flex; flex-direction: column; height: 100%; min-height: 0;
  background: var(--_bg); color: var(--_text); border: 1px solid var(--_border); border-radius: 14px;
  font: 14px/1.4 -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; overflow: hidden;
  container-type: inline-size;
}
.arp.arp-light {
  --_bg: var(--arp-bg, #f5f6f8); --_panel: var(--arp-panel, #ffffff); --_raised: var(--arp-raised, #eceff3);
  --_border: var(--arp-border, #cfd6e0); --_text: var(--arp-text, #1e293b); --_muted: var(--arp-muted, #556070);
  --_accent: var(--arp-accent, #2850c8); --_on-accent: var(--arp-on-accent, #ffffff); --_note: var(--arp-note, var(--_accent));
}
.arp.arp-sheet { position: fixed; inset: 0; z-index: 1000; height: 100dvh; border: 0; border-radius: 0; }
.arp *, .arp *::before { box-sizing: border-box; }
.arp [hidden] { display: none !important; }
.arp :is(button, input, select, summary):focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
.arp button, .arp input, .arp select { font: inherit; color: inherit; }
.arp h2, .arp h3, .arp p, .arp ul, .arp ol { margin: 0; padding: 0; }
.arp ul, .arp ol { list-style: none; }
.arp-head {
  display: flex; align-items: center; gap: 10px; padding: 10px 14px;
  background: var(--_panel); border-bottom: 1px solid var(--_border);
}
.arp-head h2 { font-size: 16px; }
.arp-for { color: var(--_muted); flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.arp-btn {
  min-height: 44px; padding: 8px 14px; border-radius: 9px; border: 1px solid var(--_border);
  background: var(--_raised); cursor: pointer; white-space: nowrap;
}
.arp-btn:hover { border-color: var(--_accent); }
.arp-btn.arp-primary { background: var(--_accent); border-color: var(--_accent); color: var(--_on-accent); font-weight: 600; }
.arp-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(280px, 42%) minmax(0, 1fr); }
.arp-preview { display: flex; flex-direction: column; gap: 10px; padding: 14px; min-height: 0; overflow-y: auto; border-right: 1px solid var(--_border); }
.arp-stage { position: relative; flex: 1; min-height: 220px; border-radius: 10px; overflow: hidden; background: var(--_panel); border: 1px solid var(--_border); }
.arp-stage canvas { display: block; }
.arp-stage-note { position: absolute; inset: 0; display: grid; place-items: center; padding: 12px; text-align: center; color: var(--_muted); pointer-events: none; }
.arp-selected { display: flex; align-items: center; gap: 10px; }
.arp-selected-text { flex: 1; min-width: 0; }
.arp-selected-name { font-weight: 600; }
.arp-selected-note, .arp-note, .arp-detail { color: var(--_muted); font-size: 12.5px; }
.arp-note { color: var(--_note); }
.arp-options { border: 1px solid var(--_border); border-radius: 10px; background: var(--_panel); }
.arp-options summary { min-height: 44px; padding: 11px 12px; cursor: pointer; }
.arp-option-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 0 12px 12px; }
.arp-option-grid label { display: grid; gap: 4px; font-size: 12.5px; color: var(--_muted); }
.arp select, .arp-search {
  width: 100%; min-height: 44px; padding: 8px 10px; border-radius: 9px; border: 1px solid var(--_border);
  background: var(--_panel); color: var(--_text);
}
.arp-find { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 14px; display: flex; flex-direction: column; gap: 16px; }
.arp-find h3 { font-size: 13px; margin-bottom: 8px; }
.arp-list { display: grid; gap: 6px; }
.arp-row {
  display: flex; align-items: stretch; gap: 6px; border: 1px solid var(--_border); border-radius: 10px;
  background: var(--_panel); padding: 4px;
}
.arp-row.arp-current { border-color: var(--_accent); box-shadow: inset 0 0 0 1px var(--_accent); }
.arp-pick {
  flex: 1; min-width: 0; min-height: 52px; display: flex; align-items: center; gap: 10px; padding: 4px 6px;
  border: 0; border-radius: 7px; background: transparent; text-align: left; cursor: pointer;
}
.arp-pick:hover { background: var(--_raised); }
.arp-poster { width: 44px; height: 44px; flex: none; object-fit: contain; border-radius: 6px; background: var(--_raised); }
.arp-no-posters .arp-poster { display: none; }
.arp-text { display: grid; min-width: 0; }
.arp-name { font-weight: 600; overflow-wrap: anywhere; }
.arp-use { align-self: center; }
.arp-facets { display: grid; gap: 8px; margin-top: 10px; }
.arp-facet { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.arp-facet-label { width: 84px; flex: none; color: var(--_muted); font-size: 12.5px; }
.arp-chip {
  min-height: 36px; padding: 6px 11px; border-radius: 999px; border: 1px solid var(--_border);
  background: var(--_panel); cursor: pointer; white-space: nowrap; flex: none;
}
.arp-chip:hover { border-color: var(--_accent); }
.arp-chip[aria-pressed="true"] { background: var(--_accent); border-color: var(--_accent); color: var(--_on-accent); font-weight: 600; }
.arp-chip small { opacity: 0.75; font-size: 12px; margin-left: 3px; }
.arp-active { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.arp-count { color: var(--_muted); font-size: 12.5px; margin: 10px 0 6px; }
.arp-guide { border: 1px solid var(--_border); border-radius: 10px; padding: 10px; display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.arp-guide p { flex-basis: 100%; }
.arp-more { justify-self: start; margin-top: 4px; }
.arp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@container (max-width: 680px) {
  .arp-body { display: block; overflow-y: auto; overscroll-behavior: contain; }
  .arp-preview {
    position: sticky; top: 0; z-index: 2; overflow: visible; padding: 10px 12px; gap: 8px;
    background: var(--_bg); border-right: 0; border-bottom: 1px solid var(--_border);
  }
  .arp-stage { flex: none; height: 26dvh; min-height: 150px; max-height: 240px; }
  .arp-find { overflow: visible; padding: 12px; }
  .arp-facet { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin-inline: -12px; padding-inline: 12px; scroll-padding-inline: 12px; }
  .arp-facet::-webkit-scrollbar { display: none; }
  .arp-facet-label { width: auto; }
  .arp-chip { min-height: 44px; padding-inline: 14px; }
  .arp-pick { min-height: 56px; }
  .arp-option-grid { grid-template-columns: minmax(0, 1fr); }
}
`;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, className = "", text = "", attrs: Record<string, string> = {},
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function button(className: string, text: string, run: () => void, attrs: Record<string, string> = {}) {
  const node = el("button", className, text, { type: "button", ...attrs });
  node.addEventListener("click", run);
  return node;
}

export async function mountMovementPicker(
  container: HTMLElement, options: MovementPickerOptions,
): Promise<MountedMovementPicker> {
  const assetBaseUrl = options.assetBaseUrl ?? "/assets";
  const host = el("div");
  container.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  shadow.append(el("style", "", STYLE));

  const light = options.theme === "light" || options.theme === "style-a2";
  const root = el("section", "arp" + (light ? " arp-light" : ""), "", { "aria-label": "Pick a 3D clip" });
  shadow.append(root);

  // Header
  const head = el("header", "arp-head");
  const title = el("h2", "", "Pick a 3D clip");
  const subject = el("p", "arp-for");
  head.append(title, subject);
  function close() {
    host.dispatchEvent(new CustomEvent(MOVEMENT_PICKER_CLOSE_EVENT, { bubbles: true, composed: true }));
    options.onClose?.();
  }
  if (options.onClose) head.append(button("arp-btn", "Close", close));

  // Preview, with the options collapsed underneath
  const preview = el("section", "arp-preview", "", { "aria-label": "Preview" });
  const stage = el("div", "arp-stage");
  const stageNote = el("p", "arp-stage-note", "Choose a clip to preview it.");
  stage.append(stageNote);
  const selectedName = el("p", "arp-selected-name", "", { "aria-live": "polite" });
  const selectedNote = el("p", "arp-selected-note");
  const selectedText = el("div", "arp-selected-text");
  selectedText.append(selectedName, selectedNote);
  const playToggle = button("arp-btn", "Pause", () => {
    if (!viewer) return;
    playToggle.textContent = viewer.togglePlay() ? "Pause" : "Play";
  });
  playToggle.hidden = true;
  const useSelected = button("arp-btn arp-primary", "Use this clip", () => selected && choose(selected));
  useSelected.hidden = true;
  const selectedRow = el("div", "arp-selected");
  selectedRow.append(selectedText, playToggle, useSelected);

  const optionsPanel = el("details", "arp-options");
  optionsPanel.append(el("summary", "", "Camera, start and speed"));
  const optionGrid = el("div", "arp-option-grid");
  const field = (label: string) => {
    const wrap = el("label", "", label);
    const select = el("select");
    wrap.append(select);
    optionGrid.append(wrap);
    return select;
  };
  const cameraSelect = field("Camera");
  const phaseSelect = field("Start at");
  const speedSelect = field("Speed");
  for (const speed of MOVEMENT_PICKER_SPEEDS) speedSelect.add(new Option(speed + "×", String(speed)));
  optionsPanel.append(optionGrid);
  optionsPanel.hidden = true;
  preview.append(stage, selectedRow, optionsPanel);

  // Finder column
  const find = el("div", "arp-find");
  const bestSection = el("section", "", "", { "aria-labelledby": "arp-best-title" });
  const bestTitle = el("h3", "", "Best matches", { id: "arp-best-title" });
  const bestList = el("ol", "arp-list");
  bestSection.append(bestTitle, bestList);

  const narrowSection = el("section", "", "", { "aria-labelledby": "arp-narrow-title" });
  const narrowTitle = el("h3", "", "", { id: "arp-narrow-title" });
  const searchInput = el("input", "arp-search", "", {
    type: "search", placeholder: "Exercise, muscle or goal", "aria-label": "Search clips",
    autocomplete: "off", spellcheck: "false", maxlength: "240",
  });
  const activeRow = el("div", "arp-active", "", { role: "group", "aria-label": "Applied filters" });
  const facetBox = el("div", "arp-facets");
  const count = el("p", "arp-count", "", { role: "status" });
  const guideBox = el("div", "arp-guide");
  const resultList = el("ul", "arp-list");
  const more = button("arp-btn arp-more", "", () => {
    shown += PAGE;
    renderResults();
  });
  narrowSection.append(narrowTitle, searchInput, activeRow, facetBox, count, guideBox, resultList, more);
  find.append(bestSection, narrowSection);

  const body = el("div", "arp-body");
  body.append(preview, find);
  const status = el("p", "arp-count", "Loading clips…", { role: "status" });
  status.style.padding = "14px";
  root.append(head, status);

  // Layout: the sheet fills a phone screen, and a narrow box shows two best matches.
  const phone = typeof window.matchMedia === "function" ? window.matchMedia("(max-width: 680px)") : null;
  let narrow = false;
  function applyLayout() {
    const layout = options.layout ?? "auto";
    root.classList.toggle("arp-sheet", layout === "sheet" || (layout === "auto" && Boolean(phone?.matches)));
    const next = root.clientWidth > 0 && root.clientWidth <= 680;
    if (next === narrow) return;
    narrow = next;
    if (finder) renderBest();
  }
  const resize = typeof ResizeObserver === "function" ? new ResizeObserver(applyLayout) : null;
  resize?.observe(root);
  phone?.addEventListener("change", applyLayout);

  function onKey(event: KeyboardEvent) {
    if (event.key === "Escape" && options.onClose && !event.defaultPrevented) close();
  }
  root.addEventListener("keydown", onKey);

  let finder: MovementFinder | undefined;
  let viewer: MovementViewer | null = null;
  let viewerReady: Promise<unknown> | null = null;
  let exercise = options.exercise;
  let selected: MotionEntry | null = null;
  let loadSeq = 0;
  let query = "";
  let filters: FinderFilters = {};
  let shown = PAGE;
  let posters = options.posters !== false;
  root.classList.toggle("arp-no-posters", !posters);
  const expanded = new Set<FinderFacetKey>();
  let destroyed = false;

  function choiceFor(motion: MotionEntry): MovementPickerChoice {
    const current = motion.id === selected?.id;
    const startPhase = current ? Number(phaseSelect.value) || 0 : 0;
    return {
      motionId: motion.id,
      cameraPreset: current && cameraSelect.value ? cameraSelect.value as CameraPreset : motion.recommended_views[0] ?? "three_quarter",
      startPhase,
      startTime: motion.phases[startPhase]?.t ?? 0,
      speed: current ? Number(speedSelect.value) || 1 : 1,
      motion,
    };
  }

  function choose(motion: MotionEntry) {
    const choice = choiceFor(motion);
    host.dispatchEvent(new CustomEvent(MOVEMENT_PICKER_EVENT, { detail: choice, bubbles: true, composed: true }));
    options.onChoose?.(choice);
  }

  function row(motion: MotionEntry, reason: string, detail = ""): HTMLLIElement {
    const item = el("li", "arp-row" + (motion.id === selected?.id ? " arp-current" : ""));
    item.dataset.motion = motion.id;
    const pick = button("arp-pick", "", () => void select(motion), {
      "aria-pressed": String(motion.id === selected?.id), "data-key": "pick:" + motion.id,
    });
    const poster = el("img", "arp-poster", "", { alt: "", loading: "lazy", width: "44", height: "44" });
    if (posters) {
      // Posters are published with the clips only when the publisher rendered them.
      poster.addEventListener("error", () => {
        posters = false;
        root.classList.add("arp-no-posters");
      }, { once: true });
      poster.src = resolveAssetUrl(assetBaseUrl, `posters/${motion.id}.webp`);
    }
    const text = el("span", "arp-text");
    text.append(el("span", "arp-name", motion.name));
    if (reason) text.append(el("span", "arp-note", reason));
    if (detail) text.append(el("span", "arp-detail", detail));
    pick.append(poster, text);
    const use = button("arp-btn arp-primary arp-use", "Use this", () => choose(motion), {
      "aria-label": "Use " + motion.name, "data-key": "use:" + motion.id,
    });
    item.append(pick, use);
    return item;
  }

  function summary(motion: MotionEntry): string {
    const info = finder?.summarize(motion.id);
    return [info?.pattern, info?.position, info?.area].filter(Boolean).join(" · ");
  }

  function markCurrent() {
    for (const item of root.querySelectorAll<HTMLElement>(".arp-row")) {
      const current = item.dataset.motion === selected?.id;
      item.classList.toggle("arp-current", current);
      item.querySelector(".arp-pick")!.setAttribute("aria-pressed", String(current));
    }
  }

  function renderBest() {
    const name = typeof exercise === "string" ? exercise : exercise?.name ?? "";
    subject.textContent = name.trim() ? `for “${name.trim()}”` : "";
    const matches = exercise && finder ? finder.bestMatches(exercise, narrow ? 2 : 3) : [];
    bestSection.hidden = !exercise;
    const weak = matches.length > 0 && matches.every(match => match.confidence === "weak");
    bestTitle.textContent = !matches.length ? "No clip by that name" : weak ? "No close match. Nearest by name" : "Best matches";
    bestList.replaceChildren(...matches.map(match => row(match.motion, match.reason, match.detail)));
    narrowTitle.textContent = exercise ? "Not right? Narrow it down" : "Find a clip";
    return matches;
  }

  function setFilter(key: FinderFacetKey, value: string | undefined) {
    filters = { ...filters };
    if (value) filters[key] = value;
    else delete filters[key];
    shown = PAGE;
    renderResults();
  }

  function renderFacet(facet: FinderFacet): HTMLElement {
    const group = el("div", "arp-facet", "", { role: "group", "aria-label": facet.label });
    group.append(el("span", "arp-facet-label", facet.label));
    const open = expanded.has(facet.key);
    const options = facet.options.filter(option => option.count > 0 || option.selected);
    const visible = open ? options : options.filter((option, index) => index < FEW || option.selected);
    for (const option of visible) {
      const chip = button("arp-chip", option.label, () => setFilter(facet.key, option.selected ? undefined : option.value), {
        "aria-pressed": String(option.selected), "data-key": `chip:${facet.key}:${option.value}`,
      });
      const number = el("small", "", String(option.count));
      number.setAttribute("aria-hidden", "true");
      chip.setAttribute("aria-label", `${facet.label}: ${option.label}, ${option.count} ${option.count === 1 ? "clip" : "clips"}`);
      chip.append(number);
      group.append(chip);
    }
    if (options.length > visible.length || open) {
      group.append(button("arp-chip", open ? "Fewer" : `More (${options.length - visible.length})`, () => {
        if (open) expanded.delete(facet.key);
        else expanded.add(facet.key);
        renderResults();
      }, { "aria-expanded": String(open), "data-key": "more:" + facet.key }));
    }
    return group;
  }

  function renderResults() {
    if (!finder) return;
    const focused = (shadow.activeElement as HTMLElement | null)?.dataset.key;
    const found = finder.search(query, filters);
    facetBox.replaceChildren(...found.facets.map(renderFacet));

    const chips: HTMLElement[] = [];
    for (const key of FINDER_FACETS) {
      const option = found.facets.find(facet => facet.key === key)?.options.find(o => o.selected);
      if (!option) continue;
      chips.push(button("arp-chip", option.label + " ×", () => setFilter(key, undefined), {
        "aria-label": "Remove filter " + option.label, "data-key": "remove:" + key,
      }));
    }
    if (chips.length > 1) {
      chips.push(button("arp-chip", "Clear all", () => {
        filters = {};
        shown = PAGE;
        renderResults();
      }, { "data-key": "clear" }));
    }
    activeRow.replaceChildren(...chips);
    activeRow.hidden = !chips.length;

    const total = found.results.length;
    count.textContent = total === found.total ? `All ${total} clips` : total === 1 ? "1 clip" : `${total} clips`;
    guideBox.hidden = !found.message;
    guideBox.replaceChildren();
    if (found.message) {
      guideBox.append(el("p", "", found.message));
      for (const choice of found.suggestions ?? []) {
        guideBox.append(button("arp-chip", choice.label, () => {
          searchInput.value = query = choice.query;
          shown = PAGE;
          renderResults();
        }));
      }
    }
    resultList.replaceChildren(...found.results.slice(0, shown).map(({ motion, reason }) => row(motion, reason || summary(motion))));
    more.hidden = total <= shown;
    more.textContent = `Show more (${Math.max(0, total - shown)} left)`;
    if (focused) {
      const target = [...root.querySelectorAll<HTMLElement>("[data-key]")].find(node => node.dataset.key === focused);
      (target ?? searchInput).focus({ preventScroll: true });
    }
  }

  searchInput.addEventListener("input", () => {
    query = searchInput.value;
    shown = PAGE;
    renderResults();
  });

  function ensureViewer(): Promise<unknown> | null {
    if (options.preview === false) return null;
    if (viewerReady) return viewerReady;
    try {
      viewer = new MovementViewer(stage, { theme: options.theme ?? "dark", showGrid: false });
      viewerReady = viewer.loadManifest(options.manifestUrl, assetBaseUrl);
    } catch {
      viewer = null;
      viewerReady = Promise.reject(new Error("preview unavailable"));
    }
    viewerReady.catch(() => undefined);
    return viewerReady;
  }

  function fillOptions(motion: MotionEntry, keep?: MovementPickerOptions["initial"]) {
    const views = [...new Set([...motion.recommended_views, ...CAMERA_PRESET_IDS])];
    cameraSelect.replaceChildren(...views.map((view, index) =>
      new Option(CAMERA_LABELS[view] + (index === 0 ? " (recommended)" : ""), view)));
    phaseSelect.replaceChildren(...motion.phases.map((phase, index) =>
      new Option(`${index + 1}. ${phase.label || "Phase"} (${phase.t.toFixed(1)} s)`, String(index))));
    if (keep?.cameraPreset && views.includes(keep.cameraPreset)) cameraSelect.value = keep.cameraPreset;
    if (keep?.startPhase !== undefined && motion.phases[keep.startPhase]) phaseSelect.value = String(keep.startPhase);
    speedSelect.value = String(keep?.speed && (MOVEMENT_PICKER_SPEEDS as readonly number[]).includes(keep.speed) ? keep.speed : 1);
  }

  function applyOptions() {
    if (!viewer || !selected) return;
    viewer.setSpeed(Number(speedSelect.value) || 1);
    viewer.setCameraPreset(cameraSelect.value as CameraPreset, true);
  }
  cameraSelect.addEventListener("change", applyOptions);
  speedSelect.addEventListener("change", applyOptions);
  phaseSelect.addEventListener("change", () => {
    if (viewer && selected) viewer.seek(selected.phases[Number(phaseSelect.value)]?.t ?? 0);
  });

  async function select(motion: MotionEntry, keep?: MovementPickerOptions["initial"]) {
    selected = motion;
    const seq = ++loadSeq;
    selectedName.textContent = motion.name;
    selectedNote.textContent = summary(motion);
    useSelected.hidden = false;
    useSelected.setAttribute("aria-label", "Use " + motion.name);
    optionsPanel.hidden = false;
    fillOptions(motion, keep);
    markCurrent();
    const ready = ensureViewer();
    if (!ready) {
      stage.hidden = true;
      return;
    }
    stageNote.textContent = `Loading ${motion.name}…`;
    stageNote.hidden = false;
    try {
      await ready;
      if (seq !== loadSeq || destroyed) return;
      await viewer!.loadMotion(motion.id, { isCanceled: () => seq !== loadSeq || destroyed });
      if (seq !== loadSeq || destroyed) return;
      applyOptions();
      viewer!.seek(motion.phases[Number(phaseSelect.value)]?.t ?? 0);
      stageNote.hidden = true;
      playToggle.hidden = false;
      playToggle.textContent = viewer!.isPlaying() ? "Pause" : "Play";
    } catch {
      if (seq !== loadSeq || destroyed) return;
      stageNote.textContent = "Preview unavailable. You can still use this clip.";
      playToggle.hidden = true;
    }
  }

  function start(keep?: MovementPickerOptions["initial"]) {
    const matches = renderBest();
    renderResults();
    const initial = keep?.motionId ? motions.find(motion => motion.id === keep.motionId) : undefined;
    const first = initial ?? matches.find(match => match.confidence !== "weak")?.motion;
    if (first) void select(first, initial ? keep : undefined);
  }

  let motions: MotionEntry[] = [];
  try {
    const manifest = await fetchMotionManifest(options.manifestUrl);
    motions = manifest.motions;
    finder = createMovementFinder(motions);
  } catch (error) {
    resize?.disconnect();
    phone?.removeEventListener("change", applyLayout);
    host.remove();
    throw error;
  }
  status.replaceWith(body);
  applyLayout();
  start(options.initial);

  return {
    element: host,
    finder,
    setExercise(next) {
      exercise = next;
      start();
    },
    getSelection: () => (selected ? choiceFor(selected) : null),
    destroy() {
      destroyed = true;
      resize?.disconnect();
      phone?.removeEventListener("change", applyLayout);
      viewer?.dispose();
      host.remove();
    },
  };
}
