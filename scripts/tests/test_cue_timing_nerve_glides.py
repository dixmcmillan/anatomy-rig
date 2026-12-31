import json
import unittest

from scripts.audit_cue_timing import review
from scripts.validate import MOTIONS_DIR, timing_warnings


def motion(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())


class NerveGlideTimingTests(unittest.TestCase):
    def test_loops_repeat_the_opening_instruction_and_highlights(self):
        for slug, (family, *_) in review().items():
            if family != 17:
                continue
            with self.subTest(slug=slug):
                clip = motion(slug)
                first, last = clip["keyframes"][0], clip["keyframes"][-1]
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(first[field], last[field])
                self.assertEqual(timing_warnings(clip), [])

    def test_tilt_names_the_incoming_side_even_when_the_arm_stays_still(self):
        for slug in ("median-nerve-slider-with-head-tilt", "radial-nerve-rotation-slider",
                     "ulnar-nerve-glide-with-head-tilt"):
            keys = motion(slug)["keyframes"]
            for start, end in zip(keys, keys[1:]):
                with self.subTest(slug=slug, t=start["t"]):
                    side = "left" if end["dofs"]["neck_lateral_flexion_left"] > 0 else "right"
                    self.assertEqual(start["label"], f"Tilt head {side}")

    def test_wrist_curl_pairs_with_opposite_elbow_directions(self):
        for slug in ("median-nerve-elbow-and-wrist-slider", "ulnar-nerve-elbow-and-wrist-slider",
                     "tray-to-mirror-arm-glide"):
            keys = motion(slug)["keyframes"]
            for start, end in zip(keys, keys[1:]):
                with self.subTest(slug=slug, t=start["t"]):
                    a, b = start["dofs"], end["dofs"]
                    opening = b["elbow_flexion_R"] < a["elbow_flexion_R"]
                    curling = b["wrist_flexion_R"] > a["wrist_flexion_R"]
                    self.assertIn("open" if opening else "bend", start["cue"].lower())
                    muscles = start["active_muscles"]
                    self.assertIn("triceps_R" if opening else "biceps_R", muscles["primary"])
                    self.assertEqual("forearm_flexors_R" in muscles["primary"] + muscles["secondary"], curling)

    def test_seated_ankle_cues_and_colors_reverse_with_the_foot(self):
        for slug in ("seated-sciatic-slider-with-toe-point", "seated-sciatic-slump-slider-with-dorsiflexion"):
            keys = motion(slug)["keyframes"]
            for start, end in zip(keys, keys[1:]):
                with self.subTest(slug=slug, t=start["t"]):
                    flex = end["dofs"]["ankle_dorsiflexion_R"] > start["dofs"]["ankle_dorsiflexion_R"]
                    self.assertIn("toes back" if flex else "point", start["cue"].lower())
                    self.assertIn("tibialis_anterior_R" if flex else "calves_R", start["active_muscles"]["secondary"])

    def test_wrist_pump_keeps_the_fixed_elbow_secondary(self):
        extend, curl, _ = motion("seated-ulnar-nerve-wrist-pump")["keyframes"]
        for key in (extend, curl):
            self.assertIn("biceps_R", key["active_muscles"]["secondary"])
        self.assertEqual(extend["active_muscles"]["primary"], [])
        self.assertEqual(curl["active_muscles"]["primary"], ["forearm_flexors_R"])
