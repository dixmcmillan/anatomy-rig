# One locked incline for the barbell bench press

The [incline press](../../motions/incline-barbell-bench-press.json) uses the same 4.53 s timing as the [flat press](../../motions/barbell-bench-press.json). Raising the torso alone would carry the hands toward the feet. The new keys refit the arms and wrists so the bar starts above the shoulders, travels about 77 mm toward the feet, pauses just above the upper chest from 2.1 to 2.43 s and returns. Hip flexion keeps the lower legs and feet in place.

## Seat seam and support

A 300 mm square seat ends at canonical Y = 451 mm. The 20° backrest begins at Y = 455 mm, 0.3 mm above the seat top. The 4 mm opening leaves the lowest pelvic vertices on the seat. A 300 mm wide cushion follows the full finite plane of the slant board for 800 mm of horizontal run. Its steel backing rests on a fixed post on the seat rail. The rail spans two floor stands. The viewer has since replaced the post and rail with [a hinge and strut](apparatus-next.md#the-hinged-look-built). The pads did not move.

The [viewer](../../viewer/src/incline-bench.ts) joins only the aligned bench called `seat` and slant board called `backrest`. Studio retains both editable parts. Separating them restores the ordinary shapes. The bar, seat with frame and backrest have independent visibility controls. Existing flat presses keep their original bench.

## Matched playback

The incline is on the left and the flat press on the right. Both panes share one camera and playhead. Rows show setup, the pause and the return press. Hiding equipment exposes the arm and head positions behind the near plate.

![1280 by 800 viewer comparison, cropped to the figures](incline-bench-desktop.jpg)

![390 by 844 viewer comparison, cropped to the figures](incline-bench-phone.jpg)

## Contact through the rep

The [support audit](../../scripts/audit/core-support.test.mjs) checked the compiled figure at 60 Hz, both endpoints and all authored times, including rounded keys just off the sample grid. The 290 poses include the half frames between baked poses. The table uses temporary distance logging in that test. All values are in mm.

| Measurement | Result |
| --- | ---: |
| Pelvis to seat top | 0.70 to 0.77 |
| Head to pad | 0.87 to 0.92 |
| Upper back to pad on each side | 0.33 to 3.57 |
| Lowest foot vertex to floor, absolute, either foot | <0.004 |
| Either hand to shaft | 0.37 to 0.81 |
| Maximum change in palm spacing from setup | 3.30 |
| Shaft to thoracic skin at pause | 2.54 |
| Minimum shaft to head or neck | 113.02 |
| Minimum vertical clearance from shaft to highest bench point | 66.68 |
| Minimum forearm to any bench solid | 95.91 |
| Minimum lateral separation of forearms from head and neck | 149.03 |

The first fit crossed the backrest by 0.15 mm during lowering. Moving the cushion down 0.5 mm cleared the skin. No sampled skin triangle intersected any of the nine bench solids. Both collars and plates stayed outside the head and bench bounds laterally. The [barbell test](../../viewer/test/barbell_mesh.test.mjs) also checks live and baked grips, level shaft, planted foot drift, body clearance and loop closure at 30 Hz.

**Coverage limits.** Shoulder support uses the thoracic skin more than 60 mm to either side of the midline under the shoulder blades. It does not measure force on the scapulae. Positive gaps use vertices and can overestimate triangle clearance. The level shaft is a circle in sagittal projection. Its test does not clip every triangle against the cylinder or check finger wrap pressure. The bar end and forearm checks use conservative axis separation where indicated. The audit does not cover continuous collision between samples, full equipment self-collision, other figure builds, arbitrary Studio edits, pad compression or stability.

After building assets and the viewer library, repeat with `node --test --test-name-pattern="incline" scripts/audit/core-support.test.mjs viewer/test/barbell_mesh.test.mjs`.

## Before adding a hinge

Keep the [equipment ranking](roman-chair.md#what-to-build-next). Try a second angle with the same seat and floor stands. Rotate the backrest around the seam, refit the lock and verify the lower backing clears the rail. Repeat the bilateral upper back and head measurements, fit the bar path again and check the forearms and plates through the reversal. Only then decide whether a shared setup hinge can serve chest-supported rows and seated presses. This trial has no moving joint, rack or unrack phase.
