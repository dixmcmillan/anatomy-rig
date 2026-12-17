import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import URLError

from scripts import review_api, reviews


class SharedReviews(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        motions = root / "motions-source"
        motions.mkdir()
        (motions / "curl.json").write_text("{}")
        config = patch.dict(os.environ, REVIEW_STATE=str(root), REVIEW_MOTIONS=str(motions),
                            REVIEW_ORIGIN="https://viewer.example")
        config.start()
        self.addCleanup(config.stop)
        self.note = dict(action="add", motion="curl", text="Hold longer", priority="high",
                         anchor=dict(time=1, phase="Hold", position=[1, 1, 2], target=[0, 0, 0], preset="front"))

    def request(self, data=None, expected=200, **overrides):
        body = json.dumps(data).encode()
        environ = {"HTTP_HOST": "viewer.example", "HTTP_X_MOVEMENT_REVIEW": "1",
                   "PATH_INFO": "/api/reviews", "REQUEST_METHOD": "GET" if data is None else "POST",
                   "CONTENT_TYPE": "application/json", "CONTENT_LENGTH": str(len(body)), "wsgi.input": io.BytesIO(body)}

        def check_headers(status, headers):
            self.assertEqual(int(status.split()[0]), expected)
            self.assertEqual(dict(headers)["Cache-Control"], "no-store")

        return json.loads(b"".join(review_api.application(environ | overrides, check_headers)))

    def test_phone_agent_and_desktop_share_one_queue(self):
        self.request(self.note, HTTP_ORIGIN="https://viewer.example")
        note, = self.request()["comments"]
        self.assertEqual(note["anchor"], self.note["anchor"])
        self.request(dict(action="ready", ids=[note["id"], 999]), 400)
        self.assertEqual(self.request()["comments"][0]["status"], "open")
        self.request(dict(action="ready", ids=[note["id"]]))
        self.assertEqual(self.request()["comments"][0]["status"], "verify")
        self.request(dict(action="status", motion="curl", id=note["id"], status="resolved"))
        self.assertEqual(self.request()["reviewed"], ["curl"])
        self.assertEqual(self.request()["comments"][0]["status"], "resolved")

    def test_rejects_untrusted_or_invalid_updates(self):
        self.request(expected=403, HTTP_X_MOVEMENT_REVIEW="")
        self.request(self.note, 403, HTTP_ORIGIN="https://elsewhere.example")
        self.request(self.note, 403, HTTP_HOST="elsewhere.example")
        self.request(self.note, 404, PATH_INFO="/api/studio/capabilities")
        self.request(self.note, 405, REQUEST_METHOD="PUT")
        self.request(self.note, 413, CONTENT_LENGTH="32769")
        self.request(self.note, 415, CONTENT_TYPE="text/plain")
        self.request(dict(self.note, motion="push-up"), 400)
        self.assertEqual(self.request(), {"comments": [], "reviewed": []})

    def test_disconnected_agent_never_changes_local_queue(self):
        with patch("sys.argv", ["reviews.py", "ready", "1"]), \
             patch.object(reviews, "shared_origin", return_value="https://viewer.example"), \
             patch.object(reviews, "remote_snapshot", side_effect=URLError("offline")) as remote, \
             patch.object(review_api, "snapshot") as local, self.assertRaises(URLError):
            reviews.main()
        remote.assert_called_once_with("https://viewer.example", {"action": "ready", "ids": [1]})
        local.assert_not_called()
