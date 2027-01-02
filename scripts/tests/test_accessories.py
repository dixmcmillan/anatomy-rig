import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry
from scripts.validate import MOTIONS_DIR, RIG_SCHEMA_PATH, validate_motion_data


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

    def test_dumbbell_end_hold(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        motion = json.loads((MOTIONS_DIR / "alternating-loaded-hip-hinges.json").read_text())
        held = motion["accessories"][0]
        self.assertEqual(held, {"kind": "dumbbell", "attach": "both_hands", "hold": "ends"})
        self.assertEqual(validate_motion_data(motion, rig), [])
        self.assertEqual(build_runtime_manifest_entry(motion)["accessories"], [held])
        for bad in ({"hold": "goblet"}, {"hold": None}, {"attach": "hand_R"}, {"kind": "kettlebell"}):
            doc = dict(motion, accessories=[dict(held, **bad)])
            self.assertIn("hold must be 'ends'", str(validate_motion_data(doc, rig)))
