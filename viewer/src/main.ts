import "./style.css";
import { type MotionDocument } from "./solver";
import { MotionStudio, type StudioPresetKind } from "./studio";
import {
  CameraPreset,
  MotionCategory,
  MotionEntry,
  MotionManifest,
  MovementViewer,
  MuscleZoneSpec,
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
};

function formatEquipment(eq: string): string {
  return EQUIPMENT_LABELS[eq] ?? eq.charAt(0).toUpperCase() + eq.slice(1);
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
  const scrubber = document.getElementById("scrubber") as HTMLInputElement;
  const phaseMarkersEl = document.getElementById("phase-markers")!;
  const timeReadout = document.getElementById("time-readout")!;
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

  const viewer = new MovementViewer(host);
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
  for (const p of PRESETS) {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.type = "button";
    btn.textContent = p.label;
    btn.dataset.preset = p.id;
    btn.addEventListener("click", () => {
      viewer.setCameraPreset(p.id);
      cameraPresetsEl.querySelectorAll(".btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
    cameraPresetsEl.appendChild(btn);
  }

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
  let isStudioMode = false;
  let savedViewAutoMuscles = true;
  let studio: MotionStudio | null = null;
  let studioInitPromise: Promise<MotionStudio> | null = null;

  function renderHeaderSummary(opts: {
    name: string;
    category?: MotionCategory;
    equipment?: string[];
    prop?: string;
    dirty?: boolean;
  }): void {
    activeMotionTitle.textContent = opts.dirty ? `${opts.name} *` : opts.name;
    const cat = opts.category ?? "mobility";
    const badges: HTMLSpanElement[] = [makeBadge(CATEGORY_LABELS[cat] ?? cat, `cat-${cat}`)];
    for (const eq of opts.equipment ?? ["bodyweight"]) {
      badges.push(makeBadge(formatEquipment(eq)));
    }
    activeMotionBadges.replaceChildren(...badges);

    const hasProp = (opts.prop ?? "none") !== "none";
    btnToggleProps.hidden = !hasProp;
    btnToggleProps.textContent = opts.prop === "trx" ? "TRX Straps" : "Barbell";
  }

  function renderPhaseMarkerButtons(phases: Array<{ t: number; label: string }>): void {
    phaseMarkersEl.innerHTML = "";
    for (let i = 0; i < phases.length; i++) {
      const ph = phases[i];
      if (!ph.label) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = ph.label;
      b.addEventListener("click", () => {
        if (isStudioMode && studio) {
          studio.selectKeyframe(i, true);
        } else {
          viewer.pause();
          viewer.seek(ph.t);
        }
        btnPlay.textContent = "Play";
      });
      phaseMarkersEl.appendChild(b);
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
                dirty,
              });
              renderPhaseMarkerButtons(
                draft.keyframes.map((kf) => ({ t: kf.t, label: kf.label ?? "" }))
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
      void (async () => {
        if (!isStudioMode) await setWorkspaceMode("studio");
        const s = await ensureStudio();
        await s.cloneManifestEntry(m);
      })();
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
      void (async () => {
        const s = await ensureStudio();
        await s.openCachedDraft(draft.id);
      })();
    });
    return card;
  }

  function renderLibrary(): void {
    const q = searchQuery.trim().toLowerCase();
    const matches = manifest.motions.filter((m) => {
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
  const orderedEquip = ["bodyweight", "barbell", "trx", "floor"].filter((eq) => presentEquipment.has(eq));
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
    lastManifestMotionId = entry.id;
    activeMotionId = entry.id;

    if (isStudioMode) {
      const s = await ensureStudio();
      await s.openManifestEntry(entry, { preserveCamera: false, initialTime: 0 });
      viewer.pause();
      btnPlay.textContent = "Play";
      return;
    }

    renderLibrary();
    renderHeaderSummary({
      name: entry.name,
      category: entry.category,
      equipment: entry.equipment,
      prop: entry.prop,
    });

    const loaded = await viewer.loadMotion(entry.id);
    scrubber.max = String(loaded.duration_s);

    const defaultPreset = loaded.recommended_views[0] ?? "three_quarter";
    cameraPresetsEl.querySelectorAll(".btn").forEach((b) => {
      b.classList.toggle("active", (b as HTMLButtonElement).dataset.preset === defaultPreset);
    });
    renderPhaseMarkerButtons(loaded.phases);
  }

  async function setWorkspaceMode(mode: "view" | "studio"): Promise<void> {
    if (mode === "studio" && !isStudioMode) {
      isStudioMode = true;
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
      s.setActive(true);
      if (currentEntry) {
        await s.openManifestEntry(currentEntry, {
          preserveCamera: true,
          initialTime: curTime,
        });
      }
      renderLibrary();
    } else if (mode === "view" && isStudioMode) {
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
      await viewer.exitDraftMode(fallbackId, { preserveCamera: true });

      const restored = viewer.getCurrentMotion();
      if (restored) {
        activeMotionId = restored.id;
        scrubber.max = String(restored.duration_s);
        renderHeaderSummary({
          name: restored.name,
          category: restored.category,
          equipment: restored.equipment,
          prop: restored.prop,
        });
        renderPhaseMarkerButtons(restored.phases);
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
      void (async () => {
        if (!isStudioMode) await setWorkspaceMode("studio");
        const s = await ensureStudio();
        await s.createNewFromPreset(preset);
      })();
    });
  });

  document.addEventListener("click", () => {
    if (!presetMenu.hidden) {
      presetMenu.hidden = true;
      btnNewMotion.setAttribute("aria-expanded", "false");
    }
  });

  btnImportJson.addEventListener("click", () => {
    importInput.click();
  });

  importInput.addEventListener("change", () => {
    const file = importInput.files?.[0];
    importInput.value = "";
    if (!file) return;
    void (async () => {
      if (!isStudioMode) await setWorkspaceMode("studio");
      const s = await ensureStudio();
      await s.importJsonFile(file);
    })();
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
    if (ev.key === " " && !isTextInputElement(ev.target) && !(ev.target instanceof HTMLButtonElement)) {
      ev.preventDefault();
      const playing = viewer.togglePlay();
      btnPlay.textContent = playing ? "Pause" : "Play";
      return;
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
