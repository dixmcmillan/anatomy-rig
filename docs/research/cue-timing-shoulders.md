# Shoulder strength cues

[Timing audit #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Pose follow-up for #221](#pose-follow-up) · [Prior contact repairs](pushing-support-repairs.md) · [Remaining queue](#remaining-queue)

**37 full loops reviewed, 28 teaching edits, nine unchanged.** All 37 rebuilt animations match [the merged baseline](https://github.com/dixmcmillan/anatomy-rig/tree/93f4228839bfe12441224e81054aae8861e728f3) byte for byte. Teaching stays in draft. The new instructions start when the action begins. Setup moves into Learn, returns happen before the wrap and every edited loop ends with its opening text and colors.

Of the [original 37](cue-timing.md#5-shoulder-strength), 25 sources matched and two more kept their phases despite other edits. Those 27 carried **10 late and three partly late clips, 41 starts and two highlight checks**. The 10 with changed phases needed a fresh reading. The [revised list](cue-timing-635.md#revised-phases) correctly identified seated scapular depression as a fourteenth timing case. Thirteen other clips needed shorter text or a setup rescued from the endpoint. The shrug had no warnings but still suggested releasing the weight and continued to say Drop after the descent.

Times below are seconds. Each link pauses the local viewer on port 5173. The counts are individual warnings on `93f4228`. Angles are authored unless described as solved. Distances are millimetres in the compiled viewer.

## Curl, open, lower and turn back

![Six pairs at identical times and cameras with the viewer captions and automatic muscle colors. The seated lower begins while the standing curl is still held open.](cue-timing-shoulders.jpg)

| Paused replay | Warnings | What happens in the interval |
| --- | ---: | --- |
| [`seated-external-rotation-curl`](http://localhost:5173/?motion=seated-external-rotation-curl&t=3.48&view=0_0.9_1.72_0_0.875_0.02) | 7 | **Curl 0, open 1.2, lower 2.7–5.6, turn back 5.6–6.6.** Elbow flexion is 30°, 90°, 90°, 62°, 28°, 30°. Wrist height already falls 111 from 2.7 to 4. One continuous lowering instruction spans the 4 s key. |
| [`zero-curl-external-rotation`](http://localhost:5173/?motion=zero-curl-external-rotation&t=3.48&view=0_1.3_1.72_0_1.285_0.02) | 7 | **Curl 0, open 1.2, hold outward 2.7–4, lower 4–5.6, turn back 5.6–6.6.** Elbows 7°, 90°, 90°, 88°, 10°, 7°. The wrist drops only 8 during the outward hold, then 226 as the elbows extend. |

The original 4 s instruction correctly asked for maintained rotation during extension. Keep that intent. Both shoulders turn out from 0° to 54° over 1.2–2.7 and stay at 54° through 4, then 51° at 5.6. Only then do they turn back. Watch the [seated opening](http://localhost:5173/?motion=seated-external-rotation-curl&t=1.9&view=front), [standing lower](http://localhost:5173/?motion=zero-curl-external-rotation&t=4.8&view=front) and [return](http://localhost:5173/?motion=zero-curl-external-rotation&t=6.16&view=front).

Biceps lead at the start. Both deltoids take the shoulder emphasis as the arms open at 1.2, with biceps secondary. Both groups lead during lowering, from 2.7 seated and 4 standing. The turn back keeps the shoulder emphasis, then biceps lead again at the wrap. Grip stays secondary. The surface zones cannot isolate the rotator cuff. Use Shoulder → Muscles → Infraspinatus to follow it separately.

## Changes of direction

![Matched views of the left block, bent-arm pulse, supported eccentric and high band row.](cue-timing-shoulder-returns.jpg)

| Paused replay | Warnings | What happens in the interval |
| --- | ---: | --- |
| [`seated-scapular-depression`](http://localhost:5173/?motion=seated-scapular-depression&t=0.8&view=front) | 6 | Depress the **left** shoulder at 0, hold 1.4–2, let it rise at 2. Shoulder and palm descend together by 65–66. The arm stays extended. Learn uses front to compare shoulder heights. |
| [`bench-external-rotation-eccentric`](http://localhost:5173/?motion=bench-external-rotation-eccentric&t=2.2&view=side_right) | 3 | Slow forward lower 0–4 as right shoulder rotation goes 83° to −9°. The 4–5.4 interval brings the forearm up for the next rep. Keep this active Reset. |
| [`club-external-rotation-lift`](http://localhost:5173/?motion=club-external-rotation-lift&t=0.7&view=front) | 5 | Open the right forearm at 0, lift the elbow at 1.3, lower at 2.8 and turn back at 4.2. Rotation reaches 63° before abduction increases from 6° to 65°. |
| [`dumbbell-arm-bar-roll`](http://localhost:5173/?motion=dumbbell-arm-bar-roll&t=1.4&view=three_quarter) | 5 | Roll at 0, hold the long right arm at 1.4, unwind at 2. Left arm stays out. The load tilts during the roll. See the direction question below. |
| [`kneeling-overhead-lift-off`](http://localhost:5173/?motion=kneeling-overhead-lift-off&t=2.3&view=side_right) | 5 | Right hand lifts at 0, stays up at 1.4–3.4 and lowers at 3.4. Clearance above the block goes from 0.6 to 127 and back. Left palm stays on the floor. |
| [`one-arm-kneeling-scapular-push-up`](http://localhost:5173/?motion=one-arm-kneeling-scapular-push-up&t=0.9&view=side_left) | 5 | Press through the left palm at 0, hold 1.4–2 and release at 2. Left scapular protraction goes from −8° to 14°. Keep the right arm tucked. See the solved elbow below. |
| [`prone-triceps-pulse-extension`](http://localhost:5173/?motion=prone-triceps-pulse-extension&t=1.75&view=side_right) | 6 | Pulse up at 0, down at 0.65, extend at 1.3, hold at 2.3 and bend at 3. Elbow flexion 60° → 70° → 60° → 5° → 5° → 60°. The initial pulse moves the elbows up 31. |
| [`quadruped-dumbbell-shoulder-extension`](http://localhost:5173/?motion=quadruped-dumbbell-shoulder-extension&t=0.5&view=side_right) | 4 | Lift the right arm at 0 and lower at 0.9. Wrist height 611 → 804 → 611. The left hand supports the entire rep. |
| [`quadruped-overhead-band-row`](http://localhost:5173/?motion=quadruped-overhead-band-row&t=2.65&view=side_right) | 5 | Row at 0, pause at 1.4, reach at 2. The right elbow bends 6° to 101° and moves back and out. The planted left hand stays down. |
| [`seated-dowel-front-raise`](http://localhost:5173/?motion=seated-dowel-front-raise&t=0.7&view=side_right) | 6 | Lift the dowel at 0, hold it level at 1.4, lower at 2. Flexion 32° to 148° with a wide palms-up grip. Learn shows the ascent from the side. |
| [`standing-half-angel-lift`](http://localhost:5173/?motion=standing-half-angel-lift&t=2.4&view=front) | 6 | Lift out at 0, hold at 1.4 with wrists near shoulder height, lower at 2. Abduction reaches 78°. |
| [`wall-sit-hinge-fly`](http://localhost:5173/?motion=wall-sit-hinge-fly&t=2.5&view=three_quarter) | 5 | Hinge and open at 0, hold at 1.4, close and sit back at 2. Hip bend increases 88° to 119°. Keep outward band pressure through the pause. |
| [`seated-rotation-with-shrug`](http://localhost:5173/?motion=seated-rotation-with-shrug&t=3.8&view=front) | 0 | Turn in at 0, pause at 3, allow the outward return at 3.8 **while gripping**, hang at 6, shrug at 7.2, lower at 8.6 and hang again at 10.2. The right clavicle goes 0° → 24° → 0°. Preserve the passive interval and existing grip-only color there. |

## Setup, reading time and loop text

| Paused replay | Warnings | What happens in the interval |
| --- | ---: | --- |
| [`band-shoulder-extension`](http://localhost:5173/?motion=band-shoulder-extension&t=0.75&view=side_right) | 2 | Right arm passes the hip at the end of the pull, then reaches forward at 2. Face the anchor in setup. |
| [`banded-external-rotation-hold`](http://localhost:5173/?motion=banded-external-rotation-hold&t=3.5&view=front) | 2 | Turn out, hold 37° from 2 to 5, unwind through 8. Keep elbows tucked and wrists quiet. |
| [`dumbbell-scaption-hold`](http://localhost:5173/?motion=dumbbell-scaption-hold&t=2.9&view=front) | 2 | Lift out and forward, stay below shoulder height from 2 to 5, then lower. Wrists peak around 1,211 with shoulders at 1,419. |
| [`prone-i-raise`](http://localhost:5173/?motion=prone-i-raise&t=1&view=three_quarter) | 3 | Arms alongside thighs. Lift at 0, hold at 2–3, lower at 3. Wrist rise 145. |
| [`prone-t-raise`](http://localhost:5173/?motion=prone-t-raise&t=2.5&view=three_quarter) | 3 | Arms wide. Same 0 / 2 / 3 timing. Wrist rise 72. |
| [`prone-w-raise`](http://localhost:5173/?motion=prone-w-raise&t=3.8&view=three_quarter) | 3 | Elbows bent, forearms angled forward. Same timing. Wrist rise 61. |
| [`prone-y-raise`](http://localhost:5173/?motion=prone-y-raise&t=1.2&view=three_quarter) | 3 | Arms diagonal overhead. Same timing. Wrist rise 149. All four prone raises keep the draw-back cue in Learn. |
| [`quadruped-scapular-push-up`](http://localhost:5173/?motion=quadruped-scapular-push-up&t=1.4&view=side_right) | 2 | Both palms down. Spread the blades from 0, lower at 2. Upper chest rises 69. The chest guide tracks it against the planted wrist. |
| [`side-lying-external-rotation`](http://localhost:5173/?motion=side-lying-external-rotation&t=0.9&view=front) | 2 | On the right side, rotate the **left** forearm up at 0 and return at 2. Left rotation −32° to 42°. |
| [`standing-band-external-rotation`](http://localhost:5173/?motion=standing-band-external-rotation&t=1.2&view=front) | 2 | Anchor to the left. Right forearm turns out 44°, then returns at 2. |
| [`standing-band-internal-rotation`](http://localhost:5173/?motion=standing-band-internal-rotation&t=1.2&view=front) | 2 | Anchor to the right. Right forearm turns in 42°, then returns at 2. Keep right chest primary. |
| [`standing-low-scapular-set`](http://localhost:5173/?motion=standing-low-scapular-set&t=3&view=back) | 2 | Draw slightly down and together, hold at 2–4, release at 4. Only 9° of scapular travel. |
| [`supine-serratus-punch`](http://localhost:5173/?motion=supine-serratus-punch&t=1.3&view=side_right) | 2 | Reach at 0, settle at 2. Both wrists and shoulders rise 59, with the upper chest at the same height. |

## Unchanged controls

| Paused replay | Warnings | What happens in the interval |
| --- | ---: | --- |
| [`band-pull-apart`](http://localhost:5173/?motion=band-pull-apart&t=1&view=front) | 0 | Pull apart and return at 2. Wrists stay within 1 of starting height at the turn. Existing draft Learn setup retained. |
| [`band-shoulder-external-rotation-at-shoulder-height`](http://localhost:5173/?motion=band-shoulder-external-rotation-at-shoulder-height&t=1.1&view=front) | 0 | Turn the right forearm up with the elbow at shoulder level, then forward at 2. The elbow stays within 1 of its start. |
| [`dumbbell-lateral-raise`](http://localhost:5173/?motion=dumbbell-lateral-raise&t=1.55&view=front) | 0 | Raise through the intermediate keys, hold 1.3–1.85, lower. Shoulder emphasis already begins at 0. |
| [`overhead-press`](http://localhost:5173/?motion=overhead-press&t=1.8&view=front) | 0 | Press at 0, reach at 0.8, lock out at 1.6, lower at 2. Upward rotation and serratus emphasis agree at lockout. |
| [`suspension-alligator`](http://localhost:5173/?motion=suspension-alligator&t=3.9&view=three_quarter) | 0 | Right high at 0, center at 1.5, left high at 3.2, center again at 4.7. The two arms trade high and low positions. |
| [`suspension-iron-angels`](http://localhost:5173/?motion=suspension-iron-angels&t=5&view=three_quarter) | 0 | Fly at 0, sweep at 1.5, open back out at 3 and reset forward at 4.5. Reset has 1.6 s of real movement. |
| [`suspension-lat-pull`](http://localhost:5173/?motion=suspension-lat-pull&t=1.7&view=side_right) | 0 | Pull, pause at 1.4 as the chest stays up, reach again at 2. Both hands loaded. |
| [`suspension-single-arm-lat-pull`](http://localhost:5173/?motion=suspension-single-arm-lat-pull&t=1.7&view=side_right) | 0 | Same timing with just the right strap. Right lat emphasis stays unilateral. |
| [`weighted-prone-shoulder-hover`](http://localhost:5173/?motion=weighted-prone-shoulder-hover&t=8.9&view=top) | 0 | Real rests on the rear block at 0–1.3 and front at 8.4–9.7, lifts before both sweeps. The low dumbbell vertices sit 2.4–2.8 inside the 100 high block tops during rest. Keep the setup and rests. |

## Pose follow-up

![Same animation at two times per row. Both rotation curls cross the thigh near the seam. The rolled weight tips, the planted elbow folds and the supported elbow sits above its pad.](shoulder-support.jpg)

These observations belong in [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221). Both sides of each pair use the **same** animation. No shoulder pose changed. Check in this order.

1. **Both rotation curls, both thighs.** Compare the inner head at the bottom with the clear position at elbow height. In the seated curl ([0](http://localhost:5173/?motion=seated-external-rotation-curl&t=0&view=-0.19_0.695_0.981_-0.21_0.555_0.154) / [1.2](http://localhost:5173/?motion=seated-external-rotation-curl&t=1.2&view=-0.19_0.695_0.981_-0.21_0.555_0.154)), thigh triangles intersect at 6.267–6.6 and 0–0.55, 55 of 397 samples. Deepest vertex −26.05. In the standing curl ([0](http://localhost:5173/?motion=zero-curl-external-rotation&t=0&view=-0.213_0.968_0.979_-0.18_0.889_0.06) / [1.2](http://localhost:5173/?motion=zero-curl-external-rotation&t=1.2&view=-0.213_0.968_0.979_-0.18_0.889_0.06)), intersections span 5.533–6.6 and 0–0.233, 80 of 397 samples. Deepest −8.43. Both maxima occur at the seam. Keep the outward lower when adjusting clearance.
2. **Arm bar roll.** From the feet at [0](http://localhost:5173/?motion=dumbbell-arm-bar-roll&t=0&view=0_0.55_1.7_0_0.29_-0.32) and [1.4](http://localhost:5173/?motion=dumbbell-arm-bar-roll&t=1.4&view=0_0.55_1.7_0_0.29_-0.32), the original direction toward the left shoulder and vertical load need review. The left shoulder rises 67 while the right drops 27. Right wrist moves from 9 to 250 outside its shoulder in X. The chest shifts left but the shoulders tip the other way. Retain the right-arm reach and the unwind without asserting the load stays vertical. Confirm roll direction before rebuilding. Check the shared bent-knee starting pose too. Head +49, feet +25 at 0. Right foot rises to +178 during the roll.
3. **Kneeling press.** From the left at [0](http://localhost:5173/?motion=one-arm-kneeling-scapular-push-up&t=0&view=1.55_0.33_0.74_0.16_0.32_0.53) and [1.4](http://localhost:5173/?motion=one-arm-kneeling-scapular-push-up&t=1.4&view=1.55_0.33_0.74_0.16_0.32_0.53), the left palm stays within 0.11 of the pad, yet solved elbow bend increases from about 83° to 104° against a constant 12° request. This conflicts with the original goal of protraction without bending. Review the reach to the block and elbow path together. The [two-hand control](http://localhost:5173/?motion=quadruped-scapular-push-up&t=2&view=side_right) shows a smaller change, about 43° to 40°, still bent despite the long-arm setup. Measure the angle between shoulder-to-elbow and elbow-to-wrist vectors.
4. **Smaller gaps.** Check the right elbow above the 976 high support at [0](http://localhost:5173/?motion=bench-external-rotation-eccentric&t=0&view=-1.07_1.034_0.25_-0.35_1.037_0.006) and [4](http://localhost:5173/?motion=bench-external-rotation-eccentric&t=4&view=-1.07_1.034_0.25_-0.35_1.037_0.006). The nearest elbow skin over the support is 7.2–11.8 above it. In the supine punch, feet stay down and head is within 1, but seat clearance is 14.2 and trunk 10.4–12. In the prone raises, the head stays 12.8 up. Confirm intended rest versus active clearance before changing those contacts.

**Grip detail.** Repeat the [curl solid check](../../scripts/audit/pushing-support.test.mjs) for each hand and its own weight. Of 11 dumbbell clips in this family, only the two curls had triangle crossings outside the gripping hand. All 11 showed some grip skin against a collar, with small inner-head overlaps on several. The seven floor and bench repairs showed the same grip detail, with no crossings outside the holding hand. At the common grip value of 80, the inner head overlaps by about 1.8 and the collar by 6.8. Review the shared finger fit separately. The repaired eccentric curl clears both. Its deliberate handle contact remains.

## Remaining queue

| Screen | Family 5 before | After | Library before | After |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 10 / 10 | 0 | 51 / 48 | 41 / 38 |
| Moving setup | 11 / 11 | 0 | 100 / 99 | 89 / 88 |
| Lost endpoint | 27 / 27 | 0 | 377 / 377 | 350 / 350 |
| Over four words per second | 57 / 27 | 0 | 2,023 / 475 | 1,966 / 448 |
| **Warnings / clips** | **105 / 27** | **0** | **2,551 / 481** | **2,446 / 454** |

The 21 movement warnings span 12 clips. All 27 warned loops had both a unique last label and a unique last cue, plus a reading-time warning. These counts overlap. The first repair commit alone leaves the [family 4 queue](cue-timing-pushing-pulling.md#remaining-queue) unchanged.

**148 timing candidates remain, including 59 highlight checks**, down from 162 and 61. Against the 620 original sources, identical / other / revised phases change from 450 / 41 / 129 to 426 / 39 / 155, plus 15 additions. Unchanged phases now account for 88 late and 54 partly late clips, 521 starts and 55 highlight checks. Thirty have other edits. Add six [revised cases](cue-timing-635.md#revised-phases) in families 11, 12, 13, 16, 19 and 21, four with highlights. Keep the three judgment calls there separate. Across the library 130 moving setup or hold warnings remain in 97 clips.

**Next is family 6, core.** Review 50 clips including 13 original timing candidates. The screen reports 192 warnings across 47 clips, with 16 moving warnings and 45 clips each for lost text and reading time. Read `hollow-ankle-taps` and `slider-mountain-climbers` against their revised phases before using their old findings. Run the family command below for the remaining groups.

## Verification

Build both revisions separately. Use the same Blender, viewer packages and [sampling method](pushing-support-repairs.md#reproduction). Run these from the repository root.

```sh
npm --prefix viewer ci
make validate build viewer-lib viewer-build test test-parity viewer-test
python3 -m unittest discover -s scripts/tests
python3 scripts/validate.py --warnings
python3 scripts/audit_cue_timing.py --ref 93f4228 > dist/shoulders-before.csv
python3 scripts/audit_cue_timing.py > dist/shoulders-after.csv
python3 scripts/audit_cue_timing.py --families
node scripts/audit/run.mjs
node scripts/audit/support-intent.mjs
npm --prefix viewer run dev
```

- **Pose comparison.** Use the [parsed comparison](cue-timing-635.md#check-the-motion-data) against the parent of the cue commit. Remove only description and teaching from each document and label, cue, active muscles and best view from each key. All 6,848 keys match, including 226 in this family and 115 in the 28 edited clips. This checks props, supports, guides in the motion data, loops, times, easing and joint paths. The cue pass changed 80 labels, 94 cues, 10 highlight entries, six view entries, four descriptions and 28 teaching blocks.
- **Exports.** A temporary launcher ran the existing Blender compiler in parallel batches. After building the full baseline, rebuild the figure and 46 clips, including all nine repairs and all 37 shoulder clips. Compare the remaining 589 source files and their cached exports byte for byte. The figure, mask and schema match. Only the nine repair GLBs differ from `93f4228`. All 635 match the post-repair build after the cue edits. The runtime manifest was rebuilt and checked against the source.
- **Playback.** Headless Chromium played both exports through a wrap with props on for all 50 clips, including four contact controls. The full pass used 2.5× playback and disabled shadows for software rendering. Compare the HUD, both muscle lists and shader states on rendered frames. Scrub backward through all keys and interval midpoints, step one frame each way at nonzero keys and include paused endpoints. There were 552 seeks and 502 steps before, 572 and 522 after. The revised pass wrapped 166 phase loops and checked 135 Learn steps including setup, camera and automatic stop just inside each interval. Family 5 accounts for 415 seeks and 378 steps on each pass, 119 phase loops and 88 Learn steps. Also replayed the platform, eccentric curl, block-supported tuck, both rotation curls and seated depression at 1× in close views on both builds. The galleries use matched frames with captions from the viewer. Checked all 66 local replay links across the two reports for the expected paused state, camera, time and clip.
- **Guides and cutaway.** Checked start pose, path, fade and cursor against the wrist through all 34 overhead press keys and the upper chest at all three quadruped press keys. Checked shoulder bones, muscle layers, side and focus across 16 clips at phone width, including both curls, the left block, shrug, lateral raise, dowel, presses, band rotations and lift-off. No reviewed clip has its own comparison jump. Adjacent controls `shoulder-car` and `staggered-stance-arm-raise` landed on both figures at 5.6 and 2.5 respectively.
- **Coverage.** Both standard audits covered 15,246 samples across the 50 clips, including 11,293 for shoulder strength. Neither flagged these clips. Support remained uncertain in 17, including the arm bar, six prone clips, side-lying rotation and supine punch. The full updated audit covered 225,315 samples across 635 clips, with 22 flagged and 192 uncertain. The separate support screen flagged three other clips. After the last ankle adjustment, rescanned the platform and checked all 635 GLB hashes before aggregating again. Only the index hash changed. The general audit omits some solids, including dumbbell heads and the platform. The added checks sample keys, frames and half frames, with no claim about unsampled times, load sharing or every solid. Maximum skin displacement per half frame was 37.20 across the repairs and 20.82 in the shoulder family. Seam error stayed below 0.001 in both.
- **Regression results.** All nine contact cases and six focused shoulder examples failed on the merged baseline and passed after editing. Validation, Blender verification, production viewer and library builds, solver parity, 51 Python tests, 334 viewer tests, 106 compiled tests and the package export and dry-run checks passed. The two historical controls skipped by the normal suite passed separately on the affected `9dc46d3` exports. The final Blender run split the independent equipment loop across four processes, covering 224 applicable clips among all 635 IDs. Solver maxima were 0.194 mm, 0.253° and 0.0072 for corrective shapes. The viewer build retains the existing large-chunk warning.
