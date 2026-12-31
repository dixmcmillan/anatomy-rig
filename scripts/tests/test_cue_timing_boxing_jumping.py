import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry
from scripts.validate import MOTIONS_DIR


def motion(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())


class BoxingJumpingTimingTests(unittest.TestCase):
    def test_punch_reverses_at_maximum_reach(self):
        for slug, side, label, guard in [
            ("boxing-jab", "L", "Left jab", 1.2),
            ("boxing-rear-cross", "R", "Right cross", 1.44),
        ]:
            with self.subTest(slug=slug):
                keys = motion(slug)["keyframes"]
                reach = min(keys, key=lambda k: k["dofs"][f"elbow_flexion_{side}"])
                last_push = keys[keys.index(reach) - 1]
                self.assertIn(f"triceps_{side}", last_push["active_muscles"]["primary"])
                for k in keys:
                    primary = k["active_muscles"]["primary"]
                    if 0.32 <= k["t"] < reach["t"]:
                        self.assertEqual(k["label"], label)
                        self.assertNotIn(f"biceps_{side}", primary)
                    elif reach["t"] <= k["t"] < guard:
                        self.assertEqual(k["label"], "Retract")
                        self.assertIn(f"biceps_{side}", primary)
                        self.assertNotIn(f"triceps_{side}", primary)
                    else:
                        for field in ("label", "cue", "active_muscles"):
                            self.assertEqual(k[field], keys[0][field])

    def test_footwork_transfers_support_before_the_other_foot_swings(self):
        step = {k["t"]: k for k in motion("boxing-step-and-drag")["keyframes"]}
        for t in (0.36, 0.56, 0.8):
            self.assertIn("gluteus_medius_R", step[t]["active_muscles"]["primary"])
        for t in (0.92, 1.04, 1.28):
            self.assertIn("gluteus_medius_L", step[t]["active_muscles"]["primary"])
        for t in (1.4, 1.6, 2.04):
            self.assertEqual(step[t]["cue"], "Keep your spacing.")
        pivot = motion("boxing-lead-foot-pivot")["keyframes"]
        for k in pivot:
            if 0.36 <= k["t"] < 1.56:
                self.assertIn("calves_L", k["active_muscles"]["primary"])

    def test_pogo_keeps_one_instruction_but_changes_emphasis_at_every_contact(self):
        phases = build_runtime_manifest_entry(motion("low-pogo-hops"))["phases"]
        self.assertEqual(len({(p["label"], p["cue"]) for p in phases}), 1)
        for p in phases:
            frame = round(p["t"] * 50) % 18
            for side in ("L", "R"):
                self.assertEqual(f"calves_{side}" in p["active_muscles"]["primary"],
                                 not 2 <= frame < 12, p["t"])

    def test_loop_endpoints_repeat_the_opening_instruction_and_highlights(self):
        for slug, opening in [("lateral-step-to-single-leg-stick", "Load right"),
                              ("two-leg-snap-down-to-stick", "Reach")]:
            phases = build_runtime_manifest_entry(motion(slug))["phases"]
            self.assertEqual(phases[0]["label"], opening)
            self.assertNotEqual(phases[-2]["label"], opening)
            self.assertEqual(phases[-1], {**phases[0], "t": phases[-1]["t"]})
