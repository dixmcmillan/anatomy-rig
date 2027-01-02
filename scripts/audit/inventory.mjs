const defaults = {
  both_feet: ["foot_L", "foot_R"], left_foot: ["foot_L"], right_foot: ["foot_R"],
  hands_and_feet: ["hand_L","hand_R","foot_L","foot_R"],
};
const common = (a, b) => a.filter(x => b.includes(x));
const difference = (a, b) => a.filter(x => !b.includes(x));
const pinKey = p => [p.effector, p.surface ?? p.target, p.contact ?? p.mode].join("/");

export function inventory(source) {
  const frames = source.keyframes.map(f => ({
    t: f.t, label: f.label,
    floor: f.floor_pins ?? source.floor_pins ?? [],
    surfaces: f.surface_pins ?? source.surface_pins ?? [],
    self: f.self_pins ?? source.self_pins ?? [],
  }));
  const explicit = frames.some(f => f.floor.length || f.surfaces.length);
  if (!explicit) for (const f of frames) f.floor = defaults[source.ground_contact] ?? [];
  const contacts = f => [...f.floor, ...f.surfaces.map(pinKey), ...f.self.map(pinKey)];
  return frames.map((a, i) => {
    const b = frames[i+1] ?? a;
    const both = (p, list) => (p.weight ?? 1) === 1 &&
      list.some(q => pinKey(q) === pinKey(p) && (q.weight ?? 1) === 1);
    const floor = common(a.floor, b.floor);
    const reconfigured = a.surfaces.filter(p => b.surfaces.some(q => pinKey(p) === pinKey(q) &&
      JSON.stringify(p.offset_m) !== JSON.stringify(q.offset_m))).map(pinKey);
    const surfaces = a.surfaces.filter(p => both(p, b.surfaces));
    return { start: a.t, end: frames[i+1]?.t ?? source.duration_s ?? a.t, label: a.label, floor, surfaces,
      release: difference(contacts(a), contacts(b)), acquire: difference(contacts(b), contacts(a)),
      reconfigured, self: a.self, surfaceStart: a.surfaces,
      uncertain: !(floor.length || surfaces.length) || reconfigured.length > 0 || a.surfaces.some(p => !both(p, b.surfaces)),
    };
  });
}

// Hints for manual review of phases without a named floor anchor. Keep
// these separate from the detector: a description cannot prove contact.
export function supportHint(motion) {
  if (motion.equipment?.includes("pullup_bar") && motion.apparatus?.some(a => a.id === "pullup_bar")) return "suspended by hands";
  const text = [motion.id, ...motion.tags].join(" ");
  if (/get-up|sit-to|roll-over|segmental-roll|flow|crab-walk|crawl|ape-step/.test(text)) return "transfer, check changing supports";
  if (/jump|bound|skip|hop|running/.test(text)) return "flight possible";
  if (/prone/.test(text)) return "front of trunk or pad";
  if (/supine|dead-bug|crunch|curl-up|bridge/.test(text)) return "back or shoulders";
  if (/side-lying/.test(text)) return "lateral trunk or hip";
  if (/sit|seated/.test(text)) return "seat";
  if (/kn(eel|ee-walk)/.test(text)) return "knee or shin";
  if (/plank|quadruped/.test(text)) return "hands or elbows and lower limbs";
  if (/march|walk|carry|step|lunge/.test(text)) return "alternating or split stance";
  if (/standing|squat|hinge|boxing|calf|plie/.test(text)) return "standing";
  return "review support";
}
