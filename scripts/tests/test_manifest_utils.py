from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from scripts.manifest_utils import (  # noqa: E402
    FORBIDDEN_ENTRY_KEYS,
    OPTIONAL_PHASE_KEYS,
    RUNTIME_PHASE_KEYS,
    build_runtime_manifest,
    slim_existing_manifest_entry,
    validate_slim_manifest,
)


class ManifestUtilsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.rig_schema = json.loads((REPO_ROOT / "schemas" / "rig-schema.json").read_text(encoding="utf-8"))
        cls.motions = [
            json.loads(p.read_text(encoding="utf-8"))
            for p in sorted((REPO_ROOT / "motions").glob("*.json"))
        ]

    def test_build_runtime_manifest_all_real_motions(self) -> None:
        manifest = build_runtime_manifest(self.rig_schema, self.motions)
        self.assertEqual(manifest["schema_version"], self.rig_schema["schema_version"])
        self.assertEqual(manifest["base_figure"], "base-figure.glb")
        self.assertEqual(manifest["muscle_mask"], "muscle-mask.png")
        self.assertEqual(len(manifest["motions"]), len(self.motions))

        errors = validate_slim_manifest(manifest)
        self.assertEqual(errors, [])

        serialized = json.dumps(manifest)
        self.assertNotIn('"dofs"', serialized)

        by_id = {m["id"]: m for m in manifest["motions"]}
        for src in self.motions:
            entry = by_id[src["id"]]
            self.assertEqual(entry["name"], src["name"])
            self.assertEqual(entry["glb"], f"motions/{src['id']}.glb")
            self.assertEqual(entry["fps"], src["fps"])
            self.assertEqual(entry["duration_s"], src["duration_s"])
            self.assertEqual(entry["recommended_views"], src.get("recommended_views", ["three_quarter", "side_right", "front"]))
            self.assertEqual(entry["muscles"], src.get("muscles", {"primary": [], "secondary": []}))
            self.assertEqual(len(entry["phases"]), len(src["keyframes"]))
            for phase in entry["phases"]:
                self.assertEqual(set(phase) - set(OPTIONAL_PHASE_KEYS), set(RUNTIME_PHASE_KEYS))

    def test_validate_slim_manifest_rejects_dofs_and_authoring_pins(self) -> None:
        manifest = build_runtime_manifest(self.rig_schema, self.motions[:2])

        with_dofs = copy.deepcopy(manifest)
        with_dofs["motions"][0]["phases"][0]["dofs"] = {"hip_flexion_L": 45}
        errs_dofs = validate_slim_manifest(with_dofs)
        self.assertTrue(any("dofs" in e for e in errs_dofs), errs_dofs)

        for key in FORBIDDEN_ENTRY_KEYS:
            with_pins = copy.deepcopy(manifest)
            with_pins["motions"][0][key] = []
            errs_pins = validate_slim_manifest(with_pins)
            self.assertTrue(any(key in e for e in errs_pins), errs_pins)

    def test_teaching_and_best_view_reach_the_manifest(self) -> None:
        motion = copy.deepcopy(self.motions[0])
        motion["teaching"] = {"status": "draft", "setup": "Stand tall."}
        motion["keyframes"][0]["best_view"] = "side_right"
        manifest = build_runtime_manifest(self.rig_schema, [motion])
        self.assertEqual(validate_slim_manifest(manifest), [])
        for entry in (manifest["motions"][0], slim_existing_manifest_entry(manifest["motions"][0])):
            self.assertEqual(entry["teaching"], motion["teaching"])
            self.assertEqual(entry["phases"][0]["best_view"], "side_right")
            self.assertNotIn("best_view", entry["phases"][1])

    def test_slim_existing_manifest_entry_strips_legacy_keys(self) -> None:
        legacy_entry = {
            "id": "bodyweight-squat",
            "name": "Bodyweight Squat",
            "description": "Squat",
            "glb": "motions/bodyweight-squat.glb",
            "fps": 30,
            "duration_s": 4.0,
            "loop": True,
            "floor_pins": ["foot_L", "foot_R"],
            "self_pins": [],
            "surface_pins": [],
            "recommended_views": ["three_quarter"],
            "muscles": {"primary": ["quadriceps_L"], "secondary": []},
            "phases": [
                {
                    "t": 0.0,
                    "label": "Start",
                    "cue": "Stand tall",
                    "easing": "smooth",
                    "pelvis_offset_m": [0.0, 0.0, 0.0],
                    "floor_pins": ["foot_L"],
                    "active_muscles": {"primary": ["quadriceps_L"], "secondary": []},
                    "dofs": {"knee_flexion_L": 0},
                }
            ],
        }
        slimmed = slim_existing_manifest_entry(legacy_entry)
        self.assertEqual(validate_slim_manifest({"motions": [slimmed]}), [])
        self.assertNotIn("floor_pins", slimmed)
        self.assertNotIn("dofs", slimmed["phases"][0])


if __name__ == "__main__":
    unittest.main()
