"""Fit right hip muscle surfaces to the same landmarks as prepare_hip.py."""

import json
import sys
from pathlib import Path
from zipfile import ZipFile

import bmesh
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_hip import ramp, register
from prepare_shoulder import ambient, occluders, simplify

# IS-A 4.0 element, triangle budget before rounding the coarse edges.
PARTS = {
    "gluteusMaximus": (1418, 1250),
    "gluteusMedius": (1419, 1100),
    "gluteusMinimus": (1420, 900),
    "piriformis": (1428, 650),
    "superiorGemellus": (1417, 400),
    "obturatorInternus": (1426, 900),
    "inferiorGemellus": (1416, 440),
    "quadratusFemoris": (1432, 650),
}


def refine(mesh, budget):
    # The reduced OBJs include isolated flecks, particularly on the gemelli.
    # Keep the connected belly and its tendon, then round the sparse edges.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    seen, flecks = set(), []
    for start in bm.verts:
        if start in seen:
            continue
        seen.add(start)
        component = [start]
        for v in component:
            for edge in v.link_edges:
                other = edge.other_vert(v)
                if other not in seen:
                    seen.add(other)
                    component.append(other)
        if len(component) < 20:
            flecks.extend(component)
    bmesh.ops.delete(bm, geom=flecks, context="VERTS")
    for size in (14, 8, 6):
        edges = [e for e in bm.edges if e.calc_length() > size]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, smooth=0.35, use_grid_fill=True)
    for _ in range(4):
        bmesh.ops.smooth_vert(bm, verts=list(bm.verts), factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects[mesh.name]
    mod = obj.modifiers.new("Reduce", "DECIMATE")
    mod.ratio = min(1, budget / len(mesh.loop_triangles))
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def fit(point, name):
    # Coordinates below use lateral distance from the midline, posterior Y
    # and superior Z in the original BodyParts3D volume, in mm.
    x, y, z = -point.x, point.y, point.z
    if name == "gluteusMaximus":
        # The broad back of the fan stays with the sacrum. Only the low,
        # anterior edge reaches the gluteal tuberosity.
        t = ramp(x, 25, 65) * ramp(0.62 * x - 0.75 * y - 0.65 * (z - 800), 26, 161)
    elif name == "gluteusMedius":
        t = ramp(0.39 * x - 0.85 * (z - 790), -45, 46)
    elif name == "gluteusMinimus":
        t = ramp(0.5 * x - 0.85 * (z - 790), -12, 61)
    elif name == "piriformis":
        t = ramp(x, 61, 125)
    elif name == "quadratusFemoris":
        t = ramp(x, 66, 115)
    else:
        # The gemelli flank the obturator internus tendon. Use a common
        # bend from the lesser sciatic notch to the medial trochanter.
        t = ramp(x, 67, 115)

    blend = ramp(x, 80, 126) * (1 - ramp(z, 810, 906)) if name == "gluteusMaximus" else t
    p = register(point, "pelvis").lerp(register(point, "femur"), blend)
    if name == "gluteusMaximus":
        p.x -= 9 * t * (1 - t)
        p.z -= 20 * t * (1 - t)
        # Taper the superficial edge under the slimmer waist of the rig.
        p.x += 10 * ramp(-p.x, 122, 159) * ramp(p.y, 886, 942)
        p.z += 4 * ramp(-p.x, 116, 152) * ramp(p.y, 903, 939)
    if name == "gluteusMinimus":
        # Carry the distal tendon forward onto the anterior facet, clear
        # of the medius footprint on the lateral face.
        p.z += 19 * t
        p.x += 34 * t * (1 - t)
        p.z += 7 * t * (1 - t)
    if name == "gluteusMedius":
        p.x += 6 * ramp(-p.x, 127, 157) * ramp(p.y, 905, 942)
    return p, round(255 * t)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts, weights = {}, {}
    with ZipFile(sys.argv[sys.argv.index("--") + 1]) as archive:
        for name, (number, budget) in PARTS.items():
            mesh = simplify(archive, number, budget)
            refine(mesh, budget * 3)
            weights[name] = []
            for vertex in mesh.vertices:
                vertex.co, weight = fit(vertex.co, name)
                weights[name].append(weight)
            mesh.update()
            parts[name] = [mesh]

    atlas = {"credit": "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"}
    # Deeper layers should not carry a permanent shadow of the outer ones.
    for name, (mesh,) in parts.items():
        atlas[name] = {
            "positions": [round(10 * x) for v in mesh.vertices for x in v.co],
            "indices": [i for tri in mesh.loop_triangles for i in tri.vertices],
            "ambient": list(ambient(mesh, occluders(parts, [name]))),
            "weights": weights[name],
        }
    path = Path(__file__).resolve().parents[1] / "viewer/src/hip-muscle-atlas.json"
    path.write_text("{\n" + ",\n".join(
        f'  "{key}": ' + json.dumps(value, separators=(",", ":")) for key, value in atlas.items()
    ) + "\n}\n")


if __name__ == "__main__":
    main()
