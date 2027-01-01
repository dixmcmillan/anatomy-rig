# Residual timing and contact triage

[Contact review #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Cue review #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Source at cbcbbfc](https://github.com/dixmcmillan/anatomy-rig/tree/cbcbbfc248e54551433a94e6c80cd26dc67d83d2)

**Start with the hands.** In five floor clips, only fingertips reach floor level at the poses below. Two explicitly call for palms. In five loaded clips a little finger intersects a dumbbell collar and head at every sample. The standing stick also passes deep into the hand. These findings survive checks between keys, even though the standard scan flags only five seat slides across the 16 target clips.

**55 timing warnings in 29 of 635 clips.** Four describe intentional movement. Fifteen flag short directions or instructions about when to stop. The remaining 36 warrant a reading or loop review in 11 squats and steps. None of the warnings alone establishes a late instruction. No edits to playback or movement data. All real-time cadence decisions remain open.

## Physical review in the viewer

Start the [local viewer](#reproduce) with props visible. Links pause at seconds from the start. Left and right belong to the figure. Distances are in mm. Positive clearance means a gap, negative means penetration. The ranking weighs certainty of a mismatch, persistence and the role of the support. It does not estimate load or risk.

1. [Floor supports](#palms-and-fingertips) with explicit palm intent first. Decide whether the other hand supports should also be flat.
2. [Dumbbell fit](#dumbbells) at the little finger. Start with the suitcase march and radial deviation. Compare the three wrist extensions from below, looking at the collar beside the little finger. Use the measurements for small gaps or crossings hidden by the fingers.
3. [Stick, poles and clubs](#stick-poles-and-clubs). Inspect the standing grip through the turn, then the two constant fits.
4. [Finger paths](#finger-paths). Check whether the thumb visibly cuts through the index during release.
5. [Seat and foot transfers](#seat-and-foot-transfers). Inspect local skin travel and near-floor settling before considering any new constraint.
6. [Brief toe brushes](#toe-brushes). Check at floor level, separately from the hover.

### Palms and fingertips

The standard scan groups the whole hand, so fingertip contact can hide a palm gap. The [floor report from #292](cue-timing-floor-transitions.md#physical-review) already measured palm gaps at these five poses. Here the palm column extends that check across each clip using only vertices led by `hand` or `palm` bones. At **each pose in the table**, only distal index and middle finger vertices come within 2 mm. A tip stays within 2 mm throughout each support. The thumb also comes close elsewhere in the crab reach.

| Low view and pose | Palm at pose (range) | Lowest finger | Decision from source |
| --- | ---: | ---: | --- |
| [Oblique sit with reach, 3.4](http://localhost:5173/?motion=oblique-sit-with-reach&t=3.4&view=-1.38_0.11_0.419_-0.714_0.06_0.199) | 16.10 (16.10–16.11) | −0.03 | **Mismatch.** The [description](../../motions/oblique-sit-with-reach.json) specifies the right palm. The right hand pin holds through the left reach. |
| [Beast to loaded beast, 2.4](http://localhost:5173/?motion=beast-to-loaded-beast&t=2.4&view=-0.89_0.11_0.772_-0.219_0.06_0.552) | 14.92 (14.77–14.92) on both sides | −1.15 both | **Mismatch.** [Authoring guidance](../authoring-motions.md) specifies flat palms for `hands_and_feet`. Both stay raised through rock, pause and return. |
| [Bear sit-through, 2.78](http://localhost:5173/?motion=bear-sit-through&t=2.78&view=-0.89_0.11_0.744_-0.218_0.06_0.524) | 16.10 (16.07–16.11) | +0.04 | Right hand pinned while the left lifts. Seven tip vertices remain near the floor. Check the base of support during the sweep. |
| [Tripod weight transfer, 3.5](http://localhost:5173/?motion=tripod-weight-transfer&t=3.5&view=-0.89_0.11_0.766_-0.221_0.06_0.546) | 16.06 (16.06–16.08) | −0.04 | Right hand and left foot pinned. Right shin +0.96 at the forward pause. The cue asks for a brace. |
| [Crab reach, 2.75](http://localhost:5173/?motion=crab-reach&t=2.75&view=-0.87_0.11_-0.028_-0.198_0.06_-0.368) | 15.40 (14.61–15.40) | +1.46 | Both feet pinned. The description names the supporting hand as the left arm reaches overhead. Only two right finger vertices stay within 2 mm for the entire clip. |

For the last three, hand support is explicit but palm area is unspecified. The [modified 90/90 lift at 1.6](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=1.6&view=-0.96_0.1_-0.49_-0.29_0.06_-0.2) has the same pattern with both hands pinned behind the hips (+16.12 on each side). Contrast [high oblique sit at 3](http://localhost:5173/?motion=low-to-high-oblique-sit&t=3&view=-1.18_0.11_0.465_-0.511_0.06_0.245), right palm +0.35. The [crawl repair](crawl-and-stand.md) still gives +0.43 at the [supporting left palm at 1.067](http://localhost:5173/?motion=crawl-in-place&t=1.067&view=0.827_0.125_0.682_0.2_0.105_0.51).

### Dumbbells

**Confirmed geometry defects.** The weight belongs in the hand. The little finger crosses the rigid stops beside the handle. Hand triangles intersect both pieces at every sample, including during the reversal. The opposite ends clear. Values below are the deepest signed vertex distances. Counts are per hand, per pose.

| Grip and close view | Samples | Collar / head | Evidence |
| --- | ---: | ---: | --- |
| [Dumbbell suitcase march, 0.8](http://localhost:5173/?motion=dumbbell-suitcase-march&t=0.8&view=-0.84_1.09_0.12_-0.29_0.88_-0.02) | 193 | −6.81 / −1.81 | Right grip 80. 63 / 20 vertices inside. The ring finger also reaches 14.51 into the handle. |
| [Banded farmer side steps, 0.85](http://localhost:5173/?motion=banded-farmer-side-steps&t=0.85&view=-0.88_0.66_0.27_-0.39_0.87_-0.01) | 370 | −6.16 / −1.16 | Both grips 76. 53 / 13 vertices on each hand. Recheck both, even after the [foot repairs](../motion-audit/gait-contacts.md). |
| [Radial deviation](http://localhost:5173/?motion=eccentric-dumbbell-radial-deviation&t=1.5&view=-0.62_1.14_0.92_-0.31_0.92_0.32), [wrist extension](http://localhost:5173/?motion=eccentric-dumbbell-wrist-extension&t=1.5&view=-0.19_0.65_0.84_-0.35_0.94_0.33) and [wrist flexion](http://localhost:5173/?motion=eccentric-dumbbell-wrist-flexion&t=1.5&view=0.05_1.18_0.92_-0.3_0.92_0.32), each at 1.5 | 265 each | −6.16 / −1.16 | Right grip 76, 53 / 13 vertices. Same fit thumb up, palm down and palm up, through lift and lowering. As in the farmer steps, thumb depth in the handle is 11.09. |

The [even-tempo extension at 2](http://localhost:5173/?motion=even-tempo-dumbbell-wrist-extension&t=2&view=-0.19_0.65_0.84_-0.35_0.94_0.33) and [isometric at 3.5](http://localhost:5173/?motion=resisted-wrist-extension-isometric&t=3.5&view=-0.19_0.65_0.84_-0.35_0.94_0.33) clear the closest collar by 1.35. Neither shows a collar or head crossing. The [seated pickup at 3.3](http://localhost:5173/?motion=seated-pick-up-to-stand&t=3.3&view=-0.979_0.896_0.099_-0.33_0.876_0.075) clears by 1.68. Its seat now clears the pad by only 1.73 at 1.6 and 1.18 at 5.1. Retire those earlier pickup leads.

### Stick, poles and clubs

- **Standing stick thoracic opener, high priority.** The [source](../../motions/standing-stick-thoracic-opener.json) pins a right grip at 1.29 m, with grip 75 and elbow input 8°. It explicitly teaches elbow bend. The [solved elbow from #287](../motion-audit/hip-support.md) ranges from 9.72° to 80.38°. Compare [start](http://localhost:5173/?motion=standing-stick-thoracic-opener&t=0&view=-0.91_1.37_0.93_-0.49_1.29_0.43), [hinge at 0.383](http://localhost:5173/?motion=standing-stick-thoracic-opener&t=0.383&view=-0.91_1.37_0.93_-0.49_1.29_0.43), [pause at 1.7](http://localhost:5173/?motion=standing-stick-thoracic-opener&t=1.7&view=-2.13_1.35_0.88_-0.23_1.12_0.38) and [return at 3.667](http://localhost:5173/?motion=standing-stick-thoracic-opener&t=3.667&view=-0.91_1.37_0.93_-0.49_1.29_0.43). At 0.383 the wrist has moved 33.91 from the start. The horizontal component is 33.43 and the drop along the pole is only 5.69. None of the 49 vertices initially inside the sleeve are among the 31 inside then. The thumb reaches 14.81 into the sleeve. On return the hand region reaches 16.75 into the sleeve and 13.17 into the shaft itself. **Changing contact and deep clipping** warrant review. Wrist travel alone overstates axial slip.
- **Supported soft-knee march.** [Right pole at 0.7](http://localhost:5173/?motion=soft-knee-march&t=0.7&view=-0.76_1.31_0.92_-0.285_1.24_0.421) and [left at 2.1](http://localhost:5173/?motion=soft-knee-march&t=2.1&view=0.76_1.31_0.92_0.285_1.24_0.421). Both grips stay at 70 without explicit surface pins. The same 28 vertices per side stay inside the sleeve across 169 samples. Wrist travel is below 0.01. Each thumb enters the sleeve by 9.25 and the shaft by 5.76. At 0.7 the right non-thumb finger groups clear the sleeve by about 19.79 or more. Check whether the fingers visibly wrap the pole. This is a stationary fit problem.
- **Club eccentric pronation.** [Standing pause at 3.65](http://localhost:5173/?motion=club-eccentric-pronation&t=3.65&view=-0.43_1.65_0.9_-0.28_1.18_0.33) compared with [seated concentric at 2.5](http://localhost:5173/?motion=club-concentric-pronation&t=2.5&view=-0.46_1.32_0.94_-0.3_0.92_0.33). Grip 81 keeps the thumb 10.86 inside the sleeve through the drop, pause and return. Counting every vertex inside gives 238. Requiring depth over 0.01 reproduces the earlier 237. One is only 0.003 inside. With grip 69 seated, 19 vertices enter the sleeve, reaching 4.98 at the palm. Both fits are constant. Review visible compression. The standing sleeve axis returns to its starting 10.67° from vertical. At [1.65 from the side](http://localhost:5173/?motion=club-eccentric-pronation&t=1.65&view=side_right) the free hand and head vertices are at least 57 apart.

### Finger paths

The [hand report from #288](cue-timing-hand-wrist-elbow.md) includes contact between fingers of the same hand. Check the **release** first. These counts sum both directions on the right hand. Depth is the largest distance from an inside vertex to the nearest opposing triangle.

| Close view | What changes | Decision |
| --- | --- | --- |
| Hand grip articulation, [pinch at 2.2](http://localhost:5173/?motion=hand-grip-articulation&t=2.2&view=0.01_1.76_0.94_-0.32_1.35_0.39), [closing at 3.85](http://localhost:5173/?motion=hand-grip-articulation&t=3.85&view=0.01_1.76_0.94_-0.32_1.35_0.39), [opening at 4.8](http://localhost:5173/?motion=hand-grip-articulation&t=4.8&view=0.01_1.76_0.94_-0.32_1.35_0.39) and [4.9](http://localhost:5173/?motion=hand-grip-articulation&t=4.9&view=0.01_1.76_0.94_-0.32_1.35_0.39) | Thumb/index count and depth go from 6 / 1.42 to 47 / 5.34, then 84 / 6.82 and 77 / 6.04. Zero at 4.4 and 5.2. Ring/little finger depth 2.43 at the closed fist at 4.4. | Pinch and fist contact are expected. The larger overlap appears **between** keys while opening an empty hand. Suspect a path defect. |
| [Finger tendon glide, full fist at 3](http://localhost:5173/?motion=finger-tendon-gliding-sequence&t=3&view=0.06_1.49_0.82_-0.3_1.13_0.34) | Thumb/index depth 4.06 at 2.25, 6.56 at 3 (67 vertices), 2.82 at 3.75. At 3 the thumb and middle finger also overlap by 2.82 (17). | Inspect compression around the fist before judging the transition to tabletop. |
| [Wrist tenodesis, 1.5](http://localhost:5173/?motion=wrist-tenodesis-motion&t=1.5&view=0.04_1.32_0.82_-0.35_0.95_0.34) | Thumb/index 20 / 3.55 at maximum wrist extension, zero at 0.75 and 2.25. | Loose curl intended. Lower priority unless visible. |

### Seat and foot transfers

The [slide detector](../../scripts/audit/scan.mjs) keeps the same vertices within ±6 of the floor, requires three or more for at least 0.15 s and reports the **least** horizontal travel. The flag threshold is 25. Rechecking at ±2 tests sensitivity to clearance. It does not change the detector.

| Seat window, low view | Travel | Same vertices within 6 / within 2 | Interpretation |
| --- | ---: | ---: | --- |
| Shin-box switch [0.4](http://localhost:5173/?motion=shin-box-switch&t=0.4&view=-0.73_0.12_-0.52_-0.14_0.05_-0.05) to [0.55](http://localhost:5173/?motion=shin-box-switch&t=0.55&view=-0.73_0.12_-0.52_-0.14_0.05_-0.05) | 26.88 | 3 / 1 | Opening both knees. The pelvis drops 123.87 → 106.68. Right thigh vertex 3282 stays lowest within 0.07 of the floor and moves 26.88. Both feet clear by over 21. **Local slip during a pivot** is plausible even without horizontal pelvis travel. |
| Modified 90/90 rollover 2.5 to [2.833](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=2.833&view=0.2_0.5_2.2_0_0.28_0) | 27.70 | 3 / 1 | Opening. One low pelvis vertex stays within 2 and moves 41.81. These four rows were read before both turns [took longer](../motion-audit/playback-review-2/README.md#follow-up-fixes), so their times no longer match the clip. |
| [3.5](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=3.5&view=0.74_0.13_-0.51_0.12_0.05_-0.05) to [3.733](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=3.733&view=0.74_0.13_-0.51_0.12_0.05_-0.05) | 28.08 | 3 / 1 | Folding right shin forward. Lowest changes from left thigh 8888 to pelvis 8889. Consistent with rolling plus some slip. At [3.2](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=3.2&view=front) both heels are −2.55. By 3.733 they clear by about 34 and 36. Only the open key calls for both heels in this turn. |
| 4.2 to [4.4](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=4.4&view=0.2_0.5_2.2_0_0.28_0) | 26.22 | 3 / 0 | Lowest changes from pelvis to left thigh. Strongest evidence of rolling. |
| 6.8 to [7.017](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=7.017&view=0.2_0.5_2.2_0_0.28_0) | 25.63 | 3 / 1 | Reopening. One pelvis vertex stays within 2 and moves 38.21. |

Horizontal pelvis travel stays below 0.01 through the seated portions of both clips. No three-point patch survives the tighter band across any listed interval. Keep the [pelvis and shin checks](../../scripts/audit/transition-contacts.test.mjs). Inspect visible dragging before constraining the seat further.

**Side-lying to sitting at bed edge.** Compare [4](http://localhost:5173/?motion=side-lying-to-sitting-at-bed-edge&t=4&view=0_0.18_1.32_0_0.09_0.51), [4.25](http://localhost:5173/?motion=side-lying-to-sitting-at-bed-edge&t=4.25&view=0_0.18_1.32_0_0.09_0.51) and [4.5](http://localhost:5173/?motion=side-lying-to-sitting-at-bed-edge&t=4.5&view=0_0.18_1.32_0_0.09_0.51). From 4 to 5 s the seat stays within 0.12 of the 372 mm bed top. Only the seat is pinned. *Lower feet* runs until 4.5. Right foot clearance falls 9.45 → 3.21 → 0.01, left 47.66 → 22.81 → 0.01. The right ankle moves 78.18 outward. Forcing a plant from 4 reproduces the old 61.76 slide, but the first four-point patch starts at 4.167 with the foot still 4.88 up. At ±2 the patch starts at 4.417 and moves only 15.56 through the stop. The current support text check measures less than 0.001 travel on each foot from 4.5 to 5. **Likely intentional repositioning while lowering.** Review the last fraction for a visible skim.

For comparison, [suitcase carry at 0.167](http://localhost:5173/?motion=suitcase-carry&t=0.167&view=-1.53_0.29_0.17_0_0.24_0.07) deliberately moves the stance foot backward to walk in place. The [gait tests](../../scripts/audit/gait-contacts.test.mjs) distinguish that motion from forward toe drag and require the [farmer gather at 2.55](http://localhost:5173/?motion=banded-farmer-side-steps&t=2.55&view=front) to lift the moving foot. Both pass on this revision.

### Toe brushes

In the bear sit-through the free right little toe is at −0.45 at [1.17](http://localhost:5173/?motion=bear-sit-through&t=1.17&view=0.94_0.1_-0.36_0.24_0.05_-0.11), reaches −0.50 at 1.1875 and dips to −0.64 at [4.4](http://localhost:5173/?motion=bear-sit-through&t=4.4&view=0.94_0.1_-0.36_0.24_0.05_-0.11). The toe clears the floor at 1.146 and 1.208, then at 4.375 and 4.438. At the [2.78 hover](http://localhost:5173/?motion=bear-sit-through&t=2.78&view=front) the lowest right foot point is the heel at +62.45. The left foot stays within 1.54 of the floor throughout. These are brief crossings under the 4 mm screen, with no evidence of sustained right foot support during the sweep.

## Timing decisions

The [validator](../../scripts/validate.py) reports **0 moving holds, 4 moving setups, 9 lost final texts and 42 long cues**. Long cues affect 25 IDs. The nine endpoint cases are all among those 25. The four moving setups are separate. This accounts for 55 warnings in 29 unique IDs. The tables below count each warning once. The reading screen combines consecutive identical label and cue pairs and counts cue words only, at four per second.

### Keep the action in four moving setups

| Pose | Flagged interval and evidence |
| --- | --- |
| [Neutral cervical rotation isometric, 0.75](http://localhost:5173/?motion=neutral-cervical-rotation-isometric&t=0.75&view=front) | *Set up* 0–1.5 moves the right shoulder through 23.9° of external rotation range. Nearest right hand to head vertex distance falls 75.8 → 44.8 → 2.2. The head stays centered. Resistance starts at 1.5. |
| [Pilates spine stretch forward, 5.1](http://localhost:5173/?motion=pilates-spine-stretch-forward&t=5.1&view=side_right) | *Sit tall* 4.75–6 cues the head back over the shoulders. Shoulder flexion drops 15°. The head moves back 105 and up 19 by 5.5 and stays there. |
| [Seated good morning, 4.3](http://localhost:5173/?motion=seated-good-morning&t=4.3&view=side_right) | *Sit tall* 3.125–5.5 means rise together. Hip flexion falls 133° → 87° and the head rises 213. |
| [Seated shin grab stretch, 7.4](http://localhost:5173/?motion=seated-shin-grab-stretch&t=7.4&view=front) | *Sit tall* 6.8–8 (5.2–6.4 before the [longer regrips](../motion-audit/playback-review/README.md#follow-up-slower-hands-in-the-shin-grab)) explicitly cues right hand release. Left elbow flexion changes 65°. Right hand to left shin vertex gap opens 1.7 → 135.4 → 268.2 while the head rises 132. |

### Preserve direction and stop conditions in 15 brief windows

[Four directional cues](cue-timing-boxing-jumping.md) each use two words. Keep the distinction during the playback reading check.

| Clip and window | Direction and measured movement |
| --- | --- |
| Boxing jab, [0.32–0.76](http://localhost:5173/?motion=boxing-jab&t=0.32&view=side_left) and [0.76–1.2](http://localhost:5173/?motion=boxing-jab&t=0.76&view=side_left) | *Straight out* then *Straight back*. Left wrist moves 396 forward then 396 back. The turn separates two 0.44 s instructions. |
| Boxing lead foot pivot, [0.36–0.68](http://localhost:5173/?motion=boxing-lead-foot-pivot&t=0.36&view=front) | *Shift left*. Pelvis moves 68 left during the heel lift. |
| Two leg snap down to stick, [1–1.375](http://localhost:5173/?motion=two-leg-snap-down-to-stick&t=1&view=side_right) | *Hips back*. Pelvis moves 185 back and 175 down. |

**Follow-up** · [All eleven rewritten with their limits kept](cue-timing.md#addendum-641-motions). The table below quotes the earlier cues.

The [other eleven cues](cue-timing-band-traction.md) are each *Pause* at **3.5–4.5**. All have identical endpoint DOFs. Maximum skin movement from the start at the midpoint and end is under 0.001. Each cue gives a limit on the preceding action. Keep the condition, and check whether it can be read before the return.

| Clip at pause | Words | Condition to retain |
| --- | ---: | --- |
| [elevated-foot-hip-flexion-posterior-pull](http://localhost:5173/?motion=elevated-foot-hip-flexion-posterior-pull&t=3.5&view=side_right) | 5 | Stop before the hip pinches. |
| [elevated-foot-lateral-hip-distraction](http://localhost:5173/?motion=elevated-foot-lateral-hip-distraction&t=3.5&view=front) | 6 | Come up if the hip pinches. |
| [half-kneeling-hip-flexor-anterior-pull](http://localhost:5173/?motion=half-kneeling-hip-flexor-anterior-pull&t=3.5&view=side_right) | 5 | Stop for pinching or discomfort. |
| [half-kneeling-lateral-hip-distraction](http://localhost:5173/?motion=half-kneeling-lateral-hip-distraction&t=3.5&view=front) | 6 | Back off if the groin pinches. |
| [posterior-hip-capsule-stretch-lateral-pull](http://localhost:5173/?motion=posterior-hip-capsule-stretch-lateral-pull&t=3.5&view=front) | 9 | Stop before the pelvis rolls or the groin pinches. |
| [quadruped-internal-rotation-bias-lateral-hip-distraction](http://localhost:5173/?motion=quadruped-internal-rotation-bias-lateral-hip-distraction&t=3.5&view=front) | 6 | Ease forward if the groin pinches. |
| [quadruped-rock-back-inferior-posterior-pull](http://localhost:5173/?motion=quadruped-rock-back-inferior-posterior-pull&t=3.5&view=side_right) | 5 | Stay short of any pinching. |
| [quadruped-rock-back-lateral-hip-distraction](http://localhost:5173/?motion=quadruped-rock-back-lateral-hip-distraction&t=3.5&view=front) | 6 | Ease forward if the groin pinches. |
| [squat-lateral-hip-distraction](http://localhost:5173/?motion=squat-lateral-hip-distraction&t=3.5&view=front) | 9 | Pause at a comfortable depth, before any groin pinch. |
| [standing-hip-extension-anterior-pull](http://localhost:5173/?motion=standing-hip-extension-anterior-pull&t=3.5&view=side_right) | 5 | Stop before your back arches. |
| [supine-knee-to-chest-inferior-pull](http://localhost:5173/?motion=supine-knee-to-chest-inferior-pull&t=3.5&view=side_right) | 8 | Stop if the front of the hip pinches. |

### Review 27 reading windows and nine loop endings

These 11 clips account for the [remaining squat and step warnings](cue-timing-635.md). Each **label start–end (words)** is one reading warning. Each timed Reset in the last column adds one endpoint warning. All nine have a unique *Reset* label and cue at duration. In these nine loops the opening and closing poses match within 0.001 across all vertices. Ordinary looping gives that text no interval. A paused endpoint is a different case.

At normal speed, begin with the lateral heel tap (11 words in 0.375 s), the elevated split squat reset (12 in 0.5 s) and the supported squat settle (10 in 0.5 s). Watch the wrap with labels on at 1×. Check whether the lost setup is already clear before deciding where it belongs. The elevated split squat and Spanish squat each have a **visible** reset with a reading warning only.

| Clip at a flagged start | Reading windows | Pose evidence | Hidden Reset at duration |
| --- | --- | --- | --- |
| [forward-step-down, 0](http://localhost:5173/?motion=forward-step-down&t=0&view=side_right) | Lower 0–3 (13) | Right foot drops from 174 to 3 while the left remains at step height 125. | 5 · Stand on the left leg on a low step. |
| [front-foot-elevated-deep-split-squat, 6](http://localhost:5173/?motion=front-foot-elevated-deep-split-squat&t=6&view=side_left) | Lower 0–1.25 (13) · Move forward 1.25–2.625 (13) · Pause 2.625–3.375 (12) · Reset 6–6.5 (12) | Pelvis travels forward 138 then 153. Left knee flexion increases 57° → 97° → 128°. Pause and Reset are still. | None |
| [hand-supported-mini-squat, 3.75](http://localhost:5173/?motion=hand-supported-mini-squat&t=3.75&view=front) | Lower 0–1.625 (11) · Pause 1.625–2.375 (10) · Stand 2.375–3.75 (9) · Settle 3.75–4.25 (10) | Knees bend 8° → 39°, pause, straighten and settle at 8°. | 4.25 · Stand with both feet flat and the right hand on the pole. |
| [lateral-step-down, 2](http://localhost:5173/?motion=lateral-step-down&t=2&view=front) | Lower 0–2 (12) · Heel tap 2–2.375 (11) · Rise 2.375–3.875 (13) · Balance 3.875–4.5 (9) | Right foot goes 117 → 0.6 → 117 with a stationary tap and balance. | 4.5 · Keep the right foot off the step. |
| [lateral-step-up, 0](http://localhost:5173/?motion=lateral-step-up&t=0&view=front) | Step up 0–2 (10) | Right foot lifts 175. Left remains at 125. | 5 · Place the left foot on the step with the right beside it. |
| [mid-range-squat-isometric, 0](http://localhost:5173/?motion=mid-range-squat-isometric&t=0&view=side_right) | Descend 0–2 (10) | Knee flexion increases 4° → 52°. Pelvis drops 92. | 9 · Set the feet just outside hip width. |
| [reverse-step-up, 3.25](http://localhost:5173/?motion=reverse-step-up&t=3.25&view=side_right) | Rise 0–1.25 (10) · Step back 1.25–3.25 (13) · Stand 3.25–4 (8) · Reach 4–6 (13) · Lower 6–7.25 (12) | Right foot stays at 100. Left goes from floor to 95, onto the step at 100, pauses, then reverses. | 7.25 · Keep the whole right foot on the step. |
| [single-leg-mini-squat, 0](http://localhost:5173/?motion=single-leg-mini-squat&t=0&view=front) | Bend 0–2 (11) | Right foot stays down. Left clearance grows 96 → 129. | 5 · Balance on the right foot with the left knee bent. |
| [slow-eccentric-squat, 5.5](http://localhost:5173/?motion=slow-eccentric-squat&t=5.5&view=side_right) | Rise 4–5.5 (12) · Stand 5.5–6 (7) | Pelvis rises 385 in 1.5 s and stays still. | 6 · Keep both feet flat and the arms forward. |
| [spanish-squat, 6.5](http://localhost:5173/?motion=spanish-squat&t=6.5&view=side_right) | Sit back 0–2.5 (11) · Stand 4.5–6.5 (9) · Reset 6.5–7 (9) | Pelvis moves back 363 and down 418, reverses on the rise, then rests. | None |
| [wall-squat, 3.25](http://localhost:5173/?motion=wall-squat&t=3.25&view=side_right) | Hold 3.25–4.75 (11) | The wall cue spans an unchanged bent-knee pose. | 7.375 · Keep a slight bend in both knees. |

## Reproduce

Use a matching [build](../../Makefile) and viewer library. This study reused two locally cached builds. Both source trees matched the tracked motions, rig, schemas and compilation scripts. Rebuilding the runtime manifest from source matched all 635 entries. SHA-256 matched for every GLB between the two caches and the copies sampled here. This checks reuse, without an independent Blender rebuild. A matching slim manifest alone cannot verify pose inputs.

From the repository root, the [standard scan](../../scripts/audit/README.md) below replaces local audit summaries with the selected subset. It sampled 4,597 poses. For the links, run `make sync-viewer-assets` after building, then `npm --prefix viewer run dev -- --port 5173 --strictPort`.

```sh
python3 scripts/validate.py --warnings
AUDIT_JOBS=1 node scripts/audit/run.mjs \
  shin-box-switch modified-90-90-liftoff-rollover side-lying-to-sitting-at-bed-edge \
  bear-sit-through beast-to-loaded-beast crab-reach oblique-sit-with-reach tripod-weight-transfer \
  standing-stick-thoracic-opener soft-knee-march dumbbell-suitcase-march banded-farmer-side-steps \
  club-eccentric-pronation eccentric-dumbbell-radial-deviation \
  eccentric-dumbbell-wrist-extension eccentric-dumbbell-wrist-flexion
node scripts/audit/support-intent.mjs side-lying-to-sitting-at-bed-edge
node --test --test-concurrency=1 scripts/audit/{transition-contacts,crawl-and-stand,gait-contacts,hip-support}.test.mjs
```

Temporary scripts used the repository readers below. The viewer share parser accepted all 77 local links and each linked pose loaded from its GLB. Camera visibility and reading speed still need human review.

1. In [geometry.mjs](../../scripts/audit/geometry.mjs), use `loadClip` and `skinReader`. At each [timeline](../../scripts/audit/scan.mjs) sample (keys, frames and half frames), set `action.time`, call `mixer.update(0)`, update scene world matrices and read the skin. Add the exact linked times for spot checks. Scanner windows above are rounded to milliseconds. For timing, sample each warned interval at its keys, midpoint and end. Compare hidden loop endpoints to time zero.
2. Use world Y for floor height, XZ for travel and the first skin influence for bone groups. Retain vertex indices when comparing patches. For the bed, run `sliding` on the right foot from 4 with contact forced on, then repeat with a 2 mm band. Check the seat inside the bed footprint separately. Reported hand-to-body gaps use nearest vertex pairs.
3. Update [viewer props](../../scripts/audit/equipment.mjs) and their world matrices after each seek. Apply [convex](../../scripts/audit/solids.mjs) to the grip sleeve and shaft separately for poles, only the sleeve for clubs, and all five pieces per dumbbell. Take the minimum signed distance over holding-hand vertices. Check hand triangles with `intersectsTriangle` for both heads and collars. Compare with the earlier [gait report from #289](cue-timing-gait-carries.md) and [hand](cue-timing-hand-wrist-elbow.md) findings.
4. For fingers, keep faces with all three vertices assigned to one digit. Run `insideCount` both ways at keys and midpoints, retaining the passing vertices for depth. Add 0.1 s increments from 4.4 to 5.4 in the hand sequence. Open group boundaries can miss intersections. Discrete samples can miss brief contacts. Geometry cannot establish pressure, acceptable tissue compression or reading comfort.
