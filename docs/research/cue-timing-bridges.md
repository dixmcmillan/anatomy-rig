# Bridges and hip strength

**28 of 37 clips changed.** In 18 clips, an instruction or label arrived after the action began. Three of those also needed earlier muscle highlights. Ten more had reading or loop problems. Five already matched playback. [Four still need a movement decision](#needs-a-movement-decision).

[Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [First batch and baseline](cue-timing-635.md) · [Remaining queue](#remaining-queue) · [Verification](#verification)

![Matched poses before and after the timing edits. The banded bridge shows the glutes during the lift. The hip thrust starts lowering and the wall sit rises before its loop ends.](cue-timing-bridges.jpg)

## What changed

Counts are **warnings / distinct clips** from the same [validator](../../scripts/validate.py) on the [#251 baseline](https://github.com/dixmcmillan/anatomy-rig/tree/9358e741ede0c8f6c42a8227537030b0caec95af) and on this batch. A clip can appear on several rows.

| Screen | Family before | Family after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 14 / 14 | 2 / 2 | 73 / 70 | 61 / 58 |
| Moving setup | 17 / 17 | 1 / 1 | 133 / 132 | 117 / 116 |
| Unique loop endpoint | 29 / 29 | 4 / 4 | 440 / 440 | 415 / 415 |
| Over four words a second | 96 / 31 | 15 / 4 | 2,255 / 544 | 2,174 / 517 |
| **Any** | **156 / 32** | **22 / 4** | **2,901 / 552** | **2,767 / 524** |

- **Timing.** Of 22 candidates, 18 had clear corrections. Three of five highlight checks could be resolved. The **55 late starts** include 50 of the 64 carried over from the original table, four in the revised sumo wall sit and one additional opening squeeze in seated ball adduction. The old table caught only the release in that clip. Four degrees of hip travel did not trigger the moving setup screen. The four deferred clips account for the other 14 original starts.
- **Warnings.** The 134 removed comprise 81 reading intervals, 25 endpoints, 12 moving holds and 16 moving setups. Before the edits, 27 loops lost both a cue and a label, two lost only a label, and 28 of the 29 had a long cue too. All four remaining loops lose both strings. The moving screens flagged 19 distinct clips before and three after.

Each edited loop repeats its opening label, cue and effective highlights on the last key. Setup and a finish check are available in Learn as **drafts**. No review status was granted. Left and right belong to the figure. Times are source seconds. The links pause the [local viewer](#verification).

## Late instructions

### Bridges and thrusts

| Review moment | What starts at each key |
| --- | --- |
| [`banded-glute-bridge`, 0.75 s](http://localhost:5173/?motion=banded-glute-bridge&t=0.75&view=side_right) | **0 Lift**, 1.5 Hold, 2.4 Lower to 4. The pelvis rises from 106 to 293 mm and the knees spread. Show both gluteus maximus zones with the medius pair during the lift. The erectors are secondary during the lift and return. Lumbar flexion goes from 2° to −14° and back. The hold keeps outward pressure without promising a straight back or full hip extension. |
| [`hip-thrust`, 2.15 s](http://localhost:5173/?motion=hip-thrust&t=2.15&view=side_right) | **0 Lift**, 1.8 Lower to 3.9. The pelvis reaches 476 mm and reverses immediately. The old Set up and Top took 0–0.4 and 1.8–2.5. Move the abdominal emphasis to the last part of Lift at 1.2–1.8, with “Ribs down.” Learn keeps two steps across nine keys. Both feet stay down. |
| [`sumo-wall-sit-hip-thrust`, 5.25 s](http://localhost:5173/?motion=sumo-wall-sit-hip-thrust&t=5.25&view=side_right) | **0 Slide down**, 1.8 Thrust, 3.1 Sit back, 4.3 Slide up to 6.2. The pelvis moves 92 mm forward and back between the two low positions. The knees open from 79° to 44.6° during the old Reset hips. Return to the shallow wall sit with both dumbbells in front. |
| [`balance-platform-band-bridge`, 2.9 s](http://localhost:5173/?motion=balance-platform-band-bridge&t=2.9&view=side_right) | **0 Lift**, 1.4 Hold, 2 Lower to 3.8. Hips flex from 73° to 45° and back. The old Hold covered the descent. Both feet are within 3 mm of the platform top at the keys. The [bridge repair](../motion-audit/bridge-top-position.md#balance-platform-band-bridge) has since taken the hips from 62° to 0.4°. |
| [`banded-single-leg-carry-hip-thrust`, 2.9 s](http://localhost:5173/?motion=banded-single-leg-carry-hip-thrust&t=2.9&view=side_right) | **0 Extend**, 1.4 Hold, 2 Hinge to 3.8. This one is standing. The right hip straightens from 53° to 3°. The left foot is 48 mm up at the pause. Keep the right glute highlighted. |
| [`bench-bridge-march`, 1.7 s](http://localhost:5173/?motion=bench-bridge-march&t=1.7&view=three_quarter) and [`elevated-bridge-march`, 2.9 s](http://localhost:5173/?motion=elevated-bridge-march&t=2.9&view=three_quarter) | **0 Lift right**, 1.2 Lower right, 2.3 Lift left, 3.5 Lower left to 4.6. The pelvis stays at 445 mm while the feet alternate. The free foot reaches 795 mm in the bench march and 658 mm in the elevated march. Return each foot before lifting the other. |
| [`single-leg-heel-dig-bridge`, 1.7 s](http://localhost:5173/?motion=single-leg-heel-dig-bridge&t=1.7&view=three_quarter) | **0 Lift**, 1.4 Hold, 2 Lower to 3.8. The left heel stays on the 417 mm bench. The right foot starts 118 mm above the pad and stays at least 111 mm clear. Keep the left hamstrings primary. |
| [`supine-hamstring-activation`, 0.7 s](http://localhost:5173/?motion=supine-hamstring-activation&t=0.7&view=side_right) | **0 Lift**, 1.4 Hold, 3.4 Lower to 5.2. Both heels are on the 417 mm bench. The pelvis rises 59 mm. The rise was 87 mm before the [low back repair](../motion-audit/low-back-curl/README.md). Show both hamstrings as primary from the first press through the hold, then secondary while easing off. |
| [`wall-bridge`, 2.9 s](http://localhost:5173/?motion=wall-bridge&t=2.9&view=side_right) | **0 Lift**, 1.4 Hold, 2 Lower to 3.8. The pelvis rises 131 mm. The feet are on the floor near the wall, unlike the wall heel press below. |

### Other hip strength

| Review moment | What starts at each key |
| --- | --- |
| [`seated-ball-adduction`, 5.1 s](http://localhost:5173/?motion=seated-ball-adduction&t=5.1&view=front) | **0 Squeeze**, 1.4 Hold, 4.2 Release to 6. The knee centers move from 684 mm apart to 630 mm, stay there under sustained effort, then move apart during the old Hold. Keep the pressure cue through the still interval. |
| [`seated-loaded-hip-flexion`, 1.7 s](http://localhost:5173/?motion=seated-loaded-hip-flexion&t=1.7&view=side_right) | **0 Lift**, 1.4 Hold, 2 Lower to 3.8. Right hip flexion goes from 90° to 116° and back. The left foot is planted. The right finishes 76 mm up. The right hand carries the weight beside the knee. A [second angle](http://localhost:5173/?motion=seated-loaded-hip-flexion&t=1.4&view=three_quarter) leaves load transfer to the thigh unclear. Defer that contact claim. |
| [`side-lying-bent-knee-abduction`, 0.7 s](http://localhost:5173/?motion=side-lying-bent-knee-abduction&t=0.7&view=front) | **0 Lift**, 1.4 Hold, 2 Lower to 3.8. Left hip abduction rises from −3° to 27°. The left knee stays at 93° as the knee and foot lift together. |
| [`side-lying-lateral-leg-raise`, 2.9 s](http://localhost:5173/?motion=side-lying-lateral-leg-raise&t=2.9&view=front) | **0 Lift**, 1.4 Hold, 2 Lower to 3.8. The left leg stays long at 4° of knee flexion as abduction changes from −5° to 31° and back. |
| [`side-lying-hip-ir-isometric`, 3.8 s](http://localhost:5173/?motion=side-lying-hip-ir-isometric&t=3.8&view=front) | **0 Lift**, 1.4 Hold, 3.8 Lower to 5.6. The top left ankle rises about 218 mm as external rotation goes from 12° to −20°. The knee stays still. Keep pressure against the block during the 2.4 s effort. The ankles remain separated on return. |
| [`standing-block-hip-abduction`, 0.7 s](http://localhost:5173/?motion=standing-block-hip-abduction&t=0.7&view=front) | **0 Lift**, 1.4 Hold, 2 Lower to 3.8. Right hip abduction increases from 17° to 39°. The left foot supports the movement. The returning foot comes within about 6 mm of the block. Cue the direction without promising a tap. |
| [`standing-slider-adduction`, 2.9 s](http://localhost:5173/?motion=standing-slider-adduction&t=2.9&view=front) | **0 Slide out**, 1.4 Hold, 2 Slide in to 3.8. The right foot slides and the left knee bends from 7° to 55°, holds, then straightens. The left hand stays on the pole. |
| [`wall-sit-hamstring-tuck`, 2.9 s](http://localhost:5173/?motion=wall-sit-hamstring-tuck&t=2.9&view=side_right) | **0 Tuck**, 1.4 Hold, 2 Release to 3.8. Tilt goes from 3° to −8° and back. The knees stay at 90° and pelvic height stays at 536 mm. Release the tuck while staying low. |

## Reading time and loop endpoints

These ten clips already had the right action sequence. In particular, a stable joint or a period of effort can be the point of a step. Preserve those steps even when the pose looks unchanged.

| Review moment | What to look for |
| --- | --- |
| [`banded-hip-abduction-bridge`, 1 s](http://localhost:5173/?motion=banded-hip-abduction-bridge&t=1&view=side_right) | Lift 0–2, hold 2–4, lower 4–7. Shorten the first two cues. Keep the instruction to ease the knees in during the descent. |
| [`banded-seated-hip-abduction-hold`, 3 s](http://localhost:5173/?motion=banded-seated-hip-abduction-hold&t=3&view=front) | Keep Press out, Hold and Release at 0, 2 and 5. Only the setup at the skipped 8 s endpoint needed a home in Learn. |
| [`bridge-march`, 4 s](http://localhost:5173/?motion=bridge-march&t=4&view=three_quarter) | Right foot lifts 0–2 and holds 2–3. Keep the full return cue at 3–6. Hips stay up and the left foot stays down. |
| [`hamstring-bridge-walkout`, 5.25 s](http://localhost:5173/?motion=hamstring-bridge-walkout&t=5.25&view=side_right) | Out from 0 in right, left, right, left order. Both heels down at 4–4.75. In from 4.75 in left, right, left, right order. Shorten nine cues but keep three steps. At each half-step the free foot clears the floor by 39 mm. Keep the opposite hamstrings primary and repeat the opening colors at 8.75. |
| [`heel-dig-with-block`, 3 s](http://localhost:5173/?motion=heel-dig-with-block&t=3&view=side_right) and [`wall-hamstring-activation`, 8 s](http://localhost:5173/?motion=wall-hamstring-activation&t=8&view=side_right) | Keep 0–1.8 Settle, then a heel press with no pelvic motion at 1.8–4. Hamstrings switch on at 1.8, the pelvis rises 32 mm at 4–6, stays up at 6–10, rolls down at 10–12 and releases at 12–13. Keep the bench and wall directions distinct. The description keeps the option of a shorter hold. The live cue continues to coach the full hold shown. |
| [`long-lever-heel-bridge`, 3 s](http://localhost:5173/?motion=long-lever-heel-bridge&t=3&view=side_right) | Keep 42° knees throughout. Shorten the lift at 0–2 and preserve pressure through the 2–5 hold. The heels stay down but the ankle centers travel about 20 mm, so the return at 5–8 avoids a promise of zero sliding. The [bridge repair](../motion-audit/bridge-top-position.md) has since pinned the heels, and the knees now go from 42° to 33° at the top. |
| [`standing-hip-abduction-hold`, 3 s](http://localhost:5173/?motion=standing-hip-abduction-hold&t=3&view=front) | Left leg out 0–2, hold 2–5, return 5–8. Keep the hold and return cues. Move the right-foot balance setup off the last key. |
| [`standing-hip-hitch`, 4.8 s](http://localhost:5173/?motion=standing-hip-hitch&t=4.8&view=front) | Dip 0–2, hitch 2–4.5, hold 4.5–5.25, level to 6.75. The left hip goes 36 mm below and above the right. Keep the right knee at 9° and the left foot clear. |
| [`wall-hip-abduction-press`, 5.5 s](http://localhost:5173/?motion=wall-hip-abduction-press&t=5.5&view=front) | Reach 0–1.5, press 1.5–5.5, release to 7. Keep the four-second effort and both gluteus medius highlights there. Learn keeps the raised left knee finish. |

**Five unchanged controls.** [`glute-bridge`, 3 s](http://localhost:5173/?motion=glute-bridge&t=3&view=side_right) already holds from 2 to 4. [`side-lying-clamshell`, 2 s](http://localhost:5173/?motion=side-lying-clamshell&t=2&view=front) closes immediately at 2. [`braced-slider-lunge-head-turn`, 2.5 s](http://localhost:5173/?motion=braced-slider-lunge-head-turn&t=2.5&view=side_left) turns left at 1.8 and starts rising at 3.1 while still looking left. [`wall-slider-hamstring-lunge`, 2.5 s](http://localhost:5173/?motion=wall-slider-hamstring-lunge&t=2.5&view=side_right) holds from 1.8 to 3.1 before the pull. [`quadruped-hip-sweep`, 4.5 s](http://localhost:5173/?motion=quadruped-hip-sweep&t=4.5&view=back) has a real kickstand interval until 1.2 and keeps the leg high through both sweeps and the pauses at 4.2, 7.2 and 10.2. The final two Lower intervals form one step.

## Needs a movement decision

**Follow-up** · [All four supports repaired and rechecked in playback](support-intent.md#bridges-and-step-contact). The observations below describe the earlier build.

The following four files are unchanged. Their 22 warnings include all remaining family flags. The two bridge clips also account for both outstanding highlight checks. Confirm the intended support before moving these instructions or colors.

![Support checks at the paused review times. The twist bridge loses left foot contact, the step bridge loses upper back support and both side-supported clips leave space above the step.](cue-timing-bridge-supports.jpg)

| ID and time | Intended support and observed motion |
| --- | --- |
| [`hip-flexion-twist-bridge`, 2.6 s](http://localhost:5173/?motion=hip-flexion-twist-bridge&t=2.6&view=three_quarter) | The setup asks for both feet planted. During the right knee lift and roll, the left foot is 34 mm up at 1.2 and **175 mm up at 2.6**. Both feet are still 25 mm up at 4, where the heel drive should begin. Check the [front view](http://localhost:5173/?motion=hip-flexion-twist-bridge&t=2.6&view=front) as well. The starts to revisit are 0 lift, 1.2 turn, 2.6 return, 4 bridge and 5.2 lower. The hamstring emphasis currently starts on the way down. |
| [`single-hip-step-bridge`, 1.6 s](http://localhost:5173/?motion=single-hip-step-bridge&t=1.6&view=side_left) | The upper back should stay on the step as the hips drop 0–1.6 and rise 1.6–2.8. The trunk is 3 mm from the step at the top but **69 mm clear at the low point**. Confirm the left load and back support. The two top intervals at 2.8 and 4.4 form one still hold to 5.2. The “10s” label describes a suggested final rep. The illustrated pause lasts 2.4 s. Revisit the hamstring emphasis that starts on the rise. |
| [`side-supported-hip-extension-adduction`, 2.6 s](http://localhost:5173/?motion=side-supported-hip-extension-adduction&t=2.6&view=three_quarter) and [`side-supported-hip-flexion`, 2.6 s](http://localhost:5173/?motion=side-supported-hip-flexion&t=2.6&view=three_quarter) | The upper left ankle should push down against the step. The nearest foot surface is **35 mm clear at 0 and 20 mm clear at 1.2, 2.6 and 3.8**. At 1.2–2.6 the lower right leg moves forward. The knee stays bent in the first clip and opens from 93° to 32° in the second. At 2.6–3.8 it holds still, then returns under Hold. Confirm the pressure point before cueing that hold or release. |

### Other contact and highlight limits

These observations concern specific instructions. The visible direction and timing of the movements are clear.

- In the [banded glute bridge at 0](http://localhost:5173/?motion=banded-glute-bridge&t=0&view=side_right), the old setup called for flat feet. Both soles are about 26 mm up at 0 and 4, but at floor height by 0.75. The revised instructions avoid claiming continuous heel contact. Defer the foot placement issue.
- In [seated ball adduction at 1.4](http://localhost:5173/?motion=seated-ball-adduction&t=1.4&view=front), “planted” can imply fixed feet. Each ankle center moves 32 mm inward from 0 to 1.4 and back out from 4.2 to 6. Both feet stay at floor level. Learn asks for feet down. Leave foot travel for support review. The [schema](../../schemas/rig-schema.json) has no adductor zone. The quadriceps highlights stay constant. This timing pass leaves muscle selection open.
- In [side-lying rotation at 5.6](http://localhost:5173/?motion=side-lying-hip-ir-isometric&t=5.6&view=front), the old return asked for ankles together. The feet finish about 74 mm apart. For comparison, the clamshell heels stay within 2 mm throughout the sampled poses. The [block is close to both knees](../motion-audit/post-repair/README.md) in the rotation, but lateral hip and lower shin loading remain uncertain. The new cue concerns the upper foot and knee only.

The [two twist squats and balancing hip dip](cue-timing-635.md#needs-a-movement-decision) remain separate support decisions.

## Remaining queue

**Follow-up** · [Hinges and deadlifts, playback evidence and updated queue](cue-timing-hinges.md)

**Next, hinges and deadlifts.** Family 3 still has 69 warnings in 13 of 18 clips. The six timing candidates below are leads from unchanged phases. Verify supports, prop paths and direction in the current exports before reusing the text.

| ID | Starts to inspect (s) | Highlight check |
| --- | --- | --- |
| [barbell-romanian-deadlift](http://localhost:5173/?motion=barbell-romanian-deadlift&t=2.9&view=side_right) | 0, 2.45 | Yes |
| `kickstand-hip-hinge` | 0, 1.5, 2.2 | Yes |
| `kickstand-kettlebell-deadlift` | 0, 1.6 | Yes |
| `alternating-loaded-hip-hinges` | 0, 1.7, 3, 4.7 | No |
| `supported-hinge-rotation-reach` | 0, 1.4, 2 | No |
| `supported-single-leg-dumbbell-rdl` | 0, 1.4, 2 | No |

The seven other warned IDs are `conventional-barbell-deadlift`, `kettlebell-windmill`, `one-arm-kettlebell-swing`, `seated-good-morning`, `single-leg-romanian-deadlift`, `suitcase-hip-hinge` and `two-handed-floor-to-waist-kettlebell-lift`. Preserve the intentional rise in `seated-good-morning` at 3.125–5.5.

**Library reconciliation.** The [first batch table](cue-timing-635.md#remaining-work-by-family) still applies to all other families. Replace only these two rows. The moving column counts warnings. Lost, Long and Any count clips.

| Family | Clips | Old | Reread | Color | Moving | Lost | Long | Any | Warnings |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2. Bridges and hip strength | 37 | 4 | 0 | 2 | 3 | 4 | 4 | 4 | 22 |
| **Total** | **635** | **185** | **7** | **70** | **178** | **415** | **517** | **524** | **2,767** |

**192 candidates remain**, down from 210, including 70 highlight checks, down from 73. The [audit script](../../scripts/audit_cue_timing.py) still finds 121 late and 64 partly late IDs with unchanged phases (652 original starts, 66 highlight checks). Of those 185, 38 have other source changes. Add the seven [revised cases](cue-timing-635.md#revised-phases) outside family 2, four with highlight checks. Keep the three judgment calls in that section separate. All 620 original IDs remain, with 489 identical sources, 47 other changes and 84 revised phases. The 15 additions are unchanged.

## Verification

Use the [build and viewer commands](cue-timing-635.md#check-the-viewer) and the [source comparison](cue-timing-635.md#check-the-motion-data) with `before, after = sources("9358e74"), sources(None)`. From the repository root, repeat the screening with the same validator.

```sh
mkdir -p dist
python3 scripts/audit_cue_timing.py --ref 9358e74 > dist/bridges-before.csv
python3 scripts/audit_cue_timing.py > dist/bridges-after.csv
python3 scripts/audit_cue_timing.py --families > dist/bridges-families.csv
python3 scripts/validate.py --warnings
python3 -m unittest scripts.tests.test_cue_timing
```

- Every warning type and count matched the validator per ID on both trees. The 37 clips have 201 keys. The 28 edits have 141. All 6,836 keys in the library matched after excluding only descriptions, teaching, labels, cues and key-specific highlights.
- A temporary launcher split the unmodified Blender compiler across five processes. The combined manifest in source filename order matched the [runtime builder](../../scripts/manifest_utils.py) applied directly to all 635 sources. All 37 freshly compiled family GLBs and the two controls matched the originals byte for byte. The browser used the same GLBs, mask, rig, source files and manifest entries as the full build.
- For support checks, read the [compiled skin](../../scripts/audit/geometry.mjs) at the keys and interval midpoints. Heights use world Y. For a step, measure the minimum distance from vertices of the named region to the solid box, accounting for its footprint. For stacked feet, measure from the upper foot vertices to the nearest triangles of the lower foot. Knee and ankle centers use the shin and hindfoot origins. Measurements are rounded to millimeters. Contact cannot establish force. Angles in this report are authored values.
- The [regression tests](../../scripts/tests/test_cue_timing.py) reproduced the starting errors in the banded bridge, supine hamstring lift and both hip thrusts. They check the cue labels against the direction of travel, the first lift highlights, the abdominal emphasis near the top and the wall sit between the thrust and the rise.
- Validation, Blender verification, viewer builds and solver parity passed across the 635-motion build. Maximum differences were 0.194 mm in position, 0.253° in rotation and 0.0072 for corrective shapes. All 42 Python tests and 315 viewer tests passed. The audit suite passed 74 tests and skipped two that require the old affected exports for #219 and #220.

### Playback checks

Headless Playwright ran all **37 original loops** and all **28 edited loops** in Chromium, including **93 phase loops and 93 Learn stops** on the edits. Both controls passed. The viewer ran at 1× on the clip timeline. Software WebGL took longer than real time. To repeat the checks manually, use the links above and these steps.

1. Open each linked moment on the original export. Scrub backward through all keys, including both endpoints. Play through the wrap. Check the displayed label, cue and both muscle lists against that revision's manifest.
2. Repeat on each edit, including a full loop from zero and a pause after the wrap. Scrub backward through every midpoint and exact key. From each marker, step back one frame with comma and forward with period. Check the previous and current instructions and colors. Enable Loop Phase 0.2 s before each boundary and verify the return to that phase's start.
3. Check the draft setup, play each Learn step to its automatic stop and check the finish text. Learn holds the completed step at the stop. Ordinary playback at the same boundary shows the next interval. Count consecutive keys with the same label as one step, including when the cue or highlights change.
4. None of these clips offers a motion guide or a comparison. As controls, open the [mini squat comparison](http://localhost:5173/?motion=mini-squat&t=2&view=side_right&compare=1). At 2 s the depth explanation replaces the cue. Scrub back to Bend at 1 s and jump to Rise at 2 s. In the [kettlebell goblet squat](http://localhost:5173/?motion=kettlebell-goblet-squat&t=1.65&view=side_right), keep the guide open from Bottom hold at 1.65 s to Stand at 2.3 s and back. The guide stays visible while the live cue and highlights change.
