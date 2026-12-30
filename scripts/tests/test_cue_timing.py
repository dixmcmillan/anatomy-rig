import json
import unittest

from scripts.audit_cue_timing import change
from scripts.validate import MOTIONS_DIR, timing_warnings


class CueTimingTests(unittest.TestCase):
    def test_hinge_cues_and_highlights_start_with_the_effort(self):
        for slug in ("barbell-romanian-deadlift", "kickstand-hip-hinge", "kickstand-kettlebell-deadlift"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = motion["keyframes"]
                sides = "LR" if slug.startswith("barbell") else "L"
                for start, end in zip(keys, keys[1:]):
                    bend = end["dofs"]["hip_flexion_L"] - start["dofs"]["hip_flexion_L"]
                    if slug == "kickstand-kettlebell-deadlift" and end is keys[-1]:
                        # The last interval softens the stance after lockout.
                        self.assertEqual(start["label"], "Reset")
                        continue
                    expected = "Hinge" if bend > 0 else "Stand" if bend < 0 else "Pause"
                    self.assertEqual(start["label"], expected, start["t"])
                    muscle = "hamstrings" if bend > 0 else "gluteus_maximus"
                    for side in sides:
                        self.assertIn(f"{muscle}_{side}", start["active_muscles"]["primary"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(keys[-1][field], keys[0][field])
                self.assertEqual(timing_warnings(motion), [])

    def test_one_arm_swing_starts_forward_and_hinges_after_the_float(self):
        motion = json.loads((MOTIONS_DIR / "one-arm-kettlebell-swing.json").read_text())
        keys = motion["keyframes"]
        self.assertLess(keys[1]["dofs"]["hip_flexion_R"], keys[0]["dofs"]["hip_flexion_R"])
        self.assertEqual(keys[0]["label"], "Drive")
        peak = max(keys, key=lambda k: k["dofs"]["shoulder_flexion_R"])
        self.assertEqual(peak["label"], "Float and drop")
        self.assertIn("abdominals", peak["active_muscles"]["primary"])
        hinge = next(k for k in keys if k["t"] == 1.2)
        self.assertEqual(hinge["label"], "Hinge")
        self.assertIn("gluteus_maximus_R", hinge["active_muscles"]["primary"])
        self.assertEqual(timing_warnings(motion), [])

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

    def test_bridge_effort_starts_with_the_lift(self):
        for slug, muscle in (("banded-glute-bridge", "gluteus_maximus"),
                             ("supine-hamstring-activation", "hamstrings")):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = motion["keyframes"]
                for start, end in zip(keys, keys[1:]):
                    bend = end["dofs"]["hip_flexion_L"] - start["dofs"]["hip_flexion_L"]
                    expected = "Lift" if bend < 0 else "Lower" if bend > 0 else "Hold"
                    self.assertEqual(start["label"], expected, start["t"])
                for side in ("L", "R"):
                    self.assertIn(f"{muscle}_{side}", keys[0]["active_muscles"]["primary"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(keys[-1][field], keys[0][field])
                self.assertEqual(timing_warnings(motion), [])

    def test_hip_thrust_changes_direction_without_a_top_hold(self):
        motion = json.loads((MOTIONS_DIR / "hip-thrust.json").read_text())
        keys = motion["keyframes"]
        for start, end in zip(keys, keys[1:]):
            start_angle = start["dofs"].get("hip_flexion_R", 0)
            end_angle = end["dofs"].get("hip_flexion_R", 0)
            extending = start_angle > end_angle
            self.assertEqual(start["label"], "Lift" if extending else "Lower", start["t"])
            primary = start.get("active_muscles", motion["muscles"])["primary"]
            self.assertEqual("abdominals" in primary, end_angle == 0, start["t"])

    def test_wall_thrust_returns_to_the_sit_before_rising(self):
        motion = json.loads((MOTIONS_DIR / "sumo-wall-sit-hip-thrust.json").read_text())
        keys = motion["keyframes"]
        self.assertEqual([k["label"] for k in keys], ["Slide down", "Thrust", "Sit back", "Slide up", "Slide down"])
        self.assertEqual(keys[1]["dofs"], keys[3]["dofs"])
        self.assertLess(keys[2]["dofs"]["hip_flexion_L"], keys[1]["dofs"]["hip_flexion_L"])
        self.assertLess(keys[4]["dofs"]["knee_flexion_L"], keys[3]["dofs"]["knee_flexion_L"])
