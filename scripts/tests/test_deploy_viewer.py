import io
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from unittest.mock import call, patch

from scripts import deploy_viewer as deploy


class DeployViewerTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.assets = self.root / "viewer/public/assets"
        for name in ("Makefile", "scripts/compile_motion.py", "rig/body.gz",
                     "schemas/rig-schema.json", "motions/curl.json"):
            self.write(self.root / name)
        self.write(self.assets / "motions/manifest.json", json.dumps({
            "motions": [{"id": "curl", "glb": "motions/curl.glb"}]
        }))
        for name in ("base-figure.glb", "muscle-mask.png", "rig-schema.json",
                     "motions/curl.glb", "motions-source/curl.json"):
            self.write(self.assets / name)

    def write(self, path, value="test"):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(value)

    def test_only_viewer_edits_can_reuse_assets(self):
        stamp = deploy.fingerprint(self.root, self.assets)
        self.write(self.root / "viewer/src/main.ts")
        self.assertEqual(stamp, deploy.fingerprint(self.root, self.assets))
        for name in ("scripts/compile_motion.py", "rig/body.gz", "schemas/rig-schema.json",
                     "motions/curl.json", "viewer/public/assets/motions/curl.glb"):
            with self.subTest(name=name):
                path = self.root / name
                self.write(path, "changed")
                self.assertNotEqual(stamp, deploy.fingerprint(self.root, self.assets))
                self.write(path)
        (self.root / "motions/curl.json").unlink()
        self.assertNotEqual(stamp, deploy.fingerprint(self.root, self.assets))

    def test_missing_clip_blocks_quick_deploy(self):
        (self.assets / "motions/curl.glb").unlink()
        with self.assertRaises(FileNotFoundError):
            deploy.fingerprint(self.root, self.assets)

    def test_stale_build_never_reaches_publisher(self):
        self.write(self.root / "dist/.viewer-deploy.sha256", "stale")
        with patch("subprocess.run") as run, self.assertRaisesRegex(SystemExit, "make deploy-homelab"):
            deploy.publish(self.root, "/example/deploy", "https://viewer.example", quick=True)
        run.assert_not_called()

    def test_quick_deploy_rebuilds_viewer_then_detects_stale_hosted_clip(self):
        viewer = self.root / "viewer"
        site = viewer / "dist"
        (viewer / "node_modules").mkdir()
        self.write(self.root / "dist/.viewer-deploy.sha256", deploy.fingerprint(self.root, self.assets))
        self.write(site / "index.html", "new viewer")
        shutil.copytree(self.assets, site / "assets")
        responses = [io.BytesIO((site / name).read_bytes())
                     for name in ("index.html", "assets/motions/manifest.json")]
        responses.append(io.BytesIO(b"old clip"))
        with patch("subprocess.run") as run, patch.object(deploy, "urlopen", side_effect=responses):
            with self.assertRaisesRegex(SystemExit, "curl.glb differs"):
                deploy.publish(self.root, "/example/deploy", "https://viewer.example", quick=True)
        self.assertEqual(run.call_args_list, [
            call(["make", "validate"], cwd=self.root, check=True),
            call(["npm", "run", "build"], cwd=viewer, check=True),
            call(["/example/deploy", str(site)], cwd=self.root, check=True),
        ])
