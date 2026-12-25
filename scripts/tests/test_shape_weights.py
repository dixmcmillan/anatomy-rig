import json
import unittest

from scripts.validate import RIG_SCHEMA_PATH, validate_motion_data, validate_rig_schema


class ShapeWeightTests(unittest.TestCase):
    def test_independent_optional_unit_weights(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        end = {"t": 1, "dofs": {}}
        motion = {
            "id": "surface", "name": "Surface", "fps": 24, "duration_s": 1,
            "keyframes": [{"t": 0, "dofs": {}}, end],
        }
        self.assertEqual(validate_motion_data(motion, rig), [])
        abdomen, ribs = "abdominal_excursion", "lateral_rib_expansion"
        for weights in ({abdomen: 1}, {ribs: 0}, {abdomen: 0.4, ribs: 0.8}):
            end["shape_weights"] = weights
            self.assertEqual(validate_motion_data(motion, rig), [])
        for bad in (None, [], {"psd_hip_flex_R": 1}, {"unknown": 0}, {abdomen: True},
                    {ribs: -0.01}, {abdomen: 1, ribs: 1.01}, {abdomen: float("nan")}, {ribs: "1"}):
            with self.subTest(bad=bad):
                end["shape_weights"] = bad
                self.assertIn("shape_weights", " ".join(validate_motion_data(motion, rig)))
        rig["shape_weights"][abdomen]["default"] = 0.5
        self.assertIn(abdomen, " ".join(validate_rig_schema(rig)))
