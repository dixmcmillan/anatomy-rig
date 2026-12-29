import { comparisonFor, trunkVariation, type Comparison } from "./comparisons";
import type { MovementViewer } from "./viewer";

export function mountComparisonControls(viewer: MovementViewer, warn: (message: string) => void, refreshProps: () => void) {
  const toggle = document.getElementById("btn-compare")!;
  const jump = document.querySelector<HTMLButtonElement>("#compare-jump")!;
  const lines = document.getElementById("compare-lines")!;
  const labels = document.getElementById("compare-labels")!;
  const left = document.getElementById("compare-left")!;
  const right = document.getElementById("compare-right")!;
  const host = document.getElementById("comparison-host")!;
  let active: Comparison | undefined;
  let request = 0;

  function updateLines() {
    const show = lines.getAttribute("aria-pressed") === "true";
    viewer.setComparisonLines(!show ? [] : active?.profile ? active.profile.lines : active?.clip
      ? [["forearm_R", "hand_R"]]
      : [["pelvis", "spine_thoracic_upper"], ["upper_arm_R", "forearm_R"]]);
  }

  function close() {
    if (!active) return;
    ++request;
    toggle.textContent = active.limit ? "What if?" : "Compare";
    active = undefined;
    viewer.clearComparison();
    refreshProps();
    labels.hidden = host.hidden = jump.hidden = lines.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.removeAttribute("aria-label");
  }

  async function open(keepView = false) {
    const motion = viewer.getCurrentMotion();
    const pair = motion && comparisonFor(motion.id);
    if (!pair || viewer.isDraftMode()) return;
    const seq = ++request;
    active = pair;
    toggle.textContent = "Close";
    toggle.setAttribute("aria-label", "Close comparison");
    toggle.setAttribute("aria-expanded", "true");
    left.textContent = pair.left;
    right.textContent = "Loading…";
    labels.hidden = host.hidden = false;
    try {
      const second = pair.clip;
      if (second) {
        await viewer.compareWith(host, second, pair.timeAt);
      } else {
        const response = await fetch(`/assets/motions-source/${motion.id}.json`);
        if (!response.ok) throw new Error("Missing motion source");
        const source = await response.json();
        if (seq !== request) return;
        await viewer.compareWith(host, trunkVariation(source));
      }
      if (seq !== request) return;
      if (pair.profile && !keepView) viewer.setCameraPreset("side_right", true);
      refreshProps();
      right.textContent = pair.right;
      jump.textContent = pair.jump;
      jump.hidden = lines.hidden = false;
      updateLines();
    } catch {
      if (seq !== request) return;
      close();
      warn("Could not load the comparison. Try Compare again.");
    }
  }

  toggle.onclick = () => active ? close() : void open();
  lines.onclick = () => {
    lines.setAttribute("aria-pressed", String(lines.getAttribute("aria-pressed") !== "true"));
    updateLines();
  };
  jump.onclick = () => {
    if (!active) return;
    const loop = viewer.getLoopRange();
    if (loop && (active.moment < loop.start || active.moment >= loop.end)) viewer.setLoopRange(null);
    viewer.pause();
    viewer.seek(active.moment);
    if (active.profile) {
      if (active.profile.focus) viewer.frameComparison("side_right", active.profile.focus);
      else viewer.setCameraPreset("side_right", true);
      return;
    }
    viewer.frameComparison("side_right", [
      active.clip ? "spine_thoracic_mid" : "pelvis", "upper_arm_R", "forearm_R", "middle_03_R",
    ]);
  };

  return {
    get active() { return active; },
    close,
    loaded(id: string, compare = false, keepView = false) {
      close();
      const pair = comparisonFor(id);
      toggle.hidden = !pair;
      toggle.textContent = pair?.limit ? "What if?" : "Compare";
      if (compare && !toggle.hidden) void open(keepView);
    },
  };
}
