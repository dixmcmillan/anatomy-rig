# Can a fuller figure use the same motion clips?

**Pilot a fuller silhouette on the existing skeleton, starting with the shelf reach. Keep both whole-body targets unavailable.** The earlier fuller mesh moved the hands. Even a smaller experiment that held the hands and feet fixed changed the fit of a thigh band and put a calf through the floor. A successful reach would qualify only that demonstration.

This is a feasibility study for [#217](https://github.com/dixmcmillan/anatomy-rig/issues/217) at `cbcbbfc`. It adds no selectable build. Target names identify source geometry only. Appearance says nothing about age, ability or health.

## Which geometry was available?

| Surface | Evidence | Decision |
| --- | --- | --- |
| Original | Measured from the prepared [MakeHuman / MPFB2 source](../../rig/README.md), CC0 1.0. The local bundle contains one 1.75 m figure with the replacement head, UVs and weights. | Reference for every comparison. |
| Fuller adult | [PR #214](https://github.com/dixmcmillan/anatomy-rig/pull/214) reports up to 4.9 mm displacement on parts of the hands. The [earlier comparison](../figure-builds.md#what-changes) also found less hand-to-thigh clearance at matched height. | Refit wrists, palms and digits before testing grips. The report does not identify the 4.9 mm as fingertip movement or clearance loss. |
| Older adult | The earlier comparison reports failure at the neck loop used to attach the head. | Recover the corresponding ring and fit the head before attempting playback. The cause and displacement remain unknown. |
| Wider waist and legs together | Measured here by combining the two existing local edits offline. This leaves the upper limbs and head alone. | A sensitivity test only. It cannot estimate either target's dimensions or qualify a viewer option. |

The raw MPFB base, joint helpers, target files and exact candidate blends were unavailable locally. Neither full target could be rebuilt or measured in any of the six clips. The [documented CC0 1.0 provenance](../../rig/README.md#provenance--licensing) includes the standard MPFB2 data and targets. Record the originating data version, license, target names, coefficients and hashes before repeating the full comparison.

### Fit at rest

The [preparation script](../../scripts/prepare_mpfb_source.py) compares the innermost hand with the outermost thigh or pelvis within the hand's height range. Original had **42.15 mm** of lateral clearance on both sides, above the script's strict 25 mm minimum. The combined waist and leg edits (the proxy) left **41.25 mm** on the left. This projection does not measure a posed grip.

On Original, the head UV boundary at V = 0.04, U = 0.785 to 0.975 traces 42 unique vertices and one closed ring. Its height spans 1,502.99 to 1,557.63 mm. The anterior point is at 1,502.99 mm. The search requires a point less than 4 mm from the midline, more than 50 mm forward and effectively 1,500 to 1,515 mm high. Lowering the ring 3 mm in a synthetic check excluded that seed. This tests the coordinate filter alone. It does not explain the older target's failure.

With matching topology, track the neutral ring by source vertex IDs before removing the head. Check the order, closure, perimeter and tangents, then fit the loft, jaw and neck weights to that loop. Widening the search alone risks picking another loop. Recheck the UV join, crown height and neck flexion, extension and rotation.

## Six full clips, Original against the proxy

The proxy changed 1,296 of 11,609 exported positions including UV duplicates. In 50 mm tall slices centered at 1,082.5, 650 and 300 mm, lateral spans changed from **279 to 317 mm** at the waist, **139 to 153 mm** at the left thigh and **98 to 109 mm** at the left calf. The skeleton, relative correctives, joint paths and equipment were identical. The maximum paired displacement in hand, foot and head groups, including fingers, toes and neck, was zero across 2,232 sample times.

| Clip and samples | Measured result in mm | Close view to repeat |
| --- | --- | --- |
| [Shelf reach](../../motions/standing-overhead-shelf-reach.json) · 337 | Minimum right hand clearance to the shelf was 25.51 in both. Right distal finger vertices reached 105.78 beyond the front edge. | Right side at 2.875 and 3.625 s, fingers and shelf edge |
| [Supported row](../../motions/bench-supported-kettlebell-row.json) · 205 | Left hand within 0.013 of the bench top in both. The right hand overlapped the handle model by 13.62 to 14.23 in both. | Both sides at 1.4 s, palm and grip |
| [Banded squat](../../motions/kettlebell-goblet-squat.json) · 253 | Mean unsigned band distance fell from 27.17 to 23.09 at setup and 22.36 to 19.07 at 2.3 s. Neither grip distance changed. | Front and side at 0 and 2.3 s, both rims and knee fold |
| [Heel drop](../../motions/straight-knee-heel-drop-off-a-step.json) · 325 | Both forefeet ranged from −0.65 to +0.78 relative to the step top. Both heels descended 31.20 below it. No change. | Side at 4.5 s, toe support and heel clearance |
| [Overhead press](../../motions/overhead-press.json) · 217 | Minimum head and neck clearance to the shaft was 10.99 in both. Neither grip distance changed. | Shoulder at 1.8 s, bar and fingers at 3.4 s |
| [Floor get-up](../../motions/floor-get-up.json) · 895 | At 2.6 and 9.7 s the left lower leg went from +1.39 to **−3.00** relative to the floor. Left hand stayed at +0.98 at those times. | Low side view at 9.7 s, calf against the floor line |

The thigh and calf moved closer together. At 2.283 s in the squat, the nearest sampled left thigh and calf vertices went from 18.32 to 9.55 mm apart. At 8.917 s in the get-up they went from 8.83 to 4.54 mm. These distances flag views for inspection. They cannot rule out triangle crossings. The closest left thigh and trunk patches in the get-up were 82.18 mm apart on Original and 64.00 mm apart on the proxy at 3.567 s. The floor result is a new intersection even though it falls below the [audit's](../../scripts/audit/scan.mjs) 4 mm reporting threshold.

### Repeat the measurements

1. Build Original with Blender 5.3.1 and compile the six linked sources. Use the [audit loader and skin reader](../../scripts/audit/geometry.mjs) and [viewer equipment](../../scripts/audit/equipment.mjs). In a private copy of each loaded mesh, call [`buildControl(mesh)("waist")`](../../viewer/src/figure-build.ts), then create a **new** control on that result and apply `"legs"`. Reusing one control would reset the waist. Keep an untouched reference.
2. Sample [`timeline`](../../scripts/audit/scan.mjs) including both ends, half frames and phase times. Compare the same vertex indices at each time. Use the first, largest skin influence for regions. For the folds use left thigh vertices at bind heights 580–820 mm and left shin vertices at 180–370 mm. For the hip fold compare left thigh at 560–770 mm to pelvis and spine at 990–1,170 mm. Use pelvis or spine, left thigh and left shin influences respectively for the three width slices.
3. Use the lowest vertex over the finite support top, positive above. Measure the shelf against its finite box. For grips subtract the shaft radius from the nearest hand-to-axis distance, using 28 segments and a 14.5 mm radius on the bell handle. A negative grip distance measures overlap with this tube model. Identical results can still require finger refitting. Average the 72 band rim vertices' nearest distances to body triangles. This omits bridge interiors and cannot distinguish a gap from penetration.
4. Lock each pair to the same orthographic camera, scale, time, floor and lighting. Inspect the listed details with highlights off. Only offline clay views were inspected. Real-time playback, intervening instants and appearance in the viewer remain unverified.

## Pilot and release gates

1. **Separate silhouette from reach.** Regenerate neutral alongside the fuller target at equal height. Compare corresponding joint centers and segment lengths before binding. For a silhouette pilot retain the 90 original bones, blend back to Original across the wrists and ankles and preserve the hands, soles and head join. If the intended difference includes longer segments or changed reach, refit rest joints, weights and correctives, retarget the clips and solve contacts again. Equal standing height cannot guarantee equal reach.
2. **Prove one reach.** Require a closed mesh, normalized top-four weights, the original neck join, more than 25 mm clearance on each side and unchanged fingertip and heel paths for the protected regions. Repeat the shelf test through lift and return. Reject new surface crossings, lost supports or reduced shelf clearance. Review the shoulder and neck from both sides at 60 fps before enabling even this clip.
3. **Qualify each additional clip separately.** Inspect grips and finger wrap, refit the loop against both moving thighs, check heel support and resolve calf contact through both transfers. Require signed contact checks and review the folds through the full rep. A closer band alone does not establish fit.
4. **Keep appearance independent.** [Training clothes](../../viewer/src/appearance.ts) use bind coordinates. A vertex check of the training shader’s fabric boundary found no switches between skin and clothing before antialiasing. Check the rendered collar, cuffs, waistband and hems across tones and kits. Verify both clays, joint bands and all 34 muscle zones with highlights on and off. Unchanged UVs cannot establish correct anatomical placement. Review shoulder, hip, knee, ankle and spine cutaways separately.
5. **Preserve fallback.** Follow the [existing viewer rules](../../viewer/src/viewer.ts). Start each load on Original, offer only verified choices for the current compiled clip and return to Original for Compare, Studio and anatomy. Keep finish and outfit selections. Explain unavailable choices in the control. An unsupported setter call returns `false` and leaves the current build intact. Never silently stack local edits or carry a candidate into another mode.
