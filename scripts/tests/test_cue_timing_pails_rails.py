import json
import unittest

from scripts.validate import MOTIONS_DIR


def frames(slug):
    return json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]


class PailsRailsTimingTests(unittest.TestCase):
    def test_rollover_lowers_at_each_peak_before_opening_the_knees(self):
        keys = frames("modified-90-90-liftoff-rollover")
        at = {k["t"]: k for k in keys}
        for start, peak, end, side in ((0, 1.6, 2.1, "right"), (4.8, 6.2, 6.5, "left")):
            with self.subTest(side=side):
                lift, lower, pivot = at[start], at[peak], at[end]
                self.assertEqual(lift["label"], f"Lift {side} leg")
                self.assertEqual(lower["label"], f"Lower {side} shin")
                self.assertEqual(pivot["label"], "Open both knees")
                suffix = side[0].upper()
                for key in (lift, lower):
                    self.assertIn(f"gluteus_maximus_{suffix}", key["active_muscles"]["primary"])
                self.assertNotIn(f"shin_{suffix}", lower["floor_pins"])
                self.assertIn(f"shin_{suffix}", pivot["floor_pins"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(keys[0][field], keys[-1][field])

    def test_front_hip_efforts_stay_between_hinge_and_rise(self):
        at = {k["t"]: k for k in frames("90-90-hip-pails-rails")}
        self.assertIn("Hinge", at[0]["label"])
        self.assertEqual(at[3]["label"], "PAILs")
        self.assertIn("press", at[3]["cue"])
        self.assertTrue(at[4.4]["label"].startswith("RAILs"))
        self.assertEqual(at[5.4]["label"], "Rise")
        self.assertIn("erector_spinae", at[5.4]["active_muscles"]["primary"])

    def test_rear_hip_lift_is_an_attempt_only_in_the_isometric(self):
        effort = frames("90-90-rear-hip-ir-pails-rails")
        self.assertEqual([k["label"] for k in effort[1:5]], ["Hold", "PAILs", "RAILs", "Release"])
        self.assertIn("Try", effort[3]["cue"])
        for k in effort[2:5]:
            self.assertEqual(k["dofs"], effort[1]["dofs"])
        lift, hold, lower, _ = frames("90-90-rear-hip-ir-lift-off")
        self.assertEqual([k["label"] for k in (lift, hold, lower)], ["Lift right foot", "Hold", "Lower"])
        self.assertIn("gluteus_medius_R", lift["active_muscles"]["primary"])
        self.assertEqual(hold["dofs"], lower["dofs"])

    def test_toe_pressure_precedes_the_lift_and_pause(self):
        press, lift, pause, lower, _ = frames("hallux-extension-pails-rails")
        self.assertEqual([k["label"] for k in (press, lift, pause, lower)],
                         ["PAILs", "RAILs", "Hold", "Lower"])
        self.assertIn("foot_intrinsics_R", press["active_muscles"]["primary"])
        self.assertIn("tibialis_anterior_R", lift["active_muscles"]["primary"])
        toe = "toe_1_01_extension_R"
        self.assertGreater(pause["dofs"][toe], lift["dofs"][toe])
        self.assertEqual(pause["dofs"][toe], lower["dofs"][toe])

    def test_wrist_support_changes_before_the_unassisted_hold(self):
        keys = frames("wrist-extension-passive-range-hold")
        self.assertEqual([k["label"] for k in keys[:-1]], ["Guide up", "Withdraw", "Hold", "Lower", "Rejoin"])
        for key in keys:
            self.assertEqual("forearm_flexors_L" in key["active_muscles"]["primary"],
                             key["t"] in (0, 6, 7), key["t"])
