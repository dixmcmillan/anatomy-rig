import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry
from scripts.validate import MOTIONS_DIR


def phases(slug):
    motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
    return {p["t"]: p for p in build_runtime_manifest_entry(motion)["phases"]}


class GaitCueTests(unittest.TestCase):
    def test_marches_highlight_the_stance_hip_from_lift_through_lowering(self):
        for slug, times in (
            ("soft-knee-march", (0, 0.7, 1.4, 2.1)),
            ("dumbbell-suitcase-march", (0, 0.8, 1.6, 2.4)),
        ):
            with self.subTest(slug=slug):
                steps = phases(slug)
                for side, stance, pair in (("right", "L", times[:2]), ("left", "R", times[2:])):
                    for t, action in zip(pair, ("Lift", "Lower")):
                        step = steps[t]
                        self.assertEqual(step["label"], f"{action} {side}")
                        primary = step["active_muscles"]["primary"]
                        hips = {m for m in primary if m.startswith("gluteus_medius")}
                        self.assertEqual(hips, {f"gluteus_medius_{stance}"})

    def test_walk_in_place_pauses_after_landing_then_lifts_at_4_9(self):
        for slug in ("walk-in-place", "walk-in-place-long-step"):
            with self.subTest(slug=slug):
                steps = phases(slug)
                self.assertEqual(steps[0]["label"], "Load right")
                if slug.endswith("long-step"):
                    self.assertIn("left heel", steps[0.6]["cue"])
                self.assertIn("gluteus_medius_R", steps[0]["active_muscles"]["primary"])
                self.assertEqual(steps[3.1]["label"], "Pause")
                self.assertEqual(steps[4.3]["label"], "Hips back")
                self.assertEqual(steps[4.9]["label"], "Lift left")
                self.assertEqual(steps[8.3]["active_muscles"]["primary"], [])

    def test_suitcase_reach_precedes_contact_and_keeps_the_left_grip(self):
        steps = phases("suitcase-carry")
        for t, side, stance in ((2.2, "right", "L"), (3.2, "left", "R")):
            step = steps[t]
            self.assertEqual(step["label"], f"{side.title()} heel forward")
            self.assertIn(f"gluteus_medius_{stance}", step["active_muscles"]["primary"])
        for step in steps.values():
            self.assertIn("forearm_flexors_L", step["active_muscles"]["primary"])
        self.assertEqual(steps[0]["label"], "Weight by thigh")
        self.assertEqual(list(steps.values())[-1]["label"], "Settle")

    def test_band_opens_before_each_foot_returns(self):
        for slug in ("banded-farmer-side-steps", "banded-v-steps"):
            with self.subTest(slug=slug):
                steps = phases(slug)
                self.assertEqual([steps[t]["label"] for t in (0, 2.05, 3.05, 5.1)],
                                 ["Step right", "Left follows", "Step left", "Right follows"])

    def test_wall_march_transfers_highlights_when_the_foot_is_planted(self):
        steps = phases("alternating-wall-march")
        for t, swing, stance in ((0.5, "R", "L"), (1.5, "L", "R")):
            lowering = steps[t]["active_muscles"]["primary"]
            planted = steps[t + 0.375]["active_muscles"]["primary"]
            self.assertIn(f"gluteus_maximus_{stance}", lowering)
            self.assertNotIn(f"gluteus_maximus_{swing}", lowering)
            self.assertIn(f"gluteus_maximus_{swing}", planted)
