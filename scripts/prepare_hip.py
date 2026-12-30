"""Fit the BodyParts3D hip to the neutral figure. See docs/hip-cutaway.md."""

import json
import sys
from pathlib import Path
from zipfile import ZipFile

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_shoulder import ambient, occluders, simplify

# IS-A 4.0 right hip bone, sacrum and right femur. Atlas coordinates in mm.
PARTS = {"pelvis": (3152, 2400), "sacrum": (3393, 3100), "femur": (3365, 3200)}
# Robust sphere fit on the articular surface of FJ3365 (radius 22.85 mm).
HEAD = Vector((-87, -78.78, 811.46))
PIVOT = Vector((-115.3, 913.9, 12.8))  # thigh_R head in glTF axes


def ramp(x, low, high):
    t = min(1, max(0, (x - low) / (high - low)))
    return t * t * (3 - 2 * t)


def register(point, part):
    delta = point - HEAD
    x, y, z = delta
    if part == "femur":
        # Keep the head round. Ease the greater trochanter inside the shell,
        # then align the distal condyles (-73,-79,388) to the knee pivot.
        knee = ramp(-z, 30, 423)
        lateral = 0.83 * x + 0.35 * max(0, -x - 24) - 11.62 * knee
        # Round the superior tip clear of the rim on the inward turn.
        tip = 1.6 * ramp(-x, 24, 37) * ramp(z, -25, -4)
        return PIVOT + Vector((lateral, z * (0.83 + 0.21 * knee) - tip, -0.83 * y))

    # Register the cup and head together. Widen medially to the symphysis,
    # taper the wings to the waist and allow space for the missing cartilage.
    radius = delta.length
    if radius < 32:
        delta *= max(1, (24.9 + 0.25 * (radius - 24.9)) / radius)
    x, y, z = delta
    lateral = PIVOT.x + 0.85 * x
    lateral += 41.35 * ramp(x, 26, 87)
    lateral += 0.42 * max(0, -x - 9) * ramp(z, 25, 96)
    # The lateral crest sits under a narrower waist during abduction.
    lateral += (16 + 7 * ramp(-y, 14, 53)) * ramp(-lateral, 92, 136) * ramp(z, 30, 76)
    anterior = PIVOT.z - 0.85 * y - 15 * ramp(-y, 16, 40) * ramp(z, 48, 94)
    return Vector((lateral, PIVOT.y + 0.85 * z, anterior))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = {}
    with ZipFile(sys.argv[sys.argv.index("--") + 1]) as archive:
        for name, (number, budget) in PARTS.items():
            mesh = simplify(archive, number, budget)
            if name != "sacrum":
                # Round the long, sparse edges of the 99% reduced archive
                # before fitting. Retain the source topology at the joint.
                bm = bmesh.new()
                bm.from_mesh(mesh)
                edges = [e for e in bm.edges if e.calc_length() > 5]
                bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, smooth=0.75, use_grid_fill=True)
                bm.to_mesh(mesh)
                bm.free()
            for v in mesh.vertices:
                # Symmetric registration of the sacrum across the midline.
                if name == "sacrum" and v.co.x > 0:
                    v.co.x *= -1
                    v.co = register(v.co, name)
                    v.co.x *= -1
                else:
                    v.co = register(v.co, name)
            if name == "femur":
                # Only the proximal shaft belongs in the window. Stop inside
                # the opaque thigh well before the knee and its skin folds.
                bm = bmesh.new()
                bm.from_mesh(mesh)
                bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < 595], context="VERTS")
                bm.to_mesh(mesh)
                bm.free()
            mesh.update()
            parts[name] = [mesh]

    atlas = {"credit": "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"}
    # Bake the ring and thigh separately so the moving neck leaves no shadow behind.
    ring = occluders(parts, ["pelvis", "sacrum"])
    for name, (mesh,) in parts.items():
        tree = occluders(parts, ["femur"]) if name == "femur" else ring
        atlas[name] = {
            "positions": [round(10 * x) for v in mesh.vertices for x in v.co],
            "indices": [i for tri in mesh.loop_triangles for i in tri.vertices],
            "ambient": list(ambient(mesh, tree)),
        }
    path = Path(__file__).resolve().parents[1] / "viewer/src/hip-atlas.json"
    path.write_text("{\n" + ",\n".join(
        f'  "{key}": ' + json.dumps(value, separators=(",", ":")) for key, value in atlas.items()
    ) + "\n}\n")


if __name__ == "__main__":
    main()
