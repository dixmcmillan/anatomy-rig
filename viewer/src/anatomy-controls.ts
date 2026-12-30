import { hasHipCutaway } from "./features";
import type { HipStructure, HipView } from "./hip";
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
const hip = {
  pelvis: ["Pelvis", "The pelvic ring carries both sockets. Watch its top edge tip forward as you squat."],
  acetabulum: ["Acetabulum", "This cup in the pelvis receives the femoral head. It tips with the pelvis."],
  femur: ["Femur", "The thigh bone turns in the socket. Follow its shaft to see where the knee travels."],
  head: ["Femoral head", "The rounded end of the femur turns inside the socket. Its center stays with the pelvis."],
  neck: ["Femoral neck", "This angled bridge joins the head to the shaft. Watch it turn as the thigh rotates."],
} satisfies Record<HipStructure, string[]>;
const parts = { ...muscles, ...lat, ...hip };
type Region = "hip" | "shoulder";

export function mountAnatomyControls(viewer: MovementViewer) {
  const entry = document.getElementById("anatomy-entry")!;
  const openHip = document.querySelector<HTMLButtonElement>("#open-hip")!;
  const openShoulder = document.querySelector<HTMLButtonElement>("#open-shoulder")!;
  const host = document.getElementById("canvas-host")!;
  const originalLabel = host.getAttribute("aria-label")!;
  const tools = document.getElementById("anatomy-tools")!;
  const close = document.getElementById("close-anatomy")!;
  const frame = document.getElementById("frame-anatomy")!;
  const side = document.querySelector<HTMLSelectElement>("#anatomy-side")!;
  const part = document.querySelector<HTMLSelectElement>("#anatomy-part")!;
  const note = document.getElementById("anatomy-note")!;
  const angles = document.getElementById("hip-angles")!;
  const [tilt, thigh] = angles.querySelectorAll("b");
  const latToggle = document.getElementById("shoulder-lat")!;
  const layers = tools.querySelectorAll<HTMLButtonElement>("[data-layer]");
  let layer: ShoulderView["layer"] = "bones";
  let showLat = false;
  let region: Region = "shoulder";
  const sides: Record<Region, HipView["side"]> = { hip: "right", shoulder: "right" };
  let focus: ShoulderStructure | HipStructure | undefined;
  let request = 0;
  let previous: string | undefined;

  function update() {
    note.textContent = focus ? parts[focus][1]
      : region === "hip" ? "Blue follows the pelvis. Gold follows the thigh. Tap to isolate."
      : showLat ? "The purple layer illustrates the lat. Tap to isolate."
      : layer === "muscles" ? "Pale tips show the cuff tendons. Tap to isolate."
      : "Tap a structure to isolate it.";
    part.value = focus ?? "";
    return region === "hip"
      ? viewer.setHipCutaway({ side: sides.hip, focus: focus as HipStructure | undefined })
      : viewer.setShoulderCutaway({ layer, side: sides.shoulder, focus: focus as ShoulderStructure | undefined, showLat });
  }

  function setLayer(next: ShoulderView["layer"]) {
    layer = next;
    const isHip = region === "hip";
    const visible = isHip ? hip : { ...(layer === "bones" ? bones : muscles), ...(showLat ? lat : {}) };
    if (focus && !(focus in visible)) focus = undefined;
    angles.hidden = !isHip;
    latToggle.hidden = isHip;
    latToggle.setAttribute("aria-pressed", String(showLat));
    for (const button of layers) {
      button.hidden = isHip;
      button.setAttribute("aria-pressed", String(button.dataset.layer === layer));
    }
    part.replaceChildren(new Option("All structures", ""));
    for (const [id, [label]] of Object.entries(visible)) part.add(new Option(label, id));
    return update();
  }

  async function show(next: Region) {
    const seq = ++request;
    if (next !== region) focus = undefined;
    region = next;
    const open = region === "hip" ? openHip : openShoulder;
    const title = region === "hip" ? "Hip anatomy" : "Shoulder anatomy";
    side.value = region + "-" + sides[region];
    openShoulder.disabled = openHip.disabled = side.disabled = part.disabled = true;
    try {
      await setLayer(layer);
      if (seq !== request) return;
      host.setAttribute("aria-label", `3D ${region} anatomy. Select a structure to isolate it. Use arrows to orbit and plus or minus to zoom.`);
      open.textContent = title;
      tools.setAttribute("aria-label", title);
      frame.setAttribute("aria-label", frame.title = `Recenter ${region}`);
      close.setAttribute("aria-label", close.title = `Close ${region} anatomy`);
      tools.hidden = false;
      entry.hidden = true;
      side.disabled = false;
      side.focus({ preventScroll: true });
    } catch {
      if (seq === request) {
        hide();
        open.textContent = `Retry ${region} anatomy`;
      }
    } finally {
      if (seq === request) openShoulder.disabled = openHip.disabled = part.disabled = false;
    }
  }

  function hide() {
    if (tools.hidden && !openShoulder.disabled) return;
    ++request;
    openShoulder.disabled = openHip.disabled = side.disabled = part.disabled = false;
    if (region === "hip") void viewer.setHipCutaway(null);
    else void viewer.setShoulderCutaway(null);
    focus = undefined;
    host.setAttribute("aria-label", originalLabel);
    tools.hidden = true;
    entry.hidden = false;
  }

  openHip.onclick = () => show("hip");
  openShoulder.onclick = () => show("shoulder");
  close.onclick = () => { hide(); (region === "hip" ? openHip : openShoulder).focus(); };
  latToggle.onclick = () => {
    showLat = !showLat;
    focus = undefined;
    void setLayer(layer);
  };
  side.onchange = () => {
    const next = side.value.startsWith("hip-") ? "hip" : "shoulder";
    sides[next] = side.value.endsWith("-left") ? "left" : "right";
    void show(next);
  };
  for (const button of layers) button.onclick = () => setLayer(button.dataset.layer as ShoulderView["layer"]);
  frame.onclick = () => region === "hip" ? viewer.frameHip() : viewer.frameShoulder();
  part.onchange = () => {
    focus = part.value as keyof typeof parts || undefined;
    void update();
  };

  return {
    show, hide,
    ready() {
      const id = viewer.getCurrentMotion()?.id;
      if (id && previous !== id) {
        previous = id;
        const pilot = hasHipCutaway(id);
        if (!pilot && region === "hip") hide();
        openHip.hidden = !pilot;
        entry.hidden = !tools.hidden;
        side.replaceChildren();
        for (const joint of pilot ? ["hip", "shoulder"] : ["shoulder"]) {
          side.add(new Option("Right " + joint, joint + "-right"));
          side.add(new Option("Left " + joint, joint + "-left"));
        }
        side.value = region + "-" + sides[region];
      }
      if (tools.hidden || region !== "hip") return;
      const values = viewer.getHipAngles();
      if (!values) return;
      const a = Math.round(values.tilt) + "°", b = Math.round(values.thigh) + "°";
      if (tilt.textContent !== a) tilt.textContent = a;
      if (thigh.textContent !== b) thigh.textContent = b;
    },
    pick(x: number, y: number) {
      if (tools.hidden) return false;
      if (side.disabled) return true;
      const hit = region === "hip" ? viewer.pickHipStructure(x, y) : viewer.pickShoulderStructure(x, y);
      focus = hit && hit !== focus ? hit : undefined;
      void update();
      return true;
    },
  };
}
