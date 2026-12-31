import { isCameraPreset, type CameraPreset, type MotionEntry } from "./registry";
import type { CameraView } from "./share";
import type { MovementViewer } from "./viewer";

type Pose = { time: number; view: CameraView };
type Bookmark = Pose & { note: string; annotation?: string };
type Original = Pose & { bookmark?: Bookmark; playing: boolean; loop: ReturnType<MovementViewer["getLoopRange"]> };

type Landmark = Parameters<MovementViewer["projectPullLandmark"]>[0];
const marks = new Map<string, { label: string; from: Landmark; to?: Landmark }>([
  ["blade", { label: "Point · Right blade tip", from: "blade" }],
  ["elbow", { label: "Point · Right elbow", from: "elbow" }],
  ["hand", { label: "Point · Right hand on bar", from: "hand" }],
  ["blade-elbow", { label: "Line · Right blade tip to elbow", from: "blade", to: "elbow" }],
  ["elbow-hand", { label: "Line · Right elbow to hand", from: "elbow", to: "hand" }],
]);

function vector(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 3 &&
    value.every(n => typeof n === "number" && Math.abs(n) <= 20);
}

export function readBookmarks(raw: string | null, duration: number): Bookmark[] {
  if (raw === null) return [];
  const items = JSON.parse(raw);
  if (!Array.isArray(items)) throw new Error("Invalid bookmark list");
  return items.filter(item => {
    if (item && typeof item === "object" && !marks.has(item.annotation)) delete item.annotation;
    const view = item?.view;
    return typeof item?.note === "string" && item.note.length <= 160 &&
      typeof item.time === "number" && item.time >= 0 && item.time <= duration &&
      view && (view.preset === null || isCameraPreset(view.preset)) &&
      vector(view.position) && vector(view.target) &&
      Math.hypot(...view.position.map((n: number, i: number) => n - view.target[i])) > 0.1;
  });
}

// Keep the mark outside the WebGL scene so snapshots never capture it.
function mountMark(viewer: MovementViewer, button: HTMLButtonElement) {
  const overlay = document.getElementById("bookmark-overlay")!;
  const svg = overlay.querySelector("svg")!;
  const line = svg.querySelector("line")!;
  const [start, end] = svg.querySelectorAll("circle");
  let stop: (() => void) | undefined;

  let current: Bookmark | undefined;
  function show(item?: Bookmark) {
    current = item;
    stop?.();
    stop = undefined;
    const mark = marks.get(item?.annotation ?? "");
    overlay.hidden = !mark;
    if (!mark) return;
    overlay.querySelector("span")!.textContent = " " + mark.label;
    line.style.display = end.style.display = mark.to ? "" : "none";
    stop = viewer.onFrame(() => {
      if (!overlay.offsetParent) return;
      const a = viewer.projectPullLandmark(mark.from);
      const b = mark.to && viewer.projectPullLandmark(mark.to);
      svg.style.visibility = !a || (mark.to && !b) ? "hidden" : "visible";
      if (!a) return;
      start.setAttribute("cx", a.x * 100 + "%");
      start.setAttribute("cy", a.y * 100 + "%");
      if (b) {
        end.setAttribute("cx", b.x * 100 + "%");
        end.setAttribute("cy", b.y * 100 + "%");
        line.setAttribute("x1", a.x * 100 + "%");
        line.setAttribute("y1", a.y * 100 + "%");
        line.setAttribute("x2", b.x * 100 + "%");
        line.setAttribute("y2", b.y * 100 + "%");
      }
    });
  }
  // Keep OrbitControls on the parent pane from capturing the button's pointer.
  const hide = overlay.querySelector("button")!;
  hide.onpointerdown = event => event.stopPropagation();
  hide.onclick = event => {
    event.stopPropagation();
    show();
    button.focus();
  };
  return { show, get current() { return current; } };
}

function sameCamera(a: CameraView, b: CameraView) {
  return a.position.every((n, i) => Math.abs(n - b.position[i]) <= 1e-6 &&
    Math.abs(a.target[i] - b.target[i]) <= 1e-6);
}

/** A preset may fit differently after a viewport or prop change. */
export function restorePose(viewer: MovementViewer, { time, view }: Pose) {
  viewer.pause();
  viewer.setLoopRange(null);
  viewer.seek(time);
  viewer.restoreCameraView(view, true);
  if (view.preset && !sameCamera(view, viewer.getCameraView())) {
    viewer.restoreCameraView({ ...view, preset: null }, true);
  }
}

export function mountBookmarks(
  viewer: MovementViewer, toast: (message: string) => void, presets: { id: CameraPreset; label: string }[],
) {
  const button = document.querySelector<HTMLButtonElement>("#btn-bookmarks")!;
  const dialog = document.querySelector<HTMLDialogElement>("#bookmarks")!;
  const form = dialog.querySelector("form")!;
  const note = dialog.querySelector<HTMLInputElement>("#bookmark-note")!;
  const mark = dialog.querySelector<HTMLSelectElement>("#bookmark-mark")!;
  for (const [id, { label }] of marks) mark.add(new Option(label, id));
  const overlay = mountMark(viewer, button);
  // Keep object identity across opens, even for duplicate poses in the v1 list.
  let snapshot: { raw: string | null; items: Bookmark[] } | undefined;
  const save = dialog.querySelector<HTMLButtonElement>("#save-bookmark")!;
  const actions = dialog.querySelector<HTMLElement>("#bookmark-actions")!;
  const list = dialog.querySelector("ul")!;
  const status = dialog.querySelector<HTMLElement>("#bookmark-status")!;
  const back = dialog.querySelector<HTMLButtonElement>("#return-to-pose")!;
  const reset = dialog.querySelector<HTMLButtonElement>("#reset-bookmarks")!;
  let visit: { original: Original; last: Pose } | null = null;

  document.getElementById("close-bookmarks")!.onclick = () => dialog.close();

  button.onclick = () => {
    const motion = viewer.getCurrentMotion()!;
    const key = "anatomy-rig.poses.v1." + motion.id;
    let resume = viewer.isPlaying();
    viewer.pause();
    // Finish a preset transition or freeze orbit damping before showing the saved view.
    viewer.restoreCameraView(viewer.getCameraView(), true);
    const current = { time: viewer.getFrameState()!.time, view: viewer.getCameraView() };

    function describe({ time, view }: Pose) {
      const phase = [...motion.phases].reverse().find(p => p.t <= time + 1e-4);
      const camera = presets.find(p => p.id === view.preset)?.label ?? "Custom view";
      const seconds = time.toFixed(3).replace(/0$/, "");
      return [seconds + " s", phase?.label, camera].filter(Boolean).join(" · ");
    }

    let raw: string | null = null;
    let items: Bookmark[] = [];
    let unavailable: Bookmark[] = [];
    let editing: Bookmark | undefined;
    function edit(item?: Bookmark) {
      editing = item;
      document.getElementById("bookmark-pose")!.textContent = describe(item ?? current);
      note.value = item?.note ?? "";
      mark.value = item?.annotation ?? "";
      save.textContent = item ? "Save changes" : "Save pose";
      actions.hidden = !item;
    }

    function write(next: Bookmark[], message: string, saved?: Bookmark) {
      try {
        if (localStorage.getItem(key) !== raw) {
          status.textContent = "Bookmarks changed in another tab. Reopen to refresh.";
          return;
        }
        const all = next.concat(unavailable);
        const data = all.length ? JSON.stringify(all) : null;
        if (data === null) localStorage.removeItem(key);
        else localStorage.setItem(key, data);
        snapshot = { raw: data, items: all };
      } catch {
        status.textContent = "Could not save changes. Check browser storage and try again.";
        return;
      }
      if (editing && visit?.original.bookmark === editing) visit.original.bookmark = saved;
      if (!editing || overlay.current === editing) overlay.show(saved);
      dialog.close();
      toast(message);
    }

    form.onsubmit = event => {
      event.preventDefault();
      const saved = { ...(editing ?? current), note: note.value.trim(), annotation: mark.value || undefined };
      if (editing) write(items.map(b => b === editing ? saved : b), "Bookmark updated", saved);
      else write([saved, ...items], "Pose saved", saved);
    };
    document.getElementById("cancel-bookmark-edit")!.onclick = () => { edit(); note.focus(); };
    document.getElementById("remove-bookmark")!.onclick = () => write(items.filter(b => b !== editing), "Bookmark removed");

    back.hidden = !visit;
    back.onclick = () => {
      if (!visit) return;
      const { original } = visit;
      restorePose(viewer, original);
      overlay.show(original.bookmark);
      viewer.setLoopRange(original.loop);
      resume = original.playing;
      visit = null;
      dialog.close();
      toast("Original view restored");
    };

    status.textContent = "";
    reset.hidden = true;
    reset.onclick = () => write([], "Unreadable bookmarks cleared");
    save.disabled = note.disabled = mark.disabled = false;
    try {
      raw = localStorage.getItem(key);
      // A later revision can shorten a clip. Keep its out-of-range notes intact.
      if (!snapshot || snapshot.raw !== raw) {
        // Another tab may have removed or reordered the saved poses.
        overlay.show();
        if (visit) visit.original.bookmark = undefined;
        snapshot = { raw, items: readBookmarks(raw, Number.MAX_VALUE) };
      }
      const saved = snapshot.items;
      items = saved.filter(b => b.time <= motion.duration_s);
      unavailable = saved.filter(b => b.time > motion.duration_s);
      if (unavailable.length) status.textContent = "Some saved poses are past the end of this clip and are hidden.";
    } catch {
      save.disabled = note.disabled = mark.disabled = true;
      reset.hidden = raw === null;
      status.textContent = reset.hidden
        ? "Cannot read bookmarks. Check this site's browser storage."
        : "This movement’s bookmarks could not be read.";
    }
    edit();
    for (const item of items) {
      const row = document.createElement("li");
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "btn";
      jump.textContent = "Go to " + describe(item);
      for (const label of [marks.get(item.annotation ?? "")?.label, item.note]) {
        if (!label) continue;
        const text = document.createElement("span");
        text.textContent = label;
        jump.append(text);
      }
      jump.onclick = () => {
        // Consecutive jumps share an origin. A new playback position starts a new visit.
        const loop = viewer.getLoopRange();
        const original = visit && !resume && !loop && current.time === visit.last.time &&
          sameCamera(current.view, visit.last.view)
          ? visit.original : { ...current, playing: resume, loop, bookmark: overlay.current };
        resume = false;
        restorePose(viewer, item);
        overlay.show(item);
        visit = { original, last: item };
        dialog.close();
        toast("Pose restored. Open Bookmarks to return to the original view.");
      };
      const change = document.createElement("button");
      change.type = "button";
      change.className = "btn";
      change.textContent = "Edit";
      change.setAttribute("aria-label", "Edit bookmark at " + describe(item));
      change.onclick = () => { edit(item); note.focus(); };
      row.append(jump, change);
      list.append(row);
    }
    dialog.onclose = () => {
      note.value = "";
      mark.value = "";
      list.replaceChildren();
      if (resume && viewer.getCurrentMotion() === motion) viewer.play();
    };
    dialog.showModal();
  };

  return {
    button,
    loaded(motion: MotionEntry) {
      overlay.show();
      snapshot = undefined;
      visit = null;
      button.hidden = motion.id !== "pull-up" && motion.id !== "scapular-pull-up";
    },
  };
}
