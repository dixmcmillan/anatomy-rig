import { motionGuideFor } from "./motion-guides";
import type { MovementViewer } from "./viewer";

export function mountGuideControls(viewer: MovementViewer) {
  const open = document.getElementById("open-guides")!;
  const tools = document.getElementById("guide-tools")!;
  const close = document.getElementById("close-guides")!;
  const path = document.getElementById("guide-path")!;
  const steady = document.getElementById("guide-steady")!;
  const cue = document.getElementById("guide-cue")!;
  const start = document.getElementById("guide-start")!;
  const frame = document.getElementById("frame-guides")!;
  const active = (button: HTMLElement) => button.getAttribute("aria-pressed") === "true";
  let priorView: ReturnType<MovementViewer["getCameraView"]> | null = null;

  function clearFocus() {
    priorView = null;
    frame.setAttribute("aria-pressed", "false");
  }

  frame.onclick = () => {
    if (priorView) {
      viewer.restoreCameraView(priorView);
      clearFocus();
    } else {
      priorView = viewer.getCameraView();
      viewer.frameMotionGuides();
      frame.setAttribute("aria-pressed", "true");
    }
  };

  function update() {
    viewer.setMotionGuides({ path: active(path), steady: active(steady), start: active(start) });
  }

  function show() {
    if (![path, steady, start].some(active)) path.setAttribute("aria-pressed", "true");
    update();
    tools.hidden = false;
    open.hidden = true;
    path.focus();
  }
  function hide() {
    if (tools.hidden) return;
    if (priorView) viewer.restoreCameraView(priorView);
    clearFocus();
    viewer.setMotionGuides(null);
    tools.hidden = true;
    open.hidden = false;
  }
  open.onclick = show;
  close.onclick = () => { hide(); open.focus(); };
  for (const button of [path, steady, start]) {
    button.onclick = () => {
      button.setAttribute("aria-pressed", String(!active(button)));
      update();
    };
  }

  let previous: string | undefined;
  viewer.onFrame(state => {
    const id = viewer.getCurrentMotion()?.id;
    if (priorView && (previous !== id || viewer.getCameraView().preset)) clearFocus();
    if (!id) return;
    const guide = motionGuideFor(id);
    const detail = guide?.cue?.(state.phaseLabel);
    const text = detail ? "Illustration · " + detail : "";
    if (cue.textContent !== text) {
      cue.textContent = text;
      cue.hidden = !text;
    }
    if (previous === id) return;
    previous = id;
    if (guide) {
      path.textContent = guide.path;
      steady.textContent = guide.steady;
    } else {
      tools.hidden = true;
    }
    open.hidden = !guide || !tools.hidden;
  });
  return { show, hide };
}
