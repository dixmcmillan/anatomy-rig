import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry, slim_existing_manifest_entry
from scripts.validate import MOTIONS_DIR, RIG_SCHEMA_PATH, timing_warnings, validate_motion_data


class SledTests(unittest.TestCase):
    def test_belt_survives_both_manifest_paths(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        motion = json.loads((MOTIONS_DIR / "forward-sled-drag.json").read_text())
        self.assertEqual(validate_motion_data(motion, rig), [])
        self.assertEqual(timing_warnings(motion), [])
        entry = build_runtime_manifest_entry(motion)
        self.assertEqual(slim_existing_manifest_entry(entry)["accessories"], [{"kind": "sled", "attach": "pelvis"}])
        motion["accessories"][0]["attach"] = "hand_L"
        self.assertIn("invalid attach", str(validate_motion_data(motion, rig)))
