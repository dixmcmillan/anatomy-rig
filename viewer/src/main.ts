/// <reference types="vite/client" />
import "./style.css";
import { mountReviews } from "./reviews";
import { type MotionDocument } from "./solver";
import { MotionStudio, type StudioPresetKind } from "./studio";
import {
  CameraPreset,
  MotionCategory,
  MotionEntry,
  MotionManifest,
  MovementViewer,
  MuscleZoneSpec,
  type ViewerThemePreset,
} from "./viewer";

type MuscleFilterMode = "active" | "all";

const MUSCLE_GROUP_ORDER = [
  "Core & Spine",
  "Chest & Back",
  "Shoulders & Arms",
  "Hips & Thighs",
  "Lower Leg & Foot",
];

const CATEGORY_FILTERS: { id: "all" | MotionCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "strength", label: "Strength" },
  { id: "cars", label: "CARs" },
  { id: "pails_rails", label: "PAILs / RAILs" },
  { id: "mobility", label: "Mobility" },
  { id: "locomotion", label: "Flow" },
  { id: "articulation", label: "Articulation" },
];

const CATEGORY_LABELS: Record<string, string> = {
  strength: "Strength",
  cars: "CARs",
  pails_rails: "PAILs / RAILs",
  mobility: "Mobility",
  locomotion: "Flow",
  articulation: "Articulation",
};

const EQUIPMENT_LABELS: Record<string, string> = {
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

function formatEquipment(eq: string): string {
  return (
    EQUIPMENT_LABELS[eq] ??
    eq
      .split("_")
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
      .join(" ")
  );
}

function getOrderedGroupNames(zones: MuscleZoneSpec[]): string[] {
  const present = new Set(zones.map((mz) => mz.group ?? "Other"));
  const ordered: string[] = [];
  for (const name of MUSCLE_GROUP_ORDER) {
    if (present.has(name)) {
      ordered.push(name);
      present.delete(name);
    }
  }
  for (const extra of present) {
    if (extra !== "Other") ordered.push(extra);
  }
  if (present.has("Other")) {
    ordered.push("Other");
  }
  return ordered;
}

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "three_quarter", label: "3/4 View" },
  { id: "front", label: "Front" },
  { id: "side_right", label: "Right Side" },
  { id: "side_left", label: "Left Side" },
  { id: "back", label: "Back" },
  { id: "top", label: "Top" },
];

const SPEEDS = [0.25, 0.5, 1.0, 1.25];

function makeBadge(text: string, extraClass?: string): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = extraClass ? `badge ${extraClass}` : "badge";
  span.textContent = text;
  return span;
}

function isTextInputElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) {
    return target.type !== "range" && target.type !== "checkbox" && target.type !== "button";
  }
  return target.isContentEditable;
}

async function init(): Promise<void> {
  const appEl = document.getElementById("app")!;
  const host = document.getElementById("canvas-host")!;
  const workspaceEl = document.getElementById("workspace")!;
  const btnToggleLibrary = document.getElementById("btn-toggle-library") as HTMLButtonElement;
  const btnToggleProps = document.getElementById("btn-toggle-props") as HTMLButtonElement;
  const themeDarkBtn = document.getElementById("theme-dark") as HTMLButtonElement;
  const themeStyleA2Btn = document.getElementById("theme-style-a2") as HTMLButtonElement;
  const modeViewBtn = document.getElementById("mode-view") as HTMLButtonElement;
  const modeStudioBtn = document.getElementById("mode-studio") as HTMLButtonElement;
  const activeMotionTitle = document.getElementById("active-motion-title")!;
  const activeMotionBadges = document.getElementById("active-motion-badges")!;
  const libraryCountEl = document.getElementById("library-count")!;
  const librarySearch = document.getElementById("library-search") as HTMLInputElement;
  const categoryChipsEl = document.getElementById("category-chips")!;
  const equipmentChipsEl = document.getElementById("equipment-chips")!;
  const libraryListEl = document.getElementById("library-list")!;
  const cameraPresetsEl = document.getElementById("camera-presets")!;
  const speedGroup = document.getElementById("speed-group")!;
  const btnPlay = document.getElementById("btn-play") as HTMLButtonElement;
  const btnLoopPhase = document.getElementById("btn-loop-phase") as HTMLButtonElement;
  const loopRangeBar = document.getElementById("loop-range-bar")!;
  const scrubber = document.getElementById("scrubber") as HTMLInputElement;
  const phaseMarkersEl = document.getElementById("phase-markers")!;
  const timeReadout = document.getElementById("time-readout")!;
  const btnShortcuts = document.getElementById("btn-shortcuts") as HTMLButtonElement;
  const shortcutsPopover = document.getElementById("shortcuts-popover")!;
  const cuePhase = document.getElementById("cue-phase")!;
  const cueText = document.getElementById("cue-text")!;
  const toggleAuto = document.getElementById("toggle-auto-muscles") as HTMLInputElement;
  const filterActiveBtn = document.getElementById("filter-active") as HTMLButtonElement;
  const filterAllBtn = document.getElementById("filter-all") as HTMLButtonElement;
  const activeCountEl = document.getElementById("active-muscle-count")!;
  const btnClearMuscles = document.getElementById("btn-clear-muscles") as HTMLButtonElement;
  const muscleListEl = document.getElementById("muscle-list")!;

  const btnNewMotion = document.getElementById("btn-new-motion") as HTMLButtonElement;
  const presetMenu = document.getElementById("preset-menu")!;
  const btnImportJson = document.getElementById("btn-import-json") as HTMLButtonElement;
  const importInput = document.getElementById("studio-import-input") as HTMLInputElement;
  const studioKfTrackEl = document.getElementById("studio-kf-track")!;
  const studioTimelinePanelEl = document.getElementById("studio-timeline-panel")!;
  const studioInspectorEl = document.getElementById("studio-inspector")!;
  const studioMetadataDrawerEl = document.getElementById("studio-metadata-drawer")!;
  const studioToastEl = document.getElementById("studio-toast")!;
  const sidebarResizerEl = document.getElementById("sidebar-resizer")!;

  const rawThemeParam = new URLSearchParams(window.location.search).get("theme");
  const initialTheme: ViewerThemePreset =
    rawThemeParam === "style-a2" || rawThemeParam === "light" ? "style-a2" : "dark";

  const viewer = new MovementViewer(host, { theme: initialTheme });

  function applyUiTheme(theme: ViewerThemePreset): void {
    viewer.setTheme(theme);
    const resolved = viewer.getTheme();
    const isLight = resolved === "style-a2";
    appEl.classList.toggle("theme-style-a2", isLight);
    themeDarkBtn.classList.toggle("active", !isLight);
    themeDarkBtn.setAttribute("aria-pressed", String(!isLight));
    themeStyleA2Btn.classList.toggle("active", isLight);
    themeStyleA2Btn.setAttribute("aria-pressed", String(isLight));
  }

  applyUiTheme(initialTheme);
  themeDarkBtn.addEventListener("click", () => applyUiTheme("dark"));
  themeStyleA2Btn.addEventListener("click", () => applyUiTheme("style-a2"));
  let manifest: MotionManifest;
  try {
    manifest = await viewer.loadManifest("/assets/motions/manifest.json", "/assets");
  } catch (err) {
    cuePhase.textContent = "Assets not built yet";
    cueText.textContent = `Run "make build" from the repository root first. (${String(err)})`;
    return;
  }

  let toastTimer = 0;
  function showToast(message: string, tone: "info" | "warn" | "error" = "info"): void {
    window.clearTimeout(toastTimer);
    studioToastEl.textContent = message;
    studioToastEl.className = `studio-toast ${tone}`;
    studioToastEl.hidden = false;
    toastTimer = window.setTimeout(() => {
      studioToastEl.hidden = true;
    }, 3400);
  }

  let propsVisible = true;
  btnToggleLibrary.addEventListener("click", () => {
    const collapsed = workspaceEl.classList.toggle("library-collapsed");
    btnToggleLibrary.classList.toggle("active", !collapsed);
  });

  // Resizable Studio right sidebar
  const DEFAULT_STUDIO_SIDEBAR_W = 424;
  const STUDIO_SIDEBAR_STORAGE_KEY = "anatomy-rig.studioSidebarWidth";

  function clampStudioSidebarWidth(w: number): number {
    const maxW = Math.max(360, Math.min(680, window.innerWidth - 360));
    return Math.round(Math.max(320, Math.min(maxW, w)));
  }

  function applyStudioSidebarWidth(w: number, persist = false): number {
    const clamped = clampStudioSidebarWidth(w);
    workspaceEl.style.setProperty("--studio-sidebar-w", `${clamped}px`);
    if (persist) {
      try {
        window.localStorage.setItem(STUDIO_SIDEBAR_STORAGE_KEY, String(clamped));
      } catch {
        // Ignore storage restrictions in embedded environments
      }
    }
    return clamped;
  }

  try {
    const savedW = window.localStorage.getItem(STUDIO_SIDEBAR_STORAGE_KEY);
    if (savedW) {
      const parsedW = parseFloat(savedW);
      if (Number.isFinite(parsedW)) applyStudioSidebarWidth(parsedW);
    } else {
      applyStudioSidebarWidth(DEFAULT_STUDIO_SIDEBAR_W);
    }
  } catch {
    applyStudioSidebarWidth(DEFAULT_STUDIO_SIDEBAR_W);
  }

  let dragSidebarState: { startX: number; startW: number; pointerId: number } | null = null;
  sidebarResizerEl.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    const sidebarEl = sidebarResizerEl.parentElement;
    const startW = sidebarEl ? sidebarEl.getBoundingClientRect().width : DEFAULT_STUDIO_SIDEBAR_W;
    dragSidebarState = { startX: ev.clientX, startW, pointerId: ev.pointerId };
    sidebarResizerEl.setPointerCapture(ev.pointerId);
    sidebarResizerEl.classList.add("dragging");
    document.body.classList.add("resizing-sidebar");
  });

  sidebarResizerEl.addEventListener("pointermove", (ev) => {
    if (!dragSidebarState || ev.pointerId !== dragSidebarState.pointerId) return;
    const delta = dragSidebarState.startX - ev.clientX;
    applyStudioSidebarWidth(dragSidebarState.startW + delta);
  });

  function endSidebarDrag(ev: PointerEvent): void {
    if (!dragSidebarState || ev.pointerId !== dragSidebarState.pointerId) return;
    const delta = dragSidebarState.startX - ev.clientX;
    applyStudioSidebarWidth(dragSidebarState.startW + delta, true);
    dragSidebarState = null;
    sidebarResizerEl.classList.remove("dragging");
    document.body.classList.remove("resizing-sidebar");
    if (sidebarResizerEl.hasPointerCapture(ev.pointerId)) {
      sidebarResizerEl.releasePointerCapture(ev.pointerId);
    }
  }

  sidebarResizerEl.addEventListener("pointerup", endSidebarDrag);
  sidebarResizerEl.addEventListener("pointercancel", endSidebarDrag);
  sidebarResizerEl.addEventListener("dblclick", () => {
    applyStudioSidebarWidth(DEFAULT_STUDIO_SIDEBAR_W);
    try {
      window.localStorage.removeItem(STUDIO_SIDEBAR_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
  });

  window.addEventListener("resize", () => {
    const raw = workspaceEl.style.getPropertyValue("--studio-sidebar-w");
    const cur = parseFloat(raw) || DEFAULT_STUDIO_SIDEBAR_W;
    applyStudioSidebarWidth(cur);
  });

  btnToggleProps.addEventListener("click", () => {
    propsVisible = !propsVisible;
    viewer.setPropsVisible(propsVisible);
    btnToggleProps.classList.toggle("active", propsVisible);
  });

  // Render camera preset buttons
  PRESETS.forEach((p, idx) => {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.type = "button";
    btn.textContent = p.label;
    btn.title = `${p.label} (${idx + 1})`;
    btn.dataset.preset = p.id;
    btn.addEventListener("click", () => {
      viewer.setCameraPreset(p.id);
      cameraPresetsEl.querySelectorAll(".btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
    cameraPresetsEl.appendChild(btn);
  });

  function toggleShortcutsPopover(forceOpen?: boolean): void {
    const nextOpen = forceOpen ?? shortcutsPopover.hidden;
    shortcutsPopover.hidden = !nextOpen;
    btnShortcuts.setAttribute("aria-expanded", String(nextOpen));
    btnShortcuts.classList.toggle("active", nextOpen);
  }

  btnShortcuts.addEventListener("click", (ev) => {
    ev.stopPropagation();
    toggleShortcutsPopover();
  });
  shortcutsPopover.addEventListener("click", (ev) => {
    ev.stopPropagation();
  });

  // Render speed buttons
  for (const s of SPEEDS) {
    const btn = document.createElement("button");
    btn.className = s === 1.0 ? "btn active" : "btn";
    btn.type = "button";
    btn.textContent = `${s}x`;
    btn.addEventListener("click", () => {
      viewer.setSpeed(s);
      speedGroup.querySelectorAll(".btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
    speedGroup.appendChild(btn);
  }

  // Prepare grouped muscle UI state
  const orderedGroups = getOrderedGroupNames(manifest.muscle_zones);
  const zonesByGroup = new Map<string, MuscleZoneSpec[]>();
  for (const groupName of orderedGroups) {
    zonesByGroup.set(groupName, []);
  }
  for (const mz of manifest.muscle_zones) {
    const groupName = mz.group ?? "Other";
    zonesByGroup.get(groupName)?.push(mz);
  }

  const muscleRows = new Map<string, HTMLButtonElement>();
  for (const mz of manifest.muscle_zones) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "muscle-row";
    const labelSpan = document.createElement("span");
    labelSpan.className = "muscle-label";
    labelSpan.textContent = mz.label;
    const badgeSpan = document.createElement("span");
    badgeSpan.className = "muscle-badge";
    row.append(labelSpan, badgeSpan);
    row.addEventListener("click", () => {
      if (toggleAuto.checked) {
        toggleAuto.checked = false;
        viewer.setAutoMuscleHighlight(false);
      }
      viewer.toggleManualMuscle(mz.id);
    });
    muscleRows.set(mz.id, row);
  }

  const collapsedGroups = new Set<string>();
  const allGroupSections = new Map<
    string,
    {
      groupEl: HTMLDivElement;
      headerBtn: HTMLButtonElement;
      countEl: HTMLSpanElement;
      itemsEl: HTMLDivElement;
    }
  >();

  for (const groupName of orderedGroups) {
    const groupEl = document.createElement("div");
    groupEl.className = "muscle-group";

    const headerBtn = document.createElement("button");
    headerBtn.type = "button";
    headerBtn.className = "muscle-group-header";
    headerBtn.setAttribute("aria-expanded", "true");

    const leftEl = document.createElement("span");
    leftEl.className = "group-header-left";
    const chevron = document.createElement("span");
    chevron.className = "group-chevron";
    chevron.textContent = "▾";
    const titleEl = document.createElement("span");
    titleEl.className = "group-title";
    titleEl.textContent = groupName;
    leftEl.append(chevron, titleEl);

    const countEl = document.createElement("span");
    countEl.className = "group-count";
    countEl.textContent = "0";

    headerBtn.append(leftEl, countEl);

    const itemsEl = document.createElement("div");
    itemsEl.className = "muscle-group-items";

    headerBtn.addEventListener("click", () => {
      const nextCollapsed = !collapsedGroups.has(groupName);
      if (nextCollapsed) {
        collapsedGroups.add(groupName);
      } else {
        collapsedGroups.delete(groupName);
      }
      groupEl.classList.toggle("collapsed", nextCollapsed);
      headerBtn.setAttribute("aria-expanded", String(!nextCollapsed));
    });

    groupEl.append(headerBtn, itemsEl);
    allGroupSections.set(groupName, { groupEl, headerBtn, countEl, itemsEl });
  }

  let filterMode: MuscleFilterMode = toggleAuto.checked ? "active" : "all";
  let renderedMode: MuscleFilterMode | null = null;
  let currentPrimary: string[] = [];
  let currentSecondary: string[] = [];
  let lastRenderSig = "";

  function renderMuscleList(primaryMuscles: string[], secondaryMuscles: string[], force = false): void {
    const isAuto = toggleAuto.checked;
    const renderSig = `${primaryMuscles.join(",")}|${secondaryMuscles.join(",")}|${filterMode}|${isAuto ? 1 : 0}`;
    if (!force && renderSig === lastRenderSig) {
      return;
    }
    lastRenderSig = renderSig;
    currentPrimary = primaryMuscles;
    currentSecondary = secondaryMuscles;

    const pSet = new Set(primaryMuscles);
    const sSet = new Set(secondaryMuscles);
    let activeCount = 0;

    for (const [id, row] of muscleRows.entries()) {
      const isPrimary = pSet.has(id);
      const isSecondary = !isPrimary && sSet.has(id);
      if (isPrimary || isSecondary) {
        activeCount += 1;
      }
      row.classList.toggle("primary", isPrimary);
      row.classList.toggle("secondary", isSecondary);
      const badge = row.querySelector(".muscle-badge");
      if (badge) {
        badge.textContent = isPrimary ? "Primary" : isSecondary ? "Secondary" : "";
      }
    }

    filterActiveBtn.classList.toggle("active", filterMode === "active");
    filterActiveBtn.setAttribute("aria-selected", String(filterMode === "active"));
    filterAllBtn.classList.toggle("active", filterMode === "all");
    filterAllBtn.setAttribute("aria-selected", String(filterMode === "all"));
    activeCountEl.textContent = String(activeCount);
    btnClearMuscles.hidden = isAuto || activeCount === 0;

    if (filterMode === "all") {
      if (renderedMode !== "all") {
        const frag = document.createDocumentFragment();
        for (const groupName of orderedGroups) {
          const section = allGroupSections.get(groupName);
          if (!section) continue;
          const zones = zonesByGroup.get(groupName) ?? [];
          section.itemsEl.replaceChildren(...zones.map((mz) => muscleRows.get(mz.id)!));
          const isCollapsed = collapsedGroups.has(groupName);
          section.groupEl.classList.toggle("collapsed", isCollapsed);
          section.headerBtn.setAttribute("aria-expanded", String(!isCollapsed));
          frag.appendChild(section.groupEl);
        }
        muscleListEl.replaceChildren(frag);
        renderedMode = "all";
      }

      for (const groupName of orderedGroups) {
        const section = allGroupSections.get(groupName);
        if (!section) continue;
        const zones = zonesByGroup.get(groupName) ?? [];
        const activeInGroup = zones.reduce(
          (acc, mz) => acc + (pSet.has(mz.id) || sSet.has(mz.id) ? 1 : 0),
          0
        );
        section.countEl.textContent = String(activeInGroup);
        section.countEl.classList.toggle("has-active", activeInGroup > 0);
        section.headerBtn.title = `${activeInGroup} of ${zones.length} active`;
      }
    } else {
      const frag = document.createDocumentFragment();
      for (const groupName of orderedGroups) {
        const zones = zonesByGroup.get(groupName) ?? [];
        const activeZones = zones.filter((mz) => pSet.has(mz.id) || sSet.has(mz.id));
        if (activeZones.length === 0) continue;

        activeZones.sort((a, b) => (pSet.has(a.id) ? 0 : 1) - (pSet.has(b.id) ? 0 : 1));

        const groupEl = document.createElement("div");
        groupEl.className = "muscle-group active-group";

        const headerEl = document.createElement("div");
        headerEl.className = "muscle-group-header static";

        const titleEl = document.createElement("span");
        titleEl.className = "group-title";
        titleEl.textContent = groupName;

        const countEl = document.createElement("span");
        countEl.className = "group-count has-active";
        countEl.textContent = String(activeZones.length);

        headerEl.append(titleEl, countEl);

        const itemsEl = document.createElement("div");
        itemsEl.className = "muscle-group-items";
        for (const mz of activeZones) {
          itemsEl.appendChild(muscleRows.get(mz.id)!);
        }

        groupEl.append(headerEl, itemsEl);
        frag.appendChild(groupEl);
      }

      if (frag.childElementCount === 0) {
        const emptyEl = document.createElement("div");
        emptyEl.className = "muscle-empty-hint";
        emptyEl.textContent = isAuto
          ? "No active muscles in this phase."
          : "No muscles selected. Switch to All to select zones.";
        frag.appendChild(emptyEl);
      }

      muscleListEl.replaceChildren(frag);
      renderedMode = "active";
    }
  }

  filterActiveBtn.addEventListener("click", () => {
    if (filterMode === "active") return;
    filterMode = "active";
    renderMuscleList(currentPrimary, currentSecondary, true);
  });

  filterAllBtn.addEventListener("click", () => {
    if (filterMode === "all") return;
    filterMode = "all";
    renderMuscleList(currentPrimary, currentSecondary, true);
  });

  btnClearMuscles.addEventListener("click", () => {
    viewer.clearManualMuscles();
  });

  toggleAuto.addEventListener("change", () => {
    const isAuto = toggleAuto.checked;
    filterMode = isAuto ? "active" : "all";
    viewer.setAutoMuscleHighlight(isAuto);
    renderMuscleList(currentPrimary, currentSecondary, true);
  });

  renderMuscleList([], [], true);

  // Playback controls
  btnPlay.addEventListener("click", () => {
    const playing = viewer.togglePlay();
    btnPlay.textContent = playing ? "Pause" : "Play";
  });

  let scrubbing = false;
  scrubber.addEventListener("pointerdown", () => {
    scrubbing = true;
    viewer.pause();
    btnPlay.textContent = "Play";
  });
  scrubber.addEventListener("input", () => {
    viewer.seek(parseFloat(scrubber.value));
  });
  window.addEventListener("pointerup", () => {
    scrubbing = false;
  });

  // Library state & Studio integration
  let selectedCategory: "all" | MotionCategory = "all";
  let selectedEquipment = "all";
  let searchQuery = "";
  let activeMotionId = "";
  let lastManifestMotionId = manifest.motions[0]?.id ?? "";
  let selectMotionSeq = 0;
  let isStudioMode = false;
  let savedViewAutoMuscles = true;
  let studio: MotionStudio | null = null;
  let studioInitPromise: Promise<MotionStudio> | null = null;

  function renderHeaderSummary(opts: {
    name: string;
    category?: MotionCategory;
    equipment?: string[];
    prop?: string;
    apparatusCount?: number;
    accessoriesCount?: number;
    dirty?: boolean;
  }): void {
    activeMotionTitle.textContent = opts.dirty ? `${opts.name} *` : opts.name;
    const cat = opts.category ?? "mobility";
    const badges: HTMLSpanElement[] = [makeBadge(CATEGORY_LABELS[cat] ?? cat, `cat-${cat}`)];
    for (const eq of opts.equipment ?? ["bodyweight"]) {
      badges.push(makeBadge(formatEquipment(eq)));
    }
    activeMotionBadges.replaceChildren(...badges);

    const hasProp =
      (opts.prop ?? "none") !== "none" || (opts.apparatusCount ?? 0) > 0 || (opts.accessoriesCount ?? 0) > 0;
    btnToggleProps.hidden = !hasProp;
    btnToggleProps.textContent =
      opts.prop === "trx" ? "TRX Straps" : opts.prop === "barbell" ? "Barbell" : "Props";
  }

  interface RenderedPhaseSpan {
    index: number;
    start: number;
    end: number;
    label: string;
    btn: HTMLButtonElement | null;
  }
  let renderedPhases: RenderedPhaseSpan[] = [];
  let activeMotionDuration = 1;

  function resolvePhaseSpan(phaseIndex: number): RenderedPhaseSpan | null {
    if (renderedPhases.length === 0) return null;
    const clampedIdx = Math.max(0, Math.min(renderedPhases.length - 1, phaseIndex));
    const sp = renderedPhases[clampedIdx];
    if (sp.end - sp.start < 0.02 && clampedIdx > 0) {
      return renderedPhases[clampedIdx - 1];
    }
    return sp;
  }

  function findPhaseIndexAt(t: number): number {
    if (renderedPhases.length === 0) return 0;
    let activeIdx = 0;
    for (let i = 0; i < renderedPhases.length; i++) {
      if (t >= renderedPhases[i].start - 1e-4) activeIdx = i;
    }
    return activeIdx;
  }

  function toggleLoopForPhaseIndex(phaseIndex: number, forceEnable = false): void {
    const span = resolvePhaseSpan(phaseIndex);
    if (!span || span.end - span.start < 0.02) return;
    const cur = viewer.getLoopRange();
    const matchesCurrent =
      cur !== null && Math.abs(cur.start - span.start) < 0.01 && Math.abs(cur.end - span.end) < 0.01;
    if (!forceEnable && matchesCurrent) {
      viewer.setLoopRange(null);
      showToast("Cleared phase loop", "info");
      return;
    }
    viewer.setLoopRange({ start: span.start, end: span.end, label: span.label });
    viewer.play();
    btnPlay.textContent = "Pause";
    showToast(`Looping phase: ${span.label || `${span.start.toFixed(2)}s–${span.end.toFixed(2)}s`}`, "info");
  }

  btnLoopPhase.addEventListener("click", () => {
    const t = viewer.getFrameState()?.time ?? 0;
    const curRange = viewer.getLoopRange();
    if (curRange) {
      viewer.setLoopRange(null);
      showToast("Cleared phase loop", "info");
      return;
    }
    toggleLoopForPhaseIndex(findPhaseIndexAt(t), true);
  });

  function renderPhaseMarkerButtons(phases: Array<{ t: number; label: string }>, duration: number): void {
    phaseMarkersEl.innerHTML = "";
    activeMotionDuration = Math.max(0.01, duration);
    renderedPhases = [];
    for (let i = 0; i < phases.length; i++) {
      const ph = phases[i];
      const nextT = i + 1 < phases.length ? phases[i + 1].t : activeMotionDuration;
      let btn: HTMLButtonElement | null = null;
      if (ph.label) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = ph.label;
        b.title = "Click to jump · Shift+Click or Double-Click to loop phase";
        b.addEventListener("click", (ev) => {
          if (ev.shiftKey) {
            toggleLoopForPhaseIndex(i, true);
            return;
          }
          const curLoop = viewer.getLoopRange();
          if (curLoop && (ph.t < curLoop.start - 0.01 || ph.t > curLoop.end + 0.01)) {
            viewer.setLoopRange(null);
          }
          if (isStudioMode && studio) {
            studio.selectKeyframe(i, true);
          } else {
            viewer.pause();
            viewer.seek(ph.t);
          }
          btnPlay.textContent = "Play";
        });
        b.addEventListener("dblclick", (ev) => {
          ev.preventDefault();
          toggleLoopForPhaseIndex(i, true);
        });
        phaseMarkersEl.appendChild(b);
        btn = b;
      }
      renderedPhases.push({
        index: i,
        start: ph.t,
        end: nextT,
        label: ph.label || `Phase ${i + 1}`,
        btn,
      });
    }
  }

  async function ensureStudio(): Promise<MotionStudio> {
    if (studio) return studio;
    if (!studioInitPromise) {
      studioInitPromise = viewer.loadRigSchema().then((schema) => {
        const instance = new MotionStudio({
          viewer,
          manifest,
          schema,
          elements: {
            metadataDrawer: studioMetadataDrawerEl,
            kfTrack: studioKfTrackEl,
            timelinePanel: studioTimelinePanelEl,
            inspector: studioInspectorEl,
          },
          callbacks: {
            onDraftChanged: (draft: MotionDocument, dirty: boolean) => {
              activeMotionId = draft.id;
              scrubber.max = String(draft.duration_s);
              renderHeaderSummary({
                name: draft.name,
                category: draft.category,
                equipment: draft.equipment,
                prop: draft.prop,
                apparatusCount: draft.apparatus?.length ?? 0,
                accessoriesCount: draft.accessories?.length ?? 0,
                dirty,
              });
              renderPhaseMarkerButtons(
                draft.keyframes.map((kf) => ({ t: kf.t, label: kf.label ?? "" })),
                draft.duration_s
              );
              const defaultPreset = draft.recommended_views?.[0] ?? "three_quarter";
              cameraPresetsEl.querySelectorAll(".btn").forEach((b) => {
                b.classList.toggle("active", (b as HTMLButtonElement).dataset.preset === defaultPreset);
              });
              renderLibrary();
            },
            onMotionBaked: (entry: MotionEntry) => {
              viewer.upsertManifestMotion(entry);
              exerciseCards.set(entry.id, createExerciseCard(entry));
              lastManifestMotionId = entry.id;
              renderLibrary();
            },
            onToast: showToast,
          },
        });
        studio = instance;
        instance.setActive(isStudioMode);
        return instance;
      });
    }
    return studioInitPromise;
  }

  function createExerciseCard(m: MotionEntry): HTMLDivElement {
    const card = document.createElement("div");
    card.className = "exercise-card";
    card.dataset.motionId = m.id;
    card.tabIndex = 0;
    card.setAttribute("role", "button");

    const topRow = document.createElement("div");
    topRow.className = "exercise-card-top";

    const titleEl = document.createElement("div");
    titleEl.className = "exercise-title";
    titleEl.textContent = m.name;

    const cardActions = document.createElement("div");
    cardActions.className = "exercise-card-actions";

    const dirtyDot = document.createElement("span");
    dirtyDot.className = "dirty-dot studio-only";
    dirtyDot.title = "Unsaved edits in Studio draft";

    const cloneBtn = document.createElement("button");
    cloneBtn.type = "button";
    cloneBtn.className = "btn-clone-card studio-only";
    cloneBtn.textContent = "Clone";
    cloneBtn.title = "Clone into an editable custom Studio variation";
    cloneBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void runStudioAction(async (s) => {
        await s.cloneManifestEntry(m);
      });
    });

    cardActions.append(dirtyDot, cloneBtn);
    topRow.append(titleEl, cardActions);

    const descEl = document.createElement("div");
    descEl.className = "exercise-desc";
    descEl.textContent = m.description;

    const badgeRow = document.createElement("div");
    badgeRow.className = "badge-row";
    const cat = m.category ?? "mobility";
    badgeRow.appendChild(makeBadge(CATEGORY_LABELS[cat] ?? cat, `cat-${cat}`));
    for (const eq of m.equipment ?? ["bodyweight"]) {
      badgeRow.appendChild(makeBadge(formatEquipment(eq)));
    }

    badgeRow.appendChild(makeBadge("", "review-only review-badge"));
    card.append(topRow, descEl, badgeRow);
    card.addEventListener("click", () => void selectMotion(m));
    card.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        void selectMotion(m);
      }
    });
    return card;
  }

  const exerciseCards = new Map<string, HTMLDivElement>();
  for (const m of manifest.motions) {
    exerciseCards.set(m.id, createExerciseCard(m));
  }

  function makeCustomDraftCard(draft: MotionDocument): HTMLDivElement {
    const card = document.createElement("div");
    card.className = "exercise-card custom-draft";
    if (draft.id === activeMotionId) card.classList.add("active");
    card.tabIndex = 0;
    card.setAttribute("role", "button");

    const topRow = document.createElement("div");
    topRow.className = "exercise-card-top";

    const titleEl = document.createElement("div");
    titleEl.className = "exercise-title";
    titleEl.textContent = draft.name;

    const badgeRow = document.createElement("div");
    badgeRow.className = "badge-row";
    badgeRow.appendChild(makeBadge("Draft", "cat-pails_rails"));
    const cat = draft.category ?? "mobility";
    badgeRow.appendChild(makeBadge(CATEGORY_LABELS[cat] ?? cat, `cat-${cat}`));

    topRow.append(titleEl);
    card.append(topRow, badgeRow);
    card.addEventListener("click", () => {
      void runStudioAction(async (s) => {
        await s.openCachedDraft(draft.id);
      });
    });
    return card;
  }

  function renderLibrary(): void {
    const q = searchQuery.trim().toLowerCase();
    const filtered = manifest.motions.filter((m) => {
      const cat = m.category ?? "mobility";
      if (selectedCategory !== "all" && cat !== selectedCategory) return false;
      const eqs = m.equipment ?? ["bodyweight"];
      if (selectedEquipment !== "all" && !eqs.includes(selectedEquipment)) return false;
      if (q) {
        const haystack = [
          m.name,
          m.description,
          cat,
          CATEGORY_LABELS[cat] ?? "",
          ...eqs,
          ...(m.focus ?? []),
          ...(m.tags ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const matches = isStudioMode || !reviews ? filtered : reviews.library(filtered);
    libraryCountEl.textContent =
      matches.length === manifest.motions.length
        ? String(manifest.motions.length)
        : `${matches.length}/${manifest.motions.length}`;

    const frag = document.createDocumentFragment();
    if (isStudioMode && studio) {
      for (const custom of studio.getCustomDrafts()) {
        frag.appendChild(makeCustomDraftCard(custom));
      }
    }

    if (matches.length === 0 && frag.childElementCount === 0) {
      const empty = document.createElement("div");
      empty.className = "muscle-empty-hint";
      empty.textContent = "No movements match the current filters.";
      libraryListEl.replaceChildren(empty);
      return;
    }

    for (const m of matches) {
      const card = exerciseCards.get(m.id)!;
      card.classList.toggle("active", m.id === activeMotionId);
      card.classList.toggle("dirty", Boolean(studio?.isDirty(m.id)));
      if (reviews && !isStudioMode) card.querySelector(".review-badge")!.textContent = reviews.badge(m.id);
      frag.appendChild(card);
    }
    libraryListEl.replaceChildren(frag);
  }

  // Category chips
  for (const c of CATEGORY_FILTERS) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = c.id === "all" ? "chip active" : "chip";
    chip.textContent = c.label;
    chip.addEventListener("click", () => {
      selectedCategory = c.id;
      categoryChipsEl.querySelectorAll(".chip").forEach((el) => el.classList.remove("active"));
      chip.classList.add("active");
      renderLibrary();
    });
    categoryChipsEl.appendChild(chip);
  }

  // Equipment chips
  const presentEquipment = new Set<string>();
  for (const m of manifest.motions) {
    for (const eq of m.equipment ?? ["bodyweight"]) {
      presentEquipment.add(eq);
    }
  }
  const orderedEquip = [
    "bodyweight",
    "floor",
    "bench",
    "step",
    "pullup_bar",
    "wall",
    "slant_board",
    "yoga_block",
    "dumbbell",
    "kettlebell",
    "indian_club",
    "thigh_band",
    "dowel",
    "pole",
    "sandbag",
    "barbell",
    "trx",
  ].filter((eq) => presentEquipment.has(eq));
  for (const eq of presentEquipment) {
    if (!orderedEquip.includes(eq)) orderedEquip.push(eq);
  }
  for (const eq of ["all", ...orderedEquip]) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = eq === "all" ? "chip active" : "chip";
    chip.textContent = eq === "all" ? "All" : formatEquipment(eq);
    chip.addEventListener("click", () => {
      selectedEquipment = eq;
      equipmentChipsEl.querySelectorAll(".chip").forEach((el) => el.classList.remove("active"));
      chip.classList.add("active");
      renderLibrary();
    });
    equipmentChipsEl.appendChild(chip);
  }

  librarySearch.addEventListener("input", () => {
    searchQuery = librarySearch.value;
    renderLibrary();
  });

  async function selectMotion(entry: MotionEntry): Promise<void> {
    const seq = ++selectMotionSeq;
    if (isStudioMode) {
      const s = await ensureStudio();
      if (seq !== selectMotionSeq || !isStudioMode) return;
      const opened = await s.openManifestEntry(entry, { preserveCamera: false, initialTime: 0 });
      if (!opened || seq !== selectMotionSeq || !isStudioMode) return;
      lastManifestMotionId = entry.id;
      activeMotionId = entry.id;
      viewer.pause();
      btnPlay.textContent = "Play";
      renderLibrary();
      return;
    }

    lastManifestMotionId = entry.id;
    activeMotionId = entry.id;
    reviews?.setMotion(null);
    renderLibrary();
    renderHeaderSummary({
      name: entry.name,
      category: entry.category,
      equipment: entry.equipment,
      prop: entry.prop,
      apparatusCount: entry.apparatus?.length ?? 0,
      accessoriesCount: entry.accessories?.length ?? 0,
    });

    const loaded = await viewer.loadMotion(entry.id, {
      isCanceled: () => seq !== selectMotionSeq || isStudioMode,
    });
    if (seq !== selectMotionSeq || isStudioMode) return;
    scrubber.max = String(loaded.duration_s);

    const defaultPreset = loaded.recommended_views[0] ?? "three_quarter";
    cameraPresetsEl.querySelectorAll(".btn").forEach((b) => {
      b.classList.toggle("active", (b as HTMLButtonElement).dataset.preset === defaultPreset);
    });
    renderPhaseMarkerButtons(loaded.phases, loaded.duration_s);
    reviews?.setMotion(loaded);
  }

  async function runStudioAction(action: (s: MotionStudio) => Promise<void>): Promise<void> {
    const seq = ++selectMotionSeq;
    if (!isStudioMode) {
      await setWorkspaceMode("studio", { skipInitialOpen: true, expectedSeq: seq });
      if (!isStudioMode || seq !== selectMotionSeq) return;
    }
    const s = await ensureStudio();
    if (!isStudioMode || seq !== selectMotionSeq) return;
    await action(s);
  }

  async function setWorkspaceMode(
    mode: "view" | "studio",
    options: { skipInitialOpen?: boolean; expectedSeq?: number } = {}
  ): Promise<void> {
    if (mode === "studio" && !isStudioMode) {
      const seq = options.expectedSeq ?? ++selectMotionSeq;
      isStudioMode = true;
      reviews?.setMotion(null);
      studio?.setActive(true);
      savedViewAutoMuscles = toggleAuto.checked;
      viewer.pause();
      btnPlay.textContent = "Play";

      appEl.classList.add("studio-mode");
      workspaceEl.classList.add("studio-mode");
      modeViewBtn.classList.remove("active");
      modeViewBtn.setAttribute("aria-selected", "false");
      modeStudioBtn.classList.add("active");
      modeStudioBtn.setAttribute("aria-selected", "true");

      const currentEntry =
        manifest.motions.find((m) => m.id === activeMotionId) ??
        manifest.motions.find((m) => m.id === lastManifestMotionId) ??
        manifest.motions[0];
      const curTime = viewer.getFrameState()?.time ?? 0;

      const s = await ensureStudio();
      if (!isStudioMode) return;
      s.setActive(true);
      if (seq !== selectMotionSeq) return;
      if (!options.skipInitialOpen && currentEntry) {
        await s.openManifestEntry(currentEntry, {
          preserveCamera: true,
          initialTime: curTime,
        });
      }
      if (!isStudioMode || seq !== selectMotionSeq) return;
      renderLibrary();
    } else if (mode === "view" && isStudioMode) {
      const seq = ++selectMotionSeq;
      isStudioMode = false;
      studio?.setActive(false);

      appEl.classList.remove("studio-mode");
      workspaceEl.classList.remove("studio-mode");
      modeStudioBtn.classList.remove("active");
      modeStudioBtn.setAttribute("aria-selected", "false");
      modeViewBtn.classList.add("active");
      modeViewBtn.setAttribute("aria-selected", "true");

      toggleAuto.checked = savedViewAutoMuscles;
      viewer.setAutoMuscleHighlight(savedViewAutoMuscles);
      filterMode = savedViewAutoMuscles ? "active" : "all";

      const fallbackId = manifest.motions.some((m) => m.id === activeMotionId)
        ? activeMotionId
        : lastManifestMotionId;
      await viewer.exitDraftMode(fallbackId, {
        preserveCamera: true,
        isCanceled: () => isStudioMode || seq !== selectMotionSeq,
      });
      if (isStudioMode || seq !== selectMotionSeq) return;

      const restored = viewer.getCurrentMotion();
      if (restored) {
        activeMotionId = restored.id;
        scrubber.max = String(restored.duration_s);
        renderHeaderSummary({
          name: restored.name,
          category: restored.category,
          equipment: restored.equipment,
          prop: restored.prop,
          apparatusCount: restored.apparatus?.length ?? 0,
          accessoriesCount: restored.accessories?.length ?? 0,
        });
        renderPhaseMarkerButtons(restored.phases, restored.duration_s);
        reviews?.setMotion(restored);
      }
      renderLibrary();
      renderMuscleList(currentPrimary, currentSecondary, true);
    }
  }

  modeViewBtn.addEventListener("click", () => void setWorkspaceMode("view"));
  modeStudioBtn.addEventListener("click", () => void setWorkspaceMode("studio"));

  // Preset dropdown & JSON Import
  btnNewMotion.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const nextHidden = !presetMenu.hidden;
    presetMenu.hidden = nextHidden;
    btnNewMotion.setAttribute("aria-expanded", String(!nextHidden));
  });

  presetMenu.querySelectorAll("button[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = (btn as HTMLButtonElement).dataset.preset as StudioPresetKind;
      presetMenu.hidden = true;
      btnNewMotion.setAttribute("aria-expanded", "false");
      void runStudioAction(async (s) => {
        await s.createNewFromPreset(preset);
      });
    });
  });

  document.addEventListener("click", () => {
    if (!presetMenu.hidden) {
      presetMenu.hidden = true;
      btnNewMotion.setAttribute("aria-expanded", "false");
    }
    if (!shortcutsPopover.hidden) {
      toggleShortcutsPopover(false);
    }
  });

  btnImportJson.addEventListener("click", () => {
    importInput.click();
  });

  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    importInput.value = "";
    if (!file) return;
    void runStudioAction(async (s) => {
      await s.importJsonFile(file);
    });
  });

  // Global keyboard shortcuts
  window.addEventListener("keydown", (ev) => {
    const mod = ev.metaKey || ev.ctrlKey;
    if (mod && ev.key.toLowerCase() === "s" && isStudioMode && studio?.hasDevApi()) {
      ev.preventDefault();
      void studio.saveDraft();
      return;
    }
    if (mod && ev.key.toLowerCase() === "z" && isStudioMode && studio && !isTextInputElement(ev.target)) {
      ev.preventDefault();
      if (ev.shiftKey) studio.redo();
      else studio.undo();
      return;
    }
    if (mod && ev.key.toLowerCase() === "y" && isStudioMode && studio && !isTextInputElement(ev.target)) {
      ev.preventDefault();
      studio.redo();
      return;
    }
    if (ev.key === "Escape" && !shortcutsPopover.hidden) {
      ev.preventDefault();
      toggleShortcutsPopover(false);
      return;
    }
    if (ev.key === " " && !isTextInputElement(ev.target) && !(ev.target instanceof HTMLButtonElement)) {
      ev.preventDefault();
      const playing = viewer.togglePlay();
      btnPlay.textContent = playing ? "Pause" : "Play";
      return;
    }
    if (!isTextInputElement(ev.target) && !mod && !ev.altKey) {
      if (reviews && !isStudioMode && ev.key.toLowerCase() === "c" && !ev.repeat && !ev.isComposing) {
        ev.preventDefault();
        toggleShortcutsPopover(false);
        reviews.begin();
        return;
      }
      if (ev.key === "?") {
        ev.preventDefault();
        toggleShortcutsPopover();
        return;
      }
      if (ev.key === "ArrowLeft" || ev.key === ",") {
        ev.preventDefault();
        viewer.stepFrame(-1);
        btnPlay.textContent = "Play";
        return;
      }
      if (ev.key === "ArrowRight" || ev.key === ".") {
        ev.preventDefault();
        viewer.stepFrame(1);
        btnPlay.textContent = "Play";
        return;
      }
      if (ev.key.toLowerCase() === "l") {
        ev.preventDefault();
        btnLoopPhase.click();
        return;
      }
      if (ev.key.toLowerCase() === "p" && !btnToggleProps.hidden) {
        ev.preventDefault();
        btnToggleProps.click();
        return;
      }
      if (/^[1-6]$/.test(ev.key) && !ev.shiftKey) {
        const preset = PRESETS[Number(ev.key) - 1];
        if (preset) {
          ev.preventDefault();
          viewer.setCameraPreset(preset.id);
          cameraPresetsEl.querySelectorAll(".btn").forEach((b) => {
            b.classList.toggle("active", (b as HTMLButtonElement).dataset.preset === preset.id);
          });
          return;
        }
      }
    }
    if (isStudioMode && studio && !isTextInputElement(ev.target)) {
      if (ev.key === "[") {
        ev.preventDefault();
        studio.stepKeyframe(-1);
        btnPlay.textContent = "Play";
      } else if (ev.key === "]") {
        ev.preventDefault();
        studio.stepKeyframe(1);
        btnPlay.textContent = "Play";
      }
    }
  });

  const reviewsEnabled = import.meta.env.DEV
    ? ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
    : import.meta.env.VITE_SHARED_REVIEWS === "1";
  const reviews = reviewsEnabled
    ? mountReviews(viewer, renderLibrary, selectMotion)
    : null;
  renderLibrary();

  // Live HUD updates
  viewer.onFrame((state) => {
    if (!scrubbing) {
      scrubber.value = state.time.toFixed(3);
    }
    timeReadout.textContent = `${state.time.toFixed(2)}s / ${state.duration.toFixed(2)}s`;
    cuePhase.textContent = state.phaseLabel;
    cueText.textContent = state.cue;
    btnPlay.textContent = state.playing ? "Pause" : "Play";

    const lr = state.loopRange ?? null;
    const dur = Math.max(0.01, state.duration);
    if (lr) {
      loopRangeBar.hidden = false;
      loopRangeBar.style.left = `${(lr.start / dur) * 100}%`;
      loopRangeBar.style.width = `${Math.max(1.5, ((lr.end - lr.start) / dur) * 100)}%`;
      btnLoopPhase.classList.add("active");
      btnLoopPhase.textContent = "Looping";
    } else {
      loopRangeBar.hidden = true;
      btnLoopPhase.classList.remove("active");
      btnLoopPhase.textContent = "Loop Phase";
    }

    const activePhaseIdx = findPhaseIndexAt(state.time);
    for (let i = 0; i < renderedPhases.length; i++) {
      const rp = renderedPhases[i];
      if (!rp.btn) continue;
      rp.btn.classList.toggle("active", i === activePhaseIdx);
      const isLooped =
        lr !== null && Math.abs(lr.start - rp.start) < 0.01 && Math.abs(lr.end - rp.end) < 0.01;
      rp.btn.classList.toggle("looped", isLooped);
    }

    if (isStudioMode && studio) {
      studio.onFrameState(state);
    } else {
      renderMuscleList(state.primaryMuscles, state.secondaryMuscles);
    }
  });

  if (manifest.motions.length > 0) {
    await selectMotion(manifest.motions[0]);
  }
  // Quietly prefetch rig-schema.json so Studio toggle is instant
  void viewer.loadRigSchema().catch(() => undefined);
}

void init();
