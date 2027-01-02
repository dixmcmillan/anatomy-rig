"""Compare the contact measurements of two audit runs.

    python3 docs/figure-sculpt/compare.py <before dist/audit> <after dist/audit>

Each folder comes from `node scripts/audit/run.mjs` on one build. Every clip
records the worst reading of each contact it measures. This prints, per kind
of contact, how far those readings moved between the two builds, each reading
that moved more than 0.5, then any flag that appeared, cleared or changed.
"""
import collections
import csv
import json
import sys
from pathlib import Path

before, after = (Path(p) for p in sys.argv[1:3])
AGGREGATES = {"summary.json", "drift.json", "support-intent.json"}
moved = collections.defaultdict(list)
unmatched = 0
for path in sorted(before.glob("*.json")):
    if path.name in AGGREGATES:
        continue
    a, b = json.loads(path.read_text()), json.loads((after / path.name).read_text())
    for key in sorted(set(a["peaks"]) | set(b["peaks"])):
        pa, pb = a["peaks"].get(key), b["peaks"].get(key)
        if pa is None or pb is None:
            unmatched += 1
            continue
        # A floor reading far from the floor is a body part in the air.
        if pa["kind"] == "floor" and min(abs(pa["value"]), abs(pb["value"])) > 30:
            continue
        moved[pa["kind"]].append((abs(pb["value"] - pa["value"]), a["id"], key, pa["value"], pb["value"]))

print(f"{'contact':15s} {'readings':>8s} {'median':>8s} {'largest':>8s} {'>0.5':>6s} {'>1':>5s} {'>2':>5s}  largest change")
for kind, rows in sorted(moved.items()):
    rows.sort(reverse=True)
    sizes = [row[0] for row in rows]
    over = lambda limit: sum(1 for size in sizes if size > limit)
    _, clip, key, was, now = rows[0]
    print(f"{kind:15s} {len(rows):8d} {sizes[len(sizes) // 2]:8.3f} {sizes[0]:8.3f} {over(0.5):6d} {over(1):5d} {over(2):5d}  {clip} {key}: {was:.2f} -> {now:.2f}")
print("readings present in only one build:", unmatched)
print("readings that moved more than 0.5 (velocity is in mm/s and is left out):")
for kind, rows in sorted(moved.items()):
    for size, clip, key, was, now in rows:
        if size > 0.5 and kind != "velocity":
            print(f"  {clip} {key}: {was:.2f} -> {now:.2f}")


def flags(folder: Path) -> dict:
    with open(folder / "flags.csv", newline="") as handle:
        return {(r["motion"], r["class"], r["contact"]): f'{r["observed"]} {r["unit"]}' for r in csv.DictReader(handle)}


fa, fb = flags(before), flags(after)
print(f"flags: {len(fa)} before, {len(fb)} after")
for key in sorted(set(fa) | set(fb)):
    if key not in fa:
        print("  new    ", *key, fb[key])
    elif key not in fb:
        print("  cleared", *key, fa[key])
    elif fa[key] != fb[key]:
        print("  changed", *key, fa[key], "->", fb[key])
