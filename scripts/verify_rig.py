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
import zlib
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector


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
    assert fig.data.shape_keys is not None and len(fig.data.shape_keys.key_blocks) == 9, (
        f"Expected Basis + 8 PSD shape keys, got "
        f"{[k.name for k in fig.data.shape_keys.key_blocks] if fig.data.shape_keys else None}"
    )

    counts = [len(v.groups) for v in fig.data.vertices]
    assert min(counts) >= 1 and max(counts) <= 4, f"Vertex weight count range invalid: {min(counts)}..{max(counts)}"
    n_verts = len(fig.data.vertices)
    n_faces = len(fig.data.polygons)

    _import_glb(glb_path, fps=30)
    print(
        f"[PASS] base-figure: 90 bones, {n_verts} verts, {n_faces} faces, "
        "watertight, 1 mat_body_shell, 8 PSD keys, max 4 weights/vert"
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

    expected_slugs = {p.stem for p in motions_dir.glob("*.json")}
    by_id = {entry["id"]: entry for entry in manifest.get("motions", [])}
    assert expected_slugs == set(by_id.keys()), (
        f"Manifest motion IDs {sorted(by_id.keys())} != motions/*.json {sorted(expected_slugs)}"
    )

    for slug, entry in sorted(by_id.items()):
        glb_path = dist_dir / entry["glb"]
        assert glb_path.exists(), f"Missing compiled GLB: {glb_path}"
        glb_json = _read_glb_json(glb_path)
        anims = glb_json.get("animations", [])
        assert len(anims) == 1, f"{slug}: expected 1 merged animation, got {len(anims)}"
        paths = {ch["target"]["path"] for ch in anims[0]["channels"]}
        assert {"rotation", "translation", "weights"} <= paths, f"{slug}: missing channels in {paths}"
        _import_glb(glb_path, fps=int(entry.get("fps", 30)))

    print(f"[PASS] manifest & universal GLBs: {len(by_id)} motions checked (merged track + pure LBS + mat_body_shell)")
    return by_id


def _verify_viewer_assets_sync(dist_dir: Path, viewer_assets: Path, motions: dict[str, dict]) -> None:
    rel_paths = ["base-figure.glb", "muscle-mask.png", "motions/manifest.json"] + [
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

    print("ALL_RIG_VERIFICATIONS_PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
