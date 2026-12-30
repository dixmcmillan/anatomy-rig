"""Fit the BodyParts3D ankle and foot. See docs/ankle-cutaway.md."""

import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_hip import ramp
from prepare_shoulder import ambient, occluders, simplify

# IS-A 4.0 right side. Keep separate surfaces even where bones move together.
PARTS = {
    "tibia": 3387, "fibula": 3366, "talus": 3385, "calcaneus": 3360,
    "navicular": 3308, "cuboid": 3364, "medial": 3377, "intermediate": 3370, "lateral": 3373,
    "met1": 3351, "met2": 3353, "met3": 3355, "met4": 3357, "met5": 3359,
    "prox1": 3310, "prox2": 3319, "prox3": 3320, "prox4": 3321, "prox5": 3324,
    "middle2": 3300, "middle3": 3301, "middle4": 3302, "middle5": 3305,
    "tip1": 3192, "tip2": 3189, "tip3": 3190, "tip4": 3191, "tip5": 3195,
}
SHIN = ("tibia", "fibula")
PIVOT = Vector((-115.3, 75.2, 12.8))


def register(point, name):
    # Orient the oblique atlas foot along glTF +Z. Keep the entire row
    # of tarsals in the same frame as the dome and the heel.
    a, b, h = point
    c, s = math.cos(0.44), math.sin(0.44)
    x, y, z = c * (a + 72) - s * (b + 70), h + 16, -s * (a + 72) - c * (b + 70)
    if name in SHIN:
        shaft = ramp(y, 10, 137)
        lateral = (x + 2) * (0.73 - 0.13 * ramp(y, 14, 73)) - 3 * shaft
        lateral -= 1.3 * ramp(x, 17, 27)
        up = 0.95 * y
        front = 0.78 * (z - 4) - 18 * shaft - 9 * ramp(y, 5, 41)
        return PIVOT + Vector((lateral, up, front))

    # Broaden the ball, lower the arch and bring the distal rays into the
    # individual toe envelopes of the neutral mannequin.
    wide = ramp(z, 16, 111)
    lateral = (x + 2) * (0.81 + 0.24 * wide) - 2 * wide
    up = 1.14 * y - 13 * ramp(z, 9, 58) * ramp(y, -50, 0)
    front = z - 4 + 4 * ramp(z, 12, 105) + 0.19 * min(0, z)
    up -= 8 * ramp(z, 14, 31) * (1 - ramp(z, 35, 54)) * ramp(y, -44, -1)
    up -= 4 * ramp(-z, 20, 40) * ramp(y, -52, -18)
    if name == "navicular":
        up -= 2.5 * ramp(y, -19, 0)
    if name == "cuboid":
        front += 3 * (1 - ramp(z, 27, 49))
    if name == "talus":
        up -= 1.6 * ramp(y, 6, 16)
    if name[-1].isdigit():
        i = int(name[-1]) - 1
        weight = ramp(z, 75, 114)
        axis = (28, 8, -8, -22, -36)[i]
        target = (30, 7, -10, -24, -38)[i]
        width = (0.84, 0.81, 0.77, 0.72, 0.66)[i]
        end = (171, 177, 173, 162, 146)[i]
        tip = (184, 184, 176, 162, 150)[i]
        lateral += weight * (target + width * (x - axis) - lateral)
        up += weight * ((-58, -57, -58, -59, -58)[i] + 0.83 * (y + (46, 46, 48, 49, 51)[i]) - up)
        front += weight * (tip - 12.8 + 0.94 * (z - end) - front)
        # Fit the outer joints closer to the rig's shared ball pivot.
        # Taper toward both the tarsals and the toe tips to keep them fixed.
        joint = (134, 134, 128, 119, 114)[i]
        along = front + PIVOT.z
        fit = max(0, min((along - 78) / (joint - 78), (tip - along) / (tip - joint)))
        front += fit * (0, 0, 4, 10, 16)[i]
        up -= fit * (0, 0, 0.4, 1, 0.7)[i]
        if i == 4:
            # The little toe sits inside a narrower, lower part of the shell.
            lateral += fit * (-2 - 0.25 * (lateral + 37))
            if name == "met5":
                up += (1.3 - 5.5 * ramp(y, -51, -40)) * ramp(z, 75, 96)
    return PIVOT + Vector((lateral, up, front))


def smooth(mesh, moves):
    tree = KDTree(len(moves))
    for v in mesh.vertices:
        tree.insert(v.co, v.index)
    tree.balance()
    for v in mesh.vertices:
        total = Vector()
        weights = 0
        for _, index, distance in tree.find_range(v.co, 5):
            weight = 1 - ramp(distance, 0, 5)
            total += moves[index] * weight
            weights += weight
        v.co += total / weights


def separate(parts):
    # The archive contains overlapping facets. Spread the local correction
    # over neighboring vertices before quantizing to preserve rounded rims.
    ankle = [Matrix.Rotation(math.radians(t), 3, "X") for t in range(-37, 49, 5)]
    arches = [Matrix.Rotation(math.radians(t), 3, "X") for t in (7, 14.79)]
    pivot = Vector((-115.3, 42, 68))
    ball = Vector((-115.5, 20, 140))
    rolls = [Matrix.Rotation(math.radians(t), 3, "X") for t in (-27, -18, -9, 6)]
    for _ in range(6):
        trees = {k: occluders(parts, [k]) for k in parts}
        for name, (mesh,) in parts.items():
            moves = []
            for vertex in mesh.vertices:
                move = Vector()
                for other, tree in trees.items():
                    if (name in SHIN) != (other in SHIN) or other == name:
                        continue
                    nearest, normal, _, _ = tree.find_nearest(vertex.co, 2.2)
                    if nearest is None or normal.dot(vertex.normal) > 0:
                        continue
                    depth = 1.05 - (vertex.co - nearest).dot(normal)
                    if depth > 0:
                        move += normal * (0.42 * depth)
                if name in SHIN:
                    delta = vertex.co - PIVOT
                    # Keep both malleoli and the roof clear of the moving dome.
                    for rotation in ankle:
                        p = PIVOT + rotation.transposed() @ delta
                        q, normal, _, _ = trees["talus"].find_nearest(p, 6)
                        if q is None or (rotation @ normal).dot(vertex.normal) > 0:
                            continue
                        depth = 1.8 - (p - q).dot(normal)
                        if depth > 0 and depth * 0.52 > move.length:
                            move = rotation @ normal * (depth * 0.52)
                if name in ("navicular", "cuboid"):
                    for arch in arches:
                        p = pivot + arch @ (vertex.co - pivot)
                        for other in ("talus", "calcaneus"):
                            q, normal, _, _ = trees[other].find_nearest(p, 4)
                            if q is not None:
                                depth = 1.2 - (p - q).dot(normal)
                                if depth > 0:
                                    move += arch.transposed() @ normal * (0.5 * depth)
                if name.startswith("prox"):
                    # Test the base of each toe against its rigid metatarsal
                    # through the heel-drop arc in the midfoot frame.
                    head = trees["met" + name[-1]]
                    for roll in rolls:
                        p = ball + roll @ (vertex.co - ball)
                        q, normal, _, _ = head.find_nearest(p, 3)
                        if q is None or (roll @ vertex.normal).dot(normal) > 0:
                            continue
                        depth = 0.9 - (p - q).dot(normal)
                        if depth > 0 and depth * 0.6 > move.length:
                            move = roll.transposed() @ normal * (depth * 0.6)
                moves.append(move)
            smooth(mesh, moves)
            mesh.update()


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = {}
    with ZipFile(sys.argv[sys.argv.index("--") + 1]) as archive:
        for name, number in PARTS.items():
            mesh = simplify(archive, number, 3600)
            bm = bmesh.new()
            bm.from_mesh(mesh)
            if name in SHIN:
                bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
                                       plane_co=(0, 0, 174), plane_no=(0, 0, 1), clear_outer=True)
            edges = [e for e in bm.edges if e.calc_length() > 4]
            bmesh.ops.subdivide_edges(bm, edges=edges, cuts=1, smooth=0.25, use_grid_fill=True)
            for v in bm.verts:
                v.co = register(v.co, name)
            bm.to_mesh(mesh)
            bm.free()
            mesh.update()
            parts[name] = [mesh]

    separate(parts)
    atlas = {"credit": "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"}
    for name, (mesh,) in parts.items():
        bm = bmesh.new()
        bm.from_mesh(mesh)
        for v in bm.verts:
            v.co = Vector(tuple(round(10 * x) for x in v.co))
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.1)
        bmesh.ops.triangulate(bm, faces=list(bm.faces))
        bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=0.0001)
        for v in bm.verts:
            v.co *= 0.1
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()

    tree = occluders(parts, PARTS)
    for name, (mesh,) in parts.items():
        atlas[name] = {
            "positions": [round(10 * x) for v in mesh.vertices for x in v.co],
            "indices": [i for tri in mesh.loop_triangles for i in tri.vertices],
            "ambient": list(ambient(mesh, tree)),
        }
    path = Path(__file__).resolve().parents[1] / "viewer/src/ankle-atlas.json"
    path.write_text("{\n" + ",\n".join(
        f'  "{key}": ' + json.dumps(value, separators=(",", ":")) for key, value in atlas.items()
    ) + "\n}\n")


if __name__ == "__main__":
    main()
