"""Fit BodyParts3D T1 to L5 above the hip atlas. See docs/spine-cutaway.md."""

import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_ankle import smooth
from prepare_hip import ramp
from prepare_shoulder import ambient, occluders, simplify

# IS-A 4.0 element numbers, ascending from the sacrum. The second mesh
# locates the center of the space below each body and is not rendered.
BONES = [3168, 3165, 3162, 3159, 3157, 3156, 3155, 3154, 3175, 3174, 3173, 3171, 3169, 3166, 3163, 3160, 3158]
DISCS = [3217, 3216, 3215, 3214, 3212, 3211, 3210, 3209, 3208, 3207, 3206, 3205, 3204, 3203, 3224, 3223, 3222]


def register(point):
    # Source mm to glTF mm. Center the column on the fitted sacral base,
    # then ease it forward under the rib cage and into the narrower neck.
    x, y, z = point
    return Vector((0.91 * (x + 0.7), 998 + (z - 909.3),
                   7.5 - 0.8 * (y + 72.5) + 14 * ramp(z, 1010, 1260)))


def relieve_facets(parts, pivots):
    # Some posterior processes intersect even in the source pose. Sample
    # neighbors in each other's local frames through the pilot turns and
    # distribute the correction over the surrounding surface before export.
    names = list(parts)
    rotations = [Matrix.Rotation(math.radians(angle), 3, "X") for angle in (-5, 0, 8)]
    for _ in range(6):
        trees = {name: occluders(parts, [name]) for name in names}
        for i, name in enumerate(names):
            mesh, = parts[name]
            moves = [Vector() for _ in mesh.vertices]
            for j in (i - 1, i + 1):
                if not 0 <= j < len(names):
                    continue
                pivot = pivots[names[max(i, j)]]
                tree = trees[names[j]]
                for turn in rotations:
                    rotation = turn if i > j else turn.transposed()
                    inverse = rotation.transposed()
                    for v in mesh.vertices:
                        point = pivot + rotation @ (v.co - pivot)
                        near, normal, _, _ = tree.find_nearest(point, 3)
                        if near is None or normal.dot(rotation @ v.normal) > 0:
                            continue
                        correction = 0.49 * (1.2 - (point - near).dot(normal))
                        if correction > moves[v.index].length:
                            moves[v.index] = inverse @ normal * correction
            smooth(mesh, moves)
            mesh.update()


def smooth_crest(hip):
    # A small fold in the shared right ilium faces the spine camera. Store
    # only the repaired positions so the hip view keeps its original fit.
    coords = hip["positions"]
    vertices = [Vector(coords[i:i + 3]) / 10 for i in range(0, len(coords), 3)]
    patch = Vector((-118, 1015, 29.4))
    neighbors = {i: set() for i, v in enumerate(vertices) if (v - patch).length < 8}
    indices = hip["indices"]
    for i in range(0, len(indices), 3):
        face = indices[i:i + 3]
        for j in face:
            if j in neighbors:
                neighbors[j].update(face)
    for i, adjacent in neighbors.items():
        center = sum((vertices[j] for j in sorted(adjacent)), Vector()) / len(adjacent)
        point = vertices[i].lerp(center, min(1, (8 - (vertices[i] - patch).length) / 6))
        yield [i, *(round(10 * x) for x in point)]


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts, pivots = {}, {}
    with ZipFile(sys.argv[sys.argv.index("--") + 1]) as archive:
        for i, (bone, disc) in enumerate(zip(BONES, DISCS)):
            name = f"L{5 - i}" if i < 5 else f"T{17 - i}"
            reference = simplify(archive, disc, 10000)
            bounds = [list(axis) for axis in zip(*(v.co for v in reference.vertices))]
            center = register([(min(axis) + max(axis)) / 2 for axis in bounds])
            center.x = 0
            pivots[name] = center
            mesh = simplify(archive, bone, 1550 if i < 5 else 1250)
            for v in mesh.vertices:
                v.co = register(v.co)
            mesh.update()
            parts[name] = [mesh]

    relieve_facets(parts, pivots)
    atlas = {"credit": "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"}
    target = Path(__file__).resolve().parents[1] / "viewer/src"
    hip = json.loads((target / "hip-atlas.json").read_text())
    atlas["crest"] = list(smooth_crest(hip["pelvis"]))
    tree = occluders(parts, parts)
    for name, (mesh,) in parts.items():
        atlas[name] = {
            "pivot": [round(10 * x) for x in pivots[name]],
            "positions": [round(10 * x) for v in mesh.vertices for x in v.co],
            "indices": [i for tri in mesh.loop_triangles for i in tri.vertices],
            "ambient": list(ambient(mesh, tree)),
        }
    path = target / "spine-atlas.json"
    path.write_text("{\n" + ",\n".join(
        f'  "{key}": ' + json.dumps(value, separators=(",", ":")) for key, value in atlas.items()
    ) + "\n}\n")


if __name__ == "__main__":
    main()
