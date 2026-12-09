#!/usr/bin/env python3
"""Headless Blender script: convert CC0 MPFB2 base mesh + weights into canonical neutral standing body source.

Reads MakeHuman / MPFB2 CC0 data (base.obj, basemesh_vertex_groups.json, rig.default.json,
weights.default.json, and neutral athletic young-adult macrodetails targets), poses the 163-bone
MPFB armature into exact anatomical neutral standing matching schemas/rig-schema.json v2.0,
extracts the 13,380 watertight body vertices and 13,378 quad faces with UVs, remaps all 163 bone
weights onto the 90 canonical bones (top-4 per vertex, normalized to 1.0), and writes a compact
gzipped JSON source bundle (rig/mpfb_body_cc0.json.gz).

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
from collections import Counter
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


DEFAULT_MPFB_DATA = "/Users/dixon/Library/Application Support/Blender/5.2/extensions/user_default/mpfb/data"
REPO_ROOT = Path(__file__).resolve().parent.parent

MACRO_TARGETS: tuple[tuple[str, float], ...] = (
    ("universal-male-young-maxmuscle-averageweight.target.gz", 0.35),
    ("universal-male-young-averagemuscle-averageweight.target.gz", 0.15),
    ("universal-female-young-maxmuscle-averageweight.target.gz", 0.35),
    ("universal-female-young-averagemuscle-averageweight.target.gz", 0.15),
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
    targets_dir = mpfb_data / "targets" / "macrodetails"
    for fname, weight in MACRO_TARGETS:
        tpath = targets_dir / fname
        if not tpath.exists():
            raise FileNotFoundError(f"Missing MPFB macro target: {tpath}")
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

    # Extract body faces and remap vertex & UV indices cleanly
    body_faces: list[list[int]] = []
    uv_table: list[list[float]] = []
    uv_index_map: dict[int, int] = {}
    face_uvs: list[list[int]] = []

    for fv, ft in raw_faces:
        if all(vi in body_set for vi in fv):
            assert len(fv) == 4, f"Expected quad face in body mesh, got {len(fv)} verts"
            new_fv = [old_to_new[vi] for vi in fv]
            body_faces.append(new_fv)

            f_uv_idx: list[int] = []
            for new_vi, ti in zip(new_fv, ft):
                if ti is not None and 0 <= ti < len(raw_vts):
                    if ti not in uv_index_map:
                        uv_index_map[ti] = len(uv_table)
                        u, v_uv = raw_vts[ti]
                        uv_table.append([round(u, 6), round(v_uv, 6)])
                    f_uv_idx.append(uv_index_map[ti])
                else:
                    # Clean cylindrical fallback UV if vt is absent
                    p = body_verts[new_vi]
                    u_fb = 0.5 + math.atan2(p.x, -p.y) / (2.0 * math.pi)
                    v_fb = clamp01(p.z / target_h)
                    f_uv_idx.append(len(uv_table))
                    uv_table.append([round(u_fb, 6), round(v_fb, 6)])
            face_uvs.append(f_uv_idx)

    assert len(body_faces) == 13378, f"Expected 13378 body faces, got {len(body_faces)}"
    boundary_edges = verify_watertight_manifold(body_faces)
    assert boundary_edges == 0, f"Expected 0 boundary edges, got {boundary_edges}"

    remapped_weights = remap_weights_to_90_bones(weights_data, body_verts, body_faces, old_to_new, rig_schema)
    clearance_m = verify_hand_thigh_clearance(body_verts, remapped_weights)

    bone_names = [b["name"] for b in rig_schema["bones"]]
    bone_to_idx = {b: i for i, b in enumerate(bone_names)}
    compact_weights = [
        [[bone_to_idx[b], wt] for b, wt in wmap.items()]
        for wmap in remapped_weights
    ]

    bundle = {
        "format_version": "1.0.0",
        "source": "MPFB2 / MakeHuman CC0 (base.obj + weights.default.json + neutral athletic young-adult macrodetails)",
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
