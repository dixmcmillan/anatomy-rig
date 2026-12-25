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
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from rig.muscle_zones import bake_muscle_mask_texture  # noqa: E402


CLAY_BASE_RGBA = (0.68, 0.65, 0.60, 1.0)
CLAY_ROUGHNESS = 0.68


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
    out_dir: Path,
) -> tuple[bpy.types.Object, dict[str, int]]:
    mesh = bpy.data.meshes.new("AnatomyFigureMesh")
    fig_obj = bpy.data.objects.new("AnatomyFigure", mesh)
    bpy.context.collection.objects.link(fig_obj)

    # Create vertex groups matching bone names in exact schema order
    bone_index: dict[str, int] = {}
    for idx, bspec in enumerate(rig_schema["bones"]):
        fig_obj.vertex_groups.new(name=bspec["name"])
        bone_index[bspec["name"]] = idx

    # Single unified neutral matte stone-clay material (0 primitive splitting; muscles shaded via UV mask)
    mat_body = make_material("mat_body_shell", CLAY_BASE_RGBA, roughness=CLAY_ROUGHNESS)
    fig_obj.data.materials.append(mat_body)

    verts_data = rig_source["vertices"]
    faces_data = rig_source["faces"]
    uvs_data = rig_source.get("uvs", [])
    face_uvs_data = rig_source.get("face_uvs", [])
    source_bones = rig_source["bones"]
    weights_data = rig_source["weights"]

    bm = bmesh.new()
    deform_layer = bm.verts.layers.deform.new()
    uv_layer = bm.loops.layers.uv.new("UVMap") if uvs_data and face_uvs_data else None

    vert_bone_weights: list[dict[str, float]] = []
    bm_verts: list[bmesh.types.BMVert] = []
    for vi, co in enumerate(verts_data):
        v = bm.verts.new(co)
        w_entries = weights_data[vi]
        assert 1 <= len(w_entries) <= 4, f"Vertex {vi} has {len(w_entries)} weights (expected 1..4)"
        dvert = v[deform_layer]
        bw_map: dict[str, float] = {}
        w_sum = 0.0
        for src_b_idx, wt in w_entries:
            bname = source_bones[src_b_idx]
            dvert[bone_index[bname]] = wt
            bw_map[bname] = wt
            w_sum += wt
        assert abs(w_sum - 1.0) < 1e-5, f"Vertex {vi} weight sum {w_sum} != 1.0"
        vert_bone_weights.append(bw_map)
        bm_verts.append(v)

    bm.verts.ensure_lookup_table()
    bm.verts.index_update()

    for fi, f_indices in enumerate(faces_data):
        face = bm.faces.new([bm_verts[vi] for vi in f_indices])
        face.smooth = True
        face.material_index = 0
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

    zone_counts = bake_muscle_mask_texture(
        bm=bm,
        vert_bone_weights=vert_bone_weights,
        rig_schema=rig_schema,
        out_path=out_dir / "muscle-mask.png",
        size=1024,
    )

    bm.to_mesh(mesh)
    bm.free()

    # Bind mesh to armature using standard LBS (matches glTF 2.0 runtime skinning)
    fig_obj.parent = arm_obj
    mod = fig_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    mod.use_deform_preserve_volume = False

    return fig_obj, zone_counts


def _apply_calibration_dofs(
    arm_obj: bpy.types.Object,
    rig_schema: dict,
    dofs_map: dict[str, float],
) -> None:
    dofs_spec = rig_schema["dofs"]
    micro_vals = dict(dofs_map)

    rhythm_targets: dict[str, float] = {}
    for rhythm in rig_schema.get("coupled_rhythms", []):
        max_drv = max((micro_vals.get(drv, 0.0) for drv in rhythm.get("drivers", [])), default=0.0)
        thresh = float(rhythm.get("threshold_deg", 0.0))
        if max_drv > thresh:
            excess = max_drv - thresh
            for tgt in rhythm.get("targets", []):
                tdof = tgt["dof"]
                if tdof not in dofs_map:
                    val = excess * float(tgt["ratio"])
                    if tdof not in rhythm_targets or abs(val) > abs(rhythm_targets[tdof]):
                        rhythm_targets[tdof] = val

    for tdof, val in rhythm_targets.items():
        spec = dofs_spec[tdof]
        micro_vals[tdof] = max(spec["min_deg"], min(spec["max_deg"], val))

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)

    by_bone: dict[str, list[tuple[int, str, float]]] = {}
    for dof_name, deg in micro_vals.items():
        if abs(deg) < 1e-6 or dof_name not in dofs_spec:
            continue
        spec = dofs_spec[dof_name]
        rad = math.radians(deg * spec["sign"])
        by_bone.setdefault(spec["bone"], []).append((spec.get("order", 0), spec["world_axis"], rad))

    bone_r_world: dict[str, Matrix] = {}
    for bone_name, items in by_bone.items():
        items.sort(key=lambda x: x[0])
        r_world = Matrix.Identity(3)
        for _, axis, rad in items:
            r_world = r_world @ Matrix.Rotation(rad, 3, axis)
        bone_r_world[bone_name] = r_world

    for side in ("L", "R"):
        ua = f"upper_arm_{side}"
        clav = f"clavicle_{side}"
        scap = f"scapula_{side}"
        if ua in bone_r_world or clav in bone_r_world or scap in bone_r_world:
            r_girdle = bone_r_world.get(clav, Matrix.Identity(3)) @ bone_r_world.get(scap, Matrix.Identity(3))
            r_ht = bone_r_world.get(ua, Matrix.Identity(3))
            bone_r_world[ua] = r_girdle.inverted() @ r_ht

    for bone_name, r_world in bone_r_world.items():
        pb = arm_obj.pose.bones[bone_name]
        r_rest = pb.bone.matrix_local.to_3x3()
        pb.rotation_quaternion = (r_rest.inverted() @ r_world @ r_rest).to_quaternion()


def bake_pose_space_correctives(
    arm_obj: bpy.types.Object,
    fig_obj: bpy.types.Object,
    rig_schema: dict,
) -> list[str]:
    """Bake inverse-LBS dual-quaternion corrective shape keys for deep shoulder, hip, and knee poses."""
    mod = fig_obj.modifiers["Armature"]
    n_verts = len(fig_obj.data.vertices)
    adj: list[list[int]] = [[] for _ in range(n_verts)]
    adj_sets: list[set[int]] = [set() for _ in range(n_verts)]
    for e in fig_obj.data.edges:
        a, b = e.vertices[0], e.vertices[1]
        adj_sets[a].add(b)
        adj_sets[b].add(a)
    for vi, s in enumerate(adj_sets):
        adj[vi] = list(s)

    vg_names = [vg.name for vg in fig_obj.vertex_groups]
    fig_obj.shape_key_add(name="Basis", from_mix=False)

    specs: list[tuple[str, dict[str, float], Vector, float, int]] = []
    for side in ("L", "R"):
        sh_head = Vector(arm_obj.data.bones[f"upper_arm_{side}"].head_local)
        hip_head = Vector(arm_obj.data.bones[f"thigh_{side}"].head_local)
        knee_head = Vector(arm_obj.data.bones[f"shin_{side}"].head_local)
        specs.extend([
            (f"psd_shoulder_flex_{side}", {f"shoulder_flexion_{side}": 170.0}, sh_head, 0.125, 2),
            (f"psd_shoulder_abd_{side}", {f"shoulder_abduction_{side}": 170.0}, sh_head, 0.125, 2),
            (f"psd_hip_flex_{side}", {f"hip_flexion_{side}": 115.0}, hip_head, 0.140, 2),
            (f"psd_knee_flex_{side}", {f"knee_flexion_{side}": 120.0}, knee_head, 0.110, 2),
        ])

    created_keys: list[str] = []
    for sk_name, dofs_map, joint_center, radius, smooth_passes in specs:
        for kb in fig_obj.data.shape_keys.key_blocks:
            kb.value = 0.0
        _apply_calibration_dofs(arm_obj, rig_schema, dofs_map)
        bpy.context.view_layer.update()

        mod.use_deform_preserve_volume = False
        deps = bpy.context.evaluated_depsgraph_get()
        eval_lbs_obj = fig_obj.evaluated_get(deps)
        v_lbs = [v.co.copy() for v in eval_lbs_obj.to_mesh().vertices]
        eval_lbs_obj.to_mesh_clear()

        mod.use_deform_preserve_volume = True
        deps = bpy.context.evaluated_depsgraph_get()
        eval_dqs_obj = fig_obj.evaluated_get(deps)
        v_dqs = [v.co.copy() for v in eval_dqs_obj.to_mesh().vertices]
        eval_dqs_obj.to_mesh_clear()
        mod.use_deform_preserve_volume = False

        v_tgt = [p.copy() for p in v_dqs]
        mask_indices = [
            v.index
            for v in fig_obj.data.vertices
            if (v.co - joint_center).length < radius and (v_dqs[v.index] - v_lbs[v.index]).length > 0.0008
        ]
        for _ in range(smooth_passes):
            updates: dict[int, Vector] = {}
            for vi in mask_indices:
                nbrs = adj[vi]
                if nbrs:
                    avg = sum((v_tgt[ni] for ni in nbrs), Vector()) / len(nbrs)
                    updates[vi] = v_tgt[vi].lerp(avg, 0.30)
            for vi, pt in updates.items():
                v_tgt[vi] = pt

        bone_mats = {pb.name: pb.matrix @ pb.bone.matrix_local.inverted() for pb in arm_obj.pose.bones}
        sk = fig_obj.shape_key_add(name=sk_name, from_mix=False)
        sk.slider_min = 0.0
        sk.slider_max = 1.2
        sk.value = 0.0

        cutoff = radius + 0.03
        for v in fig_obj.data.vertices:
            if (v.co - joint_center).length > cutoff:
                continue
            diff = v_tgt[v.index] - v_lbs[v.index]
            if diff.length < 0.0004:
                continue
            l_mat = Matrix(((0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)))
            for g in v.groups:
                if g.weight > 1e-6:
                    bm = bone_mats[vg_names[g.group]].to_3x3()
                    for r in range(3):
                        for c in range(3):
                            l_mat[r][c] += g.weight * bm[r][c]
            l_t = l_mat.transposed()
            a_mat = l_t @ l_mat
            for d in range(3):
                a_mat[d][d] += 0.002
            delta_rest = a_mat.inverted() @ (l_t @ diff)
            if delta_rest.length > 0.08:
                delta_rest = delta_rest.normalized() * 0.08
            sk.data[v.index].co = v.co + delta_rest

        created_keys.append(sk_name)

    # Restore exact neutral rest pose and zeroed shape keys before saving/exporting
    for pb in arm_obj.pose.bones:
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)
    for kb in fig_obj.data.shape_keys.key_blocks:
        kb.value = 0.0
    bpy.context.view_layer.update()
    return created_keys


def add_torso_shapes(fig_obj: bpy.types.Object, rig_schema: dict) -> None:
    """R5 landmarks in Blender metres. Nearby arm and pelvis skin must stay still."""
    fields = {
        "abdominal_excursion": [(Vector((0.018615, -0.133228, 1.075292)), Vector((0, -0.010, 0)))],
        "lateral_rib_expansion": [
            (Vector((side * 0.145841, -0.027241, 1.222023)), Vector((side * 0.008, 0, 0)))
            for side in (-1, 1)
        ],
    }
    radius = 0.095
    for name, spec in rig_schema["shape_weights"].items():
        shape = fig_obj.shape_key_add(name=name, from_mix=False)
        shape.slider_min, shape.slider_max, shape.value = spec["min"], spec["max"], spec["default"]
        for v in fig_obj.data.vertices:
            dominant = max(v.groups, key=lambda group: group.weight)
            if not fig_obj.vertex_groups[dominant.group].name.startswith("spine_"):
                continue
            for center, delta in fields[name]:
                distance = (v.co - center).length
                if distance < radius:
                    shape.data[v.index].co += delta * (0.5 + 0.5 * math.cos(math.pi * distance / radius))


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
    fig_obj, zone_counts = build_figure_mesh(rig_schema, rig_source, arm_obj, out_dir)
    psd_keys = bake_pose_space_correctives(arm_obj, fig_obj, rig_schema)
    add_torso_shapes(fig_obj, rig_schema)

    n_bones = len(arm_obj.data.bones)
    n_verts = len(fig_obj.data.vertices)
    n_faces = len(fig_obj.data.polygons)
    assert n_bones == 90, f"Expected 90 bones, got {n_bones}"
    assert n_verts == len(rig_source["vertices"]), f"Expected {len(rig_source['vertices'])} verts, got {n_verts}"
    assert n_faces == len(rig_source["faces"]), f"Expected {len(rig_source['faces'])} faces, got {n_faces}"
    assert len(psd_keys) == 8, f"Expected 8 PSD shape keys, got {len(psd_keys)}"
    assert all(len(v.groups) <= 4 for v in fig_obj.data.vertices), "Vertex exceeded 4 bone weights"
    assert (out_dir / "muscle-mask.png").exists(), "Expected muscle-mask.png to be generated"

    blend_path = out_dir / "base-figure.blend"
    glb_path = out_dir / "base-figure.glb"

    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_skins=True,
        export_normals=True,
        export_morph=True,
        export_morph_normal=True,
        export_animations=False,
    )
    min_zone_id = min(zone_counts, key=lambda k: zone_counts[k])
    print(
        f"Built rig -> {blend_path} and {glb_path} "
        f"({n_bones} bones, {n_verts} verts, {n_faces} faces, {len(psd_keys)} PSD shape keys, "
        f"{len(rig_schema['muscle_zones'])} muscle zones, min zone {min_zone_id}={zone_counts[min_zone_id]} texels)"
    )


if __name__ == "__main__":
    main()
