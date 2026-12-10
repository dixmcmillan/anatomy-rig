#!/usr/bin/env python3
"""Validate schemas/rig-schema.json and all motions/*.json against anatomical ROM limits."""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RIG_SCHEMA_PATH = ROOT / "schemas" / "rig-schema.json"
MOTIONS_DIR = ROOT / "motions"


def _is_number(val: object) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(val)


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
    macro_dofs = rig.get("macro_dofs", {})
    ik_dofs = rig.get("ik_dofs", {})

    for dof_name, spec in dofs.items():
        if spec.get("bone") not in bone_names:
            errors.append(f"DOF '{dof_name}' references unknown bone '{spec.get('bone')}'")
        if spec.get("world_axis") not in ("X", "Y", "Z"):
            errors.append(f"DOF '{dof_name}' has invalid world_axis '{spec.get('world_axis')}'")
        if spec.get("sign") not in (-1, 1):
            errors.append(f"DOF '{dof_name}' has invalid sign '{spec.get('sign')}'")
        min_deg = spec.get("min_deg", 0)
        max_deg = spec.get("max_deg", 0)
        if not _is_number(min_deg) or not _is_number(max_deg) or min_deg > max_deg:
            errors.append(f"DOF '{dof_name}' has invalid ROM [{min_deg}, {max_deg}]")

    for macro_name, spec in macro_dofs.items():
        if macro_name in dofs:
            errors.append(f"Macro DOF '{macro_name}' collides with micro DOF")
        if macro_name in ik_dofs:
            errors.append(f"Macro DOF '{macro_name}' collides with IK DOF")
        min_deg = spec.get("min_deg")
        max_deg = spec.get("max_deg")
        if not _is_number(min_deg) or not _is_number(max_deg) or min_deg > max_deg:
            errors.append(f"Macro DOF '{macro_name}' has invalid ROM [{min_deg}, {max_deg}]")
            continue
        targets = spec.get("targets")
        if not isinstance(targets, list) or len(targets) == 0:
            errors.append(f"Macro DOF '{macro_name}' must have a non-empty 'targets' list")
            continue
        for idx, tgt in enumerate(targets):
            tdof = tgt.get("dof")
            ratio = tgt.get("ratio")
            if tdof not in dofs:
                errors.append(f"Macro DOF '{macro_name}' target[{idx}] references unknown micro DOF '{tdof}'")
                continue
            if not _is_number(ratio):
                errors.append(f"Macro DOF '{macro_name}' target '{tdof}' has non-numeric ratio '{ratio}'")
                continue
            p0 = float(min_deg) * float(ratio)
            p1 = float(max_deg) * float(ratio)
            scaled_lo, scaled_hi = min(p0, p1), max(p0, p1)
            t_spec = dofs[tdof]
            t_min = float(t_spec.get("min_deg", 0))
            t_max = float(t_spec.get("max_deg", 0))
            if scaled_lo < t_min - 1e-6 or scaled_hi > t_max + 1e-6:
                errors.append(
                    f"Macro DOF '{macro_name}' target '{tdof}' scaled range [{scaled_lo:.4f}, {scaled_hi:.4f}] "
                    f"exceeds micro DOF ROM [{t_min}, {t_max}]"
                )

    for ik_name, spec in ik_dofs.items():
        if ik_name in dofs:
            errors.append(f"IK DOF '{ik_name}' collides with micro DOF")
        if ik_name in macro_dofs:
            errors.append(f"IK DOF '{ik_name}' collides with macro DOF")
        if spec.get("side") not in ("L", "R"):
            errors.append(f"IK DOF '{ik_name}' has invalid side '{spec.get('side')}'")
        min_deg = spec.get("min_deg")
        max_deg = spec.get("max_deg")
        if not _is_number(min_deg) or not _is_number(max_deg) or min_deg > max_deg:
            errors.append(f"IK DOF '{ik_name}' has invalid ROM [{min_deg}, {max_deg}]")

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
        group = m.get("group")
        if not isinstance(group, str) or not group.strip():
            errors.append(f"Muscle zone '{mid}' missing non-empty 'group'")

    valid_rhythm_dofs = set(dofs.keys()) | set(macro_dofs.keys())
    for rhythm in rig.get("coupled_rhythms", []):
        for drv in rhythm.get("drivers", []):
            if drv not in valid_rhythm_dofs:
                errors.append(f"Coupled rhythm '{rhythm.get('name')}' references unknown driver '{drv}'")
        for tgt in rhythm.get("targets", []):
            if tgt.get("dof") not in valid_rhythm_dofs:
                errors.append(f"Coupled rhythm '{rhythm.get('name')}' references unknown target '{tgt.get('dof')}'")

    return errors


VALID_GROUND_CONTACTS = {"none", "both_feet", "left_foot", "right_foot", "floor", "hands_and_feet"}
VALID_CATEGORIES = {"strength", "cars", "pails_rails", "mobility", "locomotion", "articulation"}
VALID_DIFFICULTIES = {"foundational", "intermediate", "advanced"}
VALID_PROPS = {"none", "barbell", "trx"}


def validate_motion(path: Path, rig: dict) -> list[str]:
    errors: list[str] = []
    try:
        motion = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"{path.name}: invalid JSON ({exc})"]

    dofs_spec = rig.get("dofs", {})
    macro_dofs_spec = rig.get("macro_dofs", {})
    ik_dofs_spec = rig.get("ik_dofs", {})
    all_dof_specs = {**dofs_spec, **macro_dofs_spec, **ik_dofs_spec}
    muscle_ids = {m["id"] for m in rig.get("muscle_zones", [])}

    for field in ("id", "name", "fps", "duration_s", "keyframes"):
        if field not in motion:
            errors.append(f"{path.name}: missing required field '{field}'")

    gc = motion.get("ground_contact")
    if gc is not None and gc not in VALID_GROUND_CONTACTS:
        errors.append(f"{path.name}: invalid ground_contact '{gc}'")
    cat = motion.get("category")
    if cat is not None and cat not in VALID_CATEGORIES:
        errors.append(f"{path.name}: invalid category '{cat}'")
    diff = motion.get("difficulty")
    if diff is not None and diff not in VALID_DIFFICULTIES:
        errors.append(f"{path.name}: invalid difficulty '{diff}'")
    prop = motion.get("prop")
    if prop is not None and prop not in VALID_PROPS:
        errors.append(f"{path.name}: invalid prop '{prop}'")
    for list_field in ("equipment", "focus", "tags"):
        val = motion.get(list_field)
        if val is not None and (not isinstance(val, list) or not all(isinstance(x, str) and x.strip() for x in val)):
            errors.append(f"{path.name}: '{list_field}' must be a list of non-empty strings")

    duration = motion.get("duration_s", 0)
    if not _is_number(duration) or duration <= 0:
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
        if not _is_number(t) or t < 0 or (_is_number(duration) and t > duration + 1e-6):
            errors.append(f"{path.name} keyframe[{idx}]: t={t} out of [0, {duration}]")
        elif t <= prev_t:
            errors.append(f"{path.name} keyframe[{idx}]: t={t} must strictly increase (prev={prev_t})")
        prev_t = t if _is_number(t) else prev_t

        kf_dofs = kf.get("dofs", {})
        micro: dict[str, float] = {}

        for dof_name, deg in kf_dofs.items():
            if dof_name not in all_dof_specs:
                errors.append(f"{path.name} keyframe[{idx}]: unknown DOF '{dof_name}'")
                continue
            if not _is_number(deg):
                errors.append(f"{path.name} keyframe[{idx}]: DOF '{dof_name}' value '{deg}' is not numeric")
                continue
            spec = all_dof_specs[dof_name]
            if deg < spec["min_deg"] or deg > spec["max_deg"]:
                errors.append(
                    f"{path.name} keyframe[{idx}]: DOF '{dof_name}'={deg}° outside ROM "
                    f"[{spec['min_deg']}°, {spec['max_deg']}°]"
                )
            if dof_name in macro_dofs_spec:
                for tgt in macro_dofs_spec[dof_name].get("targets", []):
                    tdof = tgt["dof"]
                    micro[tdof] = micro.get(tdof, 0.0) + float(deg) * float(tgt["ratio"])

        for dof_name, deg in kf_dofs.items():
            if dof_name in dofs_spec and _is_number(deg):
                micro[dof_name] = float(deg)

        for tdof, mval in micro.items():
            spec = dofs_spec[tdof]
            if mval < spec["min_deg"] - 0.5 or mval > spec["max_deg"] + 0.5:
                errors.append(
                    f"{path.name} keyframe[{idx}]: expanded micro DOF '{tdof}'={mval:.2f}° outside ROM "
                    f"[{spec['min_deg']}°, {spec['max_deg']}°] (±0.5°)"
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
        f"OK: rig-schema.json ({len(rig['bones'])} bones, {len(rig['dofs'])} micro DOFs, "
        f"{len(rig.get('macro_dofs', {}))} macro DOFs, {len(rig.get('ik_dofs', {}))} IK DOFs, "
        f"{len(rig['muscle_zones'])} muscle zones) + {len(motion_files)} motion file(s) valid."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
