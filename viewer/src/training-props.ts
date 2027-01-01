import { fitShoulderBand, fitWristBand, shoulderBand, tractionArrow, wristBand } from "./traction-props.js";
import * as THREE from "three";
import { ankleGlideBand, createAnkleProp, fitAnkleGlideBand, updateAnkleProp } from "./ankle-props.js";
import { requiresBandPole, type AccessorySpec, type ApparatusSpec, type MotionPhase, type RollerTravelKey } from "./registry.js";
import { sampleTravel } from "./solver.js";

const up = new THREE.Vector3(0, 1, 0);
const rubber = () => new THREE.MeshStandardMaterial({ color: 0x117f99, roughness: 0.58 });
const tread = () => new THREE.MeshStandardMaterial({ color: 0x273744, roughness: 0.9 });

export function createFoamRoller(width: number, depth: number, height: number, marked: boolean): THREE.Mesh {
  const section = [[0.54, -0.5], [0.94, -0.5], [1, -0.487], [1, 0.487],
    [0.94, 0.5], [0.54, 0.5], [0.54, -0.5]];
  const geometry = new THREE.LatheGeometry(section.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const foamColor = new THREE.Color(0x458faa);
  if (marked) {
    // Paint one stripe across the barrel and both rims without changing the radius.
    const pos = geometry.getAttribute("position");
    const colors = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    const stripe = new THREE.Color(0xffb348);
    for (let i = 0; i < pos.count; i++) {
      const color = Math.abs(Math.atan2(pos.getZ(i), pos.getX(i))) < 0.16 ? stripe : foamColor;
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    geometry.setAttribute("color", colors);
  }
  const roller = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: marked ? 0xffffff : foamColor, vertexColors: marked, roughness: 0.84, metalness: 0.06,
  }));
  roller.rotation.z = Math.PI / 2;
  roller.scale.set(height / 2, width, depth / 2);
  roller.position.y = height / 2;
  roller.castShadow = roller.receiveShadow = true;
  return roller;
}

export function updateFoamRoller(roller: THREE.Object3D, track: RollerTravelKey[], time: number): void {
  const distance = sampleTravel(track, time);
  // The parent carries the footprint and yaw. Local Blender -Y is glTF +Z.
  roller.position.z = distance;
  roller.rotation.x = distance / roller.scale.x;
}

/** Roll the shell of a round ball along the floor, or up a wall on its local Blender +Y side. */
export function updateRollingBall(ball: THREE.Object3D, app: ApparatusSpec, time: number): void {
  const distance = sampleTravel(app.travel!, time), radius = ball.scale.y;
  if (app.travel_axis === "up") {
    ball.position.y = radius + distance;
    // The wall holds the back of the ball still, so rising turns the top toward the wall.
    ball.rotation.x = -distance / radius;
  } else {
    ball.position.z = distance;
    ball.rotation.x = distance / radius;
  }
}

/** A downward cue over the supported pad. The arrow moves, the toe stays still. */
export function createToePressArrow(height: number, depth: number): THREE.Mesh {
  const profile = [[0, -0.043], [0.012, -0.027], [0.005, -0.027], [0.005, 0], [0, 0]];
  const arrow = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 32),
    new THREE.MeshBasicMaterial({ color: 0xd65b04, toneMapped: false })
  );
  arrow.name = "toe-press-arrow";
  arrow.position.set(0, height + 0.074, -depth / 2);
  return arrow;
}

/** The first active phase builds pressure. Secondary emphasis cues the release. */
export function updateToePressArrow(arrow: THREE.Mesh, phases: MotionPhase[], time: number): void {
  const start = phases.findIndex(p => p.active_muscles.primary.includes("foot_intrinsics_R"));
  const release = phases.findIndex(p => p.active_muscles.secondary.includes("foot_intrinsics_R"));
  if (start < 0 || release <= start || !phases[release + 1]) {
    arrow.visible = false;
    return;
  }
  const press = THREE.MathUtils.smoothstep(time, phases[start].t, phases[start + 1].t);
  const ease = THREE.MathUtils.smoothstep(time, phases[release].t, phases[release + 1].t);
  arrow.visible = time >= phases[start].t && time < phases[release + 1].t;
  arrow.scale.setScalar((0.5 + 0.5 * press) * (1 - ease));
}

/** Centered, unit-radius shell. The lower half is omitted for a balance dome. */
export function ballShell(half = false): THREE.Group {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI),
    rubber()
  );
  shell.castShadow = shell.receiveShadow = true;
  group.add(shell);
  const seam = new THREE.MeshStandardMaterial({ color: 0x14697c, roughness: 0.75 });
  for (let i = half ? 1 : -5; i <= 5; i++) {
    const height = i * 0.15;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(1 - height ** 2), 0.006, 6, 64), seam);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height;
    group.add(ring);
  }
  return group;
}

const deckThickness = 0.024;
const domeRadiusRatio = 0.47;

// The distance from the center of the tilted ellipsoid to its lowest point
// changes with roll. Lift from the authored base, including the wider deck rim.
export function platformLift(width: number, height: number, roll: number): number {
  const centerY = (height - deckThickness) * Math.cos(roll);
  const spanY = width * Math.abs(Math.sin(roll));
  return Math.max(Math.hypot(centerY, domeRadiusRatio * spanY), spanY / 2) - centerY;
}

export function addBallSupport(group: THREE.Group, kind: ApparatusSpec["kind"], w: number, d: number, h: number): void {
  const dome = kind !== "stability_ball";
  const shell = ballShell(dome);
  if (dome) {
    const thickness = deckThickness;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, thickness, 64), tread());
    disc.scale.set(w / 2, 1, d / 2);
    disc.receiveShadow = disc.castShadow = true;
    const flatUp = kind === "balance_platform";
    disc.position.y = flatUp ? h - thickness / 2 : thickness / 2;
    shell.rotation.x = flatUp ? Math.PI : 0;
    shell.position.y = flatUp ? h - thickness : thickness;
    shell.scale.set(w * domeRadiusRatio, h - thickness, d * domeRadiusRatio);
    group.add(disc);
  } else {
    shell.position.y = h / 2;
    shell.scale.set(w / 2, h / 2, d / 2);
  }
  group.add(shell);
}

// Cross-section at the metatarsal heads in forefoot-local millimetres.
// Local Y runs towards the toes, Z towards the dorsum. Fit the medial
// bulge and flat sole independently of the animated toe joints.
function forefootLoop(side: "L" | "R"): THREE.Mesh {
  const outline = [
    [-50, 1], [-46, 7], [-40, 11], [24, 23], [33, 23], [43, 16],
    [49, 8], [50, -2], [48, -14], [42, -21], [31, -24], [-20, -23],
    [-37, -19], [-45, -15], [-50, -8],
  ];
  const contour = (xScale: number, zScale: number) => outline.map(([x, z]) =>
    new THREE.Vector2((side === "L" ? x : -x) * xScale / 1000, z * zScale / 1000));
  const shape = new THREE.Shape(contour(1.065, 1.14));
  shape.holes.push(new THREE.Path(contour(1, 1)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: false });
  geometry.rotateX(Math.PI / 2);
  return new THREE.Mesh(geometry, rubber());
}

function placeLoop(loop: THREE.Object3D, root: THREE.Object3D, side: "L" | "R"): void {
  const bone = root.getObjectByName("forefoot_" + side);
  if (!bone) return;
  bone.getWorldPosition(loop.position);
  bone.getWorldQuaternion(loop.quaternion);
}

// Tails leave the centre of the cuff's width, outside the foot.
function loopEdge(loop: THREE.Object3D, side: "L" | "R"): THREE.Vector3 {
  return loop.localToWorld(new THREE.Vector3(side === "L" ? -0.052 : 0.052, -0.012, 0));
}

function span(obj: THREE.Object3D, start: THREE.Vector3, end: THREE.Vector3): void {
  const axis = end.clone().sub(start);
  obj.position.lerpVectors(start, end, 0.5);
  obj.scale.y = axis.length();
  obj.quaternion.setFromUnitVectors(up, axis.normalize());
}

const wrapSteps = 24;

function shinStrap(): THREE.Mesh {
  const material = rubber();
  material.side = THREE.DoubleSide;
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1, wrapSteps + 2, 1), material);
}

// In the shin's transverse plane, join the anchor to the two tangents
// of the calf and wrap around the far arc. The strap stays below the joint.
function wrapShin(obj: THREE.Object3D, shin: THREE.Object3D, anchor: THREE.Vector3, side: "L" | "R"): void {
  const geometry = (obj as THREE.Mesh).geometry;
  const positions = geometry.attributes.position;
  obj.position.set(side === "L" ? -0.006 : 0.006, 0.08, -0.048).applyMatrix4(shin.matrixWorld);
  shin.getWorldQuaternion(obj.quaternion);
  const end = obj.worldToLocal(anchor.clone());
  const radius = 0.0625;
  const heading = Math.atan2(end.z, end.x);
  const tangent = Math.acos(Math.min(1, radius / Math.hypot(end.x, end.z)));
  const count = wrapSteps + 3;
  for (let i = 0; i < count; i++) {
    const tail = i === 0 || i === count - 1;
    const angle = heading + tangent + (2 * Math.PI - 2 * tangent) * (i - 1) / wrapSteps;
    const x = tail ? end.x : radius * Math.cos(angle);
    const z = tail ? end.z : radius * Math.sin(angle);
    const y = tail ? end.y : 0;
    positions.setXYZ(i, x, y + 0.023, z);
    positions.setXYZ(i + count, x, y - 0.023, z);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

// Cross-section of the upper thigh 135 mm along its local Y axis. The
// femoral head is lateral to the center of the soft tissue on this rig.
const cuffX = 0.0915, cuffZ = 0.096;

function thighCuff(): THREE.Mesh[] {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, cuffX, cuffZ, 0, Math.PI * 2, false, 0);
  const inner = new THREE.Path();
  inner.absellipse(0, 0, cuffX - 0.006, cuffZ - 0.006, 0, Math.PI * 2, true, 0);
  shape.holes.push(inner);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.052, bevelEnabled: false, curveSegments: 24 });
  geometry.translate(0, 0, -0.026).rotateX(Math.PI / 2);
  const cuff = new THREE.Mesh(geometry, rubber());
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 16), rubber());
  const cue = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.055, 24),
    new THREE.MeshStandardMaterial({ color: 0x21b4bd }));
  return [cuff, band, cue];
}

function placeThighCuff(
  [cuff, band, cue]: THREE.Object3D[], thigh: THREE.Object3D, side: "L" | "R", tie: THREE.Vector3
): void {
  cuff.position.set(side === "L" ? 0.023 : -0.023, 0.135, 0.005);
  thigh.localToWorld(cuff.position);
  thigh.getWorldQuaternion(cuff.quaternion);
  // Project the tie into the cuff plane. The band exits the ellipse on
  // the anchor side even when the thigh flexes or the pole moves.
  const edge = cuff.worldToLocal(tie.clone());
  edge.y = 0;
  const radius = Math.hypot(edge.x / cuffX, edge.z / cuffZ);
  if (radius > 1e-6) edge.divideScalar(radius);
  else edge.set(side === "L" ? -cuffX : cuffX, 0, 0);
  cuff.localToWorld(edge);
  span(band, edge, tie);
  cue.position.lerpVectors(edge, tie, 0.42);
  cue.quaternion.copy(band.quaternion);
}

export function createTrainingProp(spec: AccessorySpec, forefootResistance = false): THREE.Object3D[] {
  if (spec.kind === "stability_ball") return [ballShell()];
  if (spec.kind === "slider") {
    const both = spec.attach === "both_feet" || spec.attach === "both_heels";
    return Array.from({ length: both ? 2 : 1 }, () => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.012, 40), rubber());
      disc.receiveShadow = true;
      return disc;
    });
  }
  if (spec.kind === "ankle_weight" || spec.attach.startsWith("ankle_to_pole_")) {
    return createAnkleProp(spec.kind === "ankle_weight");
  }
  if (spec.attach.startsWith("ankle_glide_to_pole_")) return ankleGlideBand();
  if (spec.attach.startsWith("wrist_to_pole_")) return wristBand();
  if (spec.attach.startsWith("foot_over_shoulder_")) return shoulderBand();
  if (spec.attach === "behind_shins") return [shinStrap(), shinStrap()];
  if (spec.attach.startsWith("proximal_thigh_to_pole_")) return thighCuff();
  const tail = () => new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 1, 12), rubber());
  if (spec.attach === "between_forefeet") return [forefootLoop("L"), forefootLoop("R"), tail()];
  if (spec.attach.startsWith("forefoot_")) {
    const loop = forefootLoop(spec.attach.endsWith("_R") ? "R" : "L");
    if (spec.attach.startsWith("forefoot_to_hands_")) return [loop, tail(), tail()];
    if (!forefootResistance) return [loop, tail()];
    // Take up the clearance around the metatarsals in these toes-relaxed poses.
    loop.scale.set(0.97, 1, 0.94);
    return [loop, tail(), tractionArrow()];
  }
  const radius = spec.attach.includes("toe") ? 0.005 : 0.012;
  return [new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), rubber())];
}

export function updateTrainingProp(
  spec: AccessorySpec, objs: THREE.Object3D[], root: THREE.Object3D, left: THREE.Vector3,
  right: THREE.Vector3, apparatus: ApparatusSpec[] = [], tags: readonly string[] = []
): void {
  const point = (bone: string) => root.getObjectByName(bone)?.getWorldPosition(new THREE.Vector3());
  const obj = objs[0];
  const side = spec.attach.endsWith("_R") ? "R" : "L";
  if (spec.kind === "slider") {
    objs.forEach((disc, i) => {
      const leg = i ? "R" : side;
      // Project the calcaneal pad as the toes lift.
      const foot = spec.attach.includes("heel")
        ? root.getObjectByName("hindfoot_" + leg)?.localToWorld(new THREE.Vector3(0, -0.022, -0.065))
        : point("forefoot_" + leg);
      if (foot) disc.position.set(foot.x, 0.006, foot.z);
    });
  } else if (spec.kind === "stability_ball") {
    const knees = spec.attach === "between_knees";
    const start = knees ? point("shin_L") : left;
    const end = knees ? point("shin_R") : right;
    if (!start || !end) return;
    obj.position.lerpVectors(start, end, 0.5);
    // Cupped hands touch with the fingertips and thumb. Flat palms meet the shell 7 mm past the palm center.
    const inset = knees ? 0.065 : tags.includes("flat-palms") ? -0.007 : 0.02;
    let radius = start.distanceTo(end) / 2 - inset;
    if (knees) {
      // With the knees apart the shell meets the inner thighs before the knees.
      // Approximate the taper from a 65 mm knee to 83 mm at 150 mm up the femur.
      const fit = (knee: THREE.Vector3, hip?: THREE.Vector3) => {
        if (!hip) return radius;
        const axis = new THREE.Line3(knee, hip);
        const nearest = axis.closestPointToPoint(obj.position, true, new THREE.Vector3());
        return nearest.distanceTo(obj.position) - (0.065 + 0.12 * nearest.distanceTo(knee));
      };
      radius = Math.min(radius, fit(start, point("thigh_L")), fit(end, point("thigh_R")));
    }
    radius = THREE.MathUtils.clamp(radius, 0.13, 0.4);
    obj.scale.setScalar(radius);
    const hips = knees && tags.includes("soft-ball") && point("thigh_L")?.lerp(point("thigh_R") ?? start, 0.5);
    if (hips) {
      // A soft ball, 414 mm across at rest, keeps its volume: it narrows between the knees and
      // bulges up, down and forward. The thighs converge behind it, so its back stays put.
      const rest = 0.20695, bulge = Math.sqrt(rest ** 3 / radius);
      obj.position.addScaledVector(hips.subVectors(obj.position, hips).normalize(), bulge - rest);
      obj.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), start.clone().sub(end).normalize());
      obj.scale.set(radius, bulge, bulge);
    }
  } else if (spec.kind === "ankle_weight") {
    updateAnkleProp(objs, root, side);
  } else if (spec.attach === "between_forefeet") {
    placeLoop(obj, root, "L");
    placeLoop(objs[1], root, "R");
    span(objs[2], loopEdge(obj, "R"), loopEdge(objs[1], "L"));
  } else if (spec.attach.startsWith("forefoot_to_hands_")) {
    placeLoop(obj, root, side);
    span(objs[1], loopEdge(obj, "L"), left);
    span(objs[2], loopEdge(obj, "R"), right);
  } else if (spec.attach.startsWith("foot_over_shoulder_")) {
    fitShoulderBand(objs, root, side, side === "L" ? right : left);
  } else if (requiresBandPole(spec.attach)) {
    const anchor = apparatus.find(a => a.kind === "pole");
    for (const part of objs) part.visible = Boolean(anchor);
    if (!anchor) return;
    // Tie just below the cap of the first pole, including the default Studio pole.
    const [x, y, z] = anchor.position_m ?? [0, -0.35, 0];
    const tie = new THREE.Vector3(x, z + (anchor.size_m?.[2] ?? 1.5) - 0.024, -y);
    if (spec.attach.startsWith("ankle_to_pole_")) {
      updateAnkleProp(objs, root, side, tie);
    } else if (spec.attach.startsWith("ankle_glide_to_pole_")) {
      fitAnkleGlideBand(objs, root, side, tie);
    } else if (spec.attach.startsWith("wrist_to_pole_")) {
      fitWristBand(objs, root, side, tie);
    } else if (spec.attach === "behind_shins") {
      for (const [i, leg] of (["L", "R"] as const).entries()) {
        const shin = root.getObjectByName("shin_" + leg);
        if (shin) wrapShin(objs[i], shin, tie, leg);
      }
    } else if (spec.attach.startsWith("proximal_thigh_to_pole_")) {
      const thigh = root.getObjectByName("thigh_" + side);
      if (thigh) placeThighCuff(objs, thigh, side, tie);
    } else {
      placeLoop(obj, root, side);
      const [, band, cue] = objs;
      // Pull through the centre of the sole for a forward anchor. Keep the
      // outside exit for inversion and the existing knee-extension route.
      const start = cue && tags.includes("dorsiflexion")
        ? obj.localToWorld(new THREE.Vector3(0, -0.012, -0.026))
        : loopEdge(obj, side);
      span(band, start, tie);
      if (cue) {
        cue.position.lerpVectors(start, tie, 0.6);
        cue.quaternion.copy(band.quaternion);
      }
    }
  } else {
    const anchor = apparatus.find(a => a.kind === "pole");
    const [x, y, z] = anchor?.position_m ?? [0, -1.5, 0];
    const top = new THREE.Vector3(x, z + (anchor?.size_m?.[2] ?? 1.5), -y);
    const start = spec.attach === "between_toes" ? point("toe_1_02_L") :
      spec.attach.startsWith("toe_") ? point("toe_1_02_" + side) :
      spec.attach === "between_hands" ? left : top;
    const end = spec.attach === "between_toes" ? point("toe_1_02_R") :
      spec.attach === "between_hands" || side === "R" ? right : left;
    if (!start || !end) return;
    span(obj, start, end);
  }
}
