"""Runtime manifest builders and validators (zero Blender/bpy dependencies).

Emits slim runtime `motions/manifest.json` entries stripping authoring-only
DOFs and per-keyframe constraint specs while keeping runtime playback metadata,
muscles, recommended views, props/apparatus/accessories, and slim phases.
"""

from __future__ import annotations

RUNTIME_PHASE_KEYS = ("t", "label", "cue", "active_muscles")
OPTIONAL_PHASE_KEYS = ("best_view",)
FORBIDDEN_ENTRY_KEYS = ("floor_pins", "self_pins", "surface_pins")


def _slim_phase(phase: dict, default_muscles: dict) -> dict:
    return {
        "t": phase["t"],
        "label": phase.get("label", ""),
        "cue": phase.get("cue", ""),
        "active_muscles": phase.get("active_muscles", default_muscles),
        **{key: phase[key] for key in OPTIONAL_PHASE_KEYS if key in phase},
    }


def build_runtime_manifest_entry(motion: dict) -> dict:
    """Build a slim runtime manifest entry from a semantic motion document."""
    motion_id = motion["id"]
    default_muscles = motion.get("muscles", {"primary": [], "secondary": []})
    phases_src = motion.get("keyframes", motion.get("phases", []))
    return {
        "id": motion_id,
        "name": motion["name"],
        "description": motion.get("description", ""),
        "glb": motion.get("glb", f"motions/{motion_id}.glb"),
        "fps": motion["fps"],
        "duration_s": motion["duration_s"],
        "loop": motion.get("loop", True),
        "ground_contact": motion.get("ground_contact", "both_feet"),
        **({"apparatus": motion["apparatus"]} if "apparatus" in motion else {}),
        **({"gaze_target": motion["gaze_target"]} if "gaze_target" in motion else {}),
        **({"accessories": motion["accessories"]} if "accessories" in motion else {}),
        "category": motion.get("category", "mobility"),
        "equipment": motion.get("equipment", ["bodyweight"]),
        "focus": motion.get("focus", []),
        "difficulty": motion.get("difficulty", "foundational"),
        "tags": motion.get("tags", []),
        "prop": motion.get("prop", "none"),
        "recommended_views": motion.get("recommended_views", ["three_quarter", "side_right", "front"]),
        "muscles": default_muscles,
        **({"teaching": motion["teaching"]} if "teaching" in motion else {}),
        "phases": [_slim_phase(ph, default_muscles) for ph in phases_src],
    }


def slim_existing_manifest_entry(entry: dict) -> dict:
    """Strip any legacy authoring fields from an existing manifest entry."""
    cleaned = {k: v for k, v in entry.items() if k not in FORBIDDEN_ENTRY_KEYS}
    default_muscles = cleaned.get("muscles", {"primary": [], "secondary": []})
    raw_phases = cleaned.get("phases", [])
    cleaned["phases"] = [
        _slim_phase(ph, default_muscles)
        for ph in raw_phases
        if isinstance(ph, dict)
    ]
    return cleaned


def build_runtime_manifest(rig_schema: dict, motions: list[dict]) -> dict:
    """Assemble the complete slim runtime manifest object."""
    return {
        "schema_version": rig_schema["schema_version"],
        "base_figure": "base-figure.glb",
        "muscle_mask": "muscle-mask.png",
        "muscle_zones": rig_schema["muscle_zones"],
        "motions": [build_runtime_manifest_entry(m) for m in motions],
    }


def validate_slim_manifest(manifest: object) -> list[str]:
    """Verify a compiled manifest has slim runtime phases and zero authoring DOFs."""
    errors: list[str] = []
    if not isinstance(manifest, dict):
        return ["manifest root must be a dict"]
    motions = manifest.get("motions")
    if not isinstance(motions, list):
        return ["manifest.motions must be a list"]

    expected_phase_keys = set(RUNTIME_PHASE_KEYS)
    for idx, entry in enumerate(motions):
        if not isinstance(entry, dict):
            errors.append(f"motions[{idx}] must be a dict")
            continue
        eid = entry.get("id", f"#{idx}")
        for forbidden in FORBIDDEN_ENTRY_KEYS:
            if forbidden in entry:
                errors.append(f"{eid}: unexpected authoring key '{forbidden}' in runtime manifest entry")
        phases = entry.get("phases")
        if not isinstance(phases, list) or len(phases) == 0:
            errors.append(f"{eid}: phases must be a non-empty list")
            continue
        for p_idx, phase in enumerate(phases):
            if not isinstance(phase, dict):
                errors.append(f"{eid}.phases[{p_idx}] must be a dict")
                continue
            keys = set(phase.keys())
            missing = sorted(expected_phase_keys - keys)
            extra = sorted(keys - expected_phase_keys - set(OPTIONAL_PHASE_KEYS))
            if missing:
                errors.append(f"{eid}.phases[{p_idx}]: missing keys {missing}")
            if extra:
                errors.append(f"{eid}.phases[{p_idx}]: unexpected keys {extra}")
    return errors
