# Neck cues

[Cue review #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Previous family](cue-timing-knee-thigh.md#remaining-queue) · [Physical questions](#physical-questions-for-221) · [Remaining queue](#remaining-queue)

**17 clips checked, 15 edited, one intentional warning.** At [76db3a3](https://github.com/dixmcmillan/anatomy-rig/tree/76db3a3) all 17 sources matched the [original neck review](cue-timing.md#10-neck). The efforts and returns were on time, but three labels announced contact early. Fifteen loops skipped their only Reset instruction. Each now repeats the opening text and highlights at the endpoint. Draft Learn steps preserve setup and finish checks.

![Matched viewer frames before and after the edits. The hand approaches the cheek and forehead, the head turns down and left, and upper back highlights return at the wall tuck endpoint.](cue-timing-neck.jpg)

Pairs use the same time, camera and props. Captions reproduce the viewer text. Times are seconds, distances are millimetres and sides belong to the figure. The links pause a [local viewer](#verification).

## A still head can be working

Start at [0.75, Front](http://localhost:5173/?motion=neutral-cervical-rotation-isometric&t=0.75&view=front). The right hand, on screen left, is still 44.7 mm from the head. **Set up** correctly covers the approach at 0–1.5. Its cue drops from ten words to five. The shoulder turns 23.9°, enough to trigger the remaining warning.

At [3, Resist](http://localhost:5173/?motion=neutral-cervical-rotation-isometric&t=3&view=front) the figure tries to turn right. The head stays centered for the entire clip. Both upper trapezius zones and the spinal erectors join the right arm only at 1.5–4.5. The hand moves away at [4.5–6.5](http://localhost:5173/?motion=neutral-cervical-rotation-isometric&t=5.5&view=front).

The two controls keep their existing lessons. In [seated rotation](http://localhost:5173/?motion=seated-cervical-rotation&t=2.5&view=front) the head turns 49° right, holds at 2–3 and returns by 5. In [seated chin tuck](http://localhost:5173/?motion=seated-chin-tuck&t=3&view=side_right) the head joint slides back 28.7 mm with the face level, holds at 2–4 and returns by 6.

The other three right-hand isometrics now read **Reach at 0, Resist at 2, Release at 5 and Reach again at 7**. The arm and back highlights already followed that sequence. The live cues ask for a still head. Learn keeps the breathing reminder.

| Reach at 1 | Hand clearance (mm) | Effort at 2–5 and Learn view |
| --- | ---: | --- |
| [Extension](http://localhost:5173/?motion=seated-cervical-extension-isometric&t=1&view=three_quarter) | 119.9 | The [rear view](http://localhost:5173/?motion=seated-cervical-extension-isometric&t=3.5&view=back) shows the hand resisting a backward press. |
| [Flexion](http://localhost:5173/?motion=seated-cervical-flexion-isometric&t=1&view=side_right) | 79.3 | Press forward. Right Side shows the hand approaching the forehead. |
| [Side bend](http://localhost:5173/?motion=seated-cervical-side-bend-isometric&t=1&view=front) | 86.9 | Press sideways to the right. Front shows the head staying upright. |

## Other 11 clips

| Replay | What to watch |
| --- | --- |
| [Levator](http://localhost:5173/?motion=levator-scapulae-stretch&t=1.5&view=front) and [upper trapezius](http://localhost:5173/?motion=upper-trapezius-stretch&t=4&view=front) | Both keep the right shoulder low, hold 2–6 and return by 8. The first turns 35° left and bends 20° forward. Front in Learn makes the turn visible. The second tilts 23° left while facing forward. |
| [Scalenes](http://localhost:5173/?motion=scalene-stretch&t=3&view=front) | Tilt 21° left and look 9° up. Keep hands still. The left upper trapezius highlight drops during the 2–4 hold. [At 6](http://localhost:5173/?motion=scalene-stretch&t=6&view=0.46_1.3_-0.81_0_1.15_0) the left upper trapezius and erectors now match the start. |
| [Retract and extend](http://localhost:5173/?motion=cervical-retraction-into-extension&t=3&view=side_right) | Retract to 1.5, look up 25° by 3, lower the gaze with the chin tucked, then release at 4.5–6. No top pause. Erectors are primary only during Look up. |
| [Look up](http://localhost:5173/?motion=seated-neck-extension&t=2.5&view=side_right) and [look down](http://localhost:5173/?motion=seated-neck-flexion&t=2.5&view=side_right) | The head pitches 26° up or 30° down. Both keep the 2–3 hold and return by 5. “Keep breathing.” replaces seven words in one second. |
| [Wall tuck](http://localhost:5173/?motion=standing-wall-chin-tuck&t=2.5&view=side_right) | Head clearance falls from 29.6 to 0.5 mm. Hold 1.75–3.25, then ease forward. Both upper trapezius highlights now match the start [at 5](http://localhost:5173/?motion=standing-wall-chin-tuck&t=5&view=0_1.52_-0.91_0_1.45_0). |
| [All fours](http://localhost:5173/?motion=quadruped-cervical-retraction&t=3&view=side_right) and [prone](http://localhost:5173/?motion=prone-neck-extension-to-neutral&t=3&view=side_right) | Keep looking down. On all fours the head joint rises 41.1 mm. Face down, the lowest head vertex rises from 1.6 to 31.8 mm. Hold 2–4, then lower to 6. |
| [Supine nod](http://localhost:5173/?motion=supine-chin-nod&t=3&view=side_right) and [head lift](http://localhost:5173/?motion=chin-tuck-with-head-lift&t=5&view=side_right) | Both start 0.9 mm above the floor. At 2–4 the nod stays within 2.6 mm while the lift clears 67.1 mm. During the lift’s return at 4–6, the tuck eases as the head lowers. The old cue put them in sequence. |

## Physical questions for #221

[Review leads](https://github.com/dixmcmillan/anatomy-rig/issues/221) on the unchanged [compiled skin](../../scripts/audit/geometry.mjs). Distances use hand vertices against triangles of the other region. A vertex sample can miss edge contact. The hand bone region excludes the fingers and only approximates the palm. Pressure is unknown.

![Unchanged right oblique views show the thumb near the forehead and the gap between the upper hand and chest.](cue-timing-neck-contacts.jpg)

- **Forehead and back of head.** The sole general scan flag was [flexion, right oblique at 3.5](http://localhost:5173/?motion=seated-cervical-flexion-isometric&t=3.5&view=-0.78_1.33_0.35_-0.02_1.28_0.065). Nine right hand vertices lay inside the head at 1.979–5.021. At 3.5 the deepest was a thumb vertex 1.6 mm inside, with the hand bone region 25.1 mm clear. In [extension, rear oblique at 3.5](http://localhost:5173/?motion=seated-cervical-extension-isometric&t=3.5&view=-0.7_1.31_-0.48_-0.07_1.24_0), six vertices lay up to 2.6 mm inside. Check the intended hand placement and whether the shallow overlap is visible.
- **Fingers or palm.** In [side bend at 3.5](http://localhost:5173/?motion=seated-cervical-side-bend-isometric&t=3.5&view=0_1.29_0.88_-0.045_1.25_0.025) and [rotation at 3](http://localhost:5173/?motion=neutral-cervical-rotation-isometric&t=3&view=-0.46_1.28_0.64_-0.06_1.23_0.055) the nearest fingertips clear the head by about 0.65 mm. The hand bone regions clear by 14.9 and 5.9 mm. Check whether fingertip support fits each demonstration.
- **Stacked hands.** [Scalene hold, right oblique at 3](http://localhost:5173/?motion=scalene-stretch&t=3&view=-0.78_1.2_0.3_0_1.145_0.06). The right hand is 3.2 mm from the trunk and the left 67.9 mm. The hands are 3.4 mm apart. Check whether the stack should touch. The revised text places them over the upper chest without promising both touch it.

## Remaining queue

Counts are warnings / affected clips. Categories overlap. The fastest of 52 intervals fell from 11 words in 1.5 seconds to four words per second. Twelve reach that limit.

| Screen | Neck before | Neck after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 0 | 0 | 30 / 27 | 30 / 27 |
| Moving setup | 1 / 1 | 1 / 1 | 72 / 71 | 72 / 71 |
| Lost endpoint | 15 / 15 | 0 | 241 / 241 | 226 / 226 |
| Long cue | 22 / 15 | 0 | 1,595 / 327 | 1,573 / 312 |
| **Any** | **38 / 15** | **1 / 1** | **1,938 / 329** | **1,901 / 315** |

The [previous queue](cue-timing-knee-thigh.md#remaining-queue) still has 122 timing candidates including 52 highlight checks, plus three judgment calls. **Next is family 11, spine mobility.** 23 clips, 131 warnings in 21. Nine old timing findings plus [seated shin grab](cue-timing-635.md#revised-phases) give ten candidates including five highlight checks. Start with cat-cow at 0.75 from the right. Thoracic flexion increases from 4° to 36° under Quadruped Neutral.

## Verification

Repeat the [library audit](cue-timing-635.md#repeat-the-audit) and [compiled checks](cue-timing-knee-thigh.md#verification) with family 10 and baseline `76db3a3`. For replay links, start the built viewer with `npm --prefix viewer run dev -- --port 5173 --strictPort`.

- **Source.** Across 6,858 keys the changes are confined to 15 drafts, one description, 42 cues, 21 labels, 13 Learn camera entries and two endpoint highlight lists. All 69 neck keys retain their times and poses. No family ID has a dedicated [guide or comparison](../../viewer/src/features.ts). The two new [regressions](../../scripts/tests/test_cue_timing.py) caught six baseline failures.
- **Exports.** A temporary batch runner used Blender 5.3.1 and the repository compiler for all 635 originals, resuming interrupted batches. Rebuilt the rig and 17 neck clips for the edits and reused the other 618. Both full manifests matched their sources. SHA-256 matched for the figure, mask, rig schema and all animations.
- **Geometry.** The [scan](../../scripts/audit/scan.mjs) matched across 5,081 poses per build, including half frames and all keys. Maximum seam displacement was below 0.001 mm. Three floor clips leave support unspecified, so the table above checks head clearance directly.
- **Playback.** Temporary headless Playwright checks used Chromium at 1× with props visible, reduced resolution and shadows off. On each build all 17 played through the seam. Checked both paused endpoints, 242 forward and reverse seeks to keys and midpoints, 104 single-frame steps, muscle lists and shader state. Started near each phase end to check all 52 wraps. Learn went from six steps to 52. Checked setup, step cameras, cues, automatic stops and finish checks, seeking near each stop. Also played all four isometrics and both controls through every Learn stop without seeking and stepped back to setup. All 27 replay links opened at the expected time and camera. Software rendering can take longer than the clip.
- **Checks.** Validation and Blender checks passed, including 224 prop clearances. Solver parity across 635 clips peaked at 0.194 mm, 0.253° and 0.0072 corrective weight. Passed 67 Python, 141 compiled and 337 viewer tests. The two historical controls passed separately with motion sources from `9dc46d3`. App and library builds, export checks and the package dry run passed with the existing Vite chunk size warning.
