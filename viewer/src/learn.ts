import { formatEquipment } from "./discovery";
import type { CameraPreset, FrameState, MotionEntry, MovementViewer } from "./viewer";

type Detail = { landmark: "inferior_angle_R" | "forearm_R"; notice: string; why: string; lat?: string };
export type LearnStep = { label: string; cues: string[]; start: number; end: number; view?: CameraPreset; detail?: Detail };

// Match the authored phase names. The manifest supplies the action cue and replay interval.
const lessons = new Map<string, Record<string, Detail>>([
  ["scapular-pull-up", {
    Hang: {
      landmark: "forearm_R",
      notice: "The right arm makes a long line from the shoulder to the hand on the bar.",
      why: "Remember that line. It stays long even when the body lifts.",
    },
    "Draw down": {
      landmark: "inferior_angle_R",
      notice: "The tip of the right shoulder blade slides down the back as the body rises a little.",
      why: "That small lift is the whole pull here. In a full pull-up, the elbows then bend to lift the body higher.",
      lat: "The broad end rises with the back. The upper arm stays overhead. Compare the full pull-up below.",
    },
    Hold: {
      landmark: "inferior_angle_R",
      notice: "The right shoulder blade stays lower on the back. Both arms are still long.",
      why: "The pause makes it easier to see how the body rose without bending the elbows.",
    },
    Lower: {
      landmark: "inferior_angle_R",
      notice: "The right shoulder blade slides back up as the body settles into the hang.",
      why: "The arms stay long both ways. In a full pull-up the elbows have to straighten on the way down.",
    },
  }],
  ["pull-up", {
    "Draw down": {
      landmark: "inferior_angle_R",
      notice: "The tip of the right shoulder blade moves down the back. The elbows hardly change yet.",
      why: "Both pulls start with this small lift. The full pull-up continues into an elbow bend.",
    },
    Pull: {
      landmark: "forearm_R",
      notice: "The right hand stays on the bar. The elbow bends and moves down toward the ribs as the body rises.",
      why: "The body rises much higher here. The straight-arm pull stops before this elbow bend.",
      lat: "The upper arm sweeps down toward the ribs as the body rises. The narrow end follows the arm.",
    },
    Hold: {
      landmark: "forearm_R",
      notice: "The right elbow stays bent beside the ribs, with the shoulder close to the bar.",
      why: "Compare the two pauses. In the straight-arm pull the shoulders stay much farther from the bar.",
    },
    Lower: {
      landmark: "forearm_R",
      notice: "The right elbow opens as the body lowers away from the bar. The hand stays in place.",
      why: "The full pull-up ends by returning to long arms. In the straight-arm pull they stay long throughout.",
    },
  }],
]);

/** Stop just inside the step, so its muscles and arrows stay on instead of the next step's. */
const STOP_GAP = 0.001;

/** Turn keyframes into steps. Neighbors with the same label become one step that keeps every cue. */
export function learnSteps({ id, phases, duration_s, loop }: Pick<MotionEntry, "id" | "phases" | "duration_s" | "loop">): LearnStep[] {
  const steps: LearnStep[] = [];
  phases.forEach(({ t, label, cue, best_view }, index) => {
    const end = phases[index + 1]?.t ?? duration_s;
    // A loop never shows its final keyframe, which normally repeats the first one's text.
    if (loop && index && index === phases.length - 1 && end - t < 1e-6) {
      const earlier = phases.slice(0, index);
      if ((!label || earlier.some(p => p.label === label)) && (!cue || earlier.some(p => p.cue === cue))) return;
    }
    const previous = steps.at(-1);
    if (label && previous?.label === label) {
      previous.end = end;
      if (cue && !previous.cues.includes(cue)) previous.cues.push(cue);
      previous.view ??= best_view;
      return;
    }
    steps.push({ label, cues: cue ? [cue] : [], start: t, end, view: best_view, detail: lessons.get(id)?.[label] });
  });
  return steps;
}

function element(tag: string, text: string) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function styled(tag: string, text: string, className: string) {
  const el = element(tag, text);
  el.className = className;
  return el;
}

function list(items: Array<string | HTMLElement[]>) {
  const ul = document.createElement("ul");
  ul.append(...items.map(item => {
    const li = document.createElement("li");
    li.append(...(typeof item === "string" ? [item] : item));
    return li;
  }));
  return ul;
}

/** Step-by-step view: the goal, setup, one step at a time, then what to check. */
export function mountLearn(
  viewer: MovementViewer,
  camera: { preview: (landmark: string) => (keepCamera?: boolean) => void; capture: () => () => void },
  onToggle: (open: boolean) => void,
) {
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const app = el("app");
  const opener = el<HTMLButtonElement>("btn-learn");
  const skipLink = document.querySelector<HTMLAnchorElement>(".skip-playback")!;
  const panel = el("learn-panel");
  const heading = el("learn-heading");
  const draft = el("learn-draft");
  const parts = el("learn-parts");
  const body = el("learn-body");
  const goalNote = el("learn-goal");
  const strip = el("learn-steps");
  const controls = panel.querySelector<HTMLElement>(".learn-controls")!;
  const back = el<HTMLButtonElement>("learn-back");
  const replay = el<HTMLButtonElement>("learn-replay");
  const next = el<HTMLButtonElement>("learn-next");
  // The narrow header has its own Close, because Learn's header is hidden there.
  const closers = [el("learn-close"), el("learn-close-top")];
  const status = el("learn-status");

  let motion: MotionEntry | null = null;
  let steps: LearnStep[] = [];
  let page = -1; // -2 is the goal, -1 the setup and steps.length the finish.
  let stopAt: number | null = null;
  let paused = false;
  let lastTime = 0;
  let wasPlaying = false;
  let viewPicked = false;
  let loadedView = viewer.getCameraView();
  let unsubscribe = () => {};
  let original: { time: number; restoreView: () => void; loop: ReturnType<MovementViewer["getLoopRange"]>; picked: boolean } | null = null;
  let hideGuide: ((keepCamera?: boolean) => void) | undefined;
  let hideLat: ((keepCamera?: boolean) => void) | undefined;

  const firstPage = () => {
    const { goal, why, deeper } = motion!.teaching!;
    return goal || why || deeper ? -2 : -1;
  };
  const pageName = (target: number) => target === -2 ? "Goal" : target === -1 ? "Setup" : target < steps.length ? "Step" : "Finish";
  const nextName = () => page + 1 < 0 || page + 1 === steps.length ? pageName(page + 1) : steps[page + 1].label || `Step ${page + 2}`;
  const recommendedView = () => motion!.recommended_views[0] ?? "three_quarter";

  // Leave a camera the learner has moved or picked alone until they press Reset view.
  function moveCamera(view: CameraPreset) {
    if (original) return; // Only the optional close-up moves the camera in these lessons.
    const { preset, position, target } = viewer.getCameraView();
    // A shared link or a return from Studio also has no preset, but the learner has not moved it yet.
    const loaded = [...loadedView.position, ...loadedView.target];
    const moved = !preset && [...position, ...target].some((value, i) => Math.abs(value - loaded[i]) > 1e-3);
    if (!viewPicked && !moved && preset !== view) viewer.setCameraPreset(view);
  }

  /** Pin the buttons only while they leave most of the panel free. Large text can wrap them to its full height. */
  function pinControls() {
    const height = controls.offsetHeight;
    const pinned = height * 2.5 < panel.clientHeight;
    controls.style.position = pinned ? "" : "static";
    // Keep a focused step button clear of the pinned buttons and the fade above them.
    panel.style.scrollPaddingBottom = pinned ? `${height + 12}px` : "0";
  }

  /** Whether the focused control has scrolled away or sits behind another one. */
  function focusHidden() {
    const focused = document.activeElement;
    if (!focused || !panel.contains(focused)) return false;
    const { left, top, width, height } = focused.getBoundingClientRect();
    return !focused.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  }

  function playStep() {
    const { start, end } = steps[page];
    stopAt = null;
    paused = false;
    viewer.pause();
    viewer.seek(start);
    if (end - start <= STOP_GAP) return;
    lastTime = start;
    stopAt = end - STOP_GAP;
    viewer.play();
  }

  function onFrame(state: FrameState) {
    if (viewer.getCurrentMotion() !== motion) return close();
    // On the last step a loop wraps to the start, and a clip baked slightly short stops by itself.
    if (stopAt !== null && (state.time >= stopAt || state.time < lastTime - 1e-6 || (!state.playing && !paused))) {
      const end = stopAt;
      stopAt = null;
      viewer.pause();
      viewer.seek(end);
      return;
    }
    lastTime = state.time;
    const action = state.playing ? "Pause" : stopAt === null ? "Replay" : "Play";
    if (replay.textContent !== action) replay.textContent = action;
  }

  function section(title: string, content?: string | HTMLElement, className = "") {
    if (!content) return;
    const group = styled("div", "", className);
    group.append(element("h3", title), typeof content === "string" ? element("p", content) : content);
    body.append(group);
  }

  function renderGoal() {
    const { goal, why, deeper } = motion!.teaching!;
    if (goal) body.append(styled("p", goal, "learn-lead"));
    section("Why", why);
    if (deeper) {
      const details = document.createElement("details");
      details.append(element("summary", "Go deeper"), element("p", deeper));
      body.append(details);
    }
  }

  function renderSetup() {
    const { teaching = { status: "draft" }, description, equipment = [] } = motion!;
    const items = equipment.filter(item => item !== "bodyweight").map(formatEquipment);
    body.append(styled("p", teaching.setup || description, "learn-lead"));
    section("Equipment", items.join(", ") || "None");
    section("Extra support", teaching.support);
    if (teaching.substitutes?.length) section("Substitutes", list(teaching.substitutes));
    const timing = el("timing-note");
    if (!timing.hidden) section("Timing", timing.textContent!);
  }

  function renderFinish() {
    const { watch_for, off_goal, mistakes, other_side, next_step } = motion!.teaching ?? {};
    if (watch_for?.length) section("You're on track when", list(watch_for), "learn-track");
    section("Different goal", off_goal);
    if (mistakes?.length) {
      section("Common mistakes", list(mistakes.map(({ mistake, fix }) => [
        element("div", mistake), styled("div", `Fix: ${fix}`, "learn-fix"),
      ])));
    }
    section("Other side", other_side);
    section("What's next", next_step, "learn-ahead");
    if (!body.childElementCount) body.append(element("p", "You have seen every step."));
  }

  function renderLat(observation: string) {
    const { start, end } = steps[page];
    const details = document.createElement("details");
    details.id = "learn-lat";
    const summary = element("summary", "Explore latissimus dorsi");
    const prompt = "Choose the figure’s right or left side.";
    const message = styled("p", prompt, "lat-note");
    message.setAttribute("role", "status");

    function action(label: string, run: () => void) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn";
      button.textContent = label;
      button.onclick = run;
      return button;
    }
    const actions = styled("div", "", "learn-actions");
    const right = action("Right lat", () => select("right"));
    const left = action("Left lat", () => select("left"));
    const hide = action("Hide", () => {
      (details.dataset.side === "right" ? right : left).focus();
      hideLat?.();
    });
    actions.append(right, left, hide);
    const replayStep = action(`Replay step · ${start}–${end} s`, playStep);

    function revealControls() {
      // Keep the step title below the sticky header when the whole group fits.
      // On smaller screens prioritize the disclosure and its controls.
      const style = getComputedStyle(panel);
      const top = parseFloat(style.scrollPaddingTop) || 0; // "auto" without the sticky header
      const room = panel.clientHeight - top - parseFloat(style.scrollPaddingBottom);
      const height = replayStep.getBoundingClientRect().bottom - heading.getBoundingClientRect().top;
      const first = top > 0 && height <= room ? heading : summary;
      first.scrollIntoView({ block: "start" });
    }

    function updateButtons(side?: "right" | "left") {
      right.setAttribute("aria-pressed", String(side === "right"));
      left.setAttribute("aria-pressed", String(side === "left"));
      hide.disabled = !details.dataset.side;
    }
    updateButtons();

    function clear(keepCamera = false) {
      // Comments and Studio keep the pose within normal zoom limits (0.65 m minimum
      // instead of the cutaway's 0.22 m). Hide restores the prior camera.
      const view = keepCamera && viewer.getCameraView();
      void viewer.setShoulderCutaway(null);
      if (view) viewer.restoreCameraView(view, true);
      delete details.dataset.side;
      updateButtons();
      message.textContent = prompt;
      hideLat = undefined;
    }

    async function select(side: "right" | "left") {
      hideGuide?.();
      if (details.dataset.side === side) return clear();
      hideLat = clear;
      details.dataset.side = side;
      updateButtons();
      revealControls();
      message.textContent = "Loading…";
      try {
        await viewer.setShoulderCutaway({ side, layer: "bones", showLat: true, focus: "latissimus" });
        if (details.dataset.side !== side) return;
        updateButtons(side);
        message.textContent = `The figure’s ${side} lat is shown in gold.`;
      } catch {
        if (details.dataset.side !== side) return;
        clear();
        message.textContent = "Couldn’t load the close-up. You can still read and replay this step. Reload the page to try again.";
      }
    }

    const compare = document.createElement("a");
    const full = motion!.id === "pull-up";
    compare.href = full ? "?motion=scapular-pull-up&t=0.5&view=back" : "?motion=pull-up&t=0.6&view=back";
    compare.target = "_blank";
    compare.rel = "noopener noreferrer";
    compare.textContent = full ? "Scapular pull-up at 0.5 s (new tab)" : "Pull-up at 0.6 s (new tab)";
    const help = styled("p", "", "lat-help");
    help.append(element("span", "First select “Hide guide” under “What to notice”. "),
      "Close Motion guides on the model to use the lat close-up.");
    details.append(summary, actions, message, help,
      styled("p", "Close shoulder anatomy to use the lat close-up.", "lat-anatomy-help"),
      replayStep, element("p", observation),
      element("h3", "Attachment regions"),
      element("p", "Trace the fan from the middle and lower back, lower ribs and rim of the pelvis. Its tendon attaches in a groove on the front of the upper arm bone."),
      element("h3", "Shoulder actions"),
      element("p", "The lat can draw the upper arm toward the body, move it back and turn it inward."),
      styled("p", "The model simplifies the attachments. The poses and highlights are teaching cues. They don’t measure muscle activity.", "lat-note"),
      compare);
    details.ontoggle = () => {
      if (!details.isConnected) return;
      if (details.open) revealControls();
      else hideLat?.();
    };
    body.append(details);
  }

  function renderDetail({ landmark, notice, why, lat }: Detail) {
    const group = styled("div", "", "learn-detail");
    function disclose(title: string, text: string) {
      const details = document.createElement("details");
      details.append(element("summary", title), element("p", text));
      group.append(details);
      details.ontoggle = () => {
        if (!details.isConnected) return;
        if (details.open) details.scrollIntoView({ block: "nearest" });
        else if (details === observation) hideGuide?.();
      };
      return details;
    }
    const observation = disclose("What to notice", notice);
    disclose("Why it matters", why);
    const actions = styled("div", "", "learn-actions");
    const label = landmark === "forearm_R" ? "Right elbow" : "Right blade tip";
    const showLabel = "Show " + label.toLowerCase();
    const guide = styled("button", showLabel, "btn");
    guide.id = "learn-guide";
    const repeat = styled("button", "Replay step", "btn");
    guide.setAttribute("type", "button");
    repeat.setAttribute("type", "button");
    repeat.onclick = playStep;
    const key = styled("p", "", "learn-key");
    key.append(element("span", label + " relative to the chest"), element("span", "Right hand on the bar"));
    key.hidden = true;
    guide.onclick = () => {
      if (hideGuide) return hideGuide();
      hideLat?.();
      const restore = camera.preview(landmark);
      key.hidden = false;
      guide.textContent = "Hide guide";
      observation.scrollIntoView({ block: "nearest" });
      hideGuide = keepCamera => {
        restore(keepCamera);
        key.hidden = true;
        guide.textContent = showLabel;
        hideGuide = undefined;
      };
    };
    actions.append(guide, repeat);
    observation.append(actions, key);
    body.append(group);
    if (lat) renderLat(lat);
  }

  function show(target: number) {
    hideGuide?.();
    hideLat?.();
    page = target;
    const step = steps[page];
    const name = pageName(page);
    app.dataset.learn = name.toLowerCase();
    body.replaceChildren();
    if (step) {
      const count = `Step ${page + 1} of ${steps.length}`;
      heading.replaceChildren(...(step.label
        ? [styled("span", count, "learn-count"), styled("span", ": ", "sr-only"), element("span", step.label)]
        : [count]));
      body.append(...step.cues.map(cue => styled("p", cue, "learn-lead")));
      if (step.detail) renderDetail(step.detail);
    } else {
      heading.textContent = name;
      if (page === -2) renderGoal();
      else if (page < 0) renderSetup();
      else renderFinish();
    }
    const { goal } = motion!.teaching!;
    goalNote.hidden = !goal || page < 0;
    goalNote.lastElementChild!.textContent = goal ?? "";
    back.hidden = page === firstPage();
    replay.hidden = !step || step.end - step.start <= STOP_GAP;
    next.textContent = page === steps.length ? (original ? "Return to original view" : "Done") : `Next: ${nextName()}`;
    parts.querySelectorAll("button").forEach(button => {
      if (button.dataset.part === name) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    strip.hidden = !step;
    strip.querySelectorAll("button").forEach((button, index) => {
      const current = index === page;
      if (!current) return button.removeAttribute("aria-current");
      button.setAttribute("aria-current", "step");
      strip.scrollLeft = button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
    });
    pinControls();
    panel.scrollTop = panel.parentElement!.scrollTop = 0;

    // Announce a step once: through the heading when focus has to move there, or else the status.
    const moveFocus = !step || focusHidden();
    status.textContent = step && !moveFocus ? `${heading.textContent}. ${step.cues.join(" ")}` : "";
    if (step && moveFocus) heading.setAttribute("aria-describedby", body.id);
    else heading.removeAttribute("aria-describedby");
    // The button just used may be gone or out of sight.
    if (moveFocus) heading.focus();

    if (step) {
      moveCamera(step.view ?? recommendedView());
      playStep();
      return;
    }
    stopAt = null;
    viewer.pause();
    if (page < 0) {
      viewer.seek(steps[0].start);
      moveCamera(recommendedView());
    }
  }

  function open() {
    const current = viewer.getCurrentMotion();
    if (motion || !current?.teaching) return;
    motion = current;
    steps = learnSteps(motion);
    wasPlaying = viewer.isPlaying();
    if (lessons.has(motion.id)) {
      original = {
        time: viewer.getFrameState()!.time, restoreView: camera.capture(),
        loop: viewer.getLoopRange(), picked: viewPicked,
      };
    }
    for (const button of closers) {
      button.textContent = original ? "Return" : "Close";
      button.setAttribute("aria-label", original ? "Return to original view" : "Close Learn");
    }
    viewer.setLoopRange(null);
    strip.replaceChildren(...steps.map(({ label }, index) => {
      const button = element("button", label ? `${index + 1}. ${label}` : `${index + 1}`) as HTMLButtonElement;
      button.type = "button";
      button.className = "btn";
      button.onclick = () => index === page ? playStep() : show(index);
      const item = document.createElement("li");
      item.append(button);
      return item;
    }));
    parts.querySelector<HTMLElement>("[data-part=Goal]")!.hidden = firstPage() !== -2;
    draft.hidden = motion.teaching!.status !== "draft";
    panel.hidden = false;
    onToggle(true);
    skipLink.hash = "learn-heading";
    show(firstPage());
    // Listen last, so other listeners never keep the frame that ran past the end.
    unsubscribe = viewer.onFrame(onFrame);
  }

  /** Comments and Studio take the visible pose. Return restores the start of a pull lesson. */
  function close(action: "return" | "switch" | "stay" = "return") {
    if (!motion) return;
    unsubscribe();
    hideGuide?.(action === "stay");
    hideLat?.(action === "stay");
    if (viewer.getCurrentMotion() === motion) {
      viewer.pause();
      if (original && action !== "stay") {
        viewer.seek(original.time);
        viewer.setLoopRange(original.loop);
        original.restoreView();
        viewPicked = original.picked;
      }
      if (wasPlaying && (action === "switch" || (action === "return" && original))) viewer.play();
    }
    original = null;
    motion = stopAt = null;
    const focused = [panel, replay, ...closers].some(node => node.contains(document.activeElement));
    panel.hidden = replay.hidden = true;
    skipLink.hash = "btn-play";
    delete app.dataset.learn;
    status.textContent = "";
    onToggle(false);
    if (focused) opener.focus();
  }

  /** Pause or continue the current step, or repeat it once it has ended. */
  function togglePlay() {
    if (!steps[page]) return;
    paused = viewer.isPlaying();
    if (paused) viewer.pause();
    else if (stopAt !== null) viewer.play();
    else playStep();
  }

  const resized = new ResizeObserver(pinControls);
  resized.observe(panel);
  resized.observe(controls);
  opener.onclick = open;
  closers.forEach(button => button.onclick = () => close());
  parts.querySelectorAll("button").forEach(button => {
    const { part } = button.dataset;
    button.onclick = () => show(part === "Goal" ? -2 : part === "Setup" ? -1 : part === "Step" ? 0 : steps.length);
  });
  back.onclick = () => show(page - 1);
  next.onclick = () => page === steps.length ? close() : show(page + 1);
  replay.onclick = togglePlay;
  // Show a partly hidden step in full on keyboard focus. Moving it during a tap would miss the tap.
  strip.addEventListener("focusin", ({ target }) => {
    if (target instanceof HTMLElement && target.matches(":focus-visible")) target.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  return {
    open, close, togglePlay,
    get isOpen() { return !!motion; },
    /** Set when the learner picks a view, cleared by Reset view or a new movement. */
    set viewPicked(picked: boolean) { viewPicked = picked; },
    /** Remember the camera a movement or shared link starts with, to tell when the learner moves it. */
    motionLoaded() {
      viewPicked = false;
      loadedView = viewer.getCameraView();
    },
  };
}
