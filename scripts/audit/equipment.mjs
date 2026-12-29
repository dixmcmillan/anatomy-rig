import { Box3, Group, Line3, Matrix4, Vector3 } from "../../viewer/node_modules/three/build/three.module.js";
import { MovementViewer } from "../../viewer/dist-lib/index.js";

// Use the production prop builders and attachment updates without starting a
// renderer for every clip. Keep the dependency on viewer internals here.
function equipment(entry, clip) {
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

export function propReader(entry, clip, skin) {
  if (!entry.apparatus?.length && !entry.accessories?.length && entry.prop === "none") return;
  const v = equipment(entry, clip);
  const checked = new Set(), unknown = new Set();
  const initial = new Map();
  function sample(phase, record) {
    v.updateProps();
    v.propGroup.updateMatrixWorld(true);
    const pins = phase.surfaces.map(p => ({ ...p, gap: Infinity }));
    function inspect(root, name, contacts = []) {
      let bottom = Infinity;
      root.traverseVisible(mesh => {
        if (!mesh.isMesh) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        bottom = Math.min(bottom, low(mesh));
        if (mesh.geometry.type === "BoxGeometry" && mesh.getWorldScale(point).distanceToSquared(unit) < 1e-10) {
          checked.add("box:" + name);
          inspectBox(mesh, name, contacts, skin, record);
        } else unknown.add("solid:" + name);
      });
      if (isFinite(bottom)) {
        checked.add("equipmentFloor:" + name);
        record("equipmentFloor", name, -bottom);
      }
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
      inspect(obj, item.id, contacts);
      if (item.kind === "bar" && item.id === "pullup_bar") {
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
      if (Number.isFinite(pin.gap)) {
        checked.add("surface:" + key);
        record("surface", key, pin.gap);
      } else if (pin.surface !== "pullup_bar") unknown.add("surface:" + key);
    }
    for (const [i, { spec, objs }] of v.accessoryBindings.entries()) {
      const name = spec.kind + i;
      for (const obj of objs) inspect(obj, name);
      const sides = ["both_hands", "between_hands"].includes(spec.attach) ? ["L","R"] :
        /^hand_[LR]$/.test(spec.attach) ? [spec.attach.at(-1)] : [];
      // Sample the body-side wrap or slider. This tests proximity only,
      // not the complete routing of a band or pressure around a cuff.
      const leg = spec.attach.endsWith("_R") ? "R" : "L";
      let wraps = [];
      if (spec.kind === "slider")
        wraps = objs.map((obj, j) => [obj, "foot_" + (j ? "R" : leg)]);
      else if (spec.kind === "ankle_weight" || spec.attach.startsWith("ankle_to_pole"))
        wraps = [[objs[0], "shin_" + leg]];
      else if (spec.attach.startsWith("proximal_thigh_to_pole"))
        wraps = [[objs[0], "sit_bones"]];
      else if (spec.attach.startsWith("forefoot_"))
        wraps = [[objs[0], "foot_" + leg]];
      if (!sides.length && !wraps.length) unknown.add("attachment:" + name);
      for (const [obj, part] of wraps) {
        const key = name + "/" + part;
        let min = Infinity;
        obj.traverseVisible(mesh => {
          if (!mesh.isMesh) return;
          const attr = mesh.geometry.attributes.position;
          for (let k = 0; k < attr.count; k += Math.ceil(attr.count/48)) {
            point.fromBufferAttribute(attr, k).applyMatrix4(mesh.matrixWorld);
            for (const p of skin.groups[part].points) min = Math.min(min, p.distanceToSquared(point));
          }
        });
        if (isFinite(min)) {
          checked.add("attachment:" + key);
          record("attachment", key, Math.sqrt(min));
        } else unknown.add("attachment:" + key);
      }
      for (const [j, side] of sides.entries()) {
        const obj = objs[j] ?? objs[0];
        if (spec.kind === "dumbbell" || spec.kind === "dowel") {
          const mesh = spec.kind === "dowel" ? v.accessoryBindings[i].shaftMesh : obj.children[0];
          grip(name, side, shaft(mesh, "x"), mesh.geometry.parameters.radiusTop, true);
        } else if (spec.kind === "resistance_band") {
          const line = shaft(obj, "y");
          const end = sides.length === 2 && side === "L" ? line.start : line.end;
          grip(name, side, new Line3(end, end), obj.geometry.parameters.radiusTop);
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
