#!/usr/bin/env python3
"""Headless Blender regression suite verifying base rig, muscle mask, and compiled GLB motions.

Usage:
  blender --background --python-exit-code 1 --python scripts/verify_rig.py -- \
    --dist-dir dist --schema schemas/rig-schema.json --motions-dir motions \
    --viewer-assets viewer/public/assets
"""

from __future__ import annotations

import argparse
import json
import math
import struct
import sys
import tempfile
import zlib
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.compile_motion import compile_single_motion, ease_t  # noqa: E402
from scripts.manifest_utils import validate_slim_manifest  # noqa: E402
from scripts.prop_contacts import intersecting_bones  # noqa: E402


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Verify built anatomy-rig assets in headless Blender.")
    parser.add_argument("--dist-dir", default="dist", help="Directory containing built base figure and motions/")
    parser.add_argument("--schema", default="schemas/rig-schema.json", help="Path to schemas/rig-schema.json")
    parser.add_argument("--motions-dir", default="motions", help="Directory containing source motions/*.json")
    parser.add_argument(
        "--viewer-assets",
        default=None,
        help="Optional viewer/public/assets directory to verify byte-for-byte sync",
    )
    return parser.parse_args(argv)


def _decode_png_rgb(path: Path) -> np.ndarray:
    """Decode an uncompressed-filter RGB8 PNG into an (H, W, 3) uint8 array."""
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", f"{path}: invalid PNG signature"
    pos = 8
    width = height = 0
    idat: list[bytes] = []
    while pos < len(data):
        clen = struct.unpack(">I", data[pos : pos + 4])[0]
        ctag = data[pos + 4 : pos + 8]
        cdata = data[pos + 8 : pos + 8 + clen]
        if ctag == b"IHDR":
            width, height, bit_depth, color_type, _, _, _ = struct.unpack(">IIBBBBB", cdata)
            assert (width, height, bit_depth, color_type) == (1024, 1024, 8, 2), (
                f"{path}: expected 1024x1024 RGB8 PNG, got {(width, height, bit_depth, color_type)}"
            )
        elif ctag == b"IDAT":
            idat.append(cdata)
        elif ctag == b"IEND":
            break
        pos += 12 + clen

    raw = zlib.decompress(b"".join(idat))
    arr = np.frombuffer(raw, dtype=np.uint8).reshape((height, 1 + width * 3))
    assert np.all(arr[:, 0] == 0), f"{path}: expected filter byte 0 on every scanline"
    return arr[:, 1:].reshape((height, width, 3))


def _read_glb_json(glb_path: Path) -> dict:
    raw = glb_path.read_bytes()
    jlen = struct.unpack("<I", raw[12:16])[0]
    return json.loads(raw[20 : 20 + jlen])


def _import_glb(glb_path: Path, fps: int = 30) -> tuple[bpy.types.Object, bpy.types.Object]:
    """Import a compiled .glb after setting scene fps, and validate material + pure LBS binding."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Set scene fps before importing so glTF frame indices align with keyframe timestamps.
    bpy.context.scene.render.fps = fps
    bpy.ops.import_scene.gltf(filepath=str(glb_path))

    armatures = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and len(o.data.vertices) > 1000]
    assert len(armatures) == 1, f"{glb_path.name}: expected 1 armature, got {len(armatures)}"
    assert len(meshes) == 1, f"{glb_path.name}: expected 1 body mesh, got {len(meshes)}"
    arm_obj, mesh_obj = armatures[0], meshes[0]

    mats = [m.name for m in mesh_obj.data.materials]
    assert mats == ["mat_body_shell"], f"{glb_path.name}: expected ['mat_body_shell'], got {mats}"
    arm_mods = [m for m in mesh_obj.modifiers if m.type == "ARMATURE"]
    assert arm_mods and not arm_mods[0].use_deform_preserve_volume, (
        f"{glb_path.name}: expected pure LBS armature modifier"
    )
    return arm_obj, mesh_obj


def _eval_at(fps: int, t_s: float) -> None:
    scene = bpy.context.scene
    scene.render.fps = fps
    scene.frame_set(int(round(t_s * fps)))
    bpy.context.view_layer.update()


def _dominant_verts_map(mesh_obj: bpy.types.Object) -> dict[str, list[int]]:
    vg_names = {vg.index: vg.name for vg in mesh_obj.vertex_groups}
    dom: dict[str, list[int]] = {}
    for v in mesh_obj.data.vertices:
        if v.groups:
            bn = vg_names[max(v.groups, key=lambda g: g.weight).group]
            dom.setdefault(bn, []).append(v.index)
    return dom


def _deformed_group_verts(
    mesh_obj: bpy.types.Object,
    dom_verts: dict[str, list[int]],
    group_name: str,
) -> list[Vector]:
    deps = bpy.context.evaluated_depsgraph_get()
    ev_mesh = mesh_obj.evaluated_get(deps).to_mesh()
    try:
        mw = mesh_obj.matrix_world
        return [mw @ ev_mesh.vertices[vi].co for vi in dom_verts[group_name]]
    finally:
        mesh_obj.evaluated_get(deps).to_mesh_clear()


def _assert_ankle_drift(arm_obj: bpy.types.Object, times: list[float], fps: int, label: str) -> float:
    _eval_at(fps, 0.0)
    ank_l0 = (arm_obj.matrix_world @ arm_obj.pose.bones["hindfoot_L"].head).copy()
    ank_r0 = (arm_obj.matrix_world @ arm_obj.pose.bones["hindfoot_R"].head).copy()
    max_drift = 0.0
    for t_s in times:
        _eval_at(fps, t_s)
        al = arm_obj.matrix_world @ arm_obj.pose.bones["hindfoot_L"].head
        ar = arm_obj.matrix_world @ arm_obj.pose.bones["hindfoot_R"].head
        max_drift = max(
            max_drift,
            math.hypot(al.x - ank_l0.x, al.y - ank_l0.y),
            math.hypot(ar.x - ank_r0.x, ar.y - ank_r0.y),
        )
    assert max_drift < 0.005, f"{label}: stance ankle XY drift {max_drift:.5f}m >= 0.005m"
    return max_drift


def _verify_base_rig(dist_dir: Path, rig_schema: dict) -> None:
    blend_path = dist_dir / "base-figure.blend"
    glb_path = dist_dir / "base-figure.glb"
    assert blend_path.exists(), f"Missing {blend_path}"
    assert glb_path.exists(), f"Missing {glb_path}"

    bpy.ops.wm.open_mainfile(filepath=str(blend_path))
    arm = bpy.data.objects["AnatomyRig"]
    fig = bpy.data.objects["AnatomyFigure"]

    schema_bones = [b["name"] for b in rig_schema["bones"]]
    blend_bones = [b.name for b in arm.data.bones]
    assert len(blend_bones) == len(schema_bones) == 90, f"Expected 90 bones, got {len(blend_bones)}"
    assert set(blend_bones) == set(schema_bones), "Armature bone set mismatch with rig-schema.json"

    bm = bmesh.new()
    bm.from_mesh(fig.data)
    boundary_edges = sum(1 for e in bm.edges if len(e.link_faces) != 2)
    bm.free()
    assert boundary_edges == 0, f"Base mesh is not watertight: {boundary_edges} boundary edges"

    mats = [m.name for m in fig.data.materials]
    assert mats == ["mat_body_shell"], f"Expected ['mat_body_shell'], got {mats}"
    correctives = {
        f"psd_{joint}_{side}" for side in ("L", "R")
        for joint in ("shoulder_flex", "shoulder_abd", "hip_flex", "knee_flex")
    }
    keys = fig.data.shape_keys.key_blocks
    assert set(keys.keys()) == {"Basis", *correctives, *rig_schema["shape_weights"]}, keys.keys()
    assert all(key.value == 0 for key in keys), "Expected neutral shape weights"

    counts = [len(v.groups) for v in fig.data.vertices]
    assert min(counts) >= 1 and max(counts) <= 4, f"Vertex weight count range invalid: {min(counts)}..{max(counts)}"
    n_verts = len(fig.data.vertices)
    n_faces = len(fig.data.polygons)

    _import_glb(glb_path, fps=30)
    print(
        f"[PASS] base-figure: 90 bones, {n_verts} verts, {n_faces} faces, "
        "watertight, 1 mat_body_shell, 8 PSD keys, 2 torso shapes, max 4 weights/vert"
    )


def _verify_muscle_mask(dist_dir: Path, rig_schema: dict) -> None:
    mask_path = dist_dir / "muscle-mask.png"
    assert mask_path.exists(), f"Missing {mask_path}"
    rgb = _decode_png_rgb(mask_path)
    r_chan = rgb[:, :, 0].astype(np.int32)
    primary_ids = r_chan - (r_chan // 64) * 64

    zones = rig_schema["muscle_zones"]
    assert int(primary_ids.min()) == 0 and int(primary_ids.max()) <= len(zones), (
        f"Decoded primary zone IDs out of 0..{len(zones)}: {primary_ids.min()}..{primary_ids.max()}"
    )
    min_texels = min(int(np.sum(primary_ids == idx)) for idx in range(1, len(zones) + 1))
    assert min_texels >= 1000, f"Smallest muscle zone has only {min_texels} primary texels (< 1000)"
    print(f"[PASS] muscle-mask.png: 1024x1024 RGB8 lossless, {len(zones)} zones valid (min {min_texels} texels)")


def _verify_manifest_and_glbs(dist_dir: Path, motions_dir: Path, rig_schema: dict) -> dict[str, dict]:
    manifest_path = dist_dir / "motions" / "manifest.json"
    assert manifest_path.exists(), f"Missing {manifest_path}"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    assert manifest["schema_version"] == "2.0.0", f"Unexpected schema_version {manifest.get('schema_version')}"
    assert manifest.get("muscle_mask") == "muscle-mask.png", "Manifest missing muscle_mask='muscle-mask.png'"
    assert len(manifest.get("muscle_zones", [])) == len(rig_schema["muscle_zones"]), "Manifest zone count mismatch"
    slim_errors = validate_slim_manifest(manifest)
    assert not slim_errors, f"Manifest is not slim runtime format: {slim_errors}"

    expected_slugs = {p.stem for p in motions_dir.glob("*.json")}
    by_id = {entry["id"]: entry for entry in manifest.get("motions", [])}
    assert expected_slugs == set(by_id.keys()), (
        f"Manifest motion IDs {sorted(by_id.keys())} != motions/*.json {sorted(expected_slugs)}"
    )

    for slug, entry in sorted(by_id.items()):
        glb_path = dist_dir / entry["glb"]
        assert glb_path.exists(), f"Missing compiled GLB: {glb_path}"
        assert entry.get("ground_contact") in {"both_feet", "left_foot", "right_foot", "floor", "hands_and_feet", "none"}, (
            f"{slug}: invalid ground_contact {entry.get('ground_contact')!r}"
        )
        assert entry.get("category") in {
            "strength",
            "cars",
            "pails_rails",
            "mobility",
            "locomotion",
            "articulation",
        }, f"{slug}: invalid category {entry.get('category')!r}"
        assert isinstance(entry.get("equipment"), list) and len(entry["equipment"]) >= 1, (
            f"{slug}: expected non-empty equipment list"
        )
        assert isinstance(entry.get("focus"), list) and len(entry["focus"]) >= 1, (
            f"{slug}: expected non-empty focus list"
        )
        assert entry.get("difficulty") in {"foundational", "intermediate", "advanced"}, (
            f"{slug}: invalid difficulty {entry.get('difficulty')!r}"
        )
        assert entry.get("prop") in {None, "none", "barbell", "trx", "landmine"}, (
            f"{slug}: invalid prop {entry.get('prop')!r}"
        )
        glb_json = _read_glb_json(glb_path)
        anims = glb_json.get("animations", [])
        assert len(anims) == 1, f"{slug}: expected 1 merged animation, got {len(anims)}"
        paths = {ch["target"]["path"] for ch in anims[0]["channels"]}
        assert {"rotation", "translation", "weights"} <= paths, f"{slug}: missing channels in {paths}"
        _import_glb(glb_path, fps=int(entry.get("fps", 30)))

    assert by_id["overhead-press"].get("prop") == "barbell", "overhead-press missing prop='barbell'"
    assert by_id["barbell-romanian-deadlift"].get("prop") == "barbell", "barbell-romanian-deadlift missing prop='barbell'"
    assert by_id["trx-suspension-row"].get("prop") == "trx", "trx-suspension-row missing prop='trx'"
    for slug in ("bulgarian-split-squat", "pull-up", "wall-angels", "slant-board-squat"):
        app_list = by_id[slug].get("apparatus")
        assert isinstance(app_list, list) and len(app_list) >= 1, f"{slug} missing non-empty apparatus list in manifest"

    print(
        f"[PASS] manifest & universal GLBs: {len(by_id)} motions checked "
        "(taxonomy + merged track + pure LBS + mat_body_shell)"
    )
    return by_id


def _verify_viewer_assets_sync(dist_dir: Path, viewer_assets: Path, motions: dict[str, dict]) -> None:
    rel_paths = ["base-figure.glb", "rig-schema.json", "muscle-mask.png", "motions/manifest.json"] + [
        entry["glb"] for entry in motions.values()
    ]
    for rel in rel_paths:
        src = dist_dir / rel
        dst = viewer_assets / rel
        assert dst.exists(), f"Missing synced viewer asset: {dst}"
        assert src.read_bytes() == dst.read_bytes(), f"Synced viewer asset differs from dist: {rel}"
    print(f"[PASS] viewer assets synced: {len(rel_paths)} files match {dist_dir} byte-for-byte")


def _verify_squat(dist_dir: Path, entry: dict, bone_heads: dict[str, Vector]) -> None:
    fps = int(entry["fps"])
    arm_sq, fig_sq = _import_glb(dist_dir / entry["glb"], fps=fps)
    max_drift = _assert_ankle_drift(arm_sq, [0.0, 0.5, 1.1, 1.85, 2.3, 3.5, 4.0], fps, "bodyweight-squat")

    _eval_at(fps, 1.85)
    deps = bpy.context.evaluated_depsgraph_get()
    ev_sq = fig_sq.evaluated_get(deps).to_mesh()
    try:
        parts = []
        for jname, bname in (("hip_L", "thigh_L"), ("knee_L", "shin_L")):
            rest_pt = bone_heads[bname]
            j_pose = arm_sq.matrix_world @ arm_sq.pose.bones[bname].head
            ratios = []
            for v in fig_sq.data.vertices:
                dr = (v.co - rest_pt).length
                if 0.03 < dr < 0.09:
                    dd = ((fig_sq.matrix_world @ ev_sq.vertices[v.index].co) - j_pose).length
                    ratios.append(dd / dr)
            ratios.sort()
            worst = ratios[0]
            assert worst > 0.72, f"bodyweight-squat {jname} volume ratio worst={worst:.3f} <= 0.72"
            parts.append(f"{jname}={worst:.3f}")
    finally:
        fig_sq.evaluated_get(deps).to_mesh_clear()

    print(f"[PASS] bodyweight-squat: ankle_drift={max_drift:.5f}m, volume_worst({', '.join(parts)})")


def _verify_footwork(dist_dir: Path, entry: dict) -> None:
    fps = int(entry["fps"])
    arm_fw, fig_fw = _import_glb(dist_dir / entry["glb"], fps=fps)
    _eval_at(fps, 0.0)
    ank0 = (arm_fw.matrix_world @ arm_fw.pose.bones["hindfoot_L"].head).copy()
    mf0 = (arm_fw.matrix_world @ arm_fw.pose.bones["midfoot_L"].head).copy()

    _eval_at(fps, 1.0)
    mf_dome = arm_fw.matrix_world @ arm_fw.pose.bones["midfoot_L"].head
    deps = bpy.context.evaluated_depsgraph_get()
    ev_dome = fig_fw.evaluated_get(deps).to_mesh()
    try:
        min_z = min((fig_fw.matrix_world @ v.co).z for v in ev_dome.vertices)
    finally:
        fig_fw.evaluated_get(deps).to_mesh_clear()

    arch_lift = mf_dome.z - mf0.z
    assert arch_lift > 0.010 and min_z > -0.005, f"footwork arch dome lift={arch_lift:.4f}m, min_z={min_z:.4f}m"

    _eval_at(fps, 4.4)
    heel_rise = (arm_fw.matrix_world @ arm_fw.pose.bones["hindfoot_L"].head).z - ank0.z
    assert heel_rise > 0.04, f"footwork heel rise {heel_rise:.4f}m <= 0.04m"
    print(f"[PASS] footwork-toe-articulation: arch_dome=+{arch_lift:.4f}m (min_z={min_z:.4f}m), heel_rise={heel_rise:.4f}m")


def _verify_knee_rotation(dist_dir: Path, entry: dict) -> None:
    fps = int(entry["fps"])
    arm_kn, _ = _import_glb(dist_dir / entry["glb"], fps=fps)
    _eval_at(fps, 3.8)
    _, tw_er = arm_kn.pose.bones["shin_R"].rotation_quaternion.to_swing_twist("Y")
    _eval_at(fps, 5.1)
    _, tw_ir = arm_kn.pose.bones["shin_R"].rotation_quaternion.to_swing_twist("Y")
    tib_deg = math.degrees(abs(tw_er - tw_ir))
    assert tib_deg > 25.0, f"knee-tibial-rotation range {tib_deg:.1f} deg <= 25 deg"
    print(f"[PASS] knee-tibial-rotation: R tibial ER-IR range={tib_deg:.1f} deg")


def _verify_thoracic_spine(dist_dir: Path, entry: dict) -> None:
    fps = int(entry["fps"])
    arm_th, _ = _import_glb(dist_dir / entry["glb"], fps=fps)
    _eval_at(fps, 3.7)
    segs = ("spine_thoracic_lower", "spine_thoracic_mid", "spine_thoracic_upper")
    angles = [math.degrees(arm_th.pose.bones[b].rotation_quaternion.angle) for b in segs]
    assert all(a > 8.0 for a in angles), f"thoracic segments below 8 deg: {angles}"
    print(f"[PASS] thoracic-spine-mobility: thoracic segment angles {[round(a, 1) for a in angles]}")


def _verify_overhead_press(dist_dir: Path, entry: dict, bone_heads: dict[str, Vector]) -> None:
    fps = int(entry["fps"])
    arm_op, fig_op = _import_glb(dist_dir / entry["glb"], fps=fps)
    max_drift = _assert_ankle_drift(arm_op, [1.65], fps, "overhead-press")

    _eval_at(fps, 1.65)
    stats = {}
    for side in ("L", "R"):
        ua_ang = math.degrees(arm_op.pose.bones[f"upper_arm_{side}"].rotation_quaternion.angle)
        assert ua_ang < 135.0, f"overhead-press upper_arm_{side} local angle {ua_ang:.2f} deg >= 135 deg"

        sh_rest = bone_heads[f"upper_arm_{side}"]
        sh_head = arm_op.matrix_world @ arm_op.pose.bones[f"upper_arm_{side}"].head
        deps = bpy.context.evaluated_depsgraph_get()
        ev = fig_op.evaluated_get(deps).to_mesh()
        try:
            ratios = []
            for v in fig_op.data.vertices:
                dr = (v.co - sh_rest).length
                if 0.025 < dr < 0.085:
                    dd = ((fig_op.matrix_world @ ev.vertices[v.index].co) - sh_head).length
                    ratios.append(dd / dr)
        finally:
            fig_op.evaluated_get(deps).to_mesh_clear()

        ratios.sort()
        worst, med = ratios[0], ratios[len(ratios) // 2]
        assert worst >= 0.70 and med >= 0.90, f"overhead-press {side} shoulder collapse: worst={worst:.3f}, med={med:.3f}"
        stats[side] = f"worst={worst:.3f}/med={med:.3f}"
    print(f"[PASS] overhead-press: ankle_drift={max_drift:.5f}m, shoulder({stats['L']}, {stats['R']})")


def _verify_hand_grip(dist_dir: Path, entry: dict) -> None:
    fps = int(entry["fps"])
    arm_hg, fig_hg = _import_glb(dist_dir / entry["glb"], fps=fps)
    dom_verts = _dominant_verts_map(fig_hg)
    _assert_ankle_drift(arm_hg, [1.1, 2.2, 3.3, 4.4, 5.4, 6.4], fps, "hand-grip-articulation")

    # Precision pinch (t = 2.2s)
    _eval_at(fps, 2.2)
    pinch_gaps = {}
    for side in ("L", "R"):
        th_pts = _deformed_group_verts(fig_hg, dom_verts, f"thumb_03_{side}")
        ix_pts = _deformed_group_verts(fig_hg, dom_verts, f"index_03_{side}")
        gap = min((a - b).length for a in th_pts for b in ix_pts)
        assert gap < 0.006, f"hand-grip {side} pinch gap {gap*100:.2f}cm >= 0.60cm"
        pinch_gaps[side] = gap
    assert abs(pinch_gaps["L"] - pinch_gaps["R"]) < 0.002, f"Pinch asymmetry: {pinch_gaps}"

    # Cylindrical bar grip (t = 3.3s)
    _eval_at(fps, 3.3)
    for side in ("L", "R"):
        th_pts = _deformed_group_verts(fig_hg, dom_verts, f"thumb_03_{side}")
        mid_pts = _deformed_group_verts(fig_hg, dom_verts, f"middle_02_{side}")
        gap = min((a - b).length for a in th_pts for b in mid_pts)
        assert gap < 0.015, f"hand-grip {side} bar grip gap {gap*100:.2f}cm >= 1.50cm"

    # Full clenched fist (t = 4.4s)
    _eval_at(fps, 4.4)
    fist_metrics: dict[str, dict[str, float | list[float]]] = {}
    for side, sx in (("L", 1.0), ("R", -1.0)):
        h_pb = arm_hg.pose.bones[f"hand_{side}"]
        to_rest_hand = (arm_hg.matrix_world @ h_pb.bone.matrix_local) @ (arm_hg.matrix_world @ h_pb.matrix).inverted()
        palm_pts = [
            to_rest_hand @ p
            for p in _deformed_group_verts(fig_hg, dom_verts, f"hand_{side}")
            + _deformed_group_verts(fig_hg, dom_verts, f"palm_pinky_{side}")
        ]

        min_dorsal_margin = float("inf")
        for fn in ("index_03", "middle_03", "ring_03", "pinky_03"):
            fpts = [to_rest_hand @ p for p in _deformed_group_verts(fig_hg, dom_verts, f"{fn}_{side}")]
            tip_p = max(fpts, key=lambda p: sx * p.x)
            near = [p for p in palm_pts if abs(p.y - tip_p.y) < 0.018 and abs(p.z - tip_p.z) < 0.025]
            assert near, f"{side} {fn}: no local dorsal palm reference vertices"
            margin = max(sx * p.x for p in near) - (sx * tip_p.x)
            assert margin >= 0.010, f"{side} {fn} fist dorsal margin {margin*100:.2f}cm < 1.00cm"
            min_dorsal_margin = min(min_dorsal_margin, margin)

        th2 = _deformed_group_verts(fig_hg, dom_verts, f"thumb_02_{side}")
        th3 = _deformed_group_verts(fig_hg, dom_verts, f"thumb_03_{side}")
        idx2 = _deformed_group_verts(fig_hg, dom_verts, f"index_02_{side}")
        mid2 = _deformed_group_verts(fig_hg, dom_verts, f"middle_02_{side}")
        rng2 = _deformed_group_verts(fig_hg, dom_verts, f"ring_02_{side}")
        pnk2 = _deformed_group_verts(fig_hg, dom_verts, f"pinky_02_{side}")
        pnk3 = _deformed_group_verts(fig_hg, dom_verts, f"pinky_03_{side}")

        th2_r, th3_r = [to_rest_hand @ p for p in th2], [to_rest_hand @ p for p in th3]
        idx2_r, mid2_r = [to_rest_hand @ p for p in idx2], [to_rest_hand @ p for p in mid2]
        rng2_r, pnk2_r = [to_rest_hand @ p for p in rng2], [to_rest_hand @ p for p in pnk2]
        pnk3_r = [to_rest_hand @ p for p in pnk3]

        ygaps = [
            min(p.y for p in mid2_r) - max(p.y for p in idx2_r),
            min(p.y for p in rng2_r) - max(p.y for p in mid2_r),
            min(p.y for p in pnk2_r) - max(p.y for p in rng2_r),
        ]
        for pair_name, yg in zip(("index-middle", "middle-ring", "ring-pinky"), ygaps):
            assert yg <= 0.0015, f"{side} {pair_name} 02 Y-gap {yg*100:.2f}cm > 0.15cm"

        d_ti = min((a - b).length for a in th2 for b in idx2)
        d_tm = min((a - b).length for a in th3 for b in mid2)
        d_rp = min((a - b).length for a in rng2 for b in pnk2)
        assert d_ti <= 0.0045, f"{side} d(thumb_02, index_02)={d_ti*100:.2f}cm > 0.45cm"
        assert d_tm <= 0.0025, f"{side} d(thumb_03, middle_02)={d_tm*100:.2f}cm > 0.25cm"
        assert d_rp <= 0.0030, f"{side} d(ring_02, pinky_02)={d_rp*100:.2f}cm > 0.30cm"

        pnk_xdiff = abs(min(sx * p.x for p in pnk2_r) - min(sx * p.x for p in rng2_r))
        assert pnk_xdiff <= 0.006, f"{side} pinky_02 frontX diff vs ring_02={pnk_xdiff*100:.2f}cm > 0.60cm"
        assert max(p.y for p in pnk3_r) <= 0.022, f"{side} pinky_03 ulnar Ymax={max(p.y for p in pnk3_r):+.4f} > 0.022"
        assert min(sx * p.x for p in th2_r) < min(sx * p.x for p in idx2_r) - 0.008, (
            f"{side} thumb_02 not in front of index_02"
        )
        assert min(sx * p.x for p in th3_r) < min(sx * p.x for p in mid2_r) - 0.008, (
            f"{side} thumb_03 not in front of middle_02"
        )
        assert max(p.y for p in th3_r) >= -0.005, f"{side} thumb_03 Ymax={max(p.y for p in th3_r):+.4f} < -0.005"

        fist_metrics[side] = {
            "dors_cm": round(min_dorsal_margin * 100.0, 2),
            "d_ti_cm": round(d_ti * 100.0, 2),
            "d_tm_cm": round(d_tm * 100.0, 2),
            "d_rp_cm": round(d_rp * 100.0, 2),
            "ygaps_cm": [round(g * 100.0, 2) for g in ygaps],
        }

    for key in ("dors_cm", "d_ti_cm", "d_tm_cm", "d_rp_cm"):
        assert abs(float(fist_metrics["L"][key]) - float(fist_metrics["R"][key])) < 0.05, (
            f"Fist L/R asymmetry on {key}: {fist_metrics}"
        )
    assert all(
        abs(a - b) < 0.05
        for a, b in zip(fist_metrics["L"]["ygaps_cm"], fist_metrics["R"]["ygaps_cm"])  # type: ignore[arg-type]
    ), f"Fist Y-gap L/R asymmetry: {fist_metrics}"

    print(
        f"[PASS] hand-grip-articulation: pinch={pinch_gaps['L']*100:.2f}cm, "
        f"fist_dorsal={fist_metrics['L']['dors_cm']}cm, Ygaps={fist_metrics['L']['ygaps_cm']}cm"
    )


def _deformed_min_z(mesh_obj: bpy.types.Object) -> float:
    deps = bpy.context.evaluated_depsgraph_get()
    ev_mesh = mesh_obj.evaluated_get(deps).to_mesh()
    try:
        mw = mesh_obj.matrix_world
        return min((mw @ v.co).z for v in ev_mesh.vertices)
    finally:
        mesh_obj.evaluated_get(deps).to_mesh_clear()


def _bone_head_world(arm_obj: bpy.types.Object, bone_name: str) -> Vector:
    return (arm_obj.matrix_world @ arm_obj.pose.bones[bone_name].head).copy()


def _chain_bend_deg(
    arm_obj: bpy.types.Object,
    prox: str,
    mid: str,
    dist: str,
) -> float:
    p0 = _bone_head_world(arm_obj, prox)
    p1 = _bone_head_world(arm_obj, mid)
    p2 = _bone_head_world(arm_obj, dist)
    return math.degrees((p1 - p0).angle(p2 - p1))


def _verify_push_up(dist_dir: Path, entry: dict) -> None:
    fps = int(entry["fps"])
    arm_pu, fig_pu = _import_glb(dist_dir / entry["glb"], fps=fps)
    dom_verts = _dominant_verts_map(fig_pu)
    hand_idxs = [
        vi
        for gn, idxs in dom_verts.items()
        if gn.startswith(("hand_", "thumb_", "index_", "middle_", "ring_", "pinky_"))
        for vi in idxs
    ]
    foot_idxs = [vi for gn, idxs in dom_verts.items() if gn.startswith(("forefoot_", "toe_")) for vi in idxs]
    chest_idxs = [vi for gn, idxs in dom_verts.items() if gn.startswith("spine_thoracic_") for vi in idxs]
    head_idxs = [vi for gn, idxs in dom_verts.items() if gn == "head" for vi in idxs]
    inner_l_idxs = [
        vi
        for gn, idxs in dom_verts.items()
        if gn.endswith("_L") and gn.startswith(("thigh_twist_", "shin_", "forefoot_", "toe_"))
        for vi in idxs
    ]

    _eval_at(fps, 0.0)
    hl0 = _bone_head_world(arm_pu, "hand_L")
    hr0 = _bone_head_world(arm_pu, "hand_R")
    fl0 = _bone_head_world(arm_pu, "forefoot_L")
    fr0 = _bone_head_world(arm_pu, "forefoot_R")
    ff_mid0 = (fl0 + fr0) * 0.5
    pelvis_top_z = _bone_head_world(arm_pu, "pelvis").z

    times = [0.0, 0.4, 0.8, 1.2, 1.65, 2.15, 3.1, 4.0]
    max_hand_drift = 0.0
    max_foot_mid_drift = 0.0
    max_forearm_tilt = 0.0
    down = Vector((0.0, 0.0, -1.0))

    for t_s in times:
        _eval_at(fps, t_s)
        hl = _bone_head_world(arm_pu, "hand_L")
        hr = _bone_head_world(arm_pu, "hand_R")
        fl = _bone_head_world(arm_pu, "forefoot_L")
        fr = _bone_head_world(arm_pu, "forefoot_R")
        ff_mid = (fl + fr) * 0.5

        d_h = max((hl - hl0).length, (hr - hr0).length)
        d_f_mid = (ff_mid - ff_mid0).length
        d_f = max((fl - fl0).length, (fr - fr0).length)
        max_hand_drift = max(max_hand_drift, d_h)
        max_foot_mid_drift = max(max_foot_mid_drift, d_f_mid)
        assert d_h < 0.003, f"push-up t={t_s}: hand XYZ drift {d_h:.5f}m >= 0.003m"
        assert d_f_mid < 0.003, f"push-up t={t_s}: forefoot midpoint XYZ drift {d_f_mid:.5f}m >= 0.003m"
        assert d_f < 0.012, f"push-up t={t_s}: forefoot per-side XYZ drift {d_f:.5f}m >= 0.012m"
        assert abs(fl.x - fr.x) < 0.14, f"push-up t={t_s}: forefoot stance width {abs(fl.x - fr.x):.3f}m >= 0.14m"

        for side in ("L", "R"):
            fa_dir = (_bone_head_world(arm_pu, f"hand_{side}") - _bone_head_world(arm_pu, f"forearm_{side}")).normalized()
            fa_tilt = math.degrees(fa_dir.angle(down))
            max_forearm_tilt = max(max_forearm_tilt, fa_tilt)
            assert fa_tilt < 14.0, f"push-up t={t_s} {side}: forearm tilt {fa_tilt:.1f} deg >= 14 deg"

        th_pb = arm_pu.pose.bones["spine_thoracic_upper"]
        hd_pb = arm_pu.pose.bones["head"]
        th_dir = ((arm_pu.matrix_world @ th_pb.tail) - (arm_pu.matrix_world @ th_pb.head)).normalized()
        hd_dir = ((arm_pu.matrix_world @ hd_pb.tail) - (arm_pu.matrix_world @ hd_pb.head)).normalized()
        # Account for rest-pose thoracic (+4.8 deg) vs cranium (-3.1 deg) axis offset (~0.137); zero extension keeps delta <= 0.125
        assert hd_dir.z <= th_dir.z + 0.125, (
            f"push-up t={t_s}: cervical extension detected head.z={hd_dir.z:.3f} vs thoracic.z={th_dir.z:.3f}"
        )

        deps = bpy.context.evaluated_depsgraph_get()
        ev = fig_pu.evaluated_get(deps).to_mesh()
        mw = fig_pu.matrix_world
        try:
            min_hand_z = min((mw @ ev.vertices[i].co).z for i in hand_idxs)
            min_foot_z = min((mw @ ev.vertices[i].co).z for i in foot_idxs)
            min_all_z = min((mw @ v.co).z for v in ev.vertices)
            min_inner_x = min((mw @ ev.vertices[i].co).x for i in inner_l_idxs)
            min_head_z = min((mw @ ev.vertices[i].co).z for i in head_idxs)
        finally:
            fig_pu.evaluated_get(deps).to_mesh_clear()

        assert abs(min_hand_z) < 0.008, f"push-up t={t_s}: hand min_z={min_hand_z:.4f}m out of [-0.008, 0.008]"
        assert abs(min_foot_z) < 0.008, f"push-up t={t_s}: foot min_z={min_foot_z:.4f}m out of [-0.008, 0.008]"
        assert min_all_z > -0.008, f"push-up t={t_s}: mesh floor clip min_z={min_all_z:.4f}m <= -0.008"
        assert min_head_z > 0.015, f"push-up t={t_s}: head floor clearance min_z={min_head_z:.4f}m <= 0.015m"
        assert min_inner_x > -0.005, f"push-up t={t_s}: L leg crossed midline min_x={min_inner_x:.4f}m"

    _eval_at(fps, 1.65)
    pelvis_bot_z = _bone_head_world(arm_pu, "pelvis").z
    pu_drop = pelvis_top_z - pelvis_bot_z
    assert pu_drop > 0.14, f"push-up pelvis drop {pu_drop:.3f}m <= 0.14m"

    sh_l = _bone_head_world(arm_pu, "upper_arm_L")
    elb_l = _bone_head_world(arm_pu, "forearm_L")
    elbow_lat = abs(elb_l.x - sh_l.x)
    sh_fwd = elb_l.y - sh_l.y
    assert elbow_lat < 0.08, f"push-up t=1.65 elbow lateral flare {elbow_lat:.3f}m >= 0.08m"
    assert sh_fwd > 0.14, f"push-up t=1.65 shoulder forward reach {sh_fwd:.3f}m <= 0.14m"

    deps = bpy.context.evaluated_depsgraph_get()
    ev = fig_pu.evaluated_get(deps).to_mesh()
    try:
        min_chest_z = min((fig_pu.matrix_world @ ev.vertices[i].co).z for i in chest_idxs)
    finally:
        fig_pu.evaluated_get(deps).to_mesh_clear()
    assert min_chest_z > 0.02, f"push-up t=1.65 chest clearance {min_chest_z:.4f}m <= 0.02m"

    print(
        f"[PASS] push-up: hand_drift={max_hand_drift:.4f}m, foot_mid_drift={max_foot_mid_drift:.4f}m, "
        f"fa_tilt={max_forearm_tilt:.1f}deg, drop={pu_drop:.3f}m, chest_z={min_chest_z:.3f}m, "
        f"elbow_lat={elbow_lat:.3f}m, sh_fwd={sh_fwd:.3f}m"
    )


def _verify_torso_support(dist_dir: Path, rig_schema: dict) -> None:
    # This prone pose puts the abdomen on the floor. Applying shapes only after
    # grounding would leave the mesh below the support at peak excursion.
    abdomen, ribs = "abdominal_excursion", "lateral_rib_expansion"
    dofs = {
        "pelvis_anterior_tilt": 86, "neck_flexion": -35,
        "hip_flexion_L": -10, "hip_flexion_R": -10, "knee_flexion_L": 30, "knee_flexion_R": 30,
        "shoulder_abduction_L": 90, "shoulder_abduction_R": 90,
    }
    motion = {
        "id": "torso-support", "name": "Torso support", "fps": 24, "duration_s": 2, "ground_contact": "floor",
        "keyframes": [
            {"t": 0, "dofs": dofs},
            {"t": 1, "dofs": dofs, "shape_weights": {abdomen: 1, ribs: 0.5}, "easing": "linear"},
            {"t": 2, "dofs": dofs},
        ],
    }
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "torso-support.json"
        path.write_text(json.dumps(motion))
        compile_single_motion((dist_dir / "base-figure.blend").resolve(), rig_schema, path, path.parent)
        arm, fig = _import_glb(path.with_suffix(".glb"), fps=24)
        heights = []
        for t, expected in [(0, 0), (0.25, 0.25), (1, 1), (1.25, 0.84375), (2, 0)]:
            _eval_at(24, t)
            keys = fig.data.shape_keys.key_blocks
            assert abs(keys[abdomen].value - expected) < 1e-5, (t, abdomen)
            assert abs(keys[ribs].value - expected / 2) < 1e-5, (t, ribs)
            assert abs(_deformed_min_z(fig)) < 0.0001, f"Torso missed floor at {t}s"
            heights.append(_bone_head_world(arm, "pelvis").z)
        assert heights[2] - heights[0] > 0.007 and abs(heights[-1] - heights[0]) < 1e-5, heights
    print("[PASS] combined torso weights and floor contact")


def _verify_floor_motions(dist_dir: Path, by_id: dict[str, dict]) -> None:
    # 1. 90-90-hip-pails-rails
    fps = int(by_id["90-90-hip-pails-rails"]["fps"])
    arm_pr, fig_pr = _import_glb(dist_dir / by_id["90-90-hip-pails-rails"]["glb"], fps=fps)
    pr_times = [0.0, 1.6, 3.0, 4.4, 5.4, 7.0]
    _eval_at(fps, 0.0)
    pr_anchors = {
        **{f"knee_{s}": _bone_head_world(arm_pr, f"shin_{s}") for s in ("L", "R")},
        **{f"ankle_{s}": _bone_head_world(arm_pr, f"hindfoot_{s}") for s in ("L", "R")},
    }
    pr_shin_drift = 0.0
    for t_s in pr_times:
        _eval_at(fps, t_s)
        mz = _deformed_min_z(fig_pr)
        assert abs(mz) < 0.008, f"90-90-hip-pails-rails t={t_s}: floor min_z={mz:.4f}m out of [-0.008, 0.008]"
        for s in ("L", "R"):
            dk = (_bone_head_world(arm_pr, f"shin_{s}") - pr_anchors[f"knee_{s}"]).length
            da = (_bone_head_world(arm_pr, f"hindfoot_{s}") - pr_anchors[f"ankle_{s}"]).length
            pr_shin_drift = max(pr_shin_drift, dk, da)
    assert pr_shin_drift < 0.02, f"90-90-hip-pails-rails shin drift {pr_shin_drift:.4f}m >= 0.02m"
    _eval_at(fps, 0.0)
    q0 = arm_pr.pose.bones["pelvis"].rotation_quaternion.copy()
    _eval_at(fps, 4.4)
    q44 = arm_pr.pose.bones["pelvis"].rotation_quaternion.copy()
    pr_hinge_deg = math.degrees(q0.rotation_difference(q44).angle)
    assert pr_hinge_deg > 20.0, f"90-90-hip-pails-rails pelvis hinge {pr_hinge_deg:.1f} deg <= 20 deg"

    # 2. shin-box-switch
    fps = int(by_id["shin-box-switch"]["fps"])
    arm_sb, fig_sb = _import_glb(dist_dir / by_id["shin-box-switch"]["glb"], fps=fps)
    sb_seated_times = [0.0, 1.3, 2.4, 4.4, 5.5, 6.6]
    sb_times = [0.0, 1.3, 2.4, 3.4, 4.4, 5.5, 6.6]
    for t_s in sb_times:
        _eval_at(fps, t_s)
        mz = _deformed_min_z(fig_sb)
        assert abs(mz) < 0.008, f"shin-box-switch t={t_s}: floor min_z={mz:.4f}m out of [-0.008, 0.008]"
    for t_s in sb_seated_times:
        _eval_at(fps, t_s)
        pz = _bone_head_world(arm_sb, "pelvis").z
        assert pz < 0.25, f"shin-box-switch t={t_s}: seated pelvis bounce z={pz:.3f}m >= 0.25m"
    for t_s in [0.65, 1.85, 4.95, 6.05]:
        _eval_at(fps, t_s)
        mz = _deformed_min_z(fig_sb)
        assert mz > -0.015, f"shin-box-switch t={t_s}: sweep plunge min_z={mz:.4f}m <= -0.015m"
    _eval_at(fps, 2.4)
    sb_k24 = {s: _bone_head_world(arm_sb, f"shin_{s}") for s in ("L", "R")}
    sb_knee_drift = 0.0
    for t_s in [2.4, 3.4, 4.4]:
        _eval_at(fps, t_s)
        for s in ("L", "R"):
            sb_knee_drift = max(sb_knee_drift, (_bone_head_world(arm_sb, f"shin_{s}") - sb_k24[s]).length)
    assert sb_knee_drift < 0.025, f"shin-box-switch 90R->rise knee drift {sb_knee_drift:.4f}m >= 0.025m"

    _eval_at(fps, 0.0)
    rel_l0 = _bone_head_world(arm_sb, "shin_L") - _bone_head_world(arm_sb, "pelvis")
    _eval_at(fps, 2.4)
    rel_r24 = _bone_head_world(arm_sb, "shin_R") - _bone_head_world(arm_sb, "pelvis")
    assert rel_l0.x * rel_r24.x <= 0.01 and abs(rel_l0.y - rel_r24.y) < 0.12, (
        f"shin-box-switch t=0 L vs t=2.4 R mirror mismatch: L0={rel_l0}, R24={rel_r24}"
    )
    _eval_at(fps, 3.4)
    sb_rise_z = _bone_head_world(arm_sb, "pelvis").z
    assert sb_rise_z > 0.45, f"shin-box-switch t=3.4 pelvis rise {sb_rise_z:.3f}m <= 0.45m"

    print(
        f"[PASS] floor motions: 90/90 hinge={pr_hinge_deg:.1f} deg shin_drift={pr_shin_drift*1000:.1f}mm, "
        f"shin-box rise={sb_rise_z:.3f}m knee_drift={sb_knee_drift*1000:.1f}mm"
    )


def _verify_phase3b_standing_motions(
    dist_dir: Path,
    by_id: dict[str, dict],
    bone_heads: dict[str, Vector],
) -> None:
    # 1. barbell-romanian-deadlift
    fps = int(by_id["barbell-romanian-deadlift"]["fps"])
    arm_rdl, _ = _import_glb(dist_dir / by_id["barbell-romanian-deadlift"]["glb"], fps=fps)
    rdl_drift = _assert_ankle_drift(arm_rdl, [0.0, 1.4, 2.0, 2.45, 3.55, 4.2], fps, "barbell-romanian-deadlift")
    _eval_at(fps, 0.0)
    q_pelv0 = arm_rdl.pose.bones["pelvis"].rotation_quaternion.copy()
    _eval_at(fps, 2.0)
    q_pelv2 = arm_rdl.pose.bones["pelvis"].rotation_quaternion.copy()
    rdl_pitch_deg = math.degrees(q_pelv0.rotation_difference(q_pelv2).angle)
    assert rdl_pitch_deg > 50.0, f"barbell-romanian-deadlift pelvis pitch {rdl_pitch_deg:.1f} deg <= 50 deg"

    # 2. split-squat (front hindfoot_L flat + rear forefoot_R planted pivot)
    fps = int(by_id["split-squat"]["fps"])
    arm_ss, _ = _import_glb(dist_dir / by_id["split-squat"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    ss_l0 = _bone_head_world(arm_ss, "hindfoot_L")
    ss_ff_r0 = _bone_head_world(arm_ss, "forefoot_R")
    ss_drift = 0.0
    for t_s in [0.0, 1.5, 1.95, 2.4, 4.2]:
        _eval_at(fps, t_s)
        al = _bone_head_world(arm_ss, "hindfoot_L")
        ffr = _bone_head_world(arm_ss, "forefoot_R")
        d_l = math.hypot(al.x - ss_l0.x, al.y - ss_l0.y)
        d_r = math.hypot(ffr.x - ss_ff_r0.x, ffr.y - ss_ff_r0.y)
        assert d_l < 0.005, f"split-squat t={t_s}: front hindfoot_L XY drift {d_l:.5f}m >= 0.005m"
        assert d_r < 0.008, f"split-squat t={t_s}: rear forefoot_R XY drift {d_r:.5f}m >= 0.008m"
        ss_drift = max(ss_drift, d_l, d_r)
    _eval_at(fps, 1.95)
    ss_knee_l = _chain_bend_deg(arm_ss, "thigh_L", "shin_L", "hindfoot_L")
    ss_rear_knee_z = _bone_head_world(arm_ss, "shin_R").z
    assert ss_knee_l > 80.0, f"split-squat t=1.95 L knee bend {ss_knee_l:.1f} deg <= 80 deg"
    assert ss_rear_knee_z > 0.04, f"split-squat t=1.95 R knee z={ss_rear_knee_z:.3f}m <= 0.04m"

    # 3. trx-suspension-row
    fps = int(by_id["trx-suspension-row"]["fps"])
    arm_trx, _ = _import_glb(dist_dir / by_id["trx-suspension-row"]["glb"], fps=fps)
    trx_drift = _assert_ankle_drift(arm_trx, [0.0, 1.45, 2.0, 4.0], fps, "trx-suspension-row")
    _eval_at(fps, 0.0)
    reach0 = (_bone_head_world(arm_trx, "hand_L") - _bone_head_world(arm_trx, "spine_thoracic_upper")).length
    _eval_at(fps, 1.45)
    reach1 = (_bone_head_world(arm_trx, "hand_L") - _bone_head_world(arm_trx, "spine_thoracic_upper")).length
    trx_elb_l = _chain_bend_deg(arm_trx, "upper_arm_L", "forearm_L", "hand_L")
    assert trx_elb_l > 80.0 and (reach0 - reach1) > 0.15, (
        f"trx-suspension-row pull weak: elbow={trx_elb_l:.1f} deg, pull_delta={reach0 - reach1:.3f}m"
    )

    # 4. shoulder-car
    car = by_id["shoulder-car"]
    fps = int(car["fps"])
    arm_sc, _ = _import_glb(dist_dir / car["glb"], fps=fps)
    sc_drift = _assert_ankle_drift(arm_sc, [p["t"] for p in car["phases"]], fps, car["id"])
    starts = {}
    for phase in car["phases"]:
        starts.setdefault(phase["label"], round(phase["t"] * fps))

    # Trace both sweeps from overhead to extension. In Blender +Y is posterior.
    sc_overhead_deg = 180.0
    for high, back in (("High turn", "To your side"), ("Press down", "Peel open")):
        first, last = starts[high], starts[back]
        step = 1 if first < last else -1
        elbow_y = wrist_y = -math.inf
        for frame in range(first, last + step, step):
            _eval_at(fps, frame / fps)
            shoulder = _bone_head_world(arm_sc, "upper_arm_R")
            arm = _bone_head_world(arm_sc, "forearm_R") - shoulder
            wrist = _bone_head_world(arm_sc, "hand_R") - shoulder
            if frame == first:
                elevation = math.degrees(arm.angle(Vector((0, 0, -1))))
                sc_overhead_deg = min(sc_overhead_deg, elevation)
            if frame == last:
                assert arm.normalized().y > 0.15, f"shoulder-car {back}: missing extension"
            forward = max(elbow_y - arm.y, wrist_y - wrist.y)
            assert forward < 0.005, f"shoulder-car {high}: forward sweep {forward:.3f}m at frame {frame}"
            elbow_y = max(elbow_y, arm.y)
            wrist_y = max(wrist_y, wrist.y)
    assert sc_overhead_deg >= 150.0, f"shoulder-car overhead reach {sc_overhead_deg:.1f} deg"

    # 5. hip-car (left-leg single stance)
    fps = int(by_id["hip-car"]["fps"])
    arm_hc, _ = _import_glb(dist_dir / by_id["hip-car"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    ank_l0 = _bone_head_world(arm_hc, "hindfoot_L")
    hc_drift = 0.0
    for t_s in [0.0, 1.0, 1.9, 2.8, 3.7, 4.9, 6.4]:
        _eval_at(fps, t_s)
        al = _bone_head_world(arm_hc, "hindfoot_L")
        hc_drift = max(hc_drift, math.hypot(al.x - ank_l0.x, al.y - ank_l0.y))
    assert hc_drift < 0.005, f"hip-car L stance ankle drift {hc_drift:.5f}m >= 0.005m"

    def _r_thigh_dir(t_s: float) -> Vector:
        _eval_at(fps, t_s)
        return (_bone_head_world(arm_hc, "shin_R") - _bone_head_world(arm_hc, "thigh_R")).normalized()

    d_flex = _r_thigh_dir(1.0)
    d_abd = _r_thigh_dir(1.9)
    d_ext = _r_thigh_dir(3.7)
    hc_span_deg = math.degrees(d_flex.angle(d_ext))
    assert d_flex.y < -0.35 and d_abd.x < -0.35 and d_ext.y > 0.15 and hc_span_deg > 45.0, (
        f"hip-car sweep failed: flex={tuple(round(v, 2) for v in d_flex)}, "
        f"abd={tuple(round(v, 2) for v in d_abd)}, ext={tuple(round(v, 2) for v in d_ext)}, span={hc_span_deg:.1f}"
    )

    # 6. cossack-squat-flow (planted foot flat + extended leg heel-rocked without IK clamp)
    fps = int(by_id["cossack-squat-flow"]["fps"])
    arm_cs, _ = _import_glb(dist_dir / by_id["cossack-squat-flow"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    cs_l0 = _bone_head_world(arm_cs, "hindfoot_L")
    cs_r0 = _bone_head_world(arm_cs, "hindfoot_R")
    l1_l = (bone_heads["shin_L"] - bone_heads["thigh_L"]).length
    l2_l = (bone_heads["hindfoot_L"] - bone_heads["shin_L"]).length
    l1_r = (bone_heads["shin_R"] - bone_heads["thigh_R"]).length
    l2_r = (bone_heads["hindfoot_R"] - bone_heads["shin_R"]).length
    max_stretch = 0.0
    cs_drift = 0.0
    for t_s, planted_is_l in ((1.6, True), (4.2, False)):
        _eval_at(fps, t_s)
        al = _bone_head_world(arm_cs, "hindfoot_L")
        ar = _bone_head_world(arm_cs, "hindfoot_R")
        if planted_is_l:
            d_p = math.hypot(al.x - cs_l0.x, al.y - cs_l0.y)
            d_x_ext = abs(ar.x - cs_r0.x)
        else:
            d_p = math.hypot(ar.x - cs_r0.x, ar.y - cs_r0.y)
            d_x_ext = abs(al.x - cs_l0.x)
        assert d_p < 0.005, f"cossack-squat-flow t={t_s}: planted ankle drift {d_p:.5f}m >= 0.005m"
        assert d_x_ext < 0.015, f"cossack-squat-flow t={t_s}: extended heel X slide {d_x_ext:.5f}m >= 0.015m"
        cs_drift = max(cs_drift, d_p)
        str_l = (al - _bone_head_world(arm_cs, "thigh_L")).length / (l1_l + l2_l)
        str_r = (ar - _bone_head_world(arm_cs, "thigh_R")).length / (l1_r + l2_r)
        max_stretch = max(max_stretch, str_l, str_r)
        assert str_l < 0.995 and str_r < 0.995, (
            f"cossack-squat-flow t={t_s}: leg over-stretched str_L={str_l:.4f}, str_R={str_r:.4f} (>= 0.995)"
        )

    print(
        f"[PASS] standing motions: rdl={rdl_pitch_deg:.1f}deg (drift={rdl_drift:.4f}), "
        f"split-sq={ss_knee_l:.1f}deg (z={ss_rear_knee_z:.3f}, drift={ss_drift:.4f}), "
        f"trx={trx_elb_l:.1f}deg (drift={trx_drift:.4f}), "
        f"sh-car={sc_overhead_deg:.1f}deg (drift={sc_drift:.4f}), "
        f"hip-car={hc_span_deg:.1f}deg (drift={hc_drift:.4f}), "
        f"cossack max_stretch={max_stretch:.4f} (drift={cs_drift:.4f})"
    )


def _bone_world_delta(arm_obj: bpy.types.Object, bname: str) -> Matrix:
    mw = arm_obj.matrix_world.to_3x3()
    pb = arm_obj.pose.bones[bname]
    return mw @ pb.matrix.to_3x3() @ pb.bone.matrix_local.to_3x3().inverted() @ mw.inverted()


def _palm_surface_world(arm_obj: bpy.types.Object, side: str) -> Vector:
    sx = 1.0 if side == "L" else -1.0
    p_hand = _bone_head_world(arm_obj, f"hand_{side}")
    p_mid = _bone_head_world(arm_obj, f"middle_01_{side}")
    nrm = (_bone_world_delta(arm_obj, f"hand_{side}") @ Vector((-sx, 0.0, 0.0))).normalized()
    return p_hand * 0.6 + p_mid * 0.4 + nrm * 0.014


def _self_pin_landmark_world(arm_obj: bpy.types.Object, target: str, offset_m: Vector) -> Vector:
    side = target[-1]
    if target.startswith("foot_"):
        r_mat = _bone_world_delta(arm_obj, f"midfoot_{side}")
        pos = (_bone_head_world(arm_obj, f"midfoot_{side}") + _bone_head_world(arm_obj, f"forefoot_{side}")) * 0.5
        nrm = (r_mat @ Vector((0.0, 0.0, 1.0))).normalized()
        clearance = 0.032
    elif target.startswith("shin_"):
        r_mat = _bone_world_delta(arm_obj, f"shin_{side}")
        pos = (_bone_head_world(arm_obj, f"shin_{side}") + _bone_head_world(arm_obj, f"hindfoot_{side}")) * 0.5
        nrm = (r_mat @ Vector((0.0, -1.0, 0.0))).normalized()
        clearance = 0.048
    elif target.startswith("knee_"):
        r_mat = _bone_world_delta(arm_obj, f"shin_{side}")
        pos = _bone_head_world(arm_obj, f"patella_{side}")
        nrm = (r_mat @ Vector((0.0, -1.0, 0.0))).normalized()
        clearance = 0.028
    elif target.startswith("hip_"):
        sx = 1.0 if side == "L" else -1.0
        r_mat = _bone_world_delta(arm_obj, "pelvis")
        pos = _bone_head_world(arm_obj, "pelvis") + r_mat @ Vector((sx * 0.145, 0.0, 0.040))
        nrm = (r_mat @ Vector((sx, 0.0, 0.0))).normalized()
        clearance = 0.015
    else:
        raise ValueError(f"Unsupported verify target: {target}")
    return pos + nrm * clearance + (r_mat @ offset_m)


def _verify_self_pin_motions(dist_dir: Path, by_id: dict[str, dict], bone_heads: dict[str, Vector]) -> None:
    arm_len_r = (
        (bone_heads["forearm_R"] - bone_heads["upper_arm_R"]).length
        + (bone_heads["hand_R"] - bone_heads["forearm_R"]).length
    )
    arm_len_l = (
        (bone_heads["forearm_L"] - bone_heads["upper_arm_L"]).length
        + (bone_heads["hand_L"] - bone_heads["forearm_L"]).length
    )

    # 1. worlds-greatest-stretch (planted R hand + feet with L elbow->foot reach and thoracic rotation)
    fps = int(by_id["worlds-greatest-stretch"]["fps"])
    arm_wg, fig_wg = _import_glb(dist_dir / by_id["worlds-greatest-stretch"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    fl0 = _bone_head_world(arm_wg, "hindfoot_L")
    fr0 = _bone_head_world(arm_wg, "hindfoot_R")
    hr0 = _bone_head_world(arm_wg, "hand_R")
    max_fl_d = max_fr_d = max_hr_d = max_str_r = 0.0
    for t_s in [0.0, 1.4, 2.4, 3.8, 4.8, 6.4]:
        _eval_at(fps, t_s)
        mz = _deformed_min_z(fig_wg)
        assert abs(mz) < 0.015, f"worlds-greatest-stretch t={t_s}: floor min_z={mz:.4f}m out of [-0.015, 0.015]"
        fl_d = (_bone_head_world(arm_wg, "hindfoot_L") - fl0).length
        fr_d = (_bone_head_world(arm_wg, "hindfoot_R") - fr0).length
        hr_d = (_bone_head_world(arm_wg, "hand_R") - hr0).length
        assert fl_d < 0.015 and fr_d < 0.015 and hr_d < 0.015, (
            f"worlds-greatest-stretch t={t_s}: pin drift fl={fl_d:.4f}, fr={fr_d:.4f}, hr={hr_d:.4f} (>= 0.015m)"
        )
        max_fl_d = max(max_fl_d, fl_d)
        max_fr_d = max(max_fr_d, fr_d)
        max_hr_d = max(max_hr_d, hr_d)
        str_r = (_bone_head_world(arm_wg, "hand_R") - _bone_head_world(arm_wg, "upper_arm_R")).length / arm_len_r
        assert str_r < 0.995, f"worlds-greatest-stretch t={t_s}: arm_R over-stretched str_R={str_r:.4f} (>= 0.995)"
        max_str_r = max(max_str_r, str_r)

    max_elb_err = 0.0
    for t_s in (1.4, 2.4):
        _eval_at(fps, t_s)
        tgt = _self_pin_landmark_world(arm_wg, "foot_L", Vector((0.02, 0.0, 0.015)))
        elb_err = (_bone_head_world(arm_wg, "forearm_L") - tgt).length
        assert elb_err < 0.015, f"worlds-greatest-stretch t={t_s}: elbow_L->foot_L err={elb_err:.4f}m >= 0.015m"
        max_elb_err = max(max_elb_err, elb_err)

    for t_s in (3.8, 4.8):
        _eval_at(fps, t_s)
        hl_z = _bone_head_world(arm_wg, "hand_L").z
        assert hl_z > 1.05, f"worlds-greatest-stretch t={t_s}: overhead hand_L.z={hl_z:.3f}m <= 1.05m"

    # 2. seated-shin-grab-stretch (seated 90/90 base + cross-body shin/hip/foot/knee grabs)
    fps = int(by_id["seated-shin-grab-stretch"]["fps"])
    arm_ss, fig_ss = _import_glb(dist_dir / by_id["seated-shin-grab-stretch"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    ss_anchors = {s: (_bone_head_world(arm_ss, f"shin_{s}"), _bone_head_world(arm_ss, f"hindfoot_{s}")) for s in ("L", "R")}
    sh_dir_0 = _bone_head_world(arm_ss, "upper_arm_L") - _bone_head_world(arm_ss, "upper_arm_R")
    sh_dir_0.z = 0.0
    sh_dir_0.normalize()

    max_shin_d = max_ss_str_r = max_ss_str_l = 0.0
    for t_s in [0.0, 1.2, 2.6, 5.0, 6.8, 8.0]:
        _eval_at(fps, t_s)
        mz = _deformed_min_z(fig_ss)
        assert abs(mz) < 0.008, f"seated-shin-grab-stretch t={t_s}: floor min_z={mz:.4f}m out of [-0.008, 0.008]"
        pz = _bone_head_world(arm_ss, "pelvis").z
        assert pz < 0.25, f"seated-shin-grab-stretch t={t_s}: pelvis.z={pz:.3f}m >= 0.25m"
        for s in ("L", "R"):
            dk = (_bone_head_world(arm_ss, f"shin_{s}") - ss_anchors[s][0]).length
            da = (_bone_head_world(arm_ss, f"hindfoot_{s}") - ss_anchors[s][1]).length
            assert dk < 0.020 and da < 0.020, (
                f"seated-shin-grab-stretch t={t_s}: shin_{s} drift knee={dk:.4f}, ank={da:.4f} (>= 0.020m)"
            )
            max_shin_d = max(max_shin_d, dk, da)
        sr = (_bone_head_world(arm_ss, "hand_R") - _bone_head_world(arm_ss, "upper_arm_R")).length / arm_len_r
        sl = (_bone_head_world(arm_ss, "hand_L") - _bone_head_world(arm_ss, "upper_arm_L")).length / arm_len_l
        assert sr < 0.995 and sl < 0.995, (
            f"seated-shin-grab-stretch t={t_s}: arm stretch str_R={sr:.4f}, str_L={sl:.4f} (>= 0.995)"
        )
        max_ss_str_r = max(max_ss_str_r, sr)
        max_ss_str_l = max(max_ss_str_l, sl)

    max_pin_err = 0.0
    for t_s in (1.2, 2.6, 6.8):
        _eval_at(fps, t_s)
        tgt_shin = _self_pin_landmark_world(arm_ss, "shin_L", Vector((-0.03, 0.0, 0.0)))
        err_hr = (_palm_surface_world(arm_ss, "R") - tgt_shin).length
        assert err_hr < 0.015, f"seated-shin-grab-stretch t={t_s}: hand_R->shin_L err={err_hr:.4f}m >= 0.015m"
        max_pin_err = max(max_pin_err, err_hr)

    # A touch pin puts the palm centre, not the palm skin, on the target.
    for t_s, hip_offset in ((1.2, (-0.0008, 0.0362, 0.0261)), (2.6, (0.0023, 0.018, 0.0678))):
        _eval_at(fps, t_s)
        palm_l = _bone_head_world(arm_ss, "hand_L") * 0.6 + _bone_head_world(arm_ss, "middle_01_L") * 0.4
        err_hl = (palm_l - _self_pin_landmark_world(arm_ss, "hip_L", Vector(hip_offset))).length
        assert err_hl < 0.015, f"seated-shin-grab-stretch t={t_s}: hand_L->hip_L err={err_hl:.4f}m >= 0.015m"
        max_pin_err = max(max_pin_err, err_hl)

    _eval_at(fps, 5.0)
    err_hr_foot = (
        _palm_surface_world(arm_ss, "R") - _self_pin_landmark_world(arm_ss, "foot_L", Vector((0.0, 0.0, 0.018)))
    ).length
    err_hl_knee = (
        _palm_surface_world(arm_ss, "L") - _self_pin_landmark_world(arm_ss, "knee_L", Vector((-0.032, 0.0, 0.0)))
    ).length
    assert err_hr_foot < 0.015, f"seated-shin-grab-stretch t=5.0: hand_R->foot_L err={err_hr_foot:.4f}m >= 0.015m"
    assert err_hl_knee < 0.015, f"seated-shin-grab-stretch t=5.0: hand_L->knee_L err={err_hl_knee:.4f}m >= 0.015m"
    max_pin_err = max(max_pin_err, err_hr_foot, err_hl_knee)

    _eval_at(fps, 2.6)
    sh_dir_26 = _bone_head_world(arm_ss, "upper_arm_L") - _bone_head_world(arm_ss, "upper_arm_R")
    sh_dir_26.z = 0.0
    sh_dir_26.normalize()
    ss_rot_deg = math.degrees(sh_dir_0.angle(sh_dir_26))
    assert ss_rot_deg >= 30.0, f"seated-shin-grab-stretch t=2.6: thoracic rotation {ss_rot_deg:.1f}deg < 30.0deg"

    print(
        f"[PASS] self_pin motions: wgs=(elb={max_elb_err:.4f}m, fl={max_fl_d:.4f}, fr={max_fr_d:.4f}, hr={max_hr_d:.4f}, str_R={max_str_r:.3f}), "
        f"shin-grab=(pin_err={max_pin_err:.4f}m, shin_drift={max_shin_d:.4f}, rot={ss_rot_deg:.1f}deg, str={max_ss_str_r:.3f}/{max_ss_str_l:.3f})"
    )


def _group_plane_min_signed_dist(
    fig_obj: bpy.types.Object,
    prefixes: tuple[str, ...],
    side_suffix: str,
    origin: Vector,
    normal: Vector,
) -> float:
    vg = {g.index: g.name for g in fig_obj.vertex_groups}
    deps = bpy.context.evaluated_depsgraph_get()
    ev = fig_obj.evaluated_get(deps).to_mesh()
    mw = fig_obj.matrix_world
    n = normal.normalized()
    try:
        dists = [
            ((mw @ ev.vertices[v.index].co) - origin).dot(n)
            for v in fig_obj.data.vertices
            if v.groups
            and vg[max(v.groups, key=lambda g: g.weight).group].startswith(prefixes)
            and vg[max(v.groups, key=lambda g: g.weight).group].endswith(side_suffix)
        ]
        return min(dists)
    finally:
        fig_obj.evaluated_get(deps).to_mesh_clear()


def _verify_apparatus_motions(dist_dir: Path, by_id: dict[str, dict], bone_heads: dict[str, Vector]) -> None:
    leg_len_l = (
        (bone_heads["shin_L"] - bone_heads["thigh_L"]).length
        + (bone_heads["hindfoot_L"] - bone_heads["shin_L"]).length
    )
    leg_len_r = (
        (bone_heads["shin_R"] - bone_heads["thigh_R"]).length
        + (bone_heads["hindfoot_R"] - bone_heads["shin_R"]).length
    )
    arm_len_l = (
        (bone_heads["forearm_L"] - bone_heads["upper_arm_L"]).length
        + (bone_heads["hand_L"] - bone_heads["forearm_L"]).length
    )
    arm_len_r = (
        (bone_heads["forearm_R"] - bone_heads["upper_arm_R"]).length
        + (bone_heads["hand_R"] - bone_heads["forearm_R"]).length
    )

    # 1. bulgarian-split-squat (floor foot_L + bench instep foot_R)
    fps = int(by_id["bulgarian-split-squat"]["fps"])
    arm_bs, fig_bs = _import_glb(dist_dir / by_id["bulgarian-split-squat"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    bs_fl0 = _bone_head_world(arm_bs, "hindfoot_L")
    bs_hr0 = _bone_head_world(arm_bs, "hindfoot_R")
    foot_prefixes = ("hindfoot_", "midfoot_", "forefoot_", "toe_")
    bs_fl_d = bs_hr_d = bs_bench_err = 0.0
    for t_s in [0.0, 1.0, 1.7, 2.4, 3.4, 4.4]:
        _eval_at(fps, t_s)
        mz = _deformed_min_z(fig_bs)
        assert abs(mz) < 0.008, f"bulgarian-split-squat t={t_s}: floor min_z={mz:.4f}m out of [-0.008, 0.008]"
        fl_d = (_bone_head_world(arm_bs, "hindfoot_L") - bs_fl0).length
        hr_d = (_bone_head_world(arm_bs, "hindfoot_R") - bs_hr0).length
        assert fl_d < 0.005 and hr_d < 0.005, (
            f"bulgarian-split-squat t={t_s}: foot drift L={fl_d:.4f}, R={hr_d:.4f} (>= 0.005m)"
        )
        bs_fl_d = max(bs_fl_d, fl_d)
        bs_hr_d = max(bs_hr_d, hr_d)
        fz_r = _group_plane_min_signed_dist(fig_bs, foot_prefixes, "_R", Vector((0.0, 0.54, 0.44)), Vector((0.0, 0.0, 1.0)))
        assert -0.008 < fz_r < 0.015, f"bulgarian-split-squat t={t_s}: bench instep gap {fz_r:.4f}m out of [-0.008, 0.015]"
        bs_bench_err = max(bs_bench_err, abs(fz_r))
        str_l = (_bone_head_world(arm_bs, "hindfoot_L") - _bone_head_world(arm_bs, "thigh_L")).length / leg_len_l
        str_r = (_bone_head_world(arm_bs, "hindfoot_R") - _bone_head_world(arm_bs, "thigh_R")).length / leg_len_r
        assert str_l < 0.995 and str_r < 0.995, (
            f"bulgarian-split-squat t={t_s}: leg stretch str_L={str_l:.4f}, str_R={str_r:.4f} (>= 0.995)"
        )
    _eval_at(fps, 1.7)
    bs_knee_l = 180.0 - math.degrees(
        (_bone_head_world(arm_bs, "thigh_L") - _bone_head_world(arm_bs, "shin_L")).angle(
            _bone_head_world(arm_bs, "hindfoot_L") - _bone_head_world(arm_bs, "shin_L")
        )
    )
    bs_rear_kz = _bone_head_world(arm_bs, "shin_R").z
    assert bs_knee_l >= 85.0 and bs_rear_kz > 0.04, (
        f"bulgarian-split-squat depth/clearance failed: kL={bs_knee_l:.1f}deg, rear_knee_z={bs_rear_kz:.3f}m"
    )

    # 2. pull-up (hanging bar grip root lift)
    fps = int(by_id["pull-up"]["fps"])
    arm_pu, fig_pu = _import_glb(dist_dir / by_id["pull-up"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    pu_hl0 = _bone_head_world(arm_pu, "hand_L")
    pu_hr0 = _bone_head_world(arm_pu, "hand_R")
    pu_pz0 = _bone_head_world(arm_pu, "pelvis").z
    pu_drift = 0.0
    for t_s in [0.0, 0.6, 1.8, 2.5, 3.5, 4.4]:
        _eval_at(fps, t_s)
        d_hl = (_bone_head_world(arm_pu, "hand_L") - pu_hl0).length
        d_hr = (_bone_head_world(arm_pu, "hand_R") - pu_hr0).length
        assert d_hl < 0.002 and d_hr < 0.002, (
            f"pull-up t={t_s}: bar grip drift L={d_hl:.5f}m, R={d_hr:.5f}m (>= 0.002m)"
        )
        pu_drift = max(pu_drift, d_hl, d_hr)
        mz = _deformed_min_z(fig_pu)
        assert mz > 0.05, f"pull-up t={t_s}: floor clearance min_z={mz:.3f}m <= 0.05m"
        str_l = (_bone_head_world(arm_pu, "hand_L") - _bone_head_world(arm_pu, "upper_arm_L")).length / arm_len_l
        str_r = (_bone_head_world(arm_pu, "hand_R") - _bone_head_world(arm_pu, "upper_arm_R")).length / arm_len_r
        assert str_l < 0.995 and str_r < 0.995, (
            f"pull-up t={t_s}: arm stretch str_L={str_l:.4f}, str_R={str_r:.4f} (>= 0.995)"
        )
    _eval_at(fps, 1.8)
    pu_rise = _bone_head_world(arm_pu, "pelvis").z - pu_pz0
    pu_head_top = (arm_pu.matrix_world @ arm_pu.pose.bones["head"].tail).z
    assert pu_rise >= 0.35 and pu_head_top > 2.22, (
        f"pull-up top failed: pelvis_rise={pu_rise:.3f}m, head_top={pu_head_top:.3f}m"
    )

    # 3. wall-angels (coupled elbow + wrist glide along vertical wall)
    fps = int(by_id["wall-angels"]["fps"])
    arm_wa, fig_wa = _import_glb(dist_dir / by_id["wall-angels"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    wa_fl0 = _bone_head_world(arm_wa, "hindfoot_L")
    wa_fr0 = _bone_head_world(arm_wa, "hindfoot_R")
    wa_wr_zs: list[float] = []
    wa_max_y_err = wa_max_torso_y = 0.0
    vg_wa = {g.index: g.name for g in fig_wa.vertex_groups}
    torso_bones = {
        "pelvis",
        "spine_lumbar_lower",
        "spine_lumbar_upper",
        "spine_thoracic_lower",
        "spine_thoracic_mid",
        "spine_thoracic_upper",
        "head",
    }
    torso_vidxs = [
        v.index
        for v in fig_wa.data.vertices
        if v.groups and vg_wa[max(v.groups, key=lambda g: g.weight).group] in torso_bones
    ]
    for t_s in [0.0, 1.4, 2.6, 3.4, 4.3, 5.2]:
        _eval_at(fps, t_s)
        fl_d = (_bone_head_world(arm_wa, "hindfoot_L") - wa_fl0).length
        fr_d = (_bone_head_world(arm_wa, "hindfoot_R") - wa_fr0).length
        assert fl_d < 0.005 and fr_d < 0.005, f"wall-angels t={t_s}: foot drift {fl_d:.4f}/{fr_d:.4f} >= 0.005m"
        for side in ("L", "R"):
            elb_y = _bone_head_world(arm_wa, f"forearm_{side}").y
            wr_y = _bone_head_world(arm_wa, f"hand_{side}").y
            # The wall face is at y=0.125. Check joint depth separately from skin contact.
            err_e = abs((0.125 - elb_y) - 0.0565)
            err_w = abs((0.125 - wr_y) - 0.0295)
            assert err_e < 0.005 and err_w < 0.005, (
                f"wall-angels t={t_s} {side}: wall clearance err elb={err_e:.4f}m, wr={err_w:.4f}m"
            )
            wa_max_y_err = max(wa_max_y_err, err_e, err_w)
            str_a = (_bone_head_world(arm_wa, f"hand_{side}") - _bone_head_world(arm_wa, f"upper_arm_{side}")).length / (
                arm_len_l if side == "L" else arm_len_r
            )
            assert str_a < 0.995, f"wall-angels t={t_s} {side}: arm stretch={str_a:.4f} >= 0.995"
        wa_wr_zs.append(_bone_head_world(arm_wa, "hand_L").z)
        deps = bpy.context.evaluated_depsgraph_get()
        ev = fig_wa.evaluated_get(deps).to_mesh()
        try:
            max_ty = max((fig_wa.matrix_world @ ev.vertices[i].co).y for i in torso_vidxs)
        finally:
            fig_wa.evaluated_get(deps).to_mesh_clear()
        assert max_ty <= 0.120, f"wall-angels t={t_s}: torso clipped wall max_y={max_ty:.4f}m > 0.120m"
        wa_max_torso_y = max(wa_max_torso_y, max_ty)
    wa_travel = max(wa_wr_zs) - min(wa_wr_zs)
    assert wa_travel >= 0.35, f"wall-angels wrist vertical travel {wa_travel:.3f}m < 0.35m"

    # 4. slant-board-squat (both soles on 20-deg wedge)
    fps = int(by_id["slant-board-squat"]["fps"])
    arm_sb, fig_sb = _import_glb(dist_dir / by_id["slant-board-squat"]["glb"], fps=fps)
    _eval_at(fps, 0.0)
    sb_fl0 = _bone_head_world(arm_sb, "hindfoot_L")
    sb_fr0 = _bone_head_world(arm_sb, "hindfoot_R")
    sb_pz0 = _bone_head_world(arm_sb, "pelvis").z
    wedge_theta = math.radians(20.0)
    wedge_rise = 0.42 * math.tan(wedge_theta)
    wedge_lip = max(0.008, 0.165 - wedge_rise)
    wedge_orig = Vector((0.0, -0.08, wedge_lip + 0.5 * wedge_rise))
    wedge_n = Vector((0.0, -math.sin(wedge_theta), math.cos(wedge_theta)))
    sb_drift = sb_plane_err = 0.0
    for t_s in [0.0, 1.0, 1.7, 2.4, 3.4, 4.4]:
        _eval_at(fps, t_s)
        fl_d = (_bone_head_world(arm_sb, "hindfoot_L") - sb_fl0).length
        fr_d = (_bone_head_world(arm_sb, "hindfoot_R") - sb_fr0).length
        assert fl_d < 0.005 and fr_d < 0.005, f"slant-board-squat t={t_s}: ankle drift {fl_d:.4f}/{fr_d:.4f} >= 0.005m"
        sb_drift = max(sb_drift, fl_d, fr_d)
        for suf in ("_L", "_R"):
            p_err = _group_plane_min_signed_dist(fig_sb, foot_prefixes, suf, wedge_orig, wedge_n)
            assert abs(p_err) < 0.008, f"slant-board-squat t={t_s} foot{suf}: wedge plane dist {p_err:.4f}m >= 0.008m"
            sb_plane_err = max(sb_plane_err, abs(p_err))
        str_l = (_bone_head_world(arm_sb, "hindfoot_L") - _bone_head_world(arm_sb, "thigh_L")).length / leg_len_l
        str_r = (_bone_head_world(arm_sb, "hindfoot_R") - _bone_head_world(arm_sb, "thigh_R")).length / leg_len_r
        assert str_l < 0.995 and str_r < 0.995, (
            f"slant-board-squat t={t_s}: leg stretch {str_l:.4f}/{str_r:.4f} >= 0.995"
        )
    _eval_at(fps, 1.7)
    sb_drop = sb_pz0 - _bone_head_world(arm_sb, "pelvis").z
    sb_knee_l = 180.0 - math.degrees(
        (_bone_head_world(arm_sb, "thigh_L") - _bone_head_world(arm_sb, "shin_L")).angle(
            _bone_head_world(arm_sb, "hindfoot_L") - _bone_head_world(arm_sb, "shin_L")
        )
    )
    assert sb_drop >= 0.35 and sb_knee_l >= 115.0, (
        f"slant-board-squat depth failed: drop={sb_drop:.3f}m, knee_L={sb_knee_l:.1f}deg"
    )

    print(
        f"[PASS] apparatus motions: bulgarian=(fl={bs_fl_d:.4f}, bench={bs_bench_err:.4f}m, kL={bs_knee_l:.1f}deg), "
        f"pull-up=(grip_drift={pu_drift:.5f}m, rise={pu_rise:.3f}m, head_top={pu_head_top:.3f}m), "
        f"wall-angels=(wall_err={wa_max_y_err:.4f}m, travel={wa_travel:.3f}m, torso_y={wa_max_torso_y:.4f}m), "
        f"slant-board=(drift={sb_drift:.4f}m, plane_err={sb_plane_err:.4f}m, k={sb_knee_l:.1f}deg)"
    )


def _verify_phase7_library_motions(dist_dir: Path, by_id: dict, bone_heads: dict[str, Vector]) -> None:
    expected_accessories = {
        "dowel-shoulder-passthrough": [("dowel", "both_hands")],
        "dumbbell-lateral-raise": [("dumbbell", "both_hands")],
        "single-arm-dumbbell-row": [("dumbbell", "hand_R")],
        "kettlebell-goblet-squat": [("kettlebell", "both_hands"), ("thigh_band", "thighs")],
        "kettlebell-swing": [("kettlebell", "both_hands")],
        "indian-club-shoulder-circles": [("indian_club", "both_hands")],
        "single-indian-club-mill": [("indian_club", "hand_R")],
        "banded-glute-bridge": [("thigh_band", "thighs")],
    }
    library_ids = list(expected_accessories.keys()) + [
        "yoga-block-lunge-reach",
        "double-yoga-block-pike-fold",
        "cervical-car",
        "cat-cow",
    ]
    for mid in library_ids:
        assert mid in by_id, f"Missing Phase 7 library motion in manifest: {mid}"
    for mid, pairs in expected_accessories.items():
        actual = [(a.get("kind"), a.get("attach")) for a in by_id[mid].get("accessories", [])]
        assert actual == pairs, f"{mid}: expected manifest accessories {pairs}, got {actual}"

    arm_len_l = (bone_heads["hand_L"] - bone_heads["upper_arm_L"]).length
    arm_len_r = (bone_heads["hand_R"] - bone_heads["upper_arm_R"]).length

    def _check_min_z(fig_obj, label: str, t_s: float) -> float:
        mz = _deformed_min_z(fig_obj)
        assert mz > -0.012, f"{label} t={t_s}: floor clipping min_z={mz:.4f}m"
        return mz

    def _palm_center(arm_obj, side: str) -> Vector:
        w = _bone_head_world(arm_obj, f"hand_{side}")
        m = _bone_head_world(arm_obj, f"middle_01_{side}")
        i = _bone_head_world(arm_obj, f"index_01_{side}")
        p = _bone_head_world(arm_obj, f"pinky_01_{side}")
        fd = (m - w).normalized()
        rd = (i - p).normalized()
        pn = fd.cross(rd).normalized() if side == "L" else rd.cross(fd).normalized()
        return w.lerp(m, 0.7) + pn * 0.022

    # 1. Dowel shoulder passthrough
    m = by_id["dowel-shoulder-passthrough"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hl_z, hl_y = [], []
    for t_s in (0.0, 1.1, 2.4, 3.8):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hl = _bone_head_world(arm_obj, "hand_L")
        hl_z.append(hl.z)
        hl_y.append(hl.y)
    assert max(hl_z) > 1.70, f"dowel passthrough overhead height too low: {max(hl_z):.3f}m"
    assert max(hl_y) > 0.15, f"dowel passthrough behind-back Y too small: {max(hl_y):.3f}m"

    # 2. Dumbbell lateral raise
    m = by_id["dumbbell-lateral-raise"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hl_z = []
    for t_s in (0.0, 1.3, 2.2):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hl_z.append(_bone_head_world(arm_obj, "hand_L").z)
    assert max(hl_z) - min(hl_z) >= 0.40, f"dumbbell lateral raise lift too small: {max(hl_z) - min(hl_z):.3f}m"

    # 3. Single-arm dumbbell row (bench surface pin on hand_L)
    m = by_id["single-arm-dumbbell-row"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hr_z = []
    row_bench_err = 0.0
    for t_s in (0.0, 1.35, 2.1, 4.0):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hl = _bone_head_world(arm_obj, "hand_L")
        ua_l = _bone_head_world(arm_obj, "upper_arm_L")
        stretch_l = (hl - ua_l).length / arm_len_l
        assert stretch_l < 0.995, f"single-arm row t={t_s}: left arm saturated stretch={stretch_l:.4f}"
        row_bench_err = max(row_bench_err, abs(hl.z - 0.635))
        hr_z.append(_bone_head_world(arm_obj, "hand_R").z)
    assert row_bench_err < 0.020, f"single-arm row hand_L bench z error too high: {row_bench_err:.4f}m"
    assert max(hr_z) - min(hr_z) >= 0.14, f"single-arm row pull travel too small: {max(hr_z) - min(hr_z):.3f}m"

    # 4. Kettlebell goblet squat
    m = by_id["kettlebell-goblet-squat"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    pz = []
    for t_s in (0.0, 1.65, 2.3):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        pz.append(_bone_head_world(arm_obj, "pelvis").z)
        assert _bone_head_world(arm_obj, "hindfoot_L").z < 0.12, f"goblet squat t={t_s}: foot_L lifted"
        assert _bone_head_world(arm_obj, "hindfoot_R").z < 0.12, f"goblet squat t={t_s}: foot_R lifted"
        goblet_span = (_palm_center(arm_obj, "L") - _palm_center(arm_obj, "R")).length
        assert 0.13 <= goblet_span <= 0.20, f"goblet squat t={t_s}: palm horn grip span={goblet_span:.3f}m"
    assert max(pz) - min(pz) >= 0.32, f"goblet squat depth too shallow: {max(pz) - min(pz):.3f}m"

    # 5. Kettlebell swing
    m = by_id["kettlebell-swing"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hy = []
    for t_s in (0.0, 0.9, 1.3, m["duration_s"]):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hy.append(_bone_head_world(arm_obj, "hand_L").y)
        swing_span = (_palm_center(arm_obj, "L") - _palm_center(arm_obj, "R")).length
        assert 0.07 <= swing_span <= 0.13, f"kettlebell swing t={t_s}: palm bar grip span={swing_span:.3f}m"
    assert max(hy) - min(hy) >= 0.30, f"kettlebell swing Y arc too small: {max(hy) - min(hy):.3f}m"

    # The hands must keep moving through the middle of the downswing.
    _eval_at(m["fps"], 1.3)
    drop_start = _bone_head_world(arm_obj, "hand_L")
    _eval_at(m["fps"], 1.4)
    assert drop_start.z - _bone_head_world(arm_obj, "hand_L").z > 0.08, "kettlebell stalls on the drop"

    # 6. Indian club shoulder circles (double)
    m = by_id["indian-club-shoulder-circles"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hz = []
    for t_s in (0.0, 1.1, 2.2, 3.4):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hz.append(_bone_head_world(arm_obj, "hand_L").z)
    assert max(hz) - min(hz) >= 0.45, f"double indian club circle height range too small: {max(hz) - min(hz):.3f}m"

    # 7. Single Indian club mill
    m = by_id["single-indian-club-mill"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hr_z, elb_r_z = [], []
    for t_s in (0.0, 1.1, 2.3, 3.6):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hr_z.append(_bone_head_world(arm_obj, "hand_R").z)
        elb_r_z.append(_bone_head_world(arm_obj, "forearm_R").z)
        assert _bone_head_world(arm_obj, "hand_L").z <= 1.15, "single mill left arm should stay lowered"
    assert max(hr_z) >= 1.45 and max(elb_r_z) >= 1.55, (
        f"single mill halo height too low: hand={max(hr_z):.3f}m, elbow={max(elb_r_z):.3f}m"
    )

    # 8. Banded glute bridge
    m = by_id["banded-glute-bridge"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    _eval_at(m["fps"], 0.0)
    _check_min_z(fig_obj, m["id"], 0.0)
    p_bot = _bone_head_world(arm_obj, "pelvis").z
    _eval_at(m["fps"], 1.8)
    _check_min_z(fig_obj, m["id"], 1.8)
    p_peak = _bone_head_world(arm_obj, "pelvis").z
    hf_l_z = _bone_head_world(arm_obj, "hindfoot_L").z
    hf_r_z = _bone_head_world(arm_obj, "hindfoot_R").z
    bridge_rise = p_peak - p_bot
    assert bridge_rise >= 0.08, f"glute bridge pelvis rise too small: {bridge_rise:.3f}m"
    assert hf_l_z < 0.18 and hf_r_z < 0.18, f"glute bridge feet lifted: L={hf_l_z:.3f}m R={hf_r_z:.3f}m"

    # 9. Yoga block lunge reach
    m = by_id["yoga-block-lunge-reach"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hl_z = []
    block_r_err = 0.0
    for t_s in (0.0, 1.8, 3.0, 5.2):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hr = _bone_head_world(arm_obj, "hand_R")
        ua_r = _bone_head_world(arm_obj, "upper_arm_R")
        stretch_r = (hr - ua_r).length / arm_len_r
        assert 0.97 < stretch_r < 0.995, f"yoga-block-lunge-reach t={t_s}: support arm stretch={stretch_r:.4f}"
        assert _chain_bend_deg(arm_obj, "thigh_R", "shin_R", "hindfoot_R") < 12, "back knee collapsed"
        block_r_err = max(block_r_err, abs(hr.z - 0.265))
        hl_z.append(_bone_head_world(arm_obj, "hand_L").z)
    assert block_r_err < 0.020, f"yoga-block-lunge-reach hand_R block z err too high: {block_r_err:.4f}m"
    assert max(hl_z) - min(hl_z) >= 0.35, f"yoga-block-lunge-reach reach range too small: {max(hl_z) - min(hl_z):.3f}m"

    # 10. Double yoga block pike fold
    m = by_id["double-yoga-block-pike-fold"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    _eval_at(m["fps"], 0.0)
    _check_min_z(fig_obj, m["id"], 0.0)
    pike_top_z = _bone_head_world(arm_obj, "hand_L").z
    assert pike_top_z > 1.75, f"double-block pike overhead reach too low: {pike_top_z:.3f}m"
    _eval_at(m["fps"], 2.6)
    _check_min_z(fig_obj, m["id"], 2.6)
    hl = _bone_head_world(arm_obj, "hand_L")
    hr = _bone_head_world(arm_obj, "hand_R")
    ua_l = _bone_head_world(arm_obj, "upper_arm_L")
    ua_r = _bone_head_world(arm_obj, "upper_arm_R")
    stretch_l = (hl - ua_l).length / arm_len_l
    stretch_r = (hr - ua_r).length / arm_len_r
    assert stretch_l < 0.995 and stretch_r < 0.995, f"double-block pike saturated stretch L={stretch_l:.4f} R={stretch_r:.4f}"
    pike_block_err = max(abs(hl.z - 0.265), abs(hr.z - 0.265))
    assert pike_block_err < 0.020, f"double-block pike hand z error too high: {pike_block_err:.4f}m"

    # 11. Cervical CAR
    m = by_id["cervical-car"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hx, hy = [], []
    for t_s in (0.0, 1.0, 2.2, 3.4, 4.6, 5.8):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hd = _bone_head_world(arm_obj, "head")
        hx.append(hd.x)
        hy.append(hd.y)
    assert max(hx) - min(hx) >= 0.06, f"cervical CAR lateral excursion too small: {max(hx) - min(hx):.3f}m"
    assert max(hy) - min(hy) >= 0.05, f"cervical CAR sagittal excursion too small: {max(hy) - min(hy):.3f}m"

    # 12. Cat-Cow
    m = by_id["cat-cow"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    cat_thor_z = 0.0
    cow_thor_z = 0.0
    for t_s in (0.0, 1.5, 2.8, 4.2, 5.6):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hl = _bone_head_world(arm_obj, "hand_L")
        hr = _bone_head_world(arm_obj, "hand_R")
        assert hl.z < 0.06 and hr.z < 0.06, f"cat-cow t={t_s}: hands lifted L={hl.z:.3f}m R={hr.z:.3f}m"
        assert _bone_head_world(arm_obj, "hindfoot_L").z < 0.14, f"cat-cow t={t_s}: shin/ankle L lifted"
        assert _bone_head_world(arm_obj, "hindfoot_R").z < 0.14, f"cat-cow t={t_s}: shin/ankle R lifted"
        ua_l = _bone_head_world(arm_obj, "upper_arm_L")
        ua_r = _bone_head_world(arm_obj, "upper_arm_R")
        assert (hl - ua_l).length / arm_len_l < 0.995, f"cat-cow t={t_s}: left arm saturated"
        assert (hr - ua_r).length / arm_len_r < 0.995, f"cat-cow t={t_s}: right arm saturated"
        tz = _bone_head_world(arm_obj, "spine_thoracic_mid").z
        if abs(t_s - 1.5) < 1e-3:
            cat_thor_z = tz
        elif abs(t_s - 4.2) < 1e-3:
            cow_thor_z = tz
    cat_cow_arch = cat_thor_z - cow_thor_z
    assert cat_cow_arch >= 0.05, f"cat-cow thoracic flexion-extension arch too small: {cat_cow_arch:.3f}m"

    print(
        f"[PASS] phase7 library motions (12 clips): row_bench_err={row_bench_err:.4f}m, "
        f"bridge_rise={bridge_rise:.3f}m, lunge_block_err={block_r_err:.4f}m, "
        f"pike_block_err={pike_block_err:.4f}m, cat_cow_arch={cat_cow_arch:.3f}m"
    )


def _verify_phase8_hip_brief_motions(
    dist_dir: Path, by_id: dict[str, dict], bone_heads: dict[str, Vector]
) -> None:
    """Verify the 9 coached hip brief exercises and their pole/sandbag/step interactions."""
    expected_accessories: dict[str, list[tuple[str, str]]] = {
        "seated-hip-ir-liftoff": [("yoga_block", "between_knees")],
        "kickstand-kettlebell-deadlift": [("kettlebell", "hand_L")],
        "single-hip-step-bridge": [("sandbag", "hip_L")],
        "suitcase-step-and-balance": [("kettlebell", "hand_L")],
        "suitcase-carry": [("kettlebell", "hand_L")],
    }
    expected_apparatus: dict[str, list[str]] = {
        "seated-hip-ir-liftoff": ["bench", "yoga_block", "yoga_block"],
        "two-pole-single-leg-hip-opener": ["pole", "pole"],
        "single-hip-step-bridge": ["box"],
        "side-lying-adduction-extension": ["box", "yoga_block", "yoga_block"],
    }
    phase8_ids = [
        "seated-hip-ir-liftoff",
        "modified-90-90-liftoff-rollover",
        "two-pole-single-leg-hip-opener",
        "kickstand-kettlebell-deadlift",
        "kickstand-hip-hinge",
        "single-hip-step-bridge",
        "suitcase-step-and-balance",
        "suitcase-carry",
        "side-lying-adduction-extension",
    ]
    for mid in phase8_ids:
        assert mid in by_id, f"Missing Phase 8 hip brief motion in manifest: {mid}"
    for mid, pairs in expected_accessories.items():
        actual = [(a.get("kind"), a.get("attach")) for a in by_id[mid].get("accessories", [])]
        assert actual == pairs, f"{mid}: expected manifest accessories {pairs}, got {actual}"
    for mid, kinds in expected_apparatus.items():
        actual_app = [a.get("kind") for a in by_id[mid].get("apparatus", [])]
        assert actual_app == kinds, f"{mid}: expected manifest apparatus {kinds}, got {actual_app}"

    arm_len_l = (bone_heads["hand_L"] - bone_heads["upper_arm_L"]).length
    arm_len_r = (bone_heads["hand_R"] - bone_heads["upper_arm_R"]).length

    def _check_min_z(fig_obj, label: str, t_s: float) -> float:
        mz = _deformed_min_z(fig_obj)
        assert mz > -0.012, f"{label} t={t_s}: floor clipping min_z={mz:.4f}m"
        return mz

    def _arm_stretch(arm_obj, side: str) -> float:
        hand = _bone_head_world(arm_obj, f"hand_{side}")
        ua = _bone_head_world(arm_obj, f"upper_arm_{side}")
        base_len = arm_len_l if side == "L" else arm_len_r
        return (hand - ua).length / base_len

    # 1. Seated hip IR lift-off (bench + a palm on a block beside each hip + block between knees)
    m = by_id["seated-hip-ir-liftoff"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hf_r_0 = hf_r_top = None
    for t_s in (0.0, 1.6, 3.8, 5.6):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        str_l, str_r = _arm_stretch(arm_obj, "L"), _arm_stretch(arm_obj, "R")
        # The arms brace nearly straight at the sides, so they sit closer to full reach than the 0.96 the dowel allowed.
        assert str_l < 0.99 and str_r < 0.99, (
            f"seated-hip-ir-liftoff t={t_s}: arm stretch too high L={str_l:.3f} R={str_r:.3f}"
        )
        hl = _bone_head_world(arm_obj, "hand_L")
        hr = _bone_head_world(arm_obj, "hand_R")
        assert abs(hr.z - 0.575) < 0.01 and abs(hl.z - 0.575) < 0.01, (
            f"seated-hip-ir-liftoff t={t_s}: block palm heights off L={hl.z:.3f}m R={hr.z:.3f}m"
        )
        assert hl.x > 0.22 and hr.x < -0.22, (
            f"seated-hip-ir-liftoff t={t_s}: palms not beside the hips L={hl.x:.3f}m R={hr.x:.3f}m"
        )
        hf_r = _bone_head_world(arm_obj, "hindfoot_R")
        if abs(t_s - 0.0) < 1e-3:
            hf_r_0 = hf_r.copy()
        elif abs(t_s - 1.6) < 1e-3:
            hf_r_top = hf_r.copy()
    ir_lift_z = hf_r_top.z - hf_r_0.z
    ir_swing_x = hf_r_0.x - hf_r_top.x
    assert ir_lift_z >= 0.08, f"seated-hip-ir-liftoff right foot lift too small: {ir_lift_z:.3f}m"
    assert ir_swing_x >= 0.12, f"seated-hip-ir-liftoff outward IR swing too small: {ir_swing_x:.3f}m"

    # 2. Modified 90/90 with back-leg lift-off & roll-over
    m = by_id["modified-90-90-liftoff-rollover"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    kn_r_0 = kn_r_lift = hf_r_0 = hf_r_lift = None
    kn_l_mir = kn_l_lift = None
    for t_s in (0.0, 1.6, 3.7, 5.3, 6.7, 8.6, 10.2):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        kn_l = _bone_head_world(arm_obj, "shin_L")
        kn_r = _bone_head_world(arm_obj, "shin_R")
        hf_r = _bone_head_world(arm_obj, "hindfoot_R")
        if abs(t_s - 0.0) < 1e-3:
            kn_r_0, hf_r_0 = kn_r.z, hf_r.z
        elif abs(t_s - 1.6) < 1e-3:
            kn_r_lift, hf_r_lift = kn_r.z, hf_r.z
        elif abs(t_s - 3.7) < 1e-3:
            assert kn_l.z > 0.25 and kn_r.z > 0.25, (
                f"modified-90-90 t=3.7 rollover knees too low L={kn_l.z:.3f}m R={kn_r.z:.3f}m"
            )
        elif abs(t_s - 5.3) < 1e-3:
            kn_l_mir = kn_l.z
        elif abs(t_s - 6.7) < 1e-3:
            kn_l_lift = kn_l.z
    assert kn_r_lift - kn_r_0 >= 0.06 and hf_r_lift - hf_r_0 >= 0.08, (
        f"modified-90-90 right lift-off too small: kn={kn_r_lift - kn_r_0:.3f}m hf={hf_r_lift - hf_r_0:.3f}m"
    )
    assert kn_l_lift - kn_l_mir >= 0.06, f"modified-90-90 mirrored left lift-off too small: {kn_l_lift - kn_l_mir:.3f}m"

    # 3. Two-pole single-leg hip opener (supported hip airplane)
    m = by_id["two-pole-single-leg-hip-opener"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hf_l_0 = kn_r_0 = hf_r_0 = kn_r_open = hf_r_open = None
    for t_s in (0.0, 2.0, 3.0, 5.2):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        str_l, str_r = _arm_stretch(arm_obj, "L"), _arm_stretch(arm_obj, "R")
        assert str_l < 0.98 and str_r < 0.98, (
            f"two-pole-hip-opener t={t_s}: arm stretch too high L={str_l:.3f} R={str_r:.3f}"
        )
        hl = _bone_head_world(arm_obj, "hand_L")
        hr = _bone_head_world(arm_obj, "hand_R")
        assert abs(hl.z - 1.26) < 0.02 and abs(hr.z - 1.26) < 0.02, (
            f"two-pole-hip-opener t={t_s}: hands off pole grip L={hl.z:.3f}m R={hr.z:.3f}m"
        )
        hf_l = _bone_head_world(arm_obj, "hindfoot_L")
        kn_r = _bone_head_world(arm_obj, "shin_R")
        hf_r = _bone_head_world(arm_obj, "hindfoot_R")
        if abs(t_s - 0.0) < 1e-3:
            hf_l_0, kn_r_0, hf_r_0 = hf_l.copy(), kn_r.z, hf_r.z
        else:
            assert (hf_l - hf_l_0).length < 0.02, (
                f"two-pole-hip-opener t={t_s}: stance left ankle drifted {(hf_l - hf_l_0).length:.4f}m"
            )
            if abs(t_s - 2.0) < 1e-3:
                kn_r_open, hf_r_open = kn_r.z, hf_r.z
    assert kn_r_open - kn_r_0 >= 0.10 and hf_r_open - hf_r_0 >= 0.12, (
        f"two-pole-hip-opener free hip excursion too small: kn={kn_r_open - kn_r_0:.3f}m hf={hf_r_open - hf_r_0:.3f}m"
    )

    # 4. Kickstand kettlebell deadlift
    m = by_id["kickstand-kettlebell-deadlift"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    thor_0 = thor_bot = pel_0 = pel_bot = None
    for t_s in (0.0, 2.667, 3.367, 4.7, 5.333):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hf_l = _bone_head_world(arm_obj, "hindfoot_L")
        hf_r = _bone_head_world(arm_obj, "hindfoot_R")
        assert hf_r.z > hf_l.z + 0.04, (
            f"kickstand-kettlebell-deadlift t={t_s}: trail heel not elevated L={hf_l.z:.3f}m R={hf_r.z:.3f}m"
        )
        thor = _bone_head_world(arm_obj, "spine_thoracic_mid")
        pel = _bone_head_world(arm_obj, "pelvis")
        if abs(t_s - 0.0) < 1e-3:
            thor_0, pel_0 = thor.copy(), pel.copy()
        elif abs(t_s - 2.667) < 1e-3:
            thor_bot, pel_bot = thor.copy(), pel.copy()
    # The hips travel back as the chest travels forward, so measure the bend from the hips.
    back = pel_bot.y - pel_0.y
    bend = thor_0.y - thor_bot.y + back
    assert back >= 0.08, f"kickstand-kettlebell-deadlift hips stay over the foot: {back:.3f}m back"
    assert thor_0.z - thor_bot.z >= 0.14 and bend >= 0.25, (
        f"kickstand-kettlebell-deadlift hinge excursion too small: dz={thor_0.z - thor_bot.z:.3f}m bend={bend:.3f}m"
    )

    # 5. Kickstand hip hinge (bodyweight + hands on hips self-pins)
    m = by_id["kickstand-hip-hinge"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    thor_0 = thor_bot = pel_0 = pel_bot = None
    for t_s in (0.0, 2.667, 3.367, 5.333):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        hf_l = _bone_head_world(arm_obj, "hindfoot_L")
        hf_r = _bone_head_world(arm_obj, "hindfoot_R")
        assert hf_r.z > hf_l.z + 0.04, (
            f"kickstand-hip-hinge t={t_s}: trail heel not elevated L={hf_l.z:.3f}m R={hf_r.z:.3f}m"
        )
        pel = _bone_head_world(arm_obj, "pelvis")
        hl = _bone_head_world(arm_obj, "hand_L")
        hr = _bone_head_world(arm_obj, "hand_R")
        assert (hl - pel).length < 0.30 and (hr - pel).length < 0.30, (
            f"kickstand-hip-hinge t={t_s}: hands off hips L={(hl - pel).length:.3f}m R={(hr - pel).length:.3f}m"
        )
        thor = _bone_head_world(arm_obj, "spine_thoracic_mid")
        if abs(t_s - 0.0) < 1e-3:
            thor_0, pel_0 = thor.copy(), pel.copy()
        elif abs(t_s - 2.667) < 1e-3:
            thor_bot, pel_bot = thor.copy(), pel.copy()
    # The hips travel back as the chest travels forward, so measure the bend from the hips.
    back = pel_bot.y - pel_0.y
    bend = thor_0.y - thor_bot.y + back
    assert back >= 0.08, f"kickstand-hip-hinge hips stay over the foot: {back:.3f}m back"
    assert bend >= 0.20, f"kickstand-hip-hinge excursion too small: {bend:.3f}m"

    # 6. Single-hip step bridge (shoulders on step + sandbag on hip_L)
    m = by_id["single-hip-step-bridge"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    pel_top = pel_bot = None
    for t_s in (0.0, 1.6, 2.8, 4.4, 5.2):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        assert _bone_head_world(arm_obj, "hindfoot_L").z < 0.12 and _bone_head_world(arm_obj, "hindfoot_R").z < 0.12, (
            f"single-hip-step-bridge t={t_s}: feet not planted"
        )
        pel = _bone_head_world(arm_obj, "pelvis")
        hl = _bone_head_world(arm_obj, "hand_L")
        hr = _bone_head_world(arm_obj, "hand_R")
        assert hl.z > 0.28 and hr.z > 0.28, (
            f"single-hip-step-bridge t={t_s}: crossed arms too low L={hl.z:.3f}m R={hr.z:.3f}m"
        )
        if abs(t_s - 0.0) < 1e-3:
            pel_top = pel.z
        elif abs(t_s - 1.6) < 1e-3:
            pel_bot = pel.z
    assert pel_top - pel_bot >= 0.08 and pel_bot >= 0.20, (
        f"single-hip-step-bridge drop/clearance invalid: top={pel_top:.3f}m bot={pel_bot:.3f}m"
    )

    # 7. Suitcase step-and-balance
    m = by_id["suitcase-step-and-balance"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    kn_r_0 = kn_r_march = hf_r_march = None
    for t_s in (0.0, 1.6, 2.8, 3.9, 4.8):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        ua_l_z = _bone_head_world(arm_obj, "upper_arm_L").z
        ua_r_z = _bone_head_world(arm_obj, "upper_arm_R").z
        assert abs(ua_l_z - ua_r_z) < 0.02, (
            f"suitcase-step-and-balance t={t_s}: shoulder tilt L={ua_l_z:.3f}m R={ua_r_z:.3f}m"
        )
        kn_r_z = _bone_head_world(arm_obj, "shin_R").z
        hf_r_z = _bone_head_world(arm_obj, "hindfoot_R").z
        if abs(t_s - 0.0) < 1e-3:
            kn_r_0 = kn_r_z
        elif abs(t_s - 1.6) < 1e-3:
            kn_r_march, hf_r_march = kn_r_z, hf_r_z
    assert kn_r_march - kn_r_0 >= 0.35 and hf_r_march >= 0.42, (
        f"suitcase-step-and-balance march lift too small: dkn={kn_r_march - kn_r_0:.3f}m hf={hf_r_march:.3f}m"
    )

    # 8. Suitcase carry
    m = by_id["suitcase-carry"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hf_l_0 = hf_l_1 = hf_r_0 = hf_r_1 = None
    for t_s in (0.0, 1.7, 2.2, 2.7, 3.2, 3.7, 5.4):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        ua_l_z = _bone_head_world(arm_obj, "upper_arm_L").z
        ua_r_z = _bone_head_world(arm_obj, "upper_arm_R").z
        assert abs(ua_l_z - ua_r_z) < 0.02, f"suitcase-carry t={t_s}: shoulder tilt L={ua_l_z:.3f}m R={ua_r_z:.3f}m"
        # Measured from the pelvis, which travels with the walk.
        pelvis_y = _bone_head_world(arm_obj, "pelvis").y
        hf_l_y = _bone_head_world(arm_obj, "hindfoot_L").y - pelvis_y
        hf_r_y = _bone_head_world(arm_obj, "hindfoot_R").y - pelvis_y
        if abs(t_s - 1.7) < 1e-3:
            hf_l_0, hf_r_0 = hf_l_y, hf_r_y
        elif abs(t_s - 2.7) < 1e-3:
            hf_l_1, hf_r_1 = hf_l_y, hf_r_y
    assert hf_l_1 - hf_l_0 >= 0.45 and hf_r_0 - hf_r_1 >= 0.45, (
        f"suitcase-carry stride too small: L={hf_l_1 - hf_l_0:.3f}m R={hf_r_0 - hf_r_1:.3f}m"
    )

    # 9. Side-lying adduction into extension
    m = by_id["side-lying-adduction-extension"]
    arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
    hf_l_0 = None
    extension = {}
    for t_s in (0.0, 1.6, 2.6, 4.4):
        _eval_at(m["fps"], t_s)
        _check_min_z(fig_obj, m["id"], t_s)
        pel_z = _bone_head_world(arm_obj, "pelvis").z
        th_l_z = _bone_head_world(arm_obj, "thigh_L").z
        th_r_z = _bone_head_world(arm_obj, "thigh_R").z
        assert pel_z < 0.30 and th_l_z - th_r_z >= 0.18, (
            f"side-lying-adduction t={t_s}: not cleanly side-lying pel_z={pel_z:.3f}m dth={th_l_z - th_r_z:.3f}m"
        )
        hf_l = _bone_head_world(arm_obj, "hindfoot_L")
        if hf_l_0 is None:
            hf_l_0 = hf_l
        assert (hf_l - hf_l_0).length < 0.005, f"side-lying-adduction t={t_s}: ankle moved off its plant"
        # With the ankle planted, measure hip extension in the pelvis frame.
        femur = _bone_head_world(arm_obj, "shin_L") - _bone_head_world(arm_obj, "thigh_L")
        local = _bone_world_delta(arm_obj, "pelvis").inverted() @ femur
        extension[t_s] = math.degrees(math.atan2(local.y, -local.z))
    sweep = extension[1.6] - extension[0.0]
    assert sweep > 24 and abs(extension[1.6] - extension[2.6]) < 1, f"invalid extension or hold: {extension}"
    assert abs(extension[4.4] - extension[0.0]) < 1, f"incomplete return: {extension}"

    print(
        f"[PASS] phase8 hip brief motions (9 clips): ir_lift={ir_lift_z:.3f}m, "
        f"bridge_drop={pel_top - pel_bot:.3f}m, march_lift={kn_r_march - kn_r_0:.3f}m, "
        f"adduction_ext={sweep:.1f}deg"
    )


def _bvh_box(
    center: Vector, x_ax: Vector, y_ax: Vector, z_ax: Vector, sx: float, sy: float, sz: float
) -> BVHTree:
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    xf = Matrix(
        (
            (x_ax.x * sx, y_ax.x * sy, z_ax.x * sz, center.x),
            (x_ax.y * sx, y_ax.y * sy, z_ax.y * sz, center.y),
            (x_ax.z * sx, y_ax.z * sy, z_ax.z * sz, center.z),
            (0.0, 0.0, 0.0, 1.0),
        )
    )
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bvh = BVHTree.FromBMesh(bm)
    bm.free()
    return bvh


def _bvh_cylinder(p0: Vector, p1: Vector, radius: float, segments: int = 12) -> BVHTree | None:
    seg = p1 - p0
    length = seg.length
    if length < 1e-5:
        return None
    z_ax = seg / length
    ref = Vector((1.0, 0.0, 0.0)) if abs(z_ax.x) < 0.8 else Vector((0.0, 1.0, 0.0))
    x_ax = ref.cross(z_ax).normalized()
    y_ax = z_ax.cross(x_ax).normalized()
    ctr = (p0 + p1) * 0.5
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=True, segments=segments, radius1=radius, radius2=radius, depth=length
    )
    xf = Matrix(
        (
            (x_ax.x, y_ax.x, z_ax.x, ctr.x),
            (x_ax.y, y_ax.y, z_ax.y, ctr.y),
            (x_ax.z, y_ax.z, z_ax.z, ctr.z),
            (0.0, 0.0, 0.0, 1.0),
        )
    )
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    bvh = BVHTree.FromBMesh(bm)
    bm.free()
    return bvh


def _roller_distance(track: list[dict], t: float) -> float:
    for a, b in zip(track, track[1:]):
        if t <= b["t"]:
            w = ease_t((t - a["t"]) / (b["t"] - a["t"]), b.get("easing", "smooth"))
            return a["distance_m"] + (b["distance_m"] - a["distance_m"]) * w
    return track[-1]["distance_m"]


def _verify_prop_clearances(dist_dir: Path, by_id: dict[str, dict], motions_dir: Path) -> None:
    """Check props at 6 Hz, sampling traveling rollers at frames and half-frames."""

    def _b2t(v: Vector) -> Vector:
        return Vector((v.x, v.z, -v.y))

    def _t2b(v: Vector) -> Vector:
        return Vector((v.x, -v.z, v.y))

    def _basis_x_first(x_t: Vector, y_hint: Vector) -> tuple[Vector, Vector, Vector]:
        x = x_t.normalized()
        yh = y_hint.normalized()
        z = x.cross(yh)
        if z.length < 1e-6:
            z = x.cross(Vector((0.0, 0.0, 1.0)) if abs(x.y) > 0.9 else Vector((0.0, 1.0, 0.0)))
        z.normalize()
        y = z.cross(x).normalized()
        return x, y, z

    def _check_bvh(
        clip_id: str,
        t_s: float,
        prop_name: str,
        fig_bvh: BVHTree,
        eval_fig: bpy.types.Object,
        prop_bvh: BVHTree | None,
        ignore_hands: bool = False,
    ) -> None:
        if prop_bvh is None:
            return
        pairs = fig_bvh.overlap(prop_bvh)
        if not pairs:
            return
        hits = intersecting_bones(eval_fig, {p[0] for p in pairs}, ignore_hands=ignore_hands)
        assert not hits, f"{clip_id} t={t_s:.2f}s intersects {prop_name}: faces={hits.most_common(4)}"

    checked_clips = 0
    for mid, m in sorted(by_id.items()):
        src = json.loads((motions_dir / f"{mid}.json").read_text(encoding="utf-8"))
        apps = src.get("apparatus", [])
        accs = src.get("accessories", [])
        check_apps = [a for a in apps if a.get("kind") in ("box", "bench", "yoga_block", "pole", "foam_roller")]
        check_accs = [
            a
            for a in accs
            if (a.get("kind") == "yoga_block" and a.get("attach") == "between_knees")
            or a.get("kind") == "sandbag"
            or (a.get("kind") == "dowel" and a.get("attach") == "both_hands")
        ]
        if not check_apps and not check_accs:
            continue

        checked_clips += 1
        arm_obj, fig_obj = _import_glb(dist_dir / m["glb"], fps=m["fps"])
        dur = float(src["duration_s"])

        # Prebuild static apparatus BVHs with a 4mm inward surface-contact tolerance.
        app_bvhs: list[tuple[str, BVHTree | None, bool]] = []
        moving_rollers = []
        for app in check_apps:
            kind = app["kind"]
            px, py, pz = app.get("position_m", [0.0, 0.0, 0.0])
            default_size = [0.45, 0.12, 0.12] if kind == "foam_roller" else [0.4, 0.4, 0.4]
            sx, sy, sz = app.get("size_m", default_size)
            yaw = math.radians(float(app.get("yaw_deg", 0.0)))
            x_ax = Vector((math.cos(yaw), math.sin(yaw), 0.0))
            y_ax = Vector((-math.sin(yaw), math.cos(yaw), 0.0))
            z_ax = Vector((0.0, 0.0, 1.0))
            if kind in ("box", "yoga_block"):
                bvh = _bvh_box(
                    Vector((px, py, pz + 0.5 * sz)),
                    x_ax,
                    y_ax,
                    z_ax,
                    max(0.01, sx - 0.008),
                    max(0.01, sy - 0.008),
                    max(0.01, sz - 0.008),
                )
                app_bvhs.append((f"{app['id']}({kind})", bvh, kind == "yoga_block"))
            elif kind == "bench":
                pad_h = min(0.065, sz * 0.4)
                pad_bvh = _bvh_box(
                    Vector((px, py, pz + sz - 0.5 * pad_h)),
                    x_ax,
                    y_ax,
                    z_ax,
                    max(0.01, sx - 0.008),
                    max(0.01, sy - 0.008),
                    max(0.01, pad_h - 0.008),
                )
                app_bvhs.append((f"{app['id']}(bench_pad)", pad_bvh, False))
                frame_h = max(0.02, sz - pad_h)
                for sgn in (-1, 1):
                    pc = Vector((px, py, pz + 0.5 * frame_h)) + y_ax * (sgn * sy * 0.34)
                    post_bvh = _bvh_box(pc, x_ax, y_ax, z_ax, 0.044, 0.044, max(0.01, frame_h - 0.008))
                    app_bvhs.append((f"{app['id']}(bench_post)", post_bvh, False))
            elif kind == "foam_roller":
                center = Vector((px, py, pz + sz / 2))
                end = x_ax * max(0.001, sx / 2 - 0.004)
                radius = max(0.001, min(sy, sz) / 2 - 0.004)
                if "travel" in app:
                    moving_rollers.append((app, center, y_ax, end, radius))
                    continue
                bvh = _bvh_cylinder(center - end, center + end, radius, segments=48)
                app_bvhs.append((f"{app['id']}(foam_roller)", bvh, False))
            elif kind == "pole":
                rad = max(0.008, max(sx, sy) * 0.5 - 0.002)
                bvh = _bvh_cylinder(Vector((px, py, pz)), Vector((px, py, pz + sz)), rad)
                app_bvhs.append((f"{app['id']}(pole)", bvh, True))

        steps = math.ceil(dur * 2 * m["fps"]) if moving_rollers else round(dur * 6)
        for k in range(steps + 1):
            if moving_rollers:
                t_s = min(k / (2 * m["fps"]), dur)
                frame = t_s * m["fps"]
                bpy.context.scene.frame_set(int(frame), subframe=frame % 1)
            else:
                t_s = (k / max(1, steps)) * dur
                _eval_at(m["fps"], t_s)
                # Report the frame Blender evaluated, including rounding to whole frames.
                t_s = bpy.context.scene.frame_current / m["fps"]
            deps = bpy.context.evaluated_depsgraph_get()
            eval_fig = fig_obj.evaluated_get(deps)
            mw = eval_fig.matrix_world
            verts_w = [mw @ v.co for v in eval_fig.data.vertices]
            polys = [tuple(p.vertices) for p in eval_fig.data.polygons]
            fig_bvh = BVHTree.FromPolygons(verts_w, polys)

            for prop_name, prop_bvh, ignore_hands in app_bvhs:
                _check_bvh(mid, t_s, prop_name, fig_bvh, eval_fig, prop_bvh, ignore_hands)
            for app, origin, y_ax, end, radius in moving_rollers:
                center = origin - y_ax * _roller_distance(app["travel"], t_s)
                bvh = _bvh_cylinder(center - end, center + end, radius, segments=48)
                _check_bvh(mid, t_s, f"{app['id']}(foam_roller)", fig_bvh, eval_fig, bvh)

            if not check_accs:
                continue

            def _ht(name: str) -> Vector:
                return _b2t(_bone_head_world(arm_obj, name))

            for acc in check_accs:
                kind = acc["kind"]
                attach = acc["attach"]
                if kind == "yoga_block" and attach == "between_knees":
                    th_l, th_r, sh_l, sh_r = _ht("thigh_L"), _ht("thigh_R"), _ht("shin_L"), _ht("shin_R")
                    p_l, p_r = th_l.lerp(sh_l, 0.86), th_r.lerp(sh_r, 0.86)
                    lat = (p_l - p_r).normalized()
                    avg_fem = ((th_l - sh_l) + (th_r - sh_r)).normalized()
                    ctr = _t2b((p_l + p_r) * 0.5)
                    xt, yt, zt = _basis_x_first(lat, avg_fem)
                    bvh = _bvh_box(ctr, _t2b(xt), _t2b(yt), _t2b(zt), 0.080, 0.137, 0.172)
                    _check_bvh(mid, t_s, "ACC:yoga_block(between_knees)", fig_bvh, eval_fig, bvh)
                elif kind == "sandbag":
                    th_l, th_r, sh_l, sh_r = _ht("thigh_L"), _ht("thigh_R"), _ht("shin_L"), _ht("shin_R")
                    pel, lum = _ht("pelvis"), _ht("spine_lumbar_lower")
                    lat = (th_l - th_r).normalized()
                    pel_up = (lum - pel).normalized()
                    pel_fwd = lat.cross(pel_up).normalized()
                    if attach in ("hip_L", "hip_R"):
                        th_b, sh_b = (th_l, sh_l) if attach == "hip_L" else (th_r, sh_r)
                        fem_ax = (th_b - sh_b).normalized()
                        ant_dir = lat.cross(fem_ax).normalized()
                        ctr = _t2b(th_b.lerp(sh_b, 0.22) + ant_dir * 0.145)
                        xt, yt, zt = _basis_x_first(lat, ant_dir)
                    else:
                        pel_up_ortho = pel_fwd.cross(lat).normalized()
                        ctr = _t2b((th_l + th_r) * 0.5 + pel_fwd * 0.145 + pel_up_ortho * 0.015)
                        xt, yt, zt = _basis_x_first(lat, pel_fwd)
                    bvh = _bvh_box(ctr, _t2b(xt), _t2b(yt), _t2b(zt), 0.212, 0.060, 0.107)
                    _check_bvh(mid, t_s, f"ACC:sandbag({attach})", fig_bvh, eval_fig, bvh)
                elif kind == "dowel" and attach == "both_hands":
                    def _palm_t(side: str) -> Vector:
                        w = _ht(f"hand_{side}")
                        mid_b = _ht(f"middle_01_{side}")
                        idx_b = _ht(f"index_01_{side}")
                        pnk_b = _ht(f"pinky_01_{side}")
                        fd = (mid_b - w).normalized()
                        rd = (idx_b - pnk_b).normalized()
                        pn = fd.cross(rd).normalized() if side == "L" else rd.cross(fd).normalized()
                        return w.lerp(mid_b, 0.7) + pn * 0.022

                    p_l, p_r = _palm_t("L"), _palm_t("R")
                    ax = (p_l - p_r).normalized()
                    length = max(1.32, (p_l - p_r).length + 0.36)
                    mid_p = (p_l + p_r) * 0.5
                    bvh = _bvh_cylinder(_t2b(mid_p - ax * 0.5 * length), _t2b(mid_p + ax * 0.5 * length), 0.012)
                    _check_bvh(mid, t_s, "ACC:dowel(both_hands)", fig_bvh, eval_fig, bvh, ignore_hands=True)

    print(f"[PASS] prop clearances ({checked_clips} clips, 6Hz BVH, 2x fps for traveling rollers): zero body-prop interpenetrations")


def main() -> int:
    args = parse_args()
    dist_dir = Path(args.dist_dir)
    schema_path = Path(args.schema)
    motions_dir = Path(args.motions_dir)
    viewer_assets = Path(args.viewer_assets) if args.viewer_assets else None

    rig_schema = json.loads(schema_path.read_text(encoding="utf-8"))
    bone_heads = {b["name"]: Vector(b["head"]) for b in rig_schema["bones"]}

    _verify_base_rig(dist_dir, rig_schema)
    _verify_muscle_mask(dist_dir, rig_schema)
    by_id = _verify_manifest_and_glbs(dist_dir, motions_dir, rig_schema)
    if viewer_assets is not None:
        _verify_viewer_assets_sync(dist_dir, viewer_assets, by_id)

    _verify_squat(dist_dir, by_id["bodyweight-squat"], bone_heads)
    _verify_footwork(dist_dir, by_id["footwork-toe-articulation"])
    _verify_knee_rotation(dist_dir, by_id["knee-tibial-rotation"])
    _verify_thoracic_spine(dist_dir, by_id["thoracic-spine-mobility"])
    _verify_overhead_press(dist_dir, by_id["overhead-press"], bone_heads)
    _verify_hand_grip(dist_dir, by_id["hand-grip-articulation"])
    _verify_push_up(dist_dir, by_id["push-up"])
    _verify_torso_support(dist_dir, rig_schema)
    _verify_floor_motions(dist_dir, by_id)
    _verify_phase3b_standing_motions(dist_dir, by_id, bone_heads)
    _verify_self_pin_motions(dist_dir, by_id, bone_heads)
    _verify_apparatus_motions(dist_dir, by_id, bone_heads)
    _verify_phase7_library_motions(dist_dir, by_id, bone_heads)
    _verify_phase8_hip_brief_motions(dist_dir, by_id, bone_heads)
    _verify_prop_clearances(dist_dir, by_id, motions_dir)

    print("ALL_RIG_VERIFICATIONS_PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
