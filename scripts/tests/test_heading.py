import json
import unittest

from scripts.validate import RIG_SCHEMA_PATH, validate_motion_data


class HeadingTests(unittest.TestCase):
    def test_heading_is_optional_finite_and_independent_of_pelvic_range(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        end = {"t": 1, "dofs": {}}
        motion = {
            "id": "turn", "name": "Turn", "fps": 24, "duration_s": 1,
            "keyframes": [{"t": 0, "dofs": {}}, end],
        }

        def errors():
            return validate_motion_data(motion, rig, "turn")

        self.assertEqual(errors(), [])
        for angle in (-720.5, 0, 450):
            end["heading_deg"] = angle
            self.assertEqual(errors(), [])
        for invalid in (True, "45", None, [], float("inf"), float("nan")):
            with self.subTest(invalid=invalid):
                end["heading_deg"] = invalid
                self.assertIn("heading_deg", " ".join(errors()))
        end["heading_deg"] = 360
        end["dofs"] = {"pelvis_rotation_left": 97.5}
        self.assertIn("pelvis_rotation_left", " ".join(errors()))
