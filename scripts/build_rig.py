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

from scripts.compile_motion import _apply_clinical_fk_dofs, _apply_coupled_rhythms, smoothstep  # noqa: E402
from rig.muscle_zones import bake_muscle_mask_texture  # noqa: E402


CLAY_BASE_RGBA = (0.68, 0.65, 0.60, 1.0)
CLAY_ROUGHNESS = 0.61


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


def bell(a: float) -> float:
    return math.exp(-a * a)


def refine_landmarks(co: Vector) -> None:
    """Shallow relief in the 1.75 m bind pose, before baking correctives."""
    x, y, z = abs(co.x), co.y, co.z
    side = math.copysign(1, co.x)
    if 1.37 < z < 1.55 and y < 0:
        # Follow the upward slope of the clavicle from sternum to shoulder.
        # Here the chest faces both forward and up. Shape the ridge and its
        # hollow together, tapering before the deltoid and the throat.
        front = smoothstep(-y / 0.065)
        span = smoothstep((x - 0.008) / 0.035) * smoothstep((0.173 - x) / 0.052)
        height = z - (1.402 + 0.33 * x)
        ridge = bell(height / 0.014)
        hollow = bell((height - 0.026) / 0.017)
        relief = 0.0055 * front * span * (ridge - hollow)
        neck = bell((x - 0.024 - 0.27 * (z - 1.43)) / 0.012) * bell((z - 1.477) / 0.047)
        co.y -= 0.8 * relief + 0.0028 * front * neck * smoothstep((1.55 - z) / 0.02)
        co.z += 0.6 * relief
    elif 0.81 < z < 0.97 and x > 0.23:
        # The back of the hand faces out. Keep the palm and finger pads
        # unchanged so grips, pinch and weight-bearing poses still fit.
        dorsal = smoothstep((x - (0.254 + 0.19 * (0.944 - z))) / 0.012)
        for knuckle, height in ((-0.046, 0.839), (-0.024, 0.839), (-0.002, 0.845), (0.017, 0.854)):
            line = knuckle + (-0.015 - knuckle) * (z - height) / (0.944 - height)
            ridge = bell((y - line) / 0.006)
            co.x += side * dorsal * ridge * (
                0.0017 * bell((z - height) / 0.011) + 0.0009 * bell((z - 0.884) / 0.038)
            )
    elif 0.82 < z < 1.07 and x < 0.19:
        # Front of the iliac crest above a softer diagonal hip crease.
        front = smoothstep(-y / 0.07)
        crest = bell((x - 0.132) / 0.035) * bell((z - 0.966 - 0.35 * (x - 0.132)) / 0.027)
        crease = bell((x - 0.103) / 0.052) * bell((z - 0.843 - 0.62 * x) / 0.017)
        co.y += front * (0.003 * crease - 0.0035 * crest)
        co.x += side * 0.002 * front * crest
    elif 0.40 < z < 0.55 and y > 0:
        # Taper the fold behind the knee, away from kneeling contacts.
        co.y -= 0.0025 * smoothstep(y / 0.065) * bell((z - 0.475) / 0.016) * bell((x - 0.115) / 0.042)
    elif 0.035 < z < 0.16:
        # Ankle contours and instep. Fade out before the sole and toes.
        outer = x > 0.115
        ankle = bell((z - (0.077 if outer else 0.089)) / 0.015) * bell((y - 0.005) / 0.021)
        co.x += side * (0.002 if outer else -0.002) * ankle * smoothstep(abs(x - 0.115) / 0.026)
        instep = bell((x - 0.102) / 0.018) * bell((y + 0.083) / 0.042)
        co.z += 0.0018 * instep * smoothstep((z - 0.035) / 0.022) * smoothstep((0.16 - z) / 0.03)


class Surface:
    """The bind surface before any sculpting. Every region reads this one
    surface and returns offsets, so a region can be removed on its own.

    Regions only take material away. A landmark is a hollow around skin that
    stays where it was, so a hand, prop or floor that rested on the old
    surface cannot end up inside the new one."""

    def __init__(self, bm: bmesh.types.BMesh, weights: list[dict[str, float]], rig_schema: dict) -> None:
        self.co = [v.co.copy() for v in bm.verts]
        self.normal = [v.normal.copy() for v in bm.verts]
        self.weights = weights
        self.adj = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
        self.bones = {b["name"]: (Vector(b["head"]), Vector(b["tail"])) for b in rig_schema["bones"]}

    def left(self, index: int) -> tuple[Vector, Vector, float]:
        """Position and normal mirrored onto the left side, and the side sign."""
        co, normal = self.co[index], self.normal[index]
        side = math.copysign(1.0, co.x)
        return Vector((abs(co.x), co.y, co.z)), Vector((side * normal.x, normal.y, normal.z)), side

    def weight(self, index: int, prefixes: tuple[str, ...]) -> float:
        return sum(w for name, w in self.weights[index].items() if name.startswith(prefixes))

    def relax(self, mask: dict[int, float], passes: int) -> dict[int, Vector]:
        """Average masked vertices toward their neighbours to soften facets."""
        co = {i: self.co[i].copy() for i in mask}
        for _ in range(passes):
            moved = {}
            for i, amount in mask.items():
                ring = [co.get(j, self.co[j]) for j in self.adj[i]]
                moved[i] = co[i].lerp(sum(ring, Vector()) / len(ring), 0.5 * amount)
            co = moved
        return {i: co[i] - self.co[i] for i in mask}


def moat(a: float, spread: float = 1.8) -> float:
    """A landmark that adds no material: zero on its high point, a hollow ring around it."""
    return bell(a) - bell(a / spread)


def mirrored(offset: Vector, side: float) -> Vector:
    return Vector((side * offset.x, offset.y, offset.z))


def segment_distance(point: Vector, start: Vector, end: Vector) -> tuple[float, float]:
    """Distance to a segment and the position along it from 0 to 1."""
    span = end - start
    along = min(1.0, max(0.0, (point - start).dot(span) / span.length_squared))
    return (point - start - span * along).length, along


HAND_BONES = ("hand_", "palm_pinky_", "thumb_", "index_", "middle_", "ring_", "pinky_")
FINGERS = ("index", "middle", "ring", "pinky")


def sculpt_hands(surface: Surface) -> dict[int, Vector]:
    """Knuckles, finger joints and softer nails on the back of the hand.

    Only skin that faces away from the palm moves, so grips, pinches and
    weight-bearing palms keep their fit. Each joint keeps its height and the
    skin around it sinks.
    """
    outward = Vector((1.0, 0.0, 0.0))
    # Each joint: centre, finger axis, back-of-hand direction, height, length, width.
    joints = []
    knuckles = []
    for finger in FINGERS + ("thumb",):
        back = Vector((0.35, -0.9, 0.25)) if finger == "thumb" else outward
        sizes = ((0.0014, 0.0085, 0.0080), (0.0016, 0.0062, 0.0075), (0.0009, 0.0048, 0.0065))
        if finger == "thumb":
            sizes = ((0.0, 0.0, 0.0), (0.0020, 0.0080, 0.0090), (0.0010, 0.0055, 0.0075))
        for segment, (height, length, width) in zip(("01", "02", "03"), sizes):
            head, tail = surface.bones[f"{finger}_{segment}_L"]
            axis = (tail - head).normalized()
            dorsal = (back - axis * back.dot(axis)).normalized()
            # The index knuckle rests on the floor and on the other hand in
            # side-lying clips, so it and the skin around it stay put.
            if height and (finger, segment) != ("index", "01"):
                joints.append((head, axis, dorsal, height, length, width))
            if segment == "01" and finger != "thumb":
                knuckles.append((head, axis, dorsal))
    # A shallow valley between neighbouring knuckles, just past the joint line.
    valleys = [((a + b) / 2 + axis * 0.004, axis, dorsal) for (a, axis, dorsal), (b, _, _) in zip(knuckles, knuckles[1:])]

    index_knuckle = surface.bones["index_01_L"][0]
    offsets: dict[int, Vector] = {}
    nails: dict[int, float] = {}
    for index in range(len(surface.co)):
        hand = surface.weight(index, HAND_BONES)
        if hand <= 0.0:
            continue
        co, normal, side = surface.left(index)
        offset = Vector()
        for centre, axis, dorsal, height, length, width in joints:
            rel = co - centre
            if rel.dot(dorsal) < 0.0:
                continue
            along, across = rel.dot(axis), rel.dot(axis.cross(dorsal))
            facing = smoothstep((normal.dot(dorsal) - 0.1) / 0.5)
            ring = bell(along / length) * bell(across / width) - bell(along / (1.8 * length)) * bell(across / (1.8 * width))
            offset += dorsal * (height * facing * ring)
        for centre, axis, dorsal in valleys:
            rel = co - centre
            if rel.dot(dorsal) >= 0.0:
                facing = smoothstep((normal.dot(dorsal) - 0.1) / 0.5)
                offset -= dorsal * (0.0010 * facing * bell(rel.dot(axis) / 0.0080) * bell(rel.dot(axis.cross(dorsal)) / 0.0045))
        # Head of the ulna on the little-finger side of the wrist.
        offset += normal * (0.0020 * moat((co - Vector((0.2745, 0.0005, 0.958))).length / 0.010))
        offset *= smoothstep(((co - index_knuckle).length - 0.012) / 0.008)
        if offset.length > 1e-6:
            offsets[index] = mirrored(offset * hand, side)
        tip = max(surface.weight(index, (f"{f}_03_",)) for f in FINGERS + ("thumb",))
        if tip > 0.5:
            finger = max(FINGERS + ("thumb",), key=lambda f: surface.weight(index, (f"{f}_03_",)))
            head, tail = surface.bones[f"{finger}_03_L"]
            back = Vector((0.35, -0.9, 0.25)) if finger == "thumb" else outward
            axis = (tail - head).normalized()
            dorsal = (back - axis * back.dot(axis)).normalized()
            facing = smoothstep((normal.dot(dorsal) + 0.25) / 0.6)
            reach = smoothstep(((co - head).dot(axis) / (tail - head).length - 0.15) / 0.3)
            if facing * reach > 0.02:
                nails[index] = facing * reach * (0.5 if finger == "thumb" else 1.0)
    # The source mesh has flat nail plates with hard rims. Soften them into
    # a rounded fingertip that still hints at the nail.
    for index, offset in surface.relax(nails, 5).items():
        offsets[index] = offsets.get(index, Vector()) + offset
    return offsets


FOOT_BONES = ("hindfoot_", "midfoot_", "forefoot_", "toe_")


def sculpt_feet(surface: Surface) -> dict[int, Vector]:
    """Outer ankle bone, Achilles tendon, inner arch and toe joints. The soles stay put."""
    offsets: dict[int, Vector] = {}
    soften: dict[int, float] = {}
    toes = []
    for toe in range(1, 6):
        head, tail = surface.bones[f"toe_{toe}_02_L"]
        toes.append((toe, head, (tail - head).normalized(), (tail - head).length))
    for index in range(len(surface.co)):
        co, normal, side = surface.left(index)
        if co.z > 0.26:
            continue
        foot = surface.weight(index, FOOT_BONES)
        lower_leg = foot + surface.weight(index, ("shin_",))
        if lower_leg <= 0.0 or co.x > 0.2:
            continue
        # Anything that faces the floor or rests on it is left alone.
        free = smoothstep((normal.z + 0.45) / 0.35) * smoothstep((co.z - 0.008) / 0.014)
        offset = Vector()
        # Outer ankle bone: a hollow behind and below it.
        # The back of the heel, the instep and the inner ankle rest on a
        # floor, bench or step somewhere in the library, so they stay put.
        clear = smoothstep((co.z - 0.058) / 0.012)
        offset += normal * (0.0050 * clear * smoothstep((co.y + 0.020) / 0.015) * moat((co - Vector((0.1490, 0.0150, 0.0720))).length / 0.020))
        if co.y > 0.015:
            # The source tendon is one sharp row of vertices. Set that row
            # back into a rounded cord and hollow the skin on each side.
            rise = smoothstep((co.z - 0.045) / 0.025) * smoothstep((0.215 - co.z) / 0.07)
            across = abs(co.x - 0.111)
            behind = smoothstep((co.y - 0.035) / 0.015)
            tendon = -0.0036 * bell(across / 0.005) - 0.0016 * behind * bell((across - 0.025) / 0.008)
            offset += normal * (clear * rise * tendon * smoothstep((co.y - 0.015) / 0.02))
        # Inner arch: lift the hollow.
        arch = bell((co.y + 0.060) / 0.040) * smoothstep((0.106 - co.x) / 0.024)
        lift = arch * bell((co.z - 0.020) / 0.014) * smoothstep((0.25 - normal.z) / 0.5)
        offset += Vector((0.0012, 0.0, 0.0010)) * lift
        # Toe joints.
        for toe, head, axis, length in toes:
            rel = co - head
            if abs(rel.x) < 0.02 and normal.z > 0.0:
                height = 0.0020 if toe == 1 else 0.0015
                width = 0.010 if toe == 1 else 0.006
                along = rel.dot(axis)
                offset.z += height * foot * (bell(along / 0.005) * bell(rel.x / width) - bell(along / 0.009) * bell(rel.x / (1.8 * width)))
        if offset.length * free > 1e-6:
            offsets[index] = mirrored(offset * free, side)
        nail = max(surface.weight(index, (f"toe_{toe}_02_",)) for toe in range(1, 6))
        if nail > 0.5 and normal.z > 0.2:
            toe, head, axis, length = max(toes, key=lambda t: surface.weight(index, (f"toe_{t[0]}_02_",)))
            reach = smoothstep(((co - head).dot(axis) / length - 0.2) / 0.3)
            soften[index] = smoothstep((normal.z - 0.2) / 0.4) * reach
    for index, offset in surface.relax({i: w for i, w in soften.items() if w > 0.02}, 4).items():
        offsets[index] = offsets.get(index, Vector()) + offset
    return offsets


def sculpt_neck(surface: Surface) -> dict[int, Vector]:
    """Neck muscles, the notch between the collarbones and a firmer clavicle."""
    mastoid, sternum = Vector((0.0600, -0.0020, 1.5720)), Vector((0.0170, -0.0740, 1.4400))
    offsets: dict[int, Vector] = {}
    for index in range(len(surface.co)):
        co, normal, side = surface.left(index)
        if not (1.36 < co.z < 1.61 and co.x < 0.21):
            continue
        if surface.weight(index, ("upper_arm",)) > 0.5:
            continue
        offset = Vector()
        # Sternocleidomastoid: from behind the ear to the top of the sternum.
        distance, along = segment_distance(co, mastoid, sternum)
        taper = smoothstep(along / 0.18) * smoothstep((1.0 - along) / 0.12)
        offset += normal * (0.0062 * taper * moat(distance / 0.0145))
        # Hollow between the two muscles above the sternum, and the notch.
        offset -= normal * (0.0040 * bell((co - Vector((0.0, -0.0790, 1.4450))).length / 0.015))
        # Larynx, kept faint on a neutral figure.
        offset += normal * (0.0020 * moat(co.x / 0.013) * bell((co.z - 1.492) / 0.016) * smoothstep(-co.y / 0.05))
        # Nape: a furrow between two columns of muscle, and the bump of C7.
        if co.y > 0.0:
            back = smoothstep(co.y / 0.02) * bell((co.z - 1.535) / 0.04)
            offset -= normal * (back * (0.0020 * bell(co.x / 0.010) + 0.0010 * bell((co.x - 0.046) / 0.012)))
            offset += normal * (0.0034 * moat((co - Vector((0.0, 0.0480, 1.4700))).length / 0.016))
        if co.y < 0.0:
            # Collarbone: same line as refine_landmarks, drawn firmer, with a
            # rounded end at the sternum and a hollow under the outer third.
            front = smoothstep(-co.y / 0.06)
            height = co.z - (1.402 + 0.33 * co.x)
            span = smoothstep((co.x - 0.012) / 0.02) * smoothstep((0.165 - co.x) / 0.04)
            offset += normal * (0.0054 * front * span * moat(height / 0.012))
            offset += normal * (0.0030 * moat((co - Vector((0.0270, -0.0800, 1.4110))).length / 0.016))
            offset -= normal * (0.0014 * front * bell((co.x - 0.135) / 0.03) * bell((height + 0.030) / 0.016))
        if offset.length > 1e-6:
            offsets[index] = mirrored(offset, side)
    return offsets


def sculpt_pelvis(surface: Surface) -> dict[int, Vector]:
    """Front point of the pelvis and the groin line below it.

    Most of the pelvis rests on something in the library: the seat and the
    small of the back when lying face up, the lower belly when lying face
    down, and hands on the outer hip. That skin stays put, which leaves the
    front of the hip.
    """
    front_point = Vector((0.122, -0.106, 0.992))
    offsets: dict[int, Vector] = {}
    for index in range(len(surface.co)):
        co, normal, side = surface.left(index)
        if not (0.82 < co.z < 1.12 and co.x < 0.2 and co.y < 0.0):
            continue
        trunk = surface.weight(index, ("pelvis", "spine_", "thigh_"))
        if trunk < 0.5:
            continue
        offset = Vector()
        # Front point of the pelvis (ASIS) and the groin line that runs
        # from it down to the pubic bone.
        offset += normal * (0.0060 * moat((co - front_point).length / 0.026))
        groin, along = segment_distance(co, front_point + Vector((-0.006, 0.0, -0.030)), Vector((0.030, -0.100, 0.895)))
        offset -= normal * (0.0016 * bell(groin / 0.018) * smoothstep((1.0 - along) / 0.3) * smoothstep(-co.y / 0.05))
        hand_rest = smoothstep((co.x - 0.112) / 0.02) * smoothstep((co.y + 0.100) / 0.02)
        belly = smoothstep((0.075 - co.x) / 0.02) * smoothstep((co.z - 0.945) / 0.02)
        offset *= (1.0 - hand_rest) * (1.0 - belly) * smoothstep((trunk - 0.5) / 0.3)
        if offset.length > 1e-6:
            offsets[index] = mirrored(offset, side)
    return offsets


SCULPT_REGIONS = (sculpt_hands, sculpt_feet, sculpt_neck, sculpt_pelvis)


def sculpt_surface(bm: bmesh.types.BMesh, weights: list[dict[str, float]], rig_schema: dict) -> None:
    surface = Surface(bm, weights, rig_schema)
    offsets = []
    for co in surface.co:
        moved = co.copy()
        refine_landmarks(moved)
        offsets.append(moved - co)
    for region in SCULPT_REGIONS:
        for index, offset in region(surface).items():
            # Take material away only. See Surface.
            out = offset.dot(surface.normal[index])
            offsets[index] += offset - surface.normal[index] * out if out > 0.0 else offset
    for vertex, offset in zip(bm.verts, offsets):
        vertex.co += offset


def refine_shoulder(co: Vector, weights: dict[str, float]) -> None:
    """Keep the side of the chest on the ribs as the scapula moves overhead."""
    x, y, z = abs(co.x), co.y, co.z
    if not (1.23 < z < 1.53 and x < 0.31):
        return
    # A small amount of arm or blade weight below the axillary fold drags a
    # ridge of rib skin up the arm. Transfer it to the nearest thoracic group.
    spine = [name for name in weights if name.startswith("spine_thoracic")]
    arm = sum(w for name, w in weights.items() if name.startswith("upper_arm"))
    if spine and arm < 0.68:
        anchor = max(spine, key=weights.get)
        # Leave the central back and its floor and roller contacts alone.
        fade = (
            smoothstep((1.41 - z) / 0.125)
            * smoothstep((0.68 - arm) / 0.48)
            * smoothstep((x - 0.105) / 0.04)
        )
        for name in weights:
            if name.startswith(("scapula_", "upper_arm", "clavicle_")):
                amount = weights[name] * fade
                weights[anchor] += amount
                weights[name] -= amount

    # Shallow paired ridges follow the clavicle in front and the scapular
    # spine behind. Keep the deltoid rounded over the outside of the joint.
    if y < 0:
        co.y -= 0.002 * smoothstep(-y / 0.06) * bell((x - 0.10) / 0.049) * bell((z - 1.395 - 0.29 * x) / 0.014)
    else:
        co.y += 0.001 * smoothstep(y / 0.05) * bell((x - 0.105) / 0.052) * bell((z - 1.375 - 0.34 * x) / 0.019)
    co.x += math.copysign(0.0015 * bell((x - 0.239) / 0.025) * bell((z - 1.395) / 0.044), co.x)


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
        weights = {source_bones[idx]: wt for idx, wt in weights_data[vi]}
        point = Vector(co)
        refine_shoulder(point, weights)
        v = bm.verts.new(point)
        bw_map = {name: wt for name, wt in weights.items() if wt > 0.0}
        assert 1 <= len(bw_map) <= 4, f"Vertex {vi} has {len(bw_map)} weights (expected 1..4)"
        assert abs(sum(bw_map.values()) - 1.0) < 1e-5, f"Vertex {vi} weights must sum to one"
        for name, wt in bw_map.items():
            v[deform_layer][bone_index[name]] = wt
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

    # The zone classifier reads positions. Bake against the original surface
    # so local relief cannot move a muscle boundary on the shared UV map.
    sculpt_surface(bm, vert_bone_weights, rig_schema)
    bm.normal_update()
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
    micro_vals = dict(dofs_map)
    _apply_coupled_rhythms(micro_vals, set(dofs_map), rig_schema)
    _apply_clinical_fk_dofs(arm_obj, rig_schema["dofs"], micro_vals, 0.0, {})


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
            (f"psd_shoulder_flex_{side}", {
                f"shoulder_flexion_{side}": 175.0, f"shoulder_abduction_{side}": 6.0,
                f"clavicle_elevation_{side}": 15.0, f"clavicle_posterior_rotation_{side}": 16.0,
                f"scapula_upward_rotation_{side}": 33.0, f"scapula_posterior_tilt_{side}": 19.0,
            }, sh_head, 0.17, 24),
            (f"psd_shoulder_abd_{side}", {f"shoulder_abduction_{side}": 170.0}, sh_head, 0.17, 24),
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
        shoulder = sk_name.startswith("psd_shoulder")
        mask_indices = [
            v.index
            for v in fig_obj.data.vertices
            if (v.co - joint_center).length < radius and (shoulder or (v_dqs[v.index] - v_lbs[v.index]).length > 0.0008)
        ]
        if shoulder:
            center = arm_obj.pose.bones[f"upper_arm_{sk_name[-1]}"].head
            # Relax the axillary fold without collapsing the deltoid. Fade
            # the radius constraint out toward the ribs and finish with a
            # few free passes so the edge of the constraint stays smooth.
        for step in range(smooth_passes):
            updates: dict[int, Vector] = {}
            for vi in mask_indices:
                nbrs = adj[vi]
                if nbrs:
                    avg = sum((v_tgt[ni] for ni in nbrs), Vector()) / len(nbrs)
                    target = v_tgt[vi].lerp(avg, 0.30)
                    if shoulder and step < smooth_passes - 6:
                        radial = target - center
                        dr = (fig_obj.data.vertices[vi].co - joint_center).length
                        limit = dr * smoothstep((0.14 - dr) / 0.055)
                        if radial.length < limit:
                            target += radial.normalized() * (limit - radial.length)
                    updates[vi] = target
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
            if shoulder:
                diff *= smoothstep((radius - (v.co - joint_center).length) / 0.06)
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
