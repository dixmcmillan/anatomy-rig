# Rig Architecture & Mesh Upgrade Guide

Consult this guide when editing `scripts/build_rig.py`, adjusting joint centers, or upgrading the Phase 1 mannequin to an MPFB2 or Z-Anatomy mesh.

## Coordinate & Axis Contract

- **Blender authoring space**: Right-handed Z-up; figure faces `-Y`, figure's Left is `+X`, figure's Right is `-X`, Up is `+Z`.
- **glTF 2.0 export (`export_yup=True`)**: Figure faces `+Z`, Up is `+Y`, figure's Left is `+X`, figure's Right is `-X`.
- **Rotation math**: `scripts/compile_motion.py` computes each bone's world-frame clinical rotation `R_world` from `schemas/rig-schema.json` and maps it into bone-local space via `R_rest⁻¹ · R_world · R_rest`. Joint angles therefore remain invariant to bone roll.

## Bone & Material Interface

Any visual mesh upgrade (MPFB2 CC0 or Z-Anatomy CC BY-SA 4.0) preserves two invariants so `compile_motion.py`, `viewer/`, and Godot keep working unchanged:

1. **Armature bone names** match `bones[].name` in `schemas/rig-schema.json` (including `clavicle_L/R`, `scapula_L/R`, `forearm_twist_L/R`, segmented spine, and `toes_L/R`).
2. **Muscle-zone highlighting** uses material names `mat_muscle_<id>` matching `muscle_zones[].id` in `schemas/rig-schema.json` (or a UV muscle-ID mask if upgraded to a unified shader in Phase 2).

## Phase 2 Mesh Upgrade Path

1. Import a CC0 **MPFB2** athletic base mesh (or decimated **Z-Anatomy** écorché) into `rig/source.blend`.
2. Align joint centers to `bones[].head` / `bones[].tail` in `schemas/rig-schema.json`, bind with automatic/cleaned weights, and add pose-space corrective shape keys for deep hip flexion, knee flexion, and overhead shoulder elevation.
3. Point `compile_motion.py --rig rig/source.blend` at the upgraded `.blend` and run `make build` to verify all existing `motions/*.json` compile cleanly.
