#!/usr/bin/env python3
"""Join the original cue review to a source tree. Write one CSV row per ID.

Run from a clone with the original revision available. Verdicts and keyframe
times always refer to the old review. A changed phase needs a fresh reading.
"""
import argparse
import csv
import io
import json
import re
import subprocess
import sys
import tarfile
from collections import Counter, defaultdict
from pathlib import Path

if __package__:
    from .manifest_utils import build_runtime_manifest_entry
    from .validate import ROOT, TIMING_WARNING_TYPES, timing_warnings
else:
    from manifest_utils import build_runtime_manifest_entry
    from validate import ROOT, TIMING_WARNING_TYPES, timing_warnings

BASE = "5def1119cee42c0dd06fedb13c623ad5471961c0"
REPORT = ROOT / "docs/research/cue-timing.md"
# Keep the original family numbers. Two new groups have no close equivalent.
ADDITIONS = {
    1: ["bulgarian-split-squat-one-dumbbell", "bulgarian-split-squat-two-dumbbells", "hip-hinge-reverse-lunge",
        "hip-led-squat"],
    3: ["kettlebell-windmill-to-block", "kickstand-ball-squeeze-hinge", "kickstand-dumbbell-hinge",
        "wall-ball-slider-hinge", "wall-reach-hip-hinge"],
    4: ["half-kneeling-anti-rotation-cable-row", "half-kneeling-landmine-press", "incline-barbell-bench-press",
        "incline-dumbbell-bench-press"],
    5: ["seated-dumbbell-shoulder-press"],
    12: ["kneeling-dowel-shoulder-stretch"],
    15: ["a-skip", "cane-assisted-walking", "forward-sled-drag"],
    17: ["side-lying-ankle-and-neck-slider", "six-position-median-nerve-glide",
         "supported-supine-ankle-pump-bent-knee", "supported-supine-ankle-pump-straight-leg",
         "supported-supine-common-fibular-glide"],
    20: ["seated-long-axis-hip-traction-with-ankle-pumps"],
    23: ["lateral-bound-to-single-leg-stick"],
    24: ["30-second-chair-stand", "four-stage-balance-test", "timed-up-and-go"],
    25: ["abdominal-excursion", "lateral-rib-expansion", "follow-a-moving-target", "keep-looking-at-a-fixed-target"],
}


def review():
    rows = {}
    family = None
    for line in REPORT.read_text().splitlines():
        if heading := re.match(r"### (\d+)\. ", line):
            family = int(heading[1])
        if family and line.startswith("| ["):
            _, name, verdict, starts, muscles, lost, *_ = map(str.strip, line.split("|"))
            slug = name[1:name.index("]")]
            if slug in rows:
                raise ValueError(f"Duplicate review for {slug}")
            rows[slug] = (family, verdict, starts, muscles, lost)
    return rows


def sources(ref):
    if not ref:
        return {p.stem: json.loads(p.read_bytes()) for p in (ROOT / "motions").glob("*.json")}
    archive = subprocess.check_output(["git", "archive", "--", ref, "motions"], cwd=ROOT)
    with tarfile.open(fileobj=io.BytesIO(archive)) as tree:
        return {Path(f.name).stem: json.load(tree.extractfile(f)) for f in tree
                if f.isfile() and f.name.endswith(".json")}


def phases(doc):
    entry = build_runtime_manifest_entry(doc)
    return entry["duration_s"], entry["fps"], entry["loop"], entry["phases"]


def change(old, new):
    if old is None:
        return "added"
    if new is None:
        return "removed"
    if old == new:
        return "same"
    return "other" if phases(old) == phases(new) else "phases"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", help="Git revision to inspect (default: working tree)")
    parser.add_argument("--families", action="store_true", help="group current IDs by review family")
    args = parser.parse_args()
    original, current, rows = sources(BASE), sources(args.ref), review()
    if rows.keys() != original.keys():
        raise ValueError(f"Review and original sources disagree: {rows.keys() ^ original.keys()}")
    additions = {slug: n for n, ids in ADDITIONS.items() for slug in ids}
    writer = csv.writer(sys.stdout)
    families = defaultdict(Counter)
    if not args.families:
        writer.writerow(["id", "family", "change", "old_verdict", "old_starts_s", "old_highlights_late",
                         "old_final_lost", *TIMING_WARNING_TYPES])
    changes, warnings, affected = Counter(), Counter(), Counter()
    carried = Counter()
    for slug in sorted(original.keys() | current.keys()):
        doc = current.get(slug)
        if doc and doc["id"] != slug:
            raise ValueError(f"Unexpected ID in {slug}.json")
        delta = change(original.get(slug), doc)
        changes[delta] += 1
        family, verdict, starts, highlights, lost = rows.get(slug, (additions.get(slug, 0), "", "", "", ""))
        if starts:
            times = {k["t"] for k in original[slug]["keyframes"]}
            if any(float(t) not in times for t in starts.split(",")):
                raise ValueError(f"Review times do not match the original {slug}")
        same_phases = bool(starts) and delta in ("same", "other")
        if same_phases:
            carried[verdict] += 1
            carried["starts"] += len(starts.split(","))
            carried["highlights"] += highlights == "Yes"
        counts = Counter(kind for kind, _ in timing_warnings(doc)) if doc else Counter()
        warnings.update(counts)
        affected.update(counts.keys())
        affected["any"] += bool(counts)
        moving = counts["moving_hold"] + counts["moving_setup"]
        affected["moving"] += bool(moving)
        if not args.families:
            writer.writerow([slug, family, delta, verdict, starts, highlights, lost,
                             *(counts[k] for k in TIMING_WARNING_TYPES)])
        elif doc:
            group = families[family]
            group["motions"] += 1
            if same_phases:
                group["old_late_same_phases"] += 1
                group["old_highlights_same_phases"] += highlights == "Yes"
            group["moving_warnings"] += moving
            group["lost"] += bool(counts["lost_final_text"])
            group["long"] += bool(counts["long_cue"])
            group["warned"] += bool(counts)
            group["warnings"] += sum(counts.values())
    if args.families:
        fields = ["motions", "old_late_same_phases", "old_highlights_same_phases", "moving_warnings",
                  "lost", "long", "warned", "warnings"]
        writer.writerow(["family", *fields])
        for family, group in sorted(families.items()):
            writer.writerow([family, *(group[k] for k in fields)])
    print(f"{len(original)} -> {len(current)} motions, {dict(changes)}", file=sys.stderr)
    print(f"Original findings with unchanged phases: {dict(carried)}", file=sys.stderr)
    for kind in TIMING_WARNING_TYPES:
        print(f"{kind}: {warnings[kind]} in {affected[kind]} motions", file=sys.stderr)
    print(f"Moving hold or setup: {affected['moving']} motions", file=sys.stderr)
    print(f"Total: {sum(warnings.values())} in {affected['any']} motions", file=sys.stderr)


if __name__ == "__main__":
    main()
