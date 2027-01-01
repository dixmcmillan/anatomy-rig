import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry, slim_existing_manifest_entry
from scripts.validate import MOTIONS_DIR, RIG_SCHEMA_PATH, validate_motion_data


class ApparatusLookTests(unittest.TestCase):
    def test_towel_look(self):
        rig = json.loads(RIG_SCHEMA_PATH.read_text())
        motion = json.loads((MOTIONS_DIR / "prone-y-raise.json").read_text())
        towel = motion["apparatus"][0]
        self.assertEqual(towel["look"], "towel")
        self.assertEqual(validate_motion_data(motion, rig), [])
        entry = build_runtime_manifest_entry(motion)
        self.assertEqual(slim_existing_manifest_entry(entry)["apparatus"], [towel])
        for bad in ({"look": "silk"}, {"look": None}, {"kind": "box"}):
            doc = dict(motion, apparatus=[dict(towel, **bad)])
            self.assertIn("look must be 'towel'", str(validate_motion_data(doc, rig)))


if __name__ == "__main__":
    unittest.main()
