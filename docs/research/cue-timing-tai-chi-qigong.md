# Tai chi and qigong cue timing

[Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Original review](cue-timing.md#22-tai-chi-and-qigong) · [635-clip audit](cue-timing-635.md) · [Physical review](#physical-review) · [Verification](#verification)

In **Wise Owl Looks Back**, both arms had already finished turning when the cue asked the viewer to open the palms. The instruction now appears as the head starts turning. During each still look, the cue reads **Keep palms open.**

In three tai chi forms the thigh and hip changed color just before the stepping foot settled. The arm cue still starts during the landing. The highlights stay on the supporting leg for another 0.2 seconds, then switch as the weight shifts.

![Before and after at the same times in Wise Owl, Draw the Bow, Lift the Sky, Brush Knee and Repulse Monkey. The last two pairs show the change in stance leg emphasis.](cue-timing-tai-chi-qigong.jpg)

The [audit](../../scripts/audit_cue_timing.py) assigns these eight clips to family 22. Left and right belong to the figure. Times are seconds. Angles are authored values. Distances come from the compiled animations. No clip here specifies a breathing pattern, animated breath or eye target. The head turns show where to look. The pauses are pauses in motion, with no instruction to hold the breath.

## Qigong

All four forms loop with both feet planted. The last key repeats the opening label and cue. The original empty muscle lists stay empty.

| Replay | What to watch |
| --- | --- |
| [Wise Owl, 2.4](http://localhost:5173/?motion=wise-owl-looks-back&t=2.4&view=three_quarter) · [7.4](http://localhost:5173/?motion=wise-owl-looks-back&t=7.4&view=front) | Start left at 0 and right at 5. Each look holds 55° of neck rotation plus 15° at the head. Both shoulders stay at 51° of external rotation through 2–2.875 and 7–7.875. Keep the look labels. Face forward and soften the knees on each unwind. There is no pause at center. |
| [Draw the Bow, 1.625](http://localhost:5173/?motion=draw-the-bow&t=1.625&view=three_quarter) · [5.35](http://localhost:5173/?motion=draw-the-bow&t=5.35&view=front) | Cross with the left hand in front. Start the draw as the hands separate at 1.625. Turn left, extend the left arm and pull the right elbow back. Aim from 4.25 to 4.875 with the knees at 73°. Release the right hand as the head starts back and the knees straighten. Round the arms from 5.75. Reverse sides at 7, aim right at 11.25 and release at 11.875. |
| [Lift the Sky, 4.35](http://localhost:5173/?motion=lift-the-sky&t=4.35&view=three_quarter) | Lift at 0, turn the palms forward at 1 and follow the hands up. Neck extension peaks at 23° at 3. From 4 to 4.625 the hands stay overhead while neck extension eases from 8° to zero. Face forward here. Part the hands at 4.625, sweep down at 5.5, round at 7 and scoop at 7.5. |
| [Separate Heaven and Earth, 3.5](http://localhost:5173/?motion=separate-heaven-and-earth&t=3.5&view=front) · [10.5](http://localhost:5173/?motion=separate-heaven-and-earth&t=10.5&view=front) | Lead with the left hand at 0, right at 7. Turn the other palm down. The high and low middle knuckles stay at 1,941 and 971 mm from 3.25 to 3.75 and 10.25 to 10.75. Lower the high hand in front, then gather both palms at the waist. |

## Tai chi

These four clips stop. Each keeps a final 0.6-second stance and leaves its instruction visible after playback. The highlights show a coaching focus. The animation cannot measure pressure under a foot.

| Replay | What to watch |
| --- | --- |
| [Brush Knee, 2.25](http://localhost:5173/?motion=brush-knee&t=2.25&view=front) · [8.8](http://localhost:5173/?motion=brush-knee&t=8.8&view=three_quarter) | Shift right, step left at 1 and fold the right elbow. Sweep the left hand low and press the right palm forward from 2.2. Rock back at 3.8, pivot on the left heel at 4.8 and shift left at 5.6. Step right at 7, sweep right and press left at 8.6. Finish with the right hand low at 10.2. |
| [Part the Wild Horse’s Mane, 2.4](http://localhost:5173/?motion=part-the-wild-horses-mane&t=2.4&view=three_quarter) · [5.2](http://localhost:5173/?motion=part-the-wild-horses-mane&t=5.2&view=front) | Same steps and pivot. The forearm on the stepping side rises while the other hand sinks. The left middle knuckle rises 256 mm from 2.2 to 3.8. The right rises 237 mm from 8.6 to 10.2. Keep the left hand above the right as the arms gather for the second step. |
| [Repulse Monkey, 2.8](http://localhost:5173/?motion=repulse-monkey&t=2.8&view=side_right) · [7.05](http://localhost:5173/?motion=repulse-monkey&t=7.05&view=three_quarter) | Step back left at 1.4 and right at 5.6. Press the opposite palm forward at 2.8 and 7 while the rear heel lowers. At those keys the rear toes are 3 mm above the floor and the heel is 20.3 mm up. Keep the front leg highlighted until 3 and 7.2. Finish over the right leg with the left palm forward at 8.4. |
| [Cloud Hands, 1.8](http://localhost:5173/?motion=cloud-hands&t=1.8&view=front) · [10.8](http://localhost:5173/?motion=cloud-hands&t=10.8&view=front) | Step left at 1.28 and 6.24 as the left hand rises. Shift left at 2.48 and 7.44. Bring the right foot in at 3.76 and 8.72 as the left hand lowers. Keep the existing stance highlights. The pelvis travels 430 mm left overall. Center from 9.92, then stay still with the right hand high from 10.8. |

In both forward forms the arriving heel is 2 mm up and the toes are 26.7 mm up when the arm cue changes at 2.2 and 8.6. The sole settles at 2.4 and 8.8. Switch the gluteus medius and quadriceps to the incoming side there. The right leg stays highlighted through the left heel pivot. The left big toe joint rises 30 mm from 4.8 to 5.2, then returns to its starting height at 5.6.

## Physical review

- **Brush Knee hand path.** Check [brush-knee, 3.8, three-quarter](http://localhost:5173/?motion=brush-knee&t=3.8&view=three_quarter) and [10.2, front](http://localhost:5173/?motion=brush-knee&t=10.2&view=front). The description says the hand sweeps past the knee. At both finishes the lowest point of the sweeping hand is about 411 mm above the corresponding knee joint. Across 2.2–3.8 and 8.6–10.2 the nearest hand vertex stays at least 442 mm from that joint, sampled every 0.02 seconds. This uses the shin bone origin, so it measures distance to a joint center. Review how high the brush should pass. The cue says to sweep low and avoids implying contact.
- **Repulse Monkey reversal.** Check [repulse-monkey, 4.22, side right](http://localhost:5173/?motion=repulse-monkey&t=4.22&view=side_right) as the left hand starts its backward circle. The largest change in skin velocity is 1,110 mm/s at the left middle fingertip. The same fingertip moves 31.3 mm in 0.02 seconds at 4.6. Both stay below the [scan thresholds](../../scripts/audit/scan.mjs).

## Verification

Repeat the [audit](cue-timing-635.md#repeat-the-audit) with `--ref f398ca0` and on the edited tree. Filter the CSV on family 22. After building the assets, run `npm --prefix viewer run dev -- --port 5173 --strictPort` for the replay links. The table counts warnings / distinct clips.

| Screen | Family before | Family after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 0 | 0 | 0 | 0 |
| Moving setup | 0 | 0 | 4 / 4 | 4 / 4 |
| Lost loop text | 4 / 4 | 0 | 13 / 13 | 9 / 9 |
| Long cue | 84 / 8 | 0 | 165 / 39 | 81 / 31 |
| **Any** | **88 / 8** | **0** | **182 / 43** | **94 / 35** |

- **Scope.** Checked all 635 sources and 7,042 keys against [f398ca0](https://github.com/dixmcmillan/anatomy-rig/tree/f398ca0b88fd927526bec58fa69c6b09ba33a496). Across 261 family keys, 261 cue strings, 142 labels and nine primary muscle lists changed. All times, poses, contacts, cameras, descriptions, teaching metadata and other fields match. The incoming changes since `3e99186` left the family, viewer and compiler unchanged.
- **Pacing.** Of 72 instructions, four remain visible after the clip ends. Fifteen of the other 68 reach four cue words per second. The labels add reading time. The shortest cues are “Soften elbows” at 7 in Lift the Sky and “Stay tall” at 3.25 and 10.25 in Separate Heaven and Earth. Each lasts half a second.
- **Exports.** Blender 5.3.1 rebuilt the rig and all eight clips before and after editing, four at a time. Reused 627 animations after checking the original sources, manifests and bytes against exports from a checkout with the same Git tree as the base. Verified both manifests against their respective sources. SHA-256 and direct byte comparisons match across all 635 GLBs. Blender reimported the eight family exports.
- **Geometry.** Both scans match across 4,340 poses, including the peaks and traces. No event crossed a threshold. Maximum loop seam travel was under 0.001 mm. The [support text check](../../scripts/audit/support-intent.mjs) matched 105 intervals before and 84 after, with no flags. It no longer recognizes explicit foot support in the shorter tai chi cues. Checked both forward forms separately. The left heel stays within 1.11 mm of the floor throughout the pivot and the final stance. During the pivot the least displaced tracked heel point travels up to 3.47 mm horizontally.
- **Tests.** All four [focused tests](../../scripts/tests/test_cue_timing_tai_chi_qigong.py) failed on the original clips and passed on the edits. Run them with `python3 -m unittest scripts.tests.test_cue_timing_tai_chi_qigong`. Validation and all 124 Python tests passed, including 86 from `python3 -m unittest discover -s scripts/tests -p 'test_cue_timing*.py'`.
- **Playback.** Temporary headless Playwright checks played all eight edits at 1× to the stop or wrap. Matched the displayed cue, label, both muscle lists and all 34 shader states to the sources over 1,774 frames. Checked 1,032 forward and reverse seeks including every key, midpoint and endpoint, plus 510 single-frame steps. Software WebGL used reduced resolution with shadows off. Rendering took longer than clip time and some keys fell between frames.
- **Controls.** Selected a muscle manually and restored automatic highlights on both versions of the five gallery clips. Checked the shoulder cutaway on all eight and switched layers and sides in Brush Knee and Wise Owl. Learn, guides and comparison controls stayed hidden. No family clip has teaching data, a dedicated guide, a comparison or props. The [relationships](../../viewer/src/relationships.ts) use unchanged motion IDs.
- **Compiled checks.** The viewer app and library builds, export checks and package dry run passed. Vite warned about chunk size. All 15 detector tests and 81 targeted viewer tests passed, including the live and baked [tai chi](../../viewer/test/tai_chi.test.mjs) and [qigong](../../viewer/test/qigong.test.mjs) checks. Solver parity passed for 635 motions with maximum errors of 0.194 mm, 0.253° and 0.0072 corrective weight.

### Cloud Hands phase loop

**71 of 72 phase loops wrapped** when started near the boundary. The exception also occurs on the original clip. Open [cloud-hands, 10.8, front](http://localhost:5173/?motion=cloud-hands&t=10.8&view=front), enable the final phase loop and watch the playhead. The original **Center** range starts at 9.92. The revised **Right hand high** range starts at 10.8. Both end at 11.4. The baked action pauses at 11.399999618530273, just below the range end, while the [viewer](../../viewer/src/viewer.ts) still reports playing. The last pose is intentionally still. Ordinary playback stops correctly, and seeking and frame stepping work at the endpoint. Viewer logic and clip times are unchanged.
