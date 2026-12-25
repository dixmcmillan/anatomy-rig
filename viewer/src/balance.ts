import * as THREE from "three";
import type { MotionPhase } from "./registry.js";

type Cue = Pick<MotionPhase, "t" | "label">;

const stageLabel = /^[1-4]\. /;

// Freeze Stop through the assisted return. A numbered demonstration resets
// the watch, including on direct seeks into a different stage.
export function balanceWatch(phases: Cue[], time: number) {
  let label = "";
  let start: number | undefined;
  let stop: number | undefined;
  for (const phase of phases) {
    if (stageLabel.test(phase.label)) {
      if (phase.t > time && start !== undefined) break;
      start = stop = undefined;
    }
    if (phase.t <= time) label = phase.label;
    if (phase.label === "Hold") start ??= phase.t;
    if (phase.label === "Stop") stop ??= phase.t;
  }
  if (start === undefined || stop === undefined || start >= stop) return null;
  const duration = stop - start;
  const cue = label === "Hold" ? "Timing" : label === "Place" || label === "Return" ? "Support"
    : stageLabel.test(label) ? "Show " + label[0] : label;
  return { cue, elapsed: THREE.MathUtils.clamp(time - start, 0, duration), duration };
}

export interface BalanceSetup {
  phases: Cue[];
  sample: (time: number) => void;
}

// The examiner previews the same solved placement and steps back out of it.
// Cache only the moving leg tracks at load, leaving the playhead independent.
function demonstrations(root: THREE.Object3D, skin: THREE.SkinnedMesh, setup: BalanceSetup) {
  const joints = skin.skeleton.bones.filter(b => /^(pelvis|thigh|shin|patella|hindfoot)/.test(b.name))
    .map(bone => ({ bone, source: root.getObjectByName(bone.name)! }));
  const { phases, sample } = setup;
  const stages = phases.filter((p, i) => stageLabel.test(p.label) && phases[i - 1]?.label !== p.label);
  return stages.flatMap((stage, i) => {
    const end = stages[i + 1]?.t ?? phases[phases.length - 1].t;
    const at = (label: string) => phases.find(p => p.t >= stage.t && p.t < end && p.label === label)?.t;
    const reach = at("Reach"), place = at("Place"), steady = at("Steady"), release = at("Release");
    const ready = at("Ready, begin"), assist = at("Assist"), back = at("Return"), free = at("Let go");
    if (reach == null || place == null || steady == null || release == null ||
        ready == null || assist == null || back == null || free == null) return [];

    // Skip incomplete or reordered draft cues. Never drive the arm across stages.
    if (!(stage.t < reach && reach < place && place < steady && steady < release &&
          release < ready && ready < assist && assist < back && back < free && free < end)) return [];
    const count = THREE.MathUtils.clamp(Math.ceil((steady - place) * 40), 1, 240);
    const poses = Array.from({ length: count + 1 }, (_, index) => {
      sample(THREE.MathUtils.lerp(place, steady, index / count));
      return joints.map(({ source }) => ({ position: source.position.clone(), rotation: source.quaternion.clone() }));
    });
    return [{ start: stage.t, end, reach, place, release, ready, assist, back, free,
      show(progress: number) {
        const frame = progress * count;
        const i = Math.min(Math.floor(frame), count - 1);
        joints.forEach(({ bone }, j) => {
          const a = poses[i][j], b = poses[i + 1][j];
          bone.position.lerpVectors(a.position, b.position, frame - i);
          bone.quaternion.slerpQuaternions(a.rotation, b.rotation, frame - i);
        });
      },
    }];
  });
}

export function balanceExaminer(root: THREE.Object3D, copy: THREE.Object3D, skin: THREE.SkinnedMesh, setup: BalanceSetup) {
  const joint = (name: string) => skin.skeleton.getBoneByName(name)!;
  const position = (bone: THREE.Object3D) => bone.getWorldPosition(new THREE.Vector3());
  const rotation = (bone: THREE.Object3D) => bone.getWorldQuaternion(new THREE.Quaternion());
  const elbow = root.getObjectByName("forearm_R")!, wrist = root.getObjectByName("hand_R")!;
  const upper = joint("upper_arm_L"), lower = joint("forearm_L"), hand = joint("hand_L");
  const arm = position(lower).sub(position(upper)), forearm = position(hand).sub(position(lower));
  const a = arm.length(), b = forearm.length();
  arm.normalize();
  forearm.normalize();
  const armRest = rotation(upper), forearmRest = rotation(lower);
  const palm = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.15, 1.42, "YXZ")).multiply(rotation(hand));
  const guard = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -1.08, 1.5, "YXZ")).multiply(rotation(hand));
  const fingers = ["index", "middle", "ring", "pinky"].flatMap((finger, i) =>
    ["01", "02", "03"].map(n => {
      const bone = joint(`${finger}_${n}_L`);
      return { bone, rest: bone.quaternion.clone(), curl: [0.671, 0.699, 0.570, 0.345][i] };
    }));
  joint("thumb_01_L").rotateZ(0.35);
  const stages = demonstrations(root, skin, setup);
  copy.position.set(-0.83, 0, 0.219);
  copy.rotation.y = 0.4;

  function orient(bone: THREE.Bone, world: THREE.Quaternion) {
    bone.quaternion.copy(rotation(bone.parent!).invert().multiply(world));
  }

  return (time: number) => {
    const stage = stages.find(s => s.start <= time && time < s.end);
    let open = 1;
    if (stage) {
      const ease = (from: number, to: number) => THREE.MathUtils.smoothstep(time, from, to);
      const progress = THREE.MathUtils.clamp((time - stage.start) / (stage.reach - stage.start), 0, 1);
      stage.show(Math.min(1, 3 * progress, 3 * (1 - progress)));
      open = 1 - ease(stage.reach, stage.place) + ease(stage.release, stage.ready)
        - ease(stage.assist, stage.back) + ease(stage.free, stage.end);
    } else {
      stages[0]?.show(0);
    }
    // Fit the palm across the bent forearm. Open the fingers and lift before
    // withdrawing sideways. Both the target and elbow are absolute on seek.
    const target = position(elbow).lerp(position(wrist), 0.47);
    const shoulder = position(upper);
    target.x -= 0.075;
    target.y += 0.05885 + 0.14 * open;
    target.lerp(shoulder.clone().add(new THREE.Vector3(0.115, -0.115, 0.194)), open * open);
    const axis = target.sub(shoulder);
    const d = THREE.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.001, a + b - 0.001);
    axis.normalize();
    const along = (d * d + a * a - b * b) / (2 * d);
    const pole = new THREE.Vector3(0, -1, -0.52);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const bend = pole.multiplyScalar(Math.sqrt(a * a - along * along)).addScaledVector(axis, along);
    const reach = axis.multiplyScalar(d).sub(bend);
    orient(upper, new THREE.Quaternion().setFromUnitVectors(arm, bend.normalize()).multiply(armRest));
    orient(lower, new THREE.Quaternion().setFromUnitVectors(forearm, reach.normalize()).multiply(forearmRest));
    orient(hand, palm.clone().slerp(guard, open * open));
    for (const { bone, rest, curl } of fingers) {
      bone.quaternion.copy(rest);
      bone.rotateZ(-THREE.MathUtils.lerp(curl, 0.1, open));
    }
  };
}
