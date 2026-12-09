#!/usr/bin/env python3
"""Headless Blender script: generate canonical 90-bone biomechanical rig + CC0 MPFB body (.blend & .glb).

Usage:
  blender --background --python-exit-code 1 --python scripts/build_rig.py -- \
    --schema schemas/rig-schema.json --rig-source rig/mpfb_body_cc0.json.gz --out-dir dist
"""

from __future__ import annotations

import argparse
import gzip
import json
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from rig.muscle_zones import assign_muscle_zones  # noqa: E402


CLAY_BASE_RGBA = (0.79, 0.77, 0.75, 1.0)
CLAY_ROUGHNESS = 0.58


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Build canonical biomechanical rig in Blender.")
    parser.add_argument("--schema", required=True, help="Path to schemas/rig-schema.json")
    parser.add_argument(
        "--rig-source",
        default=str(REPO_ROOT / "rig" / "mpfb_body_cc0.json.gz"),
        help="Path to prepared MPFB CC0 body source bundle (.json.gz)",
    )
    parser.add_argument("--out-dir", required=True, help="Output directory for base-figure.blend/.glb")
    return parser.parse_args(argv)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(
    name: str,
    rgba: tuple[float, float, float, float],
    roughness: float = CLAY_ROUGHNESS,
    metallic: float = 0.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    if not mat.node_tree:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = mat.node_tree.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    if "Emission Strength" in bsdf.inputs:
        bsdf.inputs["Emission Strength"].default_value = 0.0
    return mat


def load_rig_source(source_path: Path) -> dict:
    if not source_path.exists():
        raise FileNotFoundError(f"Rig source bundle not found: {source_path}")
    if source_path.suffix == ".gz":
        with gzip.open(source_path, "rt", encoding="utf-8") as fh:
            return json.load(fh)
    return json.loads(source_path.read_text(encoding="utf-8"))


def build_armature(rig_schema: dict) -> bpy.types.Object:
    arm_data = bpy.data.armatures.new("AnatomyRigData")
    arm_data.display_type = "OCTAHEDRAL"
    arm_obj = bpy.data.objects.new("AnatomyRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)

    bpy.ops.object.mode_set(mode="EDIT")
    edit_bones = arm_data.edit_bones
    created: dict[str, bpy.types.EditBone] = {}

    for bspec in rig_schema["bones"]:
        eb = edit_bones.new(bspec["name"])
        eb.head = Vector(bspec["head"])
        eb.tail = Vector(bspec["tail"])
        if bspec.get("parent"):
            eb.parent = created[bspec["parent"]]
            eb.use_connect = bool(bspec.get("connected", False))
        # Consistent deterministic roll aligned with world -Y (anterior) where possible
        vec = (eb.tail - eb.head).normalized()
        ref = Vector((0.0, -1.0, 0.0)) if abs(vec.dot(Vector((0.0, -1.0, 0.0)))) < 0.95 else Vector((0.0, 0.0, 1.0))
        eb.align_roll(ref)
        created[bspec["name"]] = eb

    bpy.ops.object.mode_set(mode="OBJECT")

    # Set every pose bone to quaternion mode for clean clinical rotation composition
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"

    return arm_obj


def build_figure_mesh(
    rig_schema: dict,
    rig_source: dict,
    arm_obj: bpy.types.Object,
) -> tuple[bpy.types.Object, dict[str, int]]:
    mesh = bpy.data.meshes.new("AnatomyFigureMesh")
    fig_obj = bpy.data.objects.new("AnatomyFigure", mesh)
    bpy.context.collection.objects.link(fig_obj)

    # Create vertex groups matching bone names in exact schema order
    bone_index: dict[str, int] = {}
    for idx, bspec in enumerate(rig_schema["bones"]):
        fig_obj.vertex_groups.new(name=bspec["name"])
        bone_index[bspec["name"]] = idx

    # Materials: unified neutral warm-alabaster clay so resting muscles blend seamlessly
    mat_body = make_material("mat_body_shell", CLAY_BASE_RGBA, roughness=CLAY_ROUGHNESS)
    materials: list[bpy.types.Material] = [mat_body]
    mat_index: dict[str, int] = {"mat_body_shell": 0}

    for mz in rig_schema["muscle_zones"]:
        m_mat = make_material(mz["material"], CLAY_BASE_RGBA, roughness=CLAY_ROUGHNESS)
        mat_index[mz["id"]] = len(materials)
        materials.append(m_mat)

    for m in materials:
        fig_obj.data.materials.append(m)

    verts_data = rig_source["vertices"]
    faces_data = rig_source["faces"]
    uvs_data = rig_source.get("uvs", [])
    face_uvs_data = rig_source.get("face_uvs", [])
    source_bones = rig_source["bones"]
    weights_data = rig_source["weights"]

    bm = bmesh.new()
    deform_layer = bm.verts.layers.deform.new()
    uv_layer = bm.loops.layers.uv.new("UVMap") if uvs_data and face_uvs_data else None

    vert_dominant_bone: list[str] = []
    bm_verts: list[bmesh.types.BMVert] = []
    for vi, co in enumerate(verts_data):
        v = bm.verts.new(co)
        w_entries = weights_data[vi]
        assert 1 <= len(w_entries) <= 4, f"Vertex {vi} has {len(w_entries)} weights (expected 1..4)"
        dvert = v[deform_layer]
        best_bone = ""
        best_wt = -1.0
        w_sum = 0.0
        for src_b_idx, wt in w_entries:
            bname = source_bones[src_b_idx]
            dvert[bone_index[bname]] = wt
            w_sum += wt
            if wt > best_wt:
                best_wt = wt
                best_bone = bname
        assert abs(w_sum - 1.0) < 1e-5, f"Vertex {vi} weight sum {w_sum} != 1.0"
        vert_dominant_bone.append(best_bone)
        bm_verts.append(v)

    bm.verts.ensure_lookup_table()
    bm.verts.index_update()

    for fi, f_indices in enumerate(faces_data):
        face = bm.faces.new([bm_verts[vi] for vi in f_indices])
        face.smooth = True
        if uv_layer is not None:
            f_uvs = face_uvs_data[fi]
            for loop, uv_idx in zip(face.loops, f_uvs):
                loop[uv_layer].uv = uvs_data[uv_idx]

    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()

    # Verify watertight manifold topology (0 boundary edges)
    boundary_edges = sum(1 for e in bm.edges if len(e.link_faces) != 2)
    assert boundary_edges == 0, f"Expected 0 boundary edges, found {boundary_edges}"

    zone_counts = assign_muscle_zones(bm, vert_dominant_bone, rig_schema, mat_index)

    bm.to_mesh(mesh)
    bm.free()

    # Bind mesh to armature using standard LBS (matches glTF 2.0 runtime skinning)
    fig_obj.parent = arm_obj
    mod = fig_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    mod.use_deform_preserve_volume = False

    return fig_obj, zone_counts


def main() -> None:
    args = parse_args()
    schema_path = Path(args.schema).resolve()
    rig_source_path = Path(args.rig_source).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    rig_schema = json.loads(schema_path.read_text(encoding="utf-8"))
    rig_source = load_rig_source(rig_source_path)

    clear_scene()
    arm_obj = build_armature(rig_schema)
    fig_obj, zone_counts = build_figure_mesh(rig_schema, rig_source, arm_obj)

    n_bones = len(arm_obj.data.bones)
    n_verts = len(fig_obj.data.vertices)
    n_faces = len(fig_obj.data.polygons)
    assert n_bones == 90, f"Expected 90 bones, got {n_bones}"
    assert n_verts == 13380, f"Expected 13380 verts, got {n_verts}"
    assert n_faces == 13378, f"Expected 13378 faces, got {n_faces}"
    assert all(len(v.groups) <= 4 for v in fig_obj.data.vertices), "Vertex exceeded 4 bone weights"

    blend_path = out_dir / "base-figure.blend"
    glb_path = out_dir / "base-figure.glb"

    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_skins=True,
        export_normals=True,
        export_animations=False,
    )
    min_zone_id = min((k for k in zone_counts if k != "mat_body_shell"), key=lambda k: zone_counts[k])
    print(
        f"Built rig -> {blend_path} and {glb_path} "
        f"({n_bones} bones, {n_verts} verts, {n_faces} faces, "
        f"{len(rig_schema['muscle_zones'])} muscle zones, min zone {min_zone_id}={zone_counts[min_zone_id]} faces)"
    )


if __name__ == "__main__":
    main()
