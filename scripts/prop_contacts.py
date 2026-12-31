"""Classify mesh faces that intersect an equipment proxy."""

from collections import Counter


HAND_PREFIXES = ("hand_", "thumb_", "index_", "middle_", "ring_", "pinky_", "palm_")


def intersecting_bones(figure, poly_indices: set[int], *, ignore_hands: bool) -> Counter[str]:
    counts = Counter()
    mesh = figure.data
    for pi in poly_indices:
        vertex = mesh.vertices[mesh.polygons[pi].vertices[0]]
        groups = vertex.groups
        bone = figure.vertex_groups[max(groups, key=lambda g: g.weight).group].name if groups else "none"
        if ignore_hands and bone.startswith(HAND_PREFIXES):
            continue
        counts[bone] += 1
    return counts
