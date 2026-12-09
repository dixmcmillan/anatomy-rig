#!/usr/bin/env python3
"""Headless Blender script: generate canonical biomechanical rig + anatomical mannequin (.blend & .glb).

Usage:
  blender --background --python scripts/build_rig.py -- --schema schemas/rig-schema.json --out-dir dist
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Build canonical biomechanical rig in Blender.")
    parser.add_argument("--schema", required=True, help="Path to schemas/rig-schema.json")
    parser.add_argument("--out-dir", required=True, help="Output directory for base-figure.blend/.glb")
    return parser.parse_args(argv)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(
    name: str,
    rgba: tuple[float, float, float, float],
    roughness: float = 0.6,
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


def add_ellipsoid(
    bm: bmesh.types.BMesh,
    center: tuple[float, float, float],
    radii: tuple[float, float, float],
    mat_idx: int,
    bone_idx: int,
    deform_layer,
    rot_euler: tuple[float, float, float] = (0.0, 0.0, 0.0),
    segments: int = 18,
    rings: int = 12,
) -> None:
    rot = Euler(rot_euler, "XYZ").to_matrix().to_4x4()
    scale = Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0))
    trans = Matrix.Translation(Vector(center))
    xform = trans @ rot @ scale

    ret = bmesh.ops.create_uvsphere(
        bm,
        u_segments=segments,
        v_segments=rings,
        radius=1.0,
        matrix=xform,
    )
    verts = ret["verts"]
    vert_set = set(verts)
    for v in verts:
        v[deform_layer][bone_idx] = 1.0
    for f in bm.faces:
        if all(v in vert_set for v in f.verts):
            f.material_index = mat_idx
            f.smooth = True


def add_tapered_limb(
    bm: bmesh.types.BMesh,
    p0: tuple[float, float, float],
    p1: tuple[float, float, float],
    r0: tuple[float, float],
    r1: tuple[float, float],
    mat_idx: int,
    bone_idx: int,
    deform_layer,
    segments: int = 18,
) -> None:
    """Create a smooth rounded tapered limb segment between p0 and p1 with elliptical cross-sections (rx, ry)."""
    v0 = Vector(p0)
    v1 = Vector(p1)
    axis = v1 - v0
    length = axis.length
    if length < 1e-5:
        return

    z_dir = axis.normalized()
    up_ref = Vector((0.0, -1.0, 0.0)) if abs(z_dir.dot(Vector((0.0, -1.0, 0.0)))) < 0.95 else Vector((1.0, 0.0, 0.0))
    x_dir = up_ref.cross(z_dir).normalized()
    y_dir = z_dir.cross(x_dir).normalized()

    # Profile stations along length with rounded end caps
    stations = [
        (0.00, 0.35, 0.0),
        (0.05, 0.82, 0.0),
        (0.15, 1.00, 0.15),
        (0.50, 1.03, 0.50),
        (0.85, 1.00, 0.85),
        (0.95, 0.82, 1.0),
        (1.00, 0.35, 1.0),
    ]

    ring_verts: list[list[bmesh.types.BMVert]] = []
    for t_pos, bulge, t_rad in stations:
        rx = (r0[0] * (1.0 - t_rad) + r1[0] * t_rad) * bulge
        ry = (r0[1] * (1.0 - t_rad) + r1[1] * t_rad) * bulge
        c = v0 + z_dir * (t_pos * length)
        ring: list[bmesh.types.BMVert] = []
        for i in range(segments):
            ang = 2.0 * math.pi * i / segments
            pt = c + x_dir * (math.cos(ang) * rx) + y_dir * (math.sin(ang) * ry)
            vert = bm.verts.new(pt)
            vert[deform_layer][bone_idx] = 1.0
            ring.append(vert)
        ring_verts.append(ring)

    new_faces: list[bmesh.types.BMFace] = []
    for r_idx in range(len(ring_verts) - 1):
        r_a = ring_verts[r_idx]
        r_b = ring_verts[r_idx + 1]
        for i in range(segments):
            ni = (i + 1) % segments
            try:
                f = bm.faces.new((r_a[i], r_a[ni], r_b[ni], r_b[i]))
                new_faces.append(f)
            except ValueError:
                pass

    # End caps
    for end_ring, flip in ((ring_verts[0], True), (ring_verts[-1], False)):
        try:
            verts_cap = list(reversed(end_ring)) if flip else end_ring
            f = bm.faces.new(verts_cap)
            new_faces.append(f)
        except ValueError:
            pass

    for f in new_faces:
        f.material_index = mat_idx
        f.smooth = True


def build_figure_mesh(rig_schema: dict, arm_obj: bpy.types.Object) -> bpy.types.Object:
    mesh = bpy.data.meshes.new("AnatomyFigureMesh")
    fig_obj = bpy.data.objects.new("AnatomyFigure", mesh)
    bpy.context.collection.objects.link(fig_obj)

    # Create vertex groups matching bone names in exact schema order
    bone_index: dict[str, int] = {}
    for idx, bspec in enumerate(rig_schema["bones"]):
        fig_obj.vertex_groups.new(name=bspec["name"])
        bone_index[bspec["name"]] = idx

    # Materials
    mat_body = make_material("mat_body_shell", (0.78, 0.81, 0.85, 1.0), roughness=0.58)
    mat_joint = make_material("mat_joint_marker", (0.24, 0.29, 0.36, 1.0), roughness=0.40, metallic=0.18)
    mat_cue = make_material("mat_anterior_cue", (0.35, 0.42, 0.50, 1.0), roughness=0.45)

    materials: list[bpy.types.Material] = [mat_body, mat_joint, mat_cue]
    mat_index: dict[str, int] = {
        "mat_body_shell": 0,
        "mat_joint_marker": 1,
        "mat_anterior_cue": 2,
    }

    for mz in rig_schema["muscle_zones"]:
        m_mat = make_material(mz["material"], (0.71, 0.67, 0.65, 1.0), roughness=0.52)
        mat_index[mz["id"]] = len(materials)
        materials.append(m_mat)

    for m in materials:
        fig_obj.data.materials.append(m)

    bm = bmesh.new()
    deform_layer = bm.verts.layers.deform.new()

    m_body = mat_index["mat_body_shell"]
    m_joint = mat_index["mat_joint_marker"]
    m_cue = mat_index["mat_anterior_cue"]

    # --- Structural torso & head ---
    # Pelvis block
    add_ellipsoid(bm, (0.0, 0.0, 0.94), (0.145, 0.095, 0.095), m_body, bone_index["pelvis"], deform_layer)
    # Lumbar core column
    add_tapered_limb(bm, (0.0, 0.0, 1.01), (0.0, 0.0, 1.20), (0.125, 0.088), (0.132, 0.095), m_body, bone_index["spine_lumbar"], deform_layer)
    # Thoracic ribcage
    add_ellipsoid(bm, (0.0, 0.004, 1.315), (0.160, 0.112, 0.140), m_body, bone_index["spine_thoracic"], deform_layer)
    # Sternum anterior orientation cue
    add_ellipsoid(bm, (0.0, -0.105, 1.33), (0.022, 0.014, 0.072), m_cue, bone_index["spine_thoracic"], deform_layer)
    # Neck
    add_tapered_limb(bm, (0.0, 0.0, 1.43), (0.0, 0.0, 1.56), (0.056, 0.056), (0.050, 0.050), m_body, bone_index["neck"], deform_layer)
    # Head cranium + jaw + nose orientation cue
    add_ellipsoid(bm, (0.0, 0.005, 1.655), (0.078, 0.095, 0.102), m_body, bone_index["head"], deform_layer)
    add_ellipsoid(bm, (0.0, -0.028, 1.590), (0.056, 0.068, 0.058), m_body, bone_index["head"], deform_layer)
    add_ellipsoid(bm, (0.0, -0.100, 1.645), (0.014, 0.020, 0.024), m_cue, bone_index["head"], deform_layer)
    add_ellipsoid(bm, (0.0, -0.086, 1.678), (0.048, 0.012, 0.010), m_cue, bone_index["head"], deform_layer)

    # --- Bilateral limbs & joint markers ---
    for side, sx in (("L", 1.0), ("R", -1.0)):
        # Clavicle bar & scapula blade
        add_tapered_limb(
            bm,
            (sx * 0.025, -0.055, 1.415),
            (sx * 0.175, -0.010, 1.425),
            (0.016, 0.014),
            (0.018, 0.015),
            m_cue,
            bone_index[f"clavicle_{side}"],
            deform_layer,
        )
        add_ellipsoid(
            bm,
            (sx * 0.115, 0.095, 1.355),
            (0.052, 0.018, 0.072),
            m_body,
            bone_index[f"scapula_{side}"],
            deform_layer,
            rot_euler=(0.0, sx * 0.12, -sx * 0.18),
        )

        # Shoulder joint marker
        add_ellipsoid(bm, (sx * 0.195, 0.0, 1.410), (0.044, 0.044, 0.044), m_joint, bone_index[f"upper_arm_{side}"], deform_layer)
        # Upper arm
        add_tapered_limb(
            bm,
            (sx * 0.195, 0.0, 1.400),
            (sx * 0.195, 0.0, 1.115),
            (0.046, 0.048),
            (0.036, 0.038),
            m_body,
            bone_index[f"upper_arm_{side}"],
            deform_layer,
        )
        # Elbow joint marker
        add_ellipsoid(bm, (sx * 0.195, 0.0, 1.110), (0.034, 0.034, 0.034), m_joint, bone_index[f"forearm_{side}"], deform_layer)
        # Proximal forearm
        add_tapered_limb(
            bm,
            (sx * 0.195, 0.0, 1.105),
            (sx * 0.195, 0.0, 0.975),
            (0.038, 0.040),
            (0.032, 0.034),
            m_body,
            bone_index[f"forearm_{side}"],
            deform_layer,
        )
        # Distal forearm (pronation/supination twist bone)
        add_tapered_limb(
            bm,
            (sx * 0.195, 0.0, 0.985),
            (sx * 0.195, 0.0, 0.855),
            (0.032, 0.034),
            (0.025, 0.028),
            m_body,
            bone_index[f"forearm_twist_{side}"],
            deform_layer,
        )
        # Wrist joint + hand (thumb forward cue)
        add_ellipsoid(bm, (sx * 0.195, 0.0, 0.850), (0.024, 0.026, 0.022), m_joint, bone_index[f"hand_{side}"], deform_layer)
        add_ellipsoid(bm, (sx * 0.195, -0.005, 0.775), (0.017, 0.042, 0.072), m_body, bone_index[f"hand_{side}"], deform_layer)
        add_ellipsoid(bm, (sx * 0.192, -0.052, 0.790), (0.011, 0.018, 0.028), m_cue, bone_index[f"hand_{side}"], deform_layer)

        # Hip joint marker
        add_ellipsoid(bm, (sx * 0.095, 0.0, 0.900), (0.048, 0.048, 0.048), m_joint, bone_index[f"thigh_{side}"], deform_layer)
        # Thigh
        add_tapered_limb(
            bm,
            (sx * 0.095, 0.0, 0.895),
            (sx * 0.095, 0.0, 0.485),
            (0.072, 0.076),
            (0.052, 0.054),
            m_body,
            bone_index[f"thigh_{side}"],
            deform_layer,
        )
        # Knee joint + patella anterior cue
        add_ellipsoid(bm, (sx * 0.095, 0.0, 0.480), (0.046, 0.046, 0.046), m_joint, bone_index[f"shin_{side}"], deform_layer)
        add_ellipsoid(bm, (sx * 0.095, -0.048, 0.485), (0.022, 0.014, 0.024), m_cue, bone_index[f"shin_{side}"], deform_layer)
        # Shin
        add_tapered_limb(
            bm,
            (sx * 0.095, 0.0, 0.475),
            (sx * 0.095, 0.0, 0.080),
            (0.048, 0.052),
            (0.032, 0.035),
            m_body,
            bone_index[f"shin_{side}"],
            deform_layer,
        )
        # Ankle joint
        add_ellipsoid(bm, (sx * 0.095, 0.0, 0.075), (0.033, 0.035, 0.032), m_joint, bone_index[f"foot_{side}"], deform_layer)
        # Foot (flat bottom near Z=0.0)
        add_ellipsoid(bm, (sx * 0.095, -0.055, 0.032), (0.042, 0.098, 0.032), m_body, bone_index[f"foot_{side}"], deform_layer)
        # Toes
        add_ellipsoid(bm, (sx * 0.095, -0.175, 0.020), (0.039, 0.044, 0.020), m_cue, bone_index[f"toes_{side}"], deform_layer)

    # --- Sculpted Anatomical Muscle-Zone Overlays (24 highlightable zones) ---
    # Midline trunk muscles
    add_ellipsoid(bm, (0.0, -0.088, 1.115), (0.082, 0.028, 0.115), mat_index["abdominals"], bone_index["spine_lumbar"], deform_layer)
    add_ellipsoid(bm, (-0.042, 0.082, 1.135), (0.034, 0.026, 0.120), mat_index["erector_spinae"], bone_index["spine_lumbar"], deform_layer)
    add_ellipsoid(bm, (0.042, 0.082, 1.135), (0.034, 0.026, 0.120), mat_index["erector_spinae"], bone_index["spine_lumbar"], deform_layer)

    for side, sx in (("L", 1.0), ("R", -1.0)):
        # Upper body
        add_ellipsoid(
            bm,
            (sx * 0.210, -0.004, 1.390),
            (0.050, 0.056, 0.068),
            mat_index[f"deltoid_{side}"],
            bone_index[f"upper_arm_{side}"],
            deform_layer,
        )
        add_ellipsoid(
            bm,
            (sx * 0.196, -0.032, 1.255),
            (0.033, 0.032, 0.088),
            mat_index[f"biceps_{side}"],
            bone_index[f"upper_arm_{side}"],
            deform_layer,
        )
        add_ellipsoid(
            bm,
            (sx * 0.198, 0.034, 1.265),
            (0.035, 0.033, 0.095),
            mat_index[f"triceps_{side}"],
            bone_index[f"upper_arm_{side}"],
            deform_layer,
        )
        add_ellipsoid(
            bm,
            (sx * 0.082, -0.098, 1.345),
            (0.072, 0.032, 0.056),
            mat_index[f"pectoralis_{side}"],
            bone_index["spine_thoracic"],
            deform_layer,
            rot_euler=(0.0, 0.0, -sx * 0.18),
        )
        add_ellipsoid(
            bm,
            (sx * 0.088, 0.048, 1.445),
            (0.076, 0.036, 0.034),
            mat_index[f"trapezius_upper_{side}"],
            bone_index[f"clavicle_{side}"],
            deform_layer,
            rot_euler=(0.0, sx * 0.25, 0.0),
        )
        add_ellipsoid(
            bm,
            (sx * 0.118, 0.086, 1.255),
            (0.062, 0.032, 0.105),
            mat_index[f"latissimus_{side}"],
            bone_index["spine_thoracic"],
            deform_layer,
            rot_euler=(0.0, -sx * 0.15, sx * 0.22),
        )
        add_ellipsoid(
            bm,
            (sx * 0.148, -0.025, 1.270),
            (0.026, 0.048, 0.068),
            mat_index[f"serratus_{side}"],
            bone_index["spine_thoracic"],
            deform_layer,
        )

        # Lower body
        add_ellipsoid(
            bm,
            (sx * 0.082, 0.078, 0.905),
            (0.076, 0.052, 0.082),
            mat_index[f"gluteus_maximus_{side}"],
            bone_index["pelvis"],
            deform_layer,
        )
        add_ellipsoid(
            bm,
            (sx * 0.098, -0.046, 0.695),
            (0.056, 0.044, 0.155),
            mat_index[f"quadriceps_{side}"],
            bone_index[f"thigh_{side}"],
            deform_layer,
        )
        add_ellipsoid(
            bm,
            (sx * 0.095, 0.048, 0.695),
            (0.050, 0.042, 0.150),
            mat_index[f"hamstrings_{side}"],
            bone_index[f"thigh_{side}"],
            deform_layer,
        )
        add_ellipsoid(
            bm,
            (sx * 0.095, 0.038, 0.325),
            (0.042, 0.036, 0.108),
            mat_index[f"calves_{side}"],
            bone_index[f"shin_{side}"],
            deform_layer,
        )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    # Bind mesh to armature
    fig_obj.parent = arm_obj
    mod = fig_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    return fig_obj


def main() -> None:
    args = parse_args()
    schema_path = Path(args.schema).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    rig_schema = json.loads(schema_path.read_text(encoding="utf-8"))
    clear_scene()
    arm_obj = build_armature(rig_schema)
    build_figure_mesh(rig_schema, arm_obj)

    blend_path = out_dir / "base-figure.blend"
    glb_path = out_dir / "base-figure.glb"

    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_yup=True,
        export_skins=True,
        export_animations=False,
    )
    print(f"Built rig -> {blend_path} and {glb_path}")


if __name__ == "__main__":
    main()
