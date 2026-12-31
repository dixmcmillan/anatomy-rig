import json
import unittest

from scripts.validate import MOTIONS_DIR


def keys(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]


class TaiChiQigongTimingTests(unittest.TestCase):
    def test_owl_opens_the_palms_before_each_look(self):
        frames = keys("wise-owl-looks-back")
        for start, side in [(0, "left"), (3, "right")]:
            turn, look, unwind = frames[start:start + 3]
            self.assertIn(side, turn["label"])
            self.assertIn("turn out", turn["cue"])
            self.assertEqual(look["dofs"], unwind["dofs"])
            self.assertEqual(look["label"], f"Look {side}")
            self.assertEqual(look["cue"], "Keep palms open.")
            self.assertIn("Face forward", unwind["cue"])

    def test_bow_aims_through_the_pause_and_releases_as_the_knees_open(self):
        frames = keys("draw-the-bow")
        for side, t in [("left", 4.25), ("right", 11.25)]:
            aim, release, rising = [k for k in frames if k["t"] >= t][:3]
            self.assertEqual(aim["label"], f"Aim {side}")
            self.assertEqual(aim["dofs"], release["dofs"])
            self.assertEqual(release["label"], "Release")
            self.assertLess(rising["dofs"]["knee_flexion_L"], release["dofs"]["knee_flexion_L"])

    def test_leg_highlights_follow_support_through_steps_and_pivots(self):
        for slug in ("brush-knee", "part-the-wild-horses-mane", "repulse-monkey", "cloud-hands"):
            frames = keys(slug)
            for step, landing in zip(frames, frames[1:]):
                if len(step["floor_pins"]) != 1:
                    continue
                stance = step["floor_pins"][0][-1]
                incoming = "R" if stance == "L" else "L"
                with self.subTest(slug=slug, t=step["t"]):
                    for group in ("gluteus_medius", "quadriceps"):
                        self.assertIn(f"{group}_{stance}", step["active_muscles"]["primary"])
                        self.assertNotIn(f"{group}_{incoming}", step["active_muscles"]["primary"])
                        if len(landing["floor_pins"]) == 2:
                            self.assertIn(f"{group}_{incoming}", landing["active_muscles"]["primary"])

    def test_qigong_loops_restart_while_tai_chi_keeps_the_finish(self):
        for slug in ("wise-owl-looks-back", "draw-the-bow", "lift-the-sky", "separate-heaven-and-earth"):
            frames = keys(slug)
            for field in ("label", "cue"):
                self.assertEqual(frames[0][field], frames[-1][field], slug)
        finish = keys("cloud-hands")[-2:]
        self.assertEqual([k["label"] for k in finish], ["Right hand high"] * 2)
        self.assertEqual(finish[0]["dofs"], finish[1]["dofs"])
