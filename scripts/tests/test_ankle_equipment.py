import json
import unittest

from scripts.validate import RIG_SCHEMA_PATH, validate_motion_data


class AnkleEquipmentTests(unittest.TestCase):
    def test_ankle_attachments_and_anchor(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        motion = {
            "id": "test", "name": "Test", "fps": 24, "duration_s": 1,
            "keyframes": [{"t": 0, "dofs": {}}, {"t": 1, "dofs": {}}],
        }
        for side in ("L", "R"):
            with self.subTest(side=side):
                weight = {"kind": "ankle_weight", "attach": f"ankle_{side}"}
                self.assertEqual(validate_motion_data(dict(motion, accessories=[weight]), rig), [])
                for route in ("ankle_to_pole", "ankle_glide_to_pole"):
                    cuff = {"kind": "resistance_band", "attach": f"{route}_{side}"}
                    doc = dict(motion, accessories=[cuff], apparatus=[{"id": "roller", "kind": "foam_roller"}])
                    self.assertIn("requires a pole", str(validate_motion_data(doc, rig)))
                    doc["apparatus"].append({"id": "anchor", "kind": "pole"})
                    self.assertEqual(validate_motion_data(doc, rig), [])
                    for prop in [dict(weight, attach=cuff["attach"]), dict(cuff, attach=weight["attach"])]:
                        errors = validate_motion_data(dict(doc, accessories=[prop]), rig)
                        self.assertIn("invalid attach", str(errors))
