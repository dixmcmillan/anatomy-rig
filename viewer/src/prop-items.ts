import { cableUnit } from "./cable.js";
import { inclineBench } from "./incline-bench.js";
import { rack } from "./rack.js";
import { romanChair } from "./roman-chair.js";
import { tower } from "./tower.js";
import { heldByEnds, type MotionEntry } from "./registry.js";

export interface PropItem {
  id: string;
  label: string;
  visible: boolean;
}

function title(text: string) {
  return text.replace(/[_-]/g, " ").replace(/^./, c => c.toUpperCase());
}

// A logical item can drive several meshes (a band and its loops), or
// several authored supports. Never join two benches just by their kind.
export function propItems(motion: MotionEntry) {
  const items = new Map<string, PropItem>();
  function add(id: string, label: string) {
    const item = { id, label, visible: true };
    items.set(id, item);
    return item;
  }
  const prop = motion.prop;
  const builtIn = prop && prop !== "none" ? add("prop:" + prop, prop === "trx" ? "TRX straps" : title(prop)) : null;
  const supports = motion.apparatus ?? [];
  const chair = romanChair(motion);
  const bench = inclineBench(motion);
  const stand = rack(motion);
  const cable = cableUnit(motion);
  const station = tower(motion);
  const apparatus = supports.map(item => {
    const { id, kind } = item;
    if (stand?.parts.has(item)) return items.get("apparatus:rack") ?? add("apparatus:rack", "Rack");
    if (station?.parts.has(item)) return items.get("apparatus:tower") ?? add("apparatus:tower", "Power tower");
    if (item === cable?.rail) return add("apparatus:cable", "Cable unit");
    if (item === bench?.seat) return add("apparatus:" + id, "Seat and frame");
    if (item === bench?.back) return add("apparatus:" + id, "Backrest");
    if (item === chair?.base) return add("apparatus:" + id, "Chair frame");
    if (item === chair?.pad) return add("apparatus:" + id, "Thigh pad");
    if (item === chair?.bar) return add("apparatus:" + id, "Leg restraint");
    if (chair && item === chair.plate) return add("apparatus:" + id, "Footplate");
    if (kind === "yoga_block" && item.look === "towel") return add("apparatus:" + id, "Folded towel");
    const side = id.match(/^(.*[_-]|)(left|right|l|r)$/);
    const opposite = { left: "right", right: "left", l: "r", r: "l" };
    const mate = side && side[1] + opposite[side[2] as keyof typeof opposite];
    if (side && supports.some(other => other.kind === kind && other.id === mate)) {
      const key = "pair:" + kind + ":" + side[1];
      return items.get(key) ?? add(key, title(kind) + (kind === "box" || kind === "bench" ? "es" : "s"));
    }
    const named = supports.some(other => other.kind === kind && other.id !== id);
    const label = named && id !== kind ? title(id) + " (" + title(kind) + ")" : title(id === "knee_pad" ? id : kind);
    return add("apparatus:" + id, label);
  });
  const accessories = (motion.accessories ?? []).map(spec => {
    const { kind, attach } = spec;
    // The line and handle hide with the rail and pulley they run from.
    if (spec === cable?.line) return items.get("apparatus:cable")!;
    const pairedKind = ["dumbbell", "indian_club", "yoga_block"].includes(kind);
    const pair = (attach === "both_hands" && pairedKind && !heldByEnds(spec)) ||
      attach === "both_feet" || attach === "both_heels";
    const side = attach.match(/^(hand|ankle|foot|heel)_([LR])$/);
    if (side) {
      const mate = side[1] + (side[2] === "L" ? "_R" : "_L");
      if (motion.accessories?.some(a => a.kind === kind && a.attach === mate)) {
        const key = "accessory:" + kind + ":" + side[1] + ":pair";
        return items.get(key) ?? add(key, title(kind) + "s");
      }
    }
    const key = "accessory:" + kind + ":" + attach;
    const repeated = motion.accessories?.some(a => a.kind === kind && a.attach !== attach);
    return add(key, title(kind) + (pair ? "s" : "") + (repeated ? " (" + title(attach) + ")" : ""));
  });
  return { items, builtIn, apparatus, accessories };
}
