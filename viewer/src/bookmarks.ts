import { isCameraPreset, type CameraPreset, type MotionEntry } from "./registry";
import type { CameraView } from "./share";
import type { MovementViewer } from "./viewer";

type Pose = { time: number; view: CameraView };
type Bookmark = Pose & { note: string };
type Original = Pose & { playing: boolean; loop: ReturnType<MovementViewer["getLoopRange"]> };

function vector(value: unknown): value is number[] {
  return Array.isArray(value) && value.length === 3 &&
    value.every(n => typeof n === "number" && Math.abs(n) <= 20);
}

export function readBookmarks(raw: string | null, duration: number): Bookmark[] {
  if (raw === null) return [];
  const items = JSON.parse(raw);
  if (!Array.isArray(items)) throw new Error("Invalid bookmark list");
  return items.filter(item => {
    const view = item?.view;
    return typeof item?.note === "string" && item.note.length <= 160 &&
      typeof item.time === "number" && item.time >= 0 && item.time <= duration &&
      view && (view.preset === null || isCameraPreset(view.preset)) &&
      vector(view.position) && vector(view.target) &&
      Math.hypot(...view.position.map((n: number, i: number) => n - view.target[i])) > 0.1;
  });
}

/** A bookmark always recalls the captured coordinates, even midway through a preset transition. */
export function restorePose(viewer: MovementViewer, { time, view }: Pose) {
  viewer.pause();
  viewer.setLoopRange(null);
  viewer.seek(time);
  viewer.restoreCameraView(view, true);
  if (view.preset) {
    const fitted = viewer.getCameraView();
    if (view.position.some((n, i) => Math.abs(n - fitted.position[i]) > 1e-6 ||
        Math.abs(view.target[i] - fitted.target[i]) > 1e-6)) {
      viewer.restoreCameraView({ ...view, preset: null }, true);
    }
  }
}

export function mountBookmarks(
  viewer: MovementViewer, toast: (message: string) => void, presets: { id: CameraPreset; label: string }[],
) {
  const button = document.querySelector<HTMLButtonElement>("#btn-bookmarks")!;
  const dialog = document.querySelector<HTMLDialogElement>("#bookmarks")!;
  const form = dialog.querySelector("form")!;
  const note = dialog.querySelector<HTMLInputElement>("#bookmark-note")!;
  const save = dialog.querySelector<HTMLButtonElement>("#save-bookmark")!;
  const actions = dialog.querySelector<HTMLElement>("#bookmark-actions")!;
  const list = dialog.querySelector("ul")!;
  const status = dialog.querySelector<HTMLElement>("#bookmark-status")!;
  const back = dialog.querySelector<HTMLButtonElement>("#return-to-pose")!;
  const reset = dialog.querySelector<HTMLButtonElement>("#reset-bookmarks")!;
  let original: Original | null = null;

  document.getElementById("close-bookmarks")!.onclick = () => dialog.close();

  button.onclick = () => {
    const motion = viewer.getCurrentMotion()!;
    const key = "anatomy-rig.poses.v1." + motion.id;
    const current = { time: viewer.getFrameState()!.time, view: viewer.getCameraView() };
    let resume = viewer.isPlaying();
    viewer.pause();

    function describe({ time, view }: Pose) {
      const phase = [...motion.phases].reverse().find(p => p.t <= time + 1e-4);
      const camera = presets.find(p => p.id === view.preset)?.label ?? "Custom view";
      const seconds = time.toFixed(3).replace(/0$/, "");
      return [seconds + " s", phase?.label, camera].filter(Boolean).join(" · ");
    }

    let raw: string | null = null;
    let items: Bookmark[] = [];
    let editing: Bookmark | undefined;
    function edit(item?: Bookmark) {
      editing = item;
      document.getElementById("bookmark-pose")!.textContent = describe(item ?? current);
      note.value = item?.note ?? "";
      save.textContent = item ? "Save note" : "Save pose";
      actions.hidden = !item;
    }

    function write(next: Bookmark[], message: string) {
      try {
        if (localStorage.getItem(key) !== raw) {
          status.textContent = "Bookmarks changed in another tab. Reopen to refresh.";
          return;
        }
        if (next.length) localStorage.setItem(key, JSON.stringify(next));
        else localStorage.removeItem(key);
      } catch {
        status.textContent = "Could not save changes. Check browser storage and try again.";
        return;
      }
      dialog.close();
      toast(message);
    }

    form.onsubmit = event => {
      event.preventDefault();
      const text = note.value.trim();
      if (editing) write(items.map(b => b === editing ? { ...b, note: text } : b), "Note saved");
      else write([{ ...current, note: text }, ...items], "Pose saved");
    };
    document.getElementById("cancel-bookmark-edit")!.onclick = () => { edit(); note.focus(); };
    document.getElementById("remove-bookmark")!.onclick = () => write(items.filter(b => b !== editing), "Bookmark removed");

    back.hidden = !original;
    back.onclick = () => {
      if (!original) return;
      restorePose(viewer, original);
      viewer.setLoopRange(original.loop);
      resume = original.playing;
      original = null;
      dialog.close();
    };

    status.textContent = "";
    reset.hidden = true;
    reset.onclick = () => write([], "Unreadable bookmarks cleared");
    save.disabled = note.disabled = false;
    try {
      raw = localStorage.getItem(key);
      items = readBookmarks(raw, motion.duration_s);
    } catch {
      save.disabled = note.disabled = true;
      reset.hidden = raw === null;
      status.textContent = reset.hidden
        ? "Cannot read bookmarks. Check this site's browser storage."
        : "This movement’s bookmarks could not be read.";
    }
    edit();
    for (const item of items) {
      const row = document.createElement("li");
      const jump = document.createElement("button");
      jump.className = "btn";
      jump.textContent = "Go to " + describe(item);
      if (item.note) {
        const text = document.createElement("span");
        text.textContent = item.note;
        jump.append(text);
      }
      jump.onclick = () => {
        original ??= { ...current, playing: resume, loop: viewer.getLoopRange() };
        resume = false;
        restorePose(viewer, item);
        dialog.close();
        toast("Pose restored. Open Bookmarks to return to the original view.");
      };
      const change = document.createElement("button");
      change.className = "btn";
      change.textContent = "Edit";
      change.setAttribute("aria-label", "Edit bookmark at " + describe(item));
      change.onclick = () => { edit(item); note.focus(); };
      row.append(jump, change);
      list.append(row);
    }
    dialog.onclose = () => {
      note.value = "";
      list.replaceChildren();
      if (resume && viewer.getCurrentMotion() === motion) viewer.play();
    };
    dialog.showModal();
  };

  return {
    button,
    loaded(motion: MotionEntry) {
      original = null;
      button.hidden = motion.id !== "pull-up" && motion.id !== "scapular-pull-up";
    },
  };
}
