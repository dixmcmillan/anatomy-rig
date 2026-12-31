import {
  Box3, Matrix4, Mesh, Quaternion, Vector3,
  type AnimationAction, type BufferAttribute, type SkinnedMesh,
} from "three";

// A hand that rests on the body is posed for the original skin. Under another
// build, carry the whole hand with the skin below it and let the elbow and
// shoulder take up the change, so the wrist and fingers keep their shape.
// The contact is found from the surfaces themselves: published clips do not say
// which hand rests where, and many rest one with joint angles alone.

const HAND = /^(hand|palm|thumb|index|middle|ring|pinky)/, ARM = /^(clavicle|scapula|upper_arm|forearm)/;
/** Metres from the original skin. Past REACH a hand is not resting on it. The change eases in from there to TOUCH. */
const REACH = 0.03, TOUCH = 0.004;
// Tuned on hands resting on the hip. HAND_LENGTH weighs a tilt against a move.
// MOTION_COST and STRAY_COST hold the hand back, and SUNK is the depth, in
// metres, that counts as much again as a point in full contact.
const HAND_LENGTH = 0.18, MOTION_COST = 0.02, STRAY_COST = 0.02, ROUNDS = 8, SUNK = 0.0004;
// Find the change this often through the clip, once per build. Playback interpolates.
const PER_SECOND = 6, MAX_SAMPLES = 90;

const near = (gap: number) => Math.min(1, Math.max(0, (REACH - gap) / (REACH - TOUCH)));

type Side = "L" | "R";
/** Where the wrist goes and how the hand tilts, as a rotation vector, in the hand's own frame. */
type Step = { move: Vector3; tilt: Vector3 };
type Shift = { side: Side; duration: number; steps: Step[] };

/** Read the original skin and normal under the pose now showing, along with the build's skin. */
function reader(body: SkinnedMesh, base: BufferAttribute) {
  const { position } = body.geometry.attributes;
  const tip = new Vector3(), change = new Vector3();
  return {
    original(i: number, target: Vector3) {
      Mesh.prototype.getVertexPosition.call(body, i, target);
      target.add(change.fromBufferAttribute(base, i)).sub(change.fromBufferAttribute(position, i));
      return body.applyBoneTransform(i, target).applyMatrix4(body.matrixWorld);
    },
    normal(i: number, target: Vector3, skin: BufferAttribute, facing: BufferAttribute) {
      tip.fromBufferAttribute(skin, i);
      body.applyBoneTransform(i, target.copy(tip));
      body.applyBoneTransform(i, tip.addScaledVector(change.fromBufferAttribute(facing, i), 0.001));
      return target.subVectors(tip, target).transformDirection(body.matrixWorld);
    },
    build: (i: number, target: Vector3) => body.getVertexPosition(i, target).applyMatrix4(body.matrixWorld),
  };
}

/** Gaussian elimination on a small positive definite system, in place. */
function solve(rows: number[][]) {
  const size = rows.length;
  for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
    if (j === i) continue;
    const by = rows[j][i] / rows[i][i];
    for (let k = i; k <= size; k++) rows[j][k] -= by * rows[i][k];
  }
  return rows.map((row, i) => row[size] / row[i]);
}

export function restingHands(
  body: SkinnedMesh, action: AnimationAction, base: BufferAttribute, normals: BufferAttribute,
) {
  const mixer = action.getMixer();
  const { bones, boneInverses } = body.skeleton;
  const { position, normal, skinIndex, skinWeight } = body.geometry.attributes;
  const read = reader(body, base);
  const lead = Array.from({ length: position.count }, (_, i) => {
    let best = 0;
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k;
    return skinIndex.getComponent(i, best);
  });
  const arm = (side: Side) => ["upper_arm", "forearm", "hand"].map(part => bones.find(bone => bone.name === `${part}_${side}`)!);

  let shifts: Shift[] = [];
  const posed: [Quaternion, Quaternion][] = [];
  const update = mixer.update;
  // Every path that poses the figure goes through the mixer: playback, seeking,
  // guides, framing and snapshots. It skips a joint whose track did not
  // change, so give it back the joints exactly as it left them.
  mixer.update = dt => {
    undo();
    update.call(mixer, dt);
    for (const shift of shifts) reach(shift);
    return mixer;
  };
  function undo() {
    for (const [joint, before] of posed) joint.copy(before);
    posed.length = 0;
  }

  const s = new Vector3(), e = new Vector3(), w = new Vector3(), goal = new Vector3(), tilt = new Vector3();
  const axis = new Vector3(), from = new Vector3(), to = new Vector3();
  /** Turn the elbow until the wrist is as far from the shoulder as its goal, then the shoulder toward it. */
  function reach({ side, duration, steps }: Shift) {
    const at = Math.min(1, Math.max(0, action.time / duration)) * (steps.length - 1), k = Math.min(steps.length - 2, Math.floor(at));
    goal.lerpVectors(steps[k].move, steps[k + 1].move, at - k);
    tilt.lerpVectors(steps[k].tilt, steps[k + 1].tilt, at - k);
    if (goal.lengthSq() < 1e-10 && tilt.lengthSq() < 1e-8) return;
    const [upper, fore, hand] = arm(side);
    hand.updateWorldMatrix(true, false);
    s.setFromMatrixPosition(upper.matrixWorld);
    e.setFromMatrixPosition(fore.matrixWorld);
    w.setFromMatrixPosition(hand.matrixWorld);
    const facing = hand.getWorldQuaternion(new Quaternion());
    goal.applyQuaternion(facing).add(w);
    const angle = tilt.length();
    facing.multiply(new Quaternion().setFromAxisAngle(tilt.divideScalar(angle || 1), angle));

    from.subVectors(s, e);
    to.subVectors(w, e);
    const a = from.length(), b = to.length();
    const reachable = Math.min(goal.distanceTo(s), a + b - 1e-4);
    const bend = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - reachable ** 2) / (2 * a * b)))) - from.angleTo(to);
    axis.crossVectors(from, to);
    const elbow = new Quaternion();
    // A straight arm has no plane to bend in.
    if (axis.lengthSq() > 1e-8) elbow.setFromAxisAngle(axis.normalize(), bend);
    w.copy(to).applyQuaternion(elbow).add(e);
    const shoulder = new Quaternion().setFromUnitVectors(from.subVectors(w, s).normalize(), to.subVectors(goal, s).normalize());

    const above = [upper, fore, hand].map(bone => bone.parent!.getWorldQuaternion(new Quaternion()));
    for (const bone of [upper, fore, hand]) posed.push([bone.quaternion, bone.quaternion.clone()]);
    // Express each world turn in its joint's parent.
    const turn = (bone: typeof hand, parent: Quaternion, by: Quaternion) =>
      bone.quaternion.premultiply(parent.clone().invert().multiply(by).multiply(parent));
    turn(upper, above[0], shoulder);
    turn(fore, above[1], elbow);
    // The hand faces as it did, plus the tilt that keeps it flat on the skin.
    hand.quaternion.copy(shoulder.multiply(elbow).multiply(above[2]).invert().multiply(facing));
  }

  /** How far each hand must move at the pose now showing. */
  function measure(hand: number[], byBone: number[][], side: Side) {
    const points = hand.map(i => read.original(i, new Vector3()));
    // Compare in each bone's rest frame first. Only skin near the hand is worth posing.
    const skin: number[] = [], box = new Box3(), rest = new Vector3(), toRest = new Matrix4();
    byBone.forEach((vertices, b) => {
      if (!vertices.length) return;
      toRest.multiplyMatrices(bones[b].matrixWorld, boneInverses[b]).invert();
      box.makeEmpty();
      for (const p of points) box.expandByPoint(rest.copy(p).applyMatrix4(toRest));
      box.expandByScalar(REACH * 1.5);
      for (const i of vertices) if (box.containsPoint(rest.fromBufferAttribute(base, i))) skin.push(i);
    });
    const none = { move: new Vector3(), tilt: new Vector3() };
    if (!skin.length) return none;
    const wrist = arm(side)[2], pivot = wrist.getWorldPosition(new Vector3());
    const surface = (at: typeof read.build, bind: BufferAttribute, facing: BufferAttribute) =>
      skin.map(i => ({ at: at(i, new Vector3()), out: read.normal(i, new Vector3(), bind, facing) }));
    const before = surface(read.original, base, normals);
    const after = surface(read.build, position as BufferAttribute, normal as BufferAttribute);
    const lever = new Vector3(), moved = new Vector3(), tilted = new Quaternion();
    /** Height above the nearest skin vertex, along its normal. */
    const above = (p: Vector3, skin: typeof before) => {
      let gap = Infinity, nearest = skin[0];
      for (const vertex of skin) {
        const d = p.distanceToSquared(vertex.at);
        if (d < gap) { gap = d; nearest = vertex; }
      }
      return { gap: Math.sqrt(gap), height: moved.subVectors(p, nearest.at).dot(nearest.out), out: nearest.out };
    };
    const contacts = points.map(p => ({ p, ...above(p, before) })).filter(({ gap }) => gap < REACH);
    if (!contacts.length) return none;
    // Give each point the height it has on Original. Find the skin below it
    // again every round, and weigh points that still enter the build more, so
    // a finger does not sink where the skin bulges.
    let found = [0, 0, 0, 0, 0, 0], carried = found;
    const at = new Vector3();
    for (let round = 0; round < ROUNDS; round++) {
      const rows = Array.from({ length: 6 }, () => new Array<number>(7).fill(0));
      let total = 0;
      tilt.fromArray(found, 3).divideScalar(HAND_LENGTH);
      const angle = tilt.length();
      tilted.setFromAxisAngle(tilt.divideScalar(angle || 1), angle);
      for (const { p, gap, height } of contacts) {
        at.subVectors(p, pivot).applyQuaternion(tilted);
        lever.copy(at);
        const { height: now, out: n } = above(at.add(pivot).add(moved.fromArray(found)), after);
        lever.cross(n).divideScalar(HAND_LENGTH);
        const row = [...n, ...lever];
        row.push(height - now + found.reduce((sum, v, i) => sum + v * row[i], 0));
        const w = near(gap) ** 2 + Math.max(0, Math.min(0, height) - now) / SUNK;
        for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) rows[i][j] += w * row[i] * row[j];
        total += w;
      }
      // The first round carries the hand with the skin below it. The rest stay
      // close to that, or the hand would slide along the skin to a better fit.
      const cost = total * (round ? STRAY_COST : MOTION_COST);
      for (let i = 0; i < 6; i++) {
        rows[i][i] += cost;
        rows[i][6] += cost * carried[i];
      }
      found = solve(rows);
      if (!round) carried = found;
    }
    const closest = Math.min(...contacts.map(({ gap }) => gap));
    const ease = near(closest), own = wrist.getWorldQuaternion(new Quaternion()).invert();
    return {
      move: new Vector3(...found.slice(0, 3)).multiplyScalar(ease).applyQuaternion(own),
      tilt: new Vector3(...found.slice(3)).multiplyScalar(ease / HAND_LENGTH).applyQuaternion(own),
    };
  }

  /** Fit the build now in the geometry, or clear the correction for Original. Leaves the playhead alone. */
  return (fit: boolean) => {
    undo();
    shifts = [];
    bones[0].updateWorldMatrix(true, true);
    if (!fit) return;
    const { time } = action, { duration } = action.getClip();
    const count = Math.min(MAX_SAMPLES, Math.max(2, Math.ceil(duration * PER_SECOND)));
    const found = (["L", "R"] as const).map(side => {
      const mine = (i: number) => bones[lead[i]].name.endsWith(`_${side}`);
      const byBone: number[][] = bones.map(() => []);
      for (let i = 0; i < position.count; i++) {
        const { name } = bones[lead[i]];
        if (mine(i) && (HAND.test(name) || ARM.test(name))) continue;
        if ([0, 1, 2].some(k => position.getComponent(i, k) !== base.getComponent(i, k))) byBone[lead[i]].push(i);
      }
      const hand = [...lead.keys()].filter(i => mine(i) && HAND.test(bones[lead[i]].name)).filter((_, k) => k % 12 === 0);
      return { side, duration, byBone, hand, steps: [] as Step[] };
    });
    for (let k = 0; k <= count; k++) {
      action.time = duration * k / count;
      update.call(mixer, 0);
      bones[0].updateWorldMatrix(true, true);
      for (const { side, byBone, hand, steps } of found) steps.push(measure(hand, byBone, side));
    }
    shifts = found.filter(({ steps }) => steps.some(({ move }) => move.lengthSq() > 0));
    action.time = time;
    mixer.update(0);
    // Guides, bounds and picking read the pose before the next frame is drawn.
    bones[0].updateWorldMatrix(true, true);
  };
}
