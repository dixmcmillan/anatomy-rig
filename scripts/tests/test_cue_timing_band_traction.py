import json
import unittest

from scripts.audit_cue_timing import review
from scripts.validate import MOTIONS_DIR


def motion(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())


class BandTractionTimingTests(unittest.TestCase):
    def test_loops_repeat_opening_text_and_effective_highlights(self):
        for slug, (family, *_) in review().items():
            if family != 20:
                continue
            with self.subTest(slug=slug):
                clip = motion(slug)
                frames = clip["keyframes"]
                first, last = frames[0], frames[-1]
                self.assertEqual(last["label"], first["label"])
                self.assertEqual(last["cue"], first["cue"])
                self.assertEqual(last.get("active_muscles", clip["muscles"]),
                                 first.get("active_muscles", clip["muscles"]))

    def test_cup_precedes_the_wrist_arrow_and_opening_follows_release(self):
        cup, grip, draw, pause, ease, lift, end = motion("manual-wrist-self-distraction")["keyframes"]
        self.assertLess(cup["dofs"]["hand_grip_L"], grip["dofs"]["hand_grip_L"])
        self.assertIn("Cup", cup["label"])
        self.assertEqual(grip["dofs"], draw["dofs"])
        # The viewer starts the arrow at the third key and hides it at the penultimate key.
        self.assertEqual([draw["t"], pause["t"], ease["t"], lift["t"]], [2, 3.3, 4, 5])
        self.assertIn("knuckles", draw["cue"])
        self.assertEqual(pause["dofs"], ease["dofs"])
        self.assertIn("Ease", ease["cue"])
        self.assertIn("left hand", lift["cue"])
        self.assertGreater(lift["dofs"]["hand_grip_L"], end["dofs"]["hand_grip_L"])

    def test_chest_turn_and_return_surround_a_sustained_turn(self):
        frames = motion("standing-banded-shoulder-distraction")["keyframes"]
        for a, b in zip(frames, frames[1:]):
            delta = b["dofs"].get("spine_rotation_left", 0) - a["dofs"].get("spine_rotation_left", 0)
            expected = "Turn right" if delta < 0 else "Turn back" if delta > 0 else "Stay turned"
            self.assertEqual(a["label"], expected)

    def test_extension_starts_while_the_stance_leg_is_already_supporting(self):
        frames = motion("standing-hip-extension-anterior-pull")["keyframes"]
        for a, b in zip(frames, frames[1:]):
            muscles = a["active_muscles"]
            self.assertEqual(muscles["secondary"], ["gluteus_medius_L"])
            if b["dofs"]["hip_flexion_R"] < a["dofs"]["hip_flexion_R"]:
                self.assertIn("back", a["label"])
                self.assertEqual(muscles["primary"], ["gluteus_maximus_R"])
        self.assertEqual(frames[-2]["active_muscles"]["primary"], [])

    def test_thigh_turn_precedes_slide_and_unwinds_after_release(self):
        for direction in ("internal", "external"):
            frames = motion("supine-hip-distraction-" + direction + "-rotation")["keyframes"]
            turn, slide, rest, release, unwind, end = frames
            angle = slide["dofs"]["hip_external_rotation_R"]
            self.assertEqual(turn["label"], "Roll right thigh " + ("out" if angle > 0 else "in"))
            self.assertIn("head", slide["cue"])
            self.assertIn("anchor", release["cue"])
            self.assertGreater(rest["pelvis_offset_m"][1], 0)
            self.assertEqual(rest["pelvis_offset_m"], release["pelvis_offset_m"])
            self.assertEqual(unwind.get("pelvis_offset_m", [0, 0, 0])[1], 0)
            for frame in (rest, release, unwind):
                self.assertEqual(frame["dofs"]["hip_external_rotation_R"], angle)
            self.assertIn("Stop for worsening discomfort, numbness or tingling.", rest["cue"])
            self.assertIn("neutral", unwind["cue"])
            self.assertEqual(end["dofs"].get("hip_external_rotation_R", 0), 0)
