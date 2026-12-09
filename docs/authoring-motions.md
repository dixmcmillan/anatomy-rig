# Authoring Movements (`motions/*.json`)

Use this guide whenever creating or editing a movement file.

## Workflow

1. Read `schemas/rig-schema.json` to check exact DOF names, anatomical sign conventions, ROM limits, and valid `muscle_zones` IDs.
2. Create or edit `motions/<slug>.json` conforming to `schemas/motion-schema.json`.
3. Run `make validate` and confirm zero schema, ROM, or unknown-ID errors.
4. Run `make compile-motions` to bake Blender keyframes into `dist/motions/<slug>.glb`.

## Keyframe Authoring Rules

- **Omitted DOFs default to `0`°** (neutral standing pose: arms at sides, feet hip-width apart, facing forward).
- **Coupled scapulohumeral rhythm is automatic**: when `shoulder_flexion_*` or `shoulder_abduction_*` exceeds `30`°, `clavicle_elevation_*` and `scapula_upward_rotation_*` are applied automatically unless explicitly specified in the keyframe's `dofs`.
- **Keep feet flat on the floor in closed-chain movements** (squats, deadlifts, lunges, standing presses):
  - Set `"ground_contact": "both_feet"` on the movement.
  - Ensure sagittal-plane angles cancel at the foot (`pelvis_anterior_tilt - hip_flexion + knee_flexion - ankle_dorsiflexion ≈ 0°`) so the soles stay horizontal while the compiler grounds the pelvis vertically.
- **Loop cleanly**: set the final keyframe's `dofs` equal to `t = 0` so looping playback has no jump.
- **Muscle highlights**: list `primary` (high intensity) and `secondary` (moderate intensity) muscle-zone IDs per movement or per phase/keyframe so the viewer highlights prime movers dynamically.

## Common Clinical Sign Reference

| Movement | Positive (+) | Negative (-) |
| :--- | :--- | :--- |
| `pelvis_anterior_tilt` | Forward lean / anterior tilt | Posterior tilt |
| `spine_*_flexion` | Forward bend | Extension (arch back) |
| `shoulder_flexion_*` | Arm swings forward & overhead (`0`–`180°`) | Extension behind body |
| `shoulder_abduction_*` | Arm lifts out to the side (`0`–`180°`) | Adduction across body |
| `shoulder_external_rotation_*` | Forearm/anterior surface rotates outward | Internal rotation |
| `elbow_flexion_*` | Bending elbow (`0`–`145°`) | — |
| `hip_flexion_*` | Thigh lifts forward (`0`–`130°`) | Hip extension behind body |
| `hip_abduction_*` | Thigh moves out laterally | Adduction |
| `knee_flexion_*` | Shin bends backward (`0`–`145°`) | — |
| `ankle_dorsiflexion_*` | Toes lift / shin leans forward over foot | Plantarflexion |
