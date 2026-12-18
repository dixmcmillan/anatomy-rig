import json
import unittest

from scripts.validate import RIG_SCHEMA_PATH, validate_motion_data


class AccessoryTests(unittest.TestCase):
    def test_band_and_slider_attachments(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        motion = {
            "id": "test", "name": "Test", "fps": 24, "duration_s": 1,
            "keyframes": [{"t": 0, "dofs": {}}, {"t": 1, "dofs": {}}],
        }
        for kind, choices in [
            ("slider", ["foot_R", "both_feet", "heel_R", "heel_L", "both_heels"]),
            ("resistance_band", ["between_toes", "toe_L", "forefoot_to_hands_R",
                                 "forefoot_to_hands_L", "between_forefeet"]),
        ]:
            for attach in choices:
                with self.subTest(attach=attach):
                    prop = {"kind": kind, "attach": attach}
                    self.assertEqual(validate_motion_data(dict(motion, accessories=[prop]), rig), [])
                    prop["kind"] = "resistance_band" if kind == "slider" else "slider"
                    self.assertIn("invalid attach", str(validate_motion_data(dict(motion, accessories=[prop]), rig)))

        for attach in ["behind_shins", "forefoot_to_pole_R", "forefoot_to_pole_L"]:
            doc = dict(motion, accessories=[{"kind": "resistance_band", "attach": attach}])
            self.assertIn("requires a pole", str(validate_motion_data(doc, rig)))
            doc["apparatus"] = [{"id": "anchor", "kind": "pole"}]
            self.assertEqual(validate_motion_data(doc, rig), [])
