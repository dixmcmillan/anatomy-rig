import json
import unittest

from scripts.validate import MOTIONS_DIR


def keys(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]


class JointCircleTimingTests(unittest.TestCase):
    def test_prone_sweep_waits_for_the_loop_after_both_pauses(self):
        frames = keys("prone-ball-shoulder-car")
        pauses = [(a["t"], b["t"]) for a, b in zip(frames, frames[1:])
                  if a["dofs"] == b["dofs"]]
        self.assertEqual(pauses, [(11.033, 11.633), (22.667, 23.367)])
        by_time = {k["t"]: k for k in frames}
        self.assertEqual(by_time[11.033]["label"], "Pause")
        self.assertEqual(by_time[11.633]["label"], "Lift back")
        self.assertEqual(by_time[22.667]["label"], "Pause")
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(frames[-1][field], frames[0][field])

    def test_axial_turns_change_emphasis_at_the_reversal(self):
        for slug in ("overhead-shoulder-axial-rotation", "shoulder-axial-rotation-in-extension"):
            frames = keys(slug)
            for a, b in zip(frames, frames[1:]):
                with self.subTest(slug=slug, t=a["t"]):
                    start, end = [k["dofs"].get("shoulder_axial_rotation_R", 0) for k in (a, b)]
                    turn = "Rotate out" if end > start else "Rotate in"
                    self.assertEqual(a["label"], "Reset" if end == 0 else turn)
                    self.assertEqual("latissimus_R" in a["active_muscles"]["primary"], end < start)

    def test_capsular_turns_light_the_moving_hip_on_the_correct_side(self):
        for slug, side in (("side-lying-hip-capsular-car", "L"),
                           ("supine-hip-capsular-car", "R"),
                           ("quadruped-hip-capsular-cars", "R")):
            frames = keys(slug)
            for a, b in zip(frames, frames[1:]):
                with self.subTest(slug=slug, t=a["t"]):
                    start, end = [k["dofs"].get(f"hip_external_rotation_{side}", 0) for k in (a, b)]
                    muscle = "gluteus_maximus" if end > start else "gluteus_medius"
                    self.assertEqual(a["active_muscles"]["primary"], [f"{muscle}_{side}"])

    def test_ankle_reverses_outward_at_five_seconds(self):
        steps = {k["t"]: k for k in keys("seated-ankle-cars")}
        self.assertEqual([steps[t]["label"] for t in (1, 3, 5, 7)],
                         ["Sole in", "Sole out", "Reverse out", "Sole in"])
        for t in (0, 4, 8):
            self.assertIn("tibialis_anterior_R", steps[t]["active_muscles"]["primary"])
        for t in (2, 6):
            self.assertIn("calves_R", steps[t]["active_muscles"]["primary"])

    def test_scapular_circles_reverse_from_elevation_into_protraction(self):
        for slug in ("standing-scapular-cars", "quadruped-scapular-cars"):
            steps = {k["t"]: k for k in keys(slug)}
            for t, muscle in ((0, "trapezius_upper"), (3, "serratus"),
                              (5, "serratus"), (8, "trapezius_upper")):
                with self.subTest(slug=slug, t=t):
                    self.assertEqual(set(steps[t]["active_muscles"]["primary"]),
                                     {f"{muscle}_L", f"{muscle}_R"})
