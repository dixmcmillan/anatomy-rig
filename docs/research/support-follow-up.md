# Step contact, roll-up reset and the remaining support checks

The two extra gaps in [the first support review](support-intent.md#other-candidates-and-controls) are fixed. In the side-lying press the inner ankle now stays on the step. In the roll-up both soles settle on the floor and lift together during the curl. The other seven checks below are unchanged.

[Issue #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Baseline after #254 and #256](https://github.com/dixmcmillan/anatomy-rig/tree/bd8511a70332055e258541ac7296b3bd719acca6)

**Follow-up** · [Load paths, foot support and matched poses after the repairs](hinge-support.md)

![Same pose times, cameras and detail views before and after. The ankle gap closes at rest and on the press. The feet land on reset and still lift in the curl.](support-follow-up.jpg)

Times are seconds and distances are millimeters. Sides belong to the figure. Positive clearance means a gap, negative means penetration. Skin geometry can show contact and motion. It cannot establish pressure, effort or load transfer.

## Two repairs

| Replay | Baseline | Revised |
| --- | --- | --- |
| [Side-lying press, front](http://localhost:5173/?motion=side-lying-adduction-extension&t=1.6&view=front) | At 0 and 4.4 the left ankle, distal shin and foot cleared the 190 mm step by **61.77, 67.49 and 61.26**. At 1.6–2.6 the gaps were **31.28, 38.92 and 16.38**. Looking at the foot alone would miss the hold. | Across 265 samples the same three regions read **−0.02, −0.02 and +0.03** over the step footprint. Maximum patch travel was **0.29, 0.49 and 0.29**. The right upper arm and shin stay within 0.07 of the floor with 8.35 and 14.08 travel. The lower foot and seat remain clear by about 25 and 53. |
| [Lumbar roll-up, right](http://localhost:5173/?motion=lumbar-roll-up&t=0&view=side_right) | Both soles **+25.39**, heels **+26.25** at 0 and 3.8. Upper arms +36 to +48. Soles +297.69 during the lift. | Soles **+0.06**, heels **+0.88** at both ends. Soles **+302.03** at 1.4–2. Across 229 samples both upper arms, elbows and hands stay within 1.30 of the mat with at most 13.77 travel. The trunk remains within 2.66. |

- **Press and extend** at 0, **Hold** at 1.6, **Return** at 2.6. The left knee stays at 4°. Hip flexion still goes from 8° to −18° and back. Turning the pelvis in the plane of the mat and countering through the trunk lets the hip move forward 10.9 while the ankle center moves only 0.4. The hip centers remain stacked 230.6 apart vertically. Check the turn from above as well as the front. The old Blender test required a falling ankle and a 250 mm sweep. It now checks the planted ankle and signed femur angle relative to the pelvis through extension, hold and return. Left glute highlights start immediately with hamstrings and trunk secondary. There is no separate adductor zone.
- **Curl** at 0, **Hold** at 1.4, **Lower** at 2 through 3.8. At rest the hips flex 45.15° and the ankles point down 31.15°. Shoulder and clavicle changes keep both arms down. During the curl the knees draw in 240 and the pelvis rises 77.5. Keep the abdominal and oblique emphasis. The existing [lumbar angle question](cue-timing.md#poses-that-may-contradict-good-advice) remains. At 1.4 in right view the authored lumbar value is −8° (extension). Should the spine itself flex as the pelvis rises?

Both repeat the opening instruction and highlights at the loop seam. Setup and finish checks are in draft Learn. All original times, easing, step dimensions and cameras are retained.

## Travel, release and other decisions

[Matched detail views for the unchanged clips](support-checks.jpg). Compare the same skin vertices, the ankle center and the pitch of the hindfoot-to-forefoot segment. A change of lowest vertex alone can look like travel. These measurements use both sides for contact and the left side for the individual vertex examples.

| Replay and time | Evidence and disposition |
| --- | --- |
| [Seated ball adduction, front](http://localhost:5173/?motion=seated-ball-adduction&t=1.4&view=front) · 0, 1.4, 4.2, 6 | **Translation during the squeeze.** Soles stay +0.52. Patches travel 30.16, ankle centers move 32 inward and the same lowest point moves 37 inward. Pitch stays −18.8°. The feet return on release. Should they follow the knees or stay fixed? |
| [Long-lever heel bridge, right](http://localhost:5173/?motion=long-lever-heel-bridge&t=6.5&view=side_right) · 5, 6.5, 8 | **Angle change with forward travel.** Both heels stay within 0.21, toes up. Pitch rises from 31.0° to 42.7°, ankle centers move forward 20 and the same lowest point advances 40.25. Patch travel is 39.63. May the heels drift forward on lowering? [Since decided](../motion-audit/bridge-top-position.md): no, both heels are pinned. |
| [Seated tibialis raise, right](http://localhost:5173/?motion=seated-tibialis-raise&t=1.5&view=side_right) · 0, 1.5, 2.5, 4 | **Roll with some translation.** Heel clearance −1.31 to +1.11. Toes rise from +0.78 to +63.60 as pitch changes from −23.5° to −2.9°. The lowest point changes, the ankle moves 11 forward and 13 up, and ten original vertices remain within 6 of the floor through 1.5. Patch travel is 38.86. Should the heel pivot stay fixed? |
| [Two-leg snap-down, right](http://localhost:5173/?motion=two-leg-snap-down-to-stick&t=1.125&view=side_right) · 1, 1.125, 1.25, 1.375–3.375 | **Intentional descent.** The forefeet stay down. The cue initiates heel lowering from +30.83 through +21.83 to +1.11 before the stick. Preserve this control. |
| [Banded glute bridge, right](http://localhost:5173/?motion=banded-glute-bridge&t=0&view=side_right) · 0, 0.75, 4 | **Endpoint gap.** Both soles +25.91, heels +28.22 at both ends. Soles meet the mat by 0.75. Setup specifies width. Should both feet already be planted before lifting and after reset? |
| [Side-lying hip IR isometric, front](http://localhost:5173/?motion=side-lying-hip-ir-isometric&t=5.6&view=front) · 0, 1.4, 3.8, 5.6 | **Return stays separated.** Upper foot to nearest lower-foot triangles goes from 73.75 to 300.75 and back. The right foot and upper arm stay within 0.22 of the floor, elbow +2.34, shin +2.13 to +12.57 and seat +35 to +39. [Knee proximity to the block](../motion-audit/post-repair/README.md) leaves other supports open. Should the feet meet on return, and should the hip or shin rest on the mat? |
| [Seated loaded hip flexion, three-quarter](http://localhost:5173/?motion=seated-loaded-hip-flexion&t=1.4&view=three_quarter) · 0, 1.4, 2, 3.8 | **Likely prop clipping.** Left foot within 0.02. Right foot +76 to +267 and back. The right-hand dumbbell center rises from 726 to 850. The nearest right thigh skin goes from +19.40 clearance to **15.01 inside** the weight at 1.4–2. Review the lateral thigh and lower head. Should the bell clear the thigh or rest against it? Either choice needs a prop or pose repair. |

For the last check, use the [viewer prop transforms](../../scripts/audit/equipment.mjs). Transform vertices dominated by the right thigh and thigh twist into each dumbbell piece's local frame. Use distance to the nearest triangle outside a convex piece and depth to the nearest face plane inside. This estimates surface overlap from the mesh vertices. A useful camera position and target in meters are `[-0.95,0.85,1.05]` and `[-0.18,0.7,0.33]`.

## Repeat the checks

Use the [original commands and sampling rules](support-intent.md#repeat-the-review) with `bd8511a` as baseline. Apply the same [support script](../../scripts/audit/support-intent.mjs) to both matching source and export sets. Sample every frame, half frame, key and endpoint. The [20 mm gap and 25 mm travel thresholds](support-intent.md#what-the-screen-can-detect) are unchanged.

| Coverage | Baseline | After both batches |
| --- | ---: | ---: |
| Sources / text matches / sampled clips | 635 / 176 / 168 | 635 / 175 / 167 |
| Text checks at one instant / over an interval | 153 / 864 | 162 / 910 |
| Unique clip times from text / skipped claims | 15,954 / 30 | 16,065 / 30 |
| Clips flagged by text | 6 | 4 |
| Clips flagged in 39 fixed checks across nine clips and 2,907 clip times | 2 | 0 |

Wording changes removed four clips from the text sample and added three. The 39 independent checks include all 20 earlier ones and remove that dependency for the nine repairs. The [compiled regressions](../../scripts/audit/support-intent.test.mjs) failed on the old ankle and both feet at zero. They retain the local 3 mm contact and 15 mm travel limits and protect the curl and snap-down releases. Rechecked controls include the free right foot in bridge march (+570 at 2), right heel lift in controlled foot rollover (+27 with sole +0.04 at 5), glute bridge (soles within 4.81) and single-leg heel dig (left +0.04 and right +118 above the bench at 0).

For the picture, pair front and right views with close cameras. Position and target in meters are `[1.26,0.275,0.59]` to `[0.83,0.23,-0.06]` for the step, `[1.07,0.057,0.86]` to `[0,0.09,0.61]` for reset and `[0.91,0.2,1.44]` to `[0,0.39,0.49]` for the curl.
