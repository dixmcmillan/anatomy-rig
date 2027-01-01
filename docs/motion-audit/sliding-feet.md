# Planted feet in the suitcase carry and side step squat

**The feet that slid up to 592 mm now stay within 1 mm while they are planted.** This is fix batch 1 of the [library report](library-coverage.md), for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221).

Slide is the largest net travel of the skin touching the floor during one plant, read at every frame and half frame. Left and right are the figure's. All sizes are in mm.

| Clip | Foot | Before | After |
| --- | --- | ---: | ---: |
| `suitcase-carry` | Left | 592 | 0.7 |
| | Right | 573 | 0.9 |
| `side-step-squat` | Left | 299 | 0.8 |
| | Right | 394 | 0.8 |

"Before" comes from [drift.mjs](../../scripts/audit/drift.mjs) and "after" from the [test](../../scripts/audit/sliding-feet.test.mjs), which uses the same slip reader. `drift.mjs` now reports nothing for either clip.

## Suitcase carry

![Left side view in three rows. Before, the left foot slides back past the red floor line. After, it stays on the line over the same step. The last row shows the whole clip, from a standing start through the walk to a standing finish.](sliding-feet-carry.jpg)

Floor lines are 270 mm apart. The red line marks where the left foot lands on its first step after the fix. The top two rows show the same step, which now begins 1.7 seconds into the clip.

- **Travel:** The figure walks 1.62 m forward in 5.4 seconds. The middle 2 seconds are the original walking steps, at the pace the legs already had, with the same labels and cues.
- **Start:** It stands still with the weight in hand for 0.45 seconds. The hips move over the right foot, then the left foot lifts and steps through.
- **Finish:** The hips move over the left foot as the right foot comes in beside it. The weight settles between both feet and the figure stands still for the last 0.4 seconds.
- **Feet:** Each foot is pinned while its sole is flat. The heel rolls down before that and the toes roll off after it, without slipping.
- **Looping:** The clip used to repeat. It now plays once and stops, like `farmers-walk`. The last pose matches the first, 1.62 m further on.

| Starts (s) | Phase | Cue |
| ---: | --- | --- |
| 0 | Weight by thigh | Grip. |
| 0.45 | Left step | Arm long. |
| 1.7 | Right push-off | Stay tall. |
| 2.2 | Right heel forward | Shoulders level. |
| 2.7 | Left push-off | Stay tall. |
| 3.2 | Left heel forward | Shoulders level. |
| 3.7 | Right foot in | Arm long. |
| 4.47 | Settle | Steady the weight. |

## Side step squat

![Front view of the right foot stepping in, before on top and after below. Before, both feet glide together. After, the left foot stays on the red line while the right foot lifts, steps in and lands.](sliding-feet-squat.jpg)

The red line marks the left foot's place after the fix.

- **All four steps had the fault.** In the opening step out, the standing ankle moved 133 mm sideways. Both feet also slid forward and back in each squat.
- **Steps:** One foot stays pinned while the other lifts about 60 mm, moves 220 mm and lands. The hips shift over the standing foot first.
- **Squat:** Both feet stay pinned, 450 mm apart between ankles. The hips travel back over them.
- **Pose changes:** The toes now turn out 13° throughout, so the knees follow them. The rise finishes sooner, leaving time for the step in. The clip still loops and both feet return to their starting places.

## Repeat the checks

With [matching exports](../../scripts/audit/README.md#run), run:

```sh
node --test scripts/audit/sliding-feet.test.mjs scripts/audit/gait-contacts.test.mjs
node scripts/audit/drift.mjs suitcase-carry side-step-squat
```

Every test in `sliding-feet.test.mjs` fails on the old clips. These checks measure contact and position. They cannot show force or balance.
