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


def sample_motion_at(
    motion: dict,
    rig_schema: dict,
    t: float,
) -> tuple[dict[str, float], dict[str, float], set[str], Vector, int, int, float]:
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

    micro_a, ik_a, exp_a = expand_keyframe_dofs(a.get("dofs", {}), rig_schema)
    micro_b, ik_b, exp_b = expand_keyframe_dofs(b.get("dofs", {}), rig_schema)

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
    return micro_vals, ik_vals, exp_a | exp_b, pelvis_off, a_idx, b_idx, w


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
) -> None:
    """Analytical 2-bone leg IK locking ankle/foot-roll while splitting thigh twist and preserving forefoot contact."""
    R_roll = R_roll if R_roll is not None else Matrix.Identity(3)
    foot_left = foot_left if foot_left is not None else Vector((0.0, 0.0, 1.0)).cross(foot_fwd).normalized()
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
    r_yaw = orthonormal_world_delta(Vector((0.0, 0.0, -1.0)), foot_fwd)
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
    hand_prefixes = ("hand_", "thumb_", "index_", "middle_", "ring_", "pinky_")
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

    pole_raw = fk_knee_pos - hip_pos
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
        w_elev = smoothstep((max(flex, abd) - 55.0) / 115.0)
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
    if pole_fk.length >= 0.04:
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
    pin_sets = [_resolve_kf_pins(motion, i) for i in range(len(kfs))]
    if not any(pin_sets):
        return None

    dofs_spec = rig_schema["dofs"]
    pelvis_pb = arm_obj.pose.bones["pelvis"]
    pelvis_rest = pelvis_pb.bone.matrix_local.to_3x3()
    anchors_list: list[dict] = []

    for k_idx, kf in enumerate(kfs):
        if fig_obj is not None and fig_obj.data.shape_keys:
            for kb in fig_obj.data.shape_keys.key_blocks:
                if kb.name != "Basis":
                    kb.value = 0.0
        pins = pin_sets[k_idx]
        micro_vals, _ik_vals, exp_union = expand_keyframe_dofs(kf.get("dofs", {}), rig_schema)
        _apply_coupled_rhythms(micro_vals, set(micro_vals.keys()), rig_schema)
        screw_cfg = rig_schema.get("biomechanics", {}).get("screw_home", {})
        unlock_range_deg = float(screw_cfg.get("unlock_range_deg", 30.0))
        open_chain_internal_deg = float(screw_cfg.get("open_chain_internal_deg", 8.0))
        open_tib_rad: dict[str, float] = {"L": 0.0, "R": 0.0}
        leg_kinds = {s: _parse_leg_pin(pins, s) for s in ("L", "R")}
        for side in ("L", "R"):
            if leg_kinds[side] != "foot":
                tib_name = f"tibial_external_rotation_{side}"
                if tib_name not in exp_union:
                    w_unlock = smoothstep(micro_vals.get(f"knee_flexion_{side}", 0.0) / max(1e-5, unlock_range_deg))
                    tib_spec = dofs_spec[tib_name]
                    val = micro_vals.get(tib_name, 0.0) - open_chain_internal_deg * w_unlock
                    micro_vals[tib_name] = max(tib_spec["min_deg"], min(tib_spec["max_deg"], val))
                open_tib_rad[side] = math.radians(micro_vals.get(tib_name, 0.0))
        bone_r_world = _apply_clinical_fk_dofs(arm_obj, dofs_spec, micro_vals)
        pelvis_world_rot = bone_r_world.get("pelvis", Matrix.Identity(3))

        poff = Vector(kf.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
        pelvis_pb.location = pelvis_rest.inverted() @ poff
        bpy.context.view_layer.update()

        sit_bones = "sit_bones" in pins
        prev = anchors_list[k_idx - 1] if k_idx > 0 else None

        if sit_bones:
            if fig_obj is not None and fig_obj.data.shape_keys:
                apply_pose_space_correctives(arm_obj, fig_obj, micro_vals)
                bpy.context.view_layer.update()
            sit_min_z = _min_z_verts(fig_obj, pin_verts["sit"])
            poff.z -= sit_min_z
            pelvis_pb.location = pelvis_rest.inverted() @ poff
            bpy.context.view_layer.update()
        else:
            prev_deltas: list[Vector] = []
            new_zs: list[float] = []
            for side in ("L", "R"):
                kind = leg_kinds[side]
                if kind is None:
                    continue
                prev_leg = prev["legs"].get(side) if prev else None
                if prev_leg and prev_leg["kind"] == kind:
                    if kind == "shin":
                        cur = arm_obj.pose.bones[f"shin_{side}"].head
                        prev_deltas.append(prev_leg["knee"] - cur)
                    else:
                        cur = arm_obj.pose.bones[f"hindfoot_{side}"].head
                        prev_deltas.append(prev_leg["ankle"] - cur)
                else:
                    if kind == "foot":
                        rest_ank_z = arm_obj.data.bones[f"hindfoot_{side}"].head_local.z
                        new_zs.append(rest_ank_z - arm_obj.pose.bones[f"hindfoot_{side}"].head.z)
                    elif kind == "heel":
                        new_zs.append(-_min_z_verts(fig_obj, pin_verts[f"heel_{side}"]))
                    else:
                        kz = _min_z_verts(fig_obj, pin_verts[f"shin_knee_{side}"])
                        az = _min_z_verts(fig_obj, pin_verts[f"shin_ankle_{side}"])
                        new_zs.append(-min(kz, az))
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
            kind = leg_kinds[side]
            if kind is None:
                continue
            prev_leg = prev["legs"].get(side) if prev else None
            if prev_leg and prev_leg["kind"] == kind:
                legs[side] = {k: (v.copy() if isinstance(v, Vector) else v) for k, v in prev_leg.items()}
                continue
            if kind == "foot":
                hf = arm_obj.pose.bones[f"hindfoot_{side}"]
                ff = arm_obj.pose.bones[f"forefoot_{side}"]
                fwd = Vector((ff.tail.x - hf.head.x, ff.tail.y - hf.head.y, 0.0))
                fwd = fwd.normalized() if fwd.length >= 1e-5 else Vector((0.0, -1.0, 0.0))
                rest_ank_z = arm_obj.data.bones[f"hindfoot_{side}"].head_local.z
                legs[side] = {
                    "kind": "foot",
                    "ankle": Vector((hf.head.x, hf.head.y, rest_ank_z)),
                    "fwd": fwd,
                }
            elif kind == "heel":
                hf = arm_obj.pose.bones[f"hindfoot_{side}"]
                h_min = _min_z_verts(fig_obj, pin_verts[f"heel_{side}"])
                legs[side] = {
                    "kind": "heel",
                    "ankle": Vector((hf.head.x, hf.head.y, max(0.035, hf.head.z - h_min))),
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
                k_thick = max(0.035, 0.055 - k_min)
                a_thick = max(0.035, 0.050 - a_min)
                _restore_bones(arm_obj, snap_fk)
                bpy.context.view_layer.update()

                dz_fem = max(-(l1 - 0.002), min(l1 - 0.002, k_thick - hip_pos.z))
                r_fem_xy = math.sqrt(max(0.0, l1 * l1 - dz_fem * dz_fem))
                knee_anchor = Vector((hip_pos.x + k_xy.x * r_fem_xy, hip_pos.y + k_xy.y * r_fem_xy, hip_pos.z + dz_fem))

                dz_shin = max(-(l2 - 0.002), min(l2 - 0.002, a_thick - knee_anchor.z))
                r_shin_xy = math.sqrt(max(0.0, l2 * l2 - dz_shin * dz_shin))
                ankle_anchor = Vector(
                    (knee_anchor.x + s_xy.x * r_shin_xy, knee_anchor.y + s_xy.y * r_shin_xy, knee_anchor.z + dz_shin)
                )
                legs[side] = {"kind": "shin", "knee": knee_anchor, "ankle": ankle_anchor}

        hands: dict[str, dict] = {}
        for side, sx in (("L", 1.0), ("R", -1.0)):
            if f"hand_{side}" not in pins:
                continue
            prev_hand = prev["hands"].get(side) if prev else None
            if prev_hand:
                hands[side] = {k: (v.copy() if isinstance(v, Vector) else v) for k, v in prev_hand.items()}
                continue
            h_pt = arm_obj.pose.bones[f"hand_{side}"].head.copy()
            fwd = Vector((sx * 0.08, -0.997, 0.0)).normalized()
            solve_arm_ik(arm_obj, side, Vector((h_pt.x, h_pt.y, 0.032)), fwd, Vector((sx * 0.12, 1.0, 0.10)).normalized())
            bpy.context.view_layer.update()
            min_hand_z = _min_z_verts(fig_obj, pin_verts[f"hand_{side}"])
            hands[side] = {
                "wrist": Vector((h_pt.x, h_pt.y, 0.032 - min_hand_z)),
                "fwd": fwd,
            }

        anchors_list.append({"pins": pins, "sit_bones": sit_bones, "legs": legs, "hands": hands})
    return anchors_list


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
            shift.z -= sit_min_z
        return shift

    legs = anchor["legs"]
    if legs:
        cur_pts: list[Vector] = []
        tgt_pts: list[Vector] = []
        for side in sorted(legs.keys()):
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
        for side in sorted(legs.keys()):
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
    if hands:
        cur_pts = [arm_obj.pose.bones[f"hand_{s}"].head.copy() for s in sorted(hands.keys())]
        tgt_pts = [hands[s]["wrist"] for s in sorted(hands.keys())]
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
    kind = leg["kind"]
    if kind == "foot":
        fcg = rig_schema.get("biomechanics", {}).get("foot_contact_geometry", {})
        heel_offset_y = float(fcg.get("heel_offset_y", 0.053))
        ball_offset_y = float(fcg.get("ball_offset_y", -0.127))
        sole_z = float(fcg.get("sole_z", 0.0))
        ankle0 = leg["ankle"]
        fwd = leg["fwd"]
        foot_left = Vector((0.0, 0.0, 1.0)).cross(fwd).normalized()
        roll_deg = float(ik_vals.get(f"foot_roll_{side}", 0.0))
        arch_deg = max(0.0, float(micro_vals.get(f"midfoot_arch_flexion_{side}", 0.0)))
        if roll_deg > 1e-4:
            pivot = Vector((ankle0.x, ankle0.y, sole_z)) + fwd * (-ball_offset_y)
            r_roll = Matrix.Rotation(math.radians(roll_deg), 3, foot_left)
            ankle_target = pivot + r_roll @ (ankle0 - pivot)
            ff_cancel = roll_deg
        elif roll_deg < -1e-4:
            pivot = Vector((ankle0.x, ankle0.y, sole_z)) + fwd * (-heel_offset_y)
            r_roll = Matrix.Rotation(math.radians(roll_deg), 3, foot_left)
            ankle_target = pivot + r_roll @ (ankle0 - pivot)
            ff_cancel = 0.0
        elif arch_deg > 1e-4:
            arch_lift_deg = -0.45 * arch_deg
            pivot = Vector((ankle0.x, ankle0.y, sole_z)) + fwd * (-heel_offset_y)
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
        )
    elif kind == "heel":
        solve_heel_ik(arm_obj, side, leg["ankle"], pelvis_world_rot, tib_rad=open_tib_rad)
    else:
        solve_shin_ik(arm_obj, side, leg["knee"], leg["ankle"], pelvis_world_rot, tib_rad=open_tib_rad)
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

    bone_r_world = _apply_clinical_fk_dofs(arm_obj, dofs_spec, micro_vals)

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
        for side in ("L", "R"):
            la = anc_a["legs"].get(side)
            lb = anc_b["legs"].get(side)
            if la is None and lb is None:
                continue
            if la is not None and lb is not None and la["kind"] == lb["kind"]:
                tgt = {
                    "kind": la["kind"],
                    **{
                        k: la[k].lerp(lb[k], span_w).normalized() if k == "fwd" else la[k].lerp(lb[k], span_w)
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
                r_sw = r_a * (1.0 - alpha) + r_b * alpha
                ang_sw = ang_a + _wrap_pi(ang_b - ang_a) * alpha
                z_sw = la["ankle"].z * (1.0 - alpha) + lb["ankle"].z * alpha + 0.08 * math.sin(math.pi * alpha)
                ank_sw = Vector((hip_pos.x + r_sw * math.cos(ang_sw), hip_pos.y + r_sw * math.sin(ang_sw), z_sw))
                kz_a = la["knee"].z if la["kind"] == "shin" else 0.16
                kz_b = lb["knee"].z if lb["kind"] == "shin" else 0.16
                kmin = max(kz_a * (1.0 - alpha) + kz_b * alpha, 0.16 * math.sin(math.pi * alpha))
                bnames = _leg_bone_names(side)
                snap_fk = _snap_bones(arm_obj, bnames)
                solve_heel_ik(arm_obj, side, ank_sw, pelvis_world_rot, tib_rad=open_tib_rad[side], knee_min_z=kmin)
                snap_sw = _snap_bones(arm_obj, bnames)
                if alpha < 0.15:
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
                    _slerp_bones(arm_obj, snap_a, snap_sw, smoothstep(alpha / 0.15))
                elif alpha > 0.85:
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
                    _slerp_bones(arm_obj, snap_sw, snap_b, smoothstep((alpha - 0.85) / 0.15))
            else:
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

        for side, sx in (("L", 1.0), ("R", -1.0)):
            ha = anc_a["hands"].get(side)
            hb = anc_b["hands"].get(side)
            if ha is None and hb is None:
                continue
            abd = micro_vals.get(f"shoulder_abduction_{side}", 0.0)
            flare = max(0.12, math.sin(math.radians(max(0.0, abd - 10.0))))
            elbow_pole = Vector((sx * flare, 1.0, 0.10)).normalized()
            if ha is not None and hb is not None:
                wrist = ha["wrist"].lerp(hb["wrist"], span_w)
                fwd = ha["fwd"].lerp(hb["fwd"], span_w).normalized()
                solve_arm_ik(arm_obj, side, wrist, fwd, elbow_pole)
            else:
                bnames = _arm_bone_names(side)
                snap_fk = _snap_bones(arm_obj, bnames)
                if ha is not None:
                    solve_arm_ik(arm_obj, side, ha["wrist"], ha["fwd"], elbow_pole)
                    snap_a = _snap_bones(arm_obj, bnames)
                    _restore_bones(arm_obj, snap_fk)
                else:
                    snap_a = snap_fk
                if hb is not None:
                    solve_arm_ik(arm_obj, side, hb["wrist"], hb["fwd"], elbow_pole)
                    snap_b = _snap_bones(arm_obj, bnames)
                else:
                    snap_b = snap_fk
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
            )

    bpy.context.view_layer.update()
    apply_patellar_glide(arm_obj, rig_schema, micro_vals)

    if ground_contact == "floor" and fig_obj is not None:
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
        dof0, ik0, exp0, poff0, _, _, _ = sample_motion_at(motion, rig_schema, 0.0)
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
        dof0, ik0, exp0, poff0, _, _, _ = sample_motion_at(motion, rig_schema, 0.0)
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

        hand_xy: dict[str, tuple[float, float, Vector]] = {}
        for side, sx in (("L", 1.0), ("R", -1.0)):
            h_pt = arm_obj.pose.bones[f"hand_{side}"].head.copy()
            fwd = Vector((sx * 0.08, -0.997, 0.0)).normalized()
            hand_xy[side] = (h_pt.x, h_pt.y, fwd)
            solve_arm_ik(
                arm_obj,
                side,
                Vector((h_pt.x, h_pt.y, 0.032)),
                fwd,
                Vector((sx * 0.12, 1.0, 0.10)).normalized(),
            )
        bpy.context.view_layer.update()

        hand_targets: dict[str, dict[str, Vector]] = {}
        hand_prefixes = ("hand_", "thumb_", "index_", "middle_", "ring_", "pinky_")
        for side in ("L", "R"):
            hx, hy, fwd = hand_xy[side]
            min_hand_z = _group_min_z(fig_obj, hand_prefixes, side_suffix=side)
            hand_targets[side] = {
                "wrist": Vector((hx, hy, 0.032 - min_hand_z)),
                "fwd": fwd,
            }
        quad_lock = {"forefoot_mid": forefoot_target, "hands": hand_targets}

    for frame in range(total_frames + 1):
        t = (frame / total_frames) * duration_s
        scene.frame_set(frame)
        if fig_obj and fig_obj.data.shape_keys:
            for kb in fig_obj.data.shape_keys.key_blocks:
                if kb.name != "Basis":
                    kb.value = 0.0
        dof_vals, ik_vals, exp_union, pelvis_off, a_idx, b_idx, span_w = sample_motion_at(motion, rig_schema, t)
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

    return {
        "id": motion_id,
        "name": motion["name"],
        "description": motion.get("description", ""),
        "glb": f"motions/{motion_id}.glb",
        "fps": fps,
        "duration_s": duration_s,
        "loop": motion.get("loop", True),
        "ground_contact": ground_contact,
        **({"floor_pins": motion["floor_pins"]} if "floor_pins" in motion else {}),
        **({"self_pins": motion["self_pins"]} if "self_pins" in motion else {}),
        "category": motion.get("category", "mobility"),
        "equipment": motion.get("equipment", ["bodyweight"]),
        "focus": motion.get("focus", []),
        "difficulty": motion.get("difficulty", "foundational"),
        "tags": motion.get("tags", []),
        "prop": motion.get("prop", "none"),
        "recommended_views": motion.get("recommended_views", ["three_quarter", "side_right", "front"]),
        "muscles": motion.get("muscles", {"primary": [], "secondary": []}),
        "phases": [
            {
                "t": kf["t"],
                "label": kf.get("label", ""),
                "cue": kf.get("cue", ""),
                "easing": kf.get("easing", "smooth"),
                **({"pelvis_offset_m": kf["pelvis_offset_m"]} if "pelvis_offset_m" in kf else {}),
                **({"floor_pins": kf["floor_pins"]} if "floor_pins" in kf else {}),
                **({"self_pins": kf["self_pins"]} if "self_pins" in kf else {}),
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
                        by_id[item["id"]] = item
            except json.JSONDecodeError:
                by_id = {}
        by_id[entry["id"]] = entry
        entries = [by_id[k] for k in sorted(by_id.keys())]
    else:
        motion_files = sorted(motions_dir.glob("*.json"))
        entries = [compile_single_motion(rig_path, rig_schema, mf, out_dir) for mf in motion_files]

    manifest = {
        "schema_version": rig_schema["schema_version"],
        "base_figure": "base-figure.glb",
        "muscle_mask": "muscle-mask.png",
        "muscle_zones": rig_schema["muscle_zones"],
        "motions": entries,
    }
    tmp_manifest = manifest_path.with_suffix(".json.tmp")
    tmp_manifest.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp_manifest, manifest_path)
    if args.only is not None:
        print(f"Updated manifest ({len(entries)} motions, compiled {args.only}) -> {manifest_path}")
    else:
        print(f"Wrote manifest ({len(entries)} motions) -> {manifest_path}")


if __name__ == "__main__":
    main()
