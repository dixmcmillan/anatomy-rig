import json
import unittest

from scripts.validate import MOTIONS_DIR


def keys(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]


class PilatesYogaBalletTimingTests(unittest.TestCase):
    def test_footwork_follows_both_rockers(self):
        frames = keys("footwork-toe-articulation")
        steps = {k["t"]: k for k in frames}
        self.assertEqual([k["label"] for k in frames[:4]],
                         ["Dome arches", "Big toes up", "Switch toes", "Settle toes"])
        for t, label, muscle in [(3.65, "Lift heels", "calves"),
                                 (4.4, "Lower heels", "calves"),
                                 (4.92, "Lift forefeet", "tibialis_anterior"),
                                 (5.4, "Lower forefeet", "tibialis_anterior")]:
            with self.subTest(t=t):
                self.assertEqual(steps[t]["label"], label)
                for side in ("L", "R"):
                    self.assertIn(f"{muscle}_{side}", steps[t]["active_muscles"]["primary"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(frames[0][field], frames[-1][field])

    def test_releve_reverses_at_the_bottom_of_the_plie(self):
        frames = keys("releve")
        bottom = max(frames, key=lambda k: k["dofs"]["knee_flexion_R"])
        changes = [(k["t"], k["label"]) for i, k in enumerate(frames[:-1])
                   if not i or k["label"] != frames[i - 1]["label"]]
        self.assertEqual(changes, [(0, "Demi-plié"), (bottom["t"], "Rise"),
                                   (2.2, "Demi-pointe"), (2.8, "Lower")])
        first_roll = next(k for k in frames if k["dofs"].get("forefoot_dorsiflexion_R", 0) > 0)
        onset = frames[frames.index(first_roll) - 1]
        for side in ("L", "R"):
            self.assertIn(f"calves_{side}", onset["active_muscles"]["primary"])

    def test_warrior_iii_uses_left_calf_only_during_the_rolls(self):
        steps = {k["t"]: k for k in keys("warrior-i-to-warrior-iii")}
        for t in (1.25, 2.5, 4.75, 6, 8.25, 9.29167):
            muscles = steps[t]["active_muscles"]
            self.assertIn("gluteus_medius_R", muscles["primary"], t)
            self.assertEqual("calves_L" in muscles["secondary"], t < 2.5 or t >= 8.25, t)
        self.assertIn("right foot", steps[4.75]["cue"])

    def test_reverse_warrior_keeps_the_knee_bent_during_the_pause(self):
        steps = {k["t"]: k for k in keys("warrior-ii-to-reverse-warrior")}
        self.assertEqual(steps[3.1667]["dofs"], steps[4.5]["dofs"])
        self.assertIn("knee bent", steps[3.1667]["cue"])
        self.assertNotIn("lower", steps[3.1667]["cue"])
        self.assertEqual(steps[4.5]["label"], "Open wide")

    def test_hundred_changes_breath_after_five_pumps_and_restarts(self):
        frames = keys("pilates-hundred")
        for start, end, breath in [(0, 2.5, "Inhale"), (2.5, 5, "Exhale")]:
            phase = [k for k in frames if start <= k["t"] < end]
            self.assertEqual({k["label"] for k in phase}, {breath})
            self.assertEqual(sum(k["dofs"]["shoulder_flexion_R"] == 12 for k in phase), 5)
        self.assertEqual(frames[-1]["label"], frames[0]["label"])
        self.assertEqual(frames[-1]["cue"], frames[0]["cue"])
