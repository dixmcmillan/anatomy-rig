import json
import unittest

from scripts.audit_cue_timing import change
from scripts.validate import MOTIONS_DIR, timing_warnings


class CueTimingTests(unittest.TestCase):
    def test_reusing_an_old_interval_requires_the_same_phase_and_highlights(self):
        key = {"t": 0, "label": "Lower", "cue": "Sit back."}
        doc = {"id": "bend", "name": "Bend", "fps": 30, "duration_s": 1, "keyframes": [key, dict(key, t=1)]}
        for field, value in (("t", 0.8), ("label", "Pause"), ("cue", "Rise."), ("best_view", "front"),
                             ("active_muscles", {"primary": ["quadriceps_R"]})):
            other = {**doc, "keyframes": [key, {**key, field: value}]}
            self.assertEqual(change(doc, other), "phases", field)
        pose = dict(key, dofs={"knee_flexion_R": 10})
        self.assertEqual(change(doc, {**doc, "keyframes": [pose, dict(key, t=1)]}), "other")
        self.assertEqual(change(doc, {**doc, "muscles": {"primary": ["quadriceps_R"]}}), "phases")

    def test_box_squat_instructions_follow_the_bend_pause_and_return(self):
        for slug in ("goblet-box-squat", "padded-bar-box-squat"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = motion["keyframes"]
                for start, end in zip(keys, keys[1:]):
                    bend = end["dofs"]["knee_flexion_L"] - start["dofs"]["knee_flexion_L"]
                    expected = "Sit back" if bend > 0 else "Stand" if bend < 0 else "Pause"
                    self.assertEqual(start["label"], expected, start["t"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(keys[-1][field], keys[0][field])
                self.assertTrue(motion["teaching"]["setup"])
                self.assertEqual(timing_warnings(motion), [])

    def test_cossack_highlights_lead_each_shift(self):
        motion = json.loads((MOTIONS_DIR / "cossack-squat-flow.json").read_text())
        keys = motion["keyframes"]
        # Sink left, shift through center to the right, then push off the right leg.
        for start, working in zip(keys[:-1], ({"L"}, {"L", "R"}, {"R"}, {"R"}), strict=True):
            for muscle in ("quadriceps_", "gluteus_maximus_"):
                lit = {m[-1] for m in start["active_muscles"]["primary"] if m.startswith(muscle)}
                self.assertEqual(lit, working, start["t"])
