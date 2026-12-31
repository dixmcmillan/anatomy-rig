import type { AnkleStructure, AnkleView } from "./ankle";
import { hasAnkleCutaway, hasHipCutaway, hasKneeCutaway, hasSpineCutaway } from "./features";
import type { HipStructure, HipView } from "./hip";
import type { KneeStructure, KneeView } from "./knee";
import type { MovementViewer } from "./viewer";
import type { ShoulderStructure, ShoulderView } from "./shoulder";
import { intervals } from "./spine-levels";
import type { SpineStructure, SpineView } from "./spine";

const spine = {
  pelvis: ["Pelvis", "Blue tips with the sacrum. Zero is upright. Forward is +, back is −."],
  sacrum: ["Sacrum", "This wedge moves with the hip bones. The spine sits on top of it."],
  lumbar: ["Lumbar spine", "Two controls turn five gold bones. Watch the low back round (+) or arch (−)."],
  thoracic: ["Thoracic spine", "Three controls turn twelve coral bones. Watch the upper back round (+) or extend (−)."],
};
const discs = Object.fromEntries(intervals.map(id => [
  id, [id.replace("-", "–") + " disc", id === "L5-S1" ? "Model gap above the sacrum" :
    id === "T12-L1" ? "Model gap where coral meets gold" : "Model gap between endplates"],
]));
const spineLayers = {
  bones: spine,
  discs: { ...discs, ...spine },
  erectors: {
    longissimusLeft: ["L · Longissimus", "Follow the pale ends from the sacrum to the left transverse process of T3."],
    longissimusRight: ["R · Longissimus", "Follow the pale ends from the sacrum to the right transverse process of T3."],
    iliocostalisLeft: ["L · Iliocostalis", "The outer slip runs from the left iliac crest to the transverse process of L1."],
    iliocostalisRight: ["R · Iliocostalis", "The outer slip runs from the right iliac crest to the transverse process of L1."],
    ...spine,
  },
  multifidus: {
    multifidusLowerLeft: ["Left · Lower", "Follow the lowest bundle from the sacrum to the left side of the L4 spinous process."],
    multifidusLowerRight: ["Right · Lower", "Follow the lowest bundle from the sacrum to the right side of the L4 spinous process."],
    multifidusUpperLeft: ["Left · Upper", "From a left transverse process, trace inward to the spinous process three levels up."],
    multifidusUpperRight: ["Right · Upper", "From a right transverse process, trace inward to the spinous process three levels up."],
    ...spine,
  },
  ligaments: {
    anterior: ["Anterior (ALL)", "Anterior longitudinal ligament. Follow the ivory band down the front of the vertebral bodies."],
    posterior: ["Posterior (PLL)", "Posterior longitudinal ligament. Pink follows the backs of the bodies inside the spinal canal."],
    supraspinous: ["Supraspinous", "Trace the green ligament along the tips of the spinous processes, down to L4."],
    interspinous: ["Interspinous", "These violet sheets connect neighboring spinous processes in the lower back."],
    ...discs, ...spine,
  },
} satisfies Record<NonNullable<SpineView["layer"]>, Partial<Record<SpineStructure, string[]>>>;

function spineNote(id: string | undefined, layer: SpineView["layer"]) {
  if (layer === "erectors") return "Pick a long red column or a shorter orange slip. Colors show anatomy only.";
  if (layer === "multifidus") return "Pick a deep bundle. Each runs inward across two or three levels.";
  if (layer === "ligaments") return "Ivory runs in front of the bodies, pink behind. Green and violet connect the spinous processes.";
  if (layer === "discs") {
    if (id === "cat-cow") return "Pick a blue disc. Its front narrows in Cat and its back narrows in Cow.";
    if (id === "lumbar-roll-up") return "Select L5–S1 above the sacrum. Which edge opens as the pelvis lifts?";
    if (id === "wall-reach-hip-hinge") return "Select L5–S1. Compare both gaps at the start and at the wall. Do they change?";
    if (id === "prone-press-up") return "Select L5–S1. Its front opens and its back narrows as the chest lifts.";
    return "Select a blue disc. How much do its edges change as the pelvis tips forward?";
  }
  if (id === "cat-cow") return "Watch the pelvis tip as the gold and coral curves round (+) and extend (−).";
  if (id === "lumbar-roll-up") return "Watch the pelvis lift. Does the gold lower back round (+) or extend (−)?";
  if (id === "wall-reach-hip-hinge") return "At 2.5 s the hips reach the wall. The blue pelvis tips forward while the gold lower back keeps its curve.";
  if (id === "prone-press-up") return "Does the pelvis lift? Watch the blue bones stay down while the gold and coral curves extend (−).";
  return "Compare the forward tip of the pelvis with the small bends in gold and coral.";
}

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
};
const knee = {
  patella: ["Patella", "The kneecap glides down the thigh bone as you bend and back up as you straighten."],
  groove: ["Trochlear groove", "This channel between the ridges on the front of the femur guides the kneecap."],
  femur: ["Femur", "The rounded condyles at the end of the thigh bone face the top of the shin."],
  tibia: ["Tibia", "The top of the shin forms a shelf under the thigh bone. Follow the blue shaft toward the ankle."],
  fibula: ["Fibula", "This slender bone moves with the outer shin. Its head sits below the knee, beside the tibia."],
};
const ankle = {
  talus: ["Talus", "The dome of this bone fits between the two ankle bumps. Watch it turn with the heel."],
  calcaneus: ["Calcaneus", "The heel bone sits under the talus. Compare its height with the ball of the foot."],
  tibia: ["Tibia", "The broad shin bone forms the roof and inner wall of the ankle socket."],
  fibula: ["Fibula", "The slender outer bone ends at the outer ankle bump. It follows the shin here."],
  navicular: ["Navicular", "On the big toe side, this bone links the head of the talus to the three cuneiforms."],
  cuboid: ["Cuboid", "Follow the outer edge from the heel through this bone to the fourth and fifth metatarsals."],
  cuneiforms: ["Cuneiforms", "These three wedges sit between the navicular and the first three metatarsals."],
  metatarsals: ["Metatarsals", "Five long bones fan toward the toes. Their rounded ends form the ball of the foot."],
  hallux: ["Big toe", "The big toe has two bones. Follow the first metatarsal to find their base."],
  toes: ["Lesser toes", "Each smaller toe has three bones. The two farthest from the ankle move together here."],
};
const tendon = {
  achilles: ["Achilles tendon", "The calf tendon spreads across the back of the heel. Watch the gold bone carry its lower end."],
};
const fascia = {
  plantarFascia: ["Plantar fascia", "Five slips wrap under the ball of the foot to the toe bases. Watch them turn with the toes."],
};
const lateral = {
  atfl: ["ATFL", "Anterior talofibular ligament. From the front of the outer ankle bump to the side of the talus."],
  cfl: ["CFL", "Calcaneofibular ligament. Follow the lower tip of the fibula down to the outer heel."],
  ptfl: ["PTFL", "Posterior talofibular ligament. Look behind the fibula to see where it meets the back of the talus."],
};
const medial = {
  tibionavicular: ["Tibionavicular", "This front band of the deltoid reaches from the inner shin to the navicular above the arch."],
  tibiocalcaneal: ["Tibiocalcaneal", "Follow this band from the inner ankle bump to the shelf on the heel bone beneath the talus."],
  posteriorTibiotalar: ["Posterior tibiotalar", "This rear band of the deltoid runs from the inner shin to the back of the talus."],
};
const ankleLayers = {
  bones: ankle, achilles: { ...tendon, ...ankle }, fascia: { ...fascia, ...ankle },
  lateral: { ...lateral, ...ankle }, medial: { ...medial, ...ankle },
} satisfies Record<NonNullable<AnkleView["layer"]>, Partial<Record<AnkleStructure, string[]>>>;

function ankleNote(id: string | undefined, side: AnkleView["side"], layer: AnkleView["layer"]) {
  if (id === "seated-ankle-cars") {
    if (side === "left") return "This foot stays on the floor. Switch to the right ankle to see the circle.";
    if (layer === "bones") return "Watch the big toe. Sole in, point, sole out. At 5 s it reverses. The talus and heel turn together.";
    if (layer === "fascia") return "Watch the green fan turn with the whole foot. Compare 2 s with 4 s, then 6 s with 8 s.";
  }
  const raise = id === "standing-calf-raise";
  if (raise && layer === "achilles") return "Watch the heel carry the tendon’s lower end up behind the steady shin.";
  if (raise && layer === "bones") return "Does the shin tip? Watch it hold still while the gold heel rises around the ball of the foot.";
  if (raise || id?.endsWith("-heel-drop-off-a-step")) {
    if (layer === "achilles") return "Watch the heel carry the tendon’s lower end below the step and back up.";
    if (layer === "fascia") return "Watch the five green slips turn under the ball of the foot as the heel rises.";
  }
  if (layer === "achilles") return "Follow the pale tendon down the calf. Where does it meet the gold heel?";
  if (layer === "fascia") return "Look up under the arch. Follow the green fan from the heel to all five toe bases.";
  if (layer === "lateral") return "From the outer ankle, follow gold and pink to the talus. The green band reaches the heel.";
  if (layer === "medial") return "Three bands of the deltoid fan out from the inner shin. Which one reaches the arch?";
  if (id === "ankle-pump") return side === "right"
    ? "The shin holds still. The foot points away (−) then lifts toward the shin (+)."
    : "This foot rests on the floor. Switch to the right ankle to watch the pump.";
  if (id === "knee-to-wall-ankle-rock") return side === "right"
    ? "The foot stays level as the blue shin tips over the red talus."
    : "The trailing foot points back. Switch to the right ankle for the rock.";
  return "Watch the gold heel drop below the step while the ball of the foot stays supported.";
}

const extensor = {
  quadricepsTendon: ["Quadriceps tendon", "Follow the thigh muscles into the pale tendon. Its lower end follows the top of the kneecap."],
  patellarLigament: ["Patellar ligament", "From the tip of the kneecap to the bump on the front of the shin. Watch the shin end swing."],
};
const inside = {
  medialMeniscus: ["Medial meniscus", "The inner crescent follows the tibia. Its two ends stay rooted on top of the bone."],
  lateralMeniscus: ["Lateral meniscus", "The outer crescent has two roots on the tibia. Its rim slides back a little farther as you bend."],
  acl: ["ACL", "Anterior cruciate ligament. Trace it from the front of the tibia up to the outer femoral condyle."],
  pcl: ["PCL", "Posterior cruciate ligament. Follow it from the back of the tibia to the inner femoral condyle."],
};
const kneeLayers = {
  bones: knee, extensor: { ...extensor, ...knee }, inside: { ...inside, ...knee },
};
function kneeNote(id: string | undefined, side: KneeView["side"], layer: KneeView["layer"]) {
  if (id === "reverse-lunge" && layer === "extensor") return side === "left"
    ? "Front leg. Trace the pale tendon to the kneecap and the peach ligament to the shin."
    : "Rear leg. At 2.4 s, follow the peach ligament under the shin. Isolate it to see where it attaches.";
  if (layer === "extensor") return "Follow the pale tendon to the red kneecap, then the peach ligament to the shin.";
  if (layer === "inside") return "The gold ACL and pink PCL cross between the two crescents. Orbit above to see both menisci.";
  if (id === "reverse-lunge") return side === "left"
    ? "Front leg. At 2.4 s the kneecap faces forward. Switch to the right knee at the same instant."
    : "Rear leg. Watch the kneecap turn toward the floor as the shin swings back.";
  if (id === "long-arc-knee-extension") return side === "right"
    ? "The thigh stays level. Watch the blue shin swing and the red kneecap slide up the thigh."
    : "This foot stays down. Switch to the right knee to see the free shin swing.";
  if (id === "forward-step-down" && side === "right") {
    return "Follow the shin as the free heel reaches forward. Switch to the left knee for the stance leg.";
  }
  return "With the foot planted, watch the gold thigh tip and the red kneecap slide down it.";
}

const glutes = {
  gluteusMaximus: ["Gluteus maximus", "From the back of the pelvis to the IT band and upper femur. It extends the hip."],
  gluteusMedius: ["Gluteus medius", "From the outer ilium to the side of the greater trochanter. It helps lift the thigh sideways."],
  gluteusMinimus: ["Gluteus minimus", "From the outer ilium to the front of the greater trochanter. It helps turn the thigh inward."],
};
const rotators = {
  piriformis: ["Piriformis", "From the front of the sacrum to the top of the greater trochanter. It helps turn the thigh outward with the hip extended."],
  superiorGemellus: ["Superior gemellus", "From the ischial spine to the obturator internus tendon. It helps turn the thigh outward."],
  obturatorInternus: ["Obturator internus", "From the inner pelvic wall to the inside of the greater trochanter. It helps turn the thigh outward."],
  inferiorGemellus: ["Inferior gemellus", "From the sit bone to the obturator internus tendon. It helps turn the thigh outward."],
  quadratusFemoris: ["Quadratus femoris", "From the sit bone to the ridge between the trochanters on the back of the femur. It helps turn the thigh outward."],
};
const hipLayers = {
  bones: hip, glutes: { ...hip, ...glutes }, deep: { ...hip, ...rotators },
};
function hipNote(id: string | undefined, layer: HipView["layer"]) {
  if (layer === "glutes") return "Tap a muscle to see its attachments. Choose Deep rotators to see beneath it.";
  if (layer === "deep") return "Follow the pale tips as the thigh turns. Tap a deep rotator to isolate it.";
  if (id === "hip-led-squat") return "At 2.6 s, watch the blue pelvis tip forward. How far does the gold thigh turn relative to it?";
  if (id === "bodyweight-squat") return "Compare the blue pelvis at 1.85 s with Hip-Led Squat at 2.6 s. Which tips farther?";
  return "Blue follows the pelvis. Gold follows the thigh. Tap to isolate.";
}

type Region = "spine" | "ankle" | "hip" | "knee" | "shoulder";
type Structure = SpineStructure | AnkleStructure | ShoulderStructure | HipStructure | KneeStructure;

export function mountAnatomyControls(viewer: MovementViewer) {
  const entry = document.getElementById("anatomy-entry")!;
  const buttons = {
    spine: document.querySelector<HTMLButtonElement>("#open-spine")!,
    ankle: document.querySelector<HTMLButtonElement>("#open-ankle")!,
    hip: document.querySelector<HTMLButtonElement>("#open-hip")!,
    knee: document.querySelector<HTMLButtonElement>("#open-knee")!,
    shoulder: document.querySelector<HTMLButtonElement>("#open-shoulder")!,
  };
  const joints = Object.keys(buttons) as Region[];
  const host = document.getElementById("canvas-host")!;
  const originalLabel = host.getAttribute("aria-label")!;
  const tools = document.getElementById("anatomy-tools")!;
  const close = document.getElementById("close-anatomy")!;
  const frame = document.getElementById("frame-anatomy")!;
  const side = document.querySelector<HTMLSelectElement>("#anatomy-side")!;
  const spineSelect = document.querySelector<HTMLSelectElement>("#spine-layer")!;
  const gap = document.getElementById("spine-gap")!;
  const hipSelect = document.querySelector<HTMLSelectElement>("#hip-layer")!;
  const ankleSelect = document.querySelector<HTMLSelectElement>("#ankle-layer")!;
  const kneeSelect = document.querySelector<HTMLSelectElement>("#knee-layer")!;
  const part = document.querySelector<HTMLSelectElement>("#anatomy-part")!;
  const note = document.getElementById("anatomy-note")!;
  const angles = document.getElementById("hip-angles")!;
  const kneeAngles = document.getElementById("knee-angles")!;
  const spineAngles = document.getElementById("spine-angles")!;
  const [pelvis, lumbar, thoracic] = spineAngles.querySelectorAll("b");
  const ankleAngles = document.getElementById("ankle-angles")!;
  const [flexion, pitch, sole, incline] = ankleAngles.querySelectorAll("b");
  const [bend, femur, shin] = kneeAngles.querySelectorAll("b");
  const [tilt, thigh] = angles.querySelectorAll("b");
  const latToggle = document.getElementById("shoulder-lat")!;
  const layers = tools.querySelectorAll<HTMLButtonElement>("[data-layer]");
  let shoulderLayer: ShoulderView["layer"] = "bones";
  let spineLayer: NonNullable<SpineView["layer"]> = "bones";
  let hipLayer: NonNullable<HipView["layer"]> = "bones";
  let ankleLayer: NonNullable<AnkleView["layer"]> = "bones";
  let kneeLayer: NonNullable<KneeView["layer"]> = "bones";
  let showLat = false;
  let region: Region = "shoulder";
  const sides: Record<Exclude<Region, "spine">, HipView["side"]> = { ankle: "right", hip: "right", knee: "right", shoulder: "right" };
  let focus: Structure | undefined;
  let visible: Partial<Record<Structure, string[]>> = bones;
  let request = 0;
  let previous: string | undefined;

  function updateNote() {
    note.textContent = focus ? visible[focus]![1]
      : region === "spine" ? spineNote(previous, spineLayer)
      : region === "ankle" ? ankleNote(previous, sides.ankle, ankleLayer)
      : region === "knee" ? kneeNote(previous, sides.knee, kneeLayer)
      : region === "hip" ? hipNote(previous, hipLayer)
      : showLat ? "The purple layer illustrates the lat. Tap to isolate."
      : shoulderLayer === "muscles" ? "Pale tips show the cuff tendons. Tap to isolate."
      : "Tap a structure to isolate it.";
  }

  function update() {
    updateNote();
    part.value = focus ?? "";
    gap.hidden = true;
    if (region === "spine") return viewer.setSpineCutaway({ layer: spineLayer, focus: focus as SpineStructure | undefined });
    if (region === "ankle") return viewer.setAnkleCutaway({ side: sides.ankle, layer: ankleLayer, focus: focus as AnkleStructure | undefined });
    if (region === "knee") return viewer.setKneeCutaway({ side: sides.knee, layer: kneeLayer, focus: focus as KneeStructure | undefined });
    return region === "hip"
      ? viewer.setHipCutaway({ side: sides.hip, layer: hipLayer, focus: focus as HipStructure | undefined })
      : viewer.setShoulderCutaway({ layer: shoulderLayer, side: sides.shoulder, focus: focus as ShoulderStructure | undefined, showLat });
  }

  function setLayer() {
    const isHip = region === "hip";
    const isKnee = region === "knee";
    const isAnkle = region === "ankle";
    ankleSelect.hidden = ankleAngles.hidden = !isAnkle;
    const circle = previous === "seated-ankle-cars";
    pitch.parentElement!.hidden = circle;
    sole.parentElement!.hidden = !isAnkle || !circle;
    ankleSelect.value = ankleLayer;
    const isSpine = region === "spine";
    spineSelect.hidden = spineAngles.hidden = !isSpine;
    spineSelect.value = spineLayer;
    visible = isSpine ? spineLayers[spineLayer]
      : isAnkle ? ankleLayers[ankleLayer]
      : isKnee ? kneeLayers[kneeLayer]
      : isHip ? hipLayers[hipLayer]
      : { ...(shoulderLayer === "bones" ? bones : muscles), ...(showLat ? lat : {}) };
    if (focus && !(focus in visible)) focus = undefined;
    kneeSelect.hidden = kneeAngles.hidden = !isKnee;
    kneeSelect.value = kneeLayer;
    hipSelect.hidden = angles.hidden = !isHip;
    hipSelect.value = hipLayer;
    latToggle.hidden = region !== "shoulder";
    latToggle.setAttribute("aria-pressed", String(showLat));
    for (const button of layers) {
      const id = button.dataset.layer!;
      button.hidden = isSpine ? !(id in spineLayers)
        : isAnkle ? !(id in ankleLayers)
        : isKnee ? !(id in kneeLayers)
        : isHip ? !(id in hipLayers)
        : id !== "bones" && id !== "muscles";
      button.setAttribute("aria-pressed", String(id === (isSpine ? spineLayer : isAnkle ? ankleLayer : isKnee ? kneeLayer : isHip ? hipLayer : shoulderLayer)));
    }
    part.replaceChildren(new Option("All structures", ""));
    for (const [id, [label]] of Object.entries(visible)) part.add(new Option(label, id));
    return update();
  }

  function loading(busy: boolean) {
    for (const joint of joints) buttons[joint].disabled = busy;
    side.disabled = part.disabled = busy;
  }

  async function show(next: Region, changeLayer = false) {
    const seq = ++request;
    if (next !== region) focus = undefined;
    region = next;
    const open = buttons[region];
    const title = region[0].toUpperCase() + region.slice(1) + " anatomy";
    side.value = region === "spine" ? region : region + "-" + sides[region];
    loading(true);
    try {
      await setLayer();
      if (seq !== request) return;
      host.setAttribute("aria-label", `3D ${region} anatomy. Select a structure to isolate it. Use arrows to orbit and plus or minus to zoom.`);
      open.classList.remove("retry");
      open.removeAttribute("aria-label");
      tools.setAttribute("aria-label", title);
      frame.setAttribute("aria-label", frame.title = `Recenter ${region}`);
      close.setAttribute("aria-label", close.title = `Close ${region} anatomy`);
      tools.hidden = false;
      entry.hidden = true;
      side.disabled = false;
      if (!changeLayer) side.focus({ preventScroll: true });
    } catch {
      if (seq === request) {
        if (changeLayer && (region === "spine" ? spineLayer : region === "ankle" ? ankleLayer : region === "hip" ? hipLayer : kneeLayer) !== "bones") {
          if (region === "spine") spineLayer = "bones";
          else if (region === "ankle") ankleLayer = "bones";
          else if (region === "hip") hipLayer = "bones";
          else kneeLayer = "bones";
          await setLayer();
          if (seq === request) {
            note.textContent = "This layer could not load. Reload to try again.";
          }
          return;
        }
        hide();
        open.classList.add("retry");
        open.setAttribute("aria-label", `Retry ${region} anatomy`);
      }
    } finally {
      if (seq === request) loading(false);
    }
  }

  function hide() {
    if (tools.hidden && !buttons.shoulder.disabled) return;
    ++request;
    loading(false);
    if (region === "spine") void viewer.setSpineCutaway(null);
    else if (region === "ankle") void viewer.setAnkleCutaway(null);
    else if (region === "knee") void viewer.setKneeCutaway(null);
    else if (region === "hip") void viewer.setHipCutaway(null);
    else void viewer.setShoulderCutaway(null);
    focus = undefined;
    host.setAttribute("aria-label", originalLabel);
    tools.hidden = true;
    entry.hidden = false;
  }

  for (const joint of joints) buttons[joint].onclick = () => show(joint);
  close.onclick = () => { hide(); buttons[region].focus(); };
  latToggle.onclick = () => {
    showLat = !showLat;
    focus = undefined;
    void setLayer();
  };
  side.onchange = () => {
    const next = side.value.split("-")[0] as Region;
    if (next !== "spine") sides[next] = side.value.endsWith("-left") ? "left" : "right";
    void show(next);
  };
  function selectLayer(value: string) {
    if (region === "spine") spineLayer = value as typeof spineLayer;
    else if (region === "ankle") ankleLayer = value as typeof ankleLayer;
    else if (region === "hip") hipLayer = value as typeof hipLayer;
    else kneeLayer = value as typeof kneeLayer;
    focus = undefined;
    void show(region, true);
  }
  spineSelect.onchange = () => selectLayer(spineSelect.value);
  hipSelect.onchange = () => selectLayer(hipSelect.value);
  ankleSelect.onchange = () => selectLayer(ankleSelect.value);
  kneeSelect.onchange = () => selectLayer(kneeSelect.value);
  for (const button of layers) button.onclick = () => {
    if (region !== "shoulder") {
      selectLayer(button.dataset.layer!);
    } else {
      shoulderLayer = button.dataset.layer as typeof shoulderLayer;
      void setLayer();
    }
  };
  frame.onclick = () => {
    if (region === "spine") viewer.frameSpine();
    else if (region === "ankle") viewer.frameAnkle();
    else if (region === "knee") viewer.frameKnee();
    else if (region === "hip") viewer.frameHip();
    else viewer.frameShoulder();
  };
  part.onchange = () => {
    focus = part.value as Structure || undefined;
    void update();
  };

  function degrees(label: HTMLElement, value: number, signed = false) {
    const rounded = Math.round(value);
    const text = (signed && rounded > 0 ? "+" : "") + rounded + "°";
    if (label.textContent !== text) label.textContent = text;
  }

  return {
    show, hide,
    ready() {
      const id = viewer.getCurrentMotion()?.id;
      if (id && previous !== id) {
        previous = id;
        buttons.hip.hidden = !hasHipCutaway(id);
        buttons.knee.hidden = !hasKneeCutaway(id);
        buttons.spine.hidden = !hasSpineCutaway(id);
        buttons.ankle.hidden = !hasAnkleCutaway(id);
        if (buttons[region].hidden || region === "knee" || region === "ankle" || region === "spine") hide();
        sides.ankle = "right";
        sides.knee = id === "forward-step-down" || id === "reverse-lunge" ? "left" : "right";
        if (!tools.hidden) updateNote();
        entry.hidden = !tools.hidden;
        side.replaceChildren();
        for (const joint of joints) {
          if (buttons[joint].hidden) continue;
          if (joint === "spine") {
            side.add(new Option("Spine", joint));
            continue;
          }
          side.add(new Option("Right " + joint, joint + "-right"));
          side.add(new Option("Left " + joint, joint + "-left"));
        }
        side.value = region === "spine" ? region : region + "-" + sides[region];
      }
      if (tools.hidden) return;
      if (region === "spine") {
        const values = viewer.getSpineAngles();
        if (!values) return;
        degrees(pelvis, values.pelvis, true);
        degrees(lumbar, values.lumbar, true);
        degrees(thoracic, values.thoracic, true);
        const gaps = viewer.getSpineDiscGaps();
        gap.hidden = !gaps;
        if (gaps) {
          const text = `Front ${gaps.front.toFixed(1)} mm · Back ${gaps.back.toFixed(1)} mm`;
          if (gap.textContent !== text) gap.textContent = text;
        }
      } else if (region === "ankle") {
        const values = viewer.getAnkleAngles();
        if (!values) return;
        degrees(flexion, values.flexion, true);
        if (previous === "seated-ankle-cars") {
          const roll = Math.round(values.roll);
          const text = (roll > 0 ? "in " : roll < 0 ? "out " : "") + Math.abs(roll) + "°";
          if (sole.textContent !== text) sole.textContent = text;
        } else degrees(pitch, values.pitch, true);
        degrees(incline, values.shin);
      } else if (region === "knee") {
        const values = viewer.getKneeAngles();
        if (!values) return;
        degrees(bend, values.bend);
        degrees(femur, values.thigh);
        degrees(shin, values.shin);
      } else if (region === "hip") {
        const values = viewer.getHipAngles();
        if (!values) return;
        degrees(tilt, values.tilt);
        degrees(thigh, values.thigh);
      }
    },
    pick(x: number, y: number) {
      if (tools.hidden) return false;
      if (side.disabled) return true;
      const hit = region === "spine" ? viewer.pickSpineStructure(x, y)
        : region === "ankle" ? viewer.pickAnkleStructure(x, y)
        : region === "knee" ? viewer.pickKneeStructure(x, y)
        : region === "hip" ? viewer.pickHipStructure(x, y) : viewer.pickShoulderStructure(x, y);
      focus = hit && hit !== focus ? hit : undefined;
      void update();
      return true;
    },
  };
}
