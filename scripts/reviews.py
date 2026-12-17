"""Read or update the configured movement review queue for this clone."""

import argparse
import json
import subprocess
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

if __package__:
    from . import review_api
else:
    import review_api

ROOT = Path(__file__).resolve().parents[1]


def shared_origin():
    """Keep the local queue as the default, never as a fallback for failed shared requests."""
    flag = subprocess.run(["git", "config", "--local", "--bool", "--get", "anatomyRig.sharedReviews"],
                          cwd=ROOT, capture_output=True, text=True)
    if flag.returncode == 1 or flag.stdout.strip() == "false":
        return None
    flag.check_returncode()
    url = subprocess.check_output(["git", "config", "--local", "--get", "anatomyRig.viewerUrl"],
                                  cwd=ROOT, text=True).strip().rstrip("/")
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username is not None
            or parsed.path or parsed.query or parsed.fragment):
        raise ValueError("Set anatomyRig.viewerUrl to the private viewer HTTPS origin")
    return url


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("Review endpoint redirected. Check anatomyRig.viewerUrl")


def remote_snapshot(origin, data=None):
    request = Request(origin + "/api/reviews", data=None if data is None else json.dumps(data, ensure_ascii=False).encode(),
                      headers={"X-Movement-Review": "1", "Content-Type": "application/json"})
    with build_opener(NoRedirect).open(request, timeout=15) as response:
        result = json.load(response)
    if not isinstance(result, dict) or not all(isinstance(result.get(k), list) for k in ("comments", "reviewed")):
        raise ValueError("Invalid review response")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--local", action="store_true", help="Use the original clone-local queue")
    commands = parser.add_subparsers(dest="command", required=True)
    listing = commands.add_parser("list", help="Print comments as JSON, high priority first")
    listing.add_argument("--status", choices=["open", "verify", "resolved", "all"], default="open")
    commands.add_parser("ready", help="Send fixes back for verification").add_argument("ids", nargs="+", type=int)
    commands.add_parser("viewer", help="Read a viewer request from stdin and return the current queue")
    args = parser.parse_args()
    data = None
    if args.command == "viewer":
        data = json.load(sys.stdin)
    elif args.command == "ready":
        data = {"action": "ready", "ids": args.ids}

    origin = None if args.local else shared_origin()
    if origin:
        result = remote_snapshot(origin, data)
    else:
        common = subprocess.check_output(
            ["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], cwd=ROOT, text=True
        ).strip()
        result = review_api.snapshot(Path(common), data)
    if args.command == "ready":
        print("Ready to verify:", *args.ids)
    elif args.command == "list":
        print(json.dumps([note for note in result["comments"]
                          if args.status == "all" or note["status"] == args.status], indent=2))
    else:
        print(json.dumps(result))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, URLError, TimeoutError, subprocess.CalledProcessError) as exc:
        sys.exit(f"Review request failed: {exc}")
