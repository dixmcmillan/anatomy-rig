/// <reference types="vite/client" />
import "./style.css";
import { mountBookmarks } from "./bookmarks";
import { mountFigureControls } from "./figure-controls";
import { featureLabels, featuresFor, type Feature } from "./features";
import { CATEGORY_LABELS, formatEquipment, isHeldEffort, isPrototype } from "./discovery";
import { mountLearn } from "./learn";
import { mountAnatomyControls } from "./anatomy-controls";
import { mountGuideControls } from "./guide-controls";
import { mountComparisonControls } from "./comparison-controls";
import { mountDiscovery } from "./library";
import { Spherical, Vector3 } from "three";
import { resolveViewerThemePalette } from "./registry";
import type { Relation } from "./relationships";
import { mountReviews } from "./reviews";
import { readShare, shareUrl, type SharedMoment } from "./share";
import { type MotionDocument } from "./solver";
import { MotionStudio, type StudioPresetKind } from "./studio";
import { bindTabs } from "./tabs";
import {
  CameraPreset,
  MotionCategory,
  MotionEntry,
  MotionManifest,
  MovementViewer,
  MuscleZoneSpec,
  type ViewerThemePreset,
} from "./viewer";

// Set by vite.config.ts when the app is built or served.
declare const __APP_VERSION__: string;
declare const __APP_COMMIT__: string;

type MuscleFilterMode = "active" | "all";

const MUSCLE_GROUP_ORDER = [
  "Core & Spine",
  "Chest & Back",
  "Shoulders & Arms",
  "Hips & Thighs",
  "Lower Leg & Foot",
];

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
  const selectMode = bindTabs(modeViewBtn, modeStudioBtn);
  const activeMotionTitle = document.getElementById("active-motion-title")!;
  const activeMotionDifficulty = document.getElementById("active-motion-difficulty")!;
  const movementOptions = document.getElementById("movement-options")!;
  const timingNote = document.getElementById("timing-note")!;
  const btnLearn = document.getElementById("btn-learn") as HTMLButtonElement;
  const btnCopyLink = document.getElementById("btn-copy-link") as HTMLButtonElement;
  const activeMotionBadges = document.getElementById("active-motion-badges")!;
  const libraryCountEl = document.getElementById("library-count")!;
  const librarySearch = document.getElementById("library-search") as HTMLInputElement;
  const reviewFilterLabel = document.getElementById("review-filter-label")!;
  const clearFilters = document.getElementById("clear-filters")!;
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
  const singleKeyShortcuts = document.getElementById("single-key-shortcuts") as HTMLInputElement;
  const cueCard = document.getElementById("cue-card")!;
  const cueSizing = document.getElementById("cue-sizing")!;
  const cuePhase = document.getElementById("cue-phase")!;
  const cueText = document.getElementById("cue-text")!;
  const examiner = document.getElementById("examiner")!;
  const examinerCue = document.getElementById("examiner-cue")!;
  const watchTime = document.getElementById("watch-time")!;
  const watchHand = document.getElementById("watch-hand")!;
  const loadStatus = document.getElementById("motion-load-status")!;
  const loadMessage = document.getElementById("motion-load-message")!;
  const retryMotion = document.getElementById("btn-retry-motion")!;
  const toggleAuto = document.getElementById("toggle-auto-muscles") as HTMLInputElement;
  const phaseLegend = document.getElementById("phase-legend")!;
  const manualLegend = document.getElementById("manual-legend")!;
  const muscleFilterLabel = document.getElementById("muscle-filter-label")!;
  const filterActiveBtn = document.getElementById("filter-active") as HTMLButtonElement;
  const filterAllBtn = document.getElementById("filter-all") as HTMLButtonElement;
  const selectMuscleFilter = bindTabs(filterActiveBtn, filterAllBtn);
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

  const panes = document.getElementById("model-panes")!;
  const viewer = new MovementViewer(host, { theme: initialTheme, orbitElement: panes });
  const anatomy = mountAnatomyControls(viewer);
  const guides = mountGuideControls(viewer);
  const comparison = mountComparisonControls(viewer, message => showToast(message, "warn"), renderPropControls);

  function applyUiTheme(theme: ViewerThemePreset): void {
    viewer.setTheme(theme);
    const resolved = viewer.getTheme();
    const palette = resolveViewerThemePalette(resolved);
    appEl.style.setProperty("--primary-muscle", palette.primaryMuscle);
    appEl.style.setProperty("--secondary-muscle", palette.secondaryMuscle);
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
  function showLoadStatus(message = "", retry?: () => void): void {
    if (document.activeElement === retryMotion) host.focus();
    loadStatus.hidden = !message;
    loadMessage.textContent = message;
    retryMotion.hidden = !retry;
    retryMotion.onclick = retry ?? null;
  }

  // Which copy of the app this is, so a stale or older deploy is easy to spot.
  // The header has no room for it beside a long exercise name, so it sits in the help panel.
  const appBuild = document.getElementById("app-build")!;
  appBuild.textContent = `anatomy-rig ${__APP_VERSION__} · ${__APP_COMMIT__}`;
  document.querySelector<HTMLElement>(".brand")!.title = appBuild.textContent;

  let manifest: MotionManifest;
  try {
    manifest = await viewer.loadManifest("/assets/motions/manifest.json", "/assets");
  } catch {
    activeMotionTitle.textContent = "Library unavailable";
    cuePhase.textContent = "";
    showLoadStatus("Could not load the exercise library.", () => location.reload());
    return;
  }
  appBuild.textContent += ` · ${manifest.motions.length} movements`;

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

  const narrow = window.matchMedia("(max-width: 960px)");
  const drawer = document.getElementById("panel-drawer") as HTMLDialogElement;
  const libraryPanel = document.getElementById("library-panel")!;
  const detailsPanel = document.getElementById("details-panel")!;
  const btnDetails = document.getElementById("btn-details")!;

  function syncLibraryToggle() {
    const open = narrow.matches
      ? drawer.open && drawer.contains(libraryPanel)
      : !workspaceEl.classList.contains("library-collapsed");
    btnToggleLibrary.classList.toggle("active", open);
    btnToggleLibrary.setAttribute("aria-expanded", String(open));
  }

  // A native close event can arrive after another panel has opened.
  function restorePanels() {
    if (drawer.contains(libraryPanel)) workspaceEl.prepend(libraryPanel);
    if (drawer.contains(detailsPanel)) workspaceEl.append(detailsPanel);
  }

  // Reuse the live panels so drafts, filters and the selected tab survive dismissal.
  function openDrawer(panel: HTMLElement) {
    if (!narrow.matches || drawer.open) return;
    restorePanels();
    drawer.setAttribute("aria-label", panel.getAttribute("aria-label")!);
    drawer.append(panel);
    drawer.showModal();
    if (panel === libraryPanel) revealSelection();
    syncLibraryToggle();
  }

  function closeLibraryDrawer() {
    if (drawer.open && drawer.contains(libraryPanel)) {
      drawer.close();
      btnPlay.focus({ preventScroll: true });
    }
  }

  document.getElementById("drawer-close")!.onclick = () => drawer.close();
  drawer.addEventListener("close", () => {
    if (drawer.open) return;
    restorePanels();
    applyStudioSidebarWidth();
    if (!narrow.matches) revealSelection();
    syncLibraryToggle();
  });
  narrow.addEventListener("change", () => {
    if (drawer.open) drawer.close();
    else if (!narrow.matches) revealSelection();
    syncLibraryToggle();
  });
  syncLibraryToggle();
  btnDetails.addEventListener("click", () => openDrawer(detailsPanel));
  btnToggleLibrary.addEventListener("click", () => {
    if (narrow.matches) return openDrawer(libraryPanel);
    workspaceEl.classList.toggle("library-collapsed");
    applyStudioSidebarWidth();
    revealSelection();
    syncLibraryToggle();
  });

  // Resizable Studio right sidebar
  const DEFAULT_STUDIO_SIDEBAR_W = 424;
  const STUDIO_SIDEBAR_STORAGE_KEY = "anatomy-rig.studioSidebarWidth";

  let preferredSidebarWidth = DEFAULT_STUDIO_SIDEBAR_W;
  try {
    const savedW = parseFloat(localStorage.getItem(STUDIO_SIDEBAR_STORAGE_KEY) ?? "");
    if (Number.isFinite(savedW)) preferredSidebarWidth = savedW;
  } catch { /* Use the default width when storage is unavailable. */ }

  // Reserve 320 px for the model without losing the preferred width on resize.
  function applyStudioSidebarWidth(w = preferredSidebarWidth, persist = false) {
    if (narrow.matches || !workspaceEl.classList.contains("studio-mode")) return;
    const maxW = Math.max(320, Math.min(680, workspaceEl.clientWidth - libraryPanel.offsetWidth - 320));
    const clamped = Math.round(Math.max(320, Math.min(maxW, w)));
    workspaceEl.style.setProperty("--studio-sidebar-w", `${clamped}px`);
    sidebarResizerEl.setAttribute("aria-valuemax", String(maxW));
    sidebarResizerEl.setAttribute("aria-valuenow", String(clamped));
    sidebarResizerEl.setAttribute("aria-valuetext", `${clamped} pixels`);
    if (persist) {
      preferredSidebarWidth = clamped;
      try {
        window.localStorage.setItem(STUDIO_SIDEBAR_STORAGE_KEY, String(clamped));
      } catch {
        // Ignore storage restrictions in embedded environments
      }
    }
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
  function resetSidebarWidth() {
    preferredSidebarWidth = DEFAULT_STUDIO_SIDEBAR_W;
    applyStudioSidebarWidth();
    try {
      window.localStorage.removeItem(STUDIO_SIDEBAR_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }
  sidebarResizerEl.addEventListener("dblclick", resetSidebarWidth);
  sidebarResizerEl.addEventListener("keydown", (ev) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const width = detailsPanel.offsetWidth;
    switch (ev.key) {
      case "ArrowLeft": applyStudioSidebarWidth(width + 16, true); break;
      case "ArrowRight": applyStudioSidebarWidth(width - 16, true); break;
      case "Enter": resetSidebarWidth(); break;
      default: return;
    }
    ev.preventDefault();
  });
  window.addEventListener("resize", () => applyStudioSidebarWidth());

  const propOptions = document.getElementById("prop-options")!;
  const propItems = document.getElementById("prop-items")!;
  const allProps = document.getElementById("props-all") as HTMLInputElement;

  function syncPropControls() {
    const items = viewer.getProps();
    const count = items.filter(item => item.visible).length;
    allProps.checked = count === items.length;
    allProps.indeterminate = count > 0 && count < items.length;
    btnToggleProps.classList.toggle("active", count > 0);
    if (items.length === 1) btnToggleProps.setAttribute("aria-pressed", String(count > 0));
    propItems.querySelectorAll("input").forEach((input, i) => { input.checked = items[i].visible; });
  }

  function toggleAllProps() {
    viewer.setPropsVisible(!allProps.checked);
    syncPropControls();
  }

  function renderPropControls() {
    const items = viewer.getProps();
    propOptions.hidePopover();
    btnToggleProps.hidden = !items.length;
    btnToggleProps.popoverTargetElement = items.length > 1 ? propOptions : null;
    btnToggleProps.removeAttribute("aria-pressed");
    const single = items.length === 1 ? items[0] : undefined;
    const caption = single?.id.startsWith("prop:") ? single.label : "Props";
    btnToggleProps.textContent = items.length > 1 ? "Props ▾" : caption;
    const name = single && caption === "Props" ? "Props (" + single.label + ")" : caption;
    btnToggleProps.setAttribute("aria-label", name);
    btnToggleProps.title = items.length === 1 ? name + " (P)" : "Choose visible props (P toggles all)";
    propItems.replaceChildren(...(items.length > 1 ? items : []).map(item => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.onchange = () => {
        viewer.setPropVisible(item.id, input.checked);
        syncPropControls();
      };
      label.append(input, item.label);
      return label;
    }));
    syncPropControls();
  }

  function placePropOptions() {
    const rect = btnToggleProps.getBoundingClientRect();
    propOptions.style.top = rect.bottom + 6 + "px";
    propOptions.style.left = Math.max(8, Math.min(rect.left, innerWidth - 268)) + "px";
    propOptions.style.maxHeight = Math.max(96, innerHeight - rect.bottom - 14) + "px";
  }

  propOptions.addEventListener("beforetoggle", placePropOptions);
  window.addEventListener("resize", placePropOptions);
  btnToggleProps.addEventListener("click", () => {
    if (!btnToggleProps.popoverTargetElement) toggleAllProps();
  });
  allProps.addEventListener("change", () => {
    viewer.setPropsVisible(allProps.checked);
    syncPropControls();
  });

  const resetView = document.getElementById("btn-reset-view")!;
  const cameraSelect = document.getElementById("camera-select") as HTMLSelectElement;
  function pickView(preset: CameraPreset) {
    learn.viewPicked = true;
    viewer.setCameraPreset(preset);
  }
  const presetButtons = PRESETS.map((p, idx) => {
    cameraSelect.add(new Option(p.label, p.id));
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.type = "button";
    btn.textContent = p.label;
    btn.title = `${p.label} (${idx + 1})`;
    btn.dataset.preset = p.id;
    btn.addEventListener("click", () => pickView(p.id));
    cameraPresetsEl.insertBefore(btn, resetView);
    return btn;
  });

  resetView.addEventListener("click", () => {
    learn.viewPicked = false;
    viewer.setCameraPreset(viewer.getCurrentMotion()?.recommended_views[0] ?? "three_quarter");
  });
  cameraSelect.add(new Option("Reset view", "reset"));
  cameraSelect.addEventListener("change", () => {
    if (cameraSelect.value === "reset") resetView.click();
    else presetButtons.find(btn => btn.dataset.preset === cameraSelect.value)?.click();
    cameraSelect.value = viewer.getCameraView().preset ?? "";
  });

  // Use the viewer's camera for all inputs, including manual drags and restored comments.
  let displayedPreset: CameraPreset | null | undefined;
  viewer.onFrame(() => {
    const { preset } = viewer.getCameraView();
    if (displayedPreset === preset) return;
    displayedPreset = preset;
    cameraSelect.value = preset ?? "";
    cameraPresetsEl.setAttribute("aria-label", preset ? "Camera views" : "Camera views, custom view");
    for (const btn of presetButtons) {
      const active = btn.dataset.preset === preset;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
  });

  host.addEventListener("keydown", (ev) => {
    if (ev.target !== host || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const x = Number(ev.key === "ArrowRight") - Number(ev.key === "ArrowLeft");
    const y = Number(ev.key === "ArrowDown") - Number(ev.key === "ArrowUp");
    if (!x && !y && !["+", "=", "-", "Home"].includes(ev.key)) return;
    ev.preventDefault();
    if (ev.key === "Home") return resetView.click();

    const view = viewer.getCameraView();
    const target = new Vector3(...view.target);
    const offset = new Vector3(...view.position).sub(target);
    if (!x && !y) {
      offset.multiplyScalar(ev.key === "-" ? 1.1 : 1 / 1.1);
    } else if (ev.shiftKey) {
      const right = new Vector3(0, 1, 0).cross(offset).normalize();
      const up = new Vector3().crossVectors(offset, right).normalize();
      const step = offset.length() * 0.04;
      target.addScaledVector(right, x * step).addScaledVector(up, -y * step);
    } else {
      const orbit = new Spherical().setFromVector3(offset);
      orbit.theta += x * Math.PI / 24;
      orbit.phi += y * Math.PI / 24;
      offset.setFromSpherical(orbit.makeSafe());
    }
    viewer.restoreCameraView({ preset: null, position: offset.add(target).toArray(), target: target.toArray() });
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
  const shortcutsKey = "anatomy-rig.singleKeyShortcuts";
  try {
    singleKeyShortcuts.checked = localStorage.getItem(shortcutsKey) !== "off";
  } catch { /* Storage may be unavailable in embedded browsers. */ }
  singleKeyShortcuts.addEventListener("change", () => {
    try {
      localStorage.setItem(shortcutsKey, singleKeyShortcuts.checked ? "on" : "off");
    } catch { /* The setting still applies for this page. */ }
  });

  function setPlaybackSpeed(rate: number): void {
    viewer.setSpeed(rate);
    speedGroup.querySelectorAll("button").forEach((option, index) => {
      const active = SPEEDS[index] === rate;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    });
  }

  // Render speed buttons
  for (const s of SPEEDS) {
    const btn = document.createElement("button");
    btn.className = s === 1.0 ? "btn active" : "btn";
    btn.type = "button";
    btn.textContent = `${s}×`;
    btn.setAttribute("aria-pressed", String(s === 1));
    btn.addEventListener("click", () => setPlaybackSpeed(s));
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

  const discovery = mountDiscovery(manifest.motions, applyFilters, () => {
    if (drawer.open) drawer.close();
    if (narrow.matches) openDrawer(libraryPanel);
    else if (workspaceEl.classList.contains("library-collapsed")) btnToggleLibrary.click();
  });
  const figure = mountFigureControls(viewer, () => {
    const entry = manifest.motions.find(m => m.id === activeMotionId);
    if (!entry) return;
    comparison.close();
    anatomy.hide();
    if (isStudioMode) void selectMotion(entry, { studioMode: false, onLoaded: figure.open });
    else figure.open();
  }, () => {
    learn.close();
    discovery.showFeatures();
  });

  // A drag or pinch should only move the camera.
  let tap: PointerEvent | null = null;
  function moved(event: MouseEvent) {
    return !tap || Math.hypot(tap.clientX - event.clientX, tap.clientY - event.clientY) > 5;
  }
  panes.addEventListener("pointerdown", event => {
    tap = event.isPrimary && event.button === 0 ? event : null;
  });
  panes.addEventListener("pointermove", event => {
    if (moved(event)) tap = null;
  });
  // Opening on pointerup lets the same click dismiss the mobile dialog.
  panes.addEventListener("click", event => {
    if (moved(event) || reviews?.batch) return;
    tap = null;
    if (anatomy.pick(event.clientX, event.clientY)) return;
    const muscle = viewer.pickMuscle(event.clientX, event.clientY);
    if (muscle) discovery.showMuscle(muscle);
  });

  const muscleRows = new Map<string, HTMLButtonElement>();
  const muscleItems = new Map<string, HTMLDivElement>();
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
      const focused = document.activeElement === row;
      if (toggleAuto.checked) setAutoMuscles(false);
      viewer.toggleManualMuscle(mz.id);
      if (focused) (row.isConnected ? row : filterActiveBtn).focus();
    });
    const find = document.createElement("button");
    find.type = "button";
    find.className = "btn find-muscle";
    find.textContent = "Find";
    find.setAttribute("aria-label", "Find exercises for " + mz.label);
    find.onclick = () => discovery.showMuscle(mz);
    const item = document.createElement("div");
    item.className = "muscle-item";
    item.append(row, find);
    muscleItems.set(mz.id, item);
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
    const phases = viewer.getCurrentMotion()?.phases ?? [];
    const hasHighlights = phases.some(p => p.active_muscles.primary.length || p.active_muscles.secondary.length);
    const renderSig = `${primaryMuscles.join(",")}|${secondaryMuscles.join(",")}|${filterMode}|${isAuto ? 1 : 0}|${hasHighlights ? 1 : 0}`;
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
      row.setAttribute("aria-pressed", String(!isAuto && isPrimary));
      const badge = row.querySelector(".muscle-badge");
      if (badge) {
        badge.textContent = isPrimary ? (isAuto ? "Primary" : "Selected") : isSecondary ? "Secondary" : "";
      }
    }

    phaseLegend.hidden = !isAuto;
    manualLegend.hidden = isAuto;
    muscleFilterLabel.textContent = isAuto ? "Highlighted" : "Selected";
    selectMuscleFilter(filterMode === "active" ? filterActiveBtn : filterAllBtn);
    activeCountEl.textContent = String(activeCount);
    btnClearMuscles.hidden = isAuto || activeCount === 0;

    if (filterMode === "all") {
      if (renderedMode !== "all") {
        const frag = document.createDocumentFragment();
        for (const groupName of orderedGroups) {
          const section = allGroupSections.get(groupName);
          if (!section) continue;
          const zones = zonesByGroup.get(groupName) ?? [];
          section.itemsEl.replaceChildren(...zones.map((mz) => muscleItems.get(mz.id)!));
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
          itemsEl.appendChild(muscleItems.get(mz.id)!);
        }

        groupEl.append(headerEl, itemsEl);
        frag.appendChild(groupEl);
      }

      if (frag.childElementCount === 0) {
        const emptyEl = document.createElement("div");
        emptyEl.className = "muscle-empty-hint";
        emptyEl.textContent = isAuto
          ? (hasHighlights ? "No muscles are highlighted in this phase." : "This movement has no muscle highlights.")
            + " Muscles can still be working."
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

  function setAutoMuscles(isAuto: boolean): void {
    toggleAuto.checked = isAuto;
    filterMode = isAuto ? "active" : "all";
    viewer.setAutoMuscleHighlight(isAuto);
    if (isAuto) viewer.clearManualMuscles();
  }

  toggleAuto.addEventListener("change", () => setAutoMuscles(toggleAuto.checked));
  document.getElementById("btn-resume-muscles")!.addEventListener("click", () => {
    setAutoMuscles(true);
    toggleAuto.focus();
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
    const time = scrubber.valueAsNumber;
    if (viewer.isPlaying()) viewer.pause();
    const loop = viewer.getLoopRange();
    if (loop && (time < loop.start || time >= loop.end)) viewer.setLoopRange(null);
    viewer.seek(time);
  });
  function endScrub() {
    scrubbing = false;
  }
  window.addEventListener("pointerup", endScrub);
  window.addEventListener("pointercancel", endScrub);

  // Library state & Studio integration
  let activeMotionId = "";
  let lastManifestMotionId = manifest.motions[0]?.id ?? "";
  let selectMotionSeq = 0;
  let isStudioMode = false;
  let studio: MotionStudio | null = null;
  let studioInitPromise: Promise<MotionStudio> | null = null;

  function renderHeaderSummary(opts: {
    name: string;
    category?: MotionCategory;
    equipment?: string[];
    difficulty?: string;
    dirty?: boolean;
  }): void {
    appEl.classList.add("has-motion");
    activeMotionTitle.textContent = opts.dirty ? `${opts.name} *` : opts.name;
    document.getElementById("drawer-motion")!.textContent = activeMotionTitle.textContent;
    activeMotionDifficulty.hidden = !opts.difficulty;
    activeMotionDifficulty.textContent = opts.difficulty
      ? opts.difficulty[0].toUpperCase() + opts.difficulty.slice(1) : "";
    const cat = opts.category ?? "mobility";
    const badges: HTMLSpanElement[] = [makeBadge(CATEGORY_LABELS[cat] ?? cat, `cat-${cat}`)];
    for (const eq of opts.equipment ?? ["bodyweight"]) {
      badges.push(makeBadge(formatEquipment(eq)));
    }
    activeMotionBadges.replaceChildren(...badges);

    renderPropControls();
  }

  const relatedButtons = ([
    ["btn-easier", "Easier", "Regression"],
    ["btn-harder", "Harder", "Progression"],
    ["btn-swap", "Swap", "Alternative"],
  ] as [string, string, Relation][]).map(([id, label, kind]) => ({
    label, kind, button: document.getElementById(id) as HTMLButtonElement,
  }));

  function renderMovementOptions(motion: MotionEntry): void {
    const focused = document.activeElement;
    btnLearn.hidden = !motion.teaching;
    for (const { label, kind, button } of relatedButtons) {
      const links = discovery.related(motion.id, kind);
      button.hidden = !links.length;
      if (!links.length) continue;
      // Open a single match directly. List several so the learner can compare them.
      const [{ entry, reason }] = links;
      const single = links.length === 1;
      button.textContent = single ? label : `${label} (${links.length})`;
      button.title = single ? `${entry.name}. ${reason}` : `Compare ${links.length} movements`;
      button.setAttribute("aria-label", single ? `${label}: ${entry.name}` : `${label} (${links.length}): compare movements`);
      button.onclick = () => single ? void selectMotion(entry) : discovery.showRelated(motion.id, kind);
    }
    if (focused instanceof HTMLButtonElement && focused.hidden) btnPlay.focus({ preventScroll: true });
    timingNote.hidden = !isHeldEffort(motion);
  }

  // Give the lesson the library's space, then put the library back.
  let libraryWasOpen = false;
  function captureLessonView() {
    const guideTools = document.getElementById("guide-tools")!;
    const hadGuides = !guideTools.hidden;
    const hadAnatomy = !document.getElementById("anatomy-tools")!.hidden ||
      document.querySelector<HTMLButtonElement>("#open-shoulder")!.disabled;
    const restore = viewer.captureCameraRestore();
    return () => {
      // Close tools opened for the lesson, but respect an explicit close of an earlier close-up.
      if (!hadAnatomy) anatomy.hide();
      if (!hadGuides) guides.hide();
      if (!hadGuides || !guideTools.hidden) restore();
    };
  }
  const learn = mountLearn(viewer, { preview: guides.preview, capture: captureLessonView }, open => {
    if (open) libraryWasOpen = !workspaceEl.classList.contains("library-collapsed");
    if (!libraryWasOpen) return;
    workspaceEl.classList.toggle("library-collapsed", open);
    if (!open) revealSelection();
    syncLibraryToggle();
  });

  const bookmarks = mountBookmarks(viewer, showToast, PRESETS);

  btnCopyLink.addEventListener("click", async () => {
    const motion = viewer.getCurrentMotion();
    if (!motion) return;
    const url = shareUrl(location.href, {
      id: motion.id, time: viewer.getFrameState()?.time ?? 0, view: viewer.getCameraView(),
      compare: !!comparison.active, whatIf: comparison.option, pairWith: comparison.pairWith,
      compensation: comparison.active?.compensation?.status,
    });
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied");
    } catch {
      // Clipboard access needs HTTPS and permission.
      history.replaceState(null, "", url);
      showToast("Copy the link from the address bar", "warn");
    }
  });

  interface RenderedPhaseSpan {
    index: number;
    start: number;
    end: number;
    label: string;
    btn: HTMLButtonElement;
  }
  let renderedPhases: RenderedPhaseSpan[] = [];
  const previousPhase = document.getElementById("previous-phase") as HTMLButtonElement;
  const nextPhase = document.getElementById("next-phase") as HTMLButtonElement;
  previousPhase.onclick = () => renderedPhases[findPhaseIndexAt(viewer.getFrameState()?.time ?? 0) - 1]?.btn.click();
  nextPhase.onclick = () => renderedPhases[findPhaseIndexAt(viewer.getFrameState()?.time ?? 0) + 1]?.btn.click();

  // Scroll only the strip. Moving the entire page would hide the model on phones.
  function revealPhase() {
    const button = phaseMarkersEl.querySelector<HTMLButtonElement>(".active");
    if (!button || phaseMarkersEl.querySelector(":focus-visible")) return;
    const { clientWidth, scrollLeft } = phaseMarkersEl;
    const { offsetLeft, offsetWidth } = button;
    if (offsetLeft < scrollLeft || offsetLeft + offsetWidth > scrollLeft + clientWidth) {
      phaseMarkersEl.scrollLeft = offsetLeft - Math.max(0, (clientWidth - offsetWidth) / 2);
    }
  }
  new ResizeObserver(revealPhase).observe(phaseMarkersEl);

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
    // Like the caption, the end of a phase loop stays with the looped phase.
    const loop = viewer.getLoopRange();
    const loopEnd = loop && t <= loop.end + 1e-4 ? loop.end : Infinity;
    for (let i = 0; i < renderedPhases.length; i++) {
      const { start } = renderedPhases[i];
      if (t >= start - 1e-4 && start < loopEnd - 1e-4) activeIdx = i;
    }
    return activeIdx;
  }

  function loopPhase(phaseIndex: number): void {
    const span = resolvePhaseSpan(phaseIndex);
    if (!span || span.end - span.start < 0.02) return;
    viewer.setLoopRange({ start: span.start, end: span.end, label: span.label });
    viewer.play();
    btnPlay.textContent = "Pause";
    showToast(`Looping ${span.label}`);
  }

  btnLoopPhase.addEventListener("click", () => {
    const t = viewer.getFrameState()?.time ?? 0;
    const curRange = viewer.getLoopRange();
    if (curRange) {
      viewer.setLoopRange(null);
      showToast("Cleared phase loop", "info");
      return;
    }
    loopPhase(findPhaseIndexAt(t));
  });

  function renderPhaseMarkerButtons(phases: Array<{ t: number; label: string; cue?: string }>, duration: number): void {
    // Superimpose the captions in one hidden grid cell. The tallest sets a
    // steady height across playback, even when resizing changes line breaks.
    cueSizing.replaceChildren(...phases.map(phase => {
      const caption = document.createElement("div");
      const title = document.createElement("div");
      title.className = "cue-phase";
      title.textContent = phase.label;
      caption.append(title, phase.cue ?? "");
      return caption;
    }));
    phaseMarkersEl.replaceChildren();
    renderedPhases = [];
    for (const [index, phase] of phases.entries()) {
      // A named phase can span multiple authored poses. Keep its first keyframe
      // as the jump target and use the entire span for looping.
      const previous = renderedPhases.at(-1);
      const end = phases[index + 1]?.t ?? duration;
      if (phase.label && previous?.label === phase.label) {
        previous.end = end;
        continue;
      }
      const span = {
        index,
        start: phase.t,
        end,
        label: phase.label || `Phase ${index + 1}`,
        btn: document.createElement("button"),
      };
      const phaseIndex = renderedPhases.push(span) - 1;
      const button = span.btn;
      button.type = "button";
      button.textContent = span.label;
      button.title = "Jump to phase · Shift+click or double-click to loop";
      button.addEventListener("click", (event) => {
        if (event.shiftKey) {
          loopPhase(phaseIndex);
          return;
        }
        const loop = viewer.getLoopRange();
        if (loop && (span.start < loop.start || span.start >= loop.end)) viewer.setLoopRange(null);
        if (isStudioMode && studio) {
          studio.selectKeyframe(span.index, true);
        } else {
          viewer.pause();
          viewer.seek(span.start);
        }
        btnPlay.textContent = "Play";
      });
      button.addEventListener("dblclick", () => loopPhase(phaseIndex));
      phaseMarkersEl.appendChild(button);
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
                difficulty: draft.difficulty,
                dirty,
              });
              renderPhaseMarkerButtons(
                draft.keyframes.map((kf) => ({ t: kf.t, label: kf.label ?? "", cue: kf.cue })),
                draft.duration_s
              );
              renderLibrary();
            },
            onMotionBaked: (entry: MotionEntry) => {
              viewer.upsertManifestMotion(entry);
              discovery.upsert(entry);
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
      }).catch(error => {
        studioInitPromise = null;
        throw error;
      });
    }
    return studioInitPromise;
  }

  function openFeature(feature: Feature) {
    switch (feature) {
      case "waist":
      case "legs":
      case "fuller":
      case "female":
      case "soft_torso":
        viewer.setFigureBuild(feature);
        figure.open();
        break;
      case "anatomy": void anatomy.show("shoulder"); break;
      case "hip": case "knee": case "ankle": case "spine": void anatomy.show(feature); break;
      case "guides": guides.show(); break;
      case "learn": learn.open(); break;
      case "pair":
      case "variation":
      case "limit":
      case "compensation":
        void comparison.open(feature);
        document.getElementById("btn-compare")!.focus();
        break;
    }
  }

  function createExerciseCard(m: MotionEntry): HTMLDivElement {
    const card = document.createElement("div");
    card.className = "exercise-card";
    card.dataset.motionId = m.id;

    const topRow = document.createElement("div");
    topRow.className = "exercise-card-top";

    const titleEl = document.createElement("button");
    titleEl.type = "button";
    titleEl.className = "exercise-title";
    titleEl.textContent = m.name;

    const cardActions = document.createElement("div");
    cardActions.className = "exercise-card-actions";

    const dirtyDot = document.createElement("span");
    dirtyDot.className = "dirty-dot studio-only";
    dirtyDot.title = "Unsaved edits in Studio draft";
    dirtyDot.setAttribute("aria-hidden", "true");

    const cloneBtn = document.createElement("button");
    cloneBtn.type = "button";
    cloneBtn.className = "btn-clone-card studio-only";
    cloneBtn.textContent = "Clone";
    cloneBtn.setAttribute("aria-label", `Clone ${m.name}`);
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
    const reason = document.createElement("div");
    reason.className = "match-reason";
    card.append(topRow, reason, descEl, badgeRow);
    // Shoulder inspection is shared by every figure.
    const extras = featuresFor(m).filter(key => key !== "anatomy");
    if (extras.length) {
      const summary = document.createElement("div");
      summary.id = `features-${m.id}`;
      summary.className = "exercise-features";
      summary.textContent = extras.map(key => featureLabels[key]).join(" · ");
      titleEl.setAttribute("aria-describedby", summary.id);
      card.append(summary);
    }
    card.addEventListener("click", () => {
      const feature = !reviews?.batch && discovery.selectedFeature();
      if (!feature) return void selectMotion(m);
      void selectMotion(m, { studioMode: false, feature });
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

    const topRow = document.createElement("div");
    topRow.className = "exercise-card-top";

    const titleEl = document.createElement("button");
    titleEl.type = "button";
    if (draft.id === activeMotionId) titleEl.setAttribute("aria-current", "true");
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
      const inspect = discovery.selectedFeature() === "anatomy";
      void runStudioAction(async (s) => {
        if (await s.openCachedDraft(draft.id) && inspect) openFeature("anatomy");
      });
    });
    return card;
  }

  function revealSelection() {
    libraryListEl.querySelector(".exercise-card.active")?.scrollIntoView({ block: "nearest" });
  }

  let lastSelection = "";
  function renderLibrary(): void {
    const reviewLabel = !isStudioMode && reviews ? reviews.filterLabel : "";
    reviewFilterLabel.hidden = !reviewLabel;
    reviewFilterLabel.textContent = reviewLabel;
    const drafts = isStudioMode && studio ? studio.getCustomDrafts() : [];
    const batch = reviews?.batch;
    const result = batch
      ? { matches: batch.entries, custom: [], reasons: new Map<string, string>(), active: false, guide: undefined, browsing: false }
      : discovery.find(drafts, activeMotionId, Boolean(reviewLabel));
    // In View, an untouched library opens on the guided start. Studio, a review batch and a review filter keep the list.
    const guided = !isStudioMode && !batch && !reviewLabel;
    const home = guided && !result.active;
    clearFilters.hidden = !(result.active || reviewLabel) || isStudioMode && result.browsing;
    clearFilters.textContent = result.browsing && !reviewLabel ? "Back to start" : "Clear all";
    const current = viewer.getCurrentMotion();
    if (current && !movementOptions.hidden) renderMovementOptions(current);
    const matches = isStudioMode || !reviews || batch ? result.matches : reviews.library(result.matches);
    const customMatches = result.custom;
    const count = matches.length + customMatches.length;
    const total = manifest.motions.filter(m => !isPrototype(m)).length + drafts.length;
    libraryCountEl.textContent = batch || count === total ? String(count) : `${count}/${total}`;

    document.getElementById("show-matches")!.textContent = count === 1 ? "Show 1 exercise" : `Show ${count} exercises`;
    const focus = document.activeElement;
    const focusKey = focus instanceof HTMLElement && libraryListEl.contains(focus) ? focus.dataset.key : undefined;
    const scrollTop = libraryListEl.scrollTop;
    const frag = document.createDocumentFragment();
    if (result.guide) frag.append(result.guide);
    for (const custom of customMatches) {
      frag.appendChild(makeCustomDraftCard(custom));
    }

    if (!count && !result.guide) {
      const empty = document.createElement("div");
      empty.className = "muscle-empty-hint";
      empty.textContent = "No movements match the current filters.";
      frag.append(empty);
    }

    if (home) frag.append(discovery.start(entry => void selectMotion(entry)));
    // A short list needs no more choices.
    const narrow = guided && !home && count > 8 ? discovery.narrowing(count) : null;
    if (narrow) frag.append(narrow);

    for (const m of home ? [] : matches) {
      const card = exerciseCards.get(m.id)!;
      card.classList.toggle("active", m.id === activeMotionId);
      card.querySelector(".match-reason")!.textContent = result.reasons.get(m.id) ?? "";
      card.querySelector(".exercise-title")!.setAttribute("aria-current", String(m.id === activeMotionId));
      card.classList.toggle("dirty", Boolean(studio?.isDirty(m.id)));
      if (reviews && !isStudioMode) card.querySelector(".review-badge")!.textContent = reviews.badge(m.id);
      frag.appendChild(card);
    }
    libraryListEl.replaceChildren(frag);
    libraryListEl.scrollTop = scrollTop;
    if (focus instanceof HTMLElement && libraryListEl.contains(focus)) focus.focus({ preventScroll: true });
    else if (focusKey) {
      // The start and the next choices are rebuilt each time. Keep the keyboard where it was.
      [...libraryListEl.querySelectorAll<HTMLElement>("[data-key]")].find(node => node.dataset.key === focusKey)
        ?.focus({ preventScroll: true });
    }
    if (activeMotionId !== lastSelection) {
      lastSelection = activeMotionId;
      revealSelection();
    }
  }

  function applyFilters() {
    libraryListEl.scrollTop = 0;
    renderLibrary();
  }

  clearFilters.addEventListener("click", () => {
    discovery.clear();
    if (!isStudioMode && reviews?.filterLabel) reviews.clearFilter();
    applyFilters();
    librarySearch.focus();
  });

  function showWorkspace(studioMode: boolean): void {
    if (isStudioMode === studioMode) return;
    isStudioMode = studioMode;
    // A Studio draft stays loaded until its baked clip replaces it.
    movementOptions.hidden = studioMode || viewer.isDraftMode();
    studio?.setActive(studioMode);
    if (studioMode) {
      comparison.close();
      reviews?.endBatch();
      reviews?.setMotion(null);
      viewer.pause();
    }
    appEl.classList.toggle("studio-mode", studioMode);
    workspaceEl.classList.toggle("studio-mode", studioMode);
    applyStudioSidebarWidth();
    selectMode(studioMode ? modeStudioBtn : modeViewBtn);
  }

  // A failed switch must not expose a baked clip as an editable draft or vice versa.
  function restoreLoadedWorkspace(): void {
    if (isStudioMode === viewer.isDraftMode()) return;
    showWorkspace(viewer.isDraftMode());
    if (!isStudioMode) reviews?.setMotion(viewer.getCurrentMotion());
    renderLibrary();
  }

  // Keep the previous model, title and review draft together until its replacement is ready.
  async function selectMotion(entry: MotionEntry, { studioMode = isStudioMode, preserveCamera = false, moment, feature, onLoaded, remember = true }: {
    studioMode?: boolean; preserveCamera?: boolean; moment?: SharedMoment; feature?: Feature; onLoaded?: () => void;
    /** False for the clip shown before the person has picked one. */
    remember?: boolean;
  } = {}): Promise<void> {
    learn.close(studioMode ? "stay" : "switch");
    comparison.close();
    closeLibraryDrawer();
    const seq = ++selectMotionSeq;
    const stale = () => seq !== selectMotionSeq;
    showWorkspace(studioMode);
    bookmarks.button.disabled = true;
    reviews?.setLoading(true);
    showLoadStatus(`Loading ${entry.name}…`);
    try {
      if (studioMode) {
        const s = await ensureStudio();
        if (stale()) return;
        const opened = await s.openManifestEntry(entry, {
          preserveCamera,
          initialTime: preserveCamera ? viewer.getFrameState()?.time : 0,
        });
        if (stale()) return;
        if (!opened) throw new Error("Draft unavailable");
        lastManifestMotionId = entry.id;
        viewer.pause();
      } else {
        const loaded = await viewer.loadMotion(entry.id, { preserveCamera, isCanceled: stale });
        if (stale()) return;
        if (feature) {
          guides.hide();
          anatomy.hide();
        }
        lastManifestMotionId = activeMotionId = loaded.id;
        if (remember) discovery.opened(loaded.id);
        scrubber.max = String(loaded.duration_s);
        renderHeaderSummary(loaded);
        renderPhaseMarkerButtons(loaded.phases, loaded.duration_s);
        movementOptions.hidden = false;
        bookmarks.loaded(loaded);
        if (moment) {
          viewer.pause();
          viewer.seek(moment.time);
          if (moment.view) viewer.restoreCameraView(moment.view, true);
        }
        comparison.loaded(loaded.id, moment);
        learn.motionLoaded();
        onLoaded?.();
        if (reviews) reviews.setMotion(loaded);
        else renderLibrary();
      }
      if (viewer.getCurrentMotion()?.tags?.includes("examiner")) setPlaybackSpeed(1);
      if (!toggleAuto.checked) setAutoMuscles(true);
      showLoadStatus();
      if (feature) openFeature(feature);
    } catch {
      if (stale()) return;
      restoreLoadedWorkspace();
      if (!viewer.getCurrentMotion()) {
        activeMotionTitle.textContent = "No exercise loaded";
        cuePhase.textContent = "";
      }
      showLoadStatus(`Could not load ${entry.name}.`, () => void selectMotion(entry, { studioMode, preserveCamera, moment, feature, onLoaded, remember }));
    } finally {
      if (!stale()) {
        bookmarks.button.disabled = false;
        reviews?.setLoading(false);
      }
    }
  }

  async function runStudioAction(action: (s: MotionStudio) => Promise<void>): Promise<void> {
    learn.close("stay");
    closeLibraryDrawer();
    showLoadStatus();
    const seq = ++selectMotionSeq;
    showWorkspace(true);
    bookmarks.button.disabled = false;
    reviews?.setLoading(false);
    try {
      const s = await ensureStudio();
      if (seq !== selectMotionSeq) return;
      await action(s);
    } catch {
      if (seq !== selectMotionSeq) return;
      restoreLoadedWorkspace();
      showLoadStatus("Could not open the draft.", () => void runStudioAction(action));
    }
  }

  function setWorkspaceMode(studioMode: boolean): void {
    if (studioMode === isStudioMode) return;
    const entry = manifest.motions.find(m => m.id === activeMotionId)
      ?? manifest.motions.find(m => m.id === lastManifestMotionId)
      ?? manifest.motions[0];
    if (entry) void selectMotion(entry, { studioMode, preserveCamera: true });
  }

  modeViewBtn.addEventListener("click", () => {
    reviews?.endBatch();
    setWorkspaceMode(false);
  });
  modeStudioBtn.addEventListener("click", () => setWorkspaceMode(true));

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
    if (ev.defaultPrevented || ev.isComposing || ev.altKey) return;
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
    if (ev.key === "Escape" && document.querySelector(":popover-open")) return;
    if (ev.key === "Escape" && !shortcutsPopover.hidden) {
      ev.preventDefault();
      toggleShortcutsPopover(false);
      btnShortcuts.focus();
      return;
    }
    if (ev.key === "Escape" && learn.isOpen && ev.target instanceof HTMLElement && !ev.target.closest("input:not([type=checkbox]), textarea, dialog")) {
      ev.preventDefault();
      learn.close();
      return;
    }
    if (mod || !singleKeyShortcuts.checked || !(ev.target instanceof HTMLElement)) return;
    const inProps = propOptions.contains(ev.target);
    if (!inProps && (ev.target.isContentEditable || ev.target.closest("input, textarea, select, dialog"))) return;
    if (!viewer.getCurrentMotion() && ev.key !== "?") return;
    // These would play or step past the end of the current step.
    if (learn.isOpen && ["ArrowLeft", "ArrowRight", ",", ".", "l", "L"].includes(ev.key)) return;
    // Paired stills have no playback to control.
    if (comparison.active?.still && ["ArrowLeft", "ArrowRight", ",", ".", "l", "L", " "].includes(ev.key)) return;
    if (ev.key.toLowerCase() === "p" && !btnToggleProps.hidden) {
      ev.preventDefault();
      if (!ev.repeat) toggleAllProps();
      return;
    }
    if (inProps) return;
    if (ev.key === " " && !ev.target.closest("button, a, summary, [role='button']")) {
      ev.preventDefault();
      if (learn.isOpen) return learn.togglePlay();
      const playing = viewer.togglePlay();
      btnPlay.textContent = playing ? "Pause" : "Play";
      return;
    }
    if (reviews && !isStudioMode && ev.key.toLowerCase() === "c" && !ev.repeat) {
      ev.preventDefault();
      toggleShortcutsPopover(false);
      reviews.begin();
      return;
    }
    if (!ev.repeat && !ev.shiftKey && reviews?.batch && reviews.shortcut(ev.key.toLowerCase())) {
      ev.preventDefault();
      toggleShortcutsPopover(false);
      return;
    }
    if (ev.key === "?") {
      ev.preventDefault();
      toggleShortcutsPopover();
      return;
    }
    if (["ArrowLeft", "ArrowRight", ",", "."].includes(ev.key)) {
      ev.preventDefault();
      viewer.stepFrame(ev.key === "ArrowLeft" || ev.key === "," ? -1 : 1);
      btnPlay.textContent = "Play";
      return;
    }
    if (ev.key.toLowerCase() === "l") {
      ev.preventDefault();
      btnLoopPhase.click();
      return;
    }
    if (/^[1-6]$/.test(ev.key) && !ev.shiftKey) {
      ev.preventDefault();
      pickView(PRESETS[Number(ev.key) - 1].id);
      return;
    }
    if (isStudioMode && studio && (ev.key === "[" || ev.key === "]")) {
      ev.preventDefault();
      studio.stepKeyframe(ev.key === "[" ? -1 : 1);
      btnPlay.textContent = "Play";
    }
  });

  const reviewsEnabled = import.meta.env.DEV
    ? ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
    : import.meta.env.VITE_SHARED_REVIEWS === "1";
  const reviews = reviewsEnabled
    ? mountReviews(viewer, renderLibrary, selectMotion, () => {
      learn.close("stay");
      openDrawer(detailsPanel);
    })
    : null;
  renderLibrary();

  // Live HUD updates
  viewer.onFrame((state) => {
    anatomy.ready();
    if (state.examiner) {
      if (examiner.hidden) examiner.hidden = false;
      const { elapsed, duration, cue } = state.examiner;
      // Truncate so the last tenth cannot display the cutoff early.
      const seconds = Math.floor(elapsed * 10 + 1e-9) / 10;
      // The walk ends on sitting. The other illustrations have fixed intervals.
      const display = viewer.getCurrentMotion()?.tags?.includes("tug")
        ? `${seconds.toFixed(1)} s` : `${seconds.toFixed(1)} / ${duration} s`;
      if (watchTime.textContent !== display) {
        watchTime.textContent = display;
        watchHand.setAttribute("transform", `rotate(${seconds * 6} 12 14)`);
      }
      if (examinerCue.textContent !== cue) examinerCue.textContent = cue;
    } else if (!examiner.hidden) {
      examiner.hidden = true;
    }
    if (!scrubbing) {
      scrubber.value = state.time.toFixed(3);
    }
    timeReadout.textContent = `${state.time.toFixed(2)}s / ${state.duration.toFixed(2)}s`;
    const pair = comparison.active;
    let phase = state.phaseLabel;
    if (pair?.compensation) phase += " · Draft · " + pair.right;
    else if (pair && !pair.clip) phase += " · Illustrated variation";
    if (pair?.still) phase = "Paired stills";
    else if (pair?.limit) phase = "Hypothetical · A " + phase;
    else if (pair?.clip && state.comparison) phase = `A · ${phase}  /  B · ${state.comparison.phaseLabel}`;
    if (pair?.profile && state.comparison && toggleAuto.checked &&
        (state.primaryMuscles.length || state.secondaryMuscles.length)) {
      phase += " · Muscle colors follow A";
    }
    const cue = pair?.cue ?? state.cue;
    if (cuePhase.textContent !== phase || cueText.textContent !== cue) {
      cuePhase.textContent = phase;
      cueText.textContent = cue;
      cueCard.scrollTop = 0;
    }
    const playLabel = state.playing ? "Pause" : "Play";
    if (btnPlay.textContent !== playLabel) btnPlay.textContent = playLabel;

    const lr = state.loopRange ?? null;
    const dur = Math.max(0.01, state.duration);
    if (lr) {
      loopRangeBar.style.left = `${(lr.start / dur) * 100}%`;
      loopRangeBar.style.width = `${Math.max(1.5, ((lr.end - lr.start) / dur) * 100)}%`;
    }
    if (btnLoopPhase.getAttribute("aria-pressed") !== String(!!lr)) {
      loopRangeBar.hidden = !lr;
      btnLoopPhase.classList.toggle("active", !!lr);
      btnLoopPhase.setAttribute("aria-pressed", String(!!lr));
      btnLoopPhase.textContent = lr ? "Looping" : "Loop Phase";
    }

    const activePhaseIdx = findPhaseIndexAt(state.time);
    for (let i = 0; i < renderedPhases.length; i++) {
      const rp = renderedPhases[i];
      const active = i === activePhaseIdx;
      if (rp.btn.classList.contains("active") !== active) {
        rp.btn.classList.toggle("active", active);
        if (active) {
          previousPhase.disabled = i === 0;
          nextPhase.disabled = i === renderedPhases.length - 1;
          rp.btn.setAttribute("aria-current", "step");
          revealPhase();
        } else {
          rp.btn.removeAttribute("aria-current");
        }
      }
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
    const moment = readShare(location.search);
    const shared = moment && manifest.motions.find(m => m.id === moment.id);
    if (moment && !shared) showToast("That movement is not in this library", "warn");
    await selectMotion(shared || manifest.motions[0], { moment: shared && moment ? moment : undefined, remember: Boolean(shared) });
  }
  // Quietly prefetch rig-schema.json so Studio toggle is instant
  void viewer.loadRigSchema().catch(() => undefined);
}

void init();
