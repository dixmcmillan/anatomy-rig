import { motionGuideFor } from "./motion-guides";
import type { MovementViewer } from "./viewer";

export function mountGuideControls(viewer: MovementViewer) {
  const open = document.getElementById("open-guides")!;
  const tools = document.getElementById("guide-tools")!;
  const close = document.getElementById("close-guides")!;
  const path = document.getElementById("guide-path")!;
  const steady = document.getElementById("guide-steady")!;
  const resistance = document.getElementById("guide-resistance")!;
  const support = document.getElementById("guide-support")!;
  const cue = document.getElementById("guide-cue")!;
  const start = document.getElementById("guide-start")!;
  const fade = document.querySelector<HTMLButtonElement>("#guide-fade")!;
  const tracking = document.getElementById("guide-tracking")!;
  const landmark = document.querySelector<HTMLSelectElement>("#guide-landmark")!;
  const coordinates = document.querySelector<HTMLSelectElement>("#guide-frame")!;
  const frame = document.getElementById("frame-guides")!;
  const active = (button: HTMLElement) => button.getAttribute("aria-pressed") === "true";
  let previous: string | undefined;
  let originalView: ReturnType<MovementViewer["getCameraView"]> | null = null;
  let priorView: ReturnType<MovementViewer["getCameraView"]> | null = null;
  let previewing = false;

  function clearFocus() {
    priorView = null;
    frame.setAttribute("aria-pressed", "false");
  }

  function focus() {
    priorView = viewer.getCameraView();
    // The default three-quarter view looks through the supporting arm.
    if (previous === "single-arm-dumbbell-row" && priorView.preset === "three_quarter") {
      viewer.setCameraPreset("side_right", true);
    }
    viewer.frameMotionGuides();
    frame.setAttribute("aria-pressed", "true");
  }
  frame.onclick = () => {
    if (!priorView) return focus();
    viewer.restoreCameraView(priorView, true);
    clearFocus();
  };
  new ResizeObserver(() => {
    if ((previewing || priorView) && !viewer.getCameraView().preset) viewer.frameMotionGuides();
  }).observe(document.getElementById("canvas-host")!);

  function update(refit = false) {
    fade.disabled = !active(path);
    viewer.setMotionGuides({
      path: active(path), steady: active(steady), start: active(start), fade: active(fade),
      resistance: active(resistance), support: active(support),
      landmark: landmark.value, frame: coordinates.value === "chest" ? "chest" : "room",
    });
    if (refit && priorView) viewer.frameMotionGuides();
  }
  landmark.onchange = coordinates.onchange = event => {
    path.setAttribute("aria-pressed", "true");
    update(event.target === landmark);
  };

  function show() {
    originalView = viewer.getCameraView();
    if (![path, steady, start, resistance, support].some(active)) (path.hidden ? steady : path).setAttribute("aria-pressed", "true");
    update();
    tools.hidden = false;
    open.hidden = true;
    // In profile the two kneeling contacts project onto one another.
    if (previous === "loaded-bird-dog" && originalView.preset === "side_right") {
      viewer.setCameraPreset("three_quarter", true);
    }
    if (!coordinates.hidden && originalView.preset) focus();
    (!tracking.hidden ? landmark : path.hidden ? steady : path).focus();
  }
  function hide() {
    if (tools.hidden) return;
    if (originalView) viewer.restoreCameraView(originalView, true);
    originalView = null;
    clearFocus();
    viewer.setMotionGuides(null);
    tools.hidden = true;
    open.hidden = false;
  }

  // Borrow the guide layers for one Learn step without changing the manual controls.
  function preview(point: string) {
    const motion = viewer.getCurrentMotion();
    const view = viewer.getCameraView();
    previewing = true;
    viewer.setMotionGuides({ path: true, steady: true, start: false, landmark: point, frame: "chest" });
    viewer.setCameraPreset("back", true);
    viewer.frameMotionGuides();
    return (keepCamera = false) => {
      previewing = false;
      if (viewer.getCurrentMotion() !== motion) return;
      if (tools.hidden) viewer.setMotionGuides(null);
      else update();
      if (keepCamera) clearFocus(); // A resize on exit would refit the old manual guide.
      else viewer.restoreCameraView(view, true);
    };
  }
  open.onclick = show;
  close.onclick = () => { hide(); open.focus(); };
  for (const button of [path, steady, resistance, support, start, fade]) {
    button.onclick = () => {
      button.setAttribute("aria-pressed", String(!active(button)));
      update(button === steady || button === resistance || button === support);
    };
  }

  viewer.onFrame(state => {
    const id = viewer.getCurrentMotion()?.id;
    if (!previewing && priorView && (previous !== id || viewer.getCameraView().preset)) clearFocus();
    if (!id) return;
    const guide = motionGuideFor(id);
    const detail = !guide?.resistance && guide?.cue?.(state.phaseLabel);
    const text = state.guideCue ?? (detail ? "Illustration · " + detail : guide?.question?.(state.phaseLabel) ?? "");
    if (cue.textContent !== text) {
      cue.textContent = text;
      cue.hidden = !text;
    }
    if (previous === id) return;
    previous = id;
    // The viewer drops the previous guide when the movement changes.
    // Keep the new movement's own camera, including a shared view.
    originalView = null;
    tools.hidden = true;
    open.hidden = !guide;
    if (guide) {
      tracking.hidden = !guide.alternatives;
      landmark.replaceChildren(...[guide, ...(guide.alternatives ?? [])].map(p => new Option(p.path ?? "", p.moving)));
      coordinates.hidden = !guide.chestFrame;
      coordinates.value = guide.chestFrame ? "chest" : "room";
      path.hidden = fade.hidden = !guide.path;
      path.textContent = guide.alternatives ? "Path" : guide.path ?? "";
      steady.hidden = !guide.steady;
      steady.textContent = guide.steady ?? "";
      resistance.hidden = !guide.resistance;
      resistance.classList.toggle("band", guide.resistance === "band");
      resistance.textContent = guide.resistance === "band" ? "Band pull" : "Gravity";
      support.hidden = !guide.support;
      for (const button of [path, steady, resistance, support, start, fade]) {
        button.setAttribute("aria-pressed", String(!button.hidden && button !== start && button !== fade));
      }
    }
  });
  return { show, hide, preview };
}
