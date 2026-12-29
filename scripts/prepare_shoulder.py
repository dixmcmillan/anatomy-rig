"""Build the optional viewer atlas with Blender. See docs/shoulder-cutaway.md."""

import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

# BodyParts3D 4.0 IS-A, right side. Each pair is (element file, triangle budget).
PARTS = {
    "ribs": [(n, 620) for n in [3334, 3336, 3338, 3340, 3342, 3344, 3346, 3347, 3348, 3330, 3331, 3332]],
    "scapula": [(3384, 4800)],
    "clavicle": [(3362, 1100)],
    "humerus": [(3368, 2400)],
    "serratus": [(1459, 5200)],
    "supraspinatus": [(1506, 1600)],
    "infraspinatus": [(1500, 2100)],
    "teresMinor": [(1508, 1200)],
    "subscapularis": [(1504, 2000)],
}


BONES = {"ribs", "scapula", "clavicle", "humerus"}
CUFF = set(PARTS) - BONES - {"serratus"}


def register(point, name):
    # Atlas mm (superior Z, posterior Y) to the neutral glTF figure.
    # Match head centre (-162,-76,1314) and distal epicondyles (-209,-68,1046)
    # to the shoulder and elbow pivots. Keep the head round.
    x, y, z = point
    shaft = max(0, 1290 - z) / 244 if name == "humerus" else 0
    p = Vector((1.08 * x + 5.5 * shaft, 1411 + 0.9 * (z - 1314) + 7.9 * shaft,
                15.3 - 0.84 * (y + 76 - 8 * shaft)))
    if name in CUFF:
        # Leave the atlas insertions touching the humerus. Allow clearance
        # over the head only in the portion between the belly and tendon.
        edge = 169 if name == "subscapularis" else 193
        free = max(0, min(1, (p.x + edge) / 24))
        radial = p - Vector((-175.2, 1411, 15.3))
        p += radial * (0.18 * free * max(0, min(1, (48 - radial.length) / 19)))
    return p


def simplify(archive, number, budget):
    data = archive.read(f"isa_BP3D_4.0_obj_99/FJ{number}.obj").decode().splitlines()
    points = [tuple(map(float, line.split()[1:])) for line in data if line.startswith("v ")]
    faces = [tuple(int(i.split("/")[0]) - 1 for i in line.split()[1:]) for line in data if line.startswith("f ")]
    # OBJ splits the vertices at normal seams. Weld before simplifying so
    # adjoining faces keep a shared edge as the shoulder turns.
    unique = {point: i for i, point in enumerate(dict.fromkeys(points))}
    faces = [tuple(unique[points[i]] for i in face) for face in faces]
    mesh = bpy.data.meshes.new(str(number))
    mesh.from_pydata(list(unique), [], faces)
    mesh.update()
    obj = bpy.data.objects.new(str(number), mesh)
    bpy.context.collection.objects.link(obj)
    mod = obj.modifiers.new("Simplify", "DECIMATE")
    mod.ratio = min(1, budget / len(faces))
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj.data


def ambient(mesh, tree):
    # Bake soft contact shading into the atlas. Use the bones alone for the
    # skeleton layer so hidden muscles never leave shadows on the blade.
    samples = []
    for i in range(48):
        z = (i + 0.5) / 24 - 1
        r = math.sqrt(1 - z * z)
        angle = i * 2.399963
        samples.append(Vector((r * math.cos(angle), r * math.sin(angle), z)))
    for vertex in mesh.vertices:
        origin = vertex.co + vertex.normal * 0.2
        shade = 0
        for ray in samples:
            weight = ray.dot(vertex.normal)
            if weight > 0:
                distance = tree.ray_cast(origin, ray, 35)[3]
                if distance is not None:
                    shade += weight * (1 - distance / 35)
        yield max(30, round(100 - 6 * shade))


def occluders(parts, names):
    points, triangles = [], []
    for name in names:
        for mesh in parts[name]:
            offset = len(points)
            points.extend(v.co for v in mesh.vertices)
            triangles.extend(tuple(offset + i for i in tri.vertices) for tri in mesh.loop_triangles)
    return BVHTree.FromPolygons(points, triangles, all_triangles=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = {}
    with ZipFile(sys.argv[sys.argv.index("--") + 1]) as archive:
        for name, elements in PARTS.items():
            parts[name] = [simplify(archive, number, budget) for number, budget in elements]
            for mesh in parts[name]:
                if name in CUFF:
                    # Sparse triangles spanning the bend cut across the joint
                    # during rotation. Add samples just on those long edges.
                    bm = bmesh.new()
                    bm.from_mesh(mesh)
                    edges = [e for e in bm.edges if e.calc_length() > 6 and
                             min(v.co.x for v in e.verts) < -115]
                    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=2, use_grid_fill=True)
                    bm.to_mesh(mesh)
                    bm.free()
                for vertex in mesh.vertices:
                    vertex.co = register(vertex.co, name)
                mesh.update()

    bones = occluders(parts, sorted(BONES))
    all_parts = occluders(parts, PARTS)
    atlas = {"credit": "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"}
    for name, meshes in parts.items():
        positions, indices, shade = [], [], []
        for mesh in meshes:
            offset = len(positions) // 3
            positions.extend(round(10 * n) for v in mesh.vertices for n in v.co)
            indices.extend(offset + i for tri in mesh.loop_triangles for i in tri.vertices)
            shade.extend(ambient(mesh, bones if name in BONES else all_parts))
        atlas[name] = {"positions": positions, "indices": indices, "ambient": shade}

    path = Path(__file__).resolve().parents[1] / "viewer/src/shoulder-atlas.json"
    path.write_text("{\n" + ",\n".join(
        f'  "{key}": ' + json.dumps(value, separators=(",", ":")) for key, value in atlas.items()
    ) + "\n}\n")


if __name__ == "__main__":
    main()
