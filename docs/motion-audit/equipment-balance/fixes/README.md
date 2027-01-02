# Balance with equipment: two fixes and two picks

**Two rows now carry their dumbbells over their feet. Two more clips needed a pick. Both picks have since been made and [applied](../picks/README.md).** These are the first five [ranked findings](../README.md#ranked-findings) of the balance scan with equipment. The rest were already known and harmless.

Sizes are mm. "Off balance" is the horizontal distance from the centre of mass of the body and its dumbbells to the edge of the skin on the floor, at the worst key, frame or half frame. Each dumbbell counts as 8 kg on a 70 kg figure. 0 means the weight is over the support.

| Clip | State | Off balance before | Off balance now | Body alone before | Body alone now |
| --- | --- | ---: | ---: | ---: | ---: |
| [`dumbbell-bent-over-row`](#dumbbell-bent-over-row) | **Fixed** | 52.4 | **0** | 5.8 | 0 |
| [`split-stance-row-to-high-abduction`](#split-stance-row-to-high-abduction) | **Fixed** | 65.9 | **15.1** | 0 | 0 |
| [`tall-kneeling-dumbbell-overhead-raise`](#pick-1-tall-kneeling-dumbbell-overhead-raise) | [Picked B and applied](../picks/README.md) | 92.8 | **0** | 0 | 0 |
| [`bulgarian-split-squat`](#pick-2-bulgarian-split-squat) and its two dumbbell siblings | [Picked and applied](../picks/README.md) | 39.3 to 70.9 | **0 to 9.0** | 64.5 to 66.4 | 4.3 to 6.2 |

[offsets.csv](offsets.csv) has the reading before and after at all 488 keys, frames and half frames of the two fixed clips. Phases, cues, times, muscle highlights and arm angles are unchanged in both.

## The two fixes

![Before and after, one clip per pair of rows](before-after.jpg)

Blue outlines the skin on the floor. The red line drops from the centre of mass of the body and its dumbbells.

### dumbbell-bent-over-row

The hinge left the shoulders and the hanging dumbbells ahead of the toes. Even without the dumbbells the weight sat 6 past the tip of the toes.

- **The hips sit 84 further back and 10 lower.** The shins stand nearly upright: ankle bend goes from 11° to 5° and hip bend from 82° to 88°. The trunk angle, knee bend and arms are unchanged.
- Samples over the 40 limit: 42 of 193 before, 0 now. The feet do not move.

### split-stance-row-to-high-abduction

One dumbbell reaches forward on the right, and the hips stayed on the line between the feet, so the weight fell to the right of both feet for 195 of 295 samples.

- **The hips sit 32 to 69 further left, furthest when the right arm is straight out in front, and sway 36 across the rep.** The left hip moves 2.4° to 5.2° toward the midline and the right hip the same amount out. The hips sit 12 lower.
- **Both feet are now pinned to the floor.** Without the pins the shift lifted one foot 7.5 and slid it 6.1. With them neither foot moves.
- **It does not reach 0.** The base is a strip one foot wide, and the moving 8 kg swings the weight across it between keys. The worst sample is 15.1, at 4.2 s.

### Checks on the two clips

- [The new test](../../../scripts/audit/loaded-row-balance.test.mjs) reads both clips at every key, frame and half frame: the weight with the dumbbells, the body alone and both feet. It fails on the old clips.
- `drift.mjs`, `scan.mjs` and `arm-depth.mjs` raise nothing on either fixed clip, and the dumbbell grip test passes.

## Pick 1: tall-kneeling-dumbbell-overhead-raise

**Picked: B, lean back.** It is [applied](../picks/README.md#tall-kneeling-dumbbell-overhead-raise), with the arms starting 11° lower so the weights stay at shoulder level. The rest of this section is the record of the choice.

**The fix changes posture or how the weights are held, so it needs a pick.** With the hips stacked over the knees and 8 kg held straight out in each hand, the weight falls 93 in front of the knees. It is over them once the arms are overhead.

![Current and options A, B and C from the right at 0, 1 and 2 seconds](tall-kneeling-options.jpg)

| | Current | A. Hips back | B. Lean back | C. Weights at the shoulders |
| --- | ---: | ---: | ---: | ---: |
| Most off balance, 8 kg each | 92.8 | **0** | **0** | 31.9 |
| Most off balance, 2 kg each (estimate) | 22 | 0 | 0 | 0 |
| Hips behind the front of the knees | 2 | 115 | 90 | 2 |
| Trunk lean back | 0° | 0° | 11° | 0° |
| Knee bend | 96° | 111° | 107° | 96° |
| Hip bend | 0° | 15° | 0° | 0° |
| Arms at the start | straight out | straight out | straight out | elbows bent 125°, weights by the chin |

- **A** keeps the trunk upright and sits the hips a hand width behind the knees. It is no longer a stacked tall kneel.
- **B** keeps hips, ribs and head in one line and leans the line back from the knees. "Keep your ribs over your hips" still reads true. **Recommended**, with a smaller lean if the clip is meant for light weights.
- **C** keeps the stacked kneel and turns the raise into a press from the shoulders. The name and the setup text would change.
- **Leaving it** is defensible for light weights: at 2 kg each the reading is about 22, under the limit.

The candidates are in [candidates/](../candidates). Each carries the `prototype` tag.

## Pick 2: bulgarian-split-squat

**Picked: the second option, added on the [fourth pass options page](../../fourth-pass-options/README.md#bulgarian-split-squat).** Both feet stay where they are and the hips move 65 over the front foot. It is [applied to all three clips](../picks/README.md#bulgarian-split-squat-and-its-two-dumbbell-clips). Option A below was not picked. The rest of this section is the record of the choice.

**At the top of the rep the weight sits between the feet, 66 to the right of the front foot.** The second pass marked it "seen, unclear". It is not changed here because [`bulgarian-split-squat-one-dumbbell`](../../../motions/bulgarian-split-squat-one-dumbbell.json) and [`bulgarian-split-squat-two-dumbbells`](../../../motions/bulgarian-split-squat-two-dumbbells.json) copy its legs and trunk to within 1, and both were approved on 2027-01-01.

![Current above option A, from the front and from above](bulgarian-split-squat-option.jpg)

| | Current | A. Hips over the front foot |
| --- | ---: | ---: |
| Most off balance at the top | 66.4 | 2.5 |
| Most off balance at the bottom | 12.9 | 0 |
| Front hip | 4° out | 2° toward the midline |
| Rear hip | 4° out | 10° out |

- **A** moves the hips about 6 cm toward the front foot for the whole rep. The front foot stays pinned and the rear instep stays on the bench. No other scan class raises anything.
- With dumbbells counted, the two-dumbbell sibling reads 70.9 and the one-dumbbell sibling 39.3, because its dumbbell hangs on the front-leg side.
- **If A is picked, apply it to all three clips together**, or the [test that ties them](../../../scripts/audit/regressions-balance.test.mjs) fails.

## Repeat it

After `make build viewer-lib`:

```sh
node --test scripts/audit/loaded-row-balance.test.mjs
node scripts/audit/drift.mjs dumbbell-bent-over-row split-stance-row-to-high-abduction
```

To rebuild the sheets, copy the candidates, the current clips and the two old clips (with `-before` added to their IDs) into a scratch `motions` folder, compile it into a scratch `dist/motions` with `scripts/compile_motion.py --motions-dir`, and run `SHEETS=docs/motion-audit/equipment-balance/fixes node docs/motion-audit/second-pass/sheets.mjs` from a folder that holds that `dist`. [views.json](views.json) holds the time, camera, centre of mass and support outline of every tile.

These are stills and measurements. Nothing here was watched in playback.
