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
from mathutils import Matrix, Vector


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


def sample_motion_at(
    motion: dict,
    rig_schema: dict,
    t: float,
) -> tuple[dict[str, float], dict[str, float], set[str], Vector]:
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

    # Apply coupled rhythms (e.g., plane-aware scapulohumeral rhythms), taking the max per target across triggered rhythms
    dofs_spec = rig_schema["dofs"]
    rhythm_targets: dict[str, float] = {}
    for rhythm in rig_schema.get("coupled_rhythms", []):
        max_drv = max((micro_vals.get(drv, 0.0) for drv in rhythm.get("drivers", [])), default=0.0)
        thresh = float(rhythm.get("threshold_deg", 0.0))
        if max_drv > thresh:
            excess = max_drv - thresh
            for tgt in rhythm.get("targets", []):
                tdof = tgt["dof"]
                if tdof not in all_micro_keys:
                    val = excess * float(tgt["ratio"])
                    if tdof not in rhythm_targets or abs(val) > abs(rhythm_targets[tdof]):
                        rhythm_targets[tdof] = val

    for tdof, val in rhythm_targets.items():
        spec = dofs_spec[tdof]
        micro_vals[tdof] = max(spec["min_deg"], min(spec["max_deg"], val))

    off_a = Vector(a.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
    off_b = Vector(b.get("pelvis_offset_m", [0.0, 0.0, 0.0]))
    pelvis_off = off_a.lerp(off_b, w)
    return micro_vals, ik_vals, exp_a | exp_b, pelvis_off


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
) -> None:
    """Analytical 2-bone arm IK anchoring flat palm on Z=0 while splitting twist & forearm pronation."""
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
        return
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

    # Rest hand_L +X faces palmarly while hand_R +X faces dorsally; -sx aligns both palms to -Z down
    col_y_h = hand_fwd.normalized()
    col_x_h = Vector((0.0, 0.0, -sx))
    col_z_h = col_x_h.cross(col_y_h).normalized()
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

    # Flatten thumb gently onto the floor plane while keeping authored finger spread intact
    th1 = arm_obj.pose.bones[f"thumb_01_{side}"]
    th_dir = (col_y_h * 0.65 + col_z_h * 0.76).normalized()
    th_x = col_x_h
    th_z = th_x.cross(th_dir).normalized()
    th_x = th_dir.cross(th_z).normalized()
    _set_bone_target_world(th1, r_hand_world, Matrix((th_x, th_dir, th_z)).transposed())
    for seg in ("thumb_02_", "thumb_03_"):
        arm_obj.pose.bones[f"{seg}{side}"].rotation_quaternion = (1.0, 0.0, 0.0, 0.0)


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
) -> None:
    dofs_spec = rig_schema["dofs"]
    micro_vals = dict(dof_values)
    ik_vals = ik_vals or {}
    explicit_micro_union = explicit_micro_union or set()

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
    for side in ("L", "R"):
        knee_flex = micro_vals.get(f"knee_flexion_{side}", 0.0)
        w_unlock = smoothstep(knee_flex / max(1e-5, unlock_range_deg))
        if side not in planted_sides:
            tib_name = f"tibial_external_rotation_{side}"
            if tib_name not in explicit_micro_union:
                tib_spec = dofs_spec[tib_name]
                val = micro_vals.get(tib_name, 0.0) - open_chain_internal_deg * w_unlock
                micro_vals[tib_name] = max(tib_spec["min_deg"], min(tib_spec["max_deg"], val))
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

    # Group DOFs by bone
    by_bone: dict[str, list[tuple[int, str, float]]] = {}
    for dof_name, deg in micro_vals.items():
        if abs(deg) < 1e-6 or dof_name not in dofs_spec:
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

    # Preserve subtalar inversion separately so leg IK overrides sagittal pitch without losing inversion/eversion
    for side in ("L", "R"):
        inv_name = f"ankle_inversion_{side}"
        inv_deg = micro_vals.get(inv_name, 0.0)
        if abs(inv_deg) >= 1e-6:
            inv_spec = dofs_spec[inv_name]
            bone_r_world[f"hindfoot_{side}_subtalar"] = world_axis_matrix(
                inv_spec["world_axis"], math.radians(inv_deg * inv_spec["sign"])
            )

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
        if bone_name not in arm_obj.pose.bones:
            continue
        _set_bone_local_delta(arm_obj.pose.bones[bone_name], r_world)

    # Ground contact stabilization: anchor planted foot/feet to rest-pose floor contact
    pelvis_pb = arm_obj.pose.bones["pelvis"]
    pelvis_rest = pelvis_pb.bone.matrix_local.to_3x3()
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

    # Capture planted stance foot (or hands+forefeet quad) anchors from t=0
    stance_lock: dict[str, dict[str, Vector]] | None = None
    quad_lock: dict | None = None
    if ground_contact not in ("none", "floor", "hands_and_feet"):
        dof0, ik0, exp0, poff0 = sample_motion_at(motion, rig_schema, 0.0)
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
    elif ground_contact == "hands_and_feet" and fig_obj is not None:
        dof0, ik0, exp0, poff0 = sample_motion_at(motion, rig_schema, 0.0)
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
        dof_vals, ik_vals, exp_union, pelvis_off = sample_motion_at(motion, rig_schema, t)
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
