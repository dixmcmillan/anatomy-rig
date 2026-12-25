import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry, slim_existing_manifest_entry
from scripts.validate import MOTIONS_DIR, RIG_SCHEMA_PATH, validate_motion_data


class GazeTests(unittest.TestCase):
    def setUp(self):
        self.rig = json.loads(RIG_SCHEMA_PATH.read_text())
        self.motion = json.loads((MOTIONS_DIR / "follow-a-moving-target.json").read_text())

    def test_fixed_and_moving_targets_survive_full_and_incremental_bakes(self):
        for track in (self.motion["gaze_target"], self.motion["gaze_target"][:1]):
            self.motion["gaze_target"] = track
            self.assertEqual(validate_motion_data(self.motion, self.rig), [])
            entry = build_runtime_manifest_entry(self.motion)
            self.assertEqual(slim_existing_manifest_entry(entry)["gaze_target"], track)
        del self.motion["gaze_target"]
        self.assertNotIn("gaze_target", build_runtime_manifest_entry(self.motion))

    def test_invalid_targets(self):
        start, second, third = self.motion["gaze_target"][:3]
        for track in (None, [], [second], [start, start], [start, third, second],
                      [start, dict(second, t=5)], [dict(start, t=False)], [dict(start, t=float("nan"))],
                      [dict(start, position_m=[1, 2])], [dict(start, position_m=[0, False, 1])],
                      [dict(start, position_m=[0, 0, float("inf")])], [{"t": 0}], [None],
                      [dict(start, easing="bounce")], [dict(start, yaw=1)]):
            with self.subTest(track=track):
                self.motion["gaze_target"] = track
                self.assertIn("gaze_target", str(validate_motion_data(self.motion, self.rig)))
