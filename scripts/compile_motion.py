#!/usr/bin/env python3
"""Headless Blender script: compile semantic motions/*.json into animated .glb clips + manifest.

Usage:
  blender --background --python-exit-code 1 --python scripts/compile_motion.py -- \
    --rig dist/base-figure.blend --schema schemas/rig-schema.json \
    --motions-dir motions --out-dir dist/motions
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Compile semantic movement JSONs to animated GLBs.")
    parser.add_argument("--rig", required=True, help="Path to base-figure.blend")
    parser.add_argument("--schema", required=True, help="Path to schemas/rig-schema.json")
    parser.add_argument("--motions-dir", required=True, help="Directory containing motions/*.json")
    parser.add_argument("--out-dir", required=True, help="Output directory for compiled .glb and manifest.json")
    return parser.parse_args(argv)


def ease_t(u: float, mode: str) -> float:
    u = max(0.0, min(1.0, u))
    if mode == "linear":
        return u
    if mode == "ease_in":
        return u * u * (2.0 - u)
    if mode == "ease_out":
        return 1.0 - (1.0 - u) * (1.0 - u)
    # Default smoothstep (cubic Hermite with zero start/end velocity)
    return u * u * (3.0 - 2.0 * u)


def sample_motion_at(motion: dict, rig_schema: dict, t: float) -> tuple[dict[str, float], Vector]:
    kfs = motion["keyframes"]
    if t <= kfs[0]["t"]:
        a = b = kfs[0]
        w = 0.0
    elif t >= kfs[-1]["t"]:
        a = b = kfs[-1]
        w = 0.0
    else:
        a, b = kfs[0], kfs[-1]
        for i in range(len(kfs) - 1):
            if kfs[i]["t"] <= t <= kfs[i + 1]["t"]:
                a, b = kfs[i], kfs[i + 1]
                break
        span = max(1e-6, b["t"] - a["t"])
        w = ease_t((t - a["t"]) / span, b.get("easing", "smooth"))

    all_dof_names = set(a.get("dofs", {}).keys()) | set(b.get("dofs", {}).keys())
    sampled: dict[str, float] = {}
    for name in all_dof_names:
        va = float(a.get("dofs", {}).get(name, 0.0))
        vb = float(b.get("dofs", {}).get(name, 0.0))
        sampled[name] = va * (1.0 - w) + vb * w

    # Apply coupled rhythms (e.g., scapulohumeral rhythm) unless explicitly overridden
    dofs_spec = rig_schema["dofs"]
    for rhythm in rig_schema.get("coupled_rhythms", []):
        max_drv = max(sampled.get(drv, 0.0) for drv in rhythm.get("drivers", []))
        thresh = float(rhythm.get("threshold_deg", 0.0))
        if max_drv > thresh:
            excess = max_drv - thresh
            for tgt in rhythm.get("targets", []):
                tdof = tgt["dof"]
                if tdof not in all_dof_names:
                    val = excess * float(tgt["ratio"])
                    spec = dofs_spec[tdof]
                    sampled[tdof] = max(spec["min_deg"], min(spec["max_deg"], val))

    off_a = Vector(a.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
    off_b = Vector(b.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
    pelvis_off = off_a.lerp(off_b, w)
    return sampled, pelvis_off


def world_axis_matrix(axis: str, rad: float) -> Matrix:
    return Matrix.Rotation(rad, 3, axis)


def orthonormal_world_delta(down_dir: Vector, fwd_dir: Vector) -> Matrix:
    """Build world-space rotation matrix mapping rest -Z -> down_dir and rest -Y -> fwd_dir."""
    col_z = (-down_dir).normalized()
    fwd_proj = fwd_dir - col_z * fwd_dir.dot(col_z)
    if fwd_proj.length < 1e-5:
        fwd_proj = Vector((0.0, -1.0, 0.0))
    col_y = (-fwd_proj).normalized()
    col_x = col_y.cross(col_z).normalized()
    col_y = col_z.cross(col_x).normalized()
    return Matrix((col_x, col_y, col_z)).transposed()


def solve_leg_ik(
    arm_obj: bpy.types.Object,
    side: str,
    ankle_target: Vector,
    foot_fwd: Vector,
    pelvis_world_rot: Matrix,
) -> None:
    """Analytical 2-bone leg IK locking the ankle & flat foot to stance coordinates."""
    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
    shin_pb = arm_obj.pose.bones[f"shin_{side}"]
    foot_pb = arm_obj.pose.bones[f"foot_{side}"]

    hip_pos = thigh_pb.head.copy()
    l1 = (thigh_pb.bone.tail_local - thigh_pb.bone.head_local).length
    l2 = (shin_pb.bone.tail_local - shin_pb.bone.head_local).length

    delta = ankle_target - hip_pos
    dist = delta.length
    min_d = abs(l1 - l2) + 0.005
    max_d = l1 + l2 - 0.001
    if dist < 1e-5:
        return
    d_clamped = max(min_d, min(max_d, dist))
    u = delta / dist

    # Knee tracks forward along the foot's toe-out plane
    pole = foot_fwd.normalized()
    v = pole - u * pole.dot(u)
    if v.length < 1e-5:
        v = Vector((0.0, -1.0, 0.0))
    else:
        v.normalize()

    a = (l1 * l1 - l2 * l2 + d_clamped * d_clamped) / (2.0 * d_clamped)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    knee_pos = hip_pos + u * a + v * h

    r_thigh_world = orthonormal_world_delta(knee_pos - hip_pos, v)
    r_shin_world = orthonormal_world_delta(ankle_target - knee_pos, v)
    r_foot_world = orthonormal_world_delta(Vector((0.0, 0.0, -1.0)), foot_fwd)

    for pb, parent_delta, target_world in (
        (thigh_pb, pelvis_world_rot, r_thigh_world),
        (shin_pb, r_thigh_world, r_shin_world),
        (foot_pb, r_shin_world, r_foot_world),
    ):
        r_rest = pb.bone.matrix_local.to_3x3()
        r_rel = parent_delta.inverted() @ target_world
        pb.rotation_quaternion = (r_rest.inverted() @ r_rel @ r_rest).to_quaternion()


def apply_pose(
    arm_obj: bpy.types.Object,
    rig_schema: dict,
    dof_values: dict[str, float],
    pelvis_extra_world: Vector,
    rest_foot_anchor: dict[str, Vector],
    ground_contact: str,
    stance_lock: dict[str, dict[str, Vector]] | None = None,
) -> None:
    dofs_spec = rig_schema["dofs"]
    # Group DOFs by bone
    by_bone: dict[str, list[tuple[int, str, float]]] = {}
    for dof_name, deg in dof_values.items():
        if abs(deg) < 1e-6:
            continue
        spec = dofs_spec[dof_name]
        rad = math.radians(deg * spec["sign"])
        by_bone.setdefault(spec["bone"], []).append((spec.get("order", 0), spec["world_axis"], rad))

    # Reset all pose bones first
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)

    # Compute desired world-frame clinical rotations per bone
    bone_r_world: dict[str, Matrix] = {}
    for bone_name, items in by_bone.items():
        items.sort(key=lambda x: x[0])
        r_world = Matrix.Identity(3)
        for _, axis, rad in items:
            # Intrinsic composition in clinical order (flexion -> abduction -> axial rotation)
            r_world = r_world @ world_axis_matrix(axis, rad)
        bone_r_world[bone_name] = r_world

    # Clinical shoulder DOFs are humerothoracic (upper arm relative to thorax),
    # so compensate upper_arm for parent clavicle+scapula rotation while keeping
    # visible scapulohumeral motion on the clavicle and scapula.
    for side in ("L", "R"):
        ua = f"upper_arm_{side}"
        clav = f"clavicle_{side}"
        scap = f"scapula_{side}"
        if ua in bone_r_world or clav in bone_r_world or scap in bone_r_world:
            r_girdle = bone_r_world.get(clav, Matrix.Identity(3)) @ bone_r_world.get(scap, Matrix.Identity(3))
            r_ht = bone_r_world.get(ua, Matrix.Identity(3))
            bone_r_world[ua] = r_girdle.inverted() @ r_ht

    # Set clinical rotations via similarity transform R_local = R_rest^-1 @ R_world @ R_rest
    for bone_name, r_world in bone_r_world.items():
        pb = arm_obj.pose.bones[bone_name]
        r_rest = pb.bone.matrix_local.to_3x3()
        r_local = r_rest.inverted() @ r_world @ r_rest
        pb.rotation_quaternion = r_local.to_quaternion()

    # Ground contact stabilization: anchor planted foot/feet to rest-pose floor contact
    pelvis_pb = arm_obj.pose.bones["pelvis"]
    pelvis_rest = pelvis_pb.bone.matrix_local.to_3x3()
    world_shift = pelvis_extra_world.copy()

    if ground_contact != "none":
        bpy.context.view_layer.update()
        foot_names = {
            "both_feet": ["foot_L", "foot_R"],
            "left_foot": ["foot_L"],
            "right_foot": ["foot_R"],
        }.get(ground_contact, ["foot_L", "foot_R"])

        cur_points: list[Vector] = []
        rest_points: list[Vector] = []
        for fn in foot_names:
            fpb = arm_obj.pose.bones[fn]
            cur_points.append((fpb.head + fpb.tail) * 0.5)
            rest_points.append(rest_foot_anchor[fn])

        avg_cur = sum(cur_points, Vector((0.0, 0.0, 0.0))) / len(cur_points)
        avg_rest = sum(rest_points, Vector((0.0, 0.0, 0.0))) / len(rest_points)

        # Also check lowest ankle/toe Z so feet never penetrate the floor plane
        min_cur_z = min(min(arm_obj.pose.bones[fn].head.z, arm_obj.pose.bones[fn].tail.z) for fn in foot_names)
        min_rest_z = min(rest_foot_anchor[f"{fn}_min_z"] for fn in foot_names)

        world_shift.x += avg_rest.x - avg_cur.x
        world_shift.y += avg_rest.y - avg_cur.y
        world_shift.z += min_rest_z - min_cur_z

    pelvis_pb.location = pelvis_rest.inverted() @ world_shift

    # Analytical 2-bone IK foot lock so planted feet never slide medially/laterally
    if stance_lock and ground_contact != "none":
        bpy.context.view_layer.update()
        pelvis_world_rot = bone_r_world.get("pelvis", Matrix.Identity(3))
        sides = {
            "both_feet": ("L", "R"),
            "left_foot": ("L",),
            "right_foot": ("R",),
        }.get(ground_contact, ())
        for side in sides:
            if side in stance_lock:
                solve_leg_ik(
                    arm_obj,
                    side,
                    stance_lock[side]["ankle"],
                    stance_lock[side]["fwd"],
                    pelvis_world_rot,
                )


def compute_rest_foot_anchors(arm_obj: bpy.types.Object) -> dict[str, Vector | float]:
    anchors: dict[str, Vector | float] = {}
    for fn in ("foot_L", "foot_R"):
        b = arm_obj.data.bones[fn]
        anchors[fn] = (b.head_local + b.tail_local) * 0.5
        anchors[f"{fn}_min_z"] = min(b.head_local.z, b.tail_local.z)
    return anchors


def compile_single_motion(
    rig_path: Path,
    rig_schema: dict,
    motion_path: Path,
    out_dir: Path,
) -> dict:
    motion = json.loads(motion_path.read_text(encoding="utf-8"))
    motion_id = motion["id"]
    fps = int(motion["fps"])
    duration_s = float(motion["duration_s"])
    total_frames = max(2, int(round(duration_s * fps)))
    ground_contact = motion.get("ground_contact", "both_feet")

    bpy.ops.wm.open_mainfile(filepath=str(rig_path))
    scene = bpy.context.scene
    scene.render.fps = fps
    scene.frame_start = 0
    scene.frame_end = total_frames

    arm_obj = bpy.data.objects["AnatomyRig"]
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)

    # Fresh action for this clip
    action = bpy.data.actions.new(name=motion_id)
    arm_obj.animation_data_create()
    arm_obj.animation_data.action = action

    rest_anchors = compute_rest_foot_anchors(arm_obj)

    # Capture planted stance foot coordinates from t=0 so IK locks feet in place throughout the motion
    stance_lock: dict[str, dict[str, Vector]] | None = None
    if ground_contact != "none":
        dof0, poff0 = sample_motion_at(motion, rig_schema, 0.0)
        apply_pose(arm_obj, rig_schema, dof0, poff0, rest_anchors, ground_contact, stance_lock=None)
        bpy.context.view_layer.update()
        stance_lock = {}
        for side in ("L", "R"):
            fpb = arm_obj.pose.bones[f"foot_{side}"]
            fwd = Vector((fpb.tail.x - fpb.head.x, fpb.tail.y - fpb.head.y, 0.0))
            if fwd.length < 1e-5:
                fwd = Vector((0.0, -1.0, 0.0))
            else:
                fwd.normalize()
            rest_ankle_z = arm_obj.data.bones[f"foot_{side}"].head_local.z
            stance_lock[side] = {
                "ankle": Vector((fpb.head.x, fpb.head.y, rest_ankle_z)),
                "fwd": fwd,
            }

    for frame in range(total_frames + 1):
        t = (frame / total_frames) * duration_s
        scene.frame_set(frame)
        dof_vals, pelvis_off = sample_motion_at(motion, rig_schema, t)
        apply_pose(arm_obj, rig_schema, dof_vals, pelvis_off, rest_anchors, ground_contact, stance_lock=stance_lock)
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)
            if pb.name == "pelvis":
                pb.keyframe_insert(data_path="location", frame=frame)

    glb_path = out_dir / f"{motion_id}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_skins=True,
        export_animations=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_bake_animation=True,
    )
    print(f"Compiled {motion_id} ({total_frames + 1} frames @ {fps}fps) -> {glb_path}")

    return {
        "id": motion_id,
        "name": motion["name"],
        "description": motion.get("description", ""),
        "glb": f"motions/{motion_id}.glb",
        "fps": fps,
        "duration_s": duration_s,
        "loop": motion.get("loop", True),
        "recommended_views": motion.get("recommended_views", ["three_quarter", "side_right", "front"]),
        "muscles": motion.get("muscles", {"primary": [], "secondary": []}),
        "phases": [
            {
                "t": kf["t"],
                "label": kf.get("label", ""),
                "cue": kf.get("cue", ""),
                "active_muscles": kf.get("active_muscles", motion.get("muscles", {"primary": [], "secondary": []})),
                "dofs": kf.get("dofs", {}),
            }
            for kf in motion["keyframes"]
        ],
    }


def main() -> None:
    args = parse_args()
    rig_path = Path(args.rig).resolve()
    schema_path = Path(args.schema).resolve()
    motions_dir = Path(args.motions_dir).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    rig_schema = json.loads(schema_path.read_text(encoding="utf-8"))
    motion_files = sorted(motions_dir.glob("*.json"))

    entries = [compile_single_motion(rig_path, rig_schema, mf, out_dir) for mf in motion_files]
    manifest = {
        "schema_version": rig_schema["schema_version"],
        "base_figure": "base-figure.glb",
        "muscle_zones": rig_schema["muscle_zones"],
        "motions": entries,
    }
    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote manifest ({len(entries)} motions) -> {manifest_path}")


if __name__ == "__main__":
    main()
