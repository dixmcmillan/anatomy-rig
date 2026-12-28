import { formatEquipment } from "./discovery";
import type { CameraPreset, FrameState, MotionEntry, MovementViewer } from "./viewer";

export type LearnStep = { label: string; cues: string[]; start: number; end: number; view?: CameraPreset };

/** Stop just inside the step, so its muscles and arrows stay on instead of the next step's. */
const STOP_GAP = 0.001;

/** Turn keyframes into steps. Neighbors with the same label become one step that keeps every cue. */
export function learnSteps({ phases, duration_s, loop }: Pick<MotionEntry, "phases" | "duration_s" | "loop">): LearnStep[] {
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
    steps.push({ label, cues: cue ? [cue] : [], start: t, end, view: best_view });
  });
  return steps;
}

function element(tag: string, text: string) {
  const el = document.createElement(tag);
  el.textContent = text;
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
export function mountLearn(viewer: MovementViewer) {
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const app = el("app");
  const opener = el<HTMLButtonElement>("btn-learn");
  const skipLink = document.querySelector<HTMLAnchorElement>(".skip-playback")!;
  const panel = el("learn-panel");
  const heading = el("learn-heading");
  const draft = el("learn-draft");
  const body = el("learn-body");
  const strip = el("learn-steps");
  const controls = panel.querySelector<HTMLElement>(".learn-controls")!;
  const back = el<HTMLButtonElement>("learn-back");
  const replay = el<HTMLButtonElement>("learn-replay");
  const next = el<HTMLButtonElement>("learn-next");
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

  const firstPage = () => {
    const { goal, why, deeper } = motion!.teaching!;
    return goal || why || deeper ? -2 : -1;
  };
  const recommendedView = () => motion!.recommended_views[0] ?? "three_quarter";

  // Leave a camera the learner has moved or picked alone until they press Reset view.
  function moveCamera(view: CameraPreset) {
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

  function section(title: string, content?: string | HTMLElement) {
    if (content) body.append(element("h3", title), typeof content === "string" ? element("p", content) : content);
  }

  function renderGoal() {
    const { goal, why, deeper } = motion!.teaching!;
    if (goal) body.append(element("p", goal));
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
    body.append(element("p", teaching.setup || description));
    section("Equipment", items.join(", ") || "None");
    section("Extra support", teaching.support);
    if (teaching.substitutes?.length) section("Substitutes", list(teaching.substitutes));
    const timing = el("timing-note");
    if (!timing.hidden) section("Timing", timing.textContent!);
  }

  function renderFinish() {
    const { watch_for, off_goal, mistakes, other_side, next_step } = motion!.teaching ?? {};
    if (watch_for?.length) section("You're on track when", list(watch_for));
    section("Different goal", off_goal);
    if (mistakes?.length) {
      section("Common mistakes", list(mistakes.map(({ mistake, fix }) => [
        element("div", mistake), element("div", `Fix: ${fix}`),
      ])));
    }
    section("Other side", other_side);
    section("What's next", next_step);
    if (!body.childElementCount) body.append(element("p", "You have seen every step."));
  }

  function show(target: number) {
    page = target;
    const step = steps[page];
    const last = page === steps.length - 1;
    app.dataset.learn = step ? "step" : "text";
    body.replaceChildren();
    if (step) {
      const title = `Step ${page + 1} of ${steps.length}${step.label ? `: ${step.label}` : ""}`;
      heading.textContent = title;
      body.append(...step.cues.map(cue => element("p", cue)));
    } else {
      heading.textContent = page === -2 ? "Goal" : page < 0 ? "Setup" : "Finish";
      if (page === -2) renderGoal();
      else if (page < 0) renderSetup();
      else renderFinish();
    }
    back.hidden = page === firstPage();
    replay.hidden = !step || step.end - step.start <= STOP_GAP;
    next.hidden = page === steps.length;
    next.textContent = page === -2 ? "Set up" : page < 0 ? "Start" : last ? "Finish" : "Next";
    strip.querySelectorAll("button").forEach((button, index) => {
      const current = index === page;
      button.classList.toggle("active", current);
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
    draft.hidden = motion.teaching!.status !== "draft";
    panel.hidden = false;
    skipLink.hash = "learn-heading";
    show(firstPage());
    // Listen last, so other listeners never keep the frame that ran past the end.
    unsubscribe = viewer.onFrame(onFrame);
  }

  /** Playback stays paused unless `resume` hands it to the next movement. */
  function close(resume = false) {
    if (!motion) return;
    unsubscribe();
    motion = stopAt = null;
    viewer.pause();
    if (resume && wasPlaying) viewer.play();
    const focused = panel.contains(document.activeElement);
    panel.hidden = true;
    skipLink.hash = "btn-play";
    delete app.dataset.learn;
    status.textContent = "";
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
  el("learn-close").onclick = () => close();
  back.onclick = () => show(page - 1);
  next.onclick = () => show(page + 1);
  replay.onclick = togglePlay;
  // Show a partly hidden step in full on keyboard focus. Moving it during a tap would miss the tap.
  strip.addEventListener("focusin", ({ target }) => {
    if (target instanceof HTMLElement && target.matches(":focus-visible")) target.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  return {
    close, togglePlay,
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
