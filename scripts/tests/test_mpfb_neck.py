import math
import unittest

from scripts.mpfb_neck import NECK_RING, track_neck_ring


class NeckRingTests(unittest.TestCase):
    def setUp(self):
        # Reindex the body and put the entire cut below the old search window.
        self.mapping = dict(zip(NECK_RING, reversed(range(42))))
        self.vertices = []
        self.faces = []
        for i in range(42):
            angle = math.tau * i / 42
            self.vertices.append((0.06 * math.cos(angle), 0.06 * math.sin(angle), 1.491))
            j = (i + 1) % 42
            self.faces.extend([[i, j, j + 42, i + 42], [j, i, i + 84, j + 84]])

    def test_tracks_source_order_below_search_window(self):
        ring, perimeter = track_neck_ring(self.mapping, self.vertices, self.faces)
        self.assertEqual(ring, list(reversed(range(42))))
        self.assertAlmostEqual(perimeter, 42 * 0.12 * math.sin(math.pi / 42))

    def test_rejects_missing_closing_edge(self):
        with self.assertRaisesRegex(ValueError, "Broken neck ring"):
            track_neck_ring(self.mapping, self.vertices, self.faces[:-2])

    def test_rejects_out_of_order_source_ids(self):
        self.mapping[751], self.mapping[766] = self.mapping[766], self.mapping[751]
        with self.assertRaisesRegex(ValueError, "Broken neck ring"):
            track_neck_ring(self.mapping, self.vertices, self.faces)
