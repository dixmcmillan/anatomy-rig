import json
import unittest

from scripts.validate import MOTIONS_DIR, timing_warnings


def motion(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())


class HandWristElbowTimingTests(unittest.TestCase):
    def test_both_hands_spread_before_the_pinch_and_release_after_the_fist(self):
        clip = motion("hand-grip-articulation")
        spread, pinch, grip, fist, release, center, end = clip["keyframes"]
        self.assertEqual([k["label"] for k in clip["keyframes"][:-1]],
                         ["Spread", "Pinch", "Round grip", "Make fists", "Open fists", "Center wrists"])
        for side in ("L", "R"):
            for start, finish, action in ((spread, pinch, "spread"), (pinch, grip, "pinch"),
                                          (grip, fist, "grip"), (fist, release, "fist")):
                dof = f"hand_{action}_{side}"
                self.assertGreater(finish["dofs"][dof], start["dofs"].get(dof, 0))
            self.assertLess(center["dofs"][f"wrist_flexion_{side}"], 0)
            for key in clip["keyframes"]:
                lit = f"forearm_flexors_{side}" in key["active_muscles"]["primary"]
                self.assertEqual(lit, key in (pinch, grip, fist), key["t"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(end[field], spread[field])

    def test_club_cues_follow_the_visible_turn_even_during_resistance(self):
        for slug, down, still, up in (
            ("club-eccentric-pronation", "Lower", "Pause", "Lift"),
            ("club-concentric-pronation", "Return", "Balance", "Lift the club"),
        ):
            with self.subTest(slug=slug):
                clip = motion(slug)
                keys = clip["keyframes"]
                for start, end in zip(keys, keys[1:]):
                    turn = end["dofs"].get("forearm_pronation_R", 0) - start["dofs"].get("forearm_pronation_R", 0)
                    expected = down if turn < 0 else up if turn > 0 else still
                    self.assertEqual(start["label"], expected, start["t"])
                for field in ("label", "cue"):
                    self.assertEqual(keys[0][field], keys[-1][field])
                self.assertEqual(timing_warnings(clip), [])

    def test_releasing_the_last_curl_or_pinch_drops_flexor_emphasis(self):
        for slug, label in (
            ("sequential-finger-curls", "Release"),
            ("thumb-and-index-pinch-release", "Release"),
            ("finger-tendon-gliding-sequence", "Open"),
        ):
            with self.subTest(slug=slug):
                closing, opening, end = motion(slug)["keyframes"][-3:]
                self.assertEqual(opening["label"], label)
                self.assertNotIn("forearm_flexors_R", opening["active_muscles"]["primary"])
                self.assertIn("forearm_flexors_R", opening["active_muscles"]["secondary"])
                for key in (closing, end):
                    self.assertIn("forearm_flexors_R", key["active_muscles"]["primary"])
