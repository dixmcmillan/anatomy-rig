import json
import unittest

from scripts.validate import RIG_SCHEMA_PATH, validate_motion_data


class ThighCuffTests(unittest.TestCase):
    def test_cuff_requires_resistance_band_and_pole(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        for side in ("L", "R"):
            prop = {"kind": "resistance_band", "attach": f"proximal_thigh_to_pole_{side}"}
            motion = {
                "id": "test", "name": "Test", "fps": 24, "duration_s": 1,
                "keyframes": [{"t": 0, "dofs": {}}, {"t": 1, "dofs": {}}],
                "accessories": [prop], "apparatus": [{"kind": "box", "id": "step"}],
            }
            self.assertIn("requires a pole", str(validate_motion_data(motion, rig)))
            motion["apparatus"].append({"kind": "pole", "id": "anchor"})
            self.assertEqual(validate_motion_data(motion, rig), [])
            prop["kind"] = "thigh_band"
            self.assertIn("invalid attach", str(validate_motion_data(motion, rig)))
