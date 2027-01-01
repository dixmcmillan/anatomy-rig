import { alternateFor, comparisonFor, comparisonKind, type Comparison } from "./comparisons";
import { compensationFor } from "./compensations";
import { kneeLimit, kneeLimitedHinge, readHinge, solveReach, stopFraction, TAP_M, type HingeReading } from "./knee-limit";
import type { SharedMoment } from "./share";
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
  const otherButton = document.getElementById("btn-compare-other")!;
  const compensationButton = document.getElementById("btn-compensation")!;
  const draftTag = document.getElementById("compare-draft")!;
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
  // A movement can offer one more example beside its default.
  let main: Comparison | undefined;
  let alternate: Comparison | undefined;
  let compensation: Comparison | undefined;
  let showingAlternate = false;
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

  // Stills have no playhead of their own. Anything that moves the clip, such as a timed comment, leaves them.
  viewer.onFrame(state => {
    if (active?.still && (state.playing || Math.abs(state.time - active.moment) > 1e-3)) close();
  });

  function updateLines() {
    if (active?.compensation) return;
    const show = lines.getAttribute("aria-pressed") === "true";
    viewer.setComparisonLines(!show ? [] : active?.profile ? active.profile.lines : active?.clip
      ? [["forearm_R", "hand_R"]]
      : [["pelvis", "spine_thoracic_upper"], ["upper_arm_R", "forearm_R"]]);
  }

  function offer() {
    toggle.hidden = !main;
    toggle.textContent = main?.limit ? "What if?" : "Compare";
    otherButton.hidden = !alternate;
    compensationButton.hidden = !compensation;
    otherButton.textContent = alternate ? `Compare with ${alternate.right.toLowerCase()}` : "";
  }

  function frame(focus?: string[]) {
    const from = active?.profile?.from;
    if (from || focus) viewer.frameComparison(from ?? "side_right", focus);
    else viewer.setCameraPreset("side_right", true);
  }

  function pin(moment: number) {
    const loop = viewer.getLoopRange();
    if (loop && (moment < loop.start || moment >= loop.end)) viewer.setLoopRange(null);
    viewer.pause();
    viewer.seek(moment);
  }

  function close() {
    if (!active) return;
    ++request;
    offer();
    active = undefined;
    showingAlternate = false;
    source = undefined;
    viewer.clearComparison();
    draftTag.hidden = true;
    refreshProps();
    labels.hidden = host.hidden = jump.hidden = lines.hidden = tools.hidden = noteBox.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.removeAttribute("aria-label");
  }

  async function open(pair = main, keepView = false) {
    const motion = viewer.getCurrentMotion();
    if (!motion || !pair || viewer.isDraftMode()) return;
    const seq = ++request;
    if (pair.still) pin(pair.moment);
    active = { ...pair };
    showingAlternate = pair === alternate;
    otherButton.hidden = compensationButton.hidden = true;
    toggle.hidden = false;
    draftTag.hidden = pair.compensation?.status !== "draft";
    stopCue = pair.cue;
    toggle.textContent = "Close";
    toggle.setAttribute("aria-label", "Close comparison");
    toggle.setAttribute("aria-expanded", "true");
    labels.toggleAttribute("data-still", !!pair.still);
    notes.forEach((note, i) => { note.textContent = pair.still?.[i] ?? ""; });
    left.textContent = pair.left;
    right.textContent = "Loading…";
    labels.hidden = host.hidden = false;
    try {
      const second = pair.clip;
      if (second && !pair.explore) {
        await viewer.compareWith(host, second, pair.timeAt);
      } else {
        // A changed copy and an adjustable limit both pose B live from the motion source.
        const response = await fetch(`/assets/motions-source/${motion.id}.json`);
        if (!response.ok) throw new Error("Missing motion source");
        const draft: MotionDocument = await response.json();
        if (seq !== request) return;
        await viewer.compareWith(host, pair.vary ? pair.vary(draft) : draft, pair.timeAt);
        if (seq === request && pair.explore) source = draft;
      }
      if (seq !== request) return;
      if (pair.compensation) {
        const { marker, view, focus, opensClose } = pair.compensation;
        viewer.setComparisonHighlights(false);
        viewer.setComparisonMarker(marker.bone, marker.offset);
        if (!keepView && opensClose) {
          // The close-up is fitted to the named moment, then the playhead goes back.
          const time = viewer.getFrameState()?.time ?? 0;
          viewer.seek(pair.moment);
          viewer.frameComparison(view, focus);
          viewer.seek(time);
        } else if (!keepView) viewer.setCameraPreset(view, true);
      } else if (pair.profile && !keepView) frame();
      refreshProps();
      right.textContent = pair.right;
      jump.textContent = pair.jump;
      jump.hidden = false;
      lines.hidden = !!pair.compensation;
      tools.hidden = !source;
      noteBox.hidden = !source && !pair.still;
      applyLimit();
      updateLines();
    } catch {
      if (seq !== request) return;
      close();
      warn("Could not load the comparison. Try again.");
    }
  }

  toggle.onclick = () => {
    if (!active) return void open();
    const focused = document.activeElement === toggle;
    close();
    if (focused && toggle.hidden) compensationButton.focus();
  };
  compensationButton.onclick = () => {
    void open(compensation);
    toggle.focus();
  };
  otherButton.onclick = () => {
    void open(alternate);
    toggle.focus();
  };
  lines.onclick = () => {
    lines.setAttribute("aria-pressed", String(lines.getAttribute("aria-pressed") !== "true"));
    updateLines();
  };
  jump.onclick = () => {
    if (!active) return;
    pin(active.moment);
    if (active.compensation) {
      viewer.frameComparison(active.compensation.view, active.compensation.focus);
      return;
    }
    if (active.profile) {
      frame(active.profile.focus);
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
    /** The second clip, when a shared link needs it to tell two examples apart. */
    get pairWith() { return showingAlternate ? active?.clip : undefined; },
    close,
    open(feature: string) {
      return open([main, alternate, compensation].find(pair => pair && comparisonKind(pair) === feature));
    },
    loaded(id: string, moment?: SharedMoment) {
      close();
      const [, way, degrees] = /^(stop|reach)-(\d+)$/.exec(moment?.whatIf ?? "") ?? [];
      reaching = way === "reach";
      limit = way ? Math.max(kneeLimit.min, Math.min(kneeLimit.max, Number(degrees))) : kneeLimit.initial;
      main = comparisonFor(id);
      alternate = alternateFor(id);
      compensation = compensationFor(id);
      offer();
      if (moment?.compare) {
        // A movement whose only comparison became an example still opens from its earlier links.
        const shared = moment.compensation || !main ? compensation : alternate && moment.pairWith === alternate.clip ? alternate : main;
        void open(shared, !!moment.view);
      }
    },
  };
}
