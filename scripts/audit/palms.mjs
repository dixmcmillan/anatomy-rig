// A hand pin specifies a support, but doesn't by itself specify a flat palm.
// Use wording only to qualify a pin or identify a unique unpinned brace.
function intents(source, phases, side) {
  const hand = "hand_" + side, word = side === "L" ? "left" : "right";
  const keys = source.keyframes;
  const text = [source.description, source.teaching?.setup, ...(source.teaching?.watch_for ?? []),
    ...keys.map(k => k.cue)].join(" ").toLowerCase();
  const fingertips = /\b(?:finger[ -]?tips?|tips of (?:the |your )?fingers)\b/.test(text);
  if (/\b(?:fists?|knuckles?)\b/.test(text) || (fingertips && !/\bflat palms?\b/.test(text)) ||
    (source.prop && source.prop !== "none") ||
    source.accessories?.some(a => a.attach === hand || a.attach.includes("hands"))) return [];

  const specified = source.ground_contact === "hands_and_feet" ||
    new RegExp("\\b(?:" + word + " palm|palms)\\b").test(text);
  // Some floor drills pin only the feet. Require a supporting hand in the
  // description and one consistently extended wrist, never a passing touch.
  const extended = s => keys.every(k => k.dofs?.["wrist_flexion_" + s] <= -45);
  const brace = /\bsupporting hand\b/i.test(source.description) &&
    !source.apparatus?.length && !source.accessories?.length &&
    phases.every(p => p.floor.some(n => n.startsWith("foot_"))) &&
    !keys.some(k => (k.floor_pins ?? source.floor_pins ?? []).some(n => n.startsWith("hand_"))) &&
    extended(side) && !extended(side === "L" ? "R" : "L");

  return phases.map((phase, i) => {
    for (const k of keys.slice(i, i + 2)) {
      if (["grip", "fist", "pinch"].some(d => k.dofs?.["hand_" + d + "_" + side] > 0)) return;
      const surfaces = k.surface_pins ?? source.surface_pins ?? [];
      const self = k.self_pins ?? source.self_pins ?? [];
      if ([...surfaces, ...self].some(p => p.effector === hand)) return;
    }
    if (phase.floor.includes(hand)) return specified ? "palm specified" : "hand pinned, contact area unspecified";
    if (brace) return "supporting hand inferred, contact area unspecified";
  });
}

export function palmReader(source, phases, vertices) {
  const checked = [], columns = [];
  const hands = ["L", "R"].map(side => {
    const hand = "hand_" + side;
    const intent = intents(source, phases, side);
    if (intent.some(Boolean)) checked.push("palm:" + hand);
    const palm = [], tips = [], fingers = [];
    for (const v of vertices) {
      if (v.group.name !== hand) continue;
      if (/^(hand|palm)_/.test(v.bone)) palm.push(v);
      else if (v.bone.endsWith("_03_" + side)) tips.push(v);
      else fingers.push(v);
    }
    columns.push("palm_" + side, "tip_" + side);
    return { hand, intent, palm, tips, fingers };
  });

  function sample(i, row, record) {
    for (const { hand, intent, palm, tips, fingers } of hands) {
      const low = palm.reduce((a,b) => a.p.y < b.p.y ? a : b);
      const tip = tips.reduce((a,b) => a.p.y < b.p.y ? a : b);
      row.push(low.p.y * 1000, tip.p.y * 1000);
      if (!intent[i] || Math.abs(tip.p.y) > 0.002 || fingers.some(v => v.p.y <= 0.002)) continue;
      record("palm", hand, low.p.y, tip.bone, { intent: intent[i], tipMm: tip.p.y * 1000 });
    }
  }
  return { checked, columns, sample };
}
