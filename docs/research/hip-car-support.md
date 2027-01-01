# Floor support in three hip rotations

[Issue #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Physical review](cue-timing-joint-circles.md#physical-review) · [Baseline](https://github.com/dixmcmillan/anatomy-rig/tree/3e9918644b61404f20c0d93cdd8d985b4658bc14) · [Compiled tests](../../scripts/audit/hip-car-support.test.mjs)

> The side-lying pose described here has since been replaced by the shared [side-lying setup](../motion-audit/side-lying-floor.md), with the head on blocks.
>
> The standing clip now [shifts its weight over the left foot with a light hand on a post](../motion-audit/standing-balance/README.md). The standing section, the last row of the sheet and its plot show that version.

The side-lying figure now rests on the lower hip and leg with the head on the forearm. On the back, the still left sole, head and arms settle on the mat. In standing, the right foot comes down beside the left without going through the floor. The three loops keep the same phases, cues, highlights and working hip rotation angles.

![Matched viewer frames before and after at the two rotation limits and the standing landing. The plots track the lowest right foot vertex through the wrap.](hip-car-support.jpg)

Distances are millimetres above the floor unless marked otherwise. Negative values mean overlap. The two floor clips anchor only the lowest point. Their [original setups](https://github.com/dixmcmillan/anatomy-rig/tree/6de8d02/motions) describe stacked hips on the side and raising the right thigh on the back. Neither names a support or asks for a head lift. The support choices below follow those setups and the [related floor poses](nerve-glide-support.md).

## Side lying at 4.7 s

[Three-quarter](http://localhost:5173/?motion=side-lying-hip-capsular-car&t=4.7&view=three_quarter) · [Lower hip and leg](http://localhost:5173/?motion=side-lying-hip-capsular-car&t=4.7&view=0.3_0.095_1.55_0.23_0.155_0.2) · [Head from behind](http://localhost:5173/?motion=side-lying-hip-capsular-car&t=4.7&view=-0.69_0.21_-0.88_-0.63_0.16_0)

| Across the loop | Before | After |
| --- | ---: | ---: |
| Right outer hip, shin, foot | 55.51, 13.34, 39.46 | 1.02, 0.00, 0.11 |
| Right forearm, right hand | 38.72, 212.06 | 1.50, 1.57 |
| Head to right elbow group, signed gap | −24.53 | +0.88 |
| Left hand | 276.48 | 0.34 |
| Lowest trunk point | 18.92 | 15.20 |

The old elbow reading of 0.38 came from the upper arm. Turning the lower shoulder and forearm brings the forearm under the head. Moving the upper elbow forward clears the ribs and lets the fingertips brace in front. At 0, 1.7 and 4.7 s, Blender found 118 intersecting triangle pairs between the right arm and head and 124 between the left arm and trunk before the change. Both counts fell to zero. The right arm and trunk and the two legs had zero crossings at those poses in both builds.

The pelvis stays at 90°. Opposite lumbar and thoracic bends let the hip settle without driving the shoulder through the floor. Support is on the outer thigh near the hip. Pelvis-labelled skin stays 30.64 up and the trunk need not flatten. The upper knee stays fixed. The left ankle still rises 205.19 from neutral and drops 162.04 below neutral as the thigh turns from −31° to +24°. The top foot clears the floor by at least 64.29.

## Supine at 1.7 s

[Right side](http://localhost:5173/?motion=supine-hip-capsular-car&t=1.7&view=side_right) · [Left sole](http://localhost:5173/?motion=supine-hip-capsular-car&t=1.7&view=0.95_0.093_0.57_0.165_0.132_0.55) · [Head](http://localhost:5173/?motion=supine-hip-capsular-car&t=1.7&view=-1_0.16_-0.74_0_0.126_-0.62)

At the reversal the still foot went from 34.80 to 0.24 and the head from 58.62 to 0.49. With the left knee still at 104°, changing the left hip and ankle angles together keeps both heel and toes within 1.15 throughout. The head stays within 0.50, both elbow groups and hands within 0.62, the back within 0.85 and the seat within 2.91. The nearest hand points are on the thumbs. This is light contact, with no flat palm requirement.

The right hip and knee stay at 90° of flexion. The ankle sweeps 401.74 across the body between −34° and +27° of hip rotation. The pelvis, right knee and left ankle move at most 0.25 vertically as the lowest skin point changes. The moving foot stays at least 442.87 up.

## Standing at 6.267 s

[Front](http://localhost:5173/?motion=hip-car&t=6.267&view=front) · [Right foot](http://localhost:5173/?motion=hip-car&t=6.267&view=-0.44_0.038_0.11_-0.18_0.051_0.098) · [Deep fold at 1 s](http://localhost:5173/?motion=hip-car&t=1&view=side_right)

The right sole dipped below the floor from 6.133 through the wrap to 0.117. At frame 188 it was at −2.37. The first repair bent the right leg slightly at both ends of the loop and brought that to +1.21.

The current clip sets the foot down toes first at 5.9 and rolls onto the sole while the weight comes back between the feet. The sole is at +1.94 at frame 188 and never lower than +1.1 while it is down. The left sole stays at +0.995 and its skin moves less than 0.1. From 1 to 4.9 s the right leg has the same joint angles as before.

Only the left foot is planted. The left hand holds a fixed post. A few right shin-group vertices still touch the trunk in the deep fold at 1 s, as they did before. This group includes distal thigh skin.

## Repeat the checks

Run `npm --prefix viewer ci` and `make build viewer-lib` for each revision. Use the new test file with each set of exports. For full-library parity run `node scripts/verify_solver_parity.mjs` after building. Start `npm --prefix viewer run dev -- --port 5173 --strictPort` for the links. The sheet uses the light theme with highlights off. The plots use the minimum height in the `foot_R` column at each sample from 6.1 s through 0.15 s.

```sh
node scripts/audit/run.mjs side-lying-hip-capsular-car supine-hip-capsular-car hip-car
node --test scripts/audit/hip-car-support.test.mjs
python3 -m unittest scripts.tests.test_cue_timing_joint_circles
```

- The [standard scan](../../scripts/audit/README.md) flagged neither build across 1,143 skinned poses each, including half frames, keys and both endpoints. The seam difference stayed below 0.001. All three focused tests failed on the original exports and passed after the changes. A temporary parity run covering every baked frame of these three clips peaked at 0.002 mm and 0.053°.
- The temporary geometry checks used world-space skin heights, shin and hindfoot bone heads for knee and ankle paths, and nearest head triangles for the signed gap from right elbow-group vertices. The Blender overlap check used evaluated GLB triangles wholly within each group by dominant weight. The regression test checks sampled vertex crossings in both directions along world X. Open boundaries, folds and events between samples can escape or confuse these tests. They measure proximity on the default figure, without simulating load, compression or comfort.
- Headless Playwright Chromium on a Mac with Metal played the eight linked full and detail views in the sheet plus three deep hip cutaways at 1× through the wrap. Each build averaged 60.0 fps over 4,275 browser frame intervals on a 560 × 356 canvas. The longest interval was 16.8 ms. The clips are baked at 30 fps. Checked 190 forward and reverse seeks per build against phase text and all 34 highlight states, toggled highlights and inspected the bone, glute and deep layers. The viewer offers no motion guides for these clips.
