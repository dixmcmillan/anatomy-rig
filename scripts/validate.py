#!/usr/bin/env python3
"""Validate schemas/rig-schema.json and all motions/*.json against anatomical ROM limits."""

from __future__ import annotations

import argparse
import json
import math
import re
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
VALID_FLOOR_PINS = {"sit_bones", "foot_L", "foot_R", "heel_L", "heel_R", "shin_L", "shin_R", "hand_L", "hand_R"}
APPARATUS_ID_RE = re.compile(r"^[a-z0-9_-]+$")
VALID_APPARATUS_KINDS = {"bench", "box", "wall", "bar", "slant_board", "yoga_block", "pole", "stability_ball", "balance_dome", "balance_platform", "foam_roller"}
VALID_APPARATUS_KEYS = {"id", "kind", "position_m", "size_m", "yaw_deg", "slope_deg", "travel"}
VALID_ACCESSORY_KEYS = {"kind", "attach"}
VALID_ACCESSORY_ATTACH_BY_KIND: dict[str, set[str]] = {
    "dumbbell": {"hand_L", "hand_R", "both_hands"},
    "kettlebell": {"hand_L", "hand_R", "both_hands"},
    "yoga_block": {"hand_L", "hand_R", "both_hands", "between_hands", "between_knees"},
    "indian_club": {"hand_L", "hand_R", "both_hands"},
    "thigh_band": {"thighs"},
    "dowel": {"both_hands", "hand_L", "hand_R"},
    "stability_ball": {"between_hands", "between_knees"},
    "slider": {"foot_R", "foot_L", "both_feet", "heel_R", "heel_L", "both_heels"},
    "ankle_weight": {"ankle_R", "ankle_L"},
    "resistance_band": {
        "hand_R", "hand_L", "between_hands", "between_toes", "toe_R", "toe_L",
        "ankle_to_pole_R", "ankle_to_pole_L", "ankle_glide_to_pole_R", "ankle_glide_to_pole_L",
        "wrist_to_pole_R", "wrist_to_pole_L", "foot_over_shoulder_R", "foot_over_shoulder_L",
        "forefoot_to_pole_R", "forefoot_to_pole_L", "forefoot_to_hands_R", "forefoot_to_hands_L",
        "between_forefeet", "behind_shins",
        "proximal_thigh_to_pole_R", "proximal_thigh_to_pole_L",
    },
    "sandbag": {"hip_L", "hip_R", "pelvis"},
}
VALID_SURFACE_PIN_EFFECTORS = {
    "sit_bones",
    "foot_L", "foot_R",
    "heel_L", "heel_R",
    "shin_L", "shin_R",
    "hand_L", "hand_R",
    "elbow_L", "elbow_R",
}
VALID_SURFACE_PIN_CONTACTS = {"sole", "instep", "heel", "shin", "palm", "grip", "elbow", "sit"}
VALID_SURFACE_PIN_KEYS = {"effector", "surface", "contact", "offset_m", "weight"}
VALID_SELF_PIN_EFFECTORS = {"hand_L", "hand_R", "elbow_L", "elbow_R"}
VALID_SELF_PIN_TARGETS = {
    "hand_L", "hand_R",
    "forearm_L", "forearm_R",
    "foot_L", "foot_R",
    "ankle_L", "ankle_R",
    "shin_L", "shin_R",
    "knee_L", "knee_R",
    "thigh_L", "thigh_R",
    "hip_L", "hip_R",
    "chest", "occiput",
}
VALID_SELF_PIN_MODES = {"grab", "palm", "touch"}
VALID_SELF_PIN_KEYS = {"effector", "target", "mode", "offset_m", "weight"}
SAME_ARM_FORBIDDEN_TARGETS = {
    "L": {"hand_L", "forearm_L"},
    "R": {"hand_R", "forearm_R"},
}
VALID_CATEGORIES = {"strength", "cars", "pails_rails", "mobility", "locomotion", "articulation"}
VALID_DIFFICULTIES = {"foundational", "intermediate", "advanced"}
VALID_PROPS = {"none", "barbell", "trx"}
VALID_EASINGS = {"smooth", "linear", "ease_in", "ease_out"}
SLUG_RE = re.compile(r"^[a-z0-9-]+$")


def validate_motion_data(motion: object, rig: dict, label: str = "<stdin>") -> list[str]:
    if not isinstance(motion, dict):
        return [f"{label}: root JSON value must be an object"]

    errors: list[str] = []
    dofs_spec = rig.get("dofs", {})
    macro_dofs_spec = rig.get("macro_dofs", {})
    ik_dofs_spec = rig.get("ik_dofs", {})
    all_dof_specs = {**dofs_spec, **macro_dofs_spec, **ik_dofs_spec}
    muscle_ids = {m["id"] for m in rig.get("muscle_zones", [])}

    for field in ("id", "name", "fps", "duration_s", "keyframes"):
        if field not in motion:
            errors.append(f"{label}: missing required field '{field}'")

    mid = motion.get("id")
    if mid is not None and (not isinstance(mid, str) or not SLUG_RE.fullmatch(mid)):
        errors.append(f"{label}: 'id' must match ^[a-z0-9-]+$ (got {mid!r})")

    name_val = motion.get("name")
    if name_val is not None and (not isinstance(name_val, str) or not name_val.strip()):
        errors.append(f"{label}: 'name' must be a non-empty string")

    fps = motion.get("fps")
    if fps is not None and (not isinstance(fps, int) or isinstance(fps, bool) or fps < 12 or fps > 120):
        errors.append(f"{label}: 'fps' must be an integer between 12 and 120 (got {fps!r})")

    gc = motion.get("ground_contact")
    if gc is not None and gc not in VALID_GROUND_CONTACTS:
        errors.append(f"{label}: invalid ground_contact '{gc}'")
    cat = motion.get("category")
    if cat is not None and cat not in VALID_CATEGORIES:
        errors.append(f"{label}: invalid category '{cat}'")
    diff = motion.get("difficulty")
    if diff is not None and diff not in VALID_DIFFICULTIES:
        errors.append(f"{label}: invalid difficulty '{diff}'")
    prop = motion.get("prop")
    if prop is not None and prop not in VALID_PROPS:
        errors.append(f"{label}: invalid prop '{prop}'")
    for list_field in ("equipment", "focus", "tags"):
        val = motion.get(list_field)
        if val is not None and (not isinstance(val, list) or not all(isinstance(x, str) and x.strip() for x in val)):
            errors.append(f"{label}: '{list_field}' must be a list of non-empty strings")

    duration = motion.get("duration_s", 0)
    if not _is_number(duration) or duration <= 0:
        errors.append(f"{label}: duration_s must be > 0")

    def check_muscles(block: object, ctx: str) -> None:
        if block is None:
            return
        if not isinstance(block, dict):
            errors.append(f"{label} ({ctx}): muscle block must be an object")
            return
        for tier in ("primary", "secondary"):
            entries = block.get(tier, [])
            if not isinstance(entries, list):
                errors.append(f"{label} ({ctx}): '{tier}' must be a list")
                continue
            for m_id in entries:
                if not isinstance(m_id, str) or m_id not in muscle_ids:
                    errors.append(f"{label} ({ctx}): unknown muscle zone '{m_id}'")

    def check_floor_pins(val: object, ctx: str) -> None:
        if val is None:
            return
        if not isinstance(val, list):
            errors.append(f"{label} ({ctx}): floor_pins must be a list")
            return
        seen: set[str] = set()
        leg_by_side: dict[str, list[str]] = {"L": [], "R": []}
        for pin in val:
            if not isinstance(pin, str) or pin not in VALID_FLOOR_PINS:
                errors.append(f"{label} ({ctx}): unknown floor pin '{pin}'")
                continue
            if pin in seen:
                errors.append(f"{label} ({ctx}): duplicate floor pin '{pin}'")
                continue
            seen.add(pin)
            if pin in ("foot_L", "heel_L", "shin_L"):
                leg_by_side["L"].append(pin)
            elif pin in ("foot_R", "heel_R", "shin_R"):
                leg_by_side["R"].append(pin)
        for side in ("L", "R"):
            if len(leg_by_side[side]) > 1:
                errors.append(
                    f"{label} ({ctx}): conflicting {side} leg floor pins {leg_by_side[side]} "
                    f"(choose at most one of foot_{side}/heel_{side}/shin_{side})"
                )

    moving_surfaces: set[str] = set()

    def check_travel(track: object, ctx: str) -> None:
        if not isinstance(track, list) or len(track) < 2:
            errors.append(f"{ctx}: travel must have at least two keys")
            return
        prev = -1
        for idx, key in enumerate(track):
            where = f"{ctx}.travel[{idx}]"
            if not isinstance(key, dict) or key.keys() - {"t", "distance_m", "easing"}:
                errors.append(f"{where}: expected a key with t, distance_m and optional easing")
                continue
            t = key.get("t")
            if (not _is_number(t) or (idx == 0 and t != 0) or t <= prev
                    or (_is_number(duration) and t > duration)):
                errors.append(f"{where}: t must start at zero and increase through at most duration_s")
            else:
                prev = t
            if not _is_number(key.get("distance_m")):
                errors.append(f"{where}: distance_m must be a finite number")
            easing = key.get("easing", "smooth")
            if not isinstance(easing, str) or easing not in VALID_EASINGS:
                errors.append(f"{where}: invalid easing")

    def check_apparatus(val: object) -> set[str]:
        ids: set[str] = set()
        if val is None:
            return ids
        if not isinstance(val, list):
            errors.append(f"{label} (apparatus): apparatus must be a list")
            return ids
        for idx, item in enumerate(val):
            a_ctx = f"{label} (apparatus[{idx}])"
            if not isinstance(item, dict):
                errors.append(f"{a_ctx}: apparatus entry must be an object")
                continue
            extra_keys = set(item.keys()) - VALID_APPARATUS_KEYS
            if extra_keys:
                errors.append(f"{a_ctx}: unknown apparatus property {sorted(extra_keys)}")
            aid = item.get("id")
            if not isinstance(aid, str) or not APPARATUS_ID_RE.fullmatch(aid):
                errors.append(f"{a_ctx}: invalid apparatus id '{aid}' (must match ^[a-z0-9_-]+$)")
            elif aid == "floor":
                errors.append(f"{a_ctx}: apparatus id 'floor' is reserved")
            elif aid in ids:
                errors.append(f"{a_ctx}: duplicate apparatus id '{aid}'")
            else:
                ids.add(aid)
            kind = item.get("kind")
            if not isinstance(kind, str) or kind not in VALID_APPARATUS_KINDS:
                errors.append(f"{a_ctx}: invalid apparatus kind '{kind}'")
            pos = item.get("position_m")
            if pos is not None and (
                not isinstance(pos, list) or len(pos) != 3 or not all(_is_number(x) for x in pos)
            ):
                errors.append(f"{a_ctx}: position_m must be a list of 3 numbers")
            sz = item.get("size_m")
            if sz is not None and (
                not isinstance(sz, list) or len(sz) != 3 or not all(_is_number(x) and float(x) > 0.0 for x in sz)
            ):
                errors.append(f"{a_ctx}: size_m must be a list of 3 positive numbers")
            if "travel" in item:
                if isinstance(aid, str):
                    moving_surfaces.add(aid)
                if kind != "foam_roller":
                    errors.append(f"{a_ctx}: only foam_roller supports travel")
                if isinstance(sz, list) and len(sz) == 3 and sz[1] != sz[2]:
                    errors.append(f"{a_ctx}: travel requires equal depth and height diameters")
                check_travel(item["travel"], a_ctx)
            yaw = item.get("yaw_deg")
            if yaw is not None and (not _is_number(yaw) or float(yaw) < -180.0 or float(yaw) > 180.0):
                errors.append(f"{a_ctx}: yaw_deg {yaw!r} must be within [-180, 180]")
            slope = item.get("slope_deg")
            if slope is not None and (not _is_number(slope) or float(slope) < 5.0 or float(slope) > 45.0):
                errors.append(f"{a_ctx}: slope_deg {slope!r} must be within [5, 45]")
        return ids

    def check_surface_pins(
        val: object,
        ctx: str,
        apparatus_ids: set[str],
        active_floor_pins: set[str] | None = None,
    ) -> set[str]:
        active_effectors: set[str] = set()
        if val is None:
            return active_effectors
        if not isinstance(val, list):
            errors.append(f"{label} ({ctx}): surface_pins must be a list")
            return active_effectors
        seen_effectors: set[str] = set()
        fl_pins = active_floor_pins or set()
        leg_by_side: dict[str, list[str]] = {"L": [], "R": []}
        for idx, pin in enumerate(val):
            p_ctx = f"{label} ({ctx}[{idx}])"
            if not isinstance(pin, dict):
                errors.append(f"{p_ctx}: surface pin entry must be an object")
                continue
            extra_keys = set(pin.keys()) - VALID_SURFACE_PIN_KEYS
            if extra_keys:
                errors.append(f"{p_ctx}: unknown surface pin property {sorted(extra_keys)}")
            eff = pin.get("effector")
            surf = pin.get("surface")
            if not isinstance(eff, str) or eff not in VALID_SURFACE_PIN_EFFECTORS:
                errors.append(f"{p_ctx}: invalid surface pin effector '{eff}'")
                continue
            if not isinstance(surf, str) or surf not in apparatus_ids:
                errors.append(f"{p_ctx}: unknown surface pin apparatus '{surf}'")
                continue
            if surf in moving_surfaces:
                errors.append(f"{p_ctx}: cannot pin to moving roller '{surf}'")
            contact = pin.get("contact")
            if contact is not None and (not isinstance(contact, str) or contact not in VALID_SURFACE_PIN_CONTACTS):
                errors.append(f"{p_ctx}: invalid surface pin contact '{contact}'")
            weight = pin.get("weight", 1.0)
            if not _is_number(weight) or float(weight) < 0.0 or float(weight) > 1.0:
                errors.append(f"{p_ctx}: surface pin weight {weight!r} must be within [0, 1]")
            off = pin.get("offset_m")
            if off is not None and (
                not isinstance(off, list) or len(off) != 3 or not all(_is_number(x) for x in off)
            ):
                errors.append(f"{p_ctx}: offset_m must be a list of 3 numbers")
            if eff in seen_effectors:
                errors.append(f"{p_ctx}: duplicate surface pin effector '{eff}'")
                continue
            seen_effectors.add(eff)
            if _is_number(weight) and float(weight) > 0.0:
                active_effectors.add(eff)
                if eff in fl_pins:
                    errors.append(
                        f"{p_ctx}: surface pin '{eff}' conflicts with active floor_pin '{eff}'"
                    )
                if eff in ("foot_L", "heel_L", "shin_L"):
                    leg_by_side["L"].append(eff)
                elif eff in ("foot_R", "heel_R", "shin_R"):
                    leg_by_side["R"].append(eff)

        for side in ("L", "R"):
            surf_legs = leg_by_side[side]
            if not surf_legs:
                continue
            floor_legs = sorted(p for p in fl_pins if p in (f"foot_{side}", f"heel_{side}", f"shin_{side}"))
            combined = floor_legs + surf_legs
            if len(combined) > 1:
                errors.append(
                    f"{label} ({ctx}): conflicting {side} leg pins {combined} across floor_pins/surface_pins"
                )
        return active_effectors

    def check_self_pins(
        val: object,
        ctx: str,
        active_floor_pins: set[str] | None = None,
        active_surface_pins: set[str] | None = None,
    ) -> None:
        if val is None:
            return
        if not isinstance(val, list):
            errors.append(f"{label} ({ctx}): self_pins must be a list")
            return
        seen_effectors: set[str] = set()
        seen_sides: dict[str, str] = {}
        fl_pins = active_floor_pins or set()
        sf_pins = active_surface_pins or set()
        for idx, pin in enumerate(val):
            p_ctx = f"{label} ({ctx}[{idx}])"
            if not isinstance(pin, dict):
                errors.append(f"{p_ctx}: self pin entry must be an object")
                continue
            extra_keys = set(pin.keys()) - VALID_SELF_PIN_KEYS
            if extra_keys:
                errors.append(f"{p_ctx}: unknown self pin property {sorted(extra_keys)}")
            eff = pin.get("effector")
            tgt = pin.get("target")
            if not isinstance(eff, str) or eff not in VALID_SELF_PIN_EFFECTORS:
                errors.append(f"{p_ctx}: invalid self pin effector '{eff}'")
                continue
            if not isinstance(tgt, str) or tgt not in VALID_SELF_PIN_TARGETS:
                errors.append(f"{p_ctx}: invalid self pin target '{tgt}'")
                continue
            mode = pin.get("mode", "grab")
            if not isinstance(mode, str) or mode not in VALID_SELF_PIN_MODES:
                errors.append(f"{p_ctx}: invalid self pin mode '{mode}'")
            weight = pin.get("weight", 1.0)
            if not _is_number(weight) or float(weight) < 0.0 or float(weight) > 1.0:
                errors.append(f"{p_ctx}: self pin weight {weight!r} must be within [0, 1]")
            off = pin.get("offset_m")
            if off is not None and (
                not isinstance(off, list) or len(off) != 3 or not all(_is_number(x) for x in off)
            ):
                errors.append(f"{p_ctx}: offset_m must be a list of 3 numbers")

            if eff in seen_effectors:
                errors.append(f"{p_ctx}: duplicate self pin effector '{eff}'")
                continue
            seen_effectors.add(eff)

            side = "L" if eff.endswith("_L") else "R"
            if side in seen_sides:
                errors.append(
                    f"{p_ctx}: conflicting {side} upper-limb self pins '{seen_sides[side]}' and '{eff}' "
                    f"(choose at most one effector per arm)"
                )
            else:
                seen_sides[side] = eff

            if eff == tgt or tgt in SAME_ARM_FORBIDDEN_TARGETS[side]:
                errors.append(f"{p_ctx}: self pin '{eff}' cannot target same-arm landmark '{tgt}'")

            if _is_number(weight) and float(weight) > 0.0:
                if f"hand_{side}" in fl_pins:
                    errors.append(
                        f"{p_ctx}: self pin '{eff}' conflicts with active floor_pin 'hand_{side}'"
                    )
                if f"hand_{side}" in sf_pins or f"elbow_{side}" in sf_pins:
                    errors.append(
                        f"{p_ctx}: self pin '{eff}' conflicts with active surface_pin on arm_{side}"
                    )

    def check_accessories(val: object) -> None:
        if val is None:
            return
        if not isinstance(val, list):
            errors.append(f"{label} (accessories): accessories must be a list")
            return
        seen_pairs: set[tuple[str, str]] = set()
        for idx, item in enumerate(val):
            acc_ctx = f"{label} (accessories[{idx}])"
            if not isinstance(item, dict):
                errors.append(f"{acc_ctx}: accessory entry must be an object")
                continue
            extra_keys = set(item.keys()) - VALID_ACCESSORY_KEYS
            if extra_keys:
                errors.append(f"{acc_ctx}: unknown accessory property {sorted(extra_keys)}")
            kind = item.get("kind")
            attach = item.get("attach")
            if not isinstance(kind, str) or kind not in VALID_ACCESSORY_ATTACH_BY_KIND:
                errors.append(f"{acc_ctx}: invalid accessory kind '{kind}'")
                continue
            valid_attaches = VALID_ACCESSORY_ATTACH_BY_KIND[kind]
            if not isinstance(attach, str) or attach not in valid_attaches:
                errors.append(
                    f"{acc_ctx}: invalid attach '{attach}' for accessory kind '{kind}' "
                    f"(expected one of {sorted(valid_attaches)})"
                )
                continue
            if attach in {
                "ankle_to_pole_L", "ankle_to_pole_R", "ankle_glide_to_pole_L", "ankle_glide_to_pole_R", "wrist_to_pole_L", "wrist_to_pole_R",
                "forefoot_to_pole_L", "forefoot_to_pole_R", "behind_shins",
                "proximal_thigh_to_pole_R", "proximal_thigh_to_pole_L",
            }:
                apparatus = motion.get("apparatus")
                if not isinstance(apparatus, list) or not any(
                    isinstance(a, dict) and a.get("kind") == "pole" for a in apparatus
                ):
                    errors.append(f"{acc_ctx}: {attach} requires a pole apparatus")
            pair = (kind, attach)
            if pair in seen_pairs:
                errors.append(f"{acc_ctx}: duplicate accessory ({kind}, {attach})")
            else:
                seen_pairs.add(pair)

    apparatus_ids = check_apparatus(motion.get("apparatus"))
    check_accessories(motion.get("accessories"))
    check_muscles(motion.get("muscles"), "muscles")
    check_floor_pins(motion.get("floor_pins"), "floor_pins")
    top_floor_pins = (
        {p for p in motion["floor_pins"] if isinstance(p, str)}
        if isinstance(motion.get("floor_pins"), list)
        else set()
    )
    top_surface_pins = check_surface_pins(motion.get("surface_pins"), "surface_pins", apparatus_ids, top_floor_pins)
    check_self_pins(motion.get("self_pins"), "self_pins", top_floor_pins, top_surface_pins)

    keyframes = motion.get("keyframes", [])
    if not isinstance(keyframes, list) or len(keyframes) < 2:
        errors.append(f"{label}: must have at least 2 keyframes")
        return errors

    prev_t = -1.0
    for idx, kf in enumerate(keyframes):
        if not isinstance(kf, dict):
            errors.append(f"{label} keyframe[{idx}]: must be an object")
            continue

        t = kf.get("t")
        if not _is_number(t) or t < 0 or (_is_number(duration) and t > duration + 1e-6):
            errors.append(f"{label} keyframe[{idx}]: t={t} out of [0, {duration}]")
        elif t <= prev_t:
            errors.append(f"{label} keyframe[{idx}]: t={t} must strictly increase (prev={prev_t})")
        prev_t = t if _is_number(t) else prev_t

        easing = kf.get("easing")
        if easing is not None and easing not in VALID_EASINGS:
            errors.append(f"{label} keyframe[{idx}]: invalid easing '{easing}'")

        if not _is_number(kf.get("heading_deg", 0)):
            errors.append(f"{label} keyframe[{idx}]: heading_deg must be a finite number")

        poff = kf.get("pelvis_offset_m")
        if poff is not None and (
            not isinstance(poff, list) or len(poff) != 3 or not all(_is_number(x) for x in poff)
        ):
            errors.append(f"{label} keyframe[{idx}]: pelvis_offset_m must be a list of 3 numbers")

        check_floor_pins(kf.get("floor_pins"), f"keyframe[{idx}].floor_pins")
        kf_floor_pins = (
            {p for p in kf["floor_pins"] if isinstance(p, str)}
            if "floor_pins" in kf and isinstance(kf.get("floor_pins"), list)
            else top_floor_pins
        )
        if "surface_pins" in kf:
            kf_surface_pins = check_surface_pins(
                kf.get("surface_pins"), f"keyframe[{idx}].surface_pins", apparatus_ids, kf_floor_pins
            )
        elif "floor_pins" in kf and motion.get("surface_pins") is not None:
            kf_surface_pins = check_surface_pins(
                motion.get("surface_pins"), f"keyframe[{idx}].surface_pins", apparatus_ids, kf_floor_pins
            )
        else:
            kf_surface_pins = top_surface_pins
        if "self_pins" in kf:
            check_self_pins(kf.get("self_pins"), f"keyframe[{idx}].self_pins", kf_floor_pins, kf_surface_pins)
        elif ("floor_pins" in kf or "surface_pins" in kf) and motion.get("self_pins") is not None:
            check_self_pins(motion.get("self_pins"), f"keyframe[{idx}].self_pins", kf_floor_pins, kf_surface_pins)

        kf_dofs = kf.get("dofs", {})
        if not isinstance(kf_dofs, dict):
            errors.append(f"{label} keyframe[{idx}]: 'dofs' must be an object")
            continue
        micro: dict[str, float] = {}

        for dof_name, deg in kf_dofs.items():
            if dof_name not in all_dof_specs:
                errors.append(f"{label} keyframe[{idx}]: unknown DOF '{dof_name}'")
                continue
            if not _is_number(deg):
                errors.append(f"{label} keyframe[{idx}]: DOF '{dof_name}' value '{deg}' is not numeric")
                continue
            spec = all_dof_specs[dof_name]
            if deg < spec["min_deg"] or deg > spec["max_deg"]:
                errors.append(
                    f"{label} keyframe[{idx}]: DOF '{dof_name}'={deg}° outside ROM "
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
                    f"{label} keyframe[{idx}]: expanded micro DOF '{tdof}'={mval:.2f}° outside ROM "
                    f"[{spec['min_deg']}°, {spec['max_deg']}°] (±0.5°)"
                )

        check_muscles(kf.get("active_muscles"), f"keyframe[{idx}].active_muscles")

    return errors


def validate_motion(path: Path, rig: dict) -> list[str]:
    try:
        motion = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"{path.name}: invalid JSON ({exc})"]
    return validate_motion_data(motion, rig, path.name)


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate rig schema and motion JSON files.")
    parser.add_argument(
        "--stdin",
        action="store_true",
        help="Validate a single motion JSON read from stdin and print JSON result.",
    )
    parser.add_argument(
        "label",
        nargs="?",
        default="<stdin>",
        help="Optional label used in --stdin error messages.",
    )
    args = parser.parse_args()

    rig = json.loads(RIG_SCHEMA_PATH.read_text(encoding="utf-8"))

    if args.stdin:
        raw = sys.stdin.read()
        try:
            motion = json.loads(raw)
        except json.JSONDecodeError as exc:
            print(json.dumps({"ok": False, "errors": [f"{args.label}: invalid JSON ({exc})"]}))
            return 1
        errors = validate_motion_data(motion, rig, args.label)
        print(json.dumps({"ok": len(errors) == 0, "errors": errors}))
        return 1 if errors else 0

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
