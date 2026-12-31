import copy
import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry, slim_existing_manifest_entry
from scripts.validate import MOTIONS_DIR, RIG_SCHEMA_PATH, timing_warnings, validate_motion_data


class CaneTests(unittest.TestCase):
    def setUp(self):
        self.rig = json.loads(RIG_SCHEMA_PATH.read_text())
        self.motion = json.loads((MOTIONS_DIR / "cane-assisted-walking.json").read_text())

    def test_tip_track_survives_both_manifest_paths(self):
        self.assertEqual(validate_motion_data(self.motion, self.rig), [])
        self.assertEqual(timing_warnings(self.motion), [])
        entry = slim_existing_manifest_entry(build_runtime_manifest_entry(self.motion))
        self.assertEqual(entry["accessories"], self.motion["accessories"])

    def test_bad_tip_tracks_are_rejected(self):
        for change, message in (
            ({"tip_track": None}, "at least 1 key"),
            ({"tip_track": [{"t": 0, "position_m": [0, 0, -0.01]}]}, "on or above the floor"),
            ({"tip_track": [{"t": 1, "position_m": [0, 0, 0]}]}, "start at zero"),
            ({"kind": "dowel"}, "only a cane"),
            ({"attach": "pelvis"}, "invalid attach"),
        ):
            motion = copy.deepcopy(self.motion)
            motion["accessories"][0].update(change)
            self.assertIn(message, str(validate_motion_data(motion, self.rig)))
