# Third pass: what still flags on main

**The fixes held. 106 of the 116 leads marked fixed no longer flag, and none of the other ten shows a visible fault in stills. Two leads are new: a cued lift, and a seat that now sinks 9 mm into the floor in `hip-flexion-twist-bridge`.** The largest problem left was one the scans cannot see: the feet hung 30 to 50 mm above the floor in 28 kneeling and hands-and-knees clips. **They are [now fixed](#still-open), along with most of this list.**

This reruns the audit for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221) on [8045e61](https://github.com/dixmcmillan/anatomy-rig/commit/8045e61) (after #406 and #409). It compares that with the [second pass](library-coverage.md#second-pass-every-lead-viewed) on [ddcf687](https://github.com/dixmcmillan/anatomy-rig/commit/ddcf687). No motion changed here. Sizes are in mm and times in seconds.

- [Counts](#counts)
- [Marked fixed but still flagging](#marked-fixed-but-still-flagging)
- [New since the second pass](#new-since-the-second-pass)
- [Still open](#still-open), brought up to date, with [what to fix next](#what-to-fix-next)
- [Fixed and confirmed clean](#fixed-and-confirmed-clean)
- [Method and limits](#method-and-limits)

## Counts

One row per clip and class, from [drift.mjs](../../scripts/audit/drift.mjs) at every key, frame and half frame (641 clips, 228,949 poses).

| Class | Second pass, as published | Second pass, today's scan | Now | Change |
| --- | ---: | ---: | ---: | ---: |
| `skate` | 70 | 70 | **59** | -11 |
| `rest` | 58 | 58 | **52** | -6 |
| `pop` | 38 | 38 | **21** | -17 |
| `balance` | 23 | 32 | **19** | -13 |
| `slip` | 18 | 18 | **16** | -2 |
| `gap` | 9 | 9 | **5** | -4 |
| `span` | 3 | 3 | **1** | -2 |
| `gearPop` | 1 | 1 | **1** | 0 |
| `turn` | 0 | 0 | **0** | 0 |
| `sink` | 0 | 0 | **0** | 0 |
| `hold` | 0 | 0 | **0** | 0 |
| **Rows** | **220** | **229** | **174** | **-55** |
| **Clips** | **175** | **182** | **148** | **-34** |

The scan learned to judge balance with held items, walls and poles in #400. So the old build was scanned again with today's scan, and "Change" compares those two. Rescanning it also gives the published 175 clips.

Where the 174 rows stand:

| State | Rows |
| --- | ---: |
| Intended or harmless, by the second pass verdicts | 157 |
| Marked fixed but still flagging | 10 |
| Still open | 6 |
| New (a second new row comes from the main scan) | 1 |

The [main scan](../../scripts/audit/README.md#interpretation-and-limits) (`run.mjs`) flags 31 rows in 23 clips, against 31 in 23 at the second pass. The counts per class match, but two clips swapped: `bear-sit-hip-abduction-pails-rails` no longer sinks its seat 8 into the floor, and `hip-flexion-twist-bridge` now [sinks its seat 9](#new-since-the-second-pass).

## Marked fixed but still flagging

Each was rendered at three times, close up and whole. **None is visible as a fault in a still.** The [playback review](playback-review/README.md) covered six of these ten and did not find any of these leads visible either.

| Clip | Class | When found | Now | At (s) | What a viewer sees |
| --- | --- | ---: | ---: | ---: | --- |
| [`pelvic-roll-up-fly`](third-pass/2-roll-up-with-weights.jpg) | `balance` | 470 | **70** | 2.48 | Only a number. The upper back and head are down. The scan ignores the weights held above the chest. |
| [`single-leg-heel-dig-bridge`](third-pass/4-single-leg-heel-dig.jpg) | `rest` | 64 | **70** | 2.00 | The cued lift. The fix was to the low back and head, and it raised the seat by 6. |
| [`half-kneeling-hamstring-curl`](third-pass/5-half-kneeling-curl.jpg) | `balance` | 302 | **63** | 0.72 | Hard to see. The knee now rests on the floor, but the body sits to the left of the narrow line from knee to front foot. One hand holds a pole. See [batch T4](#still-open). |
| [`hip-car`](third-pass/6-hip-car.jpg) | `balance` | 176 | **58** | 2.80 | The option the maintainer picked. One hand holds a post. |
| [`standing-block-hip-abduction`](third-pass/7-standing-block-abduction.jpg) | `balance` | 171 | **47** | 1.40 | The same pick. |
| [`hip-flexion-twist-bridge`](third-pass/8-twist-bridge.jpg) | `skate` | 81 (trunk) | **28** (seat) | 2.18 | Only a number. The seat turns as it lands. This contact read 23 before the last fix, hidden behind the larger trunk slide. The clip has a [different fault](playback-review/README.md#hip-flexion-twist-bridge) in playback: see [batch T2](#still-open). |
| [`weighted-prone-shoulder-hover`](third-pass/9-prone-hover-head.jpg) | `rest` | 46 (seat) | **24** (head) | 0.50 | As intended. The head rests on the forearm and hand. |
| [`balance-platform-band-bridge`](third-pass/10-platform-bridge-head.jpg) | `skate` | 46 | **22** | 2.27 | Only a number. The head moves a little as the hips rise. |
| [`pilates-double-leg-stretch`](third-pass/11-double-leg-stretch.jpg) | `rest` | 53 (ribs) | **14** (seat) | 4.00 | Only a number. The weight is on the low back just above the seat. Listed as a [known leftover](seat-curl-support/README.md#known-leftovers). |
| [`hollow-ankle-taps`](third-pass/12-hollow-ankle-taps.jpg) | `rest` | 64 (ribs) | **12** (seat) | 7.97 | The same. It is 0.2 over the limit. |

The second pass also lists one leftover from a fixed clip. [`supine-lumbar-rolls`](third-pass/1-seat-slides-in-the-rock.jpg) still slides its seat **123** (`skate`, 4.30 s). It is counted under [still open](#still-open). **Since fixed**, see [rolling without sliding](roll-travel.md).

## New since the second pass

| Clip | Class | Size | At (s) | Last changed by | Verdict |
| --- | --- | ---: | ---: | --- | --- |
| [`supine-hamstring-activation`](third-pass/3-hamstring-activation.jpg) | `rest` (seat) | **70** | 1.57 | da16b68, curl the low back in the two-leg bench heel press (#391) | Intended. The text says "curl the pelvis up". The scan ignores anything over 80. The lift used to reach 94 and now stops at 70, so it came into range. |
| [`hip-flexion-twist-bridge`](third-pass/14-seat-under-the-floor.jpg) | `floor` (seat), main scan | **9 under** | 2.60 | ca8c5d0, rest the arms in three bridges and close two ball gaps (#404) | **A small regression, and it came from #389**, one change earlier: that version already reads 9. The seat is over 4 under from 2.03 to 3.33 s. It was 1 above the floor before. Close up, its underside looks cut flat. From a normal view it does not show. |

Looking at single contacts in `drift.mjs`, two more are new: the seat in `pilates-double-leg-stretch` (14) and `hollow-ankle-taps` (12). Both are in the table above.

Four clips that already flagged grew a little, all after reviewed fixes:

| Clip | Contact | Before | Now | Why |
| --- | --- | ---: | ---: | --- |
| `lumbar-roll-up` | Seat, `rest` | 17 | 37 | The chosen low back curl lifts the hips more |
| `hip-flexion-twist-bridge` | Seat, `skate` | 23 | 28 | In the table above |
| `supine-to-prone-segmental-roll` | Right foot, `skate` | 34 | 38 | The roll itself |
| | Right hand, `skate` | 57 | 60 | The roll itself |
| `prone-press-up` | Trunk, `skate` | 21 | 24 | The hips now rest on the floor as it presses |

`arm-depth.mjs --distal-trunk` was also run on every clip that changed since the second pass. No hand or arm sits more than 3.2 inside the body in any of them.

## Still open

**Brought up to date on 1 January 2027, after #407, #411, #413, #416, #419, #421, #424, #427 and #428.** Of the eight batches, five are fixed, one is part fixed and two are open. Every size under "Now" was measured again on main at [3c41944](https://github.com/dixmcmillan/anatomy-rig/commit/3c41944), not copied from a write-up. The feet in T1 include the [change that came with this update](kneeling-feet.md#the-foot-itself). The sections above this one are still the scan of 8045e61.

"Off balance" is how far the estimated centre of mass is outside everything touching. "Jolt" is the largest change in speed of any point on the body between two baked frames, in mm/s. **Pick first** means a fix changes whole-body posture or support, so the maintainer should choose from rendered options.

| Batch | State | When found | Now | What is left |
| --- | --- | --- | --- | --- |
| T1. Feet hang when kneeling | **Fixed**, [write-up](kneeling-feet.md) | [24 clips](#t1-feet-that-hang-when-kneeling), toes 29 to 50 up | Toes within 0.5 of the floor in all 24. The foot is within 3.4 in the 22 hands-and-knees and kneeling clips that were changed | The foot, not the toes, is 15.5 up in `loaded-bird-dog` and 11 to 14 in four [half-kneeling clips](kneeling-feet.md#still-open) |
| T2. Hitches seen in playback | **Fixed**, [write-up](playback-review/README.md) | Six clips. `hip-flexion-twist-bridge` foot jumps 26 in one frame, seat 9 under the floor. `kickstand-hip-hinge` jolts 886 | Jolts: `hip-flexion-twist-bridge` 106 with the seat level with the floor, `kickstand-hip-hinge` 61, `dumbbell-suitcase-march` 398, `hip-hinge-reverse-lunge` 259, `prone-press-up` 84, `seated-shin-grab-stretch` 296 | Nothing |
| T3. Head and arms up between reps | **Fixed**, [write-up](crunch-head-rest/README.md) | `thoracic-twist-crunch` 136 off balance, head 66 up. `knees-up-cross-crunch` 132 and 67 | Both 0 off balance. Heads 1 and 2 up | The maintainer has not reviewed the option applied |
| T4. Beside a narrow base | **Open** | `bulgarian-split-squat` 66 off balance, `half-kneeling-hamstring-curl` 63 | 66 and 63, unchanged. Neither clip has changed | **Pick first.** Shift the pelvis toward the line between the two supports. Mild: both look steady in playback |
| T5. Travel and timing | **Part fixed**, [roll](roll-travel.md), [rollover](speed-changes.md#modified-90-90-liftoff-rollover) | `supine-lumbar-rolls` seat slides 123. `modified-90-90-liftoff-rollover` second turn jolts 1,552 | The seat slide is below the 20 the scan reports. The second turn of the rollover is settled, but the first still jolts 1,257 at 2.37 s | Slow the first turn of the rollover by 0.5 s, as the [second playback review](playback-review-2/README.md#modified-90-90-liftoff-rollover) tried. In review in [#429](https://github.com/dixmcmillan/anatomy-rig/pull/429). **Mechanical** |
| T6a. `tripod-get-up` | **Fixed**, [write-up](speed-changes.md#tripod-get-up) | 131 off balance as the seat lifts | 0 off balance as the seat lifts, from 0.77 s. The scan reports nothing | The maintainer has not reviewed it |
| T6b. `suspension-leg-swing` | **Open**, needs an answer | 73 beside the standing foot | 73, unchanged | Do the straps carry load? If so it is fine. If not, shift the pelvis. **Pick first** |
| U1 to U4. Balls, domes and straps | **Fixed**, [write-up](balls-domes-straps/README.md) | `prone-ball-hip-car` 120 off balance, `stability-ball-hover-squat` 63, `balance-dome-myotatic-crunch` back 30 up, feet 41 to 44 up in four clips | The first two are 0 off balance. The crunch keeps its low back on the dome throughout. Toes within 0.5 and the foot within 3.1 in all four | The maintainer has not reviewed the options applied |

A full `drift.mjs` scan of this tree lists 168 rows in 144 clips, down from the 174 in 148 in the [counts above](#counts). The changed feet add none.

### T1. Feet that hang when kneeling

This is the survey as it was found. [All 28 clips now rest their toes.](kneeling-feet.md)

![Lower legs of twelve clips from the side. Each shin slopes up from the knee and the foot is clear of the floor](third-pass/13-feet-hang-when-kneeling.jpg)

**The gap is visible in all twelve rendered.** It is clear at 42 and up, and milder near 30. The second pass raised four, as U4, and #407 fixes those. Its description also counts 26 others. That count came before #406 and used its own rule. This survey finds 24. All but `kneeling-forearm-plank` pin the shin. Neither scan flags it, because the pinned shin group includes the knee, which does touch the floor. This survey lists every clip where the shin stays down and the foot hangs 12 to 80 up for at least 90% of the time.

<details>
<summary>All 28 clips</summary>

| Clip | Foot | Height |
| --- | --- | ---: |
| `kneeling-forearm-plank` | both | 50 |
| `cat-cow` | both | 46 |
| `lumbar-cat-stretch` | both | 46 |
| `quadruped-hip-sweep` | left | 46 |
| `kneeling-suspension-triceps-extension` (#407) | both | 44 |
| `supported-shoulder-er-pails-rails` | both | 43 |
| `loaded-bird-dog` | right | 42 |
| `kneeling-overhead-lift-off` | both | 42 |
| `quadruped-bench-shoulder-stretch` | both | 42 |
| `quadruped-dumbbell-shoulder-extension` | both | 42 |
| `quadruped-overhead-band-row` (#407) | both | 42 |
| `prone-ball-hip-car` (#407) | left | 42 |
| `bench-prayer-stretch` | both | 42 |
| `prone-ball-shoulder-car` (#407) | both | 41 |
| `one-arm-kneeling-scapular-push-up` | both | 33 |
| `bird-dog` | right | 32 |
| `quadruped-knee-to-elbow` | right | 32 |
| `quadruped-leg-extension` | right | 32 |
| `quadruped-rock-back` | both | 32 |
| `quadruped-arm-reach` | both | 31 |
| `quadruped-cervical-retraction` | both | 31 |
| `quadruped-scapular-cars` | both | 31 |
| `scapular-protraction-pails-rails` | both | 31 |
| `quadruped-hip-capsular-cars` | left | 31 |
| `quadruped-hip-cars` | left | 31 |
| `quadruped-scapular-push-up` | both | 30 |
| `quadruped-wrist-extension-pails-rails` | both | 30 |
| `lumbar-locked-thoracic-segmentation` | both | 29 |

</details>

### What to fix next

1. **The [second playback review](playback-review-2/README.md).** Its six fixes, including the first turn of the rollover (T5), are in review in [#429](https://github.com/dixmcmillan/anatomy-rig/pull/429). Lay the foot of `loaded-bird-dog` down once that merges.
2. **T4 and T6b together.** Three clips, all about where the pelvis sits over the base. Show options first.
3. **The [feet still left](kneeling-feet.md#still-open).** Four half-kneeling clips, and the free leg at the start of two hands-and-knees clips.

## Fixed and confirmed clean

**106 of the 116 rows marked fixed no longer flag.** "Size" and "At" are from when each was found.

<details>
<summary>All 106 rows</summary>

| Clip | Class | Size | At (s) |
| --- | --- | ---: | ---: |
| `reverse-crunch` | `balance` | 502 | 1.23 |
| `half-kneeling-ankle-rock` | `balance` | 370 | 4.00 |
| `half-kneeling-hip-extension-pails-rails` | `balance` | 356 | 10.00 |
| `half-kneeling-ankle-dorsiflexion-pails-rails` | `balance` | 338 | 10.00 |
| `weighted-prone-shoulder-hover` | `balance` | 240 | 1.60 |
| `prone-abduction-hover` | `balance` | 238 | 3.80 |
| `prone-triceps-pulse-extension` | `balance` | 235 | 1.85 |
| `kneeling-ball-thoracic-cars` | `balance` | 229 | 4.80 |
| `prone-block-swimmer` | `balance` | 218 | 3.00 |
| `prone-shoulder-abduction-pails` | `balance` | 218 | 5.80 |
| `supported-hinge-rotation-reach` | `balance` | 182 | 1.62 |
| `mini-wipers` | `balance` | 165 | 2.78 |
| `supine-lumbar-rolls` | `balance` | 163 | 4.30 |
| `banded-single-leg-carry-hip-thrust` | `balance` | 152 | 2.13 |
| `standing-ankle-inversion-eversion` | `balance` | 150 | 3.80 |
| `dumbbell-suitcase-march` | `balance` | 148 | 1.80 |
| `standing-elevated-hip-flexion-lift-off` | `balance` | 148 | 4.56 |
| `pilates-double-leg-stretch` | `balance` | 145 | 4.00 |
| `bent-knee-single-leg-heel-lowering` | `balance` | 137 | 1.50 |
| `knee-tibial-rotation` | `balance` | 132 | 3.80 |
| `kneeling-downdog-roll-up` | `balance` | 127 | 0.03 |
| `suitcase-step-and-balance` | `balance` | 119 | 0.58 |
| `bent-knee-soleus-raise` | `balance` | 110 | 2.00 |
| `footwork-toe-articulation` | `balance` | 102 | 4.20 |
| `hollow-ankle-taps` | `balance` | 100 | 0.03 |
| `pilates-single-straight-leg-stretch` | `balance` | 100 | 0.25 |
| `supine-straight-knee-hip-flexion-pails-rails` | `balance` | 98 | 3.00 |
| `self-resisted-hamstring-hold-relax` | `balance` | 92 | 9.75 |
| `supported-kettlebell-calf-raise` | `balance` | 89 | 2.00 |
| `dumbbell-calf-raise` | `balance` | 76 | 2.67 |
| `kickstand-hip-hinge` | `balance` | 73 | 1.50 |
| `single-leg-calf-isometric` | `balance` | 72 | 2.00 |
| `half-kneeling-pole-shoulder-opener` | `gap` | 20 | 0.35 |
| `half-kneeling-hip-extension-pails-rails` | `gap` | 19 | 0.00 |
| `half-kneeling-ankle-dorsiflexion-pails-rails` | `gap` | 19 | 0.00 |
| `half-kneeling-ankle-rock` | `gap` | 19 | 0.00 |
| `bench-prayer-stretch` | `gap` | 16 | 1.17 |
| `bear-sit-hip-abduction-pails-rails` | `gap` | 12 | 8.00 |
| `frog-hip-ir-pails-rails` | `gap` | 10 | 0.00 |
| `bulgarian-split-squat` | `gap` | 10 | 0.00 |
| `standing-ball-scapular-cars` | `gearPop` | 9 | 0.00 |
| `kettlebell-goblet-squat` | `gearPop` | 8 | 2.30 |
| `single-hip-step-bridge` | `hold` | 23 | 1.15 |
| `seated-shin-grab-stretch` | `pop` | 15 | 5.83 |
| `double-yoga-block-pike-fold` | `pop` | 14 | 0.00 |
| `turkish-get-up` | `pop` | 14 | 12.08 |
| `seated-knee-cars` | `pop` | 13 | 0.00 |
| `standing-overhead-shelf-reach` | `pop` | 13 | 6.00 |
| `suitcase-step-and-balance` | `pop` | 12 | 0.00 |
| `kickstand-kettlebell-deadlift` | `pop` | 12 | 1.60 |
| `repulse-monkey` | `pop` | 11 | 4.20 |
| `separate-heaven-and-earth` | `pop` | 11 | 1.50 |
| `standing-hamstring-sweep` | `pop` | 10 | 0.83 |
| `pilates-saw` | `pop` | 10 | 3.75 |
| `standing-ball-scapular-cars` | `pop` | 10 | 0.00 |
| `supine-to-prone-segmental-roll` | `pop` | 10 | 11.12 |
| `pilates-double-leg-stretch` | `pop` | 10 | 3.50 |
| `lateral-ape-step` | `pop` | 9 | 3.00 |
| `warrior-ii-to-reverse-warrior` | `pop` | 9 | 6.17 |
| `eight-direction-star-excursion` | `pop` | 9 | 6.75 |
| `quadruped-bench-shoulder-stretch` | `pop` | 9 | 0.00 |
| `cloud-hands` | `pop` | 9 | 0.60 |
| `pilates-single-straight-leg-stretch` | `pop` | 8 | 0.50 |
| `bench-sit-to-stand` | `pop` | 8 | 2.29 |
| `suitcase-carry` | `pop` | 8 | 0.17 |
| `kettlebell-goblet-squat` | `pop` | 8 | 2.30 |
| `supine-straight-knee-hip-flexion-pails-rails` | `rest` | 79 | 0.58 |
| `pilates-single-straight-leg-stretch` | `rest` | 53 | 1.67 |
| `pilates-hundred` | `rest` | 44 | 0.50 |
| `self-resisted-hamstring-hold-relax` | `rest` | 41 | 0.50 |
| `prone-abduction-hover` | `rest` | 41 | 0.50 |
| `prone-block-swimmer` | `rest` | 41 | 0.50 |
| `prone-shoulder-abduction-pails` | `rest` | 41 | 0.50 |
| `prone-triceps-pulse-extension` | `rest` | 41 | 0.50 |
| `prone-femoral-nerve-glide` | `rest` | 34 | 4.00 |
| `prone-i-raise` | `rest` | 34 | 0.50 |
| `prone-t-raise` | `rest` | 34 | 0.50 |
| `prone-w-raise` | `rest` | 34 | 0.50 |
| `prone-y-raise` | `rest` | 34 | 0.50 |
| `prone-bilateral-swimmer` | `rest` | 30 | 0.50 |
| `prone-shoulder-er-lift-off` | `rest` | 30 | 0.50 |
| `supine-to-prone-segmental-roll` | `rest` | 24 | 6.48 |
| `prone-press-up` | `rest` | 21 | 3.50 |
| `leg-led-segmental-roll` | `rest` | 20 | 6.21 |
| `suitcase-carry` | `skate` | 592 | 1.10 |
| `side-step-squat` | `skate` | 394 | 6.10 |
| `suitcase-step-and-balance` | `skate` | 184 | 4.55 |
| `quadruped-knee-to-elbow` | `skate` | 180 | 3.96 |
| `bird-dog` | `skate` | 167 | 0.65 |
| `quadruped-leg-extension` | `skate` | 167 | 0.65 |
| `kneeling-downdog-roll-up` | `skate` | 110 | 0.72 |
| `hip-hinge-reverse-lunge` | `skate` | 81 | 4.20 |
| `hip-car` | `skate` | 73 | 6.40 |
| `banded-glute-bridge` | `skate` | 55 | 1.50 |
| `wall-bridge` | `skate` | 46 | 1.60 |
| `long-lever-heel-bridge` | `skate` | 39 | 5.00 |
| `supine-hamstring-activation` | `skate` | 33 | 1.40 |
| `pelvic-roll-up-fly` | `skate` | 28 | 1.40 |
| `eccentric-slider-hamstring-curl` | `skate` | 25 | 1.50 |
| `hamstring-bridge-walkout` | `skate` | 22 | 2.12 |
| `bench-prayer-stretch` | `slip` | 58 | 1.27 |
| `standing-stick-thoracic-opener` | `slip` | 34 | 0.38 |
| `kneeling-downdog-roll-up` | `slip` | 23 | 2.93 |
| `standing-ball-scapular-cars` | `span` | 65 | 2.70 |
| `single-leg-overhead-ball-lift` | `span` | 11 | 2.00 |
| `half-kneeling-ball-hip-flexor-stretch` | `span` | 10 | 1.40 |

</details>

## Intended or harmless

**157 rows**, unchanged verdicts from the [second pass list](library-coverage-leads.csv). This includes `floor-get-up`, a brisk drill that was watched for speed and left alone. They were not viewed again.

## Method and limits

- **Build.** All 641 clips were recompiled, one Blender process each. Every file matches the scanned build byte for byte.
- **Baseline.** The 88 clips that a later motion or compiler change could affect were rebuilt with the second pass compiler. The rest were reused. All were read with today's scripts. 53 clips differ between the two builds.
- **"Marked fixed"** means the [leads list](library-coverage-leads.csv) says so, plus `half-kneeling-hamstring-curl`, which the [report](library-coverage.md#the-clips-where-balance-is-not-judged) marks fixed but the list does not.
- **Foot survey.** It reads the shin and foot heights in the per clip traces that `run.mjs` writes.
- **Stills only.** Only the Original figure was scanned. Playback findings come from the [separate review](playback-review/README.md). Balance is an estimate and ignores held weights.
- **Not run.** `support-intent.mjs` was not rerun.

```sh
AUDIT_JOBS=4 node scripts/audit/drift.mjs
AUDIT_JOBS=4 node scripts/audit/run.mjs
SHEETS=docs/motion-audit/third-pass node docs/motion-audit/second-pass/sheets.mjs
```

[views.json](third-pass/views.json) holds the time and camera of every tile. Blue outlines what touches a support. The red line drops from the estimated centre of mass.
