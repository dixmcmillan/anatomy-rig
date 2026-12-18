import type { MotionEntry, MovementViewer } from "./viewer";

type Anchor = ReturnType<MovementViewer["getCameraView"]> & { time: number; phase: string };
type Priority = "normal" | "high";
type Draft = { text: string; priority: Priority; anchor: Anchor | null };
type Change = { motion: string } & (
  | ({ action: "add" } & Draft)
  | { action: "priority"; id: number; priority: Priority }
  | { action: "status"; id: number; status: "resolved" | "open" }
  | { action: "reviewed"; value: boolean }
);
type Note = Draft & { id: number; motion: string; status: "open" | "verify" | "resolved" };
type Snapshot = { reviewed: string[]; comments: Note[] };

const labels = { unreviewed: "Unreviewed", open: "Open", verify: "Ready to verify", reviewed: "Reviewed" };

function button(text: string, onClick: () => void) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = text;
  el.onclick = onClick;
  return el;
}

// Keep every pin reachable, including several comments on exactly the same frame.
function layoutMarkers(track: HTMLElement) {
  const ends: number[] = [];
  for (const pin of track.querySelectorAll("button")) {
    const start = Math.max(0, Math.min(track.clientWidth - 24, Number(pin.dataset.at) * track.clientWidth - 12));
    let row = ends.findIndex(end => end <= start);
    if (row < 0) row = ends.length;
    ends[row] = start + 26;
    pin.style.left = `${start}px`;
    pin.style.top = `${row * 26}px`;
  }
  track.style.height = `${ends.length * 26}px`;
}

/** Attach review controls to the standalone viewer, independent of Studio drafts. */
export function mountReviews(
  viewer: MovementViewer,
  renderLibrary: () => void,
  selectMotion: (entry: MotionEntry) => Promise<void>,
  openDetails: () => void,
) {
  const el = (id: string) => document.getElementById(id)!;
  const panel = el("review-panel");
  const toolbar = el("review-toolbar");
  const track = el("review-markers");
  const list = el("review-list");
  const form = el("review-form") as HTMLFormElement;
  const text = el("review-text") as HTMLTextAreaElement;
  const priority = el("review-priority") as HTMLSelectElement;
  const selectedPriority = () => priority.value === "high" ? "high" : "normal";
  const filter = el("review-filter") as HTMLSelectElement;
  const sort = el("review-sort") as HTMLInputElement;
  const next = el("review-next") as HTMLButtonElement;
  const check = el("review-check") as HTMLButtonElement;
  const pin = el("review-pin");
  const whole = el("review-whole");
  const message = el("review-message");
  const drafts = new Map<string, Draft>();
  const notes = new Map<string, Note[]>();
  let reviewed = new Set<string>();
  let motion: MotionEntry | null = null;
  let anchor: Anchor | null = null;
  let writing = false;
  let requestId = 0;
  let nextDemo: MotionEntry | undefined;

  function outstanding(id: string) {
    return (notes.get(id) ?? []).filter(n => n.status !== "resolved");
  }

  function state(id: string) {
    const active = outstanding(id);
    if (active.some(n => n.status === "open")) return "open";
    if (active.length) return "verify";
    return reviewed.has(id) ? "reviewed" : "unreviewed";
  }

  function high(id: string) {
    return outstanding(id).some(n => n.priority === "high");
  }

  function library(entries: MotionEntry[]) {
    if (panel.hidden) return entries;
    if (sort.checked) entries.sort((a, b) => Number(high(b.id)) - Number(high(a.id)));
    const matches = entries.filter(({ id }) => {
      // A demo can have both an open request and a fix awaiting verification.
      if (filter.value === "verify") return outstanding(id).some(n => n.status === "verify");
      return filter.value === "all" || state(id) === filter.value;
    });
    // Continue past the current demo even when resolving its last comment removes it from the filter.
    const current = entries.findIndex(entry => entry.id === motion?.id);
    nextDemo = entries.slice(current + 1).find(entry => matches.includes(entry)) ?? matches[0];
    next.disabled = !motion || !nextDemo || nextDemo.id === motion.id;
    return matches;
  }

  function badge(id: string) {
    const status = state(id);
    if (status === "unreviewed") return "";
    const active = outstanding(id);
    const verify = active.filter(n => n.status === "verify").length;
    const open = active.length - verify;
    if (!active.length) return labels[status];
    return [high(id) && "High", open && `${open} open`, verify && `${verify} to verify`].filter(Boolean).join(" · ");
  }

  function showComments(open: boolean) {
    panel.hidden = toolbar.hidden = !open;
    el("view-sidebar-content").hidden = open;
    el("comments-tab").setAttribute("aria-pressed", String(open));
    el("muscles-tab").setAttribute("aria-pressed", String(!open));
    if (open) openDetails();
    renderLibrary();
  }

  function context(at: Anchor) {
    const preset = at.preset?.replaceAll("_", " ") ?? "custom view";
    return `${at.time.toFixed(2)}s · ${at.phase} · ${preset}`;
  }

  function setAnchor(value: Anchor | null) {
    anchor = value;
    pin.setAttribute("aria-pressed", String(!!value));
    whole.setAttribute("aria-pressed", String(!value));
    pin.textContent = value ? "Re-pin here" : "Pin current time";
    el("review-context").textContent = value ? context(value) : "";
  }

  function begin() {
    const frame = viewer.getFrameState();
    if (!motion || !frame || writing) return;
    viewer.pause();
    showComments(true);
    setAnchor({ time: frame.time, phase: frame.phaseLabel, ...viewer.getCameraView() });
    text.focus();
  }

  function jump(at: Anchor, link: HTMLButtonElement) {
    showComments(true);
    viewer.pause();
    viewer.setLoopRange(null);
    viewer.seek(at.time);
    viewer.restoreCameraView(at);
    link.focus();
  }

  function render() {
    list.replaceChildren();
    track.replaceChildren();
    const id = motion?.id;
    el("review-count").textContent = id ? String(outstanding(id).length || "") : "";
    form.hidden = check.hidden = !id;
    el("review-state").textContent = id ? labels[state(id)] : "Loading demo…";
    if (!id) return;
    check.hidden = outstanding(id).length > 0;
    check.textContent = reviewed.has(id) ? "Mark unreviewed" : "Mark reviewed";
    const items = notes.get(id) ?? [];
    if (!items.length) list.textContent = "Tap Pin current time or press C to pause and comment.";
    const timed = outstanding(id).filter(n => n.anchor).sort((a, b) => a.anchor!.time - b.anchor!.time);
    const markers: HTMLButtonElement[] = [];
    for (const note of items) {
      const item = document.createElement("article");
      const at = note.anchor;
      if (at) {
        const index = timed.indexOf(note);
        const link = button((index < 0 ? "" : `#${index + 1} · `) + context(at), () => jump(at, link));
        link.className = "review-jump";
        item.append(link);
        if (index >= 0) {
          const marker = button(String(index + 1), () => jump(at, link));
          marker.dataset.at = String(at.time / motion!.duration_s);
          marker.title = `${context(at)} · ${note.text}`;
          marker.setAttribute("aria-label", `Comment ${index + 1} at ${at.time.toFixed(2)}s`);
          markers[index] = marker;
        }
      } else {
        item.append("Whole demo");
      }
      const body = document.createElement("p");
      body.textContent = note.text;
      const actions = document.createElement("div");
      actions.className = "review-row";
      const change = (status: "resolved" | "open") => void sync({ action: "status", motion: id, id: note.id, status });
      if (note.status === "resolved") {
        actions.append("Resolved", button("Reopen", () => change("open")));
      } else {
        const urgent = note.priority === "high";
        const flag = button(urgent ? "High" : "Normal", () => void sync({
          action: "priority", motion: id, id: note.id, priority: urgent ? "normal" : "high",
        }));
        flag.title = "Toggle high priority";
        flag.setAttribute("aria-pressed", String(urgent));
        actions.append(flag);
        if (note.status === "verify") {
          item.append(" · Ready to verify");
          actions.append(button("Reopen", () => change("open")));
        }
        actions.append(button("Resolve", () => change("resolved")));
      }
      item.append(body, actions);
      list.append(item);
    }
    track.append(...markers);
    layoutMarkers(track);
  }

  function setMotion(entry: MotionEntry | null) {
    if (motion) {
      if (text.value || anchor) drafts.set(motion.id, { text: text.value, priority: selectedPriority(), anchor });
      else drafts.delete(motion.id);
    }
    motion = entry;
    const draft = entry && drafts.get(entry.id);
    text.value = draft?.text ?? "";
    priority.value = draft?.priority ?? "normal";
    setAnchor(draft?.anchor ?? null);
    message.textContent = "";
    render();
    if (entry) renderLibrary();
  }

  async function sync(update?: Change) {
    if (writing) return;
    const request = ++requestId;
    writing = !!update;
    panel.inert = writing;
    try {
      const response = await fetch("/api/reviews", {
        cache: "no-store",
        redirect: "error",
        mode: "same-origin",
        method: update ? "POST" : "GET",
        headers: { "X-Movement-Review": "1", "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      if (!response.ok) throw new Error("Review request failed");
      const snapshot: Snapshot = await response.json();
      if (request !== requestId) return;
      reviewed = new Set(snapshot.reviewed);
      notes.clear();
      for (const note of snapshot.comments) {
        if (!notes.has(note.motion)) notes.set(note.motion, []);
        notes.get(note.motion)!.push(note);
      }
      if (update?.action === "add") {
        drafts.delete(update.motion);
        if (motion?.id === update.motion) {
          form.reset();
          setAnchor(null);
        }
      }
      message.textContent = update && update.motion === motion?.id ? "Saved" : "";
      render();
      renderLibrary();
    } catch {
      if (request === requestId) {
        message.textContent = update ? "Could not save. Refresh and retry." : "Could not load comments. Retry with Refresh.";
      }
    } finally {
      if (request === requestId) {
        writing = false;
        panel.inert = false;
      }
    }
  }

  el("app").classList.add("reviews-enabled");
  el("comments-tab").onclick = () => {
    showComments(true);
    void sync();
  };
  el("muscles-tab").onclick = () => showComments(false);
  el("review-refresh").onclick = () => void sync();
  window.addEventListener("focus", () => void sync());
  pin.onclick = begin;
  whole.onclick = () => setAnchor(null);
  form.oninput = () => { message.textContent = ""; };
  form.onsubmit = event => {
    event.preventDefault();
    if (!motion) return;
    if (!text.value.trim()) {
      message.textContent = "Enter a comment before saving.";
      return;
    }
    void sync({ action: "add", motion: motion.id, text: text.value, priority: selectedPriority(), anchor });
  };
  check.onclick = () => {
    if (motion) void sync({ action: "reviewed", motion: motion.id, value: !reviewed.has(motion.id) });
  };
  filter.onchange = sort.onchange = renderLibrary;
  next.onclick = () => {
    if (nextDemo) void selectMotion(nextDemo);
  };
  new ResizeObserver(() => layoutMarkers(track)).observe(track);
  void sync();
  return {
    setMotion, begin, library, badge,
    get filterLabel() {
      return panel.hidden || filter.value === "all" ? "" : filter.selectedOptions[0].text;
    },
    clearFilter() {
      filter.value = "all";
    },
  };
}
