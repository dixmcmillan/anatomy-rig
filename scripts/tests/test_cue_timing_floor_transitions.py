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
            (14.083333, 21, 22),
            (10.5, 24.583333, 25.583333),
            (5.333333, 29.75, 30.75),
            (2.916667, 32.166667, 33.166667),
        ):
            with self.subTest(descent=descent):
                self.assertEqual(at[descent]["dofs"], at[resume]["dofs"])
                # Long enough to read the position's name.
                self.assertGreaterEqual(resume - descent, 0.5)
                self.assertNotEqual(at[descent]["label"], at[resume]["label"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(at[ascent][field], at[descent][field])

    def test_crawl_steps_each_diagonal_forward_then_back_past_the_start(self):
        # Each diagonal runs on waypoints, so find its stops by time: the plant ahead, the plant behind and the finish.
        frames = keys("crawl-in-place")
        half = frames[-1]["t"] / 2

        def at(t):
            return min(frames, key=lambda k: abs(k["t"] - t))

        for start, hand, knee in ((0, "right", "left"), (half, "left", "right")):
            up, ahead, back, behind, home, finish = (
                at(start + frame / 30) for frame in (0, 28, 40, 80, 92, 130))
            self.assertEqual(up["label"], f"{hand.title()} hand and {knee} knee")
            self.assertIn("Lift", up["cue"])
            self.assertIn("forward", up["cue"])
            self.assertEqual(back["label"], "Crawl back")
            self.assertIn("back", back["cue"])
            self.assertEqual(home["label"], "Return")
            # The trunk goes as far behind the start as ahead of it. Blender's -Y is forward.
            self.assertAlmostEqual(ahead["pelvis_offset_m"][1], -0.1)
            self.assertAlmostEqual(behind["pelvis_offset_m"][1], 0.1)
            # The stepping hand reaches ahead of its shoulder, then sits behind it. The knee does the same under the hip.
            for joint, side in (("shoulder", hand), ("hip", knee)):
                dof = f"{joint}_flexion_{side[0].upper()}"
                self.assertGreater(ahead["dofs"][dof], up["dofs"][dof] + 10)
                self.assertLess(behind["dofs"][dof], up["dofs"][dof] - 10)
                self.assertEqual(finish["dofs"][dof], up["dofs"][dof])
            # Each plant holds still long enough to take weight.
            self.assertEqual(ahead["dofs"], back["dofs"])
            self.assertEqual(behind["dofs"], home["dofs"])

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
