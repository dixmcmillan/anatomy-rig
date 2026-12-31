import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry
from scripts.validate import MOTIONS_DIR


class BreathingGazeTimingTests(unittest.TestCase):
    def test_pause_covers_peak_excursion_even_with_still_joints(self):
        for slug, opening, outward, returning in (
            ("abdominal-excursion", "Still profile", "Forward", "Return"),
            ("lateral-rib-expansion", "Still outline", "Widen", "Return"),
            ("follow-a-moving-target", "Centered", "Follow left", "Follow back"),
        ):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                entry = build_runtime_manifest_entry(motion)
                if slug == "follow-a-moving-target":
                    track = [(k["t"], k["position_m"][0]) for k in entry["gaze_target"]]
                else:
                    shape = slug.replace("-", "_")
                    track = [(k["t"], k["shape_weights"][shape]) for k in motion["keyframes"]]

                phases = entry["phases"]
                self.assertEqual([t for t, _ in track], [p["t"] for p in phases])
                # The breathing guides also select their captions by phase label.
                self.assertEqual([p["label"] for p in phases],
                                 [opening, outward, "Pause", returning, opening])
                peak = track[2][1]
                self.assertGreater(peak, 0)
                self.assertEqual([value for _, value in track], [0, 0, peak, peak, 0])
