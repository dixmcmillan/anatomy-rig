# A lower curl top and a dumbbell on the front-leg side

**Two clips change after a coach's review: the half-kneeling curl stops at 118° of knee bend, and the one-dumbbell split squat holds the weight beside the front leg.** Phases, cues, times and muscle highlights are unchanged in both.

Sizes are in mm over every key, frame and half frame: 229 poses of the curl and 265 of the split squat.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [`half-kneeling-hamstring-curl`](#half-kneeling-hamstring-curl) | Knee bend at the top | 140° | **118°** |
| | Calf inside the thigh, at most | 56.1 | **30.4** |
| | Calf inside the thigh at the start, 98° | 10.4 | 10.4 |
| | Lowest point of the rear foot above the floor | 32 to 353 | 32 to 191 |
| | Kneeling knee to the block | -1.0 to 0.0 | -1.0 to 0.0 |
| | Rear ankle | 5° pulled up | 5° pulled up |
| [`bulgarian-split-squat-one-dumbbell`](#bulgarian-split-squat-one-dumbbell) | Hand holding the dumbbell | Back-leg side | **Front-leg side** |
| | Dumbbell to the nearest skin | 67.2, rear thigh | **50.0**, front shin |
| | Dumbbell to the front thigh | other side | **51.0** |
| | Worst finger to the handle | 0.7 | 0.7 |
| | Poses with the dumbbell through skin | 0 | 0 |

## half-kneeling-hamstring-curl

![The top of the curl before and after, and the unchanged start](half-kneeling-hamstring-curl.jpg)

The review found that the calf passed into the thigh at the top of the curl. The yoga block under the knee and the rear ankle at a right angle were approved and stay as they were.

- **The top of the curl is 118° instead of 140°.** The figure's skin behind the knee is shaped for bends up to 120°. Past that the shape stops changing while the bones keep folding, so the calf sinks into the back of the thigh.
- **The calf now presses against the thigh the way a bent knee does.** It reads 30.4 inside the thigh at the top, against 56.1 before and 10.4 in the start pose.
- The front leg angles at the top were scaled to the shorter curl, 0.4° at most, so the kneeling knee stays within 1 of the block. The weight stays over the knee and the front foot.
- The rear foot still rises 159, from 32 to 191 above the floor.

### What the number means, and its limit

"Calf inside the thigh" is the deepest point of one part inside the other. It probes skin that only the shin or only the thigh moves, against the whole of the other part. The skin over the knee itself is left out, because it folds into itself at any bend.

**It never reads zero on this figure.** The knee hinges near the front of the joint, so the calf meets the thigh earlier than on a person. Every pose in the clip overlaps a little, including the approved start. No top angle above the start gives a clean gap. That needs a change to the figure itself. The test holds the overlap under 32 and the knee at or under 120°.

| Time | Knee bend | Calf inside the thigh |
| --- | ---: | ---: |
| 0 s, start | 98° | 10.4 |
| 0.6 s | 106° | 13.9 |
| 1.0 s | 114° | 22.3 |
| 1.4 to 2.0 s, hold | 118° | 30.4 |
| 2.6 s | 113° | 19.9 |
| 3.2 s | 103° | 11.2 |
| 3.8 s, end | 98° | 10.4 |

## bulgarian-split-squat-one-dumbbell

![One dumbbell on the back-leg side before and on the front-leg side after, at the top and bottom](bulgarian-split-squat-one-dumbbell.jpg)

The coach picked the front-leg side for the single dumbbell.

- **The two arms swapped poses.** The left hand, beside the front leg, now holds the dumbbell with the grip the right hand used. The right arm hangs relaxed as the left did.
- **The legs, trunk, bench and rear-foot contact are untouched.** Each stays within 1 of the unloaded squat at every pose, as before.
- **The weight clears the front leg.** It passes 50.0 from the front shin near the bottom and 51.0 from the front thigh, against 67.2 from the rear thigh before. Every finger stays within 0.7 of the handle.
- The description, setup and Related links now say front-leg side.

## Limits

- These are stills and measurements from the compiled clips. Playback was not watched at normal speed.
- The overlap measure is new and is used on this one clip. Other clips with deep knee bends were not measured.
- Balance counts the body only, not the dumbbell.

## How to repeat

```sh
make validate
make build
node --test scripts/audit/lift-before-travel.test.mjs scripts/audit/regressions-balance.test.mjs scripts/audit/resting-contacts.test.mjs
node docs/motion-audit/curl-top-and-dumbbell-side/sheets.mjs
```

The curl test prints the overlap at the start and at most, and the range of the rear foot. The sheet script reads the "before" tiles from `dist/mock`, a build of the two clips as they were.
