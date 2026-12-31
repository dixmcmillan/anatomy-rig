# Boxing and jumping cue timing

[Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Original review](cue-timing.md#23-boxing-and-jumping) · [635-clip audit](cue-timing-635.md) · [Physical review](#physical-review) · [Verification](#verification)

The jab and cross still said **Reach** as the fist came back. **Retract** and the returning arm highlights now start together at maximum reach, 0.76 seconds for the jab and 0.92 for the cross. Both changes move the instruction 0.12 seconds earlier. Step and Drag now asks the boxer to keep the spacing once the rear foot has caught up.

Reviewed all 11 clips in [family 23](../../scripts/audit_cue_timing.py). Nine changed. The current Skater Lunge cues already match the side steps, and the lateral bound already stops in balance. Both are unchanged. Times are seconds, sides belong to the figure, joint angles come from the keys and distances come from the compiled clips. Highlights show a coaching focus. They do not measure effort.

![Before and after at the same times. The jab and cross retract, the boxer keeps the stance, the lateral step balances and the squat jump softens on landing.](cue-timing-boxing-jumping.jpg)

## Boxing

All four open in the same left-lead guard. Both fists stay up. The lead hand starts ahead of the rear hand. The punches loop through the guard. Both footwork drills stop in their new position.

| Replay | What to check |
| --- | --- |
| [Left jab, 0.82](http://localhost:5173/?motion=boxing-jab&t=0.82&view=side_left) | From 0.32 the left middle knuckle moves 494 mm forward, from 280 to 774 mm along the forward axis. The right hand guards the cheek. At 0.76 the left elbow starts folding from 9°. The knuckle is back to 750 mm at 0.82 and 688 mm at 0.88. Switch the left triceps and serratus emphasis to the biceps at 0.76. Guard runs from 1.2 through the wrap to 0.32. |
| [Right cross, 0.98](http://localhost:5173/?motion=boxing-rear-cross&t=0.98&view=side_right) | Start the right calf and trunk emphasis with the hip turn at 0.32. The rear heel rises and the left hand draws in. Keep the same instruction when the highlight switches to the punching arm at 0.6. The right middle knuckle goes from 193 to 768 mm by 0.92, then back to 743 mm at 0.98. Highlight the right biceps from 0.92 as the hips unwind. Guard is already restored at 1.44 and continues through the wrap. |
| [Step and drag, 1.16](http://localhost:5173/?motion=boxing-step-and-drag&t=1.16&view=side_left) · [finish](http://localhost:5173/?motion=boxing-step-and-drag&t=1.6&view=three_quarter) | From 0.36 to 0.56 the pelvis shifts 35 mm right to free the left foot. Emphasize the right hip and calf. The left foot advances at 0.56–0.92. Switch to left support at 0.92 as the right foot prepares to follow at 1.04–1.4. Both advance 160 mm. The front-to-back gap between the first toe joints goes 341 → 501 → 341 mm. Keep the spacing from 1.4 while the trunk settles, then stay in guard from 1.6 to the stop at 2.04. |
| [Lead foot pivot, 0.96](http://localhost:5173/?motion=boxing-lead-foot-pivot&t=0.96&view=three_quarter) | Shift onto the left forefoot and raise the left heel at 0.36. Start the left calf and hip highlights there. Turn 45° right from 0.68 to 1.24. The right foot is still 18 mm up at the old Land label at 1.12. Continue the sweep until right forefoot contact at 1.24. Finish lowering the left heel, then stay in guard from 1.56 to the stop at 2. |

## Steps, flight and stops

| Replay | What to check |
| --- | --- |
| [Lateral step, 2](http://localhost:5173/?motion=lateral-step-to-single-leg-stick&t=2&view=front) | Load right, step left at 0.417 and slow down from left contact at 0.833. The right thigh stays highlighted as the left hip moves the free leg out. The left thigh takes over on contact. The right foot leaves after 0.958 and stays 80 mm clear during the balance at 1.292–3.292. Reach back with the right foot. Shift right over both feet from 3.917, bring the left in at 5 and rise from 5.792. Repeat the opening right load at 6.5. |
| [Skater lunge, 0.7](http://localhost:5173/?motion=skater-lunge&t=0.7&view=front) · [other side](http://localhost:5173/?motion=skater-lunge&t=3.1&view=front) | The old 0.85 and 1.65 boundaries are gone. Load right with the left arm forward and left foot out, then reverse sides at 2.4. Each moving ankle travels 420 mm sideways. Highlights switch from both legs to the right at 0.3 and from both to the left at 2.7. Both feet are down during the short pauses at 1.1–1.3 and 3.5–3.7. Keep the same instruction through each pause. Step in at 1.3 and 3.7. |
| [Lateral bound, 1.72](http://localhost:5173/?motion=lateral-bound-to-single-leg-stick&t=1.72&view=front) · [hold](http://localhost:5173/?motion=lateral-bound-to-single-leg-stick&t=2.48&view=front) | Load the right leg, spring left at 1.12 and take off from the right foot at 1.56. The pelvis travels 408 mm left in flight. No primary highlight during flight. Land left at **1.88**, then bend. **Hold** from **2.48** through the stop at **4.68**. The right foot stays 86 mm up. |
| [Low jump, 1.125](http://localhost:5173/?motion=low-two-foot-jump-to-stick&t=1.125&view=side_right) · [Squat jump, 2.42](http://localhost:5173/?motion=squat-jump-to-stick&t=2.42&view=side_right) | The low dip reverses at 0.625. The deeper squat pauses at 84° knee flexion from 1 to 1.5. Keep the [jump test](../../viewer/test/jumps.test.mjs) labels. Calves join on Push off. Primary highlights clear in Flight at 1–1.25 and 2–2.25. Land brings the hips and thighs back as both forefeet touch down. The heels lower. Stick lasts two seconds at 48° from 1.625 or 68° from 2.625. Both stop. |
| [Low pogo hops, 0.14](http://localhost:5173/?motion=low-pogo-hops&t=0.14&view=side_right) | One instruction covers all three rebounds in 1.08 seconds. Both calves move to secondary in flight at 0.04, 0.4 and 0.76, and return to primary on forefoot contact at 0.24, 0.6 and 0.96. The loop continues upward. |
| [Snap down, 1.188](http://localhost:5173/?motion=two-leg-snap-down-to-stick&t=1.188&view=three_quarter) | Rise onto both forefeet and reach overhead. Stay up at 0.75–1. Snap down at 1 with the hips going back. Both feet keep contact. Hold the 65° bend at 1.375–3.375. Stand, then repeat the opening reach and calf highlights at 4.5. |

## Physical review

The [geometry scan](../../scripts/audit/scan.mjs) raised 25 events in five clips. Six were intended flights. The lowest skin clearance peaked at 49.1 mm in each pogo hop, 76.6 mm in both vertical jumps and 157.2 mm in the bound. No floor, support, slide, body overlap or loop seam check crossed its threshold. Support and sliding checks cover only the five clips with explicit floor pins. See the [boxing tests](../../viewer/test/boxing.test.mjs) for a separate check of the forefoot pads.

These replay points predate the edits. Distances below track a skin vertex over half a frame. Velocity changes compare consecutive half-frame velocities. Inspect the limb paths at normal speed and by stepping through the turn.

| Clip and camera | Observation |
| --- | --- |
| [two-leg-snap-down-to-stick, three-quarter](http://localhost:5173/?motion=two-leg-snap-down-to-stick&t=1.1875&view=three_quarter) | The left middle fingertip travels 202.3 mm at 1.167 and 230.3 mm at 1.188. The largest velocity change is 4,758 mm/s at 1.313 as the arms swing back. Both forefeet stay down. |
| [low-two-foot-jump-to-stick, three-quarter](http://localhost:5173/?motion=low-two-foot-jump-to-stick&t=1.395833&view=three_quarter) | The left middle fingertip travels 115.6 mm at 0.875 and 1.396. The right fingertip changes velocity by 3,125 mm/s at 1.021 and 1.271 as the arms enter and leave the fixed flight pose. |
| [squat-jump-to-stick, three-quarter](http://localhost:5173/?motion=squat-jump-to-stick&t=1.875&view=three_quarter) | The right middle fingertip travels 101.3 mm at 1.875. Its velocity changes by 2,844 mm/s at 2.021. |
| [lateral-bound-to-single-leg-stick, three-quarter](http://localhost:5173/?motion=lateral-bound-to-single-leg-stick&t=1.57&view=three_quarter) | The right shin changes velocity by 2,095 mm/s at 1.57, the left by 2,015 mm/s at 1.89. Inspect the first frame after takeoff and contact. |
| [skater-lunge, front](http://localhost:5173/?motion=skater-lunge&t=4.466667&view=front) | Below the 4 mm screen, the left foot dips 3.4 mm through the floor at 0.333 and the right at 4.467. Check the weight transfer close to the floor. |

## Counts

Each cell shows warnings / distinct clips. The library comparison uses [f398ca0](https://github.com/dixmcmillan/anatomy-rig/tree/f398ca0b88fd927526bec58fa69c6b09ba33a496) as the base.

| Screen | Family before | Family after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 0 | 0 | 0 | 0 |
| Moving setup | 0 | 0 | 4 / 4 | 4 / 4 |
| Lost loop text | 0 | 0 | 13 / 13 | 13 / 13 |
| Long cue | 43 / 9 | 4 / 3 | 165 / 39 | 126 / 33 |
| **Any** | **43 / 9** | **4 / 3** | **182 / 43** | **143 / 37** |

The four remaining warnings are two-word cues. Keep **Straight out** and **Straight back** for the two 0.44-second halves of the jab, **Shift left** for the 0.32-second heel lift before turning right and **Hips back** for the 0.375-second snap down. Each distinguishes a direction that the label alone can miss. Of 49 playable captions, 21 last less than half a second. The screen excludes labels. Check readability at normal speed with a learner.

## Verification

Repeat [the audit](cue-timing-635.md#repeat-the-audit) on the base and the working tree, filtering the CSV on family 23. Run the [focused tests](../../scripts/tests/test_cue_timing_boxing_jumping.py) with `python3 -m unittest scripts.tests.test_cue_timing_boxing_jumping`. After building, start the local viewer with `npm --prefix viewer run dev -- --port 5173 --strictPort` to use the replay links.

- **Scope.** Checked all 7,042 keys. Of 316 family keys, 246 cues, 78 labels and eight highlight lists changed. Six highlight changes affect the four boxing drills during playback. Two repeat the opening highlights at the loop endpoint. All key times, poses, descriptions, teaching data, cameras and other fields match.
- **Playback controls.** Checked the shoulder cutaway in all 11, including side and layer switches on the two punches. Learn, guide and comparison controls stayed hidden. None of these clips has teaching steps, a dedicated guide or a comparison anchor. The low jump, squat jump and lateral bound retain the labels looked up by the compiled tests.
- **Playback.** A temporary local viewer bundle in headless Playwright played all six loops through the seam and all five non-loops to the stop at 1×. Checked the displayed label, cue, both muscle lists and 34 shader states across 753 rendered frames, 1,247 forward and reverse seeks and 615 frame steps. Software WebGL ran at reduced resolution with shadows disabled. Wall time exceeded clip time. Exact seeks covered every key, midpoint and endpoint, including short intervals between rendered frames.
- **Loop Phase follow-up.** Of 49 playable phases, 47 wrapped. In [Step and Drag, Guard](http://localhost:5173/?motion=boxing-step-and-drag&t=1.4&view=side_left) and [Lateral Bound, Hold](http://localhost:5173/?motion=lateral-bound-to-single-leg-stick&t=2.48&view=front), select **Loop Phase** and watch the playhead. On both original and edited exports it stalls at 2.039999962 and 4.679999828 seconds respectively. The GLB action pauses just below the manifest end of 2.04 or 4.68 while the [viewer](../../viewer/src/viewer.ts) still reports playing. Ordinary playback stops with the correct pose and caption. Viewer behavior is unchanged.
- **Exports.** Built the figure once and all 11 family clips before and after the edits with Blender 5.3.1, in batches of up to four clips. Reused verified exports for the remaining 624. The rebase changed 68 unrelated motion files. Family inputs and viewer code stayed identical. Verified the rebased baseline against a complete export from the same Git tree, checked both manifests against their sources and matched all 635 final GLBs by direct byte comparison and SHA-256.
- **Geometry.** Matched all 2,434 samples, peaks and events across both scans. Maximum skin displacement across a loop seam was 0.015 mm. Blender reimported all 11 clips. Solver parity passed on all 635 with maximum differences of 0.194 mm, 0.253° and 0.0072 corrective weight.
- **Checks.** All four focused tests failed on the originals and passed after editing. Validation, 124 Python tests including 86 cue tests, 15 detector tests, both viewer builds, exports and the package dry run passed. With compiled assets, all 71 tests in the boxing, jumps, strength demos and discovery suites passed, plus the snap-down contact test. In a separate clean CI-style run, 178 viewer tests passed and 172 asset-dependent tests skipped. Vite reported its existing chunk size warning.
