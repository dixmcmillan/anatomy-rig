#!/usr/bin/env python3
"""Validate schemas/rig-schema.json and all motions/*.json against anatomical ROM limits."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RIG_SCHEMA_PATH = ROOT / "schemas" / "rig-schema.json"
MOTIONS_DIR = ROOT / "motions"


def validate_rig_schema(rig: dict) -> list[str]:
    errors: list[str] = []
    bones = rig.get("bones", [])
    bone_names = set()
    for b in bones:
        name = b.get("name")
        if not name:
            errors.append("Rig schema bone missing 'name'")
            continue
        if name in bone_names:
            errors.append(f"Duplicate bone name: {name}")
        bone_names.add(name)
        parent = b.get("parent")
        if parent is not None and parent not in bone_names:
            errors.append(f"Bone '{name}' references unknown or later-declared parent '{parent}'")

    dofs = rig.get("dofs", {})
    for dof_name, spec in dofs.items():
        if spec.get("bone") not in bone_names:
            errors.append(f"DOF '{dof_name}' references unknown bone '{spec.get('bone')}'")
        if spec.get("world_axis") not in ("X", "Y", "Z"):
            errors.append(f"DOF '{dof_name}' has invalid world_axis '{spec.get('world_axis')}'")
        if spec.get("sign") not in (-1, 1):
            errors.append(f"DOF '{dof_name}' has invalid sign '{spec.get('sign')}'")
        if spec.get("min_deg", 0) > spec.get("max_deg", 0):
            errors.append(f"DOF '{dof_name}' min_deg > max_deg")

    muscle_ids = set()
    for m in rig.get("muscle_zones", []):
        mid = m.get("id")
        if not mid:
            errors.append("Muscle zone missing 'id'")
            continue
        if mid in muscle_ids:
            errors.append(f"Duplicate muscle zone id: {mid}")
        muscle_ids.add(mid)
        if m.get("bone") not in bone_names:
            errors.append(f"Muscle zone '{mid}' references unknown bone '{m.get('bone')}'")

    for rhythm in rig.get("coupled_rhythms", []):
        for drv in rhythm.get("drivers", []):
            if drv not in dofs:
                errors.append(f"Coupled rhythm '{rhythm.get('name')}' references unknown driver '{drv}'")
        for tgt in rhythm.get("targets", []):
            if tgt.get("dof") not in dofs:
                errors.append(f"Coupled rhythm '{rhythm.get('name')}' references unknown target '{tgt.get('dof')}'")

    return errors


def validate_motion(path: Path, rig: dict) -> list[str]:
    errors: list[str] = []
    try:
        motion = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"{path.name}: invalid JSON ({exc})"]

    dofs_spec = rig["dofs"]
    muscle_ids = {m["id"] for m in rig["muscle_zones"]}

    for field in ("id", "name", "fps", "duration_s", "keyframes"):
        if field not in motion:
            errors.append(f"{path.name}: missing required field '{field}'")

    duration = motion.get("duration_s", 0)
    if not isinstance(duration, (int, float)) or duration <= 0:
        errors.append(f"{path.name}: duration_s must be > 0")

    def check_muscles(block: dict | None, ctx: str) -> None:
        if not block:
            return
        for tier in ("primary", "secondary"):
            for mid in block.get(tier, []):
                if mid not in muscle_ids:
                    errors.append(f"{path.name} ({ctx}): unknown muscle zone '{mid}'")

    check_muscles(motion.get("muscles"), "muscles")

    keyframes = motion.get("keyframes", [])
    if len(keyframes) < 2:
        errors.append(f"{path.name}: must have at least 2 keyframes")

    prev_t = -1.0
    for idx, kf in enumerate(keyframes):
        t = kf.get("t")
        if not isinstance(t, (int, float)) or t < 0 or t > duration + 1e-6:
            errors.append(f"{path.name} keyframe[{idx}]: t={t} out of [0, {duration}]")
        elif t <= prev_t:
            errors.append(f"{path.name} keyframe[{idx}]: t={t} must strictly increase (prev={prev_t})")
        prev_t = t if isinstance(t, (int, float)) else prev_t

        for dof_name, deg in kf.get("dofs", {}).items():
            if dof_name not in dofs_spec:
                errors.append(f"{path.name} keyframe[{idx}]: unknown DOF '{dof_name}'")
                continue
            spec = dofs_spec[dof_name]
            if deg < spec["min_deg"] or deg > spec["max_deg"]:
                errors.append(
                    f"{path.name} keyframe[{idx}]: DOF '{dof_name}'={deg}° outside ROM "
                    f"[{spec['min_deg']}°, {spec['max_deg']}°]"
                )

        check_muscles(kf.get("active_muscles"), f"keyframe[{idx}].active_muscles")

    return errors


def main() -> int:
    rig = json.loads(RIG_SCHEMA_PATH.read_text(encoding="utf-8"))
    errors = validate_rig_schema(rig)

    motion_files = sorted(MOTIONS_DIR.glob("*.json"))
    for mf in motion_files:
        errors.extend(validate_motion(mf, rig))

    if errors:
        print("VALIDATION FAILED:")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(
        f"OK: rig-schema.json ({len(rig['bones'])} bones, {len(rig['dofs'])} DOFs, "
        f"{len(rig['muscle_zones'])} muscle zones) + {len(motion_files)} motion file(s) valid."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
