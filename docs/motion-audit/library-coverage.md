# What the movement audit still missed

**Two clips slide their feet across the floor, two crunches balance on the head, and 14 face-down clips float at the hips.** The existing scan passes all of them. This report covers all 641 compiled clips for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221). No motion changed.

**Update:** the table below is the first pass. [The second pass](#second-pass-every-lead-viewed) has since looked at every open lead.

| Clips | Count |
| --- | ---: |
| Checked at every key, frame and half frame (228,511 poses) | 641 |
| With at least one lead from the new scan | 208 |
| Looked at in renders | 90 (81 with a lead, 9 without) |
| With a confirmed fault | 34 |
| With a lead nobody has looked at | 127 |
| Where balance could not be judged | 152 |

A lead is a measurement to look at, not a verdict. [Every lead](library-coverage-leads.csv) lists its time, landmark, size and review state. "Confirmed" means the fault was visible in a still render. Nothing here was judged in live playback.

## Second pass: every lead viewed

**Every open lead has now been looked at. 18 clips have a visible fault, and they fall into six batches.** [drift.mjs](../../scripts/audit/drift.mjs) was rerun on [ddcf687](https://github.com/dixmcmillan/anatomy-rig/commit/ddcf687). It now flags 175 of 641 clips, down from 208. No motion changed here.

| Leads, one row per clip and class | Rows | Clips |
| --- | ---: | ---: |
| Confirmed, visibly wrong in a still | 23 | 18 |
| Intended or harmless | 148 | 130 |
| Unclear | 21 | 21 |
| **Viewed in this pass** | **192** | **156** |
| Open in the first pass, no longer flag | 18 | 16 |
| Confirmed in the first pass, since fixed | 34 | 26 |
| Left alone, being handled separately | 18 | 14 |

Three of the 18 rows left alone are since settled by the [low back curl](low-back-curl/README.md) in `supine-hamstring-activation`, `single-leg-heel-dig-bridge` and `lumbar-roll-up`. The counts above are from before that.

A clip can have more than one verdict, so the clip counts overlap. Three of the 192 rows are new since the first pass, and all three are intended. [The list](library-coverage-leads.csv) gives each row its verdict and reason. Each lead was rendered at its peak from a view that shows the landmark, plus a wider one. A measurement alone did not count as a fault.

### Fix batches

Ranked by how wrong the movement looks. Sizes are in mm. Batches marked **pick first** change whole-body posture or support, so the maintainer should choose from rendered options before anything is applied.

| Batch | Clips and sizes | What shows | Likely fix |
| --- | --- | --- | --- |
| P1. Curl balanced on the seat (**fixed**) | `supine-straight-knee-hip-flexion-pails-rails` (ribs 79 up), `hollow-ankle-taps` (64), `pilates-double-leg-stretch` (53), `pilates-single-straight-leg-stretch` (53), `pilates-hundred` (44), `self-resisted-hamstring-hold-relax` (41) | A wedge of air runs from the seat to the shoulders. All but `pilates-hundred` are 92 to 145 off balance. | Round the low back and tip the pelvis back until the lower ribs rest, as in the [supine curl repair](supine-curl-support/README.md). **Fixed** that way, except the first clip, which now lies flat. See [before and after](seat-curl-support/README.md) |
| P2. Weight beside or ahead of the foot, **fixed** | `supported-hinge-rotation-reach` (182 off balance), `dumbbell-suitcase-march` (148), `kickstand-hip-hinge` (73) | The pelvis stays between the feet, or the trunk tips forward with the hips still over the foot. | Shift the pelvis over the standing foot, as in [standing balance](standing-balance/README.md). Send the hips back in the hinge. [Fixed](posture-options/README.md) |
| P3. Head and arms hang, **fixed** | `mini-wipers` (head 68 up, 165 off balance) | The figure lies flat with its head and arms in the air. The text asks for no lift. | Rest the head and arms and level the trunk. [Fixed](posture-options/README.md) |
| P4. Knee or foot drags | `quadruped-knee-to-elbow` (180), `bird-dog` (167), `quadruped-leg-extension` (167), `hip-hinge-reverse-lunge` (81) | The knee slides along the floor before it lifts, or as it returns. In the lunge the flat foot slides into place. | Lift the knee 20 to 30 before the reach. Bring the foot down from above. **Fixed**, see [before and after](lift-before-travel/README.md) |
| P5. Face down in a roll or press, **fixed** | `supine-to-prone-segmental-roll` (head 24 up, hips 19), `leg-led-segmental-roll` (hips 20), `prone-press-up` (hips 21) | The hips and thighs hang just clear. In the first, the head does too. | Use the [face-down setup](face-down-setup/README.md) already chosen for the prone clips. [Fixed](posture-options/README.md) |
| P6. Elbow jump | `seated-shin-grab-stretch` (63 in one frame at 5.83 s) | The left elbow snaps inward between two neighbouring frames, then carries on slowly. | Keep the elbow on one side as the left hand changes from a palm to a touch contact. **Fixed**, see [before and after](lift-before-travel/README.md#elbow-jump) |

P5 is the mildest to look at. P6 is a single frame.

**P2, P3 and P5 are fixed.** See [the options, picks and results](posture-options/README.md). The sheets below show the clips as they were found.

**P1**

![Six curls seen from floor level, each with a gap under the ribs](second-pass/1-curl-on-the-seat.jpg)

**P2**

![Three standing clips with the centre of mass outside the support](second-pass/2-weight-beside-the-foot.jpg)

**P3**

![Lying flat with the head and arms in the air](second-pass/3-head-and-arms-hang.jpg)

**P4**

![Three knees and one foot at the start and end of each slide](second-pass/4-knee-and-foot-drag.jpg)

**P5**

![Three face-down poses with the hips and thighs off the floor](second-pass/5-face-down-in-rolls.jpg)

**P6**

![The left elbow on three neighbouring frames](second-pass/6-elbow-jump.jpg)

Blue outlines everything touching a support. The red line drops from the estimated centre of mass.

### What stays unclear

- **18 speed changes, since settled.** All 18 are fixed. See [every curve](speed-changes.md).
- **`thoracic-twist-crunch` and `knees-up-cross-crunch`.** Their head and arms stay up between reps, much as in P3. The text says to lower the shoulders but not the head. A coach should say whether the head should rest.
- **`tripod-get-up`, since settled.** The seat lifted before the body leaned onto the hand. It now [leans first](speed-changes.md#tripod-get-up).

### The clips where balance is not judged

The first pass skipped 152 clips. **It is 160 today**, because eight clips gained a pole or a rack. The scan skips the whole clip when it contains any listed item, whether or not that item carries weight.

| Why it is skipped | Clips | Could it be judged? |
| --- | ---: | --- |
| A band, dowel or ball that touches only the figure | 29 | **Yes, as the scan stands.** It cannot hold the body up. |
| A wall, pole or bar | 54 | **Mostly.** Count the skin touching it as support. |
| A band tied to a pole | 42 | Partly. The pull is not known, so a lead would only be a prompt to look. |
| A roller, ball, platform, dome or tilted board | 17 | Not yet. The scan cannot measure distance to these shapes as support. |
| Straps, landmine, sled or cane | 16 | No. They carry an unknown share of the weight. |
| Never still for long enough | 2 | No. Both are continuous drills. |

A throwaway trial of the first two rows covered 83 clips:

- **Held or looped items:** 3 of 29 were over the 40 mm limit.
- **Wall, pole or bar:** 19 of 54 were over the limit from the floor alone, and 7 once the touching skin counted. Hanging from a bar raised one false lead, `pull-up`.

![Four clips the trial raised](second-pass/balance-trial.jpg)

- **`half-kneeling-hamstring-curl` has a visible fault.** Its kneeling knee hangs 43 mm above the floor for the whole clip. No scan reports it, because the clip does not declare that knee as a contact. It is not in the counts above. It belongs with the [floating knees](floating-knees-sudden-starts.md#floating-knees). **Since fixed**: [the knee now rests on the floor](lift-before-travel/README.md#kneeling-knee).
- **`standing-slider-adduction` is a false lead.** One foot rests on a sliding disc, which the trial did not count as support.
- **`kneeling-ball-thoracic-cars` and `banded-single-leg-carry-hip-thrust`** need a proper look. The first is [since fixed](equipment-drift.md#the-kneeling-circle): its feet hung above the floor.

**Suggested scan change, not made here.** Skip a clip only when an item can carry weight from outside, so held and looped items no longer count. For a wall, pole or bar, add the touching skin to the support outline, count sliding discs, and ignore poses with nothing on the floor. That would leave 77 clips unjudged. A wall or pole mostly pushes sideways, so a pass there is weaker evidence than a pass on the floor.

### Repeat the second pass

```sh
AUDIT_JOBS=4 node scripts/audit/drift.mjs
node docs/motion-audit/second-pass/sheets.mjs
```

[views.json](second-pass/views.json) holds the time, camera and size of every tile.

## Balance with a held item, wall or pole

**Update:** the scan has since been extended to [count held weights and check clips on balls, rollers and bands](equipment-balance/README.md). It now checks 629 of 652 clips. The counts below are from before that.

**Four more clips have a visible balance fault.** The scan used to skip every clip with a listed item. It now judges 561 of 641 clips, up from 481, and raises nine new balance leads. Four are confirmed, five are intended or harmless and none is unclear. No motion changed. This puts the [suggested scan change](#the-clips-where-balance-is-not-judged) in place and replaces the skip rule under [Limits](#how-the-new-scan-works).

| What the balance reading rests on | Clips |
| --- | ---: |
| The floor, a bench, box, block or sliding disc | 517 |
| The floor and a wall, pole or bar | 44 |
| **Judged** | **561** |
| Skipped: a band tied to a pole | 42 |
| Skipped: a roller, ball, platform, dome or tilted board | 17 |
| Skipped: straps, landmine, sled or cane | 16 |
| No reading: nothing on the floor while still | 4 |
| No reading: never still for long enough | 1 |
| **Not judged** | **80** |

- **A pass on a wall, pole or bar is weaker evidence than a pass on the floor.** They mostly push sideways, but the scan counts the skin touching them as if it carried weight. The scan prints this note, and each clip in `drift.json` has a `balance` field naming what it rests on.
- **The estimate was 77, not 80.** It did not allow for three clips that hang from a bar. The fourth with nothing on the floor is `low-pogo-hops`, which is only still in the air.
- **No earlier verdict changed.** All 483 clips the old scan did not skip give the same balance rows, and all 641 give the same rows in every other class. Two of the 483 never gave a reading, before or now.
- **Clips scanned.** The library at [4029c2c](https://github.com/dixmcmillan/anatomy-rig/commit/4029c2c), then the 12 clips with a ball again after [#394](https://github.com/dixmcmillan/anatomy-rig/pull/394). Their balance results did not move.

![The four confirmed clips, one per row](second-pass/7-balance-with-items.jpg)

Blue outlines everything touching a support. The red line drops from the estimated centre of mass. Held weights are ignored.

### Fix batches for these clips

Sizes are in mm. **Pick first** has the same meaning as in the [second pass](#fix-batches).

| Batch | Clip and size | What shows | Likely fix |
| --- | --- | --- | --- |
| I1. Weight beside the foot, **fixed** | `banded-single-leg-carry-hip-thrust` (151 off balance) | It stands on the right foot with the pelvis still midway between the feet, for the whole clip | Shift the pelvis over the foot. Same fault as P2. [Fixed](item-balance/README.md) |
| I2. Folded forward on nothing, **fixed** | `kneeling-downdog-roll-up` (127 off balance, hands 64 up, feet 36 up) | The trunk reaches far ahead of the knees while both hands hang in the air | Sit the hips back towards the heels, or rest the hands on the floor. Lower the feet too. [Fixed](item-balance/README.md) |
| I3. Kneeling limb hangs | `half-kneeling-hamstring-curl` (knee 43 up, 302 off balance), `kneeling-ball-thoracic-cars` (feet 38 up, 229 off balance, [since fixed](equipment-drift.md#the-kneeling-circle)) | The kneeling knee never reaches the floor. In the second, only the fronts of the knees touch and the shins slope up. | Lower the knee, and lay the shins and feet down, as in the [floating knees](floating-knees-sudden-starts.md#floating-knees). The trunk can keep its shape, so no pick is needed. |

### Intended or harmless

- **`hip-car` (58) and `standing-block-hip-abduction` (47).** One hand holds a fixed post. The maintainer [picked this](standing-balance/README.md#decisions) with these sizes shown.
- **`soft-knee-march` (55).** The pelvis stays between the feet, but each hand holds a fixed pole.
- **`partial-nordic-hamstring-curl` (136).** The bar holds the heels down, which is what allows the lean.
- **`wall-sit-hinge-fly` (104).** The seat moves from 4 to just over 15 from the wall, a hair past the touch limit.

## The 80 clips the balance scan cannot judge

**Six of the 80 have a visible fault, one is unclear and 73 are fine.** In these clips an item carries an unknown share of the weight, or the scan finds no still pose on the floor. Each one was judged by eye instead. No motion changed.

| Why the scan skips it | Clips | Confirmed | Unclear | Intended or harmless |
| --- | ---: | ---: | ---: | ---: |
| A band tied to a pole | 42 | 1 | 0 | 41 |
| A roller, ball, platform, dome or tilted board | 17 | 4 | 0 | 13 |
| Straps, landmine, sled or cane | 16 | 1 | 1 | 14 |
| Nothing on the floor while still | 4 | 0 | 0 | 4 |
| Never still for long enough | 1 | 0 | 0 | 1 |
| **Total** | **80** | **6** | **1** | **73** |

Each clip was rendered at the setup, the end and its hardest pose, where the centre of mass is furthest outside the floor support. If it never leaves the support, the hardest pose is the one furthest from the middle. Where that pose missed the main action, the middle of the movement was rendered too (57 clips). The question was whether a person could hold the pose with the help the item can give.

[The list](library-coverage-leads.csv) has a `by eye` row for each clip. Its size is the peak distance outside the floor and flat supports alone, ignoring the item. It is blank when only the item carries the body. 23 clips are over 40 mm on that measure, and most are fine because the item holds the rest.

### Fix batches for the 80

Sizes are in mm. **Pick first** has the same meaning as in the [second pass](#fix-batches). `prone-ball-hip-car` is in two batches.

| Batch | Clips and sizes | What shows | Likely fix |
| --- | --- | --- | --- |
| U1. Squat behind the heels, **fixed** | `stability-ball-hover-squat` (63 off balance, over 40 from about 0.8 to 2.8 s) | The hips sit back over the ball without touching it, 45 clear. The trunk stays fairly upright and the hands stay close to the body, so nothing stops a fall backwards. | Lean the trunk and reach the arms forward until the weight is over the feet, then move the ball to suit. [Fixed](balls-domes-straps/README.md#u1-stability-ball-hover-squat) |
| U2. Crunch off the dome, **fixed** | `balance-dome-myotatic-crunch` (back 30 up, pelvis 43 to 47 up) | The back leaves the dome by about 0.6 s and returns near 4.6 s. Between them only the feet touch anything. The pelvis never rests on the dome. | Seat the low back and pelvis on the dome and curl the ribs from there. [Fixed](balls-domes-straps/README.md#u2-balance-dome-myotatic-crunch) |
| U3. One knee and a ball, **fixed** | `prone-ball-hip-car` (120 off balance, hands 16 up) | The right leg circles out to the side while the left knee and the ball carry everything. Both hands hang just above the floor. | Rest both palms on the floor. [Fixed](balls-domes-straps/README.md#u3-prone-ball-hip-car) |
| U4. Feet hang in kneeling, **fixed** | `kneeling-suspension-triceps-extension` (feet 44 up), `quadruped-overhead-band-row` (42), `prone-ball-hip-car` (left foot 42), `prone-ball-shoulder-car` (41) | Only the fronts of the knees touch and the shins slope up, for the whole clip | Lay the shins and feet down, as in [I3](#fix-batches-for-these-clips). The trunk can keep its shape, so no pick is needed. [Fixed](balls-domes-straps/README.md#u4-feet-in-kneeling) |

**All four batches are fixed.** See [the options, picks and results](balls-domes-straps/README.md). The sheets below show the clips as they were found.

An [earlier review](prone-ball-shoulder.md#supports-reviewed-for-221) saw the hands in U3 and left them, because the text asks only for chest support. It did not measure balance, which is why this is raised again.

**U1**

![A squat in front of a ball with the centre of mass behind the heels](second-pass/8-hover-squat-behind-the-heels.jpg)

**U2**

![A crunch with a gap between the back and the dome](second-pass/9-crunch-off-the-dome.jpg)

**U3**

![Chest on a ball with one knee down and both hands in the air](second-pass/10-one-knee-and-a-ball.jpg)

**U4**

![Four kneeling clips with the feet above the floor](second-pass/11-feet-hang-in-kneeling.jpg)

Blue outlines everything touching the floor or an item. The red line drops from the estimated centre of mass.

### What stays unclear in the 80

- **`suspension-leg-swing` (73 beside the standing foot).** Unclear, left for the maintainer: do the straps carry load or only steady the body? The pelvis stays midway between the feet and each hand holds a strap, so uneven pull on the straps could hold this. It is not counted as a fault. **Since fixed**: [the figure now stands over its foot](regressions-balance/README.md#suspension-leg-swing).

### Large readings that are fine

- **Straps:** in five leans and three squats the straps hold 77 to 329 of offset, which is the exercise.
- **`spanish-squat` (258):** the strap behind the shins allows the sit back.
- **Platforms, roller and sloped bench (90 to 899):** the body lies between the item and the floor.
- **`gluteal-foam-roll` (74, or 36 with the roller):** skin does not squash, so the buttock touches one small patch. A real one would cover more of the roller.
- **`low-pogo-hops` (94):** this shows only at take-off and landing. The weight is over the feet once the heels come down.
- **`cane-assisted-walking` (57) and `forward-sled-drag` (56):** the body passes inside the standing foot in mid step.

**Limits.** These are still renders of the Original figure. Nothing was judged in playback, and how hard a band or strap pulls is not modelled. The clips were built at [03cc3a4](https://github.com/dixmcmillan/anatomy-rig/commit/03cc3a4), and none of the 80 has changed since. [views.json](second-pass/views.json) holds the time and camera of every tile above.

## Top findings

Ranked by how wrong the movement looks, then by size. Left and right are the figure's. All sizes are in mm.

![Ten findings, one per row, in the order of the table](library-coverage-top.jpg)

| # | Clip | Time (s) | View | Landmark | Expected | Observed | Size |
| ---: | --- | --- | --- | --- | --- | --- | ---: |
| 1 | `suitcase-carry` | 1.1, 2.0 | left side | Each planted foot | The stance foot stays put while the body passes over it | The figure walks on the spot, so the stance foot slides back every step | 592 L, 573 R |
| 2 | `side-step-squat` | 5.0 to 6.1 | front | Both feet | One foot steps in | Both feet stay on the floor and glide in together | 394 R |
| 3 | `reverse-crunch` | 1.23 | low side | Head, upper back | Upper back and arms carry the body as the pelvis curls | Only the back of the head touches. Ribs are 15 to 20 up and the hands 66 to 99 up. [Since fixed](supine-curl-support/README.md) | 502 off balance |
| | `pelvic-roll-up-fly` | 1.90 | low side | Head, upper back | Shoulders carry the lift | Same fault. Seat is 108 up. [Since fixed](supine-curl-support/README.md) | 470 off balance |
| 4 | `standing-ball-scapular-cars` | 2.7 | front | Ball | A ball keeps its size | The ball is drawn to fit the gap between the hands, so it shrinks as they come in | 65 |
| 5 | `hip-car` | 2.8 | front | Body over left foot | Weight shifts onto the standing leg | The pelvis stays midway between the feet | 176 off balance |
| 6 | `bent-knee-single-leg-heel-lowering` | 1.5 | right side | Body over right toes | Weight moves forward over the forefoot as the heel rises | The body hangs behind the toes | 137 off balance |
| 7 | `supine-lumbar-rolls` | 0, 4.3 | low side | Seat | Seat and both heels down in the tuck | The seat hangs in the air. [Since fixed](supine-curl-support/README.md) | 49 up |
| 8 | `prone-abduction-hover` | whole clip | low side | Pelvis, thighs, feet | Hips and thighs rest on the floor | Only the face and chest touch. Feet are 101 up. [Since fixed](face-down-setup/README.md) | 41 up |
| 9 | `standing-stick-thoracic-opener` | 0 to 0.38 | from above | Right hand on pole | "Grip steady" | The hand swings 78° round the pole and the palm moves from 17 to 32 from its centre | 34 slip |
| 10 | `half-kneeling-hip-extension-pails-rails` | 0, 10 | low right | Right knee | Shin pinned to the floor | The knee and foot hang just above it | 19 up |

"Off balance" is the horizontal distance from the estimated centre of mass to the edge of everything touching the floor or a flat support.

**Finding 5 is fixed**, with batches 5a and 5b below. See [Standing balance](standing-balance/README.md).

Row 10 is the clearest gap in the old limits. Four clips have a pinned knee 19 to 20 mm up, just under the old 20 mm threshold.

**Finding 6 is fixed**, with batches 5c and 5d below. See [Heel raises](heel-raise-balance/README.md).

Smaller confirmed faults:

- `suitcase-step-and-balance`: the free foot skims 169 to 184 mm along the floor while the body hangs 143 mm off the standing foot. **Fixed**, see [before and after](suitcase-step/README.md).
- `single-hip-step-bridge`: the sandbag floats 23 mm off the hip at 1.15 s.
- `bench-prayer-stretch`: both elbows lift 16 mm off the bench at 1.17 s. [Since fixed](resting-contacts.md).
- `banded-glute-bridge`: the shoulders slide 55 mm along the floor as the hips rise. `wall-bridge` and two other bridges measure 21 to 46 mm but were not rendered. [Since fixed](bridge-top-position.md) in all four.
- `bear-sit-hip-abduction-pails-rails`, `frog-hip-ir-pails-rails` and `bulgarian-split-squat`: a pinned heel, shin or rear foot is 10 to 12 mm up. [Since fixed](resting-contacts.md).

## Sudden starts and stops

No clip jumps in position. The largest loop mismatch is 0.26 mm. 44 clips do change speed sharply between two samples 8 to 21 ms apart. Fast drills such as jumps and marches do this on purpose. These slow ones do not:

| Clip | Time (s) | Landmark | Speed before → after (mm/s) |
| --- | ---: | --- | --- |
| `double-yoga-block-pike-fold` | 0 | Left fingers | 41 → 3,384 |
| `suitcase-step-and-balance` | 0 | Right toes | 30 → 1,411 |
| `kickstand-kettlebell-deadlift` | 1.6 | Head | 34 → 1,369 |
| `pilates-saw` | 10 | Right fingers | 11 → 1,357 |
| `warrior-ii-to-reverse-warrior` | 1.58 | Right fingers | 14 → 1,014 |
| `kettlebell-goblet-squat` | 2.3 | Left fingers | 0 → 976 |

In five of the six, the next key uses `ease_out`, which leaves a still pose at full speed. `warrior-ii-to-reverse-warrior` uses `linear`. These are measured, not seen: a still cannot show them.

## Suggested fix batches

Each batch shares one cause. **Batch 3 is fixed** by one shared [face-down setup](face-down-setup/README.md). Batches 2, 3 and 5 change whole-body posture, so the maintainer should pick from rendered options first, as [AGENTS.md](../../AGENTS.md) asks.

| Batch | Clips | Likely fix |
| --- | --- | --- |
| 1. Feet that slide | `suitcase-carry`, `side-step-squat` | Pin the stance foot at each step and move the pelvis, as `farmers-walk` does. **Fixed**, see [before and after](sliding-feet.md) |
| 2. Resting on the head | `reverse-crunch`, `pelvic-roll-up-fly`, `supine-lumbar-rolls` | The compiler grounds the lowest skin, so tuck the head or round the upper back until the intended part is lowest. Pin the seat in the third. **Fixed** by curling the low back and leaning the tuck back, see [before and after](supine-curl-support/README.md) |
| 3a (fixed). Face down, feet highest | `prone-abduction-hover`, `prone-triceps-pulse-extension`, `prone-block-swimmer`, `prone-shoulder-abduction-pails` (hips 41 up) | One shared face-down setup: hips, thighs and feet down |
| 3b (fixed). Same setup | `weighted-prone-shoulder-hover` (46), `prone-shoulder-er-lift-off`, `prone-bilateral-swimmer` (30) | As 3a |
| 3c (fixed). Same setup | `prone-y-raise`, `prone-t-raise`, `prone-w-raise`, `prone-i-raise` (34) | As 3a |
| 3d (fixed). Same setup | `prone-chest-lift`, `prone-neck-extension-to-neutral`, `prone-femoral-nerve-glide` (34) | As 3a |
| 4. Floating knee | `half-kneeling-ankle-rock`, `half-kneeling-hip-extension-pails-rails`, `half-kneeling-ankle-dorsiflexion-pails-rails`, `half-kneeling-pole-shoulder-opener` | Lower the knee to the floor, or draw the pad it seems to rest on. **Fixed** by [lowering the knee](floating-knees-sudden-starts.md#floating-knees) |
| 5a. Weight not over the standing foot | `hip-car`, `standing-block-hip-abduction`, `standing-ankle-inversion-eversion` | Shift the pelvis over the foot, as `single-leg-balance` does |
| 5b. Same | `standing-elevated-hip-flexion-lift-off`, `knee-tibial-rotation` | As 5a |
| 5c. Heel raise behind the toes | `bent-knee-single-leg-heel-lowering`, `bent-knee-soleus-raise`, `single-leg-calf-isometric` | Move the pelvis forward as the heel rises |
| 5d. Same | `footwork-toe-articulation`, `dumbbell-calf-raise`, `supported-kettlebell-calf-raise` | As 5c |
| 6. Equipment | `standing-ball-scapular-cars`, `standing-stick-thoracic-opener`, `single-hip-step-bridge` | Keep the hands a fixed distance apart, lock the grip angle, seat the bag |
| 7. Sudden starts | All six in the table above | Use `smooth` on the key after a still pose. **Fixed** in [all six](floating-knees-sudden-starts.md#sudden-starts), with `ease_in` for the warrior |

Batch 6: **Fixed**, see [the changes](equipment-drift.md). So are [three more balls](equipment-drift.md#three-more-balls) that changed size less.

These notes describe batch 3 before the fix. Six clips were rendered. The other eight share the same measurement. `prone-y-raise` and its relatives rest on the chest and toes with the middle of the body up.

## The arm scan's "look once" list

![Close view of each arm, in table order](library-coverage-look-once.jpg)

`node scripts/audit/arm-depth.mjs --distal-trunk` listed five clips under `look` when this audit ran. I judged four to be posture and one armpit skin. [#369](https://github.com/dixmcmillan/anatomy-rig/pull/369) then repaired two of the four, so **three remain listed**. The sheet shows all five before that repair. Depths are in mm.

| Clip | Mid-arm depth | Time (s) | Past 60% of the arm | Verdict | Why |
| --- | ---: | ---: | ---: | --- | --- |
| `pilates-single-straight-leg-stretch` L | 42.7 | 0 | 15.5 | posture | The elbows pinched in and sank into the chest. [Fixed](arm-trunk-elbows-in.md), now 0. |
| `single-hip-step-bridge` R | 30.9 | 0 | 23.8 | posture | The chest swallowed the lower crossed arm all clip. [Fixed](arm-trunk-elbows-in.md), now 3.6. |
| `quadruped-knee-to-elbow` R | 32.5 | 2 | 18.8 | posture | The ribs cover the inner half of the arm in the tuck. It was "unsure" before. Brief and seen only from below. |
| `bench-thoracic-rotation-pails-rails` L | 32.7 | 4.41 | 17.7 | posture | The free arm presses into the ribs with its hand in the air. It was "unsure" before. |
| `single-leg-cross-body-reach` L | 34.4 | 2 | 0 | armpit skin | The arm passes in front of the chest. Only the front armpit fold overlaps. |

The two verdicts changed from "unsure" are my reading of still frames. A coach should confirm where those arms belong.

## Coverage of #221

| Checkbox | Already covered | Not covered before | Now |
| --- | --- | --- | --- |
| **Inventory** | [inventory.mjs](../../scripts/audit/inventory.mjs) reads every clip and key. CI runs it. 641 clips, 7,247 keys. | 197 clips have at least one interval with no clear support. | Same. 27 of the 641 clips have neither a declared contact nor a balance reading. |
| **Floor depth, hover, plant gap** | [scan.mjs](../../scripts/audit/scan.mjs), every half frame, lowest skin of each region. Limits 4, 30 and 20 mm. | Gaps of 8 to 20 mm. Lying parts that stop short of the floor. Balance. | All three. The [side-lying test](side-lying-floor.md) covered 15 clips only. |
| **Sliding** | Same scan. 421 clips, over 25 mm, and only if the same three skin points stay down. | Hands, elbows, seats and feet on equipment. Contacts whose skin changes. Contacts nobody declared. | 454 clips with a declared contact, over 10 mm, on floor and equipment. Undeclared floor contact over 20 mm. |
| **Pose jumps** | Same scan. Over 100 mm per half frame, or 2,000 mm/s change. Loop position. | Smaller pops. Speed change across the loop. Equipment. | Each sample is compared with its neighbours, across the loop, for figure and equipment. |
| **Grip and attachment** | [equipment.mjs](../../scripts/audit/equipment.mjs). Grip gap in 143 clips, drift along a straight handle in 94, pull-up bar 3, straps 13. | Rotation round a pole. Hand spacing on a shared kettlebell, ball or block. Clubs and sandbag. | All four. The five club clips stay within 12 mm. |
| **Clipping** | [arm-depth.mjs](../../scripts/audit/arm-depth.mjs) at 21 poses per clip, all clips. [Figure builds](../figure-builds.md) at 32 poses for listed clips. | Nothing added. | Six hand contacts still flag. Five were reviewed [before](post-repair/README.md). `single-knee-to-chest` now counts 51 points, up from 14, but the hand is only 4.7 mm deep. |
| **Ranked report** | [First](README.md), [second](triage/README.md) and [post-repair](post-repair/README.md) reviews of 635 clips. | The library has since grown and changed. | This report. |
| **Known failures, phone view** | Tests for #219, #220 and #115. | See below. | Repeated. The shoulder, hip and knee outlines read at 360 × 400 in both themes in the three [usual sequences](phone.jpg). |
| **Small fixes, rerunnable** | Fixed in separate PRs. | | The commands below. |

The existing scan flags 23 clips today, down from 25. All but the changed count above match peaks reviewed in the [post-repair report](post-repair/README.md).

## Would it catch the known failures?

I rebuilt the three clips at the affected revisions and ran both scans on them.

| Failure | Revision | Existing scan | New scan |
| --- | --- | --- | --- |
| #219, leg through the floor | `633adc6` | **Caught.** Toes over 400 mm under on both turns. | Pops of 365 and 372 mm |
| #220, hand through floor and foot | `633adc6` | **Caught.** Both dips and the hand in the foot. | Misses it |
| #115, floating seat | parent of `37bb576` | **Missed. No flags at all.** | **Caught.** 461 mm off balance at 2.6 and 9.7 s, with the seat 237 mm up |

One foot stayed on the floor in #115, so the whole-body hover check passed. The clip declares no contacts, so nothing else looked. A later test protects that one repaired clip. Until now nothing would have caught the same fault elsewhere. Run both scans.

## How the new scan works

[drift.mjs](../../scripts/audit/drift.mjs) reads the source pins at each key. A contact counts as planted only when both ends of the interval name it. Lengths are mm.

| Class | Flags when |
| --- | --- |
| `slip`, `turn` | A declared contact travels over 10, or twists over 30 on average. Each step uses the touching skin that moves least, so a roll or pivot reads near zero. |
| `skate` | The same over 20, for floor contact nobody declared. Many are intended, such as a heel slide. |
| `gap`, `sink` | A declared contact is over 8 away from, or inside, its support. |
| `balance` | The centre of mass is over 40 outside everything touching, for 0.25 s, while nearly still. |
| `rest` | The pelvis, ribs or head hangs still, 12 to 80 above the floor, for over half a second. Many are deliberate lifts. |
| `pop`, `gearPop` | A point leaves the line between its neighbours by over 8, and by four times what is usual nearby. |
| `span`, `hold` | Two hands on one rigid object change spacing by over 10, or a club or sandbag is over 12 away. |

A wall contact without an offset may glide, and an offset that changes between keys is an authored slide. Neither counts as slip.

**Limits**

- **Balance is an estimate.** It uses standard body-segment masses and ignores held weights. Clips with a wall, pole, bar, strap, band, ball or similar are skipped (150), and two more never hold still long enough to measure. Both limits have [since been lifted](equipment-balance/README.md).
- **Skin does not squash.** Legs-up clips such as `mini-wipers` rest on a small patch of hard skin, so they can read as off balance while looking fine. The [second pass](#second-pass-every-lead-viewed) judged each one.
- **Turning on the seat reads high.** `shin-box-switch` and `modified-90-90-liftoff-rollover` show 107 to 114 mm of slip, but an [earlier check](../../scripts/audit/transition-contacts.test.mjs) holds pelvis travel under 1 mm.
- **Partial pins and self contacts** are not checked for slip. Faults between half frames can escape. Only the Original figure was scanned.

## Passes

![Four controls](library-coverage-passes.jpg)

`bodyweight-squat` and `single-leg-balance` raise nothing. `push-up` raises one intended lead, the ribs near the floor at the bottom. `farmers-walk` travels with its stance foot still, the contrast to row 1, and raises one fast step at 0.6 s.

## Repeat it

```sh
npm --prefix viewer ci && make build viewer-lib
AUDIT_JOBS=4 node scripts/audit/drift.mjs        # about two minutes, writes dist/audit/drift.json
node scripts/audit/drift.mjs hip-car reverse-crunch
node scripts/audit/evidence.mjs --plan docs/motion-audit/library-coverage-views.json
node --test scripts/audit/drift.test.mjs
```

The tests slide, lift, lean and jolt a clean squat and require a flag each time.

The clips were built at [c1ca322](https://github.com/dixmcmillan/anatomy-rig/commit/c1ca322). The six motions changed since then in [#364](https://github.com/dixmcmillan/anatomy-rig/pull/364) and [#369](https://github.com/dixmcmillan/anatomy-rig/pull/369) were rebuilt and rescanned.
