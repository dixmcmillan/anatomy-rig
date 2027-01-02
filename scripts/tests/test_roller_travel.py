import json
import unittest

from scripts.manifest_utils import build_runtime_manifest_entry, slim_existing_manifest_entry
from scripts.validate import MOTIONS_DIR, RIG_SCHEMA_PATH, validate_motion_data


class RollerTravelTests(unittest.TestCase):
    def setUp(self):
        self.rig = json.loads(RIG_SCHEMA_PATH.read_text())
        self.motion = json.loads((MOTIONS_DIR / "calf-foam-roll.json").read_text())
        self.roller = self.motion["apparatus"][0]

    def test_signed_travel_survives_both_manifest_paths(self):
        self.roller["travel"][1]["distance_m"] = -0.06
        self.assertEqual(validate_motion_data(self.motion, self.rig), [])
        entry = build_runtime_manifest_entry(self.motion)
        self.assertEqual(slim_existing_manifest_entry(entry)["apparatus"], [self.roller])

    def test_invalid_tracks(self):
        start, turn, end = self.roller["travel"]
        for travel in (None, [], [start], [turn, end], [start, start], [start, end, turn],
                       [start, dict(end, t=4)], [start, dict(turn, t=True)],
                       [start, dict(turn, distance_m=float("nan"))], [start, {"t": 1}],
                       [start, dict(turn, easing="bounce")], [start, dict(turn, yaw=1)]):
            with self.subTest(travel=travel):
                self.roller["travel"] = travel
                self.assertIn("travel", str(validate_motion_data(self.motion, self.rig)))

    def test_travel_requires_circular_roller(self):
        self.roller["kind"] = "bench"
        self.assertIn("foam_roller", str(validate_motion_data(self.motion, self.rig)))
        self.roller.update(kind="foam_roller", size_m=[0.45, 0.12, 0.13])
        self.assertIn("diameter", str(validate_motion_data(self.motion, self.rig)))

    def test_only_fixed_rollers_can_be_pinned(self):
        for owner in (self.motion, self.motion["keyframes"][1]):
            owner["surface_pins"] = [{"effector": "shin_R", "surface": self.roller["id"]}]
            self.assertIn("moving", str(validate_motion_data(self.motion, self.rig)))
            track = self.roller.pop("travel")
            self.assertEqual(validate_motion_data(self.motion, self.rig), [])
            self.roller["travel"] = track
            del owner["surface_pins"]


class BallTravelTests(unittest.TestCase):
    def setUp(self):
        self.rig = json.loads(RIG_SCHEMA_PATH.read_text())
        self.motion = json.loads((MOTIONS_DIR / "stability-ball-hover-squat.json").read_text())
        self.ball = self.motion["apparatus"][0]

    def errors(self):
        return str(validate_motion_data(self.motion, self.rig))

    def test_wall_travel_survives_both_manifest_paths(self):
        self.assertEqual(self.ball["travel_axis"], "up")
        self.assertEqual(validate_motion_data(self.motion, self.rig), [])
        entry = build_runtime_manifest_entry(self.motion)
        self.assertEqual(slim_existing_manifest_entry(entry)["apparatus"], self.motion["apparatus"])

    def test_floor_travel_needs_no_axis(self):
        for axis in (None, "forward"):
            self.ball.pop("travel_axis", None)
            if axis:
                self.ball["travel_axis"] = axis
            self.assertEqual(validate_motion_data(self.motion, self.rig), [])

    def test_travel_requires_a_round_ball(self):
        for size in ([0.55, 0.55, 0.5], [0.5, 0.55, 0.55]):
            self.ball["size_m"] = size
            self.assertIn("diameter", self.errors())

    def test_axis_requires_a_travelling_ball(self):
        self.ball["travel_axis"] = "down"
        self.assertIn("travel_axis", self.errors())
        self.ball["travel_axis"] = "up"
        track = self.ball.pop("travel")
        self.assertIn("travel_axis", self.errors())
        self.ball.update(kind="foam_roller", travel=track)
        self.assertIn("travel_axis", self.errors())

    def test_a_moving_ball_cannot_be_pinned(self):
        self.motion["surface_pins"] = [{"effector": "hand_L", "surface": self.ball["id"]}]
        self.assertIn("moving", self.errors())
