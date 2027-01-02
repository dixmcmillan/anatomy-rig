# Balance with equipment: the two picks, applied

**Both open picks from the [balance scan with equipment](../README.md) are now in the shipped clips.** The tall-kneeling raise leans back from the knees in one line, and the Bulgarian split squat stands with its hips over the front foot. Four clips changed.

Sizes are mm. "Off balance" is the horizontal distance from the centre of mass of the body and its dumbbells to the edge of what holds it up, at the worst key, frame or half frame. Each dumbbell counts as 8 kg on a 70 kg figure. 0 means the weight is over the support.

| Clip | Off balance before | Off balance now | Samples over the 40 limit before | Now |
| --- | ---: | ---: | ---: | ---: |
| `tall-kneeling-dumbbell-overhead-raise` | 92.8 | **0** | 124 of 289 | 0 |
| `bulgarian-split-squat` | 66.4 | **6.2** | 96 of 265 | 0 |
| `bulgarian-split-squat-one-dumbbell` | 39.3 | **0** | 0 of 265 | 0 |
| `bulgarian-split-squat-two-dumbbells` | 70.9 | **9.0** | 102 of 265 | 0 |

[offsets.csv](offsets.csv) has the reading before and after at all 1,084 keys, frames and half frames, with the dumbbells and for the body alone.

## tall-kneeling-dumbbell-overhead-raise

**Picked: lean back in one line.** This is option B of [pick 1](../fixes/README.md#pick-1-tall-kneeling-dumbbell-overhead-raise). With the hips stacked over the knees and 8 kg held straight out in each hand, the weight fell 93 in front of the knees.

![Before above after: from the right at 0, 1 and 2 seconds, from the front, and at the top](tall-kneeling-before-after.jpg)

Blue outlines the skin on the floor. The red line drops from the centre of mass of the body and its dumbbells.

| | Before | Now |
| --- | ---: | ---: |
| Lean back from the knees | 0° | 11° |
| Trunk lean on the thighs | 0° | 0° |
| Knee bend | 96° | 107° |
| Hips behind the knees | 0 | 84 |
| Shoulders behind the knees | 11 in front | 171 |
| Height of the head above the floor | 1,133 | 1,112 |
| Hands above the shoulders at the start | 76 | 76 |
| Hands in front of the shoulders at the top | 80 | 6 behind |

- **The whole body tips back 11° from the knees.** Thighs, hips, ribs and head stay in one line. The hips do not bend and the spine angles are untouched, so there is no hinge and no rib flare. It is built the same way as the lean in [`tall-kneeling-reverse-nordic`](../../../motions/tall-kneeling-reverse-nordic.json).
- **The arms start 11° lower on the trunk, at 80° instead of 91°.** That keeps the weights at shoulder level, as the setup text says. Left at 91° on a trunk that leans back, the hands sat 159 above the shoulders. The rendered option had them there, so this is one change from it.
- **The top of the raise is unchanged on the trunk at 161°.** With the lean, that now puts the weights straight above the shoulders.
- The description and the setup text each gained the lean. The cues, times and muscle highlights are unchanged.

## bulgarian-split-squat and its two dumbbell clips

**Picked: both feet stay where they are and the hips stand 65 further over the front foot.** This is the second option on the [fourth pass options page](../../fourth-pass-options/README.md#bulgarian-split-squat), and the shipped clip now equals [that candidate](../../fourth-pass-options/candidates/bulgarian-split-squat-hips-over-foot.json). At the top of the rep the hips stood midway between the feet, so the weight fell 66 beside the front foot.

![Each clip before above after: from the front and from above at the top, from the front at the bottom, from behind at the top, and from the left at the bottom](bulgarian-split-squat-before-after.jpg)

Blue outlines the support: the front foot on the floor joined to the rear foot on the bench. The camera is in the same place in every tile, so the feet and the bench line up between rows.

| | Before | Now |
| --- | ---: | ---: |
| Hips moved toward the front foot at the top | 0 | 65 |
| Hips moved toward the front foot at the bottom | 0 | 27 |
| Hips sway sideways, top to bottom | 33 | 5 |
| Width between the ankles | 287 | 287 |
| Front ankle moved | | 0.7 |
| Rear ankle on the bench moved | | 0 |
| Front ankle outside its hip joint at the top | 57 | 9 inside |
| Front hip angle | 4° out | 0.6° in |

- **The same change is in all three clips.** [A test](../../../scripts/audit/regressions-balance.test.mjs) holds the two dumbbell clips to the same squat within 1, and it still passes. The dumbbells hang beside the hips as before.
- **The rep now goes straight down and up.** The hips used to drift 33 toward the front foot on the way down.
- **Each foot turns a little about its ankle.** The front toes come 6 in, so the foot points straight ahead under its knee. The rear toes go 14 out on the bench, because the rear shin now reaches the same spot from further left.
- Depth, trunk angle, arms, cues, times and muscle highlights are unchanged.
- **The plain and two-dumbbell clips read 6 and 9 at the top, not 0.** The support is the strip from the front foot to the rear foot on the bench, and the centre of mass sits just to the inside of it. That is well under the 40 limit, and it is the pose that was picked. A larger shift would reach 0.

## Checks

- [The new test](../../../scripts/audit/posture-picks-balance.test.mjs) reads all four clips at every key, frame and half frame. It checks the lean and the one line on the kneeling raise. On the split squats it checks the weight, the planted front foot, the ankle width and the sideways sway. It fails on the old clips.
- These are stills and measurements. Nothing here was watched in playback.

## Repeat it

After `make build viewer-lib`:

```sh
node --test scripts/audit/posture-picks-balance.test.mjs scripts/audit/regressions-balance.test.mjs
node scripts/audit/drift.mjs tall-kneeling-dumbbell-overhead-raise bulgarian-split-squat bulgarian-split-squat-one-dumbbell bulgarian-split-squat-two-dumbbells
```

To rebuild the sheets, copy the four clips and their versions from before this change (with `-before` added to their IDs) into a scratch `motions` folder, compile it into a scratch `dist/motions` with `scripts/compile_motion.py --motions-dir`, and run `SHEETS=docs/motion-audit/equipment-balance/picks node docs/motion-audit/second-pass/sheets.mjs` from a folder that holds that `dist`. [views.json](views.json) holds the time, camera, centre of mass and support outline of every tile.
