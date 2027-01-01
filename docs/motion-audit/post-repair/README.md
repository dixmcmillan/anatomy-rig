# Movement audit after the contact repairs

**The five [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221) criteria are met for the sampled audit.** The [inventory and measurement rules](../../../scripts/audit/README.md), [ranked review and pass samples](../README.md), [second review](../triage/README.md), controls and linked repairs cover the requested work. No confirmed defect from those reviews remains open in this scan. The two additional floating blocks are repaired here.

**25 of 635 clips still cross a threshold.** Of the 610 without a flag, 358 have at least one [listed coverage gap](unknowns.csv). The most useful follow-ups are the seven unmeasured equipment attachments, intended floor support during the side-lying hold and a timing review of the fastest drills.

The merged build and this revision each yielded [136 excursions](flags.csv) in 31 motion and class pairs across 225,315 poses. Adjusting the hip poses reduced the worst knee gap from **27.71 to 1.58 mm seated** and **24.97 to 1.06 mm side-lying** without changing any detector or threshold.

## Two blocks below the review threshold

Both blocks visibly floated between the knees during setup, lift, hold and return. The [six prior block fixes](../knee-blocks.md) left these two for inspection. The closest knee skin stayed more than 10 mm away on **both** sides throughout each rep. Even the largest gap fell below the general 30 mm threshold.

Each range is the minimum to maximum signed knee distance in mm across 337 samples per export. Positive means clearance, negative means skin inside the rigid block. Left and right belong to the figure. The block remains 88 × 180 × 145 mm. The [regression checks](../../../scripts/audit/knee-blocks.test.mjs) require less than 2 mm gap on either side and less than 2 mm maximum depth over the entire body.

| Clip | Knee | Before | After | At the clip’s largest gap, before → after |
| --- | --- | ---: | ---: | ---: |
| [Seated hip IR lift-off](../../../motions/seated-hip-ir-liftoff.json) | L | 15.36 to 23.15 | −1.04 to 1.16 | 1.0 s · 18.93 → −1.01 |
| | R | 24.77 to 27.71 | −1.70 to 1.58 | 1.0 s · 27.71 → 0.39 |
| [Side-lying hip IR isometric](../../../motions/side-lying-hip-ir-isometric.json) | L | 14.49 to 24.97 | −1.16 to 0.70 | 1.4 s · 24.97 → 0.70 |
| | R | 10.78 to 10.78 | −1.32 to 1.06 | 1.4 s · 10.78 → −1.32 |

| [Before at ad03c9d](before.jpg) | [After the two pose edits](after.jpg) |
| --- | --- |
| ![Light shows between the block and each knee in both drills](before.jpg) | ![Both knees now meet the block and the hands stay stacked across the loop](after.jpg) |

Across all ten between-knee block drills (3,802 poses), the largest gap was 1.58 mm and the deepest overlap was 1.70 mm. The eight unchanged clips, including both heel-dig and wall hamstring controls, stayed within 1.05 mm clearance and 1.08 mm depth.

Blender checks a separate box proxy. In the first adjustment, three faces on the left thigh intersected that proxy at 1.32 s. Opening the right hip another 0.12° at lift and hold cleared it.

Rows show the seated knees at 0, 1 and 4.6 s, side-lying knees at 0, 1.4 and 4.6 s, then seated hands across the wrap at 5.533, 0 and 1.6 s. Each row starts with a context view. The [capture plan](../../../scripts/audit/triage.mjs) fixes each detail camera. Headless Chromium also played both full 5.6 s reps before and after at normal speed in three views each, through the wrap into the next rep. Props were visible and highlights off. The full-loop check disabled shadows. The matched sheets use the default shadows.

- **Seated.** Narrowing the thighs and adding 1° of right hip flexion at lift and hold kept the 32° turn. At 1.6 s the right ankle moved 193.39 mm outward and 102.52 mm up from setup (previously 195.67 and 96.85). The right sole returned to floor level, with up to 1.50 mm of shallow overlap in transition. The left ankle moved less than 0.01 mm. The seat stayed within 1.68 mm of the 440 mm bench.
- **Dowel.** The lower right palm stayed 0.21 mm from the cap. The upper left palm rests over the right, with 2.22–2.23 mm between their nearest palm vertices and zero counted hand intersections. The scanner still measures both palms to the cap. The left clearance stays near 37.23 mm through 0–5.6 s, above the 20 mm threshold. The peak changed by less than 0.001 mm and moved from 3.4 to 4.166667 s. This is the intentional stack from [the hand repair](../ball-hand-contacts/README.md), preserved in the queue.
- **Side-lying.** A 2.5° adjustment to pelvic tilt and small hip changes let the lower leg follow the block. The top knee moved less than 0.001 mm as the ankle rose 217.52 mm (previously 217.09). The right foot went from 39.46 mm above ground to 0.16–0.22 mm, with 1.12 mm of ankle travel. The right arm stayed down, the elbow was within 2.34 mm, and the hand stayed clear of the head.
- **Still unclear.** Side-lying specifies generic floor support for 0–1.4, 1.4–3.8 and 3.8–5.6 s. The lower knee rises 16.87 mm, the shin group clears the floor by 2.13–12.57 mm and the seat group by 35.13–38.57 mm. Confirm intended load on the lateral hip and lower shin before adding a plant. Block proximity alone cannot establish pressure.

## How the queue changed

| Evidence | Poses | Clips flagged | Excursions |
| --- | ---: | ---: | ---: |
| [Original scan](../README.md) | 225,293 | 94 | 398 |
| [After the first repairs](../equipment/README.md), original checks | 225,315 | 29 | 145 |
| [Same exports with the expanded equipment checks](https://github.com/dixmcmillan/anatomy-rig/pull/242) | 225,315 | 43 | 169 |
| Merged `ad03c9d`, fresh build | 225,315 | 25 | 136 |
| Two revised clips, fresh full build | 225,315 | 25 | 136 |

The [first review](../README.md) sampled 30 flagged clips and 12 others. The [second review](../triage/README.md#what-the-counts-cover) sampled the other 64 flagged clips. All 94 had visual review, with individual recurrences still outside that sample.

- **First review.** [#233](https://github.com/dixmcmillan/anatomy-rig/pull/233) and [#241](https://github.com/dixmcmillan/anatomy-rig/pull/241) repaired the [two seated turns and pole transition](../transition-contacts.jpg). [#236](https://github.com/dixmcmillan/anatomy-rig/pull/236) covered the [instep](../instep-clearance.jpg), sliders, shin grab and [other hand and foot supports](../hand-foot-contacts.jpg). [#238](https://github.com/dixmcmillan/anatomy-rig/pull/238) covered [walls](../wall-contacts.jpg) and [equipment](../equipment-contacts.jpg). [#240](https://github.com/dixmcmillan/anatomy-rig/pull/240) cleared the [shoulder circles and ankle taps](../hand-clearance.jpg).
- **Second review.** All 34 confirmed defects are below threshold now. [#234](https://github.com/dixmcmillan/anatomy-rig/pull/234) addressed [side-lying hands, stacked feet and stance](../support-repairs.jpg). [#237](https://github.com/dixmcmillan/anatomy-rig/pull/237) fixed [bare kneeling and bench supports](../kneeling-contacts.jpg), including shared solver behavior. Of the ten unresolved clips, [#239](https://github.com/dixmcmillan/anatomy-rig/pull/239) addressed five [strap spans](../suspension-pulls.jpg) as well as the [earlier suspension findings](../suspension-arcs.jpg), and [#244](https://github.com/dixmcmillan/anatomy-rig/pull/244) confirmed and fixed [five body intersections](../self-contact.md).
- **Expanded equipment review.** The extra 24 events in 14 clips came from measuring more contacts on the same exports. [#246](https://github.com/dixmcmillan/anatomy-rig/pull/246) addressed eight [ball and hand cases](../ball-hand-contacts/README.md), retaining the upper hand flag. [#247](https://github.com/dixmcmillan/anatomy-rig/pull/247) removed 14 events in [six knee-block clips](../knee-blocks.md). The two additional floating blocks below required visual review even though neither crossed the threshold.

Of the original 122 motion and class pairs, 93 dropped out and 29 remain. Twenty-eight still have the identical peak row, including the 25 peaks judged acceptable in triage. The other one is the revised rollover seat patch. The two additional pairs are the shin-box seat patch and the upper hand to dowel measurement. The 33-event reduction since the expanded scan comprises ten body events, nine ball and hand events and fourteen block events.

## Reading the remaining flags

[Every excursion](flags.csv) includes the contact, landmark, phase, time window, peak, threshold, units and viewer query. A floor event records depth as positive. Heights here are signed relative to Y = 0. The links below go to reviewed examples. Visual judgments apply to the sampled views and times.

| Disposition | Clips | Evidence and limits |
| --- | ---: | --- |
| Rolling contact | 2 | [#241](https://github.com/dixmcmillan/anatomy-rig/pull/241) found the thigh contact patch turns over as the pelvis pivots. The [regression check](../../../scripts/audit/transition-contacts.test.mjs) confirms horizontal pelvis travel below 1 mm during seated turns. See the five peaks below. |
| Deliberate stack | 1 | `seated-hip-ir-liftoff`, left hand to dowel, 0–5.6 s. See [the matched views](after.jpg). |
| Padded support | 1 | [`bench-shoulder-flexion-pails-rails`](../triage/README.md#braced-kneeling), right shin +20.67 mm at 0 s. The 18 mm pad leaves about 2.7 mm above it. The scanner measures from the floor. |
| Flight, takeoff and landing | 5 | [`a-skip`](../transfers.jpg) at 1.4 s and [the bound, two jumps and pogo hops](../triage/README.md#takeoff-flight-and-landing) include expected clearance. The fast arm swings and direction changes align with the takeoffs and landings. |
| Fast step and arm sweep | 2 | [Playback detail](speed.jpg). `timed-up-and-go` turns over the planted right foot at 10.105 s. `two-leg-snap-down-to-stick` sweeps the arms down and back at 1.1875 and 1.3125 s. See below for recurrence limits. |
| Visible contact with shallow floor overlap | 11 | [Six foot cases](../triage/README.md#feet-and-fingers) and [five seated cases](../triage/README.md#seated-floor-contact). Largest are `bear-sit-hip-abduction-pails-rails` at 2 s (−8.02 mm proximal thigh) and `ankle-dorsiflexion-lift-off` at 1.5 s (−7.22 mm heel). The original reviewers accepted the appearance. The geometry still crosses the plane. |
| Intended hand contact with some intersection | 3 | [Knee hold, shin grip and forehead pressure](../triage/README.md#other-hand-contacts). The contacts are intentional. The depth of an acceptable press is a separate judgment. |

Seat patch travel in `modified-90-90-liftoff-rollover` was 27.70, 28.08, 26.22 and 25.63 mm at 2.833333, 3.733333, 4.4 and 7.016667 s, before both turns [took longer](../playback-review-2/README.md#follow-up-fixes). In `shin-box-switch` it was 26.88 mm at 0.55 s. At all five peaks the seat was within 0.04 mm of the plane. Keep the 25 mm alerts for review from the rear.

### Judgments still open

1. **Snap-down pace.** At normal speed from the side the swing looks continuous and very fast. The left middle finger travels 230.31 mm in 20.83 ms and later changes velocity by 4,757.68 mm/s. A tracked fingertip point descends from 1,318 to 1,100 to 911 mm at 1.166667, 1.1875 and 1.208333 s, then sweeps behind the pelvis. Both soles stay within 1 mm of the floor during the sweep. Check the intended tempo before slowing the drill.
2. **Repeated velocity alerts.** In `timed-up-and-go`, 80 of 81 peaks are on the shins. The strongest peaks per phase occur at 9.685 s walking out, [10.105 s turning](../triage/README.md#turn-and-touchdown), 15.205 s walking back, 15.625 s facing out and 19.485 s at the head while sitting down. Playback around these five times showed stepping, turning and settling into the chair. The individual recurrences still need separate judgment if refining those transitions.
3. **Shallow hand overlap.** For each hand vertex the detector counted inside the target, a separate probe found the closest triangle with at least one vertex in that region. It estimated depth along the inside of that surface using the face normal for the sign. Maximum estimates were 4.12 mm at 2 s for the left little finger in `single-knee-to-chest`, 3.77 mm at 12 s for the left ring finger in `floor-seated-tibial-rotation` and 1.57 mm at 5 s for the right thumb in `seated-cervical-flexion-isometric`. The detector itself reports 14, 9 and 9 vertices at 1.520833, 10.4 and 1.979167 s respectively. Neither estimate establishes tissue compression.

## Coverage and remaining work

The current source inventory has 6,836 keys including endpoints. Ground modes are none (269), floor (172), both feet (143), right foot (29), left foot (17) and hands and feet (5). There are 213 intervals with releases and 212 with acquisitions. Apparatus (259 clips), accessories (174) and built-in props (20) overlap.

Each cell below counts distinct clips with at least one measurement and, after the slash, clips flagged. The [scan rules](../../../scripts/audit/README.md#interpretation-and-limits) describe units and eligibility.

| Body and floor | Checked / flagged | Equipment | Checked / flagged |
| --- | ---: | --- | ---: |
| Skin below floor | 635 / 11 | Equipment below floor | 352 / 0 |
| Whole-body hover | 601 / 5 | Box depth | 202 / 0 |
| Plant gap | 420 / 1 | Named surface gap | 140 / 1 |
| Persistent plant slide | 415 / 2 | Grip gap | 139 / 0 |
| Half-frame displacement | 635 / 3 | Axial grip travel | 92 / 0 |
| Change in velocity | 635 / 5 | Fixed bar travel | 3 / 0 |
| Loop seam | 606 / 0 | Suspension length | 13 / 0 |
| Selected body intersections | 635 / 3 | Shaft depth | 73 / 0 |
| | | Attachment gap | 83 / 0 |
| | | Ball depth | 10 / 0 |

The [coverage exceptions](unknowns.csv) list 375 distinct clips. Columns can overlap. Empty cells make no claim about other checks.

- **Solids.** 203 clips contain at least one shape without a full skin collision test. Start with dumbbells (66), resistance bands (50), kettlebells (15), suspension equipment (13) and thigh bands (12). A checked grip, shaft, ball shell, box or band endpoint can share an object with an untested mesh. No eligible named surface is marked unknown. Partial pins and force, tension or pressure remain outside the test.
- **Floor support.** 196 clips have 2,164 positive-length source intervals with unclear support. The six-decimal traces report 2,163 because the final fraction of a microsecond of `kettlebell-windmill` rounds to zero at 6.333333 s. Use the source intervals for intent. Prioritize unlabelled transfers and distinguish flight from loss of support.
- **Slide.** Five clips with a plant measurement had no eligible sliding patch at all. In 32 clips at least one measured plant lacks a slide sample, including individual heels, padded shins and the deliberately released right foot in `seated-hip-ir-liftoff`. The test needs three persistent floor vertices within ±6 mm for at least 150 ms. A rolling contact can continually replace those vertices.

### Seven attachments without a distance check

The [seven sampled sequences](attachments.jpg) use the same exports as the rescan. Playwright played through the middle time and scrubbed to each listed pose. The clubs followed the hands, the tow line slackened on release and the bag rose with the hip in these views. The scanner measures equipment height relative to the floor in these clips. Grip, hitch and load contact remain unmeasured.

| Row and motion | Times (s) | View | Next measurement |
| --- | --- | --- | --- |
| 1 · `club-concentric-pronation` | 0, 2.5, 3.25 | front | Right palm along the handle as the head comes upright |
| 2 · `club-eccentric-pronation` | 0, 3.3, 4 | front | Right grip during the slow lowering |
| 3 · `club-external-rotation-lift` | 0, 1.3, 2.8 | front | Grip through rotation and lift, check the head near the upper arm |
| 4 · `indian-club-shoulder-circles` | 1.1, 2.3, 3.5 | front | Track each handle separately through the overhead turn |
| 5 · `single-indian-club-mill` | 0, 2.3, 3.6 | three_quarter | Right grip and club clearance on the backswing |
| 6 · `forward-sled-drag` | 0, 4.68, 5.48 | side_right | Belt to pelvis and both tow endpoints through release, allowing slack |
| 7 · `single-hip-step-bridge` | 1.6, 2.8, 4.4 | three_quarter | Bag underside to left hip through the dip and drive, check edge depth |

Start with the shared club handle geometry. Keep the sled travel and slack checks and the separate [sandbag approximation](../../../scripts/verify_rig.py) as controls when adding the other two measurements.

## Controls and reproduction

Fresh historical exports from `633adc6` reproduced [the original failures](../controls.jpg) under the current detectors. The four [historical control tests](../../../scripts/audit/audit.test.mjs) include the skin calculation against Three.js. The affected clips and the repaired library need separate builds.

| Control | Old measurement | Current measurement at the same times |
| --- | --- | --- |
| [#219](https://github.com/dixmcmillan/anatomy-rig/issues/219) · rollover, right foot 2.25 s and left foot 6.566667 s | −473.56 and −473.61 mm | +3.88 and +4.07 mm. Across both feet, deepest overlap 3.24 mm. |
| [#220](https://github.com/dixmcmillan/anatomy-rig/issues/220) · `worlds-greatest-stretch`, left hand 0.583333 and 3.066667 s | −5.5 and −45.63 mm, 186 vertices inside the foot at the second dip | +11.45 and +162.54 mm, zero hand to foot count throughout |
| [#115](https://github.com/dixmcmillan/anatomy-rig/issues/115) · `floor-get-up`, seat 2.6, 4.2 and 9.7 s (now 10.7) | +1.01, +258.63, +1.01 mm | Same seated transfers and deliberate rise during Sweep |

The ten [shoulder targets for #216](../README.md#shoulder-and-phone-review) still have no measured flags. The hand crossings in the two shoulder circles and the quadruped bench gap from that review are clear now. Repeating the [360 × 400 dark and light checks](../phone.jpg) showed the shoulder outline and hip fold during the raise and get-up. The side push-up still hides the rib edge behind the elbow at 1.65 s. Small gaps require closer views. The review covers the compiled surface only.

### Repeat the scan

Use a fresh export for each revision. Build the original motions from [ad03c9d](https://github.com/dixmcmillan/anatomy-rig/commit/ad03c9da6a401cfe2ca5aa7443bf983e5eb4a0f3) and the revised motions separately. Use the same current audit scripts for both captures. Run the new block tests only on the revised export unless reproducing the failure.

```sh
npm --prefix viewer ci
make validate build viewer-lib
node scripts/audit/run.mjs
# With Playwright Chromium installed
node scripts/audit/evidence.mjs --triage hip-ir-blocks
node scripts/audit/evidence.mjs phone
# On the revised build
make -o build -o viewer-lib test test-parity
```

Both builds used Blender 5.3.1 and Node 24.24.0. The compiler ran in batches of up to ten clips against each fresh rig. We rebuilt interrupted batches and the final seated batch. On resuming a scan, we reused only completed traces whose GLB hash matched the current export. We verified every source copy, manifest and GLB hash. The scanner sampled the default skinned mesh at baked frames, half frames, authored times and true endpoints. Motion deltas use the regular grid. Contacts can change between samples or outside the selected regions.

The [GLB index hashes](../../../scripts/audit/README.md#read-the-output) were `d00ed2929b09611278c4712daf3642c594d40df71e1279897857e62add2a078e` before and `6b7f54ece52a8d7031a059314572017b2b7d3cc1c9662d760ce5c8a6d35f195b` after. All 633 other GLBs and their traces matched byte for byte. Both revised loops end within 0.001 mm of the first pose. The manifest was identical even though the two poses changed. The playback GLBs matched the corresponding full builds.

For each run, keep the generated `dist/audit` directory separate. [flags.csv](flags.csv) is the full final scan output for excursions. To reconstruct [unknowns.csv](unknowns.csv), join the untested equipment column of `coverage.csv` with the time bounds of every `?` window in `inventory.csv` and the parts with a `support` peak but no corresponding `slide` peak in the per-clip JSON. Keep rows with any of the three. The [audit guide](../../../scripts/audit/README.md) includes the historical control command and output definitions.
