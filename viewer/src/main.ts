import "./style.css";
import { CameraPreset, MotionEntry, MotionManifest, MovementViewer } from "./viewer";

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

  // Render muscle list
  const muscleRows = new Map<string, HTMLButtonElement>();
  for (const mz of manifest.muscle_zones) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "muscle-row";
    row.innerHTML = `<span>${mz.label}</span><span class="muscle-badge"></span>`;
    row.addEventListener("click", () => {
      if (toggleAuto.checked) {
        toggleAuto.checked = false;
        viewer.setAutoMuscleHighlight(false);
      }
      viewer.toggleManualMuscle(mz.id);
    });
    muscleListEl.appendChild(row);
    muscleRows.set(mz.id, row);
  }

  toggleAuto.addEventListener("change", () => {
    viewer.setAutoMuscleHighlight(toggleAuto.checked);
  });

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
  let lastMuscleSig = "";
  viewer.onFrame((state) => {
    if (!scrubbing) {
      scrubber.value = state.time.toFixed(3);
    }
    timeReadout.textContent = `${state.time.toFixed(2)}s / ${state.duration.toFixed(2)}s`;
    cuePhase.textContent = state.phaseLabel;
    cueText.textContent = state.cue;

    const sig = `${state.primaryMuscles.join(",")}|${state.secondaryMuscles.join(",")}`;
    if (sig !== lastMuscleSig) {
      lastMuscleSig = sig;
      const pSet = new Set(state.primaryMuscles);
      const sSet = new Set(state.secondaryMuscles);
      for (const [id, row] of muscleRows.entries()) {
        row.classList.toggle("primary", pSet.has(id));
        row.classList.toggle("secondary", !pSet.has(id) && sSet.has(id));
        const badge = row.querySelector(".muscle-badge")!;
        badge.textContent = pSet.has(id) ? "Primary" : sSet.has(id) ? "Secondary" : "";
      }
    }
  });

  if (manifest.motions.length > 0) {
    await selectMotion(manifest.motions[0]);
  }
}

void init();
