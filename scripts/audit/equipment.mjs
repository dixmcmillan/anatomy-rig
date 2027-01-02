import { Box3, Group, Line3, Matrix4, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { MovementViewer } from "../../viewer/dist-lib/index.js";
import { bandReader, wrapGap } from "./bands.mjs";
import { convex, cylinderDepth, solid } from "./solids.mjs";

// Use the production prop builders and attachment updates without starting a
// renderer for every clip. Keep the dependency on viewer internals here.
export function equipment(entry, clip) {
  const viewer = Object.assign(Object.create(MovementViewer.prototype), {
    scene: new Group(), propGroup: new Group(), apparatusGroup: new Group(),
    accessoryGroup: new Group(), mixer: clip.mixer, action: clip.action,
    accessoryBindings: [], showProps: true, attachBodySurfaceShader() {},
  });
  viewer.setupProps();
  viewer.attachLoadedFigure(clip.scene);
  viewer.setMotionProps(entry);
  viewer.prepareSledTrack();
  return viewer;
}

// The flat side is the first cylinder in the platform group.
export function platformDeck(entry, clip) {
  const v = equipment(entry, clip);
  v.updateProps();
  v.propGroup.updateMatrixWorld(true);
  return v.apparatusGroup.children[0].children[0];
}

// For the hinge checks, keep the shaft or all five pieces of each dumbbell.
// The viewer builds the accessories lazily on its first pose update.
export function freeWeightReader(entry, clip) {
  const v = equipment(entry, clip);
  return () => {
    v.updateProps();
    v.propGroup.updateMatrixWorld(true);
    if (entry.prop === "barbell") {
      const width = v.getHandBasis("L").palmCenter.distanceTo(v.getHandBasis("R").palmCenter);
      return [{ pieces: [v.barbellGroup.children[0]], hands: ["L", "R"], width }];
    }
    const { spec, objs } = v.accessoryBindings[0];
    if (spec.kind !== "dumbbell") throw Error("Expected dumbbell in " + entry.id);
    if (spec.hold === "ends") return [{ pieces: objs[0].children, hands: ["L", "R"] }];
    return objs.map((obj, i) => ({
      pieces: obj.children,
      hands: [i || spec.attach === "hand_R" ? "R" : "L"],
    }));
  };
}

const point = new Vector3();
const inverse = new Matrix4(), bounds = new Box3();

// Signed distance in the local coordinates of an unscaled box. Filter with
// the world bounds first, but measure against the finite rotated solid.
export function boxDistance(p, box) {
  const x = Math.max(box.min.x - p.x, p.x - box.max.x);
  const y = Math.max(box.min.y - p.y, p.y - box.max.y);
  const z = Math.max(box.min.z - p.z, p.z - box.max.z);
  const outside = Math.max(x, y, z);
  return outside <= 0 ? outside : Math.hypot(Math.max(x,0), Math.max(y,0), Math.max(z,0));
}

function inspectBox(mesh, name, pins, skin, record) {
  const box = mesh.geometry.boundingBox;
  inverse.copy(mesh.matrixWorld).invert();
  bounds.copy(box).applyMatrix4(mesh.matrixWorld);
  let deepest = 0, region;
  for (const group of skin.parts) {
    const pin = pins.find(p => p.effector === group.name);
    if (!pin && !bounds.intersectsBox(group.box)) continue;
    let min = Infinity;
    for (const p of group.points) {
      if (!pin && !bounds.containsPoint(p)) continue;
      min = Math.min(min, boxDistance(point.copy(p).applyMatrix4(inverse), box));
    }
    if (pin) pin.gap = Math.min(pin.gap, min);
    if (min < deepest) {
      deepest = min;
      region = group.name;
    }
  }
  if (region) record("box", name, -deepest, region);
}

function low(mesh) {
  const a = mesh.geometry.attributes.position, m = mesh.matrixWorld.elements;
  let y = Infinity;
  for (let i = 0; i < a.count; i++)
    y = Math.min(y, m[1]*a.getX(i) + m[5]*a.getY(i) + m[9]*a.getZ(i) + m[13]);
  return y;
}

// A finite cylinder's centerline, including its ends. The capsule is a
// conservative approximation at end caps. A gap is stronger evidence than
// apparent overlap with the rounded cap.
function shaft(mesh, axis) {
  const box = mesh.geometry.boundingBox;
  const a = box.getCenter(new Vector3()), b = a.clone();
  a[axis] = box.min[axis];
  b[axis] = box.max[axis];
  return new Line3(a.applyMatrix4(mesh.matrixWorld), b.applyMatrix4(mesh.matrixWorld));
}

function gap(points, line, radius) {
  let d2 = Infinity;
  for (const p of points) {
    line.closestPointToPoint(p, true, point);
    d2 = Math.min(d2, point.distanceToSquared(p));
  }
  return Math.sqrt(d2) - radius;
}

// The sleeve surrounds the shaft and each cap overlaps it. Keep one
// peak per region and sample, identifying the deepest piece.
export function inspectDowel(binding, name, parts, checked, unknown, record) {
  const { objs, shaftMesh, capL, capR } = binding;
  const pieces = [];
  objs[0].traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const depth = cylinderDepth(mesh);
    if (!depth) {
      unknown.add("solid:" + name);
      return;
    }
    const part = mesh === shaftMesh ? "shaft" : mesh === capL ? "capL" : mesh === capR ? "capR" : "pad";
    checked.add("shaft:" + name + "/" + part);
    pieces.push({ part, depth });
  });
  if (pieces.length) checked.add("shaft:" + name);
  for (const group of parts) {
    if (group.name.startsWith("hand_")) continue;
    let peak = 0, landmark;
    for (const { part, depth } of pieces) {
      const d = depth(group);
      if (d > peak) { peak = d; landmark = part; }
    }
    if (peak > 0) record("shaft", name + "/" + group.name, peak, landmark);
  }
}

export function propReader(entry, clip, skin) {
  if (!entry.apparatus?.length && !entry.accessories?.length && entry.prop === "none") return;
  const v = equipment(entry, clip);
  const checked = new Set(), unknown = new Set();
  const initial = new Map();
  const hasBand = entry.accessories?.some(a => a.kind === "thigh_band" || a.kind === "resistance_band");
  const sampleBand = hasBand && bandReader(skin);
  const poleIndex = entry.apparatus?.findIndex(a => a.kind === "pole");
  function sample(phase, record) {
    v.updateProps();
    v.propGroup.updateMatrixWorld(true);
    const pins = phase.surfaces.map(p => ({ ...p, gap: Infinity }));
    function measure(kind, key, value) {
      if (value === Infinity) {
        unknown.add(kind + ":" + key);
        return;
      }
      checked.add(kind + ":" + key);
      record(kind, key, value);
    }
    function inspect(root, name, contacts = [], kind) {
      let bottom = Infinity;
      const shapes = [];
      root.traverseVisible(mesh => {
        if (!mesh.isMesh) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        bottom = Math.min(bottom, low(mesh));
        if (kind === "dowel") return; // inspectDowel combines the overlapping pieces.
        if (mesh.geometry.type === "BoxGeometry" && mesh.getWorldScale(point).distanceToSquared(unit) < 1e-10) {
          checked.add("box:" + name);
          inspectBox(mesh, name, contacts, skin, record);
          return;
        }
        const shape = kind && solid(mesh, kind);
        if (!shape) {
          unknown.add("solid:" + name);
          return;
        }
        shapes.push(shape);
        const depth = kind === "pole" ? "shaft" : kind === "yoga_block" ? "box" : "ball";
        checked.add(depth + ":" + name);
        for (const group of skin.parts) {
          if (depth === "shaft" && group.name.startsWith("hand_")) continue;
          if (!shape.bounds.intersectsBox(group.box)) continue;
          const d = shape.distance(group.points, false, 0);
          if (d < 0) record(depth, name, -d, group.name);
        }
        for (const pin of contacts) {
          const group = skin.groups[pin.effector];
          if (!group) continue;
          // Flat supports require the finite upper face. On a pole the
          // third cylinder is the top cap. Grips can move along the shaft.
          const top = kind === "yoga_block" || (kind === "pole" && pin.contact === "palm");
          if (top && kind === "pole" && mesh !== root.children[2]) continue;
          pin.gap = Math.min(pin.gap, shape.distance(group.points, top, pin.gap));
          if (kind === "pole" && !top && pin.effector.startsWith("hand_")) pin.grip = true;
        }
      });
      if (isFinite(bottom)) {
        checked.add("equipmentFloor:" + name);
        record("equipmentFloor", name, -bottom);
      }
      return shapes;
    }
    function checkShaft(name, mesh, axis) {
      const line = shaft(mesh, axis);
      const radius = mesh.geometry.parameters.radiusTop;
      bounds.setFromPoints([line.start, line.end]).expandByScalar(radius);
      checked.add("shaft:" + name);
      for (const group of skin.parts) {
        if (group.name.startsWith("hand") || !bounds.intersectsBox(group.box)) continue;
        record("shaft", name + "/" + group.name, -gap(group.points, line, radius));
      }
    }
    function grip(name, side, line, radius, rigid = false) {
      const hand = "hand_" + side;
      const key = name + "/" + hand;
      checked.add("grip:" + key);
      record("grip", key, gap(skin.groups[hand].points, line, radius));
      if (rigid) {
        const palm = v.getHandBasis(side).palmCenter;
        const at = line.closestPointToPointParameter(palm, false) * line.distance();
        if (!initial.has(key)) initial.set(key, at);
        record("axial", key, Math.abs(at - initial.get(key)));
      }
    }
    for (const [i, item] of (entry.apparatus ?? []).entries()) {
      const obj = v.apparatusGroup.children[i];
      const contacts = pins.filter(p => p.surface === item.id);
      inspect(obj, item.id, contacts, item.kind);
      // A power tower carries a top bar in every clip, but only some hang from it.
      // A neutral-grip clip hangs from the two short handles, which its pins measure.
      const handles = pins.some(p => /^tower_neutral_/.test(p.surface));
      if (item.kind === "bar" && item.id === "pullup_bar" && entry.equipment?.includes("pullup_bar") && !handles) {
        const bar = obj.children[0], line = shaft(bar, "x");
        for (const side of ["L", "R"]) {
          grip(item.id, side, line, bar.geometry.parameters.radiusTop);
          const hand = v.getHandBasis(side).palmCenter;
          const key = item.id + "/hand_" + side;
          if (!initial.has(key)) initial.set(key, hand.clone());
          record("barTravel", key, hand.distanceTo(initial.get(key)));
        }
      }
    }
    for (const pin of pins) {
      const key = pin.surface + "/" + pin.effector;
      if (pin.surface === "pullup_bar" && pin.gap === Infinity) continue;
      measure("surface", key, pin.gap);
      if (pin.grip) measure("grip", key, pin.gap);
    }
    for (const [i, { spec, objs }] of v.accessoryBindings.entries()) {
      const name = spec.kind + i;
      const shapes = objs.map(obj => inspect(obj, name, [], spec.kind));
      const sides = ["both_hands", "between_hands"].includes(spec.attach) ? ["L","R"] :
        /^hand_[LR]$/.test(spec.attach) ? [spec.attach.at(-1)] : [];
      if (spec.kind === "yoga_block" || spec.kind === "stability_ball") {
        const parts = spec.attach === "between_knees" ? ["shin_L", "shin_R"] : sides.map(s => "hand_" + s);
        if (!parts.length) unknown.add("attachment:" + name);
        for (const [j, part] of parts.entries()) {
          const pieces = shapes[spec.attach === "both_hands" ? j : 0] ?? [];
          const distances = pieces.map(shape => shape.distance(skin.groups[part].points));
          measure("attachment", name + "/" + part, Math.min(...distances));
        }
        continue;
      }
      if (spec.kind === "thigh_band" || spec.kind === "resistance_band") {
        sampleBand(v.accessoryBindings[i], name, v.apparatusGroup.children[poleIndex], measure);
        continue;
      }
      if (spec.kind === "slider" || spec.kind === "ankle_weight") {
        // Only the cuff touches the ankle. The other object is a direction arrow.
        const wraps = spec.kind === "slider" ? objs : [objs[0]];
        for (const [j, obj] of wraps.entries()) {
          const side = j || spec.attach.endsWith("_R") ? "R" : "L";
          const part = (spec.kind === "slider" ? "foot_" : "shin_") + side;
          measure("attachment", name + "/" + part, wrapGap(obj, skin.groups[part].points));
        }
        continue;
      }
      if (spec.kind === "dumbbell" && spec.hold === "ends") {
        // One dumbbell between the palms. Each hand holds the head on its own side, not the handle.
        for (const [side, head] of [["R", objs[0].children[1]], ["L", objs[0].children[3]]])
          measure("grip", name + "/hand_" + side, convex(head).distance(skin.groups["hand_" + side].points));
        continue;
      }
      if (spec.kind === "dowel") inspectDowel(v.accessoryBindings[i], name, skin.parts, checked, unknown, record);
      if (!sides.length) unknown.add("attachment:" + name);
      for (const [j, side] of sides.entries()) {
        const obj = objs[j] ?? objs[0];
        if (spec.kind === "dumbbell" || spec.kind === "dowel") {
          const mesh = spec.kind === "dowel" ? v.accessoryBindings[i].shaftMesh : obj.children[0];
          grip(name, side, shaft(mesh, "x"), mesh.geometry.parameters.radiusTop, true);
        } else if (spec.kind === "kettlebell") {
          const center = obj.children[1].geometry.parameters.path;
          const segs = center.getPoints(28).map(p => p.applyMatrix4(obj.matrixWorld));
          let distance = Infinity;
          for (let k = 1; k < segs.length; k++)
            distance = Math.min(distance, gap(skin.groups["hand_" + side].points, new Line3(segs[k-1], segs[k]), 0.0145));
          checked.add("grip:" + name + "/hand_" + side);
          record("grip", name + "/hand_" + side, distance);
        } else unknown.add("attachment:" + name);
      }
    }
    if (entry.prop === "barbell") {
      inspect(v.barbellGroup, entry.prop);
      const bar = v.barbellGroup.children[0];
      checkShaft(entry.prop, bar, "x");
      for (const side of ["L", "R"]) grip(entry.prop, side, shaft(bar, "x"), bar.geometry.parameters.radiusTop, true);
    } else if (entry.prop === "landmine") {
      inspect(v.landmine.station, entry.prop);
      checkShaft(entry.prop, v.landmine.arm.getObjectByName("shaft"), "y");
      const handle = v.landmine.arm.getObjectByName("grip");
      grip(entry.prop, "R", shaft(handle, "y"), handle.geometry.parameters.radiusTop, true);
    } else if (entry.prop === "trx") {
      inspect(v.trxGroup, entry.prop);
      for (const side of ["L", "R"]) {
        const handle = v["trxHandle" + side];
        if (!handle.visible) continue;
        grip(entry.prop, side, shaft(handle, "x"), handle.geometry.parameters.radiusTop, true);
        checkShaft("strap_" + side, v["trxStrap" + side], "y");
        const len = v["trxStrap" + side].scale.y;
        if (!initial.has(side)) initial.set(side, len);
        record("strap", "strap_" + side, Math.abs(len - initial.get(side)));
      }
    }
  }
  return { sample, checked, unknown };
}
const unit = new Vector3(1,1,1);
