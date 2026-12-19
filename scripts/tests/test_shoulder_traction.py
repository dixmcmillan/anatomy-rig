import json
import unittest
from pathlib import Path

from scripts.validate import RIG_SCHEMA_PATH, validate_motion_data


class ShoulderTractionTests(unittest.TestCase):
    def test_band_routes_and_anchor_requirements(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        for route, source in [
            ("wrist_to_pole", "overhead-banded-shoulder-distraction"),
            ("foot_over_shoulder", "inferior-shoulder-self-mobilization"),
        ]:
            for side in ("L", "R"):
                with self.subTest(route=route, side=side):
                    motion = json.loads((Path(__file__).parents[2] / "motions" / f"{source}.json").read_text())
                    band = motion["accessories"][0]
                    band["attach"] = f"{route}_{side}"
                    self.assertEqual(validate_motion_data(motion, rig), [])
                    band["kind"] = "dumbbell"
                    self.assertIn("invalid attach", str(validate_motion_data(motion, rig)))
                    band["kind"] = "resistance_band"
                    if route == "wrist_to_pole":
                        motion["apparatus"][0]["kind"] = "bench"
                        self.assertIn("requires a pole", str(validate_motion_data(motion, rig)))
