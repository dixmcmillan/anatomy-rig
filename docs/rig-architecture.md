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

## CC0 MPFB2 Neutral Mannequin Mesh & 34 Muscle Zones

- **Mesh**: Prepared from CC0 MakeHuman / MPFB2 `base.obj` blended into a flat-chested, gender-neutral athletic young-adult silhouette with calibrated arm/hand/neck proportions (`1/3` male African/Asian/Caucasian young base + `0.55` avg-muscle / `0.25` max-muscle / `0.20` min-weight + `pelvis/bulge-decr` `1.0` + `torso/measure-shoulder-dist-decr` `0.35` + `arms/measure-upperarm-length-decr` `0.36` + `arms/measure-lowerarm-length-decr` `0.74` + `hands/l,r-hand-scale-decr` `0.62` + `hands/l,r-hand-fingers-distance-decr` `0.45` + `neck/measure-neck-height-decr` `0.40`), deformed from A-pose to anatomical neutral standing (`11°` lateral upper arm, `8°` lateral forearm, vertical legs, flat feet, medial-facing palms with thumbs `-Y`). The detailed MPFB head above the 42-vertex anatomical mid-neck quad ring (`Z ≈ 1.503–1.558 m`) is replaced with a watertight sculpted featureless ovoid mannequin head with defined jawline via a C1-tangent-matched spherical loft mapped into vacated UV space `U=[0.785, 0.975]`. Watertight mannequin surface: **10,525 vertices**, **10,544 quad/tri faces**, **0 boundary edges**, with non-overlapping per-loop UVs. See [`rig/README.md`](../rig/README.md) for provenance and full 163 -> 90 bone weight mapping.
- **Single-Material Shell & Smooth UV Muscle Mask**: `build_rig.py` assigns a single continuous `mat_body_shell` matte warm-stone clay material (`(0.68, 0.65, 0.60, 1.0)`, `roughness=0.61`) so zero primitive splitting occurs along muscle boundaries, and bakes a `1024x1024` lossless RGB8 UV mask (`dist/muscle-mask.png`, referenced as `"muscle_mask": "muscle-mask.png"` in `dist/motions/manifest.json`) packing top-2 overlapping muscle zones and 6-bit smoothstep feathering weights with `4 px` UV gutter dilation for seamless WebGL/Three.js shader highlighting in [`viewer/src/viewer.ts`](../viewer/src/viewer.ts).
- **Surface Mask Baker ([`rig/muscle_zones.py`](../rig/muscle_zones.py))**: Evaluates organic bilateral-symmetric 3D anatomical muscle fields across rasterized UV texels (with bone-part gating to prevent arm/trunk bleed) while ensuring `>= 1000` primary texels per zone. (Retains `assign_muscle_zones` for legacy per-face slot fallback.)

## Surface landmarks

`refine_landmarks` in [build_rig.py](../scripts/build_rig.py) shapes shallow relief on the existing 1.75 m mesh in its bind pose. It defines the knuckles and backs of the hands, hollows above the clavicles, sides of the neck, pelvic crests, hip and knee folds, ankles and insteps. Coordinates refer to this specific neutral source. Recheck them before replacing the source mesh.

Four region functions add finer relief on top. `sculpt_surface` runs them. Each reads the same unsculpted surface and returns offsets, so removing one from `SCULPT_REGIONS` drops that region without shifting another.

| Function | Shapes | Leaves alone |
| --- | --- | --- |
| `sculpt_hands` | Valleys between the knuckles, finger joints, the head of the ulna, rounder fingertips | Palms, finger pads, the index knuckle |
| `sculpt_feet` | The hollow behind and below the outer ankle bone, the Achilles tendon, the inner arch, toe joints, rounder toenails | Soles, the back of the heel, the instep, the inner ankle |
| `sculpt_neck` | Neck muscles, the notch between the collarbones, the nape, hollows above and below the collarbone | |
| `sculpt_pelvis` | The hollow around the front point of the pelvis, the groin line | The seat, the small of the back, the lower belly, the outer hip |

The regions follow three rules that keep clips and contacts valid:

- **Take material away only.** A landmark is a hollow around skin that stays where it was. `sculpt_surface` drops any part of a region's offset that points out of the surface, so a hand, prop or floor that rested on the old surface cannot end up inside the new one.
- **Leave skin that rests on something.** The contact tests allow about 1 mm, and a hollow opens a gap just as a bump sinks in. The right-hand column lists the skin each region skips because a floor, bench, step or hand rests on it somewhere in the library. Before sculpting a new patch, compare `node scripts/audit/run.mjs` before and after with [compare.py](figure-sculpt/compare.py).
- **Stay wider than the mesh.** A feature narrower than the local edge length shades as a facet. Edges run about 3 to 4 mm on the fingers, 14 mm at the heel, 20 mm on the shin and trunk and 25 mm on the thigh. Topology, weights and UVs stay fixed, so the optional builds and the muscle mask still apply.

The armpit, the elbow and the front of the fully bent knee are not sculpted. See [the sculpt evidence](figure-sculpt/README.md) for what was tried there, the matched before and after sheets and the contact measurements.

Run `refine_shoulder` before baking the muscle mask. Run `sculpt_surface`, which applies `refine_landmarks` and the regions, after the bake because zone classification uses vertex positions. Build corrective shapes on the refined surface. They keep vertex indices, weights and UVs, and taper away from the soles and fingertips. The viewer uses a side key and softer ambient light to reveal curvature when highlights are off. Both clay finishes shade the hollow above the clavicle in bind space, beneath the muscle colors. Keep its slope in `viewer.ts` aligned with `refine_landmarks` when changing the mesh. Check both palettes with the hand grip and pinch, a heel drop, a squat, the loaded press and the shoulder demonstrations. Check compiled contacts separately from floor shadows.

## Shoulder deformation

The arm’s rest axis slopes outward. For isolated rotation, `shoulder_axial_rotation_*` rolls the chain about the actual shoulder-to-elbow line. During forward elevation, the compiler and Studio transfer part of the upper arm’s roll to `upper_arm_twist_*`. Equal and opposite rotations around the proximal segment preserve the pose at the elbow and hand. The transfer fades near a half-turn, where the roll direction becomes ambiguous. Arms with hand or elbow pins keep their original split through release because the solver interpolates the two segments separately.

The build adjusts the collarbone, rear shoulder and deltoid on the existing mesh. It transfers stray influences below the armpit to the thoracic spine. The shoulder correctives use the same pose solver as the exported motions. They smooth the fold while preserving volume around the joint. Playback weights the two existing shoulder shapes by combined elevation so a wide sweep can move out of the overhead shape.

Review with highlights off. Compare the [shoulder CAR](../motions/shoulder-car.json) at 5.6 and 7.8 seconds with its return at 22.2 and 20 seconds from behind and to the side. Check the press at lockout, the wall slide from the side and the [scapular push-up](../motions/quadruped-scapular-push-up.json) from above. In the [overhead rotation drill](../motions/overhead-shoulder-axial-rotation.json), watch the hand turn while the elbow stays in place.

![Matched views of the shoulder circle, standing press and wall slide before and after the shoulder changes](shoulder-comparison.png)

The left column shows the rig at `2797aca`. Each pair uses the same camera and playback time, with muscle highlights off.

## Build Pipeline

```bash
# 1. Regenerate CC0 MPFB body source bundle (only needed when changing MPFB macro blend or weight mapping)
blender --background --python-exit-code 1 --python scripts/prepare_mpfb_source.py -- \
  --schema schemas/rig-schema.json --out rig/mpfb_body_cc0.json.gz

# 2. Build dist/base-figure.blend, dist/base-figure.glb, and dist/muscle-mask.png
make build-rig
```
