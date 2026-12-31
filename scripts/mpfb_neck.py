"""MPFB base.obj landmarks for the mannequin head cut."""

import math
from collections import Counter

# Zero-based OBJ IDs traced once on the neutral mesh, in loft order starting
# at the original UV seam. The anterior midline is vertex 791.
NECK_RING = (
    752, 751, 766, 765, 1035, 1036, 3692, 792, 1037, 1038, 790, 789, 791, 7505,
    7506, 7730, 7729, 7507, 10360, 7728, 7727, 7484, 7485, 7470, 7471, 7529,
    7535, 7541, 7547, 7553, 7559, 7745, 7711, 854, 1019, 1053, 848, 842, 836, 830, 824, 818,
)
NEUTRAL_FRONT = 1.5029851198196411
NEUTRAL_PERIMETER = 0.35706627229228616


def track_neck_ring(old_to_new, vertices, faces):
    """Map the source loop into the body mesh before dropping any faces."""
    ring = [old_to_new[i] for i in NECK_RING]
    ids = set(ring)
    if len(ids) != 42:
        raise ValueError("Expected 42 distinct neck vertices")
    directed = Counter(
        (a, b) for face in faces for a, b in zip(face, face[1:] + face[:1])
        if a in ids and b in ids
    )
    perimeter = 0.0
    for a, b in zip(ring, ring[1:] + ring[:1]):
        if directed[a, b] != 1 or directed[b, a] != 1:
            raise ValueError(f"Broken neck ring at edge {a}, {b}")
        length = math.dist(vertices[a], vertices[b])
        if not length > 0:
            raise ValueError(f"Collapsed neck edge {a}, {b}")
        perimeter += length
    # Guard against a different mesh or unit scale before fitting the loft.
    if not 0.5 < perimeter / NEUTRAL_PERIMETER < 1.5:
        raise ValueError(f"Unexpected neck perimeter {perimeter} m")
    return ring, perimeter
