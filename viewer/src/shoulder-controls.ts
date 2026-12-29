import type { MovementViewer } from "./viewer";
import type { ShoulderStructure, ShoulderView } from "./shoulder";

const bones = {
  scapula: ["Scapula", "The shoulder blade carries the socket. Watch its lower tip move as the arm rises."],
  clavicle: ["Clavicle", "The collarbone links the shoulder blade to the breastbone. Look from the front."],
  humerus: ["Humerus", "The rounded head of the upper arm turns in the socket of the shoulder blade."],
  ribs: ["Ribs", "The ribs form the curved surface that the shoulder blade slides over."],
};
const muscles = {
  ...bones,
  supraspinatus: ["Supraspinatus", "This cuff muscle passes under the bony roof of the shoulder and helps raise the arm."],
  infraspinatus: ["Infraspinatus", "This broad cuff muscle on the back of the blade helps turn the arm outward."],
  teresMinor: ["Teres minor", "This narrow cuff muscle just below infraspinatus also helps turn the arm outward."],
  subscapularis: ["Subscapularis", "This cuff muscle faces the ribs and helps turn the arm inward."],
  serratus: ["Serratus anterior", "This muscle runs from the ribs to the inner edge of the blade and helps rotate it upward."],
};

const lat = { latissimus: ["Latissimus dorsi", "The lat fans out over the lower back. Follow its tendon to the upper arm as you reach."] };
const parts = { ...muscles, ...lat };

export function mountShoulderControls(viewer: MovementViewer) {
  const open = document.querySelector<HTMLButtonElement>("#open-shoulder")!;
  const host = document.getElementById("canvas-host")!;
  const originalLabel = host.getAttribute("aria-label")!;
  const tools = document.getElementById("shoulder-tools")!;
  const close = document.getElementById("close-shoulder")!;
  const side = document.querySelector<HTMLSelectElement>("#shoulder-side")!;
  const part = document.querySelector<HTMLSelectElement>("#shoulder-part")!;
  const note = document.getElementById("shoulder-note")!;
  const latToggle = document.getElementById("shoulder-lat")!;
  const layers = tools.querySelectorAll<HTMLButtonElement>("[data-layer]");
  let layer: ShoulderView["layer"] = "bones";
  let showLat = false;
  let focus: ShoulderStructure | undefined;

  function update() {
    note.textContent = focus ? parts[focus][1]
      : showLat ? "The purple layer illustrates the lat. Tap to isolate."
      : layer === "muscles" ? "Pale tips show the cuff tendons. Tap to isolate."
      : "Tap a structure to isolate it.";
    part.value = focus ?? "";
    return viewer.setShoulderCutaway({ layer, side: side.value as ShoulderView["side"], focus, showLat });
  }

  function setLayer(next: ShoulderView["layer"]) {
    layer = next;
    const visible = { ...(layer === "bones" ? bones : muscles), ...(showLat ? lat : {}) };
    if (focus && !(focus in visible)) focus = undefined;
    latToggle.setAttribute("aria-pressed", String(showLat));
    for (const button of layers) button.setAttribute("aria-pressed", String(button.dataset.layer === layer));
    part.replaceChildren(new Option("All structures", ""));
    for (const [id, [label]] of Object.entries(visible)) part.add(new Option(label, id));
    return update();
  }

  let request = 0;
  async function show() {
    const seq = ++request;
    open.disabled = true;
    try {
      await setLayer(layer);
      if (seq !== request) return;
      host.setAttribute("aria-label", "3D shoulder anatomy. Select a structure to isolate it. Use arrows to orbit and plus or minus to zoom.");
      tools.hidden = false;
      open.hidden = true;
      side.focus();
    } catch {
      if (seq === request) open.textContent = "Retry shoulder anatomy";
    } finally {
      if (seq === request) open.disabled = false;
    }
  }
  function hide() {
    if (tools.hidden && !open.disabled) return;
    ++request;
    open.disabled = false;
    void viewer.setShoulderCutaway(null);
    focus = undefined;
    host.setAttribute("aria-label", originalLabel);
    tools.hidden = true;
    open.hidden = false;
  }
  open.onclick = show;
  close.onclick = () => { hide(); open.focus(); };
  latToggle.onclick = () => {
    showLat = !showLat;
    focus = undefined;
    void setLayer(layer);
  };
  side.onchange = update;
  for (const button of layers) button.onclick = () => setLayer(button.dataset.layer as ShoulderView["layer"]);
  document.getElementById("frame-shoulder")!.onclick = () => viewer.frameShoulder();
  part.onchange = () => {
    focus = part.value as ShoulderStructure || undefined;
    void update();
  };

  return {
    show, hide,
    ready() { if (tools.hidden && open.hidden) open.hidden = false; },
    pick(x: number, y: number) {
      if (tools.hidden) return false;
      const hit = viewer.pickShoulderStructure(x, y);
      focus = hit && hit !== focus ? hit : undefined;
      void update();
      return true;
    },
  };
}
