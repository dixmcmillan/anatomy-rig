# Balance with equipment

**The balance scan now checks 629 of 652 clips and counts the weights they hold. It raises three new leads, all from a held dumbbell.** Before this it skipped 85 clips and ignored the held weight in 97 more, so 182 clips could lean on nothing and pass. This closes the blind spot recorded in [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221). No motion changed here.

| Clips | Before | Now |
| --- | ---: | ---: |
| Checked | 567, with the held weight ignored in 97 | **629**, with the weight counted in 102 |
| Exempt, with a reason | 0 | 21 |
| Unknown | 0 | 2 |
| Skipped | 85 | 0 |

The scan read 233,123 poses at every key, frame and half frame. Sizes are mm. "Off balance" is the horizontal distance from the centre of mass to the edge of everything the body rests on, while the body is nearly still for a quarter second. The limit is 40.

## What the scan does with each item

The scan asks one question of a still pose: is the weight over what holds it up? Each item either adds weight, widens what holds the body up, or makes the question meaningless.

### Held weights

The library stores no loads, so each implement gets one stated mass on a 70 kg figure. The weight sits at the middle of the drawn implement and joins the body's centre of mass.

| Implement | Counted as | Clips |
| --- | ---: | ---: |
| Dumbbell, each | 8 kg | 71 |
| Kettlebell | 12 kg | 16 |
| Barbell with plates | 40 kg | 7 |
| Sandbag | 10 kg | 1 |
| Indian club, each | 1 kg | 5 |
| Ankle weight | 2 kg | 2 |

- **These are working weights, not the clip's weights.** A heavier load moves the reading further the same way. Every lead also carries the reading for the body alone, so a reader can see how much of it is the assumption.
- A weight that stands on the floor carries itself and is left out for that pose, such as a barbell before the pull.
- A band, ball, block, dowel or sliding disc is too light to count.
- A bar resting in the hooks of a rack still counts as held. The figure stands under it, so the reading does not move.

### Supports

| Item | Decision | Why |
| --- | --- | --- |
| Bench, box, block, sliding disc | Widens the base | Skin on it carries weight, as before. Lying on a bench is the same question with the bench as the base. |
| Wall, post, rail or high bar | Widens the base, weaker evidence | Skin on it counts as before. A wall mostly pushes sideways, so a pass that needs one is weaker than a pass on the floor. |
| Ball, roller, dome, platform, sloped pad | **Widens the base**, weaker evidence | New. The scan measures to the drawn shape. Skin inside a soft ball counts as touching. These roll or tilt, so a pass is weaker evidence here too. |
| Cane | **Widens the base** | New. The tip counts while it is on the floor. |
| Band tied to a post | **Checked as if slack** | New. Nobody recorded the pull. A lead on these 43 clips is a prompt to look, and a pass means the pose holds without help from the band. |
| Suspension straps | Exempt | The straps carry a share nobody recorded, and leaning on them is the exercise. |
| Landmine, sled | Exempt | The bar is anchored to the floor, and the harness is leant into. |
| Low bar or pad over the legs | Exempt | It holds the legs down, which is what allows the lean. |
| Strap behind the shins | Exempt | It holds the sit back. |
| Hanging from a bar | Exempt | Nothing is under the body. |

### The 21 exempt and 2 unknown clips

| Reason | Clips |
| --- | ---: |
| Suspension straps carry part of the weight | 13 |
| Hangs from a bar: `pull-up`, `scapular-pull-up`, `hanging-knee-raise` | 3 |
| A bar or pad holds the legs down: `partial-nordic-hamstring-curl`, `incline-roman-chair-side-bend` | 2 |
| A strap behind the shins holds the sit back: `spanish-squat` | 1 |
| Holds a bar anchored to the floor: `half-kneeling-landmine-press` | 1 |
| Leans into a sled harness: `forward-sled-drag` | 1 |
| **Exempt** | **21** |
| Never still for a quarter second: `figure-eight-walking` | 1 |
| In the air whenever it is still: `low-pogo-hops` | 1 |
| **Unknown** | **2** |

Every exempt clip was judged by eye in the [earlier review of the 80 skipped clips](../library-coverage.md#the-80-clips-the-balance-scan-cannot-judge). A static check cannot replace that for them. `suspension-leg-swing` keeps its own [test](../../../scripts/audit/regressions-balance.test.mjs), which holds it over its standing foot.

## Does it still catch what it caught?

**Yes. It flags all eleven clips fixed in [#383](https://github.com/dixmcmillan/anatomy-rig/pull/383) and [#386](https://github.com/dixmcmillan/anatomy-rig/pull/386) when they are rebuilt from the commit before each fix.**

| Clip as it was | Reported then | Body alone now | With its weight now |
| --- | ---: | ---: | ---: |
| `hip-car` | 175.9 | 175.9 | |
| `standing-block-hip-abduction` | 170.8 | 170.8 | |
| `standing-ankle-inversion-eversion` | 149.5 | 149.5 | |
| `standing-elevated-hip-flexion-lift-off` | 147.5 | 147.5 | |
| `knee-tibial-rotation` | 131.5 | 131.5 | |
| `bent-knee-single-leg-heel-lowering` | 137.3 | 137.3 | |
| `bent-knee-soleus-raise` | 109.8 | 109.8 | |
| `footwork-toe-articulation` | 102.5 | 102.5 | |
| `dumbbell-calf-raise` | 76.4 | 76.4 | 73.1 |
| `single-leg-calf-isometric` | 72.1 | 72.1 | |
| `supported-kettlebell-calf-raise` | 107.4 | 89.1 | 79.5 |

The kettlebell raise was reported from its own test, which counts only the standing foot. The scan also counts the foot resting on the step.

Three more checks:

- **No earlier verdict moved.** On today's library, every clip without a held weight that the old scan judged gives the same balance rows, and all 652 give the same rows in every other class.
- **A support that is taken away is missed.** `stability-ball-hover-squat` passes against its ball and wall and reads 188 without them. `seated-dumbbell-triceps-extension` passes on its bench and reads 323 without it.
- **A weight can help as well as hurt.** `bulgarian-split-squat-one-dumbbell` read 65 with its dumbbell ignored. The dumbbell hangs on the front-leg side, and counting it brings the reading to 39, just under the limit.

## Ranked findings

Ranked by how wrong the pose looks, then by size. Left and right are the figure's.

![One finding per row from three views](findings.jpg)

Blue outlines everything the body rests on. The red line drops from the centre of mass of the body and its weights.

| # | Clip | Time (s) | View | With its weight | Body alone | What shows | Next |
| ---: | --- | --- | --- | ---: | ---: | --- | --- |
| 1 | `tall-kneeling-dumbbell-overhead-raise` | 0 to 1.3, 4.7 to 6, peak 0.04 | right side | 93 | 0 | Two dumbbells are held straight out at shoulder height with the hips stacked over the knees. The weight falls in front of the knees. | **Needs a pick.** Bringing it back moves the hips or the trunk, or changes how the weights are held. |
| 2 | `split-stance-row-to-high-abduction` | 0 to 1.4, 3.1 to 4.9, peak 0.48 | front | 66 | 0 | One dumbbell reaches forward on the right while the hips stay on the line between the feet. The weight falls to the right of both feet. | Shift the hips a few centimetres left as the arm reaches. |
| 3 | `dumbbell-bent-over-row` | 2.8 to 3.2, peak 3.2 | right side | 52 | 6 | The hinge leaves the shoulders, and the hanging dumbbells, ahead of the toes. Even unloaded the weight sits at the tip of the toes. | Send the hips back with the trunk angle unchanged. |
| 4 | `bulgarian-split-squat-two-dumbbells` | 4.1 to 4.4, peak 4.4 | front | 71 | 65 | At the top of the rep the weight sits between the feet, about 7 cm to the right of the front foot. | **Report only.** The pose was approved on 2027-01-01 and copies row 5. |
| 5 | `bulgarian-split-squat` | 4.1 to 4.4, peak 4.4 | front | | 66 | The same pose without dumbbells. It was "seen, unclear" in the second pass. | **Needs a pick**, with row 4. Two approved clips copy this one to within 1 mm. |
| 6 | `wall-sit-hinge-fly` | 1.3 to 2.1, peak 2.12 | right side | 85 | 104 | The seat drifts from 4 to just over 15 from the wall as the trunk hinges, which is a hair past what counts as touching. | Known and harmless. The dumbbells bring the weight 20 closer to the feet. |
| 7 | `pelvic-roll-up-fly` | 2.2 to 2.5, peak 2.28 | right side | 56 | 63 | The body rests on a small patch of the upper back at the top of the roll. | Known. Skin does not squash, so the patch reads smaller than it is. |

**Rows 2 and 3 are fixed, and the picks for rows 1, 4 and 5 are made and applied.** See [the fixes and options](fixes/README.md) and [the applied picks](picks/README.md).

**Eleven more clips keep the readings they had.** None holds a weight, and the [second pass](../library-coverage.md#second-pass-every-lead-viewed) judged each of them intended or harmless: `hollow-rock` (96), `shin-box-switch` (72), `bent-knee-curl-up` (71), `hip-car` (58), `soft-knee-march` (55), `forward-step-up` (52), `forward-step-down` (49), `standing-block-hip-abduction` (48), `crab-reach` (47), `lateral-step-up` (45) and `tuck-l-sit` (41).

**The 63 clips the scan used to skip and now checks raise nothing.** That covers the 20 on a ball, roller, dome, platform or sloped pad, the 42 with a band tied to a post and the cane walk.

### Moving clips

The scan only judges still poses. A second read with no stillness rule found 60 checked clips that pass 40 at some moment. Eight with equipment spend the longest there, and each was rendered at its peak: `turkish-get-up` (176), `side-step-squat` (142), `suitcase-carry` (125), `kettlebell-get-up-to-elbow` (112), `banded-farmer-side-steps` (98), `single-arm-overhead-walk` (61), `seated-pick-up-to-stand` (57) and `padded-bar-box-squat` (54). All eight are mid step, mid roll or the instant the seat leaves a box or bench, which is how those movements work.

## Limits

- **The masses are assumptions.** Rows 1 to 3 read 0 to 6 for the body alone. Halving the weights roughly halves what they add.
- **Touching is not carrying.** Skin within 15 of a support counts, so a foot that only taps the floor or a hand that only brushes a bench still widens the base.
- **Bands and cables are treated as slack.** A clip that needs a band to stay up would raise a lead, and none does.
- **Only still poses are judged**, and only on the Original figure. Nothing here was watched in playback.

## Repeat it

```sh
npm --prefix viewer ci && make build viewer-lib
AUDIT_JOBS=4 node scripts/audit/drift.mjs          # writes dist/audit/drift.json and prints the counts
node --test scripts/audit/balance.test.mjs
SHEETS=docs/motion-audit/equipment-balance node docs/motion-audit/second-pass/sheets.mjs
```

Each clip in `drift.json` has `balance` (`checked`, `exempt: reason` or `unknown: reason`), `rests` (what the base needed), `carries` (the counted weight) and `caveat` (a band whose pull is not counted). Each balance lead has `value` for the body with its weights and `body` for the body alone.

To repeat the check on the old clips, put the eleven motion files from the parents of `228af18` and `ddcf687` in a folder shaped like a checkout, compile them into its `dist/motions`, and run:

```sh
BALANCE_BASELINE=/path/to/that/folder node --test scripts/audit/balance.test.mjs
```

The clips were built at [1b55c63](https://github.com/dixmcmillan/anatomy-rig/commit/1b55c63). [views.json](views.json) holds the time, camera, centre of mass and support outline of every tile.
