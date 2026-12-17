"""SQLite review store and optional private WSGI endpoint for the standalone viewer."""

import json
import os
import re
import sqlite3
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
    require(isinstance(anchor, dict) and anchor.keys() <= {"time", "phase", "preset", "position", "target"})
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


def update(db, data, motions=ROOT / "motions"):
    require(isinstance(data, dict))
    action = data.get("action")
    if action == "ready":
        ids = data.get("ids")
        require(isinstance(ids, list) and ids and all(type(i) is int and 0 < i < 2**63 for i in ids))
        mark_ready(db, ids)
        return
    motion = data.get("motion")
    require(isinstance(motion, str) and re.fullmatch(r"[a-z0-9-]+", motion))
    require((motions / f"{motion}.json").is_file(), "Unknown movement")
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


def snapshot(directory, data=None, motions=ROOT / "motions"):
    """Apply one change and read both lists from the same transaction."""
    with closing(connect(directory)) as db, db:
        db.execute("BEGIN")
        if data is not None:
            update(db, data, motions)
        return {"comments": comments(db), "reviewed": [r[0] for r in db.execute("SELECT motion FROM reviewed")]}


def application(environ, start_response):
    """Serve only behind an authenticated HTTPS proxy that preserves Host and Origin."""
    def respond(status, body):
        start_response(status, [("Content-Type", "application/json"), ("Cache-Control", "no-store")])
        return [json.dumps(body).encode()]

    if environ["PATH_INFO"] != "/api/reviews":
        return respond("404 Not Found", {})
    origin = os.environ["REVIEW_ORIGIN"]
    if (environ.get("HTTP_X_MOVEMENT_REVIEW") != "1"
            or "https://" + environ.get("HTTP_HOST", "") != origin
            or environ.get("HTTP_ORIGIN", origin) != origin):
        return respond("403 Forbidden", {})
    method = environ["REQUEST_METHOD"]
    if method not in ("GET", "POST"):
        return respond("405 Method Not Allowed", {})
    try:
        data = None
        if method == "POST":
            if environ.get("CONTENT_TYPE", "").split(";")[0] != "application/json":
                return respond("415 Unsupported Media Type", {})
            size = int(environ.get("CONTENT_LENGTH") or 0)
            if not 0 < size <= 32768:
                return respond("413 Payload Too Large", {})
            data = json.loads(environ["wsgi.input"].read(size))
            require(isinstance(data, dict))
        result = snapshot(Path(os.environ["REVIEW_STATE"]), data, Path(os.environ["REVIEW_MOTIONS"]))
        return respond("200 OK", result)
    except (ValueError, RecursionError):
        return respond("400 Bad Request", {})
    except sqlite3.Error:
        return respond("503 Service Unavailable", {})
