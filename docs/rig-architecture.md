# Rig Architecture & Mesh Upgrade Guide (Phase 2 — v2.0)

Consult this guide when editing [`scripts/build_rig.py`](../scripts/build_rig.py), regenerating [`rig/mpfb_body_cc0.json.gz`](../rig/mpfb_body_cc0.json.gz), or tuning surface muscle-zone boundaries in [`rig/muscle_zones.py`](../rig/muscle_zones.py).

## Coordinate & Axis Contract

- **Blender authoring space**: Right-handed Z-up; figure faces `-Y`, figure's Left is `+X`, figure's Right is `-X`, Up is `+Z`, standing on `Z = 0.0000 m` with exact height `1.7500 m`.
- **glTF 2.0 export (`export_yup=True`)**: Figure faces `+Z`, Up is `+Y`, figure's Left is `+X`, figure's Right is `-X`.
- **Rotation math**: [`scripts/compile_motion.py`](../scripts/compile_motion.py) computes each bone's world-frame clinical rotation `R_world` from [`schemas/rig-schema.json`](../schemas/rig-schema.json) and maps it into bone-local space via `R_rest⁻¹ · R_world · R_rest`. Joint angles therefore remain invariant to bone roll.

## Canonical 90-Bone Skeleton (`rig-schema.json` v2.0.0)

Phase 2 upgrades the Phase 1 procedural mannequin to a full 90-bone biomechanical skeleton paired with a watertight CC0 MPFB2 human base mesh:

- **Axial & Spine (10 bones)**: `root` (zero skin weight), `pelvis`, `spine_lumbar_lower`, `spine_lumbar_upper`, `spine_thoracic_lower`, `spine_thoracic_mid`, `spine_thoracic_upper`, `neck_lower`, `neck_upper`, `head`.
- **Upper Limbs & Hands (23 bones × 2 = 46 bones)**: `clavicle_{L,R}`, `scapula_{L,R}`, `upper_arm_{L,R}`, `upper_arm_twist_{L,R}`, `forearm_{L,R}`, `forearm_twist_{L,R}`, `hand_{L,R}`, `palm_pinky_{L,R}`, and 3 phalanges each for `thumb`, `index`, `middle`, `ring`, and `pinky` (`*_01/02/03_{L,R}`).
- **Lower Limbs & Feet (17 bones × 2 = 34 bones)**: `thigh_{L,R}`, `thigh_twist_{L,R}`, `patella_{L,R}`, `shin_{L,R}`, `hindfoot_{L,R}`, `midfoot_{L,R}`, `forefoot_{L,R}`, and 2 phalanges each for `toe_1..toe_5` (`toe_{1..5}_{01,02}_{L,R}`).

All armature bones use `QUATERNION` rotation mode with deterministic anterior `-Y` roll alignment (falling back to `+Z` for horizontal foot/toe bones aligned near `-Y`). Skin binding uses standard linear blend skinning (`use_deform_preserve_volume = False`) with `<= 4` normalized weights per vertex to match glTF 2.0 runtime skinning identically.

## CC0 MPFB2 Surface Mesh & 34 Muscle Zones

- **Mesh**: Prepared from CC0 MakeHuman / MPFB2 `base.obj` blended with neutral athletic young-adult macro targets (`0.35` max-muscle + `0.15` avg-muscle male & female), deformed from A-pose to anatomical neutral standing (`11°` lateral upper arm, `8°` lateral forearm, vertical legs, flat feet, medial-facing palms with thumbs `-Y`). Watertight `body` surface: **13,380 vertices**, **13,378 quad faces**, **0 boundary edges**, with preserved per-loop UVs. See [`rig/README.md`](../rig/README.md) for provenance and full 163 -> 90 bone weight mapping.
- **Materials & Highlighting**: `build_rig.py` creates `mat_body_shell` and all **34** `mat_muscle_<id>` materials (`Shoulders & Arms`, `Chest & Back`, `Core & Spine`, `Hips & Thighs`, `Lower Leg & Foot`) with unified neutral warm-alabaster clay (`(0.79, 0.77, 0.75, 1.0)`, `roughness=0.58`) so resting muscles blend seamlessly across continuous vertex normals.
- **Surface Classifier ([`rig/muscle_zones.py`](../rig/muscle_zones.py))**: Assigns each face using centroid `(x, y, z)`, outward normal `(nx, ny, nz)`, and dominant vertex bone group (preventing arm vs lateral torso bleed), enforces exact L/R mirror symmetry across `X = 0`, and runs a 1-pass pinhole cleanup pass while asserting `>= 20` faces per muscle zone.

## Build Pipeline

```bash
# 1. Regenerate CC0 MPFB body source bundle (only needed when changing MPFB macro blend or weight mapping)
blender --background --python-exit-code 1 --python scripts/prepare_mpfb_source.py -- \
  --schema schemas/rig-schema.json --out rig/mpfb_body_cc0.json.gz

# 2. Build dist/base-figure.blend and dist/base-figure.glb
make build-rig
```
