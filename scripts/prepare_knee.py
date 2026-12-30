"""Fit the BodyParts3D knee to the moving rig. See docs/knee-cutaway.md."""

import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_hip import ramp
from prepare_shoulder import ambient, occluders, simplify

# BodyParts3D IS-A 4.0, right side. File number and whole-bone triangle budget.
PARTS = {"femur": (3365, 4400), "tibia": (3387, 3600), "fibula": (3366, 1600), "patella": (3381, 1700)}
PIVOT = Vector((-115.3, 473.9, 12.8))  # shin_R head in glTF mm


def register(point, name):
    # Source axes are lateral, posterior and superior. Level the plateau
    # and the paired condyles together before aligning the shafts.
    x, y, z = point
    if name == "patella":
        # Register the facets behind the rig marker, with the apex down.
        return Vector((0.84 * (x + 81), 8 + 0.86 * (z - 383), 37.5 - 0.82 * (y + 112)))
    lateral = 0.83 * (x + 74)
    height = z + 0.12 * (x + 74)
    if name == "femur":
        shaft = ramp(z, 413, 495)
        anterior = 0.93 * (-y - 74)
        up = height - 392
        # Round the front of the groove around the hinge to accommodate
        # the rig's circular glide. Leave the posterior notch open.
        angle = math.degrees(math.atan2(-up, anterior))
        radius = math.hypot(up, anterior)
        track = ramp(anterior, 2, 17) * (1 - ramp(abs(lateral), 13, 30))
        target = 24.5 + 4.6 * ramp(abs(lateral), 0, 14)
        weight = track * ramp(angle, -42, -10) * (1 - ramp(angle, 52, 76))
        scale = 1 + weight * (target / max(radius, 1) - 1)
        return Vector((lateral + 6 * shaft, up * scale, anterior * scale + 4 * ramp(up, 6, 40) + 6 * shaft))
    return Vector((lateral, 0.93 * (height - 369) - 28, 0.86 * (-y - 81) - (0.7 if name == "fibula" else 0)))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = {}
    with ZipFile(sys.argv[sys.argv.index("--") + 1]) as archive:
        for name, (number, budget) in PARTS.items():
            mesh = simplify(archive, number, budget)
            bm = bmesh.new()
            bm.from_mesh(mesh)
            # Keep only the knee and enough shaft to fade inside the limb.
            if name != "patella":
                top = name == "femur"
                bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
                                       plane_co=(0, 0, 570 if top else 197), plane_no=(0, 0, 1),
                                       clear_outer=top, clear_inner=not top)
            edges = [edge for edge in bm.edges if edge.calc_length() > 4]
            bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, smooth=0.25, use_grid_fill=True)
            # Rounding can collapse short edges. Weld before computing
            # normals and baking shadows so both match the delivered mesh.
            for v in bm.verts:
                fitted = PIVOT + register(v.co, name)
                v.co = Vector(tuple(round(10 * x) for x in fitted))
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.1)
            bmesh.ops.triangulate(bm, faces=list(bm.faces))
            bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=0.0001)
            for v in bm.verts:
                v.co *= 0.1
            bm.to_mesh(mesh)
            bm.free()
            mesh.update()
            parts[name] = [mesh]

    atlas = {"credit": "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"}
    shank = occluders(parts, ["tibia", "fibula"])
    for name, (mesh,) in parts.items():
        tree = shank if name in ("tibia", "fibula") else occluders(parts, [name])
        atlas[name] = {
            "positions": [round(10 * x) for v in mesh.vertices for x in v.co],
            "indices": [i for tri in mesh.loop_triangles for i in tri.vertices],
            "ambient": list(ambient(mesh, tree)),
        }
    path = Path(__file__).resolve().parents[1] / "viewer/src/knee-atlas.json"
    path.write_text("{\n" + ",\n".join(
        f'  "{key}": ' + json.dumps(value, separators=(",", ":")) for key, value in atlas.items()
    ) + "\n}\n")


if __name__ == "__main__":
    main()
