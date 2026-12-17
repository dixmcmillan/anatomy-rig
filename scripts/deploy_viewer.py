"""Build the working tree, hand its static viewer to a local program, then verify it."""

import argparse
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
REBUILD = "Missing or stale motion assets. Run make deploy-homelab first."


def setting(key):
    result = subprocess.run(["git", "config", "--local", "--get", f"anatomyRig.{key}"],
                            cwd=ROOT, capture_output=True, text=True)
    if result.returncode or not result.stdout.strip():
        sys.exit(f"Set anatomyRig.{key} in this clone. See docs/publishing.md.")
    return result.stdout.strip()


def inputs(root: Path):
    """Cover Blender inputs, including new and uncommitted motions."""
    paths = [root / "Makefile"]
    for pattern in ("motions/*.json", "schemas/*.json", "rig/*.py", "rig/*.gz",
                    "scripts/build_rig.py", "scripts/compile_motion.py", "scripts/manifest_utils.py"):
        paths.extend(sorted(root.glob(pattern)))
    digest = hashlib.sha256()
    for path in paths:
        digest.update(path.relative_to(root).as_posix().encode())
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def fingerprint(root: Path, assets: Path):
    """Match a full build to its sources and the exact runtime files Vite copies."""
    digest = hashlib.sha256(inputs(root).encode())
    files = ["base-figure.glb", "muscle-mask.png", "rig-schema.json", "motions/manifest.json"]
    for motion in sorted((root / "motions").glob("*.json")):
        files.extend([f"motions/{motion.stem}.glb", f"motions-source/{motion.name}"])
    for name in files:
        digest.update(hashlib.sha256((assets / name).read_bytes()).digest())
    return digest.hexdigest()


def verify(site: Path, url: str):
    manifest = "assets/motions/manifest.json"
    first = json.loads((site / manifest).read_text())["motions"][0]
    for name in ("index.html", manifest, f"assets/{first['glb']}"):
        route = "" if name == "index.html" else name
        with urlopen(f"{url}/{route}", timeout=30) as response:
            if response.read() != (site / name).read_bytes():
                sys.exit(f"Published {name} differs from the local build. Check the active release.")


def publish(root: Path, program: str, url: str, quick: bool):
    viewer = root / "viewer"
    site = viewer / "dist"
    stamp = root / "dist/.viewer-deploy.sha256"
    before = inputs(root)
    if quick:
        try:
            expected = stamp.read_text()
            if expected != fingerprint(root, viewer / "public/assets"):
                sys.exit(REBUILD)
        except FileNotFoundError:
            sys.exit(REBUILD)

    if not (viewer / "node_modules").is_dir():
        subprocess.run(["npm", "ci"], cwd=viewer, check=True)
    if quick:
        subprocess.run(["make", "validate"], cwd=root, check=True)
        subprocess.run(["npm", "run", "build"], cwd=viewer, check=True)
    else:
        subprocess.run(["make", "viewer-build"], cwd=root, check=True)

    built = fingerprint(root, site / "assets")
    if inputs(root) != before or (quick and built != expected):
        sys.exit("Assets changed during the build. Run make deploy-homelab again.")
    stamp.write_text(built)
    subprocess.run([program, str(site)], cwd=root, check=True)
    verify(site, url)
    print(f"Verified viewer, manifest and first motion at {url}/")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--quick", action="store_true")
    args = parser.parse_args()
    program = setting("deployProgram")
    url = setting("viewerUrl").rstrip("/")
    if not Path(program).is_absolute() or not Path(program).is_file() or not os.access(program, os.X_OK):
        sys.exit("Set anatomyRig.deployProgram to an absolute executable path.")
    parsed = urlparse(url)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username is not None
            or parsed.path or parsed.params or parsed.query or parsed.fragment):
        sys.exit("Set anatomyRig.viewerUrl to the HTTPS root of the deployed viewer.")
    from reviews import remote_snapshot, shared_origin

    try:
        shared = shared_origin()
        os.environ["VITE_SHARED_REVIEWS"] = "1" if shared else "0"
        publish(ROOT, program, url, args.quick)
        if shared:
            remote_snapshot(shared)
            print("Verified shared reviews")
    except subprocess.CalledProcessError as error:
        sys.exit(error.returncode)
    except (OSError, ValueError) as error:
        sys.exit(str(error))
