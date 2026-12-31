import unittest
from types import SimpleNamespace

from scripts.prop_contacts import intersecting_bones


def overlaps(*bones, ignore_hands=True):
    # One face per entry, with its first vertex weighted to that bone.
    groups = [SimpleNamespace(name=name) for name in bones]
    vertices = [SimpleNamespace(groups=[SimpleNamespace(group=i, weight=1)]) for i in range(len(bones))]
    polygons = [SimpleNamespace(vertices=[i]) for i in range(len(bones))]
    mesh = SimpleNamespace(vertices=vertices, polygons=polygons)
    figure = SimpleNamespace(vertex_groups=groups, data=mesh)
    return intersecting_bones(figure, set(range(len(bones))), ignore_hands=ignore_hands)


class PropContactsTests(unittest.TestCase):
    grip = ("hand_L", "palm_pinky_R", "thumb_01_L", "index_02_R", "middle_03_L", "ring_02_R", "pinky_03_L")

    def test_grip_cannot_hide_a_single_torso_face(self):
        hits = overlaps(*(self.grip * 3), "spine_lumbar_lower")
        self.assertEqual(hits, {"spine_lumbar_lower": 1})

    def test_only_exempt_grips_may_touch(self):
        self.assertFalse(overlaps(*self.grip))
        self.assertEqual(overlaps(*self.grip, ignore_hands=False), dict.fromkeys(self.grip, 1))
