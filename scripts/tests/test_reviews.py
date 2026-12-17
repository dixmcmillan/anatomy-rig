import tempfile
import unittest
from pathlib import Path

from scripts import review_api as reviews


class ReviewTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        directory = Path(tmp.name)
        self.viewer = reviews.connect(directory)
        self.agent = reviews.connect(directory)
        self.addCleanup(self.viewer.close)
        self.addCleanup(self.agent.close)
        self.note = dict(action="add", motion="push-up", priority="normal", text="Add a variation")

    def test_queue_survives_handoff_and_reopening(self):
        anchor = dict(time=0.85, phase="Mid-Descent", preset=None, position=[1, 1, 2], target=[0, 0, 0])
        with self.viewer:
            reviews.update(self.viewer, self.note)
            reviews.update(self.viewer, dict(self.note, priority="high", anchor=anchor, text="Slow down"))
        timed, whole = reviews.comments(self.agent, "open")
        self.assertEqual(timed["anchor"], anchor)
        self.assertIsNone(whole["anchor"])
        with self.agent:
            reviews.mark_ready(self.agent, [timed["id"]])
        self.assertEqual(reviews.comments(self.viewer, "verify")[0]["id"], timed["id"])
        change = dict(action="status", motion="push-up", id=timed["id"])
        with self.viewer:
            reviews.update(self.viewer, dict(change, status="resolved"))
        with self.assertRaises(ValueError), self.agent:
            reviews.mark_ready(self.agent, [whole["id"], timed["id"]])
        self.assertEqual(reviews.comments(self.viewer, "open"), [whole])
        with self.viewer:
            reviews.update(self.viewer, dict(change, status="open"))
        self.assertEqual(reviews.comments(self.agent, "open"), [timed, whole])

    def test_invalid_changes_cannot_overwrite_another_demo(self):
        with self.viewer:
            reviews.update(self.viewer, self.note)
        saved = reviews.comments(self.agent)
        for data in (
            dict(self.note, text="  "),
            dict(self.note, motion="../push-up"),
            dict(self.note, anchor={"time": -1}),
            dict(self.note, priority="soon"),
            dict(action="status", motion="shoulder-car", id=saved[0]["id"], status="resolved"),
        ):
            with self.subTest(data=data), self.assertRaises(ValueError), self.viewer:
                reviews.update(self.viewer, data)
        self.assertEqual(reviews.comments(self.agent), saved)
