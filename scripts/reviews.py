"""Local movement reviews shared by the viewer and agents in this Git clone."""

import argparse
import json
import re
import sqlite3
import subprocess
import sys
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def connect(directory):
    db = sqlite3.connect(directory / "movement-reviews.sqlite3")
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE IF NOT EXISTS reviewed (motion TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY,
            motion TEXT NOT NULL,
            text TEXT NOT NULL,
            priority TEXT NOT NULL,
            anchor TEXT,
            status TEXT NOT NULL DEFAULT 'open'
        );
    """)
    return db


def comments(db, status=None):
    rows = db.execute("""
        SELECT * FROM comments WHERE ? IS NULL OR status = ?
        ORDER BY priority = 'high' DESC, id
    """, (status, status))
    return [dict(row, anchor=json.loads(row["anchor"]) if row["anchor"] else None) for row in rows]


def require(condition, message="Invalid review data"):
    if not condition:
        raise ValueError(message)


def valid_number(value):
    return type(value) in (int, float) and -10000 < value < 10000


def validate_anchor(anchor):
    if anchor is None:
        return
    require(isinstance(anchor, dict))
    require(valid_number(anchor.get("time")) and anchor["time"] >= 0)
    require(isinstance(anchor.get("phase"), str) and len(anchor["phase"]) <= 500)
    require(anchor.get("preset") in (None, "three_quarter", "front", "back", "side_right", "side_left", "top"))
    for key in ("position", "target"):
        point = anchor.get(key)
        require(isinstance(point, list) and len(point) == 3 and all(map(valid_number, point)))
    require(anchor["position"] != anchor["target"])


def mark_ready(db, ids):
    """Agents can request verification only for comments that are still open."""
    for comment_id in ids:
        result = db.execute("UPDATE comments SET status = 'verify' WHERE id = ? AND status = 'open'", (comment_id,))
        require(result.rowcount, f"Comment {comment_id} is missing or no longer open")


def update(db, data):
    require(isinstance(data, dict))
    action = data.get("action")
    motion = data.get("motion")
    require(isinstance(motion, str) and re.fullmatch(r"[a-z0-9-]+", motion))
    require((ROOT / "motions" / f"{motion}.json").is_file(), "Unknown movement")
    priority = data.get("priority")
    if action in ("add", "priority"):
        require(priority in ("normal", "high"))
    if action == "add":
        text = data.get("text")
        require(isinstance(text, str) and 0 < len(text.strip()) <= 4000, "Enter a comment of up to 4000 characters")
        anchor = data.get("anchor")
        validate_anchor(anchor)
        db.execute("INSERT INTO comments(motion, text, priority, anchor) VALUES (?, ?, ?, ?)",
                   (motion, text.strip(), priority, json.dumps(anchor) if anchor else None))
    elif action == "reviewed":
        require(type(data.get("value")) is bool)
        if not data["value"]:
            db.execute("DELETE FROM reviewed WHERE motion = ?", (motion,))
            return
    else:
        comment_id = data.get("id")
        require(type(comment_id) is int and 0 < comment_id < 2**63)
        if action == "priority":
            result = db.execute("UPDATE comments SET priority = ? WHERE motion = ? AND id = ?",
                                (priority, motion, comment_id))
        elif action == "status":
            require(data.get("status") in ("open", "resolved"))
            result = db.execute("UPDATE comments SET status = ? WHERE motion = ? AND id = ?",
                                (data["status"], motion, comment_id))
        else:
            raise ValueError("Unknown review action")
        require(result.rowcount, "Comment not found")
        return
    # A demo with outstanding comments appears in Open or Verify until they are resolved.
    db.execute("INSERT OR IGNORE INTO reviewed VALUES (?)", (motion,))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    listing = commands.add_parser("list", help="Print comments as JSON, high priority first")
    listing.add_argument("--status", choices=["open", "verify", "resolved", "all"], default="open")
    commands.add_parser("ready", help="Send fixes back for verification").add_argument("ids", nargs="+", type=int)
    commands.add_parser("viewer", help="Read a viewer request from stdin and return the current queue")
    args = parser.parse_args()
    common = subprocess.check_output(
        ["git", "rev-parse", "--path-format=absolute", "--git-common-dir"], cwd=ROOT, text=True
    ).strip()
    with closing(connect(Path(common))) as db, db:
        if args.command == "ready":
            mark_ready(db, args.ids)
            print("Ready to verify:", *args.ids)
        elif args.command == "list":
            print(json.dumps(comments(db, None if args.status == "all" else args.status), indent=2))
        else:
            request = json.load(sys.stdin)
            if request is not None:
                update(db, request)
            print(json.dumps({"comments": comments(db), "reviewed": [r[0] for r in db.execute("SELECT motion FROM reviewed")]}))


if __name__ == "__main__":
    try:
        main()
    except ValueError as exc:
        sys.exit(str(exc))
