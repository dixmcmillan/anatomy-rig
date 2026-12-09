import "./style.css";
import { CameraPreset, MotionEntry, MotionManifest, MovementViewer, MuscleZoneSpec } from "./viewer";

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

async function init(): Promise<void> {
  const host = document.getElementById("canvas-host")!;
  const motionPicker = document.getElementById("motion-picker")!;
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

  const viewer = new MovementViewer(host);
  let manifest: MotionManifest;
  try {
    manifest = await viewer.loadManifest("/assets/motions/manifest.json", "/assets");
  } catch (err) {
    cuePhase.textContent = "Assets not built yet";
    cueText.textContent = `Run "make build" from the repository root first. (${String(err)})`;
    return;
  }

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

  async function selectMotion(entry: MotionEntry): Promise<void> {
    motionPicker.querySelectorAll(".btn").forEach((b) => {
      b.classList.toggle("active", (b as HTMLButtonElement).dataset.motionId === entry.id);
    });
    const loaded = await viewer.loadMotion(entry.id);
    scrubber.max = String(loaded.duration_s);

    // Highlight first recommended camera preset button
    const defaultPreset = loaded.recommended_views[0] ?? "three_quarter";
    cameraPresetsEl.querySelectorAll(".btn").forEach((b) => {
      b.classList.toggle("active", (b as HTMLButtonElement).dataset.preset === defaultPreset);
    });

    // Phase quick-jump markers
    phaseMarkersEl.innerHTML = "";
    for (const ph of loaded.phases) {
      if (!ph.label) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = ph.label;
      b.addEventListener("click", () => {
        viewer.pause();
        btnPlay.textContent = "Play";
        viewer.seek(ph.t);
      });
      phaseMarkersEl.appendChild(b);
    }
  }

  // Render motion picker buttons
  for (const m of manifest.motions) {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.type = "button";
    btn.textContent = m.name;
    btn.dataset.motionId = m.id;
    btn.addEventListener("click", () => void selectMotion(m));
    motionPicker.appendChild(btn);
  }

  // Live HUD updates
  viewer.onFrame((state) => {
    if (!scrubbing) {
      scrubber.value = state.time.toFixed(3);
    }
    timeReadout.textContent = `${state.time.toFixed(2)}s / ${state.duration.toFixed(2)}s`;
    cuePhase.textContent = state.phaseLabel;
    cueText.textContent = state.cue;

    renderMuscleList(state.primaryMuscles, state.secondaryMuscles);
  });

  if (manifest.motions.length > 0) {
    await selectMotion(manifest.motions[0]);
  }
}

void init();
