// What a clip's equipment means for its balance: which clips the static
// check cannot answer, what a held weight adds to the centre of mass, and
// which items the body can rest on. Distances are metres, masses kg.
import { Box3, Matrix4, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { convex } from "./solids.mjs";

// The library stores no loads. These are working weights a general client
// might use, on a 70 kg figure. A heavier load moves the reading further the
// same way, so the events also carry the reading for the body alone.
export const bodyKg = 70;
export const nominalKg = { dumbbell: 8, kettlebell: 12, barbell: 40, sandbag: 10, indian_club: 1, ankle_weight: 2 };

// A bar this close to the floor holds the feet or legs down. Nobody hangs from it.
const restraintBelow = 0.6;

// Why the static question does not apply. These clips are held up by a pull
// the scan cannot size, so weight outside the base is the exercise.
export function exemption({ prop, accessories = [], apparatus = [] }) {
  if (prop === "trx") return "suspension straps carry part of the weight";
  if (prop === "landmine") return "holds a bar that is anchored to the floor";
  if (accessories.some(a => a.kind === "sled")) return "leans into a sled harness";
  if (accessories.some(a => a.attach === "behind_shins")) return "a strap behind the shins holds the sit back";
  // A rack's safeties and a tower's push-up handles are low bars too, and hold nobody.
  if (apparatus.some(a => a.kind === "bar" && !/^(rack|tower)_/.test(a.id) && (a.position_m?.[2] ?? 0) < restraintBelow))
    return "a bar or pad holds the legs down";
}

// A band or cable tied to a post pulls on the body with a force nobody
// recorded. The clip is still judged, as if the band were slack.
export function untensioned({ accessories = [], apparatus = [] }) {
  return accessories.some(a => a.kind === "resistance_band") && apparatus.some(a => a.kind === "pole");
}

const low = new Box3(), centre = new Vector3();

// Every weight the figure carries in this pose, as [kg, world centre]. A
// weight standing on the floor carries itself. Call after updateProps().
export function loadReader(entry, gear) {
  const held = [];
  for (const { spec, objs } of gear?.accessoryBindings ?? []) {
    const kg = nominalKg[spec.kind];
    // The second object of an ankle weight is a direction arrow.
    if (kg) for (const obj of spec.kind === "ankle_weight" ? objs.slice(0, 1) : objs) held.push([spec.kind, kg, obj]);
  }
  if (entry.prop === "barbell") held.push(["barbell", nominalKg.barbell, gear.barbellGroup]);
  const kinds = [...new Set(held.map(h => h[0]))];
  return {
    kinds,
    kg: held.reduce((sum, h) => sum + h[1], 0),
    // Add the carried weights to the body's centre of mass, in place.
    add(com, near) {
      if (!held.length) return 0;
      let total = bodyKg;
      com.multiplyScalar(bodyKg);
      for (const [, kg, obj] of held) {
        if (!obj.visible) continue;
        low.setFromObject(obj);
        if (low.min.y < near) continue;
        com.addScaledVector(low.getCenter(centre), kg);
        total += kg;
      }
      com.divideScalar(total);
      return total - bodyKg;
    },
  };
}

// Distance to the drawn shape of an item the old scan could not measure: a
// ball, dome, platform, roller or sloped pad. Skin inside a soft ball counts
// as touching. Rebuild each pose, because balls and rollers travel.
const soft = new Set(["stability_ball", "balance_dome", "balance_platform", "foam_roller", "slant_board"]);
const inverse = new Matrix4(), local = new Vector3(), scale = new Vector3();
function roller(mesh) {
  inverse.copy(mesh.matrixWorld).invert();
  const matrix = inverse.clone(), radius = mesh.getWorldScale(scale).x;
  // A unit lathe: radius 1 round local Y, half a unit long each way.
  return p => {
    local.copy(p).applyMatrix4(matrix);
    return Math.abs(local.y) > 0.5 ? Infinity : (Math.hypot(local.x, local.z) - 1)*radius;
  };
}
export function softSupports(entry, gear) {
  const items = (entry.apparatus ?? []).flatMap((item, i) => soft.has(item.kind) ? [[item, gear.apparatusGroup.children[i]]] : []);
  return {
    kinds: [...new Set(items.map(([item]) => item.kind))],
    read(near) {
      const shapes = [];
      for (const [, group] of items) group?.traverse(mesh => {
        if (!mesh.isMesh) return;
        const type = mesh.geometry.type;
        if (type === "LatheGeometry") shapes.push(roller(mesh));
        else if (/^(Box|Cylinder|Sphere|Extrude)Geometry$/.test(type)) {
          const shape = convex(mesh);
          shapes.push(p => shape.distance([p], false, near));
        }
      });
      return shapes;
    },
  };
}

// The lowest point of a cane, when it stands on the floor.
export function caneTips(gear, near) {
  const tips = [];
  for (const { spec, objs } of gear?.accessoryBindings ?? []) {
    if (spec.kind !== "cane") continue;
    low.setFromObject(objs[0].getObjectByName("cap"));
    if (low.min.y < near) tips.push(low.getCenter(new Vector3()).setY(0));
  }
  return tips;
}
