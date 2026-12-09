#!/usr/bin/env python3
"""Headless Blender script: convert CC0 MPFB2 base mesh + weights into canonical neutral standing body source.

Reads MakeHuman / MPFB2 CC0 data (base.obj, basemesh_vertex_groups.json, rig.default.json,
weights.default.json, and neutral flat-chested athletic young-adult targets), poses the 163-bone
MPFB armature into exact anatomical neutral standing matching schemas/rig-schema.json v2.0,
replaces the detailed human head above the mid-neck (Z > 1.510m) with a watertight sculpted
featureless mannequin head, remaps all 163 bone weights onto the 90 canonical bones (top-4 per
vertex, normalized to 1.0), and writes a compact gzipped JSON source bundle (rig/mpfb_body_cc0.json.gz).

Usage:
  blender --background --python-exit-code 1 --python scripts/prepare_mpfb_source.py -- \
    --mpfb-data "/Users/dixon/Library/Application Support/Blender/5.2/extensions/user_default/mpfb/data" \
    --schema schemas/rig-schema.json \
    --out rig/mpfb_body_cc0.json.gz
"""

from __future__ import annotations

import argparse
import gzip
import json
import math
import sys
from collections import Counter, defaultdict
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector


DEFAULT_MPFB_DATA = "/Users/dixon/Library/Application Support/Blender/5.2/extensions/user_default/mpfb/data"
REPO_ROOT = Path(__file__).resolve().parent.parent

MACRO_TARGETS: tuple[tuple[str, float], ...] = (
    ("macrodetails/african-male-young.target.gz", 1.0 / 3.0),
    ("macrodetails/asian-male-young.target.gz", 1.0 / 3.0),
    ("macrodetails/caucasian-male-young.target.gz", 1.0 / 3.0),
    ("macrodetails/universal-male-young-averagemuscle-averageweight.target.gz", 0.55),
    ("macrodetails/universal-male-young-maxmuscle-averageweight.target.gz", 0.25),
    ("macrodetails/universal-male-young-averagemuscle-minweight.target.gz", 0.20),
    ("pelvis/bulge-decr.target.gz", 1.0),
    ("torso/measure-shoulder-dist-decr.target.gz", 0.35),
    ("arms/measure-upperarm-length-decr.target.gz", 0.36),
    ("arms/measure-lowerarm-length-decr.target.gz", 0.74),
    ("hands/l-hand-scale-decr.target.gz", 0.62),
    ("hands/r-hand-scale-decr.target.gz", 0.62),
    ("hands/l-hand-fingers-distance-decr.target.gz", 0.45),
    ("hands/r-hand-fingers-distance-decr.target.gz", 0.45),
    ("neck/measure-neck-height-decr.target.gz", 0.40),
)


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Prepare CC0 MPFB body + 90-bone weight source bundle.")
    parser.add_argument("--mpfb-data", default=DEFAULT_MPFB_DATA, help="Path to MPFB data directory")
    parser.add_argument(
        "--schema",
        default=str(REPO_ROOT / "schemas" / "rig-schema.json"),
        help="Path to schemas/rig-schema.json",
    )
    parser.add_argument(
        "--out",
        default=str(REPO_ROOT / "rig" / "mpfb_body_cc0.json.gz"),
        help="Output path for mpfb_body_cc0.json.gz",
    )
    return parser.parse_args(argv)


def clamp01(val: float) -> float:
    return max(0.0, min(1.0, val))


def expand_vertex_group_ranges(ranges: list[list[int]]) -> list[int]:
    indices: list[int] = []
    for start, stop in ranges:
        indices.extend(range(start, stop + 1))
    return indices


def parse_obj(obj_path: Path) -> tuple[list[list[float]], list[tuple[float, float]], list[tuple[list[int], list[int | None]]]]:
    verts: list[list[float]] = []
    vts: list[tuple[float, float]] = []
    faces: list[tuple[list[int], list[int | None]]] = []

    for raw in obj_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        cmd = parts[0]
        if cmd == "v":
            verts.append([float(parts[1]), float(parts[2]), float(parts[3])])
        elif cmd == "vt":
            vts.append((float(parts[1]), float(parts[2])))
        elif cmd == "f":
            f_verts: list[int] = []
            f_uvs: list[int | None] = []
            for tok in parts[1:]:
                sub = tok.split("/")
                vi_raw = int(sub[0])
                vi = vi_raw - 1 if vi_raw > 0 else len(verts) + vi_raw
                ti: int | None = None
                if len(sub) > 1 and sub[1]:
                    ti_raw = int(sub[1])
                    ti = ti_raw - 1 if ti_raw > 0 else len(vts) + ti_raw
                f_verts.append(vi)
                f_uvs.append(ti)
            faces.append((f_verts, f_uvs))

    return verts, vts, faces


def apply_macro_targets(mpfb_data: Path, verts: list[list[float]]) -> None:
    targets_dir = mpfb_data / "targets"
    for fname, weight in MACRO_TARGETS:
        tpath = targets_dir / fname
        if not tpath.exists():
            raise FileNotFoundError(f"Missing MPFB target: {tpath}")
        with gzip.open(tpath, "rt", encoding="utf-8") as fh:
            for raw in fh:
                line = raw.strip()
                if not line or line.startswith("#") or line.startswith('"'):
                    continue
                parts = line.split()
                idx = int(parts[0])
                verts[idx][0] += float(parts[1]) * weight
                verts[idx][1] += float(parts[2]) * weight
                verts[idx][2] += float(parts[3]) * weight


def resolve_joint_cubes(vg_def: dict, bverts: list[Vector]) -> dict[str, Vector]:
    cubes: dict[str, Vector] = {}
    for gname, ranges in vg_def.items():
        if "joint" in gname:
            idxs = expand_vertex_group_ranges(ranges)
            cubes[gname] = sum((bverts[i] for i in idxs), Vector()) / len(idxs)
    return cubes


def resolve_bone_end(end_info: dict, cubes: dict[str, Vector], bverts: list[Vector]) -> Vector:
    strategy = end_info["strategy"]
    if strategy == "CUBE":
        return cubes[end_info["cube_name"]]
    if strategy == "VERTEX":
        return bverts[end_info["vertex_index"]]
    if strategy == "MEAN":
        idxs = end_info["vertex_indices"]
        return sum((bverts[i] for i in idxs), Vector()) / len(idxs)
    raise ValueError(f"Unsupported MPFB bone end strategy: {strategy}")


def make_basis(long_v: Vector, side_v: Vector) -> Matrix:
    z = long_v.normalized()
    x = (side_v - z * side_v.dot(z)).normalized()
    y = z.cross(x).normalized()
    return Matrix((x, y, z)).transposed()


def set_pose_world_rotation(arm_obj: bpy.types.Object, bone_name: str, r_world_delta: Matrix) -> None:
    pb = arm_obj.pose.bones[bone_name]
    pb.rotation_mode = "QUATERNION"
    if pb.parent:
        parent_world_pose = arm_obj.pose.bones[pb.parent.name].matrix.to_3x3()
        parent_world_rest = pb.parent.bone.matrix_local.to_3x3()
        parent_delta = parent_world_pose @ parent_world_rest.inverted()
    else:
        parent_delta = Matrix.Identity(3)
    r_rest = pb.bone.matrix_local.to_3x3()
    r_rel = parent_delta.inverted() @ r_world_delta
    pb.rotation_quaternion = (r_rest.inverted() @ r_rel @ r_rest).to_quaternion()
    bpy.context.view_layer.update()


def pose_mpfb_to_canonical_neutral(
    bverts: list[Vector],
    all_faces: list[list[int]],
    body_set: set[int],
    rig_def: dict,
    vg_def: dict,
    weights_data: dict,
    rig_schema: dict,
) -> list[Vector]:
    """Build temporary 163-bone MPFB rig in Blender, pose to neutral standing, and evaluate vertices."""
    bpy.ops.wm.read_factory_settings(use_empty=True)

    cubes = resolve_joint_cubes(vg_def, bverts)
    mesh = bpy.data.meshes.new("MPFBSourceMesh")
    mesh.from_pydata([tuple(v) for v in bverts], [], all_faces)
    mesh_obj = bpy.data.objects.new("MPFBSourceObj", mesh)
    bpy.context.collection.objects.link(mesh_obj)

    for bname, entries in weights_data.items():
        vg = mesh_obj.vertex_groups.new(name=bname)
        for vi, wt in entries:
            vg.add([vi], wt, "REPLACE")

    arm_data = bpy.data.armatures.new("MPFBSourceArmData")
    arm_obj = bpy.data.objects.new("MPFBSourceArm", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)

    bpy.ops.object.mode_set(mode="EDIT")
    eb_map: dict[str, bpy.types.EditBone] = {}
    created: set[str] = set()
    remaining = list(rig_def.keys())
    while remaining:
        next_rem: list[str] = []
        progressed = False
        for bname in remaining:
            info = rig_def[bname]
            parent_name = info.get("parent") or None
            if parent_name and parent_name not in created:
                next_rem.append(bname)
                continue
            eb = arm_data.edit_bones.new(bname)
            eb.head = resolve_bone_end(info["head"], cubes, bverts)
            eb.tail = resolve_bone_end(info["tail"], cubes, bverts)
            eb.roll = float(info.get("roll", 0.0))
            if parent_name:
                eb.parent = eb_map[parent_name]
                eb.use_connect = bool(info.get("use_connect", False))
            eb_map[bname] = eb
            created.add(bname)
            progressed = True
        if not progressed:
            raise RuntimeError(f"Cycle in MPFB rig hierarchy: {next_rem}")
        remaining = next_rem
    bpy.ops.object.mode_set(mode="OBJECT")

    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    # Use volume-preserving dual quaternion skinning for the one-time A-pose -> Neutral rest bake
    # so shoulder armpits and elbows do not collapse; runtime glTF uses standard LBS.
    mod.use_deform_preserve_volume = True

    s_bones = {b["name"]: b for b in rig_schema["bones"]}

    def bone_end(name: str, key: str) -> Vector:
        return Vector(s_bones[name][key])

    for side in ("L", "R"):
        # Legs straight vertical along -Z
        m_th = resolve_bone_end(rig_def[f"upperleg02.{side}"]["tail"], cubes, bverts) - resolve_bone_end(
            rig_def[f"upperleg01.{side}"]["head"], cubes, bverts
        )
        s_th = bone_end(f"thigh_twist_{side}", "tail") - bone_end(f"thigh_{side}", "head")
        r_th = m_th.normalized().rotation_difference(s_th.normalized()).to_matrix()
        set_pose_world_rotation(arm_obj, f"upperleg01.{side}", r_th)

        m_sh = resolve_bone_end(rig_def[f"lowerleg02.{side}"]["tail"], cubes, bverts) - resolve_bone_end(
            rig_def[f"lowerleg01.{side}"]["head"], cubes, bverts
        )
        s_sh = bone_end(f"shin_{side}", "tail") - bone_end(f"shin_{side}", "head")
        r_sh = m_sh.normalized().rotation_difference(s_sh.normalized()).to_matrix()
        set_pose_world_rotation(arm_obj, f"lowerleg01.{side}", r_sh)

        # Keep feet flat facing -Y
        set_pose_world_rotation(arm_obj, f"foot.{side}", Matrix.Identity(3))

        # Arms hanging naturally: 11 deg lateral upper arm, 8 deg lateral forearm
        m_ua = resolve_bone_end(rig_def[f"upperarm02.{side}"]["tail"], cubes, bverts) - resolve_bone_end(
            rig_def[f"upperarm01.{side}"]["head"], cubes, bverts
        )
        s_ua = bone_end(f"upper_arm_twist_{side}", "tail") - bone_end(f"upper_arm_{side}", "head")
        r_ua = m_ua.normalized().rotation_difference(s_ua.normalized()).to_matrix()
        set_pose_world_rotation(arm_obj, f"upperarm01.{side}", r_ua)

        m_fa = resolve_bone_end(rig_def[f"lowerarm02.{side}"]["tail"], cubes, bverts) - resolve_bone_end(
            rig_def[f"lowerarm01.{side}"]["head"], cubes, bverts
        )
        s_fa = bone_end(f"forearm_twist_{side}", "tail") - bone_end(f"forearm_{side}", "head")
        r_fa = (r_ua @ m_fa).normalized().rotation_difference(s_fa.normalized()).to_matrix() @ r_ua
        set_pose_world_rotation(arm_obj, f"lowerarm01.{side}", r_fa)

        # Hands: palms facing medially with thumbs forward (-Y)
        m_hand_b = make_basis(
            resolve_bone_end(rig_def[f"metacarpal2.{side}"]["tail"], cubes, bverts)
            - resolve_bone_end(rig_def[f"wrist.{side}"]["head"], cubes, bverts),
            resolve_bone_end(rig_def[f"finger5-1.{side}"]["head"], cubes, bverts)
            - resolve_bone_end(rig_def[f"finger2-1.{side}"]["head"], cubes, bverts),
        )
        s_hand_b = make_basis(
            bone_end(f"middle_01_{side}", "head") - bone_end(f"hand_{side}", "head"),
            bone_end(f"pinky_01_{side}", "head") - bone_end(f"index_01_{side}", "head"),
        )
        r_hand = s_hand_b @ m_hand_b.inverted()
        set_pose_world_rotation(arm_obj, f"wrist.{side}", r_hand)

    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = mesh_obj.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()
    deformed_verts = [v.co.copy() for v in eval_mesh.vertices]
    eval_obj.to_mesh_clear()

    # Re-ground body Z_min = 0.0000 and rescale exact height = 1.7500m
    target_h = float(rig_schema.get("figure_height_m", 1.75))
    body_z_vals = [deformed_verts[i].z for i in body_set]
    z_min = min(body_z_vals)
    z_max = max(body_z_vals)
    scale = target_h / (z_max - z_min)
    return [Vector((v.x * scale, v.y * scale, (v.z - z_min) * scale)) for v in deformed_verts]


def remap_weights_to_90_bones(
    weights_data: dict,
    body_verts: list[Vector],
    body_faces: list[list[int]],
    old_to_new: dict[int, int],
    rig_schema: dict,
) -> list[dict[str, float]]:
    n_body = len(body_verts)
    raw_weights: list[dict[str, float]] = [{} for _ in range(n_body)]

    def add_w(vi: int, bone_name: str, weight: float) -> None:
        if weight > 0.0:
            raw_weights[vi][bone_name] = raw_weights[vi].get(bone_name, 0.0) + weight

    finger_names = {
        "1": "thumb",
        "2": "index",
        "3": "middle",
        "4": "ring",
        "5": "pinky",
    }

    for mpfb_bone, entries in weights_data.items():
        for old_vi, wt in entries:
            if old_vi not in old_to_new or wt <= 0.0:
                continue
            vi = old_to_new[old_vi]
            pos = body_verts[vi]
            y, z = pos.y, pos.z

            if mpfb_bone in ("pelvis.L", "pelvis.R", "root"):
                add_w(vi, "pelvis", wt)
            elif mpfb_bone in ("spine05", "spine04"):
                add_w(vi, "spine_lumbar_lower", wt)
            elif mpfb_bone == "spine03":
                add_w(vi, "spine_lumbar_upper", wt)
            elif mpfb_bone in ("spine02", "spine01", "breast.L", "breast.R"):
                # Smooth linear partition across lower [1.155, 1.262], mid [1.262, 1.370], upper [1.370, 1.478]
                # with 2.5 cm cross-fade bands centered at 1.262 and 1.370.
                u1 = clamp01((z - (1.262 - 0.0125)) / 0.025)
                u2 = clamp01((z - (1.370 - 0.0125)) / 0.025)
                add_w(vi, "spine_thoracic_lower", wt * (1.0 - u1))
                add_w(vi, "spine_thoracic_mid", wt * (u1 * (1.0 - u2)))
                add_w(vi, "spine_thoracic_upper", wt * u2)
            elif mpfb_bone == "neck01":
                add_w(vi, "neck_lower", wt)
            elif mpfb_bone in ("neck02", "neck03"):
                add_w(vi, "neck_upper", wt)
            elif mpfb_bone.endswith((".L", ".R")):
                side = mpfb_bone[-1]
                base = mpfb_bone[:-2]
                if base == "clavicle":
                    add_w(vi, f"clavicle_{side}", wt)
                elif base == "shoulder01":
                    add_w(vi, f"scapula_{side}", wt)
                elif base == "upperarm01":
                    add_w(vi, f"upper_arm_{side}", wt)
                elif base == "upperarm02":
                    add_w(vi, f"upper_arm_twist_{side}", wt)
                elif base == "lowerarm01":
                    add_w(vi, f"forearm_{side}", wt)
                elif base == "lowerarm02":
                    add_w(vi, f"forearm_twist_{side}", wt)
                elif base in ("wrist", "metacarpal1", "metacarpal2", "metacarpal3"):
                    add_w(vi, f"hand_{side}", wt)
                elif base == "metacarpal4":
                    add_w(vi, f"palm_pinky_{side}", wt)
                elif base.startswith("finger"):
                    fi, seg = base[6:].split("-")
                    add_w(vi, f"{finger_names[fi]}_0{seg}_{side}", wt)
                elif base == "upperleg01":
                    add_w(vi, f"thigh_{side}", wt)
                elif base == "upperleg02":
                    add_w(vi, f"thigh_twist_{side}", wt)
                elif base in ("lowerleg01", "lowerleg02"):
                    add_w(vi, f"shin_{side}", wt)
                elif base == "foot":
                    # Smooth partition across Chopart (Y = -0.068 +- 0.022) and ball (Y = -0.140 +- 0.018)
                    t_chopart = clamp01(((-0.068 + 0.022) - y) / 0.044)
                    t_ball = clamp01(((-0.140 + 0.018) - y) / 0.036)
                    add_w(vi, f"hindfoot_{side}", wt * (1.0 - t_chopart))
                    add_w(vi, f"midfoot_{side}", wt * (t_chopart * (1.0 - t_ball)))
                    add_w(vi, f"forefoot_{side}", wt * t_ball)
                elif base.startswith("toe"):
                    ti, seg = base[3:].split("-")
                    seg_out = "01" if seg == "1" else "02"
                    add_w(vi, f"toe_{ti}_{seg_out}_{side}", wt)
                else:
                    # Facial/eye/orbicularis/oris/risorius/temporalis/levator/special bones
                    add_w(vi, "head", wt)
            else:
                # head + jaw + facial/tongue/oris/special midline bones
                add_w(vi, "head", wt)

    # Blend smooth cosine anterior patella_{S} patch centered around schema patella_{S} head
    s_bones = {b["name"]: b for b in rig_schema["bones"]}
    rx, ry, rz = 0.030, 0.025, 0.032
    for side in ("L", "R"):
        cx, cy, cz = s_bones[f"patella_{side}"]["head"]
        for vi, pos in enumerate(body_verts):
            if pos.y < -0.042:
                d2 = ((pos.x - cx) / rx) ** 2 + ((pos.y - cy) / ry) ** 2 + ((pos.z - cz) / rz) ** 2
                if d2 < 1.0:
                    alpha = 0.85 * 0.5 * (1.0 + math.cos(math.pi * math.sqrt(d2)))
                    for b in list(raw_weights[vi].keys()):
                        raw_weights[vi][b] *= 1.0 - alpha
                    raw_weights[vi][f"patella_{side}"] = raw_weights[vi].get(f"patella_{side}", 0.0) + alpha

    # Refine shoulder/axilla skinning weights: eliminate proximal twist leakage, bridge trunk<->arm
    # overlap through scapula, and apply localized Laplacian smoothing around the glenohumeral joint.
    adj: list[set[int]] = [set() for _ in range(n_body)]
    for face in body_faces:
        nf = len(face)
        for k in range(nf):
            a, b = face[k], face[(k + 1) % nf]
            adj[a].add(b)
            adj[b].add(a)

    for side, sx in (("L", 1.0), ("R", -1.0)):
        sh_c = Vector(s_bones[f"upper_arm_{side}"]["head"])
        ua = f"upper_arm_{side}"
        uat = f"upper_arm_twist_{side}"
        scap = f"scapula_{side}"
        clav = f"clavicle_{side}"
        trunk_bones = ("spine_thoracic_lower", "spine_thoracic_mid", "spine_thoracic_upper", clav)
        arm_bones = (ua, uat)

        for vi, pos in enumerate(body_verts):
            if sx * pos.x < 0.0:
                continue
            w = raw_weights[vi]
            if uat in w and pos.z > 1.29:
                t_fade = clamp01((pos.z - 1.29) / 0.05)
                move = w[uat] * t_fade
                w[uat] -= move
                w[ua] = w.get(ua, 0.0) + move
                if w[uat] < 1e-7:
                    del w[uat]

            wt = sum(w.get(b, 0.0) for b in trunk_bones)
            wa = sum(w.get(b, 0.0) for b in arm_bones)
            if wt > 0.01 and wa > 0.01:
                ov = min(wt, wa)
                mt = min(wt, ov * 1.15)
                ma = min(wa, ov * 0.60)
                for b in trunk_bones:
                    if b in w:
                        w[b] *= max(0.0, 1.0 - mt / wt)
                for b in arm_bones:
                    if b in w:
                        w[b] *= max(0.0, 1.0 - ma / wa)
                w[scap] = w.get(scap, 0.0) + mt + ma

        sh_verts = [vi for vi, pos in enumerate(body_verts) if (pos - sh_c).length < 0.11]
        for _ in range(6):
            new_w: dict[int, dict[str, float]] = {}
            for vi in sh_verts:
                d = (body_verts[vi] - sh_c).length
                blend = 0.55 * clamp01(1.0 - max(0.0, (d - 0.075) / 0.035))
                if blend <= 0.0 or not adj[vi]:
                    continue
                acc = {k: val * (1.0 - blend) for k, val in raw_weights[vi].items() if val > 0.0}
                inv_n = blend / len(adj[vi])
                for ni in adj[vi]:
                    for k, val in raw_weights[ni].items():
                        if val > 0.0:
                            acc[k] = acc.get(k, 0.0) + val * inv_n
                new_w[vi] = acc
            for vi, acc in new_w.items():
                raw_weights[vi] = acc

    # Validate bone names against schema, keep top-4 weights per vertex, normalize sum == 1.0
    valid_bones = {b["name"] for b in rig_schema["bones"]}
    final_weights: list[dict[str, float]] = []
    for vi, wmap in enumerate(raw_weights):
        assert "root" not in wmap, f"root bone unexpectedly received weight on vertex {vi}"
        for bname in wmap:
            assert bname in valid_bones, f"Remapped unknown bone '{bname}'"
        top4 = sorted(((b, w) for b, w in wmap.items() if w > 1e-7), key=lambda kv: -kv[1])[:4]
        assert 1 <= len(top4) <= 4, f"Vertex {vi} has invalid weight count {len(top4)}"
        total = sum(w for _, w in top4)
        assert total > 0.0, f"Vertex {vi} has zero total weight"
        normed = [(b, round(w / total, 6)) for b, w in top4]
        # Absorb rounding drift on the dominant bone so sum == 1.000000 exactly
        drift = round(1.0 - sum(w for _, w in normed), 6)
        normed[0] = (normed[0][0], round(normed[0][1] + drift, 6))
        wsum = sum(w for _, w in normed)
        assert abs(wsum - 1.0) < 1e-5, f"Vertex {vi} weight sum {wsum} != 1.0"
        final_weights.append(dict(normed))

    return final_weights


def _raycast_sdf(origin: Vector, direction: Vector, fn, t_lo: float = 0.008, t_hi: float = 0.22) -> Vector:
    prev_t = t_lo
    prev_v = fn(origin + direction * prev_t)
    steps = 48
    for s in range(1, steps + 1):
        t = t_lo + (t_hi - t_lo) * (s / steps)
        val = fn(origin + direction * t)
        if prev_v <= 0.0 and val >= 0.0:
            a, b = prev_t, t
            for _ in range(18):
                m = 0.5 * (a + b)
                if fn(origin + direction * m) <= 0.0:
                    a = m
                else:
                    b = m
            return origin + direction * (0.5 * (a + b))
        prev_t, prev_v = t, val
    return origin + direction * t_hi


def replace_head_with_mannequin_head(
    body_verts: list[Vector],
    body_faces: list[list[int]],
    body_face_uvs: list[list[tuple[float, float]]],
    remapped_weights: list[dict[str, float]],
    target_h: float,
) -> tuple[list[Vector], list[list[int]], list[list[float]], list[list[int]], list[dict[str, float]]]:
    """Replace detailed MPFB head along the 42-vert anatomical mid-neck ring with a sculpted mannequin head."""
    bm = bmesh.new()
    orig_idx_layer = bm.verts.layers.int.new("orig_idx")
    for idx, co in enumerate(body_verts):
        bv = bm.verts.new(co)
        bv[orig_idx_layer] = idx
    bm.verts.ensure_lookup_table()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    for fi, fv in enumerate(body_faces):
        face = bm.faces.new([bm.verts[vi] for vi in fv])
        face.smooth = True
        for loop, uv in zip(face.loops, body_face_uvs[fi]):
            loop[uv_layer].uv = uv

    # Cut cleanly along the exact 42-vertex anatomical mid-neck quad ring (anterior midline Z ~ 1.503m)
    front_cands = sorted(
        (v for v in bm.verts if abs(v.co.x) < 0.004 and v.co.y < -0.05 and 1.495 <= v.co.z <= 1.515),
        key=lambda v: v.co.z,
    )
    assert front_cands, "Failed to find anterior midline mid-neck ring candidate"
    chosen_ring: tuple[list[bmesh.types.BMEdge], list[bmesh.types.BMVert]] | None = None
    for cand_v in front_cands:
        if cand_v.co.z < 1.500:
            continue
        es = [
            e
            for e in cand_v.link_edges
            if e.other_vert(cand_v).co.x > cand_v.co.x + 0.002 and abs(e.other_vert(cand_v).co.z - cand_v.co.z) < 0.015
        ]
        if not es:
            continue
        be = min(es, key=lambda e: abs(e.other_vert(cand_v).co.z - cand_v.co.z))
        re = [be]
        rv = [cand_v, be.other_vert(cand_v)]
        ce = be
        ok = True
        for _ in range(60):
            cv = rv[-1]
            if cv == rv[0]:
                rv.pop()
                break
            shared_fs = set(ce.link_faces)
            cands = [e for e in cv.link_edges if e != ce and not (set(e.link_faces) & shared_fs)]
            if len(cands) != 1:
                ok = False
                break
            ce = cands[0]
            re.append(ce)
            rv.append(ce.other_vert(cv))
        if ok and len(rv) == 42:
            chosen_ring = (re, rv)
            break

    assert chosen_ring is not None, "Failed to trace 42-vertex anatomical mid-neck quad ring"
    ring_edges, ring_vs = chosen_ring
    ring_edge_set = set(ring_edges)

    # Flood-fill kept body faces from lowest foot face stopping at ring_edge_set (drops head + mouth tube)
    foot_face = min(bm.faces, key=lambda f: f.calc_center_median().z)
    keep_faces = {foot_face}
    stack = [foot_face]
    while stack:
        cur = stack.pop()
        for e in cur.edges:
            if e in ring_edge_set:
                continue
            for nf in e.link_faces:
                if nf not in keep_faces:
                    keep_faces.add(nf)
                    stack.append(nf)

    del_faces = [f for f in bm.faces if f not in keep_faces]
    bmesh.ops.delete(bm, geom=del_faces, context="FACES")

    loose_verts = [v for v in bm.verts if not v.link_faces]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")

    # Trace the single outward-winding boundary loop around the neck cut
    b_edges = [e for e in bm.edges if len(e.link_faces) == 1]
    assert len(b_edges) == len(ring_vs), f"Neck boundary edge mismatch: {len(b_edges)} vs {len(ring_vs)}"
    v_to_be: dict[bmesh.types.BMVert, list[bmesh.types.BMEdge]] = defaultdict(list)
    for e in b_edges:
        v_to_be[e.verts[0]].append(e)
        v_to_be[e.verts[1]].append(e)

    start_e = b_edges[0]
    f_adj = start_e.link_faces[0]
    v0, v1 = start_e.verts[0], start_e.verts[1]
    for loop in f_adj.loops:
        if loop.edge == start_e:
            v0 = loop.link_loop_next.vert
            v1 = loop.vert
            break

    loop_verts = [v0, v1]
    prev_e = start_e
    while True:
        cur = loop_verts[-1]
        next_es = [e for e in v_to_be[cur] if e != prev_e]
        if not next_es:
            break
        ne = next_es[0]
        nv = ne.other_vert(cur)
        if nv == loop_verts[0]:
            break
        loop_verts.append(nv)
        prev_e = ne

    n_loop = len(loop_verts)
    assert n_loop == len(b_edges), f"Expected 1 closed neck loop ({len(b_edges)} edges), traced {n_loop}"

    ncy = sum(v.co.y for v in loop_verts) / n_loop
    ncz_front = min(v.co.z for v in loop_verts)

    # Upward neck tangents along kept MPFB surface so lofted rings join with C1 continuity
    loop_set = set(loop_verts)
    loop_tangents: list[Vector] = []
    for v in loop_verts:
        down_vs = [e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in loop_set]
        if down_vs:
            avg_down = sum((dv.co for dv in down_vs), Vector()) / len(down_vs)
            t_up = (v.co - avg_down).normalized()
        else:
            t_up = Vector((0.0, 0.0, 1.0))
        loop_tangents.append(t_up)

    def smin(a: float, b: float, k: float) -> float:
        h = clamp01(0.5 + 0.5 * (b - a) / k)
        return b * (1.0 - h) + a * h - k * h * (1.0 - h)

    def smax(a: float, b: float, k: float) -> float:
        return -smin(-a, -b, k)

    def sdf_head(p: Vector) -> float:
        x, y, z = p.x, p.y, p.z
        cx1, cy1, cz1 = 0.0, ncy + 0.002, 1.660
        rx1, ry1, rz1 = 0.078, 0.097, 0.090
        d_cran = (
            math.sqrt(((x - cx1) / rx1) ** 2 + ((y - cy1) / ry1) ** 2 + ((z - cz1) / rz1) ** 2) - 1.0
        ) * min(rx1, ry1, rz1)

        cx2, cy2, cz2 = 0.0, ncy - 0.036, 1.608
        t_chin = clamp01((1.625 - z) / 0.105)
        rx2 = 0.070 - 0.034 * (t_chin ** 1.35)
        ry2 = 0.068 - 0.008 * (t_chin ** 2.0)
        rz2 = 0.086
        d_face = (
            math.sqrt(((x - cx2) / rx2) ** 2 + ((y - cy2) / ry2) ** 2 + ((z - cz2) / rz2) ** 2) - 1.0
        ) * min(rx2, ry2, rz2)

        cx3, cy3, cz3 = 0.0, ncy - 0.022, 1.572
        t_m = clamp01((1.590 - z) / 0.068)
        rx3 = 0.063 - 0.024 * t_m
        ry3 = 0.064
        rz3 = 0.048
        d_jaw = (
            math.sqrt(((x - cx3) / rx3) ** 2 + ((y - cy3) / ry3) ** 2 + ((z - cz3) / rz3) ** 2) - 1.0
        ) * min(rx3, ry3, rz3)

        d = smin(d_cran, d_face, 0.020)
        d = smin(d, d_jaw, 0.016)
        jaw_z_floor = 1.523 + 0.36 * max(0.0, y - (ncy - 0.078))
        return smax(d, jaw_z_floor - z, 0.014)

    def sdf_neck_head(p: Vector) -> float:
        d_head = sdf_head(p)
        t_n = clamp01((p.z - ncz_front) / 0.045)
        s_n = t_n * t_n * (3.0 - 2.0 * t_n)
        rxn = 0.0550 * (1.0 - s_n) + 0.0495 * s_n
        ryn = 0.0525 * (1.0 - s_n) + 0.0480 * s_n
        cyn = (ncy + 0.001) * (1.0 - s_n) + (ncy + 0.010) * s_n
        dn_rad = (math.sqrt((p.x / rxn) ** 2 + ((p.y - cyn) / ryn) ** 2) - 1.0) * min(rxn, ryn)
        dn = max(dn_rad, p.z - 1.615)
        return smin(d_head, dn, 0.007)

    head_origin = Vector((0.0, ncy - 0.012, 1.595))
    loop_thetas = [math.atan2(v.co.y - head_origin.y, v.co.x - head_origin.x) for v in loop_verts]
    loop_phis = [
        math.atan2(v.co.z - head_origin.z, math.hypot(v.co.x - head_origin.x, v.co.y - head_origin.y))
        for v in loop_verts
    ]

    # Single-stage C1-tangent-matched spherical loft directly off the 42-vert neck ring
    n_rings = 30
    phi_top = math.pi * 0.5 - 0.045
    rings: list[list[bmesh.types.BMVert]] = [loop_verts]

    for ri in range(1, n_rings + 1):
        s = ri / (n_rings + 1)
        s_phi = math.sin(s * math.pi * 0.5) * 0.25 + s * 0.75
        bu = clamp01((s - 0.28) / 0.35)
        bu = bu * bu * (3.0 - 2.0 * bu)
        ring_vs: list[bmesh.types.BMVert] = []
        for k in range(n_loop):
            th = loop_thetas[k]
            phi0 = loop_phis[k]
            phi_target = phi0 * (1.0 - s_phi) + phi_top * s_phi
            phi_uni = (-0.55) * (1.0 - s_phi) + phi_top * s_phi
            phi = phi_target * (1.0 - bu) + phi_uni * bu
            d = Vector((math.cos(phi) * math.cos(th), math.cos(phi) * math.sin(th), math.sin(phi)))
            p_sdf = _raycast_sdf(head_origin, d, sdf_neck_head, t_lo=0.008, t_hi=0.25)

            if ri <= 3:
                u = ri / 3.0
                w_sdf = u * u * (3.0 - 2.0 * u)
                step_len = (p_sdf - loop_verts[k].co).length
                p_tan = loop_verts[k].co + loop_tangents[k] * step_len
                p_final = p_tan.lerp(p_sdf, w_sdf)
            else:
                p_final = p_sdf
            nv = bm.verts.new(p_final)
            nv[orig_idx_layer] = -1
            ring_vs.append(nv)
        rings.append(ring_vs)

    def head_uv(k_idx: float, r_frac: float) -> tuple[float, float]:
        return (0.785 + 0.19 * (k_idx / n_loop), 0.04 + 0.88 * r_frac)

    for r_idx in range(len(rings) - 1):
        r0, r1 = rings[r_idx], rings[r_idx + 1]
        rf0, rf1 = r_idx / (n_rings + 1), (r_idx + 1) / (n_rings + 1)
        for k in range(n_loop):
            kn = (k + 1) % n_loop
            face = bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            face.smooth = True
            for loop, uv in zip(face.loops, [head_uv(k, rf0), head_uv(k + 1, rf0), head_uv(k + 1, rf1), head_uv(k, rf1)]):
                loop[uv_layer].uv = uv

    crown_pt = _raycast_sdf(head_origin, Vector((0.0, 0.0, 1.0)), sdf_neck_head, t_lo=0.008, t_hi=0.25)
    apex_v = bm.verts.new(crown_pt)
    apex_v[orig_idx_layer] = -1
    top_r = rings[-1]
    rf_top = n_rings / (n_rings + 1)
    for k in range(n_loop):
        kn = (k + 1) % n_loop
        face = bm.faces.new((top_r[k], top_r[kn], apex_v))
        face.smooth = True
        for loop, uv in zip(face.loops, [head_uv(k, rf_top), head_uv(k + 1, rf_top), head_uv(k + 0.5, 1.0)]):
            loop[uv_layer].uv = uv

    # Gentle 2-pass smoothing on rings[1..4] ONLY (keeps rings[0] crisp and preserves sculpted jawline)
    for _ in range(2):
        upd: dict[bmesh.types.BMVert, Vector] = {}
        for r_idx in range(1, 5):
            for v in rings[r_idx]:
                nbrs = [e.other_vert(v).co for e in v.link_edges]
                if nbrs:
                    upd[v] = v.co.lerp(sum(nbrs, Vector()) / len(nbrs), 0.25)
        for v, pt in upd.items():
            v.co = pt

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()

    # Maintain exact 0.0000m..1.7500m figure height
    z_max_now = max(v.co.z for v in bm.verts)
    if abs(z_max_now - target_h) > 1e-5:
        scale_fix = target_h / z_max_now
        for v in bm.verts:
            v.co.z *= scale_fix

    boundary_edges = sum(1 for e in bm.edges if len(e.link_faces) != 2)
    assert boundary_edges == 0, f"Expected 0 boundary edges after head swap, got {boundary_edges}"

    # Assign continuous skinning weights across rings[0..5] so flexion never pinches
    ring_pos_of_vert: dict[bmesh.types.BMVert, tuple[int, int]] = {}
    for ri, rlist in enumerate(rings):
        for k, v in enumerate(rlist):
            ring_pos_of_vert[v] = (ri, k)

    raw_vert_weights: list[dict[str, float]] = [{} for _ in range(len(bm.verts))]
    for v in bm.verts:
        oi = v[orig_idx_layer]
        if oi >= 0:
            raw_vert_weights[v.index] = dict(remapped_weights[oi])
        elif v == apex_v:
            raw_vert_weights[v.index] = {"head": 1.0}
        else:
            ri, k = ring_pos_of_vert[v]
            z = v.co.z
            t_nu = clamp01((z - 1.502) / 0.032)
            t_hd = clamp01((z - 1.525) / 0.038)
            target_w: dict[str, float] = {}
            if 1.0 - t_nu > 1e-5:
                target_w["neck_lower"] = 1.0 - t_nu
            if t_nu * (1.0 - t_hd) > 1e-5:
                target_w["neck_upper"] = t_nu * (1.0 - t_hd)
            if t_hd > 1e-5:
                target_w["head"] = t_hd

            if ri <= 5:
                base_w = remapped_weights[rings[0][k][orig_idx_layer]]
                u = clamp01(ri / 5.0)
                alpha = u * u * (3.0 - 2.0 * u)
                blended: dict[str, float] = {}
                for b, wt in base_w.items():
                    blended[b] = blended.get(b, 0.0) + wt * (1.0 - alpha)
                for b, wt in target_w.items():
                    blended[b] = blended.get(b, 0.0) + wt * alpha
                raw_vert_weights[v.index] = blended
            else:
                raw_vert_weights[v.index] = target_w

    # 3-pass localized Laplacian weight smoothing across rings[0..5] + 1-ring torso neighbors below rings[0]
    smooth_verts: set[bmesh.types.BMVert] = set()
    for r_idx in range(0, 6):
        smooth_verts.update(rings[r_idx])
    for v in rings[0]:
        for e in v.link_edges:
            ov = e.other_vert(v)
            if ov[orig_idx_layer] >= 0:
                smooth_verts.add(ov)

    for _ in range(3):
        updates_w: dict[int, dict[str, float]] = {}
        for v in smooth_verts:
            nbrs = [e.other_vert(v) for e in v.link_edges]
            if not nbrs:
                continue
            acc = {b: wt * 0.65 for b, wt in raw_vert_weights[v.index].items() if wt > 0.0}
            inv_n = 0.35 / len(nbrs)
            for nv in nbrs:
                for b, wt in raw_vert_weights[nv.index].items():
                    if wt > 0.0:
                        acc[b] = acc.get(b, 0.0) + wt * inv_n
            updates_w[v.index] = acc
        for vi, wmap in updates_w.items():
            raw_vert_weights[vi] = wmap

    # Re-truncate every vertex to top-4 normalized bones summing to exact 1.000000
    out_verts: list[Vector] = []
    out_weights: list[dict[str, float]] = []
    for v in bm.verts:
        out_verts.append(v.co.copy())
        wmap = raw_vert_weights[v.index]
        assert "root" not in wmap, f"root bone unexpectedly received weight on vertex {v.index}"
        top4 = sorted(((b, wt) for b, wt in wmap.items() if wt > 1e-7), key=lambda kv: -kv[1])[:4]
        assert 1 <= len(top4) <= 4, f"Vertex {v.index} has invalid weight count {len(top4)}"
        total = sum(wt for _, wt in top4)
        normed = [(b, round(wt / total, 6)) for b, wt in top4]
        drift = round(1.0 - sum(wt for _, wt in normed), 6)
        normed[0] = (normed[0][0], round(normed[0][1] + drift, 6))
        out_weights.append(dict(normed))

    out_faces: list[list[int]] = []
    uv_table: list[list[float]] = []
    uv_index_map: dict[tuple[float, float], int] = {}
    out_face_uvs: list[list[int]] = []
    for face in bm.faces:
        out_faces.append([v.index for v in face.verts])
        f_uv_idx: list[int] = []
        for loop in face.loops:
            uv_key = (round(float(loop[uv_layer].uv.x), 6), round(float(loop[uv_layer].uv.y), 6))
            if uv_key not in uv_index_map:
                uv_index_map[uv_key] = len(uv_table)
                uv_table.append([uv_key[0], uv_key[1]])
            f_uv_idx.append(uv_index_map[uv_key])
        out_face_uvs.append(f_uv_idx)

    bm.free()
    return out_verts, out_faces, uv_table, out_face_uvs, out_weights


def verify_watertight_manifold(faces: list[list[int]]) -> int:
    edge_counts: Counter[tuple[int, int]] = Counter()
    for f in faces:
        n = len(f)
        for k in range(n):
            a, b = f[k], f[(k + 1) % n]
            edge_counts[(min(a, b), max(a, b))] += 1
    boundary = sum(1 for c in edge_counts.values() if c != 2)
    return boundary


def verify_hand_thigh_clearance(body_verts: list[Vector], weights: list[dict[str, float]]) -> float:
    hand_prefix = ("hand_", "palm_pinky_", "thumb_", "index_", "middle_", "ring_", "pinky_")
    thigh_bones = {"thigh_L", "thigh_twist_L", "thigh_R", "thigh_twist_R", "pelvis"}
    dom_bones = [max(w.items(), key=lambda kv: kv[1])[0] for w in weights]

    min_clearance = float("inf")
    for side, sx in (("L", 1.0), ("R", -1.0)):
        hand_xs = [
            sx * body_verts[i].x
            for i, b in enumerate(dom_bones)
            if b.startswith(hand_prefix) and b.endswith(f"_{side}")
        ]
        hand_zs = [
            body_verts[i].z
            for i, b in enumerate(dom_bones)
            if b.startswith(hand_prefix) and b.endswith(f"_{side}")
        ]
        z_lo, z_hi = min(hand_zs), max(hand_zs)
        thigh_xs = [
            sx * body_verts[i].x
            for i, b in enumerate(dom_bones)
            if b in thigh_bones and z_lo <= body_verts[i].z <= z_hi and sx * body_verts[i].x > 0.0
        ]
        clearance = min(hand_xs) - max(thigh_xs)
        assert clearance > 0.025, f"{side} hand-to-thigh X clearance {clearance:.4f}m <= 0.025m"
        min_clearance = min(min_clearance, clearance)
    return min_clearance


def main() -> None:
    args = parse_args()
    mpfb_data = Path(args.mpfb_data).resolve()
    schema_path = Path(args.schema).resolve()
    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)

    rig_schema = json.loads(schema_path.read_text(encoding="utf-8"))
    vg_def = json.loads((mpfb_data / "mesh_metadata" / "basemesh_vertex_groups.json").read_text(encoding="utf-8"))
    rig_def = json.loads((mpfb_data / "rigs" / "standard" / "rig.default.json").read_text(encoding="utf-8"))
    weights_data = json.loads((mpfb_data / "rigs" / "standard" / "weights.default.json").read_text(encoding="utf-8"))[
        "weights"
    ]

    raw_verts, raw_vts, raw_faces = parse_obj(mpfb_data / "3dobjs" / "base.obj")
    assert len(raw_verts) == 19158, f"Expected 19158 MPFB verts, got {len(raw_verts)}"

    apply_macro_targets(mpfb_data, raw_verts)

    body_old_indices = expand_vertex_group_ranges(vg_def["body"])
    assert len(body_old_indices) == 13380, f"Expected 13380 body verts, got {len(body_old_indices)}"
    body_set = set(body_old_indices)
    old_to_new = {old_i: new_i for new_i, old_i in enumerate(body_old_indices)}

    # Initial Blender coordinate transform: MH OBJ (X, Y_up, Z_fwd) -> Blender (X, -Z, Y - y_min), scaled to 1.75m
    target_h = float(rig_schema.get("figure_height_m", 1.75))
    y_vals = [raw_verts[i][1] for i in body_old_indices]
    y_min = min(y_vals)
    init_scale = target_h / (max(y_vals) - y_min)
    bverts = [Vector((v[0] * init_scale, -v[2] * init_scale, (v[1] - y_min) * init_scale)) for v in raw_verts]

    all_face_verts = [fv for fv, _ in raw_faces]
    deformed_all = pose_mpfb_to_canonical_neutral(
        bverts=bverts,
        all_faces=all_face_verts,
        body_set=body_set,
        rig_def=rig_def,
        vg_def=vg_def,
        weights_data=weights_data,
        rig_schema=rig_schema,
    )

    body_verts = [deformed_all[old_i] for old_i in body_old_indices]
    z_min = min(v.z for v in body_verts)
    z_max = max(v.z for v in body_verts)
    assert abs(z_min) < 1e-6, f"Expected Z_min=0.0, got {z_min}"
    assert abs((z_max - z_min) - target_h) < 1e-5, f"Expected height={target_h}, got {z_max - z_min}"

    # Extract original body faces & per-loop UVs first so 90-bone weight remapping runs on the full MPFB body
    body_faces: list[list[int]] = []
    body_face_uvs: list[list[tuple[float, float]]] = []

    for fv, ft in raw_faces:
        if all(vi in body_set for vi in fv):
            assert len(fv) == 4, f"Expected quad face in body mesh, got {len(fv)} verts"
            new_fv = [old_to_new[vi] for vi in fv]
            body_faces.append(new_fv)

            f_uv_pts: list[tuple[float, float]] = []
            for new_vi, ti in zip(new_fv, ft):
                if ti is not None and 0 <= ti < len(raw_vts):
                    f_uv_pts.append(raw_vts[ti])
                else:
                    p = body_verts[new_vi]
                    u_fb = 0.5 + math.atan2(p.x, -p.y) / (2.0 * math.pi)
                    v_fb = clamp01(p.z / target_h)
                    f_uv_pts.append((u_fb, v_fb))
            body_face_uvs.append(f_uv_pts)

    assert len(body_faces) == 13378, f"Expected 13378 raw MPFB body faces, got {len(body_faces)}"
    remapped_orig = remap_weights_to_90_bones(weights_data, body_verts, body_faces, old_to_new, rig_schema)

    # Swap detailed MPFB head for smooth sculpted featureless mannequin head
    body_verts, body_faces, uv_table, face_uvs, remapped_weights = replace_head_with_mannequin_head(
        body_verts=body_verts,
        body_faces=body_faces,
        body_face_uvs=body_face_uvs,
        remapped_weights=remapped_orig,
        target_h=target_h,
    )

    assert all(len(fv) in (3, 4) for fv in body_faces), "Unexpected non-tri/quad face in mannequin mesh"
    boundary_edges = verify_watertight_manifold(body_faces)
    assert boundary_edges == 0, f"Expected 0 boundary edges, got {boundary_edges}"
    clearance_m = verify_hand_thigh_clearance(body_verts, remapped_weights)

    z_min = min(v.z for v in body_verts)
    z_max = max(v.z for v in body_verts)
    assert abs(z_min) < 1e-6, f"Expected final Z_min=0.0, got {z_min}"
    assert abs((z_max - z_min) - target_h) < 1e-5, f"Expected final height={target_h}, got {z_max - z_min}"

    bone_names = [b["name"] for b in rig_schema["bones"]]
    bone_to_idx = {b: i for i, b in enumerate(bone_names)}
    compact_weights = [
        [[bone_to_idx[b], wt] for b, wt in wmap.items()]
        for wmap in remapped_weights
    ]
    assert all(1 <= len(w) <= 4 and abs(sum(wt for _, wt in w) - 1.0) < 1e-5 for w in compact_weights)

    bundle = {
        "format_version": "2.0.0",
        "source": (
            "MPFB2 / MakeHuman CC0 (base.obj + weights.default.json + neutral flat-chested athletic "
            "young-adult blend + procedural sculpted featureless mannequin head)"
        ),
        "license": "CC0-1.0",
        "schema_version": rig_schema["schema_version"],
        "height_m": target_h,
        "bones": bone_names,
        "vertices": [[round(v.x, 6), round(v.y, 6), round(v.z, 6)] for v in body_verts],
        "faces": body_faces,
        "uvs": uv_table,
        "face_uvs": face_uvs,
        "weights": compact_weights,
        "stats": {
            "vertex_count": len(body_verts),
            "face_count": len(body_faces),
            "boundary_edges": boundary_edges,
            "uv_count": len(uv_table),
            "height_m": round(z_max - z_min, 6),
            "z_min_m": round(z_min, 6),
            "hand_thigh_clearance_m": round(clearance_m, 4),
            "max_weights_per_vertex": max(len(w) for w in compact_weights),
        },
    }

    with gzip.open(out_path, "wt", encoding="utf-8") as gz:
        json.dump(bundle, gz, separators=(",", ":"))

    size_bytes = out_path.stat().st_size
    assert size_bytes < 1_500_000, f"Output file {out_path} ({size_bytes} bytes) exceeds 1.5 MB limit"
    print(
        f"Prepared MPFB CC0 source -> {out_path} ({size_bytes / 1024:.1f} KB): "
        f"{len(body_verts)} verts, {len(body_faces)} faces, {boundary_edges} boundary edges, "
        f"height={z_max - z_min:.4f}m, hand-thigh clearance={clearance_m:.4f}m, "
        f"max_weights={bundle['stats']['max_weights_per_vertex']}"
    )


if __name__ == "__main__":
    main()
