# Rear knee support and the ball press

The [hip mobility review](cue-timing-hip-mobility.md#physical-questions-for-221) found both rear knees hovering just under the [20 mm review threshold](../../scripts/audit/README.md#interpretation-and-limits). On [befd2c9](https://github.com/dixmcmillan/anatomy-rig/commit/befd2c93df2d2b0c6a46cb2cc4d3696d0221547e), the **entire right lower leg** stayed off the floor throughout both stretches. The left foot was the only floor contact. Both clips keep the left foot pinned. Fitted hip and knee angles replace the right shin pin so the rear knee and toes stay down. The solver and audit thresholds are unchanged.

![Before and after views of both knees, the ball at setup and during the press, and the right hand from above. The white marks show floor height under the knee and the wall face at the ball’s center line.](half-kneeling-stretches.jpg)

Each row uses the same camera and time on both builds with props on and highlights off. Dots mark the lowest knee skin or the leading edge of the ball’s raised seam. Distances are millimetres. Positive means clearance and negative means overlap. The white marks show the reference surfaces. The last row compares the right index finger at 2.4 s. Links pause a [local build](#repeat-the-check).

## Where the leg rests

| Replay at 2.4 s | Knee gap before → after | Rear toe gap before → after | Knee patch before → after |
| --- | ---: | ---: | ---: |
| [Adductor, low right](http://localhost:5173/?motion=half-kneeling-adductor-stretch&t=2.4&view=-1.3596_0.1174_-0.16_-0.49_0.09_-0.22) | 18.93 → 0.50 | 24.82 → 1.64 | 0 → 1,231 mm² |
| [Ball stretch, low right](http://localhost:5173/?motion=half-kneeling-ball-hip-flexor-stretch&t=2.4&view=-1.1196_0.1178_0.02_-0.24_0.09_-0.07) | 18.75 → 0.43 | 26.18 → 1.63 | 0 → 1,152 mm² |

The [mixed foot and shin solve](../../scripts/compile_motion.py#L1884) kept the knee joint 35 above the floor, as in [previous half-kneeling repairs](core-support-repairs.md#kneeling-and-floor-support). The patella bone has zero skin weights. At 2.4 s its origin was 7.76 above the floor in the adductor clip and 2.30 below in the ball clip. After fitting, those origins are 17.28 and 20.11 below the floor. Neither clip shows the separate knee cutaway. Within a 40 mm horizontal radius of each origin, the nearest skin vertices now clear the floor by 2.44 and 0.43 at that time.

- [Adductor, front during the tuck](http://localhost:5173/?motion=half-kneeling-adductor-stretch&t=0.7&view=front). The left foot points 45° outward and sits wider. The pelvis drops 22 instead of 35 and moves 33 toward the left leg. Horizontal travel of the right knee joint falls from 41.67 to 1.06. The knee gap stays at 0.50–0.59.
- [Ball stretch, right side during the tuck](http://localhost:5173/?motion=half-kneeling-ball-hip-flexor-stretch&t=0.7&view=side_right). The pelvis moves 11 forward, up from 9. Knee travel falls from 1.38 to 0.35. The gap stays at 0.40–0.45.
- Across both clips the left heel stays within 1.12 and the left toes within 0.79. The rear toes stay within 1.65. The middle of the shin, 100–250 along the knee-to-ankle axis, clears by at least 20.9. The support is local to the knee and toes.

## What presses the ball

[Setup](http://localhost:5173/?motion=half-kneeling-ball-hip-flexor-stretch&t=0&view=-1.4295_0.8737_0.68_-0.04_0.83_0.65) · [Hold](http://localhost:5173/?motion=half-kneeling-ball-hip-flexor-stretch&t=2.4&view=-1.4295_0.8737_0.68_-0.04_0.83_0.65) · [Right hand from above](http://localhost:5173/?motion=half-kneeling-ball-hip-flexor-stretch&t=2.4&view=-0.37_1.59_0.52_-0.30_0.83_0.52)

The [wall](../../viewer/src/viewer.ts#L1434) is a translucent 60 mm panel with edge lines. Its tick marks sit on the far side. During the old hold, the sphere went 20.60 through the near face and the raised seam went 22.35 through it. The [ball](../../viewer/src/training-props.ts#L279) scales with hand spacing. Its radius grew by 5.1 during the press and its surface never flattened against the wall. Some overlap can suggest compression, but no wall response is simulated.

The old thumb gaps ranged from −1.65 to +0.57 while the other fingers stayed at least 38.93 clear. A slight forearm turn and curved fingers now cradle the ball. The signed gap from each digit to the spherical shell stays between −2.95 and +3.28. The palms remain about 16 clear. The elbows still open from 29° to 13°. Moving the panel 50 mm farther away accommodates both the new stance and the press. Shell clearance falls from 55.24 to 2.03 and seam clearance from 53.51 to 0.27. The ball holds from 1.4 to 3.4 s, then returns.

## Repeat the check

Run these commands at each revision. Run the [four regressions](../../scripts/audit/half-kneeling-stretches.test.mjs) against the original exports with the new test file present. They fail on both knees and the index finger at 0 and on the wall at 0.7 s. The general scan alone reports no events on either build.

```sh
npm --prefix viewer ci
make build viewer-lib
node scripts/audit/run.mjs half-kneeling-adductor-stretch half-kneeling-ball-hip-flexor-stretch
node --test scripts/audit/half-kneeling-stretches.test.mjs
npm --prefix viewer run dev -- --port 5173 --strictPort
```

- **Surface sampling.** Use the [skinned vertices](../../scripts/audit/geometry.mjs) at 313 times per clip, including every 30 fps frame, half frames and the endpoint. The floor is world Y = 0. The shadow receiver and grid sit 0.5 and 1.2 mm higher. For the patch estimate, clip each right shin group triangle at Y ≤ 6 mm, project the remaining polygon onto XZ and sum the absolute areas. This estimates proximity, with possible projection overlap. Three knee vertices in the adductor stretch and five in the ball stretch stay in that band throughout. They move at most 2.42 and 0.51 horizontally from setup.
- **Equipment.** Compare each digit separately to the analytic sphere. Compare the foremost rendered ball vertex, including seams, to the panel’s near face with the center inside its width and height. The generic scan still lists the ball solid as partly untested. Samples cannot determine pressure, exact contact area, local deformation or continuous clearance between frames.
- **Playback.** Temporary Playwright checks used headless Chrome on Apple M3 Pro with Metal, props and shadows on. At 1× in three-quarter view, frame callbacks averaged 59.91 → 59.88 fps for the adductor and 59.93 → 59.77 for the ball. One revised adductor interval exceeded 25 ms. The revised loops also ran at 59.61–59.79 fps in low right and front or side views. Maximum baked skin displacement across the seam was under 0.001 mm. Checked all seven replay links, frame steps, forward and reverse seeks, captions, shader highlights, prop visibility and all six Learn steps through their automatic stops. Both 8° tucks, cues, phase times, highlights and draft lessons are unchanged.
