import json
import unittest

from scripts.validate import MOTIONS_DIR


def keys(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]


class FloorTransitionTimingTests(unittest.TestCase):
    def test_floor_get_up_sweeps_before_the_hand_releases(self):
        # Contact times are independently checked on the skin in floor_get_up.test.mjs.
        frames = keys("floor-get-up")
        times = {k["t"] for k in frames}
        for start, end, label in (
            (2.6, 4.2, "Sweep under"),
            (4.2, 5.2, "Rise to half kneeling"),
            (8.1, 9.166667, "Plant the left hand"),
            (9.166667, 10.7, "Sweep through"),
        ):
            self.assertIn(start, times)
            self.assertIn(end, times)
            for k in frames:
                if start <= k["t"] < end:
                    self.assertEqual(k["label"], label, k["t"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(frames[0][field], frames[-1][field])

    def test_turkish_get_up_pauses_match_on_the_way_down(self):
        at = {k["t"]: k for k in keys("turkish-get-up")}
        for ascent, descent, resume in (
            (12.833333, 19.25, 20.25),
            (9.5, 22.583333, 23.583333),
            (4.833333, 27.25, 28.25),
            (2.666667, 29.416667, 30.416667),
        ):
            with self.subTest(descent=descent):
                self.assertEqual(at[descent]["dofs"], at[resume]["dofs"])
                # Long enough to read the position's name.
                self.assertGreaterEqual(resume - descent, 0.5)
                self.assertNotEqual(at[descent]["label"], at[resume]["label"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(at[ascent][field], at[descent][field])

    def test_crawl_reverses_each_diagonal_at_peak_flexion(self):
        # The lift runs on waypoints, so find the start, peak and finish of each diagonal by time.
        at = {k["t"]: k for k in keys("crawl-in-place")}
        for start, hand, knee in ((0, "right", "left"), (1.6, "left", "right")):
            up, down, finish = (at[round(start + dt, 1)] for dt in (0, 0.8, 1.6))
            self.assertEqual(up["label"], f"{hand.title()} hand and {knee} knee")
            self.assertIn("Lift", up["cue"])
            self.assertIn("Lower", down["cue"])
            for joint, side in (("elbow", hand), ("hip", knee)):
                dof = f"{joint}_flexion_{side[0].upper()}"
                self.assertGreater(down["dofs"][dof], up["dofs"][dof])
                self.assertEqual(finish["dofs"][dof], up["dofs"][dof])

    def test_shin_box_glutes_follow_the_rise_and_controlled_return(self):
        for k in keys("shin-box-switch"):
            for side in ("L", "R"):
                lit = f"gluteus_maximus_{side}" in k["active_muscles"]["primary"]
                self.assertEqual(lit, k["t"] in (2.4, 3.4), k["t"])
            if k["t"] in (2.4, 3.4):
                self.assertEqual(k["label"], "Rise" if k["t"] == 2.4 else "Sit back")

    def test_seated_hinges_keep_both_weights_in_hand(self):
        frames = keys("seated-pick-up-to-stand")
        self.assertEqual([k["label"] for k in frames],
                         ["Hinge", "Stand", "Sit back", "Hinge", "Come upright", "Hinge"])
        for k in frames:
            self.assertNotRegex(k["cue"].lower(), r"grasp|pick up|release|set down")
            for side in ("L", "R"):
                self.assertGreater(k["dofs"][f"hand_grip_{side}"], 0)
