from __future__ import annotations

import copy
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

from scripts import validate

RIG = json.loads(validate.RIG_SCHEMA_PATH.read_text(encoding="utf-8"))
SCHEMA = json.loads((validate.ROOT / "schemas" / "motion-schema.json").read_text(encoding="utf-8"))
TEACHING = {
    "status": "draft",
    "goal": "Learn to bend the elbow alone.",
    "why": "The arm works when the body stays still.",
    "setup": "Stand with a weight in each hand.",
    "watch_for": ["The elbows stay beside the ribs."],
    "mistakes": [{"mistake": "The body swings.", "fix": "Use a lighter weight."}],
    "off_goal": "Swinging trains a different lift.",
    "other_side": "Repeat with the left arm.",
    "next_step": "Use more weight.",
    "deeper": "The biceps also turns the palm up.",
    "support": "Sit on a chair.",
    "substitutes": ["Two full water bottles"],
}


def motion(*steps, loop=True, **extra) -> dict:
    """Build a motion from (t, label, cue, elbow angle) steps."""
    return {
        "id": "test-curl", "name": "Test curl", "description": "Curl.", "fps": 30,
        "duration_s": steps[-1][0], "loop": loop,
        "keyframes": [
            {"t": t, "label": label, "cue": cue, "dofs": {"elbow_flexion_R": angle}} for t, label, cue, angle in steps
        ],
        **extra,
    }


def kinds(doc: dict) -> list[str]:
    assert validate.validate_motion_data(doc, RIG, "test") == []
    return [kind for kind, _ in validate.timing_warnings(doc)]


class TimingWarningTests(unittest.TestCase):
    def test_late_text_is_flagged_and_its_fix_is_clean(self) -> None:
        late = motion((0, "Setup", "Stand.", 0), (2, "Curl", "Bend.", 110), (3, "Hold", "Wait.", 110), (5, "Reset", "Lower.", 0))
        fixed = motion((0, "Curl", "Bend.", 0), (2, "Hold", "Wait.", 110), (3, "Lower", "Lower.", 110), (5, "Curl", "Bend.", 0))
        self.assertEqual(kinds(late), ["lost_final_text", "moving_setup", "moving_hold"])
        self.assertEqual(kinds(fixed), [])

    def test_small_drift_in_a_hold_is_fine(self) -> None:
        self.assertEqual(kinds(motion((0, "Hold", "Wait.", 90), (2, "Hold", "Wait.", 81))), [])

    def test_matching_neighbors_share_their_display_time(self) -> None:
        cue = "Bend the elbow and keep it close."  # Seven words need 1.75 seconds.
        self.assertEqual(kinds(motion((0, "Curl", cue, 0), (1, "Curl", cue, 50), (2, "Curl", cue, 100))), [])
        self.assertEqual(kinds(motion((0, "Curl", cue, 0), (1, "Bend", "Bend.", 50), (2, "Curl", cue, 0))), ["long_cue"])
        # Only the label changes, so the cue stays on screen.
        self.assertEqual(kinds(motion((0, "Snap", cue, 0), (1, "Stick", cue, 50), (2, "Snap", cue, 0))), [])

    def test_final_text_stays_on_screen_without_a_loop(self) -> None:
        steps = ((0, "Curl", "Bend.", 0), (2, "Finish", "Rest here for as long as you like.", 90))
        self.assertEqual(kinds(motion(*steps, loop=False)), [])
        self.assertEqual(kinds(motion(*steps)), ["lost_final_text"])

    def test_a_final_keyframe_before_the_end_is_shown(self) -> None:
        doc = motion((0, "Curl", "Bend.", 0), (3.98, "Finish", "Rest.", 90))
        doc["duration_s"] = 4
        self.assertEqual(kinds(doc), ["long_cue"])


class TeachingTests(unittest.TestCase):
    def setUp(self) -> None:
        steps = ((0, "Curl", "Bend.", 0), (2, "Lower", "Lower.", 90), (4, "Curl", "Bend.", 0))
        self.doc = motion(*steps, teaching=copy.deepcopy(TEACHING))

    def errors(self, doc: dict) -> list[str]:
        return validate.validate_motion_data(doc, RIG, "test")

    def test_schema_and_validator_agree(self) -> None:
        spec = SCHEMA["properties"]["teaching"]
        view = SCHEMA["properties"]["keyframes"]["items"]["properties"]["best_view"]
        self.assertEqual(set(spec["properties"]), validate.VALID_TEACHING_KEYS)
        self.assertEqual(set(view["enum"]), set(validate.VALID_VIEWS))
        self.assertNotIn("teaching", SCHEMA["required"])
        self.assertEqual(self.errors(self.doc), [])

    def test_bad_teaching_and_views_are_rejected(self) -> None:
        for change in (
            {"status": "done"}, {"status": None}, {"setup": " "}, {"setup": "\ufeff"}, {"setup": "\ud800"}, {"watch_for": "Elbows"}, {"mistakes": [{"mistake": "Swinging"}]},
            {"tips": "Go slow"}, {"reviewed_hash": "0" * 8}, {"status": "reviewed"},
        ):
            with self.subTest(change):
                self.assertTrue(self.errors({**self.doc, "teaching": {**TEACHING, **change}}))
        self.doc["keyframes"][0]["best_view"] = "side_right"
        self.assertEqual(self.errors(self.doc), [])
        self.doc["keyframes"][0]["best_view"] = "under"
        self.assertTrue(self.errors(self.doc))

    def test_malformed_input_is_reported(self) -> None:
        self.assertTrue(self.errors({**self.doc, "fps": None}))
        self.assertTrue(self.errors([]))
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()):
            path = Path(tmp) / "bad.json"
            for text in ("{", "[]"):
                path.write_text(text, encoding="utf-8")
                self.assertEqual(validate.mark_reviewed(path, RIG), 1)

    def test_mark_reviewed_keeps_a_save_made_during_review(self) -> None:
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()):
            path = Path(tmp) / "test-curl.json"
            path.write_text(json.dumps(self.doc), encoding="utf-8")
            saved = json.dumps({**self.doc, "fps": 24})

            def save_then_confirm(_prompt: str) -> str:
                path.write_text(saved, encoding="utf-8")
                return "y"

            with mock.patch("builtins.input", side_effect=save_then_confirm):
                self.assertEqual(validate.mark_reviewed(path, RIG), 1)
            self.assertEqual(path.read_text(encoding="utf-8"), saved)

    def test_mark_reviewed_covers_the_text_only(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "test-curl.json"
            path.write_text(json.dumps(self.doc), encoding="utf-8")
            for answer, code, status in (("n", 1, "draft"), ("y", 0, "reviewed")):
                with mock.patch("builtins.input", return_value=answer), redirect_stdout(io.StringIO()):
                    self.assertEqual(validate.mark_reviewed(path, RIG), code)
                reviewed = json.loads(path.read_text(encoding="utf-8"))
                self.assertEqual(reviewed["teaching"]["status"], status)
        self.assertEqual(self.errors(reviewed), [])

        pose = copy.deepcopy(reviewed)
        pose["keyframes"][1]["dofs"]["elbow_flexion_R"] = 100
        self.assertEqual(self.errors(pose), [])

        for edit in (
            lambda d: d.update(description="New."),
            lambda d: d["keyframes"][1].update(label="New"),
            lambda d: d["keyframes"][1].update(cue="New."),
            lambda d: d["teaching"]["mistakes"][0].update(fix="New."),
            lambda d: d["teaching"].pop("support"),
        ):
            changed = copy.deepcopy(reviewed)
            edit(changed)
            self.assertEqual(len(self.errors(changed)), 1)
            self.assertIn("changed after its review", self.errors(changed)[0])


if __name__ == "__main__":
    unittest.main()
