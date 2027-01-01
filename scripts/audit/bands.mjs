import { Line3, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";

function nearest(points, targets) {
  let min = Infinity;
  for (const p of points)
    for (const q of targets) min = Math.min(min, p.distanceToSquared(q));
  return Math.sqrt(min);
}

function vertices(mesh, stride = 1) {
  if (!mesh?.visible) return [];
  const attr = mesh.geometry.attributes.position;
  const points = [];
  for (let i = 0; i < attr.count; i += stride)
    points.push(new Vector3().fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld));
  return points;
}

export function wrapGap(obj, targets) {
  let min = Infinity;
  obj?.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const stride = Math.ceil(mesh.geometry.attributes.position.count / 48);
    min = Math.min(min, nearest(vertices(mesh, stride), targets));
  });
  return min;
}

// Cache references, not positions. The first skin influence distinguishes
// the two thighs and the big toes inside the coarser floor-contact groups.
export function bandReader(skin) {
  const regions = {};
  for (const side of ["L","R"]) {
    const points = (...bones) => skin.vertices.filter(v => bones.includes(v.bone)).map(v => v.p);
    regions["thigh_" + side] = points("thigh_twist_" + side);
    regions["toe_" + side] = points("toe_1_01_" + side, "toe_1_02_" + side);
    regions["wrist_" + side] = points("forearm_twist_" + side);
  }
  const region = part => regions[part] ?? skin.groups[part].points;

  return function sample({ spec, objs }, name, pole, measure) {
    const { attach } = spec, [first, second, third] = objs;
    const side = attach.endsWith("_R") ? "R" : "L";
    const contact = (part, distance) => measure(part.startsWith("hand_") ? "grip" : "attachment",
      name + "/" + part, distance);
    const patch = (part, points) => contact(part, nearest(points, region(part)));
    const wrap = (part, obj) => contact(part, wrapGap(obj, region(part)));

    // The first pole's third cylinder is its top cap. Straight hand bands
    // start on top. Cuff and strap routes tie to the base of that cap.
    function tie(point, label = "", onTop = false) {
      const cap = pole?.children[2];
      const box = cap?.geometry?.boundingBox;
      const expected = pole?.visible && cap?.visible && box &&
        new Vector3(0, onTop ? box.max.y : box.min.y, 0).applyMatrix4(cap.matrixWorld);
      contact("tie" + label, expected && point ? expected.distanceTo(point) : Infinity);
    }
    function tip(mesh, start = false) {
      if (!mesh?.visible || mesh.geometry?.type !== "CylinderGeometry") return;
      const box = mesh.geometry.boundingBox;
      return new Vector3(0, start ? box.min.y : box.max.y, 0).applyMatrix4(mesh.matrixWorld);
    }
    function end(mesh, part, start = false) {
      const p = tip(mesh, start);
      contact(part, p ? nearest([p], region(part)) - mesh.geometry.parameters.radiusTop : Infinity);
    }
    // A cuff can still touch the limb when its connecting tube has detached.
    function join(mesh, cuff, label = "", start = true) {
      const p = tip(mesh, start);
      contact("join" + label, p ? wrapGap(cuff, [p]) - mesh.geometry.parameters.radiusTop : Infinity);
    }

    if (spec.kind === "thigh_band") {
      // updateThighBandGeometry emits the left arc then the right arc.
      // Never let the other leg or the straight bridges satisfy this side.
      const arc = vertices(first);
      patch("thigh_L", arc.slice(0, arc.length/2));
      patch("thigh_R", arc.slice(arc.length/2));
    } else if (attach === "between_forefeet") {
      wrap("foot_L", first);
      wrap("foot_R", second);
      join(third, first, "_L");
      join(third, second, "_R", false);
    } else if (attach === "behind_shins") {
      // Two rows per strap. The first and last columns are the two ties.
      for (const [i, leg] of ["L","R"].entries()) {
        const p = vertices(objs[i]), n = p.length/2;
        patch("shin_" + leg, [...p.slice(1,n-1), ...p.slice(n+1,-1)]);
        for (const j of [0,n-1])
          tie(p[j]?.clone().lerp(p[j+n], 0.5), "_" + leg + (j ? "_b" : "_a"));
      }
    } else if (attach.startsWith("ankle_glide_to_pole_")) {
      // Two vertices per row from one tie, over the instep, to the other.
      const p = vertices(first);
      patch("foot_" + side, p.slice(2,-2));
      tie(p[0]?.clone().lerp(p[1], 0.5), "_a");
      tie(p.at(-2)?.clone().lerp(p.at(-1), 0.5), "_b");
    } else if (attach.startsWith("foot_over_shoulder_")) {
      // Underfoot rows and the opposite grasp, excluding the hanging tail.
      const p = vertices(first);
      patch("foot_" + side, p.slice(0,4));
      patch(side === "L" ? "hand_R" : "hand_L", p.slice(-4,-2));
    } else if (attach.startsWith("forefoot_to_hands_")) {
      wrap("foot_" + side, first);
      join(second, first, "_L");
      join(third, first, "_R");
      end(second, "hand_L");
      end(third, "hand_R");
    } else if (attach.startsWith("ankle_to_pole_")) {
      wrap("shin_" + side, first);
      join(third, first);
      tie(tip(third));
    } else if (attach.startsWith("proximal_thigh_to_pole_")) {
      wrap("sit_bones", first);
      join(second, first);
      tie(tip(second));
    } else if (attach.startsWith("wrist_to_pole_") || attach.startsWith("forefoot_to_pole_")) {
      wrap((attach.startsWith("wrist") ? "wrist_" : "foot_") + side, first);
      join(second, first);
      tie(tip(second));
    } else if (attach === "between_toes" || attach === "between_hands") {
      const part = attach === "between_toes" ? "toe_" : "hand_";
      end(first, part + "L", true);
      end(first, part + "R");
    } else if (/^toe_[LR]$/.test(attach)) {
      end(first, attach, true);
      end(first, "hand_" + side);
    } else if (/^hand_[LR]$/.test(attach) && first.name === "cable") {
      // A cable leaves the slot between the pulley wheels, and the hand
      // closes on the handle's grip, not on the end of the line.
      const nip = pole?.visible && pole.getObjectByName("cable_nip")?.getWorldPosition(new Vector3());
      const start = tip(first, true);
      contact("tie", nip && start ? nip.distanceTo(start) : Infinity);
      const from = tip(second, true), to = tip(second);
      contact(attach, from && to ? Math.min(...region(attach).map(p =>
        new Line3(from, to).closestPointToPoint(p, true, new Vector3()).distanceTo(p))) - second.geometry.parameters.radiusTop : Infinity);
    } else if (/^hand_[LR]$/.test(attach)) {
      tie(tip(first, true), "", true);
      end(first, attach);
    } else measure("attachment", name, Infinity);
  };
}
