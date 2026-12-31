import { comparisonFor, trunkVariation, type Comparison } from "./comparisons";
import { kneeLimit, kneeLimitedHinge, readHinge, solveReach, stopFraction, TAP_M, type HingeReading } from "./knee-limit";
import type { MotionDocument } from "./solver";
import { stopSooner } from "./travel-limits";
import type { MovementViewer } from "./viewer";

const reachCue = "Suppose B holds its knees at the limit and still looks for the wall. Watch the knees against the ankles. This is one possible way, not a prediction.";

function describe({ gapM, kneeDeg, kneeAheadM }: HingeReading) {
  const mm = Math.round(Math.abs(kneeAheadM) * 1000);
  return [
    `Knee ${Math.round(kneeDeg)}°`,
    mm ? `${mm} mm ${kneeAheadM > 0 ? "ahead of" : "behind"} ankle` : "over ankle",
    gapM < TAP_M ? "hips at wall" : `hips ${Math.round(gapM * 1000)} mm short`,
  ].join(" · ");
}

export function mountComparisonControls(viewer: MovementViewer, warn: (message: string) => void, refreshProps: () => void) {
  const toggle = document.getElementById("btn-compare")!;
  const jump = document.querySelector<HTMLButtonElement>("#compare-jump")!;
  const lines = document.getElementById("compare-lines")!;
  const labels = document.getElementById("compare-labels")!;
  const left = document.getElementById("compare-left")!;
  const right = document.getElementById("compare-right")!;
  const host = document.getElementById("comparison-host")!;
  const tools = document.getElementById("whatif-tools")!;
  const reach = document.getElementById("whatif-reach")!;
  const slider = document.querySelector<HTMLInputElement>("#whatif-limit")!;
  const sliderValue = document.getElementById("whatif-limit-value")!;
  const noteBox = document.getElementById("compare-notes")!;
  const notes = [...noteBox.children];
  let active: Comparison | undefined;
  let request = 0;
  // The adjustable knee limit. B either stops there or looks for another way to the wall.
  let source: MotionDocument | undefined;
  let reaching = false;
  let limit = kneeLimit.initial;
  let measuredAt = -1;
  let stopCue = "";
  Object.assign(slider, { min: kneeLimit.min, max: kneeLimit.max });

  function applyLimit() {
    if (!active?.explore || !source) return;
    const { arrival, departure, reset } = active.explore;
    const motion = source;
    slider.value = String(limit);
    sliderValue.textContent = limit + "°";
    reach.setAttribute("aria-pressed", String(reaching));
    right.textContent = reaching ? "Another way" : active.right;
    active.cue = reaching ? reachCue : stopCue;
    measuredAt = -1;
    if (reaching) {
      // The viewer searches for the hip bend that still taps the wall at the start of the hold.
      const { hip } = solveReach(
        bend => viewer.probeComparison(kneeLimitedHinge(motion, limit, bend), arrival, figure => readHinge(figure, motion).gapM) ?? 0,
        motion.keyframes[1].dofs.hip_flexion_R,
      );
      viewer.updateComparison(kneeLimitedHinge(motion, limit, hip));
    } else {
      viewer.updateComparison(motion, stopSooner(arrival, departure, reset, stopFraction(motion, limit)));
    }
  }

  // A change made away from the hold would otherwise show nothing.
  function choose(change: () => void) {
    change();
    applyLimit();
    const state = viewer.getFrameState();
    const hold = active?.explore;
    if (hold && state && !state.playing && (state.time < hold.arrival || state.time > hold.departure)) viewer.seek(hold.arrival);
  }
  reach.onclick = () => choose(() => { reaching = !reaching; });
  slider.oninput = () => choose(() => { limit = slider.valueAsNumber; });

  viewer.onFrame(state => {
    if (!active?.explore || !source || tools.hidden || state.time === measuredAt) return;
    const motion = source;
    const readings = viewer.measureComparison(figure => readHinge(figure, motion));
    if (!readings) return;
    measuredAt = state.time;
    readings.forEach((reading, i) => {
      const text = describe(reading);
      if (notes[i].textContent !== text) notes[i].textContent = text;
    });
  });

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
    source = undefined;
    viewer.clearComparison();
    refreshProps();
    labels.hidden = host.hidden = jump.hidden = lines.hidden = tools.hidden = noteBox.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.removeAttribute("aria-label");
  }

  async function open(keepView = false) {
    const motion = viewer.getCurrentMotion();
    const pair = motion && comparisonFor(motion.id);
    if (!pair || viewer.isDraftMode()) return;
    const seq = ++request;
    active = { ...pair };
    stopCue = pair.cue;
    toggle.textContent = "Close";
    toggle.setAttribute("aria-label", "Close comparison");
    toggle.setAttribute("aria-expanded", "true");
    left.textContent = pair.left;
    right.textContent = "Loading…";
    labels.hidden = host.hidden = false;
    try {
      const second = pair.clip;
      if (second && !pair.explore) {
        await viewer.compareWith(host, second, pair.timeAt);
      } else {
        // Both a reach variation and an adjustable limit pose B live from the motion source.
        const response = await fetch(`/assets/motions-source/${motion.id}.json`);
        if (!response.ok) throw new Error("Missing motion source");
        const draft: MotionDocument = await response.json();
        if (seq !== request) return;
        await viewer.compareWith(host, pair.explore ? draft : trunkVariation(draft), pair.timeAt);
        if (seq === request && pair.explore) source = draft;
      }
      if (seq !== request) return;
      if (pair.profile && !keepView) viewer.setCameraPreset("side_right", true);
      refreshProps();
      right.textContent = pair.right;
      jump.textContent = pair.jump;
      jump.hidden = lines.hidden = false;
      tools.hidden = noteBox.hidden = !source;
      applyLimit();
      updateLines();
    } catch {
      if (seq !== request) return;
      close();
      warn("Could not load the comparison. Try again.");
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
    /** The learner's What if? choice, for a shared link. */
    get option() { return source ? `${reaching ? "reach" : "stop"}-${limit}` : undefined; },
    open, close,
    loaded(id: string, compare = false, keepView = false, option = "") {
      close();
      const [, way, degrees] = /^(stop|reach)-(\d+)$/.exec(option) ?? [];
      reaching = way === "reach";
      limit = way ? Math.max(kneeLimit.min, Math.min(kneeLimit.max, Number(degrees))) : kneeLimit.initial;
      const pair = comparisonFor(id);
      toggle.hidden = !pair;
      toggle.textContent = pair?.limit ? "What if?" : "Compare";
      if (compare && !toggle.hidden) void open(keepView);
    },
  };
}
