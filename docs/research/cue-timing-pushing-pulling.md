# Pushing and pulling

**25 of 32 clips changed.** All 15 timing candidates needed corrections. Three also started with the wrong muscle emphasis. Seven more clips needed shorter text or instructions moved off the loop endpoint. Three passed the warning screen but needed a grip cue, a shoulder highlight or a support-hand correction. The other seven remain unchanged. All 32 compiled animations match the [merged baseline](https://github.com/dixmcmillan/anatomy-rig/tree/80921a0c947a7edfd655bec1fcc3747599b8d669) byte for byte.

[Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Contact findings for #221](pushing-pulling-support.md) · [Remaining queue](#remaining-queue) · [Verification](#verification)

![At the same time and camera angle, the double push-up and dumbbell bench press start with chest and triceps, and the bent-over row starts with lats and biceps.](cue-timing-pushing.jpg)

## How the old findings map to playback

The [original review](cue-timing.md) covered 31 of these IDs. The landmine press brings the family to 32. Against `5def111`, 22 sources matched exactly and four kept the same phases despite other edits (push-up and the three split-stance rows). Five already had new phases. The old timing findings for the hover with abduction, pull-up and three suspension clips no longer described playback. This leaves **10 late and five partly late clips, covering 41 starts** from the [hinge queue](cue-timing-hinges.md#remaining-queue).

A key instructs the interval that **starts** there. Each link pauses the local viewer at a useful moment. Times are seconds, distances are millimeters and sides belong to the figure. Angles are authored unless marked as solved. The middle column counts individual warnings **before** review. Every row now has zero. The screen alone misses some reversals.

## Timing and highlights

| Replay | Before | Decision and evidence |
| --- | ---: | --- |
| [`double-push-up`](http://localhost:5173/?motion=double-push-up&t=0.4&view=side_right) | 5 | **Descend 0 and 1.6, press 0.9 and 2.5**, loop at 3.3. Solved elbow bend goes from 21° to 112° on each descent. Follow the planted hands and solved arms here. Chest and triceps lead from 0, with deltoids, serratus and abdominals secondary. |
| [`dumbbell-bench-press`](http://localhost:5173/?motion=dumbbell-bench-press&t=0.42&view=three_quarter) | 6 | **Lower 0**, press 1.8, finish extending 2.6–3.4. The weights already drop from 1,009 to 964 under the old Start, reaching 675 at the turn. Chest joins triceps immediately, deltoids secondary. Head, trunk and hips stay on the bench. |
| [`dumbbell-bent-over-row`](http://localhost:5173/?motion=dumbbell-bent-over-row&t=0.42&view=side_right) | 5 | **Pull 0, lower 1.4** through 3.2. The 0.7 and 2.3 keys continue those actions. The weights rise from 536 to 836 while the upper chest stays at 1,092. Scapular protraction goes from 6° to −10°. Lats and biceps lead, with spinal erectors and grip secondary. |
| [`balance-platform-push-up-hold`](http://localhost:5173/?motion=balance-platform-push-up-hold&t=3.9&view=side_right) | 5 | Lower 0, hold 1.4–3.9, press through 5.7. Elbow flexion goes 8° to 85°, stays there, then returns to 8°. Keep the low pause. Check [hand support](pushing-pulling-support.md#hands-and-equipment) separately. |
| [`bench-supported-kettlebell-row`](http://localhost:5173/?motion=bench-supported-kettlebell-row&t=2.17&view=side_right) | 2 | Row 0, lower 1.4–3.4. The right wrist rises from 528 to 894 and immediately reverses. Right scapular protraction goes from 14° to −18°. The left palm stays within 0.02 of the bench. |
| [`eccentric-dumbbell-curl`](http://localhost:5173/?motion=eccentric-dumbbell-curl&t=2.7&view=front) | 5 | **Release left hand 0** while the right elbow stays at 124°. Lower slowly on the right 0.7–4.3 to 9°. The left hand returns as the right starts lifting at 4.3. Assist 5–6.2 retains the intended help. Keep the right biceps focus. [Contact occurs late](pushing-pulling-support.md#hands-and-equipment). |
| [`floor-half-angel-fly`](http://localhost:5173/?motion=floor-half-angel-fly&t=2.5&view=top) | 5 | Open wide 0, sweep toward hips 1.8, reverse out at 3.2, close 4.6–6.1. Right weight moves from 685 to 305 off center during the inward sweep. The weights stay at least 105 above the floor. |
| [`floor-press-hover`](http://localhost:5173/?motion=floor-press-hover&t=4.6&view=side_right) | 5 | Lift 0, hover 1.4–3.2, lower through 5. Elbow centers rise from 108 to 171 and return. Avoid promising a floor tap. |
| [`heel-supported-dumbbell-pullover`](http://localhost:5173/?motion=heel-supported-dumbbell-pullover&t=2.5&view=side_right) | 4 | Reach overhead 0, return 2–3.8. Both shoulders flex from 88° to 153°. Keep the pelvic tuck and intended heel pressure in the instruction. |
| [`seated-dumbbell-triceps-extension`](http://localhost:5173/?motion=seated-dumbbell-triceps-extension&t=2.6&view=side_right) | 6 | Extend both elbows behind the torso at 0, hold 1.4–2, bend to 3.8. Elbow flexion falls from 94° to 6° before the pause. Preserve the seated forward lean. |
| [`single-arm-floor-fly`](http://localhost:5173/?motion=single-arm-floor-fly&t=0.7&view=front) | 4 | Fly up 0, open 1.4–3.2. Right weight rises from 202 to 658, left arm unloaded. Keep right chest primary. |
| [`split-stance-horizontal-band-row`](http://localhost:5173/?motion=split-stance-horizontal-band-row&t=2.8&view=side_right) | 4 | Right hand, left foot forward. Row 0, turn right 1.2, recenter 2.3, reach 3.3–4.9. The elbow moves another 114 back during the 14° turn with 8° scapular retraction. Keep the extra pull in the turn cue. |
| [`split-stance-lateral-band-row`](http://localhost:5173/?motion=split-stance-lateral-band-row&t=0.7&view=front) | 4 | **Left hand**, right foot forward. Row 0, reach out 1.4–3.2. The left elbow drops 126 as it bends from 8° to 79°. Preserve the lateral anchor. |
| [`split-stance-row-to-high-abduction`](http://localhost:5173/?motion=split-stance-row-to-high-abduction&t=1.9&view=front) | 4 | Right dumbbell, left foot forward. Row 0, lift and turn 1.2, recenter 2.3, reach 3.3–4.9. The elbow rises 119 and wrist 176 while shoulder external rotation goes from 12° to 71°. Reverse that lift before extending forward. |
| [`wide-to-supinated-floor-press`](http://localhost:5173/?motion=wide-to-supinated-floor-press&t=4.65&view=top) | 6 | Wide press 0 with palms facing the feet. Turn and lower 1.2, changing pronation from 65° to −80°. Press with that grip at 2.6. Turn back as the elbows widen on the last descent at 3.8–5.4. |

![The kettlebell is already descending, the right arm is lowering slowly, the bench pause has time for one word, and the floor press returns to the wide grip.](cue-timing-pulling.jpg)

## Reading time, endpoints and other findings

Learn carries setup detail. Pauses, resets and finishes with time on screen stay in playback. At the exact loop endpoint all 25 edits repeat the first label, cue and effective muscle lists. Consecutive keys with the same label form one Learn step.

| Replay | Before | Decision and evidence |
| --- | ---: | --- |
| [`band-resisted-elbow-flexion`](http://localhost:5173/?motion=band-resisted-elbow-flexion&t=3&view=side_right) | 1 | Keep the right-arm curl 0–3 and controlled lowering to 7. Elbow flexion goes 16° to 115°. Move the low band and palm orientation into setup. |
| [`barbell-bench-press`](http://localhost:5173/?motion=barbell-bench-press&t=2.25&view=three_quarter) | 7 | Start still 0–0.5, lower 0.5, approach chest 1.4, **pause 2.1–2.433**, press, finish 3.633, reset 4.033–4.533. The bar drops from 993 to 630 and travels 119 toward the feet. Grip width stays 613–615 and the shaft clears the chest by 1.6. Use “Hold.” during the short pause. |
| [`hammer-curl-midpoint-hold`](http://localhost:5173/?motion=hammer-curl-midpoint-hold&t=4&view=side_right) | 1 | Lift the right dumbbell at 0, hold 2–6 with the wrist just 6 above the elbow, lower to 9. Keep the full hold and move the thumb position into setup. |
| [`incline-push-up`](http://localhost:5173/?motion=incline-push-up&t=2.5&view=side_right) | 6 | Lower 0, stay aligned while still descending at 1.1, pause 2.3–2.7, press, straighten 3.54–4.6. Both palms stay within 0.1 of the 460 bench, toes down. |
| [`pike-push-up`](http://localhost:5173/?motion=pike-push-up&t=4&view=side_right) | 5 | Lower 0, hover 1.92–2.33 with head clearance 42, press, **hold the pike 3.83–4.25**. Keep serratus and deltoids primary for that last hold. At the wrap return to deltoids and triceps for the descent. |
| [`scapular-pull-up`](http://localhost:5173/?motion=scapular-pull-up&t=2.2&view=back) | 7 | Keep Hang 0–0.5, draw down, hold 1.83–2.67, lower to 4.25. The pelvis rises 63 while solved elbow bend stays 4.4°. Grip leads in the hang, lats from 0.5, grip again from 3.42. |
| [`slow-dumbbell-triceps-kickback`](http://localhost:5173/?motion=slow-dumbbell-triceps-kickback&t=3&view=side_right) | 2 | Extend the right elbow at 0 from 92° to 8°. Preserve the slow bend 1.5–5.5. Move the upper-arm position to setup. |
| [`floor-press-hover-abduction`](http://localhost:5173/?motion=floor-press-hover-abduction&t=4.7&view=top) | 0 | Relax 0, tuck 1.4, lift into hover 2.6, open 3.6, pause 5.8, close 6.4, lower 8.6, release tuck 9.4–10.4. Replace “let go” because both hands retain their grip. The right wrist moves outward from 240 to 411 at nearly constant height. Keep colors off at rest, glutes and hamstrings on the tuck, deltoids on the hover. |
| [`pull-up`](http://localhost:5173/?motion=pull-up&t=0.35&view=back) | 0 | Draw down 0, pull 0.6, hold 1.8–2.5, lower to 4.4. Clavicle elevation drops from 26° to 10° with elbow flexion still 17°. Emphasize lats first, moving upper traps to secondary with grip and abdominals. Biceps join at 0.6. The rig has only an upper trapezius zone. |
| [`single-arm-dumbbell-row`](http://localhost:5173/?motion=single-arm-dumbbell-row&t=1.35&view=three_quarter) | 0 | Pull right 0, top hold 1.35–2, lower to 4. Add the supporting left triceps to the effective secondary lists, as in the clip summary. Left palm stays within 0.02 of the bench. Allow the guide’s 6° chest turn over steady hips. |

## Unchanged controls

| Replay | Before | Why keep it |
| --- | ---: | --- |
| [`dumbbell-hammer-curl`](http://localhost:5173/?motion=dumbbell-hammer-curl&t=1.7&view=three_quarter) | 0 | Both neutral grips curl at 0. Elbows stay at 122° through 1.4–2 before lowering to 3.8. |
| [`half-kneeling-landmine-press`](http://localhost:5173/?motion=half-kneeling-landmine-press&t=3&view=side_right) | 0 | Right hand presses at 0 over the padded right knee, left foot forward. Serratus replaces triceps alongside deltoid during the 2–4 hold. Lower to 6. |
| [`kneeling-suspension-triceps-extension`](http://localhost:5173/?motion=kneeling-suspension-triceps-extension&t=1.7&view=side_right) | 0 | Both elbows extend from 86° to 12° at 0–1.4. Hold to 2, reset under the straps to 3.8. |
| [`push-up`](http://localhost:5173/?motion=push-up&t=3.05&view=side_right) | 0 | Lower 0, bottom hold 1.65–2.15, push up to 4. Palms stay down. Serratus returns to primary at 3.05 as the shoulder blades spread. |
| [`suspension-overhead-push-up`](http://localhost:5173/?motion=suspension-overhead-push-up&t=1.5&view=side_right) | 0 | Both wrists rise 277 in the overhead press from 0. Hold 1.4–2, reset to 3.8 with both handles. |
| [`trx-suspension-row`](http://localhost:5173/?motion=trx-suspension-row&t=2.3&view=three_quarter) | 0 | Pull 0, hold 1.45–2, lower to 4. Scapular protraction changes from 14° to −16° on the pull. Grip joins lats as primary during lowering. |
| [`wall-push-up`](http://localhost:5173/?motion=wall-push-up&t=2&view=side_right) | 0 | Lean in 0, hold 1.9–2.3, push away through 4.2. Heels stay down and both hands remain on the wall. |

## Learn, guides and review decisions

The 24 new Learn sequences and four existing ones are all drafts. The landmine press and three suspension clips still have no teaching sequence. Learn uses a right view for the kettlebell row, floor hover and horizontal band row, front for the eccentric curl and high row, and top for the wide press and the opening, pause and closing steps of the abduction clip. These angles show the working elbow, both hands or the grip change. They leave the default camera lists intact.

Check the pull-up guide as the shoulders move first, then the elbows bend. At 2.5 it asks when the arms straighten. The scapular pull-up guide keeps the long-arm focus. The single-arm row guide follows the small chest turn. All three still track their phases in both directions. None of the 32 offers a comparison. As controls, replay wall slide against forearm wall slide at 1.5, 3, 4, 1.5 and 3 (Slide up / Slide, Slide down / Pause, Slide down / Lower). Check the hypothetical mini squat at 1, 2, 1 and 2 (Bend / Rise) and jump back to each comparison moment.

**For human review**, confirm the lat emphasis during the pull-up draw and the secondary support-side triceps in the dumbbell row. Colors are coaching choices. The pose alone cannot establish muscle force. The [separate contact review](pushing-pulling-support.md) covers the platform, the timing of assistance in the curl, floor support and two small bench gaps. No joint, prop or contact was changed to fit an instruction.

## Remaining queue

See the [shoulder strength review](cue-timing-shoulders.md#remaining-queue) for the next batch and updated counts.

Counts are **warnings / distinct clips**. The 21 unique endpoints included 18 with both a new cue and label, three with a new cue only. Nineteen clips had both a reading-time and an endpoint warning. Eight clips triggered one or both motion warnings.

| Screen | Family before | Family after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 3 / 3 | 0 | 54 / 51 | 51 / 48 |
| Moving setup | 8 / 8 | 0 | 108 / 107 | 100 / 99 |
| Unique loop endpoint | 21 / 21 | 0 | 398 / 398 | 377 / 377 |
| Over four words per second | 67 / 20 | 0 | 2,090 / 495 | 2,023 / 475 |
| **Total** | **99 / 22** | **0 / 0** | **2,650 / 503** | **2,551 / 481** |

**162 timing candidates remain, including 61 highlight checks**, down from 177 and 64. On the merged baseline the [source comparison](../../scripts/audit_cue_timing.py) gives 470 identical, 44 other edits and 106 revised phases among the original 620. This updates the 471 / 43 split in the hinge report. After this pass the counts are 450, 41 and 129, plus 15 additions. Unchanged phases account for 98 late and 57 partly late clips (562 starts, 57 highlight checks). Of these 155, 31 have other edits. Add the seven [revised cases](cue-timing-635.md#revised-phases) outside family 2, four with highlight checks. Keep the three judgment calls separate. The 151 moving hold or setup warnings span 109 clips and include intentional efforts.

**Next, family 5, shoulder strength.** Review 37 clips, 13 original candidates plus `seated-scapular-depression` (0–1.4 and 2–3.8), and 105 warnings in 27 clips. These include 21 moving warnings, 27 clips with lost text and 27 with long cues. Check the colors in `seated-external-rotation-curl` and `zero-curl-external-rotation`. At 4–5.6 preserve the outward rotation while the elbows extend.

## Verification

Run from the repository root with the [build prerequisites](../../README.md). Use the viewer on port 5173 for the replay links.

```sh
npm --prefix viewer ci
make validate build viewer-lib viewer-build test test-parity viewer-test
python3 -m unittest discover -s scripts/tests
python3 scripts/audit_cue_timing.py --ref 80921a0 > dist/push-pull-before.csv
python3 scripts/audit_cue_timing.py > dist/push-pull-after.csv
python3 scripts/audit_cue_timing.py --families
python3 scripts/validate.py --warnings
node scripts/audit/run.mjs $(awk -F, '$2 == 4 {print $1}' dist/push-pull-after.csv)
npm --prefix viewer run dev
```

- Run the [parsed comparison](cue-timing-635.md#check-the-motion-data) with `sources("80921a0"), sources(None)`, 6,838 keys and `best_view` added to the allowed key fields. All 248 family keys, including 164 in the 25 edits, match outside labels, cues, highlights and Learn views. Only descriptions and teaching differ elsewhere. Times, easing, loops, paths, grips, supports and equipment all match.
- A temporary launcher ran the unmodified Blender compiler in five batches at a time. After the full baseline build, the figure and all 32 family clips were rebuilt. Each GLB matched its original byte for byte. Use `cmp` on the corresponding files from each build. The other 603 used the baseline exports after confirming identical sources and figure. Both manifests matched the runtime builder. The [focused tests](../../scripts/tests/test_cue_timing.py) fail on seven original cases and pass on the edits.
- Headless Playwright ran each original and edited clip at 1× through the wrap with props visible. Match label, cue and both muscle lists against the manifest on every rendered frame. Scrub backward through keys and midpoints including endpoints (464 seeks per pass). On the edited build, step back and forward at each nonzero key (432 steps), wrap each playable phase (109), and check Learn setup, camera, automatic stop just before the next boundary (97) and finish. Software rendering limits wall-clock speed. The before/after galleries use matched frames with captions taken from the viewer. Opened all 50 replay links across both reports and checked the loaded clip, time, camera and paused state.
- The standard family audit covered 8,842 samples, with no automatic flags and eight clips with uncertain support (the platform, scapular pull-up, pullover and five floor clips). It does not cover every contact. Use the [additional measurements](pushing-pulling-support.md#recheck) for hands, floor clearance and weight overlap.
- Validation, both viewer builds, Blender verification and solver parity passed. Across 635 clips the maximum differences were 0.194 mm, 0.253° and 0.0072 for corrective shapes. All 48 Python and 329 viewer tests passed. The compiled audit suite passed 97 tests and skipped two controls requiring historical exports for #219 and #220.
