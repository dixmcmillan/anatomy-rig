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
import os
import re
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.manifest_utils import (  # noqa: E402
    build_runtime_manifest,
    build_runtime_manifest_entry,
    slim_existing_manifest_entry,
)
from scripts.validate import validate_shape_weights  # noqa: E402


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Compile semantic movement JSONs to animated GLBs.")
    parser.add_argument("--rig", required=True, help="Path to base-figure.blend")
    parser.add_argument("--schema", required=True, help="Path to schemas/rig-schema.json")
    parser.add_argument("--motions-dir", required=True, help="Directory containing motions/*.json")
    parser.add_argument("--out-dir", required=True, help="Output directory for compiled .glb and manifest.json")
    parser.add_argument(
        "--only",
        default=None,
        help="Optional motion ID slug to compile a single clip and update manifest.json in place",
    )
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


def smoothstep(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return x * x * (3.0 - 2.0 * x)


def expand_keyframe_dofs(
    kf_dofs: dict[str, float],
    rig_schema: dict,
) -> tuple[dict[str, float], dict[str, float], set[str]]:
    """Expand macro DOFs onto micro DOFs, override with explicit micro DOFs, and collect IK DOFs."""
    dofs_spec = rig_schema["dofs"]
    macro_spec = rig_schema.get("macro_dofs", {})
    ik_spec = rig_schema.get("ik_dofs", {})

    micro_dofs: dict[str, float] = {}
    ik_dofs: dict[str, float] = {}
    explicit_micro_keys: set[str] = set()

    for name, val in kf_dofs.items():
        if name in macro_spec:
            fval = float(val)
            for tgt in macro_spec[name].get("targets", []):
                tdof = tgt["dof"]
                micro_dofs[tdof] = micro_dofs.get(tdof, 0.0) + fval * float(tgt["ratio"])

    for name, val in kf_dofs.items():
        fval = float(val)
        if name in dofs_spec:
            micro_dofs[name] = fval
            explicit_micro_keys.add(name)
        elif name in ik_spec:
            ik_dofs[name] = fval

    return micro_dofs, ik_dofs, explicit_micro_keys


def _apply_coupled_rhythms(
    micro_vals: dict[str, float],
    explicit_all_micro_keys: set[str],
    rig_schema: dict,
) -> None:
    dofs_spec = rig_schema["dofs"]
    rhythm_targets: dict[str, float] = {}
    for rhythm in rig_schema.get("coupled_rhythms", []):
        max_drv = max((micro_vals.get(drv, 0.0) for drv in rhythm.get("drivers", [])), default=0.0)
        thresh = float(rhythm.get("threshold_deg", 0.0))
        if max_drv > thresh:
            excess = max_drv - thresh
            for tgt in rhythm.get("targets", []):
                tdof = tgt["dof"]
                if tdof not in explicit_all_micro_keys:
                    val = excess * float(tgt["ratio"])
                    if tdof not in rhythm_targets or abs(val) > abs(rhythm_targets[tdof]):
                        rhythm_targets[tdof] = val

    for tdof, val in rhythm_targets.items():
        spec = dofs_spec[tdof]
        micro_vals[tdof] = max(spec["min_deg"], min(spec["max_deg"], val))


def _floor_palm(rig_schema: dict, kf: dict, side: str) -> dict | None:
    # Keep a deliberate grasp or finger curl. Spread can coexist with a flat palm.
    overrides = ("hand_grip_", "hand_fist_", "hand_pinch_", "palm_", "index_", "middle_", "ring_", "pinky_")
    if any(name.endswith(f"_{side}") and name.startswith(overrides) for name in kf.get("dofs", {})):
        return None
    return rig_schema.get("biomechanics", {}).get("floor_palm")


def _motion_dofs(
    motion: dict, kf: dict, rig_schema: dict,
) -> tuple[dict[str, float], dict[str, float], set[str]]:
    micro, ik, explicit = expand_keyframe_dofs(kf.get("dofs", {}), rig_schema)
    pins = kf.get("floor_pins", motion.get("floor_pins")) or []
    for side in ("L", "R"):
        if motion.get("ground_contact") == "hands_and_feet" or f"hand_{side}" in pins:
            palm = _floor_palm(rig_schema, kf, side)
            if palm:
                for digit, angle in palm["mcp_flexion_deg"].items():
                    micro[f"{digit}_mcp_flexion_{side}"] = angle
    return micro, ik, explicit


def _floor_hand_axes(rig_schema: dict, kf: dict, side: str) -> tuple[Vector, Vector]:
    # The neutral hand bone is not parallel to the contact surface of the skin.
    palm = _floor_palm(rig_schema, kf, side) or {}
    sx = 1.0 if side == "L" else -1.0
    pitch = math.radians(palm.get("pitch_deg", 0))
    roll = math.radians(palm.get("roll_deg", 0))
    return Vector((sx * 0.08, -0.997, math.tan(pitch))).normalized(), Vector((sx * math.tan(roll), 0, 1)).normalized()


def sample_motion_at(
    motion: dict,
    rig_schema: dict,
    t: float,
) -> tuple[dict[str, float], dict[str, float], set[str], Vector, float, int, int, float]:
    kfs = motion["keyframes"]
    if t <= kfs[0]["t"]:
        a = b = kfs[0]
        a_idx = b_idx = 0
        w = 0.0
    elif t >= kfs[-1]["t"]:
        a = b = kfs[-1]
        a_idx = b_idx = len(kfs) - 1
        w = 0.0
    else:
        a, b = kfs[0], kfs[-1]
        a_idx, b_idx = 0, len(kfs) - 1
        for i in range(len(kfs) - 1):
            if kfs[i]["t"] <= t <= kfs[i + 1]["t"]:
                a, b = kfs[i], kfs[i + 1]
                a_idx, b_idx = i, i + 1
                break
        span = max(1e-6, b["t"] - a["t"])
        w = ease_t((t - a["t"]) / span, b.get("easing", "smooth"))

    micro_a, ik_a, exp_a = _motion_dofs(motion, a, rig_schema)
    micro_b, ik_b, exp_b = _motion_dofs(motion, b, rig_schema)

    all_micro_keys = set(micro_a.keys()) | set(micro_b.keys())
    micro_vals: dict[str, float] = {}
    for name in all_micro_keys:
        va = micro_a.get(name, 0.0)
        vb = micro_b.get(name, 0.0)
        micro_vals[name] = va * (1.0 - w) + vb * w

    all_ik_keys = set(ik_a.keys()) | set(ik_b.keys())
    ik_vals: dict[str, float] = {}
    for name in all_ik_keys:
        va = ik_a.get(name, 0.0)
        vb = ik_b.get(name, 0.0)
        ik_vals[name] = va * (1.0 - w) + vb * w

    _apply_coupled_rhythms(micro_vals, all_micro_keys, rig_schema)

    off_a = Vector(a.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
    off_b = Vector(b.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
    pelvis_off = off_a.lerp(off_b, w)
    heading = a.get("heading_deg", 0.0) * (1.0 - w) + b.get("heading_deg", 0.0) * w
    return micro_vals, ik_vals, exp_a | exp_b, pelvis_off, heading, a_idx, b_idx, w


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


def _swing_between_mat3(u: Vector, v: Vector) -> Matrix:
    u_n = u.normalized()
    v_n = v.normalized()
    dot = max(-1.0, min(1.0, u_n.dot(v_n)))
    if dot > 0.999999:
        return Matrix.Identity(3)
    if dot < -0.999999:
        fb = Vector((0.0, 0.0, 1.0)) if abs(u_n.z) < 0.9 else Vector((1.0, 0.0, 0.0))
        axis = u_n.cross(fb).normalized()
        return Matrix.Rotation(math.pi, 3, axis)
    axis = u_n.cross(v_n).normalized()
    angle = math.acos(dot)
    return Matrix.Rotation(angle, 3, axis)


def _set_bone_world_rel(pb: bpy.types.PoseBone, parent_delta: Matrix, target_world: Matrix) -> None:
    r_rest = pb.bone.matrix_local.to_3x3()
    r_rel = parent_delta.inverted() @ target_world
    pb.rotation_quaternion = (r_rest.inverted() @ r_rel @ r_rest).to_quaternion()


def _set_bone_local_delta(pb: bpy.types.PoseBone, r_rel: Matrix) -> None:
    r_rest = pb.bone.matrix_local.to_3x3()
    pb.rotation_quaternion = (r_rest.inverted() @ r_rel @ r_rest).to_quaternion()


def solve_leg_ik(
    arm_obj: bpy.types.Object,
    side: str,
    ankle_target: Vector,
    foot_fwd: Vector,
    pelvis_world_rot: Matrix,
    R_roll: Matrix | None = None,
    roll_deg: float = 0.0,
    foot_left: Vector | None = None,
    bone_r_world: dict[str, Matrix] | None = None,
    closed_fem_twist_rad: float = 0.0,
    tib_rad: float = 0.0,
    plane_normal: Vector | None = None,
) -> None:
    """Analytical 2-bone leg IK locking ankle/foot-roll while splitting thigh twist and preserving forefoot contact."""
    plane_n = plane_normal.normalized() if plane_normal is not None else Vector((0.0, 0.0, 1.0))
    R_roll = R_roll if R_roll is not None else Matrix.Identity(3)
    foot_left = foot_left if foot_left is not None else plane_n.cross(foot_fwd).normalized()
    bone_r_world = bone_r_world or {}
    sx = 1.0 if side == "L" else -1.0

    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
    thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
    _patella_pb = arm_obj.pose.bones[f"patella_{side}"]
    shin_pb = arm_obj.pose.bones[f"shin_{side}"]
    hindfoot_pb = arm_obj.pose.bones[f"hindfoot_{side}"]
    midfoot_pb = arm_obj.pose.bones[f"midfoot_{side}"]
    forefoot_pb = arm_obj.pose.bones[f"forefoot_{side}"]

    hip_pos = thigh_pb.head.copy()
    l1 = (thigh_twist_pb.bone.tail_local - thigh_pb.bone.head_local).length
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

    # Split thigh swing & axial twist (55% proximal thigh, 45% distal thigh_twist + closed-chain femoral counter-twist)
    r_thigh_rel = pelvis_world_rot.inverted() @ r_thigh_world
    d_thigh = (r_thigh_rel @ Vector((0.0, 0.0, -1.0))).normalized()
    r_swing = Vector((0.0, 0.0, -1.0)).rotation_difference(d_thigh).to_matrix()
    r_twist = r_swing.inverted() @ r_thigh_rel
    _, twist_rad = r_twist.to_quaternion().to_swing_twist("Z")

    r_thigh_prox_rel = r_swing @ Matrix.Rotation(0.55 * twist_rad, 3, "Z")
    r_thigh_twist_rel = Matrix.Rotation(0.45 * twist_rad + closed_fem_twist_rad * sx, 3, "Z")
    _set_bone_local_delta(thigh_pb, r_thigh_prox_rel)
    _set_bone_local_delta(thigh_twist_pb, r_thigh_twist_rel)
    r_thigh_world_actual = pelvis_world_rot @ r_thigh_prox_rel @ r_thigh_twist_rel

    # Apply explicit closed-chain tibial twist around the longitudinal shin axis (pointing proximally = +Z at rest)
    if abs(tib_rad) > 1e-6:
        shin_axis_up = (knee_pos - ankle_target).normalized()
        r_shin_world_actual = Matrix.Rotation(tib_rad * sx, 3, shin_axis_up) @ r_shin_world
    else:
        r_shin_world_actual = r_shin_world
    _set_bone_world_rel(shin_pb, r_thigh_world_actual, r_shin_world_actual)

    # Hindfoot preserves authored subtalar inversion while overriding sagittal pitch with R_roll
    r_yaw = orthonormal_world_delta(-plane_n, foot_fwd)
    r_subtalar = bone_r_world.get(f"hindfoot_{side}_subtalar", Matrix.Identity(3))
    r_hindfoot_world = R_roll @ r_yaw @ r_subtalar
    _set_bone_world_rel(hindfoot_pb, r_shin_world_actual, r_hindfoot_world)

    # Midfoot keeps its FK clinical rotation; forefoot counter-rotates against hindfoot roll so toes stay flat
    r_midfoot_fk = bone_r_world.get(f"midfoot_{side}", Matrix.Identity(3))
    _set_bone_local_delta(midfoot_pb, r_midfoot_fk)
    r_midfoot_world = r_hindfoot_world @ r_midfoot_fk

    r_forefoot_fk = bone_r_world.get(f"forefoot_{side}", Matrix.Identity(3))
    if abs(roll_deg) > 1e-4:
        # Cancel positive heel-rise pitch; also cancel negative arch-lift pitch if arch doming is active
        r_forefoot_rel = (
            r_midfoot_world.inverted()
            @ Matrix.Rotation(-math.radians(roll_deg), 3, foot_left)
            @ r_midfoot_world
            @ r_forefoot_fk
        )
    else:
        r_forefoot_rel = r_forefoot_fk
    _set_bone_local_delta(forefoot_pb, r_forefoot_rel)


def _bone_world_delta(pb: bpy.types.PoseBone) -> Matrix:
    return pb.matrix.to_3x3() @ pb.bone.matrix_local.to_3x3().inverted()


def _set_bone_target_world(pb: bpy.types.PoseBone, parent_world_delta: Matrix, m_target: Matrix) -> Matrix:
    m_rest = pb.bone.matrix_local.to_3x3()
    r_world = m_target @ m_rest.inverted()
    _set_bone_world_rel(pb, parent_world_delta, r_world)
    return r_world


def _group_min_z(
    fig_obj: bpy.types.Object,
    prefixes: tuple[str, ...],
    side_suffix: str | None = None,
) -> float:
    vg_names = {vg.index: vg.name for vg in fig_obj.vertex_groups}
    deps = bpy.context.evaluated_depsgraph_get()
    ev_mesh = fig_obj.evaluated_get(deps).to_mesh()
    mw = fig_obj.matrix_world
    try:
        zs = []
        for v in fig_obj.data.vertices:
            if not v.groups:
                continue
            gname = vg_names[max(v.groups, key=lambda g: g.weight).group]
            if not gname.startswith(prefixes):
                continue
            if side_suffix is not None and not gname.endswith(f"_{side_suffix}"):
                continue
            zs.append((mw @ ev_mesh.vertices[v.index].co).z)
        if not zs:
            return 0.0
        return min(zs)
    finally:
        fig_obj.evaluated_get(deps).to_mesh_clear()


def _build_pin_vertex_buckets(fig_obj: bpy.types.Object | None) -> dict[str, list[int]]:
    buckets: dict[str, list[int]] = {
        "sit": [],
        "foot_L": [],
        "foot_R": [],
        "heel_L": [],
        "heel_R": [],
        "shin_knee_L": [],
        "shin_knee_R": [],
        "shin_ankle_L": [],
        "shin_ankle_R": [],
        "hand_L": [],
        "hand_R": [],
    }
    if fig_obj is None:
        return buckets
    vg_names = {vg.index: vg.name for vg in fig_obj.vertex_groups}
    hand_prefixes = ("hand_", "palm_", "thumb_", "index_", "middle_", "ring_", "pinky_")
    foot_prefixes = ("hindfoot_", "midfoot_", "forefoot_", "toe_")
    for v in fig_obj.data.vertices:
        if not v.groups:
            continue
        gname = vg_names[max(v.groups, key=lambda g: g.weight).group]
        idx = v.index
        z_rest = v.co.z
        if gname in ("pelvis", "thigh_L", "thigh_R"):
            buckets["sit"].append(idx)
        for side in ("L", "R"):
            suf = f"_{side}"
            if gname == f"hindfoot_{side}":
                buckets[f"heel_{side}"].append(idx)
            if gname.endswith(suf) and gname.startswith(foot_prefixes):
                buckets[f"foot_{side}"].append(idx)
            if gname == f"patella_{side}" or (gname == f"shin_{side}" and z_rest >= 0.30) or (gname == f"thigh_twist_{side}" and z_rest <= 0.54):
                buckets[f"shin_knee_{side}"].append(idx)
            if gname == f"shin_{side}" and z_rest <= 0.24:
                buckets[f"shin_ankle_{side}"].append(idx)
            if gname.endswith(suf) and gname.startswith(hand_prefixes):
                buckets[f"hand_{side}"].append(idx)
    return buckets


def _min_z_verts(fig_obj: bpy.types.Object | None, vert_indices: list[int]) -> float:
    if fig_obj is None or not vert_indices:
        return 0.0
    deps = bpy.context.evaluated_depsgraph_get()
    ev_mesh = fig_obj.evaluated_get(deps).to_mesh()
    mw = fig_obj.matrix_world
    try:
        return min((mw @ ev_mesh.vertices[i].co).z for i in vert_indices)
    finally:
        fig_obj.evaluated_get(deps).to_mesh_clear()


def _solve_thigh_ik_from_plane(
    arm_obj: bpy.types.Object,
    side: str,
    hip_pos: Vector,
    knee_pos: Vector,
    v_plane: Vector,
    pelvis_world_rot: Matrix,
    closed_fem_twist_rad: float,
) -> Matrix:
    sx = 1.0 if side == "L" else -1.0
    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
    thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
    r_thigh_world = orthonormal_world_delta(knee_pos - hip_pos, v_plane)
    r_thigh_rel = pelvis_world_rot.inverted() @ r_thigh_world
    d_thigh = (r_thigh_rel @ Vector((0.0, 0.0, -1.0))).normalized()
    q_swing = Vector((0.0, 0.0, -1.0)).rotation_difference(d_thigh)
    r_swing = q_swing.to_matrix()
    r_twist = r_swing.inverted() @ r_thigh_rel
    _, twist_rad = r_twist.to_quaternion().to_swing_twist("Z")

    r_thigh_prox_rel = r_swing @ Matrix.Rotation(0.55 * twist_rad, 3, "Z")
    r_thigh_twist_rel = Matrix.Rotation(0.45 * twist_rad + closed_fem_twist_rad * sx, 3, "Z")
    _set_bone_local_delta(thigh_pb, r_thigh_prox_rel)
    _set_bone_local_delta(thigh_twist_pb, r_thigh_twist_rel)
    return pelvis_world_rot @ r_thigh_prox_rel @ r_thigh_twist_rel


def _wrap_pi(a: float) -> float:
    while a > math.pi:
        a -= 2.0 * math.pi
    while a < -math.pi:
        a += 2.0 * math.pi
    return a


def solve_heel_ik(
    arm_obj: bpy.types.Object,
    side: str,
    ankle_target: Vector,
    pelvis_world_rot: Matrix,
    tib_rad: float = 0.0,
    knee_min_z: float = 0.14,
    knee_pole: Vector | None = None,
) -> None:
    """Analytical 2-bone IK planting the heel while preserving the FK knee flexion plane."""
    sx = 1.0 if side == "L" else -1.0
    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
    thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
    shin_pb = arm_obj.pose.bones[f"shin_{side}"]

    hip_pos = thigh_pb.head.copy()
    fk_knee_pos = thigh_twist_pb.tail.copy()
    r_shin_fk = _bone_world_delta(shin_pb)
    l1 = (thigh_twist_pb.bone.tail_local - thigh_pb.bone.head_local).length
    l2 = (shin_pb.bone.tail_local - shin_pb.bone.head_local).length

    delta = ankle_target - hip_pos
    dist = delta.length
    if dist < 1e-5:
        return
    min_d = abs(l1 - l2) + 0.005
    max_d = l1 + l2 - 0.001
    d_clamped = max(min_d, min(max_d, dist))
    u = delta / dist

    pole_raw = (knee_pole if knee_pole is not None else fk_knee_pos) - hip_pos
    v = pole_raw - u * pole_raw.dot(u)
    if v.length < 1e-4:
        fk_fwd = r_shin_fk @ Vector((0.0, -1.0, 0.0))
        v = fk_fwd - u * fk_fwd.dot(u)
    if v.length < 1e-4:
        fallback = Vector((sx * 0.25, -0.97, 0.0))
        v = fallback - u * fallback.dot(u)
    v.normalize()

    a = (l1 * l1 - l2 * l2 + d_clamped * d_clamped) / (2.0 * d_clamped)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    if h > 1e-4:
        min_vz = (knee_min_z - hip_pos.z - u.z * a) / h
        if v.z < min_vz:
            up_perp = Vector((0.0, 0.0, 1.0)) - u * u.z
            if up_perp.length > 1e-4:
                up_perp.normalize()
                if min_vz >= up_perp.z - 1e-4:
                    v = up_perp
                else:
                    v_horiz = v - up_perp * v.dot(up_perp)
                    if v_horiz.length > 1e-4 and up_perp.z > 1e-4:
                        al = max(0.0, min(1.0, min_vz / up_perp.z))
                        v_horiz.normalize()
                        v = (up_perp * al + v_horiz * math.sqrt(max(0.0, 1.0 - al * al))).normalized()
                    else:
                        v = up_perp
    knee_pos = hip_pos + u * a + v * h

    r_thigh_world_actual = _solve_thigh_ik_from_plane(
        arm_obj, side, hip_pos, knee_pos, v, pelvis_world_rot, 0.0
    )
    r_shin_world = orthonormal_world_delta(ankle_target - knee_pos, v)
    if abs(tib_rad) > 1e-6:
        shin_axis_up = (knee_pos - ankle_target).normalized()
        r_shin_world = Matrix.Rotation(tib_rad * sx, 3, shin_axis_up) @ r_shin_world
    _set_bone_world_rel(shin_pb, r_thigh_world_actual, r_shin_world)


def solve_instep_ik(
    arm_obj: bpy.types.Object,
    side: str,
    ankle_target: Vector,
    back_dir: Vector,
    pelvis_world_rot: Matrix,
    plane_normal: Vector | None = None,
    tib_rad: float = 0.0,
) -> None:
    """Analytical 2-bone leg IK placing dorsal midfoot/instep down onto a bench/box."""
    sx = 1.0 if side == "L" else -1.0
    n = plane_normal.normalized() if plane_normal is not None else Vector((0.0, 0.0, 1.0))
    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
    thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
    shin_pb = arm_obj.pose.bones[f"shin_{side}"]
    hindfoot_pb = arm_obj.pose.bones[f"hindfoot_{side}"]
    midfoot_pb = arm_obj.pose.bones[f"midfoot_{side}"]
    forefoot_pb = arm_obj.pose.bones[f"forefoot_{side}"]

    hip_pos = thigh_pb.head.copy()
    l1 = (thigh_twist_pb.bone.tail_local - thigh_pb.bone.head_local).length
    l2 = (shin_pb.bone.tail_local - shin_pb.bone.head_local).length

    delta = ankle_target - hip_pos
    dist = delta.length
    if dist < 1e-5:
        return
    min_d = abs(l1 - l2) + 0.005
    max_d = l1 + l2 - 0.001
    d_clamped = max(min_d, min(max_d, dist))
    u = delta / dist

    b_horiz = back_dir - n * back_dir.dot(n)
    b_horiz = b_horiz.normalized() if b_horiz.length > 1e-4 else Vector((0.0, 1.0, 0.0))
    pole = ((-b_horiz) * 0.78 - n * 0.625).normalized()
    v = pole - u * pole.dot(u)
    if v.length < 1e-4:
        v = Vector((0.0, -1.0, 0.0)) - u * (-u.y)
    v.normalize()

    a = (l1 * l1 - l2 * l2 + d_clamped * d_clamped) / (2.0 * d_clamped)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    knee_pos = hip_pos + u * a + v * h

    r_thigh_world_actual = _solve_thigh_ik_from_plane(
        arm_obj, side, hip_pos, knee_pos, v, pelvis_world_rot, 0.0
    )
    r_shin_world = orthonormal_world_delta(ankle_target - knee_pos, v)
    if abs(tib_rad) > 1e-6:
        shin_axis_up = (knee_pos - ankle_target).normalized()
        r_shin_world = Matrix.Rotation(tib_rad * sx, 3, shin_axis_up) @ r_shin_world
    _set_bone_world_rel(shin_pb, r_thigh_world_actual, r_shin_world)

    fwd_front = -b_horiz
    foot_left = n.cross(fwd_front).normalized()
    r_flat = orthonormal_world_delta(-n, fwd_front)
    r_hindfoot_world = Matrix.Rotation(math.radians(156.0), 3, foot_left) @ r_flat
    _set_bone_world_rel(hindfoot_pb, r_shin_world, r_hindfoot_world)
    midfoot_pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
    forefoot_pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
    for ti in range(1, 6):
        arm_obj.pose.bones[f"toe_{ti}_01_{side}"].rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        arm_obj.pose.bones[f"toe_{ti}_02_{side}"].rotation_quaternion = (1.0, 0.0, 0.0, 0.0)


def solve_shin_ik(
    arm_obj: bpy.types.Object,
    side: str,
    knee_target0: Vector,
    ankle_target0: Vector,
    pelvis_world_rot: Matrix,
    tib_rad: float = 0.0,
) -> None:
    """Keep knee and tibia resting at captured floor heights without bone stretching."""
    sx = 1.0 if side == "L" else -1.0
    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
    thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
    shin_pb = arm_obj.pose.bones[f"shin_{side}"]

    hip_pos = thigh_pb.head.copy()
    fk_knee_pos = thigh_twist_pb.tail.copy()
    fk_ankle_pos = shin_pb.tail.copy()
    r_shin_fk = _bone_world_delta(shin_pb)
    l1 = (thigh_twist_pb.bone.tail_local - thigh_pb.bone.head_local).length
    l2 = (shin_pb.bone.tail_local - shin_pb.bone.head_local).length

    dz_fem = max(-(l1 - 0.002), min(l1 - 0.002, knee_target0.z - hip_pos.z))
    r_fem_xy = math.sqrt(max(0.0, l1 * l1 - dz_fem * dz_fem))
    dir_xy = Vector((knee_target0.x - hip_pos.x, knee_target0.y - hip_pos.y, 0.0))
    if dir_xy.length < 1e-5:
        dir_xy = Vector((fk_knee_pos.x - hip_pos.x, fk_knee_pos.y - hip_pos.y, 0.0))
    if dir_xy.length < 1e-5:
        dir_xy = Vector((0.0, -1.0, 0.0))
    else:
        dir_xy.normalize()
    knee_pos = Vector((hip_pos.x + dir_xy.x * r_fem_xy, hip_pos.y + dir_xy.y * r_fem_xy, hip_pos.z + dz_fem))

    dz_shin = max(-(l2 - 0.002), min(l2 - 0.002, ankle_target0.z - knee_pos.z))
    r_shin_xy = math.sqrt(max(0.0, l2 * l2 - dz_shin * dz_shin))
    shin_xy = Vector((ankle_target0.x - knee_pos.x, ankle_target0.y - knee_pos.y, 0.0))
    if shin_xy.length < 1e-5:
        shin_xy = Vector((fk_ankle_pos.x - fk_knee_pos.x, fk_ankle_pos.y - fk_knee_pos.y, 0.0))
    if shin_xy.length < 1e-5:
        shin_xy = Vector((0.0, 1.0, 0.0))
    else:
        shin_xy.normalize()
    ankle_pos = Vector(
        (knee_pos.x + shin_xy.x * r_shin_xy, knee_pos.y + shin_xy.y * r_shin_xy, knee_pos.z + dz_shin)
    )

    d_thigh = (knee_pos - hip_pos).normalized()
    d_shin = (ankle_pos - knee_pos).normalized()
    fk_ant = r_shin_fk @ Vector((0.0, -1.0, 0.0))

    v_thigh = d_thigh * d_shin.dot(d_thigh) - d_shin
    if v_thigh.length < 1e-4:
        v_thigh = fk_ant - d_thigh * fk_ant.dot(d_thigh)
    if v_thigh.length < 1e-4:
        v_thigh = Vector((0.0, -1.0, 0.0))
    v_thigh.normalize()

    v_shin = d_thigh - d_shin * d_thigh.dot(d_shin)
    if v_shin.length < 1e-4:
        v_shin = fk_ant - d_shin * fk_ant.dot(d_shin)
    if v_shin.length < 1e-4:
        v_shin = Vector((0.0, -1.0, 0.0))
    v_shin.normalize()

    r_thigh_world_actual = _solve_thigh_ik_from_plane(
        arm_obj, side, hip_pos, knee_pos, v_thigh, pelvis_world_rot, 0.0
    )
    r_shin_world = orthonormal_world_delta(d_shin, v_shin)
    if abs(tib_rad) > 1e-6:
        r_shin_world = Matrix.Rotation(tib_rad * sx, 3, -d_shin) @ r_shin_world
    _set_bone_world_rel(shin_pb, r_thigh_world_actual, r_shin_world)


def solve_instep_ik(
    arm_obj: bpy.types.Object,
    side: str,
    ankle_target: Vector,
    back_dir: Vector,
    pelvis_world_rot: Matrix,
    plane_normal: Vector | None = None,
    tib_rad: float = 0.0,
) -> None:
    """Analytical 2-bone leg IK placing dorsal midfoot/instep down onto a bench/box."""
    sx = 1.0 if side == "L" else -1.0
    n = plane_normal.normalized() if plane_normal is not None else Vector((0.0, 0.0, 1.0))
    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
    thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
    shin_pb = arm_obj.pose.bones[f"shin_{side}"]
    hindfoot_pb = arm_obj.pose.bones[f"hindfoot_{side}"]
    midfoot_pb = arm_obj.pose.bones[f"midfoot_{side}"]
    forefoot_pb = arm_obj.pose.bones[f"forefoot_{side}"]

    hip_pos = thigh_pb.head.copy()
    l1 = (thigh_twist_pb.bone.tail_local - thigh_pb.bone.head_local).length
    l2 = (shin_pb.bone.tail_local - shin_pb.bone.head_local).length

    delta = ankle_target - hip_pos
    dist = delta.length
    if dist < 1e-5:
        return
    min_d = abs(l1 - l2) + 0.005
    max_d = l1 + l2 - 0.001
    d_clamped = max(min_d, min(max_d, dist))
    u = delta / dist

    b_horiz = back_dir - n * back_dir.dot(n)
    b_horiz = b_horiz.normalized() if b_horiz.length > 1e-4 else Vector((0.0, 1.0, 0.0))
    pole = ((-b_horiz) * 0.78 - n * 0.625).normalized()
    v = pole - u * pole.dot(u)
    if v.length < 1e-4:
        v = Vector((0.0, -1.0, 0.0)) - u * (-u.y)
    v.normalize()

    a = (l1 * l1 - l2 * l2 + d_clamped * d_clamped) / (2.0 * d_clamped)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    knee_pos = hip_pos + u * a + v * h

    r_thigh_world_actual = _solve_thigh_ik_from_plane(
        arm_obj, side, hip_pos, knee_pos, v, pelvis_world_rot, 0.0
    )
    r_shin_world = orthonormal_world_delta(ankle_target - knee_pos, v)
    if abs(tib_rad) > 1e-6:
        shin_axis_up = (knee_pos - ankle_target).normalized()
        r_shin_world = Matrix.Rotation(tib_rad * sx, 3, shin_axis_up) @ r_shin_world
    _set_bone_world_rel(shin_pb, r_thigh_world_actual, r_shin_world)

    fwd_front = -b_horiz
    foot_left = n.cross(fwd_front).normalized()
    r_flat = orthonormal_world_delta(-n, fwd_front)
    r_hindfoot_world = Matrix.Rotation(math.radians(156.0), 3, foot_left) @ r_flat
    _set_bone_world_rel(hindfoot_pb, r_shin_world, r_hindfoot_world)
    midfoot_pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
    forefoot_pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
    for ti in range(1, 6):
        arm_obj.pose.bones[f"toe_{ti}_01_{side}"].rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        arm_obj.pose.bones[f"toe_{ti}_02_{side}"].rotation_quaternion = (1.0, 0.0, 0.0, 0.0)


def keep_toes_flat(arm_obj: bpy.types.Object, side: str) -> None:
    """Keep all 5 toes flat on the floor plane regardless of forefoot ankle pitch."""
    ff_pb = arm_obj.pose.bones[f"forefoot_{side}"]
    r_ff = _bone_world_delta(ff_pb)
    for ti in range(1, 6):
        t1 = arm_obj.pose.bones[f"toe_{ti}_01_{side}"]
        t2 = arm_obj.pose.bones[f"toe_{ti}_02_{side}"]
        _set_bone_world_rel(t1, r_ff, Matrix.Identity(3))
        t2.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)


def solve_arm_ik(
    arm_obj: bpy.types.Object,
    side: str,
    wrist_target: Vector,
    hand_fwd: Vector,
    elbow_pole: Vector,
    palm_normal: Vector | None = None,
    flatten_thumb: bool = True,
) -> float:
    """Analytical 2-bone arm IK orienting palm against target normal while splitting twist & pronation."""
    sx = 1.0 if side == "L" else -1.0
    scap_pb = arm_obj.pose.bones[f"scapula_{side}"]
    ua_pb = arm_obj.pose.bones[f"upper_arm_{side}"]
    uat_pb = arm_obj.pose.bones[f"upper_arm_twist_{side}"]
    fa_pb = arm_obj.pose.bones[f"forearm_{side}"]
    fat_pb = arm_obj.pose.bones[f"forearm_twist_{side}"]
    hand_pb = arm_obj.pose.bones[f"hand_{side}"]

    sh_pos = ua_pb.head.copy()
    l1 = (uat_pb.bone.tail_local - ua_pb.bone.head_local).length
    l2 = (fat_pb.bone.tail_local - fa_pb.bone.head_local).length

    delta = wrist_target - sh_pos
    dist = delta.length
    if dist < 1e-5:
        return 0.0
    min_d = abs(l1 - l2) + 0.01
    max_d = l1 + l2 - 0.001
    d_clamped = max(min_d, min(max_d, dist))
    u = delta / dist

    v = elbow_pole - u * elbow_pole.dot(u)
    if v.length < 1e-5:
        v = Vector((sx * 0.15, 1.0, 0.0)).normalized()
    else:
        v.normalize()

    a = (l1 * l1 - l2 * l2 + d_clamped * d_clamped) / (2.0 * d_clamped)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    elbow_pos = sh_pos + u * a + v * h

    d_ua = (elbow_pos - sh_pos).normalized()
    z_ua = (-v) - d_ua * (-v).dot(d_ua)
    z_ua = z_ua.normalized() if z_ua.length > 1e-5 else Vector((0.0, -1.0, 0.0))
    x_ua = d_ua.cross(z_ua).normalized()
    z_ua = x_ua.cross(d_ua).normalized()
    m_ua = Matrix((x_ua, d_ua, z_ua)).transposed()

    r_scap = _bone_world_delta(scap_pb)
    m_ua_rest = ua_pb.bone.matrix_local.to_3x3()
    r_ua_world = m_ua @ m_ua_rest.inverted()
    r_ua_rel = r_scap.inverted() @ r_ua_world
    q_ua_local = (m_ua_rest.inverted() @ r_ua_rel @ m_ua_rest).to_quaternion()
    q_swing, tw_y = q_ua_local.to_swing_twist("Y")
    ua_pb.rotation_quaternion = q_swing @ Matrix.Rotation(0.55 * tw_y, 3, "Y").to_quaternion()
    uat_pb.rotation_quaternion = Matrix.Rotation(0.45 * tw_y, 3, "Y").to_quaternion()
    r_uat_world = r_ua_world

    # Rest hand_L +X faces palmarly while hand_R +X faces dorsally; -sx aligns both palms opposite palm_normal
    p_nrm = Vector((0.0, 0.0, 1.0)) if palm_normal is None else palm_normal.normalized()
    col_y_h = hand_fwd.normalized()
    col_x_h = p_nrm * (-sx)
    col_z_h = col_x_h.cross(col_y_h)
    if col_z_h.length < 1e-4:
        fb = Vector((0.0, 0.0, 1.0)) if abs(col_y_h.z) < 0.9 else Vector((1.0, 0.0, 0.0))
        col_z_h = fb.cross(col_y_h)
    col_z_h.normalize()
    col_x_h = col_y_h.cross(col_z_h).normalized()
    m_hand = Matrix((col_x_h, col_y_h, col_z_h)).transposed()

    d_fa = (wrist_target - elbow_pos).normalized()
    z_fa = (-v) - d_fa * (-v).dot(d_fa)
    z_fa = z_fa.normalized() if z_fa.length > 1e-5 else Vector((0.0, -1.0, 0.0))
    x_fa = d_fa.cross(z_fa).normalized()
    z_fa = x_fa.cross(d_fa).normalized()
    m_fa_hinge = Matrix((x_fa, d_fa, z_fa)).transposed()

    z_h_proj = col_z_h - d_fa * col_z_h.dot(d_fa)
    if z_h_proj.length > 1e-4:
        z_h_proj.normalize()
        pron_rad = math.atan2(d_fa.dot(z_fa.cross(z_h_proj)), z_fa.dot(z_h_proj))
    else:
        pron_rad = 0.0

    m_fa_rest_inv = fa_pb.bone.matrix_local.to_3x3().inverted()
    r_fa_prox = Matrix.Rotation(0.30 * pron_rad, 3, d_fa) @ m_fa_hinge @ m_fa_rest_inv
    r_fa_full = Matrix.Rotation(pron_rad, 3, d_fa) @ m_fa_hinge @ m_fa_rest_inv
    _set_bone_world_rel(fa_pb, r_uat_world, r_fa_prox)
    fat_pb.rotation_quaternion = Matrix.Rotation(0.70 * pron_rad, 3, "Y").to_quaternion()
    r_hand_world = _set_bone_target_world(hand_pb, r_fa_full, m_hand)

    if flatten_thumb:
        th1 = arm_obj.pose.bones[f"thumb_01_{side}"]
        th_dir = (col_y_h * 0.65 + col_z_h * 0.76).normalized()
        th_x = col_x_h
        th_z = th_x.cross(th_dir).normalized()
        th_x = th_dir.cross(th_z).normalized()
        _set_bone_target_world(th1, r_hand_world, Matrix((th_x, th_dir, th_z)).transposed())
        for seg in ("thumb_02_", "thumb_03_"):
            arm_obj.pose.bones[f"{seg}{side}"].rotation_quaternion = (1.0, 0.0, 0.0, 0.0)

    return dist / max(1e-5, l1 + l2)


def solve_elbow_ik(
    arm_obj: bpy.types.Object,
    side: str,
    target_point: Vector,
) -> float:
    """Rotate upper_arm + upper_arm_twist (55/45 split) so forearm head tracks target_point."""
    scap_pb = arm_obj.pose.bones[f"scapula_{side}"]
    ua_pb = arm_obj.pose.bones[f"upper_arm_{side}"]
    uat_pb = arm_obj.pose.bones[f"upper_arm_twist_{side}"]
    fa_pb = arm_obj.pose.bones[f"forearm_{side}"]

    sh_pos = ua_pb.head.copy()
    l1 = (uat_pb.bone.tail_local - ua_pb.bone.head_local).length
    delta = target_point - sh_pos
    dist = delta.length
    if dist < 1e-5:
        return 0.0
    arm_rest_dir = (fa_pb.bone.head_local - ua_pb.bone.head_local).normalized()
    r_ua_cur = _bone_world_delta(ua_pb)
    d_fk = (r_ua_cur @ arm_rest_dir).normalized()
    d_ua = delta / dist
    r_swing = _swing_between_mat3(d_fk, d_ua)

    r_scap = _bone_world_delta(scap_pb)
    m_ua_rest = ua_pb.bone.matrix_local.to_3x3()
    r_ua_world = r_swing @ r_ua_cur
    r_ua_rel = r_scap.inverted() @ r_ua_world
    q_ua_local = (m_ua_rest.inverted() @ r_ua_rel @ m_ua_rest).to_quaternion()
    q_swing, tw_y = q_ua_local.to_swing_twist("Y")
    _, tw_uat_y = uat_pb.rotation_quaternion.to_swing_twist("Y")
    tw_total = tw_y + tw_uat_y
    ua_pb.rotation_quaternion = q_swing @ Matrix.Rotation(0.55 * tw_total, 3, "Y").to_quaternion()
    uat_pb.rotation_quaternion = Matrix.Rotation(0.45 * tw_total, 3, "Y").to_quaternion()
    return dist / max(1e-5, l1)


def _solve_wall_arm_glide(
    arm_obj: bpy.types.Object,
    side: str,
    origin: Vector,
    normal: Vector,
    # Bone-to-skin depths along the wall normal during a paired glide.
    c_elbow: float = 0.0565,
    c_wrist: float = 0.0295,
) -> float:
    """Keep both elbow and wrist gliding flush on a wall plane along reachable shoulder/forearm arcs."""
    sx = 1.0 if side == "L" else -1.0
    n = normal.normalized()
    ua_pb = arm_obj.pose.bones[f"upper_arm_{side}"]
    uat_pb = arm_obj.pose.bones[f"upper_arm_twist_{side}"]
    fa_pb = arm_obj.pose.bones[f"forearm_{side}"]
    fat_pb = arm_obj.pose.bones[f"forearm_twist_{side}"]
    hand_pb = arm_obj.pose.bones[f"hand_{side}"]

    sh_pos = ua_pb.head.copy()
    fk_elb = fa_pb.head.copy()
    fk_wr = hand_pb.head.copy()
    m_hand_fk = hand_pb.matrix.to_3x3()
    l1 = (uat_pb.bone.tail_local - ua_pb.bone.head_local).length
    l2 = (fat_pb.bone.tail_local - fa_pb.bone.head_local).length

    d_sh = max(-(l1 - 0.01), min(l1 - 0.01, (sh_pos - origin).dot(n) - c_elbow))
    c_sh = sh_pos - n * d_sh
    r_c = math.sqrt(max(1e-6, l1 * l1 - d_sh * d_sh))
    elb_in = (fk_elb - c_sh) - n * (fk_elb - c_sh).dot(n)
    if elb_in.length < 1e-4:
        elb_in = Vector((sx, 0.0, 0.0)) - n * (sx * n.x)
    elbow_exact = c_sh + elb_in.normalized() * r_c

    d_ew = max(-(l2 - 0.01), min(l2 - 0.01, c_elbow - c_wrist))
    c_el = elbow_exact - n * d_ew
    r_fa = math.sqrt(max(1e-6, l2 * l2 - d_ew * d_ew))
    wr_in = (fk_wr - c_el) - n * (fk_wr - c_el).dot(n)
    if wr_in.length < 1e-4:
        wr_in = Vector((0.0, 0.0, 1.0)) - n * n.z
    wrist_exact = c_el + wr_in.normalized() * r_fa

    u_arm = (wrist_exact - sh_pos).normalized() if (wrist_exact - sh_pos).length > 1e-5 else Vector((sx, 0.0, 0.0))
    pole = (elbow_exact - sh_pos) - u_arm * (elbow_exact - sh_pos).dot(u_arm)
    if pole.length < 1e-4:
        fb = Vector((sx * 0.5, 0.5, -0.5))
        pole = fb - u_arm * fb.dot(u_arm)
    pole.normalize()

    fk_palm_facing = (m_hand_fk.col[0] * sx).normalized()
    palm_nrm = -n if fk_palm_facing.dot(n) > 0.0 else n
    hand_fwd = (wrist_exact - elbow_exact).normalized() if (wrist_exact - elbow_exact).length > 1e-5 else Vector((0.0, 0.0, 1.0))
    return solve_arm_ik(arm_obj, side, wrist_exact, hand_fwd, pole, palm_nrm, flatten_thumb=True)


def apply_patellar_glide(
    arm_obj: bpy.types.Object,
    rig_schema: dict,
    micro_vals: dict[str, float],
) -> None:
    """Position and pitch each patella along the femoral trochlear groove based on solved knee flexion."""
    pat_cfg = rig_schema.get("biomechanics", {}).get("patellar_glide", {})
    arc_ratio = float(pat_cfg.get("arc_ratio", 0.62))
    pitch_ratio = float(pat_cfg.get("pitch_ratio", 0.68))
    lateral_track_m = float(pat_cfg.get("lateral_track_m", 0.003))

    for side, sx in (("L", 1.0), ("R", -1.0)):
        thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
        shin_pb = arm_obj.pose.bones[f"shin_{side}"]
        patella_pb = arm_obj.pose.bones[f"patella_{side}"]

        u_th = (thigh_twist_pb.tail - thigh_twist_pb.head).normalized()
        u_sh = (shin_pb.tail - shin_pb.head).normalized()
        theta = max(0.0, u_th.angle(u_sh))

        offset_rest = patella_pb.bone.head_local - thigh_twist_pb.bone.tail_local
        alpha = arc_ratio * theta
        tib_rad = math.radians(micro_vals.get(f"tibial_external_rotation_{side}", 0.0))
        lat = Vector((sx * lateral_track_m * math.sin(tib_rad), 0.0, 0.0))
        offset_new = Matrix.Rotation(alpha, 3, "X") @ offset_rest + lat
        delta = offset_new - offset_rest

        r_pat_rest = patella_pb.bone.matrix_local.to_3x3()
        patella_pb.location = r_pat_rest.inverted() @ delta
        pitch = pitch_ratio * theta
        patella_pb.rotation_quaternion = (r_pat_rest.inverted() @ Matrix.Rotation(pitch, 3, "X") @ r_pat_rest).to_quaternion()


def reset_shapes(fig_obj: bpy.types.Object, weights: dict[str, float]) -> None:
    """Clear stale correctives and set the authored surface before measuring supports."""
    if fig_obj is not None and fig_obj.data.shape_keys:
        for key in fig_obj.data.shape_keys.key_blocks:
            if key.name != "Basis":
                key.value = weights.get(key.name, 0.0)


def apply_pose_space_correctives(
    arm_obj: bpy.types.Object,
    fig_obj: bpy.types.Object,
    micro_vals: dict[str, float],
) -> None:
    """Drive pose-space corrective shape keys from solved shoulder, hip, and knee angles."""
    shape_keys = fig_obj.data.shape_keys
    if shape_keys is None:
        return
    key_blocks = shape_keys.key_blocks

    pelvis_pb = arm_obj.pose.bones["pelvis"]
    r_pelvis_world = pelvis_pb.matrix.to_3x3() @ pelvis_pb.bone.matrix_local.to_3x3().inverted()

    for side in ("L", "R"):
        flex = max(0.0, micro_vals.get(f"shoulder_flexion_{side}", 0.0))
        abd = max(0.0, micro_vals.get(f"shoulder_abduction_{side}", 0.0))
        # During a wide sweep, large flexion and abduction can put the arm
        # near horizontal. Project the two swings onto the vertical axis.
        elevation = math.degrees(math.acos(math.cos(math.radians(flex)) * math.cos(math.radians(abd))))
        w_elev = smoothstep((elevation - 55.0) / 115.0)
        denom = flex * flex + abd * abd
        if denom > 1e-4:
            w_flex = w_elev * (flex * flex / denom)
            w_abd = w_elev * (abd * abd / denom)
        else:
            w_flex = 0.0
            w_abd = 0.0
        if f"psd_shoulder_flex_{side}" in key_blocks:
            key_blocks[f"psd_shoulder_flex_{side}"].value = w_flex
        if f"psd_shoulder_abd_{side}" in key_blocks:
            key_blocks[f"psd_shoulder_abd_{side}"].value = w_abd

        thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
        thigh_twist_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
        shin_pb = arm_obj.pose.bones[f"shin_{side}"]

        u_thigh_full = (thigh_twist_pb.tail - thigh_pb.head).normalized()
        u_local = r_pelvis_world.inverted() @ u_thigh_full
        hip_deg = max(0.0, math.degrees(math.atan2(-u_local.y, -u_local.z)))
        if f"psd_hip_flex_{side}" in key_blocks:
            key_blocks[f"psd_hip_flex_{side}"].value = smoothstep((hip_deg - 45.0) / 70.0)

        u_th = (thigh_twist_pb.tail - thigh_twist_pb.head).normalized()
        u_sh = (shin_pb.tail - shin_pb.head).normalized()
        knee_deg = math.degrees(max(0.0, u_th.angle(u_sh)))
        if f"psd_knee_flex_{side}" in key_blocks:
            key_blocks[f"psd_knee_flex_{side}"].value = smoothstep((knee_deg - 45.0) / 75.0)


def _apply_clinical_fk_dofs(
    arm_obj: bpy.types.Object,
    dofs_spec: dict,
    micro_vals: dict[str, float],
    heading_deg: float,
    ik_vals: dict[str, float],
    pin_anchors: list[dict] | None = None,
) -> dict[str, Matrix]:
    by_bone: dict[str, list[tuple[int, str, float]]] = {}
    for dof_name, deg in micro_vals.items():
        if abs(deg) < 1e-6 or dof_name not in dofs_spec:
            continue
        spec = dofs_spec[dof_name]
        rad = math.radians(deg * spec["sign"])
        by_bone.setdefault(spec["bone"], []).append((spec.get("order", 0), spec["world_axis"], rad))

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)

    bone_r_world: dict[str, Matrix] = {}
    for bone_name, items in by_bone.items():
        items.sort(key=lambda x: x[0])
        r_world = Matrix.Identity(3)
        for _, axis, rad in items:
            r_world = r_world @ world_axis_matrix(axis, rad)
        bone_r_world[bone_name] = r_world

    for side in ("L", "R"):
        inv_name = f"ankle_inversion_{side}"
        inv_deg = micro_vals.get(inv_name, 0.0)
        if abs(inv_deg) >= 1e-6:
            inv_spec = dofs_spec[inv_name]
            bone_r_world[f"hindfoot_{side}_subtalar"] = world_axis_matrix(
                inv_spec["world_axis"], math.radians(inv_deg * inv_spec["sign"])
            )

    for side in ("L", "R"):
        ua = f"upper_arm_{side}"
        clav = f"clavicle_{side}"
        scap = f"scapula_{side}"
        if ua in bone_r_world or clav in bone_r_world or scap in bone_r_world:
            r_girdle = bone_r_world.get(clav, Matrix.Identity(3)) @ bone_r_world.get(scap, Matrix.Identity(3))
            r_ht = bone_r_world.get(ua, Matrix.Identity(3))
            bone_r_world[ua] = r_girdle.inverted() @ r_ht

        # Roll about the actual humerus, which is inclined in the rest mesh.
        # Transfer some of the shoulder's roll down the arm. The inverse on
        # the child cancels it exactly at the elbow, including for held props.
        axial = math.radians(ik_vals.get(f"shoulder_axial_rotation_{side}", 0.0))
        flex = micro_vals.get(f"shoulder_flexion_{side}", 0.0)
        # A pin release interpolates each segment separately. Keep the
        # original split throughout that arm's clip to preserve its path.
        pinned = any(side in a["hands"] or side in a.get("elbows", {}) for a in pin_anchors or ())
        if axial or (flex > 35.0 and not pinned):
            twist = f"upper_arm_twist_{side}"
            bone = arm_obj.data.bones[ua]
            segment = bone.tail_local - bone.head_local
            proximal = bone_r_world.get(ua, Matrix.Identity(3))
            distal = bone_r_world.get(twist, Matrix.Identity(3))
            # Fade near the half-turn where the twist sign is ambiguous.
            rest = bone.matrix_local.to_3x3()
            q = (rest.inverted() @ proximal @ rest).to_quaternion()
            _, roll = q.to_swing_twist("Y")
            share = 0.0 if pinned else 0.60 * smoothstep((flex - 35.0) / 85.0) * smoothstep(abs(q.w) / 0.18)
            if axial:
                # The two segments are slightly non-collinear. Roll about
                # the entire shoulder-to-elbow vector before splitting.
                child = arm_obj.data.bones[twist]
                elbow = segment + distal @ (child.tail_local - child.head_local)
                if side == "L":
                    axial = -axial
                proximal = proximal @ Matrix.Rotation(axial, 3, elbow.normalized())
            transfer = Matrix.Rotation(roll * share + axial * 0.5, 3, segment.normalized())
            bone_r_world[ua] = proximal @ transfer.transposed()
            bone_r_world[twist] = transfer @ distal

    # Turn about the pelvis before anatomical rotations. Offsets and IK targets stay in world space.
    if heading_deg:
        yaw = world_axis_matrix("Z", math.radians(math.fmod(heading_deg, 360.0)))
        bone_r_world["pelvis"] = yaw @ bone_r_world.get("pelvis", Matrix.Identity(3))

    for bone_name, r_world in bone_r_world.items():
        if bone_name not in arm_obj.pose.bones:
            continue
        _set_bone_local_delta(arm_obj.pose.bones[bone_name], r_world)
    return bone_r_world


def _resolve_kf_pins(motion: dict, kf_idx: int) -> set[str]:
    kfs = motion["keyframes"]
    kf = kfs[kf_idx]
    if "floor_pins" in kf:
        return set(kf["floor_pins"] or [])
    return set(motion.get("floor_pins") or [])


def _parse_leg_pin(pins: set[str], side: str) -> str | None:
    for kind in ("foot", "heel", "shin"):
        if f"{kind}_{side}" in pins:
            return kind
    return None


def _leg_bone_names(side: str) -> list[str]:
    names = [
        f"thigh_{side}",
        f"thigh_twist_{side}",
        f"shin_{side}",
        f"hindfoot_{side}",
        f"midfoot_{side}",
        f"forefoot_{side}",
    ]
    for ti in range(1, 6):
        names.append(f"toe_{ti}_01_{side}")
        names.append(f"toe_{ti}_02_{side}")
    return names


def _arm_bone_names(side: str) -> list[str]:
    return [
        f"upper_arm_{side}",
        f"upper_arm_twist_{side}",
        f"forearm_{side}",
        f"forearm_twist_{side}",
        f"hand_{side}",
        f"thumb_01_{side}",
        f"thumb_02_{side}",
        f"thumb_03_{side}",
    ]


def _snap_bones(arm_obj: bpy.types.Object, names: list[str]) -> dict[str, Quaternion]:
    return {b: arm_obj.pose.bones[b].rotation_quaternion.copy() for b in names if b in arm_obj.pose.bones}


def _restore_bones(arm_obj: bpy.types.Object, snap: dict[str, Quaternion]) -> None:
    for b, q in snap.items():
        arm_obj.pose.bones[b].rotation_quaternion = q.copy()


def _slerp_bones(arm_obj: bpy.types.Object, snap_a: dict[str, Quaternion], snap_b: dict[str, Quaternion], alpha: float) -> None:
    for b, qa in snap_a.items():
        qb = snap_b[b]
        arm_obj.pose.bones[b].rotation_quaternion = qa.slerp(qb, alpha)


APPARATUS_DEFAULTS: dict[str, dict] = {
    "bench": {"size": [0.32, 1.15, 0.45], "pos": [0.0, 0.0, 0.0]},
    "box": {"size": [0.55, 0.55, 0.40], "pos": [0.0, 0.0, 0.0]},
    "wall": {"size": [1.80, 0.08, 2.30], "pos": [0.0, 0.0, 0.0]},
    "bar": {"size": [1.30, 0.032, 0.032], "pos": [0.0, -0.05, 2.18]},
    "slant_board": {"size": [0.46, 0.40, 0.16], "pos": [0.0, 0.0, 0.0]},
    "yoga_block": {"size": [0.23, 0.15, 0.09], "pos": [0.0, 0.0, 0.0]},
    "stability_ball": {"size": [0.6, 0.6, 0.6], "pos": [0.0, 0.0, 0.0]},
    "balance_dome": {"size": [0.62, 0.62, 0.23], "pos": [0.0, 0.0, 0.0]},
    "foam_roller": {"size": [0.45, 0.12, 0.12], "pos": [0.0, 0.0, 0.0]},
    "balance_platform": {"size": [0.62, 0.62, 0.23], "pos": [0.0, 0.0, 0.0]},
    "pole": {"size": [0.028, 0.028, 1.50], "pos": [0.0, -0.35, 0.0]},
}


# A hand that presses down on a bar tips this far over it, which stacks the wrist above the bar.
SUPPORT_GRIP_COS = math.cos(math.radians(65.0))
SUPPORT_GRIP_SIN = math.sin(math.radians(65.0))


def _resolve_apparatus_map(motion: dict) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for item in motion.get("apparatus") or []:
        kind = item["kind"]
        defs = APPARATUS_DEFAULTS[kind]
        pos = Vector(item.get("position_m", defs["pos"]))
        size = Vector(item.get("size_m", defs["size"]))
        yaw_rad = math.radians(float(item.get("yaw_deg", 0.0)))
        slope_deg = float(item.get("slope_deg", 20.0))
        r_yaw = Matrix.Rotation(yaw_rad, 3, "Z")
        ax_x = (r_yaw @ Vector((1.0, 0.0, 0.0))).normalized()
        ax_y = (r_yaw @ Vector((0.0, 1.0, 0.0))).normalized()
        ax_z = Vector((0.0, 0.0, 1.0))

        if kind == "slant_board":
            theta = math.radians(slope_deg)
            rise = size.y * math.tan(theta)
            lip = max(0.008, size.z - rise)
            origin = pos + Vector((0.0, 0.0, lip + 0.5 * rise))
            r_surf = r_yaw @ Matrix.Rotation(theta, 3, "X")
            u = (r_surf @ Vector((1.0, 0.0, 0.0))).normalized()
            v = (r_surf @ Vector((0.0, 1.0, 0.0))).normalized()
            n = (r_surf @ Vector((0.0, 0.0, 1.0))).normalized()
            half_u = 0.5 * size.x
            half_v = 0.5 * size.y / max(1e-4, math.cos(theta))
            radius = 0.0
        elif kind == "wall":
            origin = pos + r_yaw @ Vector((0.0, -0.5 * size.y, 0.0))
            u = ax_x
            v = ax_z
            n = (-ax_y).normalized()
            half_u = 0.5 * size.x
            half_v = size.z
            radius = 0.0
        elif kind == "bar":
            origin = pos.copy()
            u = ax_x
            v = ax_y
            n = ax_z
            half_u = 0.5 * size.x
            half_v = 0.5 * size.y
            radius = 0.5 * size.y
        elif kind == "pole":
            origin = pos.copy()
            u = ax_x
            v = ax_y
            n = ax_z
            half_u = 0.5 * size.x
            half_v = 0.5 * size.y
            radius = 0.5 * max(size.x, size.y)
        else:
            origin = pos + Vector((0.0, 0.0, size.z))
            u = ax_x
            v = ax_y
            n = ax_z
            half_u = 0.5 * size.x
            half_v = 0.5 * size.y
            radius = 0.0

        out[item["id"]] = {
            "id": item["id"],
            "kind": kind,
            "pos": pos,
            "size": size,
            "origin": origin,
            "u": u,
            "v": v,
            "n": n,
            "half_u": half_u,
            "half_v": half_v,
            "radius": radius,
        }
    return out


def _default_surface_contact(effector: str, app: dict) -> str:
    if effector == "sit_bones":
        return "sit"
    if effector.startswith("heel_"):
        return "heel"
    if effector.startswith("shin_"):
        return "shin"
    if effector.startswith("elbow_"):
        return "elbow"
    if effector.startswith("hand_"):
        return "grip" if app["kind"] in ("bar", "pole") else "palm"
    if app["kind"] == "bench" and app["pos"].y > 0.15:
        return "instep"
    return "sole"


def _resolve_kf_surface_pins(motion: dict, kf_idx: int, app_map: dict[str, dict]) -> dict[str, dict]:
    kf = motion["keyframes"][kf_idx]
    raw = kf["surface_pins"] if "surface_pins" in kf else (motion.get("surface_pins") or [])
    out: dict[str, dict] = {}
    for entry in raw:
        eff = entry["effector"]
        surf_id = entry["surface"]
        app = app_map[surf_id]
        has_offset = "offset_m" in entry and entry["offset_m"] is not None
        off = Vector(entry["offset_m"]) if has_offset else Vector((0.0, 0.0, 0.0))
        off_key = (round(off.x, 5), round(off.y, 5), round(off.z, 5)) if has_offset else None
        out[eff] = {
            "effector": eff,
            "surface": surf_id,
            "kind": app["kind"],
            "contact": entry.get("contact") or _default_surface_contact(eff, app),
            "has_offset": has_offset,
            "offset_m": off,
            "offset_key": off_key,
            "weight": float(entry.get("weight", 1.0)),
        }
    return out


def _apparatus_surface_point(app: dict, fk_pt: Vector, has_offset: bool, off: Vector) -> Vector:
    origin = app["origin"]
    u = app["u"]
    v = app["v"]
    n = app["n"]
    if has_offset:
        return origin + u * off.x + v * off.y + n * off.z
    kind = app["kind"]
    if kind == "slant_board" and abs(n.z) > 0.2:
        z_plane = origin.z - ((fk_pt.x - origin.x) * n.x + (fk_pt.y - origin.y) * n.y) / n.z
        proj_pt = Vector((fk_pt.x, fk_pt.y, z_plane))
    else:
        proj_pt = fk_pt
    d = proj_pt - origin
    pad_u = min(0.04, 0.25 * app["half_u"])
    cu = max(-(app["half_u"] - pad_u), min(app["half_u"] - pad_u, d.dot(u)))
    if kind == "wall":
        pad_v = min(0.04, 0.25 * app["half_v"])
        cv = max(pad_v, min(app["half_v"] - pad_v, d.dot(v)))
    elif kind == "bar":
        cv = 0.0
    elif kind == "pole":
        cz = max(0.15, min(app["size"].z, d.dot(n)))
        return origin + n * cz
    else:
        pad_v = min(0.04, 0.25 * app["half_v"])
        cv = max(-(app["half_v"] - pad_v), min(app["half_v"] - pad_v, d.dot(v)))
    return origin + u * cu + v * cv


def _resolve_kf_self_pins(motion: dict, kf_idx: int) -> dict[str, dict]:
    kf = motion["keyframes"][kf_idx]
    raw = kf["self_pins"] if "self_pins" in kf else (motion.get("self_pins") or [])
    out: dict[str, dict] = {}
    for entry in raw:
        eff = entry["effector"]
        out[eff] = {
            "effector": eff,
            "target": entry["target"],
            "mode": entry.get("mode", "grab"),
            "offset_m": Vector(entry.get("offset_m", [0.0, 0.0, 0.0])),
            "weight": float(entry.get("weight", 1.0)),
        }
    return out


def _resolve_self_pin_landmark(
    arm_obj: bpy.types.Object,
    target: str,
    offset_m: Vector,
) -> tuple[Vector, Vector, Vector]:
    """Return (surface_point, outward_normal, tangent_axis) in Blender Canonical Space."""
    if target in ("hand_L", "hand_R"):
        side = target[-1]
        sx = 1.0 if side == "L" else -1.0
        pb = arm_obj.pose.bones[target]
        mid = arm_obj.pose.bones[f"middle_01_{side}"]
        r_mat = _bone_world_delta(pb)
        pos = pb.head * 0.6 + mid.head * 0.4
        normal = (r_mat @ Vector((-sx, 0.0, 0.0))).normalized()
        tangent = (mid.head - pb.head).normalized()
        clearance = 0.014
    elif target in ("forearm_L", "forearm_R"):
        side = target[-1]
        sx = 1.0 if side == "L" else -1.0
        pb = arm_obj.pose.bones[target]
        tw = arm_obj.pose.bones[f"forearm_twist_{side}"]
        r_mat = _bone_world_delta(pb)
        pos = (pb.head + tw.tail) * 0.5
        normal = (r_mat @ Vector((sx, 0.0, 0.0))).normalized()
        tangent = (tw.tail - pb.head).normalized()
        clearance = 0.042
    elif target in ("foot_L", "foot_R"):
        side = target[-1]
        mf = arm_obj.pose.bones[f"midfoot_{side}"]
        ff = arm_obj.pose.bones[f"forefoot_{side}"]
        r_mat = _bone_world_delta(mf)
        pos = (mf.head + ff.head) * 0.5
        normal = (r_mat @ Vector((0.0, 0.0, 1.0))).normalized()
        tangent = (ff.head - mf.head).normalized()
        clearance = 0.032
    elif target in ("ankle_L", "ankle_R"):
        side = target[-1]
        hf = arm_obj.pose.bones[f"hindfoot_{side}"]
        sh = arm_obj.pose.bones[f"shin_{side}"]
        r_mat = _bone_world_delta(sh)
        pos = hf.head.copy()
        normal = (r_mat @ Vector((0.0, -1.0, 0.0))).normalized()
        tangent = (sh.tail - sh.head).normalized()
        clearance = 0.042
    elif target in ("shin_L", "shin_R"):
        side = target[-1]
        sh = arm_obj.pose.bones[target]
        r_mat = _bone_world_delta(sh)
        pos = (sh.head + sh.tail) * 0.5
        normal = (r_mat @ Vector((0.0, -1.0, 0.0))).normalized()
        tangent = (sh.tail - sh.head).normalized()
        clearance = 0.048
    elif target in ("knee_L", "knee_R"):
        side = target[-1]
        pat = arm_obj.pose.bones[f"patella_{side}"]
        sh = arm_obj.pose.bones[f"shin_{side}"]
        r_mat = _bone_world_delta(sh)
        pos = pat.head.copy()
        normal = (r_mat @ Vector((0.0, -1.0, 0.0))).normalized()
        tangent = (sh.tail - sh.head).normalized()
        clearance = 0.028
    elif target in ("thigh_L", "thigh_R"):
        side = target[-1]
        sx = 1.0 if side == "L" else -1.0
        tt = arm_obj.pose.bones[f"thigh_twist_{side}"]
        r_mat = _bone_world_delta(tt)
        pos = tt.head * 0.35 + tt.tail * 0.65
        normal = (r_mat @ Vector((sx * 0.7071, -0.7071, 0.0))).normalized()
        tangent = (tt.tail - tt.head).normalized()
        clearance = 0.072
    elif target in ("hip_L", "hip_R"):
        side = target[-1]
        sx = 1.0 if side == "L" else -1.0
        pelv = arm_obj.pose.bones["pelvis"]
        r_mat = _bone_world_delta(pelv)
        pos = pelv.head + r_mat @ Vector((sx * 0.145, 0.0, 0.040))
        normal = (r_mat @ Vector((sx, 0.0, 0.0))).normalized()
        tangent = (r_mat @ Vector((0.0, -1.0, 0.0))).normalized()
        clearance = 0.015
    elif target == "chest":
        tm = arm_obj.pose.bones["spine_thoracic_mid"]
        r_mat = _bone_world_delta(tm)
        pos = (tm.head + tm.tail) * 0.5
        normal = (r_mat @ Vector((0.0, -1.0, 0.0))).normalized()
        tangent = (tm.tail - tm.head).normalized()
        clearance = 0.115
    else:
        hd = arm_obj.pose.bones["head"]
        r_mat = _bone_world_delta(hd)
        pos = (hd.head + hd.tail) * 0.5
        normal = (r_mat @ Vector((0.0, 1.0, 0.0))).normalized()
        tangent = (hd.tail - hd.head).normalized()
        clearance = 0.095

    surface_pt = pos + normal * clearance + (r_mat @ offset_m)
    return surface_pt, normal, tangent


def _solve_hand_self_pin(
    arm_obj: bpy.types.Object,
    side: str,
    target_pt: Vector,
    target_nrm: Vector,
    target_tan: Vector,
    mode: str,
    weight: float,
    min_bend_m: float = 0.04,
) -> float:
    if weight <= 1e-5:
        return 0.0
    sx = 1.0 if side == "L" else -1.0
    hand_pb = arm_obj.pose.bones[f"hand_{side}"]
    mid_pb = arm_obj.pose.bones[f"middle_01_{side}"]
    ua_pb = arm_obj.pose.bones[f"upper_arm_{side}"]
    fa_pb = arm_obj.pose.bones[f"forearm_{side}"]

    palm_dist = 0.4 * (mid_pb.bone.head_local - hand_pb.bone.head_local).length
    palm_thick = 0.014
    sh_pos = ua_pb.head.copy()
    fk_elbow = fa_pb.head.copy()
    m_hand_fk = hand_pb.matrix.to_3x3()

    if mode == "touch":
        hand_fwd = m_hand_fk.col[1].normalized()
        palm_nrm = (m_hand_fk.col[0] * (-sx)).normalized()
        wrist_target = target_pt - hand_fwd * palm_dist
        flatten_thumb = False
    elif mode == "palm":
        palm_nrm = target_nrm.normalized()
        approach = target_pt - sh_pos
        hand_fwd = approach - palm_nrm * approach.dot(palm_nrm)
        if hand_fwd.length < 0.05:
            hand_fwd = target_tan - palm_nrm * target_tan.dot(palm_nrm)
        if hand_fwd.length < 1e-4:
            hand_fwd = Vector((0.0, 0.0, 1.0)) - palm_nrm * palm_nrm.z
        hand_fwd.normalize()
        wrist_target = target_pt + palm_nrm * palm_thick - hand_fwd * palm_dist
        flatten_thumb = True
    else:
        limb_axis = target_tan.normalized()
        out_to_sh = (sh_pos - target_pt) - limb_axis * (sh_pos - target_pt).dot(limb_axis)
        nrm_perp = target_nrm - limb_axis * target_nrm.dot(limb_axis)
        if out_to_sh.length > 1e-4 and nrm_perp.length > 1e-4:
            comb = out_to_sh.normalized() * 0.5 + nrm_perp.normalized() * 0.5
            palm_nrm = comb.normalized() if comb.length > 1e-4 else nrm_perp.normalized()
        elif nrm_perp.length > 1e-4:
            palm_nrm = nrm_perp.normalized()
        elif out_to_sh.length > 1e-4:
            palm_nrm = out_to_sh.normalized()
        else:
            palm_nrm = target_nrm.normalized()

        fk_thumb = m_hand_fk.col[2].normalized()
        sh_to_t = (sh_pos - target_pt).normalized() if (sh_pos - target_pt).length > 1e-5 else limb_axis
        ref_hint = fk_thumb * 0.5 + sh_to_t * 0.5
        thumb_dir = limb_axis if ref_hint.dot(limb_axis) >= 0.0 else -limb_axis
        col_x_h = palm_nrm * (-sx)
        hand_fwd = thumb_dir.cross(col_x_h)
        if hand_fwd.length < 1e-4:
            hand_fwd = target_nrm.cross(col_x_h)
        if hand_fwd.length < 1e-4:
            hand_fwd = Vector((0.0, -1.0, 0.0))
        hand_fwd.normalize()
        wrist_target = target_pt + palm_nrm * palm_thick - hand_fwd * palm_dist
        flatten_thumb = False

    u = (wrist_target - sh_pos).normalized() if (wrist_target - sh_pos).length > 1e-5 else Vector((0.0, 0.0, -1.0))
    pole_fk = (fk_elbow - sh_pos) - u * (fk_elbow - sh_pos).dot(u)
    pole_fb = Vector((sx * 0.65, 0.70, -0.30)).normalized()
    pole_fb_p = pole_fb - u * pole_fb.dot(u)
    if pole_fk.length >= min_bend_m:
        elbow_pole = pole_fk.normalized()
    elif pole_fb_p.length > 1e-4:
        elbow_pole = pole_fb_p.normalized()
    else:
        elbow_pole = Vector((sx, 0.0, 0.0))

    bnames = _arm_bone_names(side) if flatten_thumb else _arm_bone_names(side)[:5]
    if weight >= 1.0 - 1e-5:
        return solve_arm_ik(arm_obj, side, wrist_target, hand_fwd, elbow_pole, palm_nrm, flatten_thumb)
    snap_fk = _snap_bones(arm_obj, bnames)
    stretch = solve_arm_ik(arm_obj, side, wrist_target, hand_fwd, elbow_pole, palm_nrm, flatten_thumb)
    snap_ik = _snap_bones(arm_obj, bnames)
    _slerp_bones(arm_obj, snap_fk, snap_ik, weight)
    return stretch


def _solve_elbow_self_pin(
    arm_obj: bpy.types.Object,
    side: str,
    target_pt: Vector,
    weight: float,
) -> float:
    if weight <= 1e-5:
        return 0.0
    bnames = [f"upper_arm_{side}", f"upper_arm_twist_{side}"]
    if weight >= 1.0 - 1e-5:
        return solve_elbow_ik(arm_obj, side, target_pt)
    snap_fk = _snap_bones(arm_obj, bnames)
    stretch = solve_elbow_ik(arm_obj, side, target_pt)
    snap_ik = _snap_bones(arm_obj, bnames)
    _slerp_bones(arm_obj, snap_fk, snap_ik, weight)
    return stretch


def _solve_single_self_pin(arm_obj: bpy.types.Object, pin: dict) -> float:
    weight = pin["weight"]
    if weight <= 1e-5:
        return 0.0
    eff = pin["effector"]
    side = eff[-1]
    t_pt, t_nrm, t_tan = _resolve_self_pin_landmark(arm_obj, pin["target"], pin["offset_m"])
    if eff.startswith("elbow_"):
        return _solve_elbow_self_pin(arm_obj, side, t_pt, weight)
    return _solve_hand_self_pin(arm_obj, side, t_pt, t_nrm, t_tan, pin["mode"], weight)


def apply_self_pins(
    arm_obj: bpy.types.Object,
    pins_a: dict[str, dict],
    pins_b: dict[str, dict],
    span_w: float,
) -> None:
    if not pins_a and not pins_b:
        return
    alpha = smoothstep(span_w)
    single_pins: dict[str, dict] = {}
    dual_pins: list[tuple[str, dict, dict]] = []

    for eff in ("elbow_L", "elbow_R", "hand_L", "hand_R"):
        pa = pins_a.get(eff)
        pb = pins_b.get(eff)
        if pa is None and pb is None:
            continue
        if pa is not None and pb is not None and pa["target"] == pb["target"] and pa["mode"] == pb["mode"]:
            w = pa["weight"] * (1.0 - alpha) + pb["weight"] * alpha
            if w > 1e-5:
                single_pins[eff] = {
                    "effector": eff,
                    "target": pa["target"],
                    "mode": pa["mode"],
                    "offset_m": pa["offset_m"].lerp(pb["offset_m"], alpha),
                    "weight": w,
                }
        elif pa is not None and pb is None:
            w = pa["weight"] * (1.0 - alpha)
            if w > 1e-5:
                single_pins[eff] = {**pa, "weight": w}
        elif pb is not None and pa is None:
            w = pb["weight"] * alpha
            if w > 1e-5:
                single_pins[eff] = {**pb, "weight": w}
        elif pa is not None and pb is not None:
            dual_pins.append((eff, pa, pb))

    # Handle mutual hand clasp (hand_L -> hand_R and hand_R -> hand_L)
    if (
        "hand_L" in single_pins
        and "hand_R" in single_pins
        and single_pins["hand_L"]["target"] == "hand_R"
        and single_pins["hand_R"]["target"] == "hand_L"
    ):
        pl = single_pins.pop("hand_L")
        pr = single_pins.pop("hand_R")
        if pl["mode"] == "touch" and pr["mode"] == "touch":
            # Two hands on one object: each goes half way to its target, so the gap
            # holds and the midpoint stays on the authored path. The shift is small, so a
            # nearly straight arm keeps its own elbow direction.
            goals = []
            for pin, side in ((pl, "L"), (pr, "R")):
                palm = arm_obj.pose.bones[f"hand_{side}"].head * 0.6 + arm_obj.pose.bones[f"middle_01_{side}"].head * 0.4
                target, nrm, tan = _resolve_self_pin_landmark(arm_obj, pin["target"], pin["offset_m"])
                goals.append((side, (palm + target) * 0.5, nrm, tan, pin["weight"]))
            for side, goal, nrm, tan, weight in goals:
                _solve_hand_self_pin(arm_obj, side, goal, nrm, tan, "touch", weight, min_bend_m=0.01)
            bpy.context.view_layer.update()
        else:
            c_l = arm_obj.pose.bones["hand_L"].head * 0.6 + arm_obj.pose.bones["middle_01_L"].head * 0.4
            c_r = arm_obj.pose.bones["hand_R"].head * 0.6 + arm_obj.pose.bones["middle_01_R"].head * 0.4
            r_l = _bone_world_delta(arm_obj.pose.bones["hand_L"])
            r_r = _bone_world_delta(arm_obj.pose.bones["hand_R"])
            n_l = (r_l @ Vector((-1.0, 0.0, 0.0))).normalized()
            n_r = (r_r @ Vector((1.0, 0.0, 0.0))).normalized()
            mid = (c_l + r_l @ pl["offset_m"] + c_r + r_r @ pr["offset_m"]) * 0.5
            avg_n = n_l - n_r
            palm_to_r = avg_n.normalized() if avg_n.length > 1e-4 else Vector((-1.0, 0.0, 0.0))
            tan_l = (arm_obj.pose.bones["middle_01_L"].head - arm_obj.pose.bones["hand_L"].head).normalized()
            tan_r = (arm_obj.pose.bones["middle_01_R"].head - arm_obj.pose.bones["hand_R"].head).normalized()
            _solve_hand_self_pin(arm_obj, "L", mid - palm_to_r * 0.004, -palm_to_r, tan_l, pl["mode"], pl["weight"])
            _solve_hand_self_pin(arm_obj, "R", mid + palm_to_r * 0.004, palm_to_r, tan_r, pr["mode"], pr["weight"])
            bpy.context.view_layer.update()

    # Non-hand-targeting effectors solve first so hand targets reflect grounded Pass 2 positions
    first_pass = [p for p in single_pins.values() if p["target"] not in ("hand_L", "hand_R")]
    second_pass = [p for p in single_pins.values() if p["target"] in ("hand_L", "hand_R")]
    for pin in first_pass:
        _solve_single_self_pin(arm_obj, pin)
    if first_pass and (second_pass or dual_pins):
        bpy.context.view_layer.update()
    for pin in second_pass:
        _solve_single_self_pin(arm_obj, pin)

    for eff, pa, pb in dual_pins:
        side = eff[-1]
        if eff.startswith("elbow_"):
            bnames = [f"upper_arm_{side}", f"upper_arm_twist_{side}"]
        elif pa["mode"] == "palm" or pb["mode"] == "palm":
            bnames = _arm_bone_names(side)
        else:
            bnames = _arm_bone_names(side)[:5]
        snap_fk = _snap_bones(arm_obj, bnames)
        _solve_single_self_pin(arm_obj, pa)
        snap_a = _snap_bones(arm_obj, bnames)
        _restore_bones(arm_obj, snap_fk)
        _solve_single_self_pin(arm_obj, pb)
        snap_b = _snap_bones(arm_obj, bnames)
        _slerp_bones(arm_obj, snap_a, snap_b, alpha)


def capture_pin_keyframes(
    arm_obj: bpy.types.Object,
    fig_obj: bpy.types.Object | None,
    motion: dict,
    rig_schema: dict,
    pin_verts: dict[str, list[int]],
) -> list[dict] | None:
    kfs = motion["keyframes"]
    app_map = _resolve_apparatus_map(motion)
    pin_sets = [_resolve_kf_pins(motion, i) for i in range(len(kfs))]
    surf_sets = [_resolve_kf_surface_pins(motion, i, app_map) for i in range(len(kfs))]
    if not any(pin_sets) and not any(surf_sets):
        return None

    dofs_spec = rig_schema["dofs"]
    pelvis_pb = arm_obj.pose.bones["pelvis"]
    pelvis_rest = pelvis_pb.bone.matrix_local.to_3x3()
    anchors_list: list[dict] = []

    def _active_surf_leg(surfs: dict[str, dict], side: str) -> tuple[str | None, dict | None]:
        for kind in ("foot", "heel", "shin"):
            sp = surfs.get(f"{kind}_{side}")
            if sp is not None and sp["weight"] > 1e-5:
                return sp["contact"] if kind == "foot" and sp["contact"] == "instep" else kind, sp
        return None, None

    for k_idx, kf in enumerate(kfs):
        reset_shapes(fig_obj, kf.get("shape_weights", {}))
        pins = pin_sets[k_idx]
        surfs = surf_sets[k_idx]
        micro_vals, ik_vals, exp_union = _motion_dofs(motion, kf, rig_schema)
        _apply_coupled_rhythms(micro_vals, set(micro_vals.keys()), rig_schema)
        screw_cfg = rig_schema.get("biomechanics", {}).get("screw_home", {})
        unlock_range_deg = float(screw_cfg.get("unlock_range_deg", 30.0))
        open_chain_internal_deg = float(screw_cfg.get("open_chain_internal_deg", 8.0))
        open_tib_rad: dict[str, float] = {"L": 0.0, "R": 0.0}

        leg_sources: dict[str, dict] = {}
        leg_kinds: dict[str, str | None] = {}
        for side in ("L", "R"):
            fl_kind = _parse_leg_pin(pins, side)
            if fl_kind is not None:
                leg_kinds[side] = fl_kind
                leg_sources[side] = {
                    "surface": "floor",
                    "kind": fl_kind,
                    "weight": 1.0,
                    "offset_key": None,
                    "spec": None,
                }
            else:
                sf_kind, sf_spec = _active_surf_leg(surfs, side)
                leg_kinds[side] = sf_kind
                if sf_kind is not None and sf_spec is not None:
                    leg_sources[side] = {
                        "surface": sf_spec["surface"],
                        "kind": sf_kind,
                        "weight": sf_spec["weight"],
                        "offset_key": sf_spec["offset_key"],
                        "spec": sf_spec,
                    }

        for side in ("L", "R"):
            if leg_kinds[side] != "foot":
                tib_name = f"tibial_external_rotation_{side}"
                if tib_name not in exp_union:
                    w_unlock = smoothstep(micro_vals.get(f"knee_flexion_{side}", 0.0) / max(1e-5, unlock_range_deg))
                    tib_spec = dofs_spec[tib_name]
                    val = micro_vals.get(tib_name, 0.0) - open_chain_internal_deg * w_unlock
                    micro_vals[tib_name] = max(tib_spec["min_deg"], min(tib_spec["max_deg"], val))
                open_tib_rad[side] = math.radians(micro_vals.get(tib_name, 0.0))
        bone_r_world = _apply_clinical_fk_dofs(arm_obj, dofs_spec, micro_vals, kf.get("heading_deg", 0.0), ik_vals)
        pelvis_world_rot = bone_r_world.get("pelvis", Matrix.Identity(3))

        poff = Vector(kf.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
        pelvis_pb.location = pelvis_rest.inverted() @ poff
        bpy.context.view_layer.update()

        sit_sp = surfs.get("sit_bones")
        if "sit_bones" in pins:
            sit_bones = True
            sit_target_z = 0.0
        elif sit_sp is not None and sit_sp["weight"] > 1e-5:
            sit_bones = True
            sit_target_z = app_map[sit_sp["surface"]]["origin"].z + sit_sp["offset_m"].z
        else:
            sit_bones = False
            sit_target_z = 0.0

        prev = anchors_list[k_idx - 1] if k_idx > 0 else None

        if sit_bones:
            if fig_obj is not None and fig_obj.data.shape_keys:
                apply_pose_space_correctives(arm_obj, fig_obj, micro_vals)
                bpy.context.view_layer.update()
            sit_min_z = _min_z_verts(fig_obj, pin_verts["sit"])
            poff.z += sit_target_z - sit_min_z
            pelvis_pb.location = pelvis_rest.inverted() @ poff
            bpy.context.view_layer.update()
        else:
            prev_deltas: list[Vector] = []
            new_zs: list[float] = []
            for side in ("L", "R"):
                lsrc = leg_sources.get(side)
                if lsrc is None or lsrc["kind"] == "instep":
                    continue
                kind = lsrc["kind"]
                prev_leg = prev["legs"].get(side) if prev else None
                if (
                    prev_leg
                    and prev_leg.get("surface", "floor") == lsrc["surface"]
                    and prev_leg["kind"] == kind
                    and prev_leg.get("offset_key") == lsrc["offset_key"]
                ):
                    cur = arm_obj.pose.bones[f"shin_{side}"].head if kind == "shin" else arm_obj.pose.bones[f"hindfoot_{side}"].head
                    prev_deltas.append(
                        (prev_leg["knee"] - cur) if kind == "shin" else (prev_leg["ankle"] - cur)
                    )
                else:
                    surf_z = 0.0
                    if lsrc["surface"] != "floor":
                        sp = lsrc["spec"]
                        app = app_map[lsrc["surface"]]
                        ref_pt = (
                            arm_obj.pose.bones[f"shin_{side}"].head
                            if kind == "shin"
                            else arm_obj.pose.bones[f"hindfoot_{side}"].head
                        )
                        surf_z = _apparatus_surface_point(app, ref_pt, sp["has_offset"], sp["offset_m"]).z
                    if kind == "foot":
                        rest_ank_z = arm_obj.data.bones[f"hindfoot_{side}"].head_local.z
                        new_zs.append(surf_z + rest_ank_z - arm_obj.pose.bones[f"hindfoot_{side}"].head.z)
                    elif kind == "heel":
                        new_zs.append(surf_z - _min_z_verts(fig_obj, pin_verts[f"heel_{side}"]))
                    else:
                        kz = _min_z_verts(fig_obj, pin_verts[f"shin_knee_{side}"])
                        az = _min_z_verts(fig_obj, pin_verts[f"shin_ankle_{side}"])
                        new_zs.append(surf_z - min(kz, az))
            if prev_deltas:
                avg_d = sum(prev_deltas, Vector((0.0, 0.0, 0.0))) / len(prev_deltas)
                poff.x += avg_d.x
                poff.y += avg_d.y
                poff.z += min(d.z for d in prev_deltas)
            elif new_zs:
                poff.z += min(new_zs)
            else:
                hand_zs = [
                    -_min_z_verts(fig_obj, pin_verts[f"hand_{side}"])
                    for side in ("L", "R")
                    if f"hand_{side}" in pins
                ]
                if hand_zs:
                    poff.z += min(hand_zs)
            pelvis_pb.location = pelvis_rest.inverted() @ poff
            bpy.context.view_layer.update()

        legs: dict[str, dict] = {}
        for side in ("L", "R"):
            lsrc = leg_sources.get(side)
            if lsrc is None:
                continue
            kind = lsrc["kind"]
            src_surf = lsrc["surface"]
            prev_leg = prev["legs"].get(side) if prev else None
            if (
                prev_leg
                and prev_leg.get("surface", "floor") == src_surf
                and prev_leg["kind"] == kind
                and prev_leg.get("offset_key") == lsrc["offset_key"]
            ):
                legs[side] = {
                    **{k: (v.copy() if isinstance(v, Vector) else v) for k, v in prev_leg.items()},
                    "weight": lsrc["weight"],
                }
                continue

            if src_surf == "floor":
                if kind == "foot":
                    hf = arm_obj.pose.bones[f"hindfoot_{side}"]
                    ff = arm_obj.pose.bones[f"forefoot_{side}"]
                    fwd = Vector((ff.tail.x - hf.head.x, ff.tail.y - hf.head.y, 0.0))
                    fwd = fwd.normalized() if fwd.length >= 1e-5 else Vector((0.0, -1.0, 0.0))
                    rest_ank_z = arm_obj.data.bones[f"hindfoot_{side}"].head_local.z
                    legs[side] = {
                        "kind": "foot",
                        "surface": "floor",
                        "ankle": Vector((hf.head.x, hf.head.y, rest_ank_z)),
                        "fwd": fwd,
                        "weight": 1.0,
                        "offset_key": None,
                    }
                elif kind == "heel":
                    hf = arm_obj.pose.bones[f"hindfoot_{side}"]
                    h_min = _min_z_verts(fig_obj, pin_verts[f"heel_{side}"])
                    legs[side] = {
                        "kind": "heel",
                        "surface": "floor",
                        "ankle": Vector((hf.head.x, hf.head.y, max(0.035, hf.head.z - h_min))),
                        "weight": 1.0,
                        "offset_key": None,
                    }
                else:
                    thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
                    tt_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
                    shin_pb = arm_obj.pose.bones[f"shin_{side}"]
                    hip_pos = thigh_pb.head.copy()
                    knee_pt = shin_pb.head.copy()
                    ankle_pt = shin_pb.tail.copy()
                    l1 = (tt_pb.bone.tail_local - thigh_pb.bone.head_local).length
                    l2 = (shin_pb.bone.tail_local - shin_pb.bone.head_local).length

                    k_xy = Vector((knee_pt.x - hip_pos.x, knee_pt.y - hip_pos.y, 0.0))
                    k_xy = k_xy.normalized() if k_xy.length >= 1e-5 else Vector((0.0, -1.0, 0.0))
                    s_xy = Vector((ankle_pt.x - knee_pt.x, ankle_pt.y - knee_pt.y, 0.0))
                    s_xy = s_xy.normalized() if s_xy.length >= 1e-5 else Vector((0.0, 1.0, 0.0))

                    snap_fk = _snap_bones(arm_obj, _leg_bone_names(side))
                    dz_f0 = max(-(l1 - 0.002), min(l1 - 0.002, 0.055 - hip_pos.z))
                    r_f0 = math.sqrt(max(0.0, l1 * l1 - dz_f0 * dz_f0))
                    k_nom = Vector((hip_pos.x + k_xy.x * r_f0, hip_pos.y + k_xy.y * r_f0, hip_pos.z + dz_f0))
                    dz_s0 = max(-(l2 - 0.002), min(l2 - 0.002, 0.050 - k_nom.z))
                    r_s0 = math.sqrt(max(0.0, l2 * l2 - dz_s0 * dz_s0))
                    a_nom = Vector((k_nom.x + s_xy.x * r_s0, k_nom.y + s_xy.y * r_s0, k_nom.z + dz_s0))
                    solve_shin_ik(arm_obj, side, k_nom, a_nom, pelvis_world_rot, tib_rad=open_tib_rad[side])
                    bpy.context.view_layer.update()

                    k_min = _min_z_verts(fig_obj, pin_verts[f"shin_knee_{side}"])
                    a_min = min(
                        _min_z_verts(fig_obj, pin_verts[f"shin_ankle_{side}"]),
                        _min_z_verts(fig_obj, pin_verts[f"foot_{side}"]),
                    )
                    # A kneeling figure can lower its pelvis to reach a floor anchor.
                    # The seated and mixed-support cases also have to respect other pins.
                    # Keep the existing fitted clearance above a knee pad, but
                    # ignore blocks under the hands.
                    padded = any(
                        app["kind"] in ("yoga_block", "box")
                        and abs((knee_pt - app["origin"]).dot(app["u"])) <= app["half_u"]
                        and abs((knee_pt - app["origin"]).dot(app["v"])) <= app["half_v"]
                        for app in app_map.values()
                    )
                    upright = not sit_bones and not padded and hip_pos.z - knee_pt.z > l1 / 2 and all(
                        leg["surface"] == "floor" for leg in leg_sources.values()
                    )
                    kinds = {leg["kind"] for leg in leg_sources.values()}
                    kneeling = upright and kinds == {"shin"}
                    k_thick = max(0.01, k_nom.z - k_min) if kneeling else max(0.035, 0.055 - k_min)
                    a_thick = max(0.035, 0.050 - a_min)
                    _restore_bones(arm_obj, snap_fk)
                    bpy.context.view_layer.update()

                    dz_fem = max(-(l1 - 0.002), min(l1 - 0.002, k_thick - hip_pos.z))
                    r_fem_xy = math.sqrt(max(0.0, l1 * l1 - dz_fem * dz_fem))
                    knee_anchor = Vector((hip_pos.x + k_xy.x * r_fem_xy, hip_pos.y + k_xy.y * r_fem_xy, k_thick if kneeling else hip_pos.z + dz_fem))

                    dz_shin = max(-(l2 - 0.002), min(l2 - 0.002, a_thick - knee_anchor.z))
                    r_shin_xy = math.sqrt(max(0.0, l2 * l2 - dz_shin * dz_shin))
                    ankle_anchor = Vector(
                        (knee_anchor.x + s_xy.x * r_shin_xy, knee_anchor.y + s_xy.y * r_shin_xy, knee_anchor.z + dz_shin)
                    )
                    if upright and "heel" not in kinds:
                        # Lower the hip with the knee so the stance keeps its width.
                        # Measure the skin again as the shin tilts, because raising
                        # the ankle also swings the foot up.
                        # The authored hip can sit too high for the thigh to reach.
                        knee_z = hip_pos.z + dz_fem
                        for _ in range(4):
                            hip_drop = Vector((0.0, 0.0, knee_anchor.z - knee_z))
                            pelvis_pb.location = pelvis_rest.inverted() @ (poff + hip_drop)
                            bpy.context.view_layer.update()
                            solve_shin_ik(arm_obj, side, knee_anchor, ankle_anchor, pelvis_world_rot, tib_rad=open_tib_rad[side])
                            bpy.context.view_layer.update()
                            if fig_obj is not None and fig_obj.data.shape_keys:
                                apply_pose_space_correctives(arm_obj, fig_obj, micro_vals)
                                bpy.context.view_layer.update()
                            knee_anchor.z -= _min_z_verts(fig_obj, pin_verts[f"shin_knee_{side}"])
                            # The toes reach past the ankle, so they move further than it does.
                            ankle_anchor.z -= 0.7 * min(
                                _min_z_verts(fig_obj, pin_verts[f"shin_ankle_{side}"]),
                                _min_z_verts(fig_obj, pin_verts[f"foot_{side}"]),
                            )
                        pelvis_pb.location = pelvis_rest.inverted() @ poff
                        _restore_bones(arm_obj, snap_fk)
                        bpy.context.view_layer.update()
                    legs[side] = {
                        "kind": "shin",
                        "surface": "floor",
                        "knee": knee_anchor,
                        "ankle": ankle_anchor,
                        "weight": 1.0,
                        "offset_key": None,
                    }
            else:
                sp = lsrc["spec"]
                app = app_map[src_surf]
                n = app["n"].copy()
                if kind == "foot":
                    hf = arm_obj.pose.bones[f"hindfoot_{side}"]
                    ff = arm_obj.pose.bones[f"forefoot_{side}"]
                    p_surf = _apparatus_surface_point(app, hf.head, sp["has_offset"], sp["offset_m"])
                    fwd_h = Vector((ff.tail.x - hf.head.x, ff.tail.y - hf.head.y, 0.0))
                    fwd_proj = fwd_h - n * fwd_h.dot(n)
                    fwd = fwd_proj.normalized() if fwd_proj.length >= 1e-5 else (-app["v"]).normalized()
                    rest_ank_z = arm_obj.data.bones[f"hindfoot_{side}"].head_local.z
                    legs[side] = {
                        "kind": "foot",
                        "surface": src_surf,
                        "ankle": p_surf + n * rest_ank_z,
                        "fwd": fwd,
                        "normal": n,
                        "surf_pt": p_surf,
                        "weight": sp["weight"],
                        "offset_key": sp["offset_key"],
                    }
                elif kind == "instep":
                    mf = arm_obj.pose.bones[f"midfoot_{side}"]
                    p_surf = _apparatus_surface_point(app, mf.head, sp["has_offset"], sp["offset_m"])
                    hip_pos = arm_obj.pose.bones[f"thigh_{side}"].head
                    b_vec = Vector((p_surf.x - hip_pos.x, p_surf.y - hip_pos.y, 0.0))
                    b_proj = b_vec - n * b_vec.dot(n)
                    back_dir = b_proj.normalized() if b_proj.length >= 1e-4 else app["v"].copy()
                    snap_fk = _snap_bones(arm_obj, _leg_bone_names(side))
                    solve_instep_ik(arm_obj, side, p_surf + n * 0.055, back_dir, pelvis_world_rot, plane_normal=n, tib_rad=open_tib_rad[side])
                    bpy.context.view_layer.update()
                    foot_min_z = _min_z_verts(fig_obj, pin_verts[f"foot_{side}"])
                    ank_h = max(0.035, 0.055 - (foot_min_z - p_surf.z))
                    _restore_bones(arm_obj, snap_fk)
                    bpy.context.view_layer.update()
                    legs[side] = {
                        "kind": "instep",
                        "surface": src_surf,
                        "ankle": p_surf + n * ank_h,
                        "back_dir": back_dir,
                        "normal": n,
                        "surf_pt": p_surf,
                        "weight": sp["weight"],
                        "offset_key": sp["offset_key"],
                    }
                elif kind == "heel":
                    hf = arm_obj.pose.bones[f"hindfoot_{side}"]
                    p_surf = _apparatus_surface_point(app, hf.head, sp["has_offset"], sp["offset_m"])
                    h_min = _min_z_verts(fig_obj, pin_verts[f"heel_{side}"])
                    legs[side] = {
                        "kind": "heel",
                        "surface": src_surf,
                        "ankle": p_surf + n * max(0.035, hf.head.z - h_min),
                        "weight": sp["weight"],
                        "offset_key": sp["offset_key"],
                    }
                else:
                    shin_pb = arm_obj.pose.bones[f"shin_{side}"]
                    p_surf = _apparatus_surface_point(app, shin_pb.head, sp["has_offset"], sp["offset_m"])
                    legs[side] = {
                        "kind": "shin",
                        "surface": src_surf,
                        "knee": Vector((p_surf.x, p_surf.y, p_surf.z + 0.055)),
                        "ankle": Vector((p_surf.x, p_surf.y, p_surf.z + 0.050)) + app["v"] * 0.38,
                        "weight": sp["weight"],
                        "offset_key": sp["offset_key"],
                    }

        hands: dict[str, dict] = {}
        elbows: dict[str, dict] = {}
        for side, sx in (("L", 1.0), ("R", -1.0)):
            sf_hand = surfs.get(f"hand_{side}")
            has_fl_hand = f"hand_{side}" in pins
            has_sf_hand = sf_hand is not None and sf_hand["weight"] > 1e-5
            prev_hand = prev["hands"].get(side) if prev else None
            if has_fl_hand:
                if prev_hand and prev_hand.get("surface", "floor") == "floor":
                    hands[side] = {k: (v.copy() if isinstance(v, Vector) else v) for k, v in prev_hand.items()}
                else:
                    h_pt = arm_obj.pose.bones[f"hand_{side}"].head.copy()
                    fwd, normal = _floor_hand_axes(rig_schema, kf, side)
                    solve_arm_ik(arm_obj, side, Vector((h_pt.x, h_pt.y, 0.032)), fwd,
                                 Vector((sx * 0.12, 1.0, 0.10)).normalized(), normal)
                    bpy.context.view_layer.update()
                    min_hand_z = _min_z_verts(fig_obj, pin_verts[f"hand_{side}"])
                    hands[side] = {
                        "surface": "floor",
                        "contact": "palm",
                        "kind": "floor",
                        "glide": False,
                        "wrist": Vector((h_pt.x, h_pt.y, 0.032 - min_hand_z)),
                        "fwd": fwd,
                        "normal": normal,
                        "flatten_thumb": True,
                        "pole_mode": "floor",
                        "weight": 1.0,
                        "offset_key": None,
                    }
            elif has_sf_hand and sf_hand is not None:
                app = app_map[sf_hand["surface"]]
                if (
                    prev_hand
                    and prev_hand.get("surface") == sf_hand["surface"]
                    and prev_hand.get("contact") == sf_hand["contact"]
                    and not prev_hand.get("glide")
                    and prev_hand.get("offset_key") == sf_hand["offset_key"]
                ):
                    hands[side] = {
                        **{k: (v.copy() if isinstance(v, Vector) else v) for k, v in prev_hand.items()},
                        "weight": sf_hand["weight"],
                    }
                elif app["kind"] == "pole" and sf_hand["contact"] == "grip":
                    pole_r = app["radius"]
                    hand_pb = arm_obj.pose.bones[f"hand_{side}"]
                    mid_pb = arm_obj.pose.bones[f"middle_01_{side}"]
                    p_palm_fk = hand_pb.head * 0.6 + mid_pb.head * 0.4
                    grip_pt = _apparatus_surface_point(app, p_palm_fk, sf_hand["has_offset"], sf_hand["offset_m"])
                    hand_fwd = (-app["v"]).normalized()
                    palm_nrm = (app["u"] * sx).normalized()
                    palm_dist = 0.4 * (mid_pb.bone.head_local - hand_pb.bone.head_local).length
                    wrist = grip_pt + palm_nrm * (pole_r + 0.014) - hand_fwd * palm_dist
                    hands[side] = {
                        "surface": sf_hand["surface"],
                        "contact": sf_hand["contact"],
                        "kind": app["kind"],
                        "glide": False,
                        "wrist": wrist,
                        "grip_pt": grip_pt,
                        "fwd": hand_fwd,
                        "normal": palm_nrm,
                        "flatten_thumb": False,
                        "pole_mode": "fk",
                        "weight": sf_hand["weight"],
                        "offset_key": sf_hand["offset_key"],
                    }
                elif app["kind"] == "bar" and sf_hand["contact"] == "palm":
                    # Support on top of a bar, as on dip or push-up handles. The hand presses
                    # down and the fingers wrap over the bar's local -Y side, so yaw turns the grip.
                    over = -app["v"]
                    bar_up = app["n"]
                    hand_pb = arm_obj.pose.bones[f"hand_{side}"]
                    mid_pb = arm_obj.pose.bones[f"middle_01_{side}"]
                    p_palm_fk = hand_pb.head * 0.6 + mid_pb.head * 0.4
                    grip_pt = _apparatus_surface_point(app, p_palm_fk, sf_hand["has_offset"], sf_hand["offset_m"])
                    hand_fwd = (over * SUPPORT_GRIP_COS - bar_up * SUPPORT_GRIP_SIN).normalized()
                    palm_nrm = (bar_up * SUPPORT_GRIP_COS + over * SUPPORT_GRIP_SIN).normalized()
                    palm_dist = 0.4 * (mid_pb.bone.head_local - hand_pb.bone.head_local).length
                    wrist = grip_pt + palm_nrm * (app["radius"] + 0.014) - hand_fwd * palm_dist
                    hands[side] = {
                        "surface": sf_hand["surface"],
                        "contact": sf_hand["contact"],
                        "kind": app["kind"],
                        "glide": False,
                        "wrist": wrist,
                        "grip_pt": grip_pt,
                        "fwd": hand_fwd,
                        "normal": palm_nrm,
                        "flatten_thumb": False,
                        "pole_mode": "fk",
                        "weight": sf_hand["weight"],
                        "offset_key": sf_hand["offset_key"],
                    }
                elif app["kind"] == "bar" or (sf_hand["contact"] == "grip" and app["kind"] != "pole"):
                    bar_back = app["v"]
                    bar_up = app["n"]
                    bar_r = app["radius"]
                    hand_pb = arm_obj.pose.bones[f"hand_{side}"]
                    mid_pb = arm_obj.pose.bones[f"middle_01_{side}"]
                    p_palm_fk = hand_pb.head * 0.6 + mid_pb.head * 0.4
                    grip_pt = _apparatus_surface_point(app, p_palm_fk, sf_hand["has_offset"], sf_hand["offset_m"])
                    hand_fwd = (-bar_back * 0.25 + bar_up * 0.968).normalized()
                    palm_nrm = (bar_back * 0.968 + bar_up * 0.25).normalized()
                    palm_dist = 0.4 * (mid_pb.bone.head_local - hand_pb.bone.head_local).length
                    wrist = grip_pt + palm_nrm * (bar_r + 0.014) - hand_fwd * palm_dist
                    hands[side] = {
                        "surface": sf_hand["surface"],
                        "contact": sf_hand["contact"],
                        "kind": app["kind"],
                        "glide": False,
                        "wrist": wrist,
                        "grip_pt": grip_pt,
                        "fwd": hand_fwd,
                        "normal": palm_nrm,
                        "flatten_thumb": False,
                        "pole_mode": "fk_bar",
                        "weight": sf_hand["weight"],
                        "offset_key": sf_hand["offset_key"],
                    }
                elif app["kind"] == "wall":
                    if not sf_hand["has_offset"]:
                        hands[side] = {
                            "surface": sf_hand["surface"],
                            "contact": sf_hand["contact"],
                            "kind": "wall",
                            "glide": True,
                            "origin": app["origin"].copy(),
                            "normal": app["n"].copy(),
                            "u": app["u"].copy(),
                            "v": app["v"].copy(),
                            "weight": sf_hand["weight"],
                        }
                    else:
                        hand_pb = arm_obj.pose.bones[f"hand_{side}"]
                        mid_pb = arm_obj.pose.bones[f"middle_01_{side}"]
                        p_surf = _apparatus_surface_point(app, hand_pb.head, True, sf_hand["offset_m"])
                        palm_dist = 0.4 * (mid_pb.bone.head_local - hand_pb.bone.head_local).length
                        hand_fwd = app["v"].copy()
                        palm_nrm = app["n"].copy()
                        wrist = p_surf + palm_nrm * 0.022 - hand_fwd * palm_dist
                        hands[side] = {
                            "surface": sf_hand["surface"],
                            "contact": sf_hand["contact"],
                            "kind": "wall",
                            "glide": False,
                            "wrist": wrist,
                            "surf_pt": p_surf,
                            "fwd": hand_fwd,
                            "normal": palm_nrm,
                            "flatten_thumb": True,
                            "pole_mode": "fk",
                            "weight": sf_hand["weight"],
                            "offset_key": sf_hand["offset_key"],
                        }
                else:
                    h_pt = arm_obj.pose.bones[f"hand_{side}"].head.copy()
                    p_surf = _apparatus_surface_point(app, h_pt, sf_hand["has_offset"], sf_hand["offset_m"])
                    n = app["n"].copy()
                    fwd_base = Vector((sx * 0.08, -0.997, 0.0))
                    fwd = (fwd_base - n * fwd_base.dot(n)).normalized()
                    solve_arm_ik(
                        arm_obj,
                        side,
                        p_surf + n * 0.032,
                        fwd,
                        Vector((sx * 0.12, 1.0, 0.10)).normalized(),
                        palm_normal=n,
                        flatten_thumb=True,
                    )
                    bpy.context.view_layer.update()
                    min_hz = _min_z_verts(fig_obj, pin_verts[f"hand_{side}"])
                    hand_h = 0.032 - (min_hz - p_surf.z)
                    hands[side] = {
                        "surface": sf_hand["surface"],
                        "contact": sf_hand["contact"],
                        "kind": app["kind"],
                        "glide": False,
                        "wrist": p_surf + n * hand_h,
                        "surf_pt": p_surf,
                        "fwd": fwd,
                        "normal": n,
                        "flatten_thumb": True,
                        "pole_mode": "floor",
                        "weight": sf_hand["weight"],
                        "offset_key": sf_hand["offset_key"],
                    }

            sf_elb = surfs.get(f"elbow_{side}")
            if sf_elb is not None and sf_elb["weight"] > 1e-5:
                app = app_map[sf_elb["surface"]]
                prev_elb = prev.get("elbows", {}).get(side) if prev else None
                if (
                    prev_elb
                    and prev_elb.get("surface") == sf_elb["surface"]
                    and not prev_elb.get("glide")
                    and prev_elb.get("offset_key") == sf_elb["offset_key"]
                ):
                    elbows[side] = {
                        **{k: (v.copy() if isinstance(v, Vector) else v) for k, v in prev_elb.items()},
                        "weight": sf_elb["weight"],
                    }
                elif app["kind"] == "wall" and not sf_elb["has_offset"]:
                    elbows[side] = {
                        "surface": sf_elb["surface"],
                        "kind": "wall",
                        "glide": True,
                        "origin": app["origin"].copy(),
                        "normal": app["n"].copy(),
                        "weight": sf_elb["weight"],
                    }
                else:
                    e_pt = arm_obj.pose.bones[f"forearm_{side}"].head
                    p_surf = _apparatus_surface_point(app, e_pt, sf_elb["has_offset"], sf_elb["offset_m"])
                    elbows[side] = {
                        "surface": sf_elb["surface"],
                        "kind": app["kind"],
                        "glide": False,
                        "target": p_surf + app["n"] * 0.032,
                        "normal": app["n"].copy(),
                        "surf_pt": p_surf,
                        "weight": sf_elb["weight"],
                        "offset_key": sf_elb["offset_key"],
                    }

        anchors_list.append({
            "pins": pins,
            "sit_bones": sit_bones,
            # Keep the same contact model through a hold at the top of a rise.
            "seated_shins": {"shin_L", "shin_R"} <= pins and (
                "sit_bones" in pins or bool(prev and prev["seated_shins"])
            ),
            "sit_target_z": sit_target_z,
            "legs": legs,
            "hands": hands,
            "elbows": elbows,
        })
    return anchors_list


def _shin_rise_shift(left: Vector, right: Vector, thigh_length: float) -> Vector:
    """Nearest pelvis translation that puts both hips one thigh length from their knees."""
    # Each knee minus its hip is a sphere centre in translation space.
    # The equal-radius spheres meet in a circle perpendicular to their axis.
    axis = left - right
    radius_sq = thigh_length ** 2 - axis.length_squared * 0.25
    if axis.length < 1e-6 or radius_sq < 0:
        return Vector((0, 0, 0))
    axis.normalize()
    center = (left + right) * 0.5
    radial = center - axis * center.dot(axis)
    if radial.length < 1e-6:
        return Vector((0, 0, 0))
    return center - radial.normalized() * math.sqrt(radius_sq)


def _compute_pin_pelvis_shift(
    arm_obj: bpy.types.Object,
    fig_obj: bpy.types.Object | None,
    anchor: dict,
    pelvis_extra_world: Vector,
    sit_min_z: float | None,
) -> Vector:
    shift = pelvis_extra_world.copy()
    if anchor["sit_bones"]:
        if sit_min_z is not None:
            shift.z += anchor.get("sit_target_z", 0.0) - sit_min_z
        return shift

    legs = anchor["legs"]
    wb_sides = [s for s in sorted(legs.keys()) if legs[s]["kind"] != "instep"]
    if wb_sides:
        cur_pts: list[Vector] = []
        tgt_pts: list[Vector] = []
        for side in wb_sides:
            leg = legs[side]
            if leg["kind"] == "shin":
                cur_pts.append(arm_obj.pose.bones[f"shin_{side}"].head.copy())
                tgt_pts.append(leg["knee"])
            else:
                cur_pts.append(arm_obj.pose.bones[f"hindfoot_{side}"].head.copy())
                tgt_pts.append(leg["ankle"])
        avg_d = sum((t - c for t, c in zip(tgt_pts, cur_pts)), Vector((0.0, 0.0, 0.0))) / len(cur_pts)
        shift.x += avg_d.x
        shift.y += avg_d.y
        shift.z += min((t.z - c.z) for t, c in zip(tgt_pts, cur_pts))
        shift_delta = shift - pelvis_extra_world
        for side in wb_sides:
            leg = legs[side]
            if leg["kind"] != "shin":
                continue
            thigh_pb = arm_obj.pose.bones[f"thigh_{side}"]
            tt_pb = arm_obj.pose.bones[f"thigh_twist_{side}"]
            l1 = (tt_pb.bone.tail_local - thigh_pb.bone.head_local).length
            hip_cur = thigh_pb.head.copy()
            hip_shifted_x = hip_cur.x + shift_delta.x
            hip_shifted_y = hip_cur.y + shift_delta.y
            hip_shifted_z = hip_cur.z + shift_delta.z
            d_xy = math.hypot(leg["knee"].x - hip_shifted_x, leg["knee"].y - hip_shifted_y)
            if d_xy < l1 - 0.004:
                max_dz = math.sqrt(max(0.0, (l1 - 0.003) ** 2 - d_xy * d_xy))
                max_hip_z = leg["knee"].z + max_dz
                if hip_shifted_z > max_hip_z:
                    drop = hip_shifted_z - max_hip_z
                    shift.z -= drop
                    shift_delta.z -= drop
        return shift

    hands = anchor["hands"]
    anchor_hands = [s for s in sorted(hands.keys()) if not hands[s].get("glide")]
    if anchor_hands:
        cur_pts = [arm_obj.pose.bones[f"hand_{s}"].head.copy() for s in anchor_hands]
        tgt_pts = [hands[s]["wrist"] for s in anchor_hands]
        avg_d = sum((t - c for t, c in zip(tgt_pts, cur_pts)), Vector((0.0, 0.0, 0.0))) / len(cur_pts)
        shift.x += avg_d.x
        shift.y += avg_d.y
        shift.z += min((t.z - c.z) for t, c in zip(tgt_pts, cur_pts))
    return shift


def _solve_pin_leg(
    arm_obj: bpy.types.Object,
    side: str,
    leg: dict,
    rig_schema: dict,
    pelvis_world_rot: Matrix,
    micro_vals: dict[str, float],
    ik_vals: dict[str, float],
    bone_r_world: dict[str, Matrix],
    closed_fem_twist_rad: float,
    closed_tib_rad: float,
    open_tib_rad: float,
) -> None:
    weight = float(leg.get("weight", 1.0))
    if weight <= 1e-5:
        return
    need_blend = weight < 1.0 - 1e-5
    if need_blend:
        bnames = _leg_bone_names(side)
        snap_fk = _snap_bones(arm_obj, bnames)

    kind = leg["kind"]
    n = leg.get("normal")
    n_dir = n.normalized() if n is not None else Vector((0.0, 0.0, 1.0))
    if kind == "foot":
        fcg = rig_schema.get("biomechanics", {}).get("foot_contact_geometry", {})
        heel_offset_y = float(fcg.get("heel_offset_y", 0.053))
        ball_offset_y = float(fcg.get("ball_offset_y", -0.127))
        sole_z = float(fcg.get("sole_z", 0.0))
        ankle0 = leg["ankle"]
        fwd = leg["fwd"]
        foot_left = n_dir.cross(fwd).normalized()
        surf_pt = leg.get("surf_pt")
        pivot_base = surf_pt.copy() if surf_pt is not None else Vector((ankle0.x, ankle0.y, sole_z))
        roll_deg = float(ik_vals.get(f"foot_roll_{side}", 0.0))
        arch_deg = max(0.0, float(micro_vals.get(f"midfoot_arch_flexion_{side}", 0.0)))
        if roll_deg > 1e-4:
            pivot = pivot_base + fwd * (-ball_offset_y)
            r_roll = Matrix.Rotation(math.radians(roll_deg), 3, foot_left)
            ankle_target = pivot + r_roll @ (ankle0 - pivot)
            ff_cancel = roll_deg
        elif roll_deg < -1e-4:
            pivot = pivot_base + fwd * (-heel_offset_y)
            r_roll = Matrix.Rotation(math.radians(roll_deg), 3, foot_left)
            ankle_target = pivot + r_roll @ (ankle0 - pivot)
            ff_cancel = 0.0
        elif arch_deg > 1e-4:
            arch_lift_deg = -0.45 * arch_deg
            pivot = pivot_base + fwd * (-heel_offset_y)
            r_roll = Matrix.Rotation(math.radians(arch_lift_deg), 3, foot_left)
            ankle_target = pivot + r_roll @ (ankle0 - pivot)
            ff_cancel = arch_lift_deg
        else:
            r_roll = Matrix.Identity(3)
            ankle_target = ankle0.copy()
            ff_cancel = 0.0
        solve_leg_ik(
            arm_obj,
            side,
            ankle_target,
            fwd,
            pelvis_world_rot,
            R_roll=r_roll,
            roll_deg=ff_cancel,
            foot_left=foot_left,
            bone_r_world=bone_r_world,
            closed_fem_twist_rad=closed_fem_twist_rad,
            tib_rad=closed_tib_rad,
            plane_normal=n_dir if n is not None else None,
        )
    elif kind == "instep":
        solve_instep_ik(
            arm_obj,
            side,
            leg["ankle"],
            leg["back_dir"],
            pelvis_world_rot,
            plane_normal=n_dir,
            tib_rad=open_tib_rad,
        )
    elif kind == "heel":
        solve_heel_ik(arm_obj, side, leg["ankle"], pelvis_world_rot, tib_rad=open_tib_rad)
    else:
        solve_shin_ik(arm_obj, side, leg["knee"], leg["ankle"], pelvis_world_rot, tib_rad=open_tib_rad)

    if need_blend:
        snap_ik = _snap_bones(arm_obj, bnames)
        _slerp_bones(arm_obj, snap_fk, snap_ik, weight)
def apply_pose(
    arm_obj: bpy.types.Object,
    rig_schema: dict,
    dof_values: dict[str, float],
    pelvis_extra_world: Vector,
    rest_foot_anchor: dict[str, Vector | float],
    ground_contact: str,
    stance_lock: dict[str, dict[str, Vector]] | None = None,
    ik_vals: dict[str, float] | None = None,
    explicit_micro_union: set[str] | None = None,
    fig_obj: bpy.types.Object | None = None,
    quad_lock: dict | None = None,
    pin_anchors: list[dict] | None = None,
    pin_verts: dict[str, list[int]] | None = None,
    span_a_idx: int = 0,
    span_b_idx: int = 0,
    span_w: float = 0.0,
    self_pins_a: dict[str, dict] | None = None,
    self_pins_b: dict[str, dict] | None = None,
    heading_deg: float = 0.0,
) -> None:
    dofs_spec = rig_schema["dofs"]
    micro_vals = dict(dof_values)
    ik_vals = ik_vals or {}
    explicit_micro_union = explicit_micro_union or set()

    if pin_anchors is not None and pin_verts is not None:
        anc_a = pin_anchors[span_a_idx]
        anc_b = pin_anchors[span_b_idx]
        planted_sides = {
            s
            for s in ("L", "R")
            if (anc_a["legs"].get(s, {}).get("kind") == "foot" or anc_b["legs"].get(s, {}).get("kind") == "foot")
        }
    else:
        planted_sides = {
            "both_feet": {"L", "R"},
            "left_foot": {"L"},
            "right_foot": {"R"},
            "none": set(),
        }.get(ground_contact, set())

    # Automatic knee screw-home mechanism (open-chain tibial internal unlock; closed-chain femoral counter-twist)
    screw_cfg = rig_schema.get("biomechanics", {}).get("screw_home", {})
    unlock_range_deg = float(screw_cfg.get("unlock_range_deg", 30.0))
    open_chain_internal_deg = float(screw_cfg.get("open_chain_internal_deg", 8.0))
    closed_chain_femoral_deg = float(screw_cfg.get("closed_chain_femoral_deg", 6.0))

    closed_fem_twist_rad: dict[str, float] = {"L": 0.0, "R": 0.0}
    closed_tib_rad: dict[str, float] = {"L": 0.0, "R": 0.0}
    open_tib_rad: dict[str, float] = {"L": 0.0, "R": 0.0}
    for side in ("L", "R"):
        knee_flex = micro_vals.get(f"knee_flexion_{side}", 0.0)
        w_unlock = smoothstep(knee_flex / max(1e-5, unlock_range_deg))
        if side not in planted_sides:
            tib_name = f"tibial_external_rotation_{side}"
            if tib_name not in explicit_micro_union:
                tib_spec = dofs_spec[tib_name]
                val = micro_vals.get(tib_name, 0.0) - open_chain_internal_deg * w_unlock
                micro_vals[tib_name] = max(tib_spec["min_deg"], min(tib_spec["max_deg"], val))
            open_tib_rad[side] = math.radians(micro_vals.get(tib_name, 0.0))
        else:
            twist_overridden = (
                f"thigh_twist_external_{side}" in explicit_micro_union
                or f"hip_proximal_external_rotation_{side}" in explicit_micro_union
                or f"thigh_twist_external_{side}" in micro_vals
            )
            if not twist_overridden:
                closed_fem_twist_rad[side] = math.radians(closed_chain_femoral_deg * w_unlock)
            if f"tibial_external_rotation_{side}" in explicit_micro_union:
                closed_tib_rad[side] = math.radians(micro_vals.get(f"tibial_external_rotation_{side}", 0.0))

    bone_r_world = _apply_clinical_fk_dofs(arm_obj, dofs_spec, micro_vals, heading_deg, ik_vals, pin_anchors)

    pelvis_pb = arm_obj.pose.bones["pelvis"]
    pelvis_rest = pelvis_pb.bone.matrix_local.to_3x3()
    pelvis_world_rot = bone_r_world.get("pelvis", Matrix.Identity(3))

    if pin_anchors is not None and pin_verts is not None:
        anc_a = pin_anchors[span_a_idx]
        anc_b = pin_anchors[span_b_idx]
        pelvis_pb.location = pelvis_rest.inverted() @ pelvis_extra_world
        bpy.context.view_layer.update()

        sit_min_z: float | None = None
        if anc_a["sit_bones"] or anc_b["sit_bones"]:
            if fig_obj is not None and fig_obj.data.shape_keys:
                apply_pose_space_correctives(arm_obj, fig_obj, micro_vals)
                bpy.context.view_layer.update()
            sit_min_z = _min_z_verts(fig_obj, pin_verts["sit"])

        shift_a = _compute_pin_pelvis_shift(arm_obj, fig_obj, anc_a, pelvis_extra_world, sit_min_z)
        shift_b = _compute_pin_pelvis_shift(arm_obj, fig_obj, anc_b, pelvis_extra_world, sit_min_z)
        world_shift = shift_a.lerp(shift_b, span_w) if span_a_idx != span_b_idx else shift_a
        pelvis_pb.location = pelvis_rest.inverted() @ world_shift
        bpy.context.view_layer.update()

        alpha = smoothstep(span_w)
        seated_sweeps = 0
        shin_release = False
        for side in ("L", "R"):
            la = anc_a["legs"].get(side)
            lb = anc_b["legs"].get(side)
            if la is None and lb is None:
                continue
            if la is not None and lb is not None and la["kind"] == lb["kind"]:
                tgt = {
                    "kind": la["kind"],
                    **{
                        k: la[k].lerp(lb[k], span_w).normalized()
                        if k in ("fwd", "back_dir", "normal")
                        else (la[k] * (1.0 - alpha) + lb[k] * alpha if k == "weight" else (la[k].lerp(lb[k], span_w) if isinstance(la[k], Vector) else la[k]))
                        for k in la
                        if k != "kind"
                    },
                }
                _solve_pin_leg(
                    arm_obj,
                    side,
                    tgt,
                    rig_schema,
                    pelvis_world_rot,
                    micro_vals,
                    ik_vals,
                    bone_r_world,
                    closed_fem_twist_rad[side],
                    closed_tib_rad[side],
                    open_tib_rad[side],
                )
            elif la is not None and lb is not None:
                hip_pos = arm_obj.pose.bones[f"thigh_{side}"].head.copy()
                v_a = la["ankle"] - hip_pos
                v_b = lb["ankle"] - hip_pos
                r_a = math.hypot(v_a.x, v_a.y)
                r_b = math.hypot(v_b.x, v_b.y)
                ang_a = math.atan2(v_a.y, v_a.x)
                ang_b = math.atan2(v_b.y, v_b.x)
                # Follow the authored easing once so the ankle rises with the knee.
                shin = None
                if {la["kind"], lb["kind"]} == {"shin", "heel"}:
                    shin = la if la["kind"] == "shin" else lb
                sweep = span_w if shin else alpha
                r_sw = r_a * (1.0 - sweep) + r_b * sweep
                ang_sw = ang_a + _wrap_pi(ang_b - ang_a) * sweep
                z_sw = la["ankle"].z * (1.0 - sweep) + lb["ankle"].z * sweep + 0.08 * math.sin(math.pi * sweep)
                ank_sw = Vector((hip_pos.x + r_sw * math.cos(ang_sw), hip_pos.y + r_sw * math.sin(ang_sw), z_sw))
                kz_a = la["knee"].z if la["kind"] == "shin" else 0.16
                kz_b = lb["knee"].z if lb["kind"] == "shin" else 0.16
                kmin = max(kz_a * (1.0 - sweep) + kz_b * sweep, 0.16 * math.sin(math.pi * sweep))
                bnames = _leg_bone_names(side)
                snap_fk = _snap_bones(arm_obj, bnames)
                # The FK knee can cross the hip-ankle axis. Steer its pole
                # up and toward the pinned knee, independent of playback order.
                pole = None
                if shin is not None:
                    seated_sweeps += 1
                    weight = 1 - sweep if shin is la else sweep
                    pole = arm_obj.pose.bones[f"thigh_twist_{side}"].tail.lerp(shin["knee"], weight)
                    pole.z += 0.25 * math.sin(math.pi * weight)
                solve_heel_ik(arm_obj, side, ank_sw, pelvis_world_rot, open_tib_rad[side], kmin, pole)
                snap_sw = _snap_bones(arm_obj, bnames)
                if sweep < 0.15:
                    _restore_bones(arm_obj, snap_fk)
                    _solve_pin_leg(
                        arm_obj,
                        side,
                        la,
                        rig_schema,
                        pelvis_world_rot,
                        micro_vals,
                        ik_vals,
                        bone_r_world,
                        closed_fem_twist_rad[side],
                        closed_tib_rad[side],
                        open_tib_rad[side],
                    )
                    snap_a = _snap_bones(arm_obj, bnames)
                    _slerp_bones(arm_obj, snap_a, snap_sw, smoothstep(sweep / 0.15))
                elif sweep > 0.85:
                    _restore_bones(arm_obj, snap_fk)
                    _solve_pin_leg(
                        arm_obj,
                        side,
                        lb,
                        rig_schema,
                        pelvis_world_rot,
                        micro_vals,
                        ik_vals,
                        bone_r_world,
                        closed_fem_twist_rad[side],
                        closed_tib_rad[side],
                        open_tib_rad[side],
                    )
                    snap_b = _snap_bones(arm_obj, bnames)
                    _slerp_bones(arm_obj, snap_sw, snap_b, smoothstep((sweep - 0.85) / 0.15))
            else:
                shin_release |= (la or lb)["kind"] == "shin"
                bnames = _leg_bone_names(side)
                snap_fk = _snap_bones(arm_obj, bnames)
                if la is not None:
                    _solve_pin_leg(
                        arm_obj,
                        side,
                        la,
                        rig_schema,
                        pelvis_world_rot,
                        micro_vals,
                        ik_vals,
                        bone_r_world,
                        closed_fem_twist_rad[side],
                        closed_tib_rad[side],
                        open_tib_rad[side],
                    )
                    snap_a = _snap_bones(arm_obj, bnames)
                    _restore_bones(arm_obj, snap_fk)
                else:
                    snap_a = snap_fk
                if lb is not None:
                    _solve_pin_leg(
                        arm_obj,
                        side,
                        lb,
                        rig_schema,
                        pelvis_world_rot,
                        micro_vals,
                        ik_vals,
                        bone_r_world,
                        closed_fem_twist_rad[side],
                        closed_tib_rad[side],
                        open_tib_rad[side],
                    )
                    snap_b = _snap_bones(arm_obj, bnames)
                else:
                    snap_b = snap_fk
                _slerp_bones(arm_obj, snap_a, snap_b, alpha)

        # Rolling from the sides to the fronts of planted shins changes the
        # skin depth under both joints. Refit heights, keeping the floor XYs.
        if fig_obj and anc_a["seated_shins"] and anc_b["seated_shins"]:
            rise = 1 - ((1 - span_w) * anc_a["sit_bones"] + span_w * anc_b["sit_bones"])
            if rise > 0:
                weight = smoothstep(rise / 0.25)
                knees = {s: leg["knee"].copy() for s, leg in anc_a["legs"].items()}
                ankles = {s: leg["ankle"].copy() for s, leg in anc_a["legs"].items()}
                bones = arm_obj.pose.bones
                # The first fit rotates the legs. Measure the new contact once more.
                for _ in range(2):
                    bpy.context.view_layer.update()
                    apply_pose_space_correctives(arm_obj, fig_obj, micro_vals)
                    bpy.context.view_layer.update()
                    for s in knees:
                        knees[s].z -= weight * _min_z_verts(fig_obj, pin_verts[f"shin_knee_{s}"])
                        distal = pin_verts[f"shin_ankle_{s}"] + pin_verts[f"foot_{s}"]
                        ankles[s].z -= weight * _min_z_verts(fig_obj, distal)
                    world_shift += _shin_rise_shift(
                        knees["L"] - bones["thigh_L"].head, knees["R"] - bones["thigh_R"].head,
                        (bones["shin_L"].head - bones["thigh_L"].head).length,
                    )
                    pelvis_pb.location = pelvis_rest.inverted() @ world_shift
                    bpy.context.view_layer.update()
                    for s in knees:
                        solve_shin_ik(arm_obj, s, knees[s], ankles[s], pelvis_world_rot, open_tib_rad[s])
                bpy.context.view_layer.update()

        # A sweeping leg can change the lowest part of the seated mesh.
        # Ease out at either plant, and solve the arms after settling the seat.
        if (seated_sweeps == 2 or shin_release) and fig_obj and "sit_bones" in anc_a["pins"] & anc_b["pins"]:
            bpy.context.view_layer.update()
            apply_pose_space_correctives(arm_obj, fig_obj, micro_vals)
            bpy.context.view_layer.update()
            weight = smoothstep(min(span_w, 1 - span_w) / (0.15 if seated_sweeps == 2 else 0.05))
            groups = ("sit", "foot_L", "foot_R", "shin_knee_L", "shin_knee_R")
            low = _min_z_verts(fig_obj, [i for group in groups for i in pin_verts[group]])
            # Do not drag a planted shin down while the other one lifts.
            world_shift.z -= weight * (low if seated_sweeps == 2 else min(0.0, low))
            pelvis_pb.location = pelvis_rest.inverted() @ world_shift
            bpy.context.view_layer.update()

        for side, sx in (("L", 1.0), ("R", -1.0)):
            ha = anc_a["hands"].get(side)
            hb = anc_b["hands"].get(side)
            ea = anc_a.get("elbows", {}).get(side)
            eb = anc_b.get("elbows", {}).get(side)
            if ha is None and hb is None and ea is None and eb is None:
                continue

            def _solve_arm_pin_state(h_anc: dict | None, e_anc: dict | None) -> None:
                if h_anc is None and e_anc is None:
                    return
                if (
                    h_anc is not None
                    and e_anc is not None
                    and h_anc.get("glide")
                    and e_anc.get("glide")
                    and h_anc.get("surface") == e_anc.get("surface")
                ):
                    w = min(float(h_anc.get("weight", 1.0)), float(e_anc.get("weight", 1.0)))
                    if w <= 1e-5:
                        return
                    bnames = _arm_bone_names(side)
                    snap_fk_l = _snap_bones(arm_obj, bnames) if w < 1.0 - 1e-5 else None
                    _solve_wall_arm_glide(arm_obj, side, h_anc["origin"], h_anc["normal"])
                    if snap_fk_l is not None:
                        snap_ik_l = _snap_bones(arm_obj, bnames)
                        _slerp_bones(arm_obj, snap_fk_l, snap_ik_l, w)
                    return

                if h_anc is not None:
                    w = float(h_anc.get("weight", 1.0))
                    if w <= 1e-5:
                        return
                    fl_t = bool(h_anc.get("flatten_thumb", True))
                    bnames = _arm_bone_names(side) if fl_t else _arm_bone_names(side)[:5]
                    snap_fk_l = _snap_bones(arm_obj, bnames) if w < 1.0 - 1e-5 else None
                    ua_pb = arm_obj.pose.bones[f"upper_arm_{side}"]
                    fa_pb = arm_obj.pose.bones[f"forearm_{side}"]
                    hand_pb = arm_obj.pose.bones[f"hand_{side}"]
                    sh_pos = ua_pb.head.copy()
                    fk_elbow = fa_pb.head.copy()
                    if h_anc.get("glide"):
                        n_wall = h_anc["normal"].normalized()
                        orig = h_anc["origin"]
                        fk_wr = hand_pb.head.copy()
                        wr_tgt = fk_wr - n_wall * ((fk_wr - orig).dot(n_wall) - 0.022)
                        u = (wr_tgt - sh_pos).normalized() if (wr_tgt - sh_pos).length > 1e-5 else Vector((sx, 0.0, 0.0))
                        pole = (fk_elbow - sh_pos) - u * (fk_elbow - sh_pos).dot(u)
                        if pole.length < 1e-4:
                            pole = Vector((sx * 0.65, 0.70, -0.30)) - u * Vector((sx * 0.65, 0.70, -0.30)).dot(u)
                        m_hand_fk = hand_pb.matrix.to_3x3()
                        fk_palm_facing = (m_hand_fk.col[0] * sx).normalized()
                        p_nrm = -n_wall if fk_palm_facing.dot(n_wall) > 0.0 else n_wall
                        h_fwd = (wr_tgt - fk_elbow).normalized() if (wr_tgt - fk_elbow).length > 1e-5 else Vector((0.0, 0.0, 1.0))
                        solve_arm_ik(arm_obj, side, wr_tgt, h_fwd, pole.normalized(), p_nrm, True)
                    else:
                        pmode = h_anc.get("pole_mode", "floor")
                        wr_tgt = h_anc["wrist"]
                        if pmode == "floor":
                            abd = micro_vals.get(f"shoulder_abduction_{side}", 0.0)
                            flare = max(0.12, math.sin(math.radians(max(0.0, abd - 10.0))))
                            elbow_pole = Vector((sx * flare, 1.0, 0.10)).normalized()
                        else:
                            u = (wr_tgt - sh_pos).normalized() if (wr_tgt - sh_pos).length > 1e-5 else Vector((0.0, 0.0, -1.0))
                            pole_fk = (fk_elbow - sh_pos) - u * (fk_elbow - sh_pos).dot(u)
                            fb = (
                                Vector((sx * 0.55, -0.55, -0.60)).normalized()
                                if pmode == "fk_bar"
                                else Vector((sx * 0.65, 0.70, -0.30)).normalized()
                            )
                            fb_p = fb - u * fb.dot(u)
                            if pole_fk.length >= 0.03:
                                elbow_pole = pole_fk.normalized()
                            elif fb_p.length > 1e-4:
                                elbow_pole = fb_p.normalized()
                            else:
                                elbow_pole = Vector((sx, 0.0, 0.0))
                        solve_arm_ik(
                            arm_obj,
                            side,
                            wr_tgt,
                            h_anc["fwd"],
                            elbow_pole,
                            h_anc.get("normal"),
                            fl_t,
                        )
                    if snap_fk_l is not None:
                        snap_ik_l = _snap_bones(arm_obj, bnames)
                        _slerp_bones(arm_obj, snap_fk_l, snap_ik_l, w)
                    return

                if e_anc is not None:
                    w = float(e_anc.get("weight", 1.0))
                    if w <= 1e-5:
                        return
                    bnames_e = [f"upper_arm_{side}", f"upper_arm_twist_{side}"]
                    snap_fk_l = _snap_bones(arm_obj, bnames_e) if w < 1.0 - 1e-5 else None
                    if e_anc.get("glide"):
                        n_w = e_anc["normal"].normalized()
                        ua_pb = arm_obj.pose.bones[f"upper_arm_{side}"]
                        uat_pb = arm_obj.pose.bones[f"upper_arm_twist_{side}"]
                        fa_pb = arm_obj.pose.bones[f"forearm_{side}"]
                        sh_pos = ua_pb.head.copy()
                        l1 = (uat_pb.bone.tail_local - ua_pb.bone.head_local).length
                        d_sh = max(-(l1 - 0.01), min(l1 - 0.01, (sh_pos - e_anc["origin"]).dot(n_w) - 0.032))
                        c_sh = sh_pos - n_w * d_sh
                        r_c = math.sqrt(max(1e-6, l1 * l1 - d_sh * d_sh))
                        elb_in = (fa_pb.head - c_sh) - n_w * (fa_pb.head - c_sh).dot(n_w)
                        if elb_in.length < 1e-4:
                            elb_in = Vector((sx, 0.0, 0.0)) - n_w * (sx * n_w.x)
                        solve_elbow_ik(arm_obj, side, c_sh + elb_in.normalized() * r_c)
                    else:
                        solve_elbow_ik(arm_obj, side, e_anc["target"])
                    if snap_fk_l is not None:
                        snap_ik_l = _snap_bones(arm_obj, bnames_e)
                        _slerp_bones(arm_obj, snap_fk_l, snap_ik_l, w)

            same_hand_point = (
                ha is not None
                and hb is not None
                and ea is None
                and eb is None
                and not ha.get("glide")
                and not hb.get("glide")
                and ha.get("surface", "floor") == hb.get("surface", "floor")
                and ha.get("contact", "palm") == hb.get("contact", "palm")
                and float(ha.get("weight", 1.0)) >= 1.0 - 1e-5
                and float(hb.get("weight", 1.0)) >= 1.0 - 1e-5
            )
            both_wall_glide = (
                ha is not None
                and hb is not None
                and ea is not None
                and eb is not None
                and ha.get("glide")
                and hb.get("glide")
                and ea.get("glide")
                and eb.get("glide")
                and ha.get("surface") == hb.get("surface")
                and ea.get("surface") == eb.get("surface")
                and ha.get("surface") == ea.get("surface")
            )
            if same_hand_point:
                nrm_ab = (
                    ha["normal"].lerp(hb["normal"], span_w).normalized()
                    if "normal" in ha and "normal" in hb
                    else ha.get("normal")
                )
                merged_h = {
                    **ha,
                    "wrist": ha["wrist"].lerp(hb["wrist"], span_w),
                    "fwd": ha["fwd"].lerp(hb["fwd"], span_w).normalized(),
                    **({"normal": nrm_ab} if nrm_ab is not None else {}),
                }
                _solve_arm_pin_state(merged_h, None)
            elif both_wall_glide:
                w_avg = (
                    min(float(ha.get("weight", 1.0)), float(ea.get("weight", 1.0))) * (1.0 - alpha)
                    + min(float(hb.get("weight", 1.0)), float(eb.get("weight", 1.0))) * alpha
                )
                merged_orig = ha["origin"].lerp(hb["origin"], span_w)
                merged_nrm = ha["normal"].lerp(hb["normal"], span_w).normalized()
                _solve_arm_pin_state(
                    {**ha, "origin": merged_orig, "normal": merged_nrm, "weight": w_avg},
                    {**ea, "origin": merged_orig, "normal": merged_nrm, "weight": w_avg},
                )
            else:
                bnames = _arm_bone_names(side)
                snap_fk = _snap_bones(arm_obj, bnames)
                _solve_arm_pin_state(ha, ea)
                snap_a = _snap_bones(arm_obj, bnames)
                _restore_bones(arm_obj, snap_fk)
                _solve_arm_pin_state(hb, eb)
                snap_b = _snap_bones(arm_obj, bnames)
                _slerp_bones(arm_obj, snap_a, snap_b, alpha)

        bpy.context.view_layer.update()
        apply_patellar_glide(arm_obj, rig_schema, micro_vals)
        if self_pins_a or self_pins_b:
            bpy.context.view_layer.update()
            apply_self_pins(arm_obj, self_pins_a or {}, self_pins_b or {}, span_w)
            bpy.context.view_layer.update()
        return

    # Ground contact stabilization: anchor planted foot/feet to rest-pose floor contact
    world_shift = pelvis_extra_world.copy()

    if planted_sides:
        bpy.context.view_layer.update()
        cur_points: list[Vector] = []
        rest_points: list[Vector] = []
        for side in sorted(planted_sides):
            hf_pb = arm_obj.pose.bones[f"hindfoot_{side}"]
            cur_points.append((hf_pb.head + hf_pb.tail) * 0.5)
            rest_points.append(rest_foot_anchor[f"hindfoot_{side}"])

        avg_cur = sum(cur_points, Vector((0.0, 0.0, 0.0))) / len(cur_points)
        avg_rest = sum(rest_points, Vector((0.0, 0.0, 0.0))) / len(rest_points)

        if stance_lock:
            min_cur_z = min(arm_obj.pose.bones[f"hindfoot_{side}"].head.z for side in planted_sides)
            min_rest_z = min(float(rest_foot_anchor[f"hindfoot_{side}_ankle_z"]) for side in planted_sides)
        else:
            min_cur_z = min(
                min(arm_obj.pose.bones[f"{seg}_{side}"].head.z, arm_obj.pose.bones[f"{seg}_{side}"].tail.z)
                for side in planted_sides
                for seg in ("hindfoot", "midfoot", "forefoot", "toe_1_02")
            )
            min_rest_z = min(float(rest_foot_anchor[f"hindfoot_{side}_min_z"]) for side in planted_sides)

        world_shift.x += avg_rest.x - avg_cur.x
        world_shift.y += avg_rest.y - avg_cur.y
        world_shift.z += min_rest_z - min_cur_z

    # Foot-roll target computation + pelvis lift for heel rises / heel rockers / arch dome
    targets: dict[str, dict[str, object]] = {}
    if stance_lock and planted_sides:
        fcg = rig_schema.get("biomechanics", {}).get("foot_contact_geometry", {})
        heel_offset_y = float(fcg.get("heel_offset_y", 0.053))
        ball_offset_y = float(fcg.get("ball_offset_y", -0.127))
        sole_z = float(fcg.get("sole_z", 0.0))

        for side in sorted(planted_sides):
            if side not in stance_lock:
                continue
            roll_deg = float(ik_vals.get(f"foot_roll_{side}", 0.0))
            arch_deg = max(0.0, float(micro_vals.get(f"midfoot_arch_flexion_{side}", 0.0)))
            ankle0 = stance_lock[side]["ankle"]
            fwd = stance_lock[side]["fwd"]
            foot_left = Vector((0.0, 0.0, 1.0)).cross(fwd).normalized()

            if roll_deg > 1e-4:
                pivot = Vector((ankle0.x, ankle0.y, sole_z)) + fwd * (-ball_offset_y)
                r_roll = Matrix.Rotation(math.radians(roll_deg), 3, foot_left)
                ankle_target = pivot + r_roll @ (ankle0 - pivot)
                forefoot_cancel_deg = roll_deg
            elif roll_deg < -1e-4:
                pivot = Vector((ankle0.x, ankle0.y, sole_z)) + fwd * (-heel_offset_y)
                r_roll = Matrix.Rotation(math.radians(roll_deg), 3, foot_left)
                ankle_target = pivot + r_roll @ (ankle0 - pivot)
                forefoot_cancel_deg = 0.0
            elif arch_deg > 1e-4:
                # Short-foot arch doming: tilt hindfoot slightly up around heel so Chopart domes while ball stays on Z=0
                arch_lift_deg = -0.45 * arch_deg
                pivot = Vector((ankle0.x, ankle0.y, sole_z)) + fwd * (-heel_offset_y)
                r_roll = Matrix.Rotation(math.radians(arch_lift_deg), 3, foot_left)
                ankle_target = pivot + r_roll @ (ankle0 - pivot)
                forefoot_cancel_deg = arch_lift_deg
            else:
                r_roll = Matrix.Identity(3)
                ankle_target = ankle0.copy()
                forefoot_cancel_deg = 0.0

            targets[side] = {
                "ankle_target": ankle_target,
                "R_roll": r_roll,
                "roll_deg": forefoot_cancel_deg,
                "foot_left": foot_left,
            }

        roll_dzs = [
            targets[side]["ankle_target"].z - stance_lock[side]["ankle"].z
            for side in planted_sides
            if side in targets
        ]
        if roll_dzs and min(roll_dzs) > 0.0:
            world_shift.z += min(roll_dzs)

    pelvis_pb.location = pelvis_rest.inverted() @ world_shift

    # Analytical 2-bone IK foot lock so planted feet never slide medially/laterally
    if stance_lock and targets:
        bpy.context.view_layer.update()
        pelvis_world_rot = bone_r_world.get("pelvis", Matrix.Identity(3))
        for side in sorted(targets.keys()):
            tgt = targets[side]
            solve_leg_ik(
                arm_obj,
                side,
                tgt["ankle_target"],
                stance_lock[side]["fwd"],
                pelvis_world_rot,
                R_roll=tgt["R_roll"],
                roll_deg=tgt["roll_deg"],
                foot_left=tgt["foot_left"],
                bone_r_world=bone_r_world,
                closed_fem_twist_rad=closed_fem_twist_rad[side],
                tib_rad=closed_tib_rad[side],
            )

    if ground_contact == "hands_and_feet" and quad_lock is not None:
        bpy.context.view_layer.update()
        ff_mid = (arm_obj.pose.bones["forefoot_L"].head + arm_obj.pose.bones["forefoot_R"].head) * 0.5
        world_shift = (quad_lock["forefoot_mid"] - ff_mid) + pelvis_extra_world
        pelvis_pb.location = pelvis_rest.inverted() @ world_shift
        bpy.context.view_layer.update()
        keep_toes_flat(arm_obj, "L")
        keep_toes_flat(arm_obj, "R")
        for side, sx in (("L", 1.0), ("R", -1.0)):
            abd = micro_vals.get(f"shoulder_abduction_{side}", 0.0)
            flare = max(0.12, math.sin(math.radians(max(0.0, abd - 10.0))))
            elbow_pole = Vector((sx * flare, 1.0, 0.10)).normalized()
            solve_arm_ik(
                arm_obj,
                side,
                quad_lock["hands"][side]["wrist"],
                quad_lock["hands"][side]["fwd"],
                elbow_pole,
                quad_lock["hands"][side]["normal"],
            )

    bpy.context.view_layer.update()
    apply_patellar_glide(arm_obj, rig_schema, micro_vals)

    if ground_contact == "floor" and fig_obj is not None:
        # Hip and knee correctives change the support surface in seated and
        # supine poses. Measure the mesh that the player will actually show.
        apply_pose_space_correctives(arm_obj, fig_obj, micro_vals)
        bpy.context.view_layer.update()
        deps = bpy.context.evaluated_depsgraph_get()
        ev_mesh = fig_obj.evaluated_get(deps).to_mesh()
        try:
            min_z = min((fig_obj.matrix_world @ v.co).z for v in ev_mesh.vertices)
        finally:
            fig_obj.evaluated_get(deps).to_mesh_clear()
        world_shift.z -= min_z
        pelvis_pb.location = pelvis_rest.inverted() @ world_shift
        bpy.context.view_layer.update()

    if self_pins_a or self_pins_b:
        bpy.context.view_layer.update()
        apply_self_pins(arm_obj, self_pins_a or {}, self_pins_b or {}, span_w)
        bpy.context.view_layer.update()


def compute_rest_foot_anchors(arm_obj: bpy.types.Object) -> dict[str, Vector | float]:
    anchors: dict[str, Vector | float] = {}
    for side in ("L", "R"):
        hf = arm_obj.data.bones[f"hindfoot_{side}"]
        mf = arm_obj.data.bones[f"midfoot_{side}"]
        ff = arm_obj.data.bones[f"forefoot_{side}"]
        toe12 = arm_obj.data.bones[f"toe_1_02_{side}"]
        anchors[f"hindfoot_{side}"] = (hf.head_local + hf.tail_local) * 0.5
        anchors[f"hindfoot_{side}_ankle_z"] = hf.head_local.z
        anchors[f"hindfoot_{side}_min_z"] = min(min(b.head_local.z, b.tail_local.z) for b in (hf, mf, ff, toe12))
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

    # Fresh action for this clip (plus matching morph action merged in ACTIVE_ACTIONS glTF export)
    action = bpy.data.actions.new(name=motion_id)
    arm_obj.animation_data_create()
    arm_obj.animation_data.action = action

    fig_obj = bpy.data.objects.get("AnatomyFigure")
    kfs = motion["keyframes"]
    used_shapes = set()
    for index, kf in enumerate(kfs):
        weights = kf.get("shape_weights", {})
        errors = validate_shape_weights(weights, rig_schema, f"{motion_id} keyframe[{index}]")
        if errors:
            raise ValueError("; ".join(errors))
        used_shapes.update(name for name, value in weights.items() if value > 0)
    # Each clip opens a fresh base file. Prune only its unused authored targets.
    keys = fig_obj.data.shape_keys.key_blocks
    for name in rig_schema.get("shape_weights", {}):
        if name in used_shapes and name not in keys:
            raise ValueError(f"Missing shape {name}, rebuild the base rig")
        if name not in used_shapes and name in keys:
            fig_obj.shape_key_remove(keys[name])
    reset_shapes(fig_obj, kfs[0].get("shape_weights", {}))
    if fig_obj and fig_obj.data.shape_keys:
        fig_obj.data.shape_keys.animation_data_create()
        fig_obj.data.shape_keys.animation_data.action = bpy.data.actions.new(name=f"{motion_id}_morph")

    rest_anchors = compute_rest_foot_anchors(arm_obj)
    pin_verts = _build_pin_vertex_buckets(fig_obj)
    pin_anchors = capture_pin_keyframes(arm_obj, fig_obj, motion, rig_schema, pin_verts)
    self_pin_kfs = [_resolve_kf_self_pins(motion, i) for i in range(len(motion["keyframes"]))]

    # Capture planted stance foot (or hands+forefeet quad) anchors from t=0
    stance_lock: dict[str, dict[str, Vector]] | None = None
    quad_lock: dict | None = None
    if pin_anchors is None and ground_contact not in ("none", "floor", "hands_and_feet"):
        dof0, ik0, exp0, poff0, heading0, _, _, _ = sample_motion_at(motion, rig_schema, 0.0)
        apply_pose(
            arm_obj,
            rig_schema,
            dof0,
            poff0,
            rest_anchors,
            ground_contact,
            stance_lock=None,
            ik_vals=ik0,
            explicit_micro_union=exp0,
            heading_deg=heading0,
            fig_obj=fig_obj,
        )
        bpy.context.view_layer.update()
        stance_lock = {}
        for side in ("L", "R"):
            hf = arm_obj.pose.bones[f"hindfoot_{side}"]
            ff = arm_obj.pose.bones[f"forefoot_{side}"]
            fwd = Vector((ff.tail.x - hf.head.x, ff.tail.y - hf.head.y, 0.0))
            if fwd.length < 1e-5:
                fwd = Vector((0.0, -1.0, 0.0))
            else:
                fwd.normalize()
            rest_ankle_z = arm_obj.data.bones[f"hindfoot_{side}"].head_local.z
            stance_lock[side] = {
                "ankle": Vector((hf.head.x, hf.head.y, rest_ankle_z)),
                "fwd": fwd,
            }
    elif pin_anchors is None and ground_contact == "hands_and_feet" and fig_obj is not None:
        dof0, ik0, exp0, poff0, heading0, _, _, _ = sample_motion_at(motion, rig_schema, 0.0)
        apply_pose(
            arm_obj,
            rig_schema,
            dof0,
            poff0,
            rest_anchors,
            "none",
            stance_lock=None,
            ik_vals=ik0,
            explicit_micro_union=exp0,
            heading_deg=heading0,
            fig_obj=fig_obj,
        )
        bpy.context.view_layer.update()
        pelvis_pb = arm_obj.pose.bones["pelvis"]
        pelvis_rest = pelvis_pb.bone.matrix_local.to_3x3()
        ff_mid0 = (arm_obj.pose.bones["forefoot_L"].head + arm_obj.pose.bones["forefoot_R"].head) * 0.5
        hd_mid0 = (arm_obj.pose.bones["hand_L"].head + arm_obj.pose.bones["hand_R"].head) * 0.5
        y_center = (ff_mid0.y + hd_mid0.y) * 0.5
        init_ff_mid = Vector((0.0, ff_mid0.y - y_center, 0.029))
        pelvis_pb.location = pelvis_rest.inverted() @ (init_ff_mid - ff_mid0 + poff0)
        bpy.context.view_layer.update()
        keep_toes_flat(arm_obj, "L")
        keep_toes_flat(arm_obj, "R")
        bpy.context.view_layer.update()

        min_foot_z = _group_min_z(fig_obj, ("forefoot_", "toe_"))
        forefoot_target = Vector((init_ff_mid.x, init_ff_mid.y, init_ff_mid.z - min_foot_z))
        pelvis_pb.location = pelvis_rest.inverted() @ (forefoot_target - ff_mid0 + poff0)
        bpy.context.view_layer.update()

        hand_xy: dict[str, tuple[float, float, Vector, Vector]] = {}
        for side, sx in (("L", 1.0), ("R", -1.0)):
            h_pt = arm_obj.pose.bones[f"hand_{side}"].head.copy()
            fwd, normal = _floor_hand_axes(rig_schema, kfs[0], side)
            hand_xy[side] = (h_pt.x, h_pt.y, fwd, normal)
            solve_arm_ik(
                arm_obj,
                side,
                Vector((h_pt.x, h_pt.y, 0.032)),
                fwd,
                Vector((sx * 0.12, 1.0, 0.10)).normalized(),
                normal,
            )
        bpy.context.view_layer.update()

        hand_targets: dict[str, dict[str, Vector]] = {}
        hand_prefixes = ("hand_", "palm_", "thumb_", "index_", "middle_", "ring_", "pinky_")
        for side in ("L", "R"):
            hx, hy, fwd, normal = hand_xy[side]
            min_hand_z = _group_min_z(fig_obj, hand_prefixes, side_suffix=side)
            hand_targets[side] = {
                "wrist": Vector((hx, hy, 0.032 - min_hand_z)),
                "fwd": fwd,
                "normal": normal,
            }
        quad_lock = {"forefoot_mid": forefoot_target, "hands": hand_targets}

    for frame in range(total_frames + 1):
        t = (frame / total_frames) * duration_s
        scene.frame_set(frame)
        dof_vals, ik_vals, exp_union, pelvis_off, heading, a_idx, b_idx, span_w = sample_motion_at(motion, rig_schema, t)
        a = kfs[a_idx].get("shape_weights", {})
        b = kfs[b_idx].get("shape_weights", {})
        reset_shapes(fig_obj, {
            name: a.get(name, 0.0) * (1.0 - span_w) + b.get(name, 0.0) * span_w
            for name in used_shapes
        })
        apply_pose(
            arm_obj,
            rig_schema,
            dof_vals,
            pelvis_off,
            rest_anchors,
            ground_contact,
            stance_lock=stance_lock,
            ik_vals=ik_vals,
            explicit_micro_union=exp_union,
            heading_deg=heading,
            fig_obj=fig_obj,
            quad_lock=quad_lock,
            pin_anchors=pin_anchors,
            pin_verts=pin_verts if pin_anchors is not None else None,
            span_a_idx=a_idx,
            span_b_idx=b_idx,
            span_w=span_w,
            self_pins_a=self_pin_kfs[a_idx],
            self_pins_b=self_pin_kfs[b_idx],
        )
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)
            if pb.name in ("pelvis", "patella_L", "patella_R"):
                pb.keyframe_insert(data_path="location", frame=frame)
        if fig_obj and fig_obj.data.shape_keys:
            apply_pose_space_correctives(arm_obj, fig_obj, dof_vals)
            for kb in fig_obj.data.shape_keys.key_blocks:
                if kb.name != "Basis":
                    kb.keyframe_insert(data_path="value", frame=frame)

    glb_path = out_dir / f"{motion_id}.glb"
    # Viewer builds hard link this file. Replace it so they keep the clip they were built with.
    glb_path.unlink(missing_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_skins=True,
        export_morph=True,
        export_morph_normal=True,
        export_morph_animation=True,
        export_animations=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_bake_animation=True,
    )
    print(f"Compiled {motion_id} ({total_frames + 1} frames @ {fps}fps) -> {glb_path}")

    return build_runtime_manifest_entry(motion)


def main() -> None:
    args = parse_args()
    rig_path = Path(args.rig).resolve()
    schema_path = Path(args.schema).resolve()
    motions_dir = Path(args.motions_dir).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    rig_schema = json.loads(schema_path.read_text(encoding="utf-8"))
    manifest_path = out_dir / "manifest.json"

    if args.only is not None:
        if not re.fullmatch(r"[a-z0-9-]+", args.only):
            sys.stderr.write(f"Invalid --only motion id: {args.only!r}\n")
            sys.exit(1)
        target_file = motions_dir / f"{args.only}.json"
        if not target_file.is_file():
            sys.stderr.write(f"Missing motion file: {target_file}\n")
            sys.exit(1)
        entry = compile_single_motion(rig_path, rig_schema, target_file, out_dir)
        by_id: dict[str, dict] = {}
        if manifest_path.is_file():
            try:
                existing = json.loads(manifest_path.read_text(encoding="utf-8"))
                for item in existing.get("motions", []):
                    if isinstance(item, dict) and isinstance(item.get("id"), str):
                        by_id[item["id"]] = slim_existing_manifest_entry(item)
            except json.JSONDecodeError:
                by_id = {}
        by_id[entry["id"]] = entry
        entries = [by_id[k] for k in sorted(by_id.keys())]
    else:
        motion_files = sorted(motions_dir.glob("*.json"))
        entries = [compile_single_motion(rig_path, rig_schema, mf, out_dir) for mf in motion_files]

    manifest = build_runtime_manifest(rig_schema, entries)
    tmp_manifest = manifest_path.with_suffix(".json.tmp")
    tmp_manifest.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp_manifest, manifest_path)
    if args.only is not None:
        print(f"Updated manifest ({len(entries)} motions, compiled {args.only}) -> {manifest_path}")
    else:
        print(f"Wrote manifest ({len(entries)} motions) -> {manifest_path}")


if __name__ == "__main__":
    main()
