# Balance grips and toe clearance

The [balance cue review](cue-timing-balance.md#support-and-equipment-observations) identified three problems that passed the general movement screen. This follow-up for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221) compares [72df6fb](https://github.com/dixmcmillan/anatomy-rig/commit/72df6fbbb16c7694722e99f9bf67ca7becc197c9) with three local pose changes. All 13 keys keep their times, easing, cues, views, highlights and teaching data.

![Before and after at the overhead hold, little finger, ball lift and rear toe sweep](balance-support-repairs.jpg)

Each pair matches time and camera. The close-up follows the dumbbell in its local coordinates. The dots mark the lowest right toe vertices. Each dashed line shows floor height at that vertex's depth. Props are on, shadows and highlights off. Distances below are in **millimetres**. Positive means clearance and negative means overlap. The replay links open paused in the [local viewer](#repeat-the-checks).

## Single arm overhead balance

[Grip at 0 s](http://localhost:5173/?motion=single-arm-overhead-balance&t=0&view=0.042_2.573_0.194_-0.429_1.74_0.077) · [Hold at 3 s](http://localhost:5173/?motion=single-arm-overhead-balance&t=3&view=-0.45_1.8_1.68_-0.23_1.66_0.13) · [Return at 6 s](http://localhost:5173/?motion=single-arm-overhead-balance&t=6&view=three_quarter)

The right little fingertip crossed both the inner collar and the hex head at all **289 samples**. Flattening the little-finger side of the palm and adjusting the grip, index finger and thumb keeps the fingers wrapped. Pulling the little finger inward alone pushed it through the ring finger in a trial pose.

| Right hand and load | Before | After |
| --- | ---: | ---: |
| Nearest skin vertex to collar | −6.34 | +1.26 |
| Nearest skin vertex to adjacent head | −1.34 | +6.26 |
| Deepest hand vertex at handle | −11.67 | −5.84 |
| Horizontal distance from handle center to shoulder | 233.66 | 0.71 |

The [finite solid check](../../scripts/audit/solids.mjs) clips skin triangles against the five rendered pieces. Only the holding hand intersects the handle. Both ends are clear. Each digit comes within 2.24 of the handle surface. At 176° flexion and −7.75° abduction the handle sits 548 above the shoulder. The elbow retains 8.28° of bend. The weight stays still as the left knee lifts, holds from 2 to 4 s and lowers. The right sole stays at +0.20.

## Single leg overhead ball lift

[Chest at 0 s](http://localhost:5173/?motion=single-leg-overhead-ball-lift&t=0&view=-0.3_2.02_0.55_-0.28_1.33_0.55) · [Ascent at 1 s](http://localhost:5173/?motion=single-leg-overhead-ball-lift&t=1&view=front) · [Overhead at 2 s](http://localhost:5173/?motion=single-leg-overhead-ball-lift&t=2&view=side_right) · [Return at 4 s](http://localhost:5173/?motion=single-leg-overhead-ball-lift&t=4&view=three_quarter)

The nearest points used to be the thumb tips. A shallow curl and small changes to thumb spread, palm cup and finger angles bring **all five digits on each side** within 0.83 of the shell at every sample. Both wrists rise 539 along their original paths. The right foot remains down and the left stays 22.56 up.

| Nearest hand triangle to scaled sphere, either side | Before | After |
| --- | ---: | ---: |
| Chest, 0 and 5 s | +8.20 | −0.72 |
| Midway, 1 and 4 s | +6.34 | −0.81 |
| Hold, 2 to 3 s | +4.59 | −0.53 |

For **241 samples**, the gap equals the nearest triangle distance from the center minus the [current radius](../../viewer/src/training-props.ts). The radius ranges from 179.75 to 185.42 before and 179.97 to 185.59 after. Both hands overlap by less than 0.83. A separate radial check against the sphere mesh found a hand vertex 0.04–0.71 inside on each side throughout, even excluding the decorative rings.

This is a fingertip cradle. The nearest palm vertices remain 23.06–23.49 clear. A closer palm fit bent the wrists back and crowded the fingers. The chosen pose keeps wrist-side forearm skin at least 36.14 away and head skin at least 75.07 away.

## Suitcase step and balance

[First lift at 0.1 s](http://localhost:5173/?motion=suitcase-step-and-balance&t=0.1&view=side_right) · [Carry at 2 s](http://localhost:5173/?motion=suitcase-step-and-balance&t=2&view=front) · [Reach at 3.9 s](http://localhost:5173/?motion=suitcase-step-and-balance&t=3.9&view=side_right) · [Old low at 4.267 s](http://localhost:5173/?motion=suitcase-step-and-balance&t=4.266666666666667&view=-0.91_0.1_-0.109_-0.23_0.07_-0.11) · [Seam at 4.8 s](http://localhost:5173/?motion=suitcase-step-and-balance&t=4.8&view=three_quarter)

Only right dorsiflexion changes, from −8° to −3.5° at 3.9 s and from 1° to 2° at both ends. The right ankle still travels 243 back during **Reach back**. The toes stay free through the sweep and the next lift.

| Right toe height | Before | After |
| --- | ---: | ---: |
| 0 and 4.8 s | +10.24 | +11.77 |
| 0.1 s | +0.34 | +1.85 |
| 3.9 s | +0.92 | +7.33 |
| 4.2667 s | −3.41 | +1.25 |

Across **289 samples** the new low is +1.08 at 4.3167 s. The left sole stays within 1.38 of the floor and left ankle displacement stays under 1.38. The right knee still rises 426. Lift, Hold, Lower and Reach back begin at 0, 1.6, 2.8 and 3.9 s. The right quadriceps shift from primary to secondary for Hold and the left forearm stays highlighted. Lift colors return at 4.8 s.

The shoulder, elbow, wrist and bell center paths match the originals within 0.001. The iron stays at least 38.84 from leg and pelvis vertices and 4.55 from the holding hand. The bell clears the floor by 658.74. Existing grip overlap remains. The [handle approximation](../../scripts/audit/equipment.mjs) gives −13.77 at the left hand. The [two-sided ray check](../../scripts/audit/geometry.mjs) also counts eight overlapping finger vertices in the left grip and 86 in the empty right fist, unchanged. These counts measure neither depth nor load.

## Repeat the checks

From each revision's root, set `REPAIRED` to the absolute path of the repaired checkout. The focused tests use the current directory's exports.

```sh
npm --prefix viewer ci
make validate build viewer-lib test test-parity viewer-build viewer-test
python3 -m unittest discover -s scripts/tests
node --test "$REPAIRED/scripts/audit/balance-support.test.mjs"
set -- single-arm-overhead-balance single-leg-overhead-ball-lift suitcase-step-and-balance
node scripts/audit/run.mjs "$@"
node scripts/audit/support-intent.mjs "$@"
npm --prefix viewer run dev
```

- **Compiled checks.** Blender 5.3.1 baked the three baseline clips and all 635 revised library clips in batches. The assembled manifest matched the [runtime manifest](../../scripts/manifest_utils.py) built from source. All three [new tests](../../scripts/audit/balance-support.test.mjs) fail on the baseline and pass after repair. The [timeline](../../scripts/audit/scan.mjs) covers authored keys, frames, half frames and both endpoints, 819 samples per revision. The general screen found zero flags on either set. Peak half-frame skin travel fell from 23.60 to 23.51. Seam mismatch stayed under 0.001. A local quarter-frame pass over 1,635 revised poses also found clear dumbbell ends, bilateral ball contact and at least 1.08 of right toe clearance. Sampling cannot exclude an error between poses.
- **Playback.** Headless Playwright Chromium played each loop through the seam at 1× on both builds with props on. Checked live labels, cues, both muscle lists and shader values. Paused and sought forward and backward across 23 keys and midpoints per revision. Prop and sampled joint transforms matched in both directions. All 12 links opened at the specified time and camera. At 390 × 844 in both themes, the shoulder anatomy button partly covers the dumbbell in Front view. Use the grip link for detail.
- **Build.** Node 24.21.0. Validation, Blender verification including 224 applicable prop checks, 57 Python tests, 133 compiled tests and 336 viewer tests passed. The two historical controls skipped by default passed separately with affected sources from [9dc46d3](https://github.com/dixmcmillan/anatomy-rig/commit/9dc46d3). Solver parity across 635 clips peaked at 0.194 mm, 0.247° and 0.0072 corrective weight. The viewer and library builds, export checks and package dry run passed with the existing Vite chunk size warning.
