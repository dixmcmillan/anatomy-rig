# Contact and playback audit of 635 movements

**[Post-repair results and remaining coverage gaps](post-repair/README.md)** include the full rescan after the equipment fixes. The tables and images below preserve the original evidence.

**[Latest library report](library-coverage.md)**, 641 clips, covers sliding, balance and hovering parts that this scan misses. [Balance with equipment](equipment-balance/README.md) extends its balance check to held weights, balls, rollers and bands across 652 clips. The floating face-down clips it found now share one [face-down setup](face-down-setup/README.md).

**[Arm length](arm-length/README.md)** measures the figure's short arms against a public body survey, prototypes a longer arm as a patch and counts what applying it would cost across 652 clips. Its [Shoulders](arm-length/README.md#6-shoulders) section does the same for lowering the shoulders with the arms. Nothing in it is applied.

**[Readable holds and a band in front of the chest](holds-and-band/README.md)** lengthens the pauses in the Turkish get-up and the standing hamstring sweep so their captions can be read, and stops the band pull-apart at the chest.

**[A crawl that travels, a finishing turn and a band row](review-fixes-0102b/README.md)** makes the planted hand and knee carry the trunk forward and back in the crawl, adds a small outward turn to the end of the band pull-apart and builds a one-arm band row from a wall, a short pole and a band.

**[A still knee block, a visible tuck, a pole to press on and a resting hand](review-fixes-0102/README.md)** braces the seated hip rotation lift-off on a block under each palm and keeps the block between the knees still, gives the pelvic tuck its own beat in the half-kneeling hip extension, turns the pole shoulder opener into a press down with a forward lean, and wraps the hand round the thigh in the supine straight-knee hold.

**[A crawl that plants each step and a pull-apart that turns out from the start](review-fixes-0102c/README.md)** lands the stepping hand and knee ahead of and behind the start in the crawl, and spreads the outward turn of the band pull-apart through the pull with the shoulders kept low.

**Baseline scan, 2026-12-29.** The [second playback review](triage/README.md) covers the other 64 flagged movements and all 70 of their listed peaks. The two passes now include all 94 flagged movements. The counts, rankings and confidence labels below describe the first pass.

**Start with the two seated turns and the slider plank.** In one turn the foot disappears below the floor entirely between two good foot positions. In the plank both hands leave the floor as a foot separates from its slider.

The [inventory](inventory.csv) covers every movement. The [review queue](candidates.csv) gives the strongest event per motion and class, including the phase, contact, measured value, threshold, angle and viewer query. [Run the audit](../../scripts/audit/README.md) for every event, signed heights, contact windows, unknowns and hashes. This is the evidence for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221). Pose corrections belong in follow-ups.

| Compiled clips | Poses measured | Over threshold | No threshold hit | Visually sampled |
| ---: | ---: | ---: | ---: | ---: |
| 635 | 225,293 | 94 | 541 | 42 (30 flagged, 12 clear) |

There were 398 excursions across 122 motion and class combinations. The first pass left 64 flagged clips for playback review. A threshold hit can be a deliberate hop, a roll or a regrip. A clear measurement covers only the tested geometry, landmarks and times.

## Ranked findings

Rank reflects loss of the intended movement, visibility, size and confidence. Times are seconds, distances are millimetres and left and right refer to the figure. Negative height is below world Y = 0. Use the motion links with the [local viewer](../../scripts/audit/README.md#read-the-output) on port 5173. Each opens the indicated camera and time, rounded to the nearest millisecond. The linked sheets work without a running viewer. Rows count from the top. Each row keeps one camera across three samples. Turn off highlights, show props and scrub both ways.

### 1. Disappearing legs and lost support

| Priority and pose | Expected movement | Measured behavior | Matched views |
| --- | --- | --- | --- |
| 1 · [`modified-90-90-liftoff-rollover`](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=6.567&view=2.15_0.5_1.58_0_0.38_0.1) · Left Back-Leg Lift-Off, 6.567 | Keep the turning leg above the plane and support the transfer on seat and hand. | Left big toe −473.6 at 6.567, left shin −311.4 at 6.583. At 6.567 even the seat and supporting right hand are 26 and 71 above ground. Right toe −473.6 at 2.250 on the other side. High confidence, [#219](https://github.com/dixmcmillan/anatomy-rig/issues/219). | [Low oblique and side, rows 1–2](controls.jpg) |
| 1 · [`modified-90-90-liftoff-rollover`](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=7.417&view=front) · Return Roll-Over, 7.417 | Transfer smoothly into the opening seat. | Right toe travels 410.5 in one half frame. At [7.667 s](http://localhost:5173/?motion=modified-90-90-liftoff-rollover&t=7.667&view=2.15_0.5_1.58_0_0.38_0.1) the entire figure clears the floor by 45.1. The seam itself differs by only 0.26. A 26.3 mm seat patch displacement at 7.100 needs a roll versus slip check. | [Front and low oblique](rollover.jpg) |
| 2 · [`shin-box-switch`](http://localhost:5173/?motion=shin-box-switch&t=1.683&view=0.2_0.51_2.45_0_0.35_0.2) · Open Bear Sit Switch, 1.683 | Release the heels and turn between seated positions without cutting through the floor. | Left foot low point **+64.4 → −271.2 → +67.4** at 1.6667, 1.6833 and 1.7000. Only the middle sample is between baked frames. The drop repeats at [5.117 s](http://localhost:5173/?motion=shin-box-switch&t=5.117&view=2.15_0.5_1.58_0_0.38_0.1) on the sit-back, followed by 448.4 of toe travel in 16.7 ms. Right toe also reaches −271.1 at 5.883. High confidence. | [Front and low oblique, rows 1–2](transitions.jpg) |
| 3 · [`slider-mountain-climbers`](http://localhost:5173/?motion=slider-mountain-climbers&t=0.4&view=-3_0.49_0.13_0_0.37_0) · Setup, 0.400 | Keep both palms down and each moving forefoot on its slider. | Both hands +231.2, left foot +199.3, nearest sampled slider point 187.4 away. Reverses at [1.9 s](http://localhost:5173/?motion=slider-mountain-climbers&t=1.9&view=3_0.49_0.13_0_0.37_0) during Center. The other foot remains grounded so a whole-body hover check misses this. High confidence. | [Opposite sides, rows 3–4](transitions.jpg) |
| 4 · [`alternating-loaded-hip-hinges`](http://localhost:5173/?motion=alternating-loaded-hip-hinges&t=1.7&view=0_0.944_2.985_0_0.85_0) · Right, 1.700 | Load the right heel with both feet down. | Even the lowest point of the right foot is +119.0. The left sole stays down. The same gap swaps sides at [4.7 s](http://localhost:5173/?motion=alternating-loaded-hip-hinges&t=4.7&view=0_0.944_2.985_0_0.85_0) in Left. High confidence. | [Low front, row 1](support.jpg) |

![The shin drops through the floor and the slider plank loses its contacts](transitions.jpg)

### 2. Hands, supports and floor contact

| Priority and pose | Expected movement | Measured behavior | Matched views |
| --- | --- | --- | --- |
| 5 · [`worlds-greatest-stretch`](http://localhost:5173/?motion=worlds-greatest-stretch&t=3.05&view=-0.06_0.16_1.04_0.13_0.11_0.28) · Hold Deep Instep Stretch, 3.050 | Bring the left hand past the instep, preserving the planted right hand. | Left middle finger −45.4, reaching −45.6 at 3.067 with 186 hand vertices inside the foot estimate. Right hand plant gap ≤0.13 and patch travel ≤0.18. High confidence, [#220](https://github.com/dixmcmillan/anatomy-rig/issues/220). | [Low oblique, row 4](controls.jpg) |
| 5 · [`worlds-greatest-stretch`](http://localhost:5173/?motion=worlds-greatest-stretch&t=0.583&view=0.44_0.13_1.38_0.03_0.09_0.5) · Runner's Lunge Setup, 0.583 | Clear the ground during the earlier approach. | Left ring finger −5.5, still −5.2 at 0.600. The trailing right foot is already at −7.1 and hides this event in a global minimum. High confidence in depth, subtle in playback. | [Low front, row 3](controls.jpg) |
| 6 · [`seated-shin-grab-stretch`](http://localhost:5173/?motion=seated-shin-grab-stretch&t=2.233&view=-0.12_0.32_1.44_-0.06_0.18_0.45) · Cross-Body Shin Grab, 2.233 | Maintain the shin grasp through the turn and change contacts for the fold. | Right index finger travels 200.6 in 16.7 ms as the wrist flips, with another snap at 2.950. In Dual Leg Hold Forward Fold at [4.533 s](http://localhost:5173/?motion=seated-shin-grab-stretch&t=4.533&view=0.65_0.22_1.48_0.14_0.14_0.4) the left middle finger sinks 34.6 below the floor. High confidence. | [Front and oblique, rows 1–2](floor.jpg) |
| 7 · [`quadruped-bench-shoulder-stretch`](http://localhost:5173/?motion=quadruped-bench-shoulder-stretch&t=1.4&view=1.34_0.326_1.69_0_0.27_0.5) · Turn away, 1.400 | Left hand on floor, right palm on bench. | Left index fingertip is the lowest hand point at +67.1, still there at 3.400 in Hold. Right hand stays at bench height (+400). High confidence. | [Low oblique, row 2](support.jpg) |
| 8 · [`bench-prayer-stretch`](http://localhost:5173/?motion=bench-prayer-stretch&t=0&view=-1.23_0.37_0.67_0_0.32_0.63) · Brace elbows, 0 | Both elbows on bench. | Both elbow regions are 61.6 clear of the nearest bench box at setup and reset (6.300). Full-weight pins on both sides. High confidence. | [Bench height, row 4](support.jpg) |
| 9 · [`standing-slider-adduction`](http://localhost:5173/?motion=standing-slider-adduction&t=1.4&view=-0.92_0.2_1.32_-0.27_0.15_0.01) · Slide out, 1.400 | Right foot travels laterally with the slider. | Right foot +60.0, nearest sampled slider point 56.5 away, left foot grounded. Vertical separation is visible during the slide. High confidence. | [Low oblique, row 1](attachments.jpg) |
| 10 · [`loaded-bird-dog`](http://localhost:5173/?motion=loaded-bird-dog&t=0&view=-1.47_0.245_1.15_-0.3_0.18_0.82) · Set, 0 | Support the weight under the shoulder above the floor. | Right dumbbell head reaches 35.1 below the floor at Set and Reset (6.300). High confidence. | [Low oblique, row 1](equipment.jpg) |
| 11 · [`quadruped-hip-sweep`](http://localhost:5173/?motion=quadruped-hip-sweep&t=0&view=-1.02_0.18_-1.06_-0.09_0.12_-0.64) · Kickstand, 0 | Long leg starts toes down before lifting. | Right big toe −25.4 at both 0 and 16.000. High confidence. | [Low rear, row 3](floor.jpg) |
| 12 · [`footwork-toe-articulation`](http://localhost:5173/?motion=footwork-toe-articulation&t=3.233&view=0.55_0.1_0.78_0.2_0.055_0.1) · Lesser Toes Lift, 3.233 | Articulate toes against the plane. | Both fourth toes descend about 20.3 below it. High confidence in depth. | [Foot height, row 4](contact.jpg) |

### 3. Contact and equipment requiring interpretation

These are ordered by the next review to make. Box depth is measured to the nearest face. Counts of enclosed vertices depend on tessellation. They do not estimate millimetres or establish whether contact was intentional.

| Pose and phase | Expected contact and observation | Confidence and evidence |
| --- | --- | --- |
| [`sumo-wall-sit-hip-thrust`](http://localhost:5173/?motion=sumo-wall-sit-hip-thrust&t=3.1&view=-2.5_1.24_-0.22_0_0.94_-0.24) · Thrust, 3.100 | Back against wall. Trunk reaches 28.9 inside the wall. At 1.833 in Slide down, 952 vertices of each hand fall inside the respective knee or distal thigh region. Check weight clearance separately. | High for wall, medium for hands. [Side, row 2](attachments.jpg) |
| [`wall-bridge`](http://localhost:5173/?motion=wall-bridge&t=3.467&view=side_right) · Hold, 3.467 | Keep heels heavy close to the wall. Right foot penetrates the wall box by 30.0 while both feet are 9.5 above ground. | High for wall, heel support ambiguous. [Side, row 1](followup.jpg) |
| [`bilateral-shoulder-cars`](http://localhost:5173/?motion=bilateral-shoulder-cars&t=0.617&view=0.73_0.73_1.24_0.14_0.53_0.28) · Set, 0.617 | Arms should swing past thighs. Fingers disappear into the thigh region, 613 vertices on the left and 597 on the right. | Medium. [Low oblique, row 1](contact.jpg) |
| [`bent-arm-shoulder-car`](http://localhost:5173/?motion=bent-arm-shoulder-car&t=6.6&view=-0.45_1.18_1.1_-0.07_1.07_0) · Reach back, 6.600 | Hand clears waist through turnover. 614 right hand vertices fall inside the trunk. | Medium. [Front oblique, row 2](contact.jpg) |
| [`band-cross-body-to-overhead`](http://localhost:5173/?motion=band-cross-body-to-overhead&t=3.3&view=0_1.028_3.449_0_0.92_0) · Side bend, 3.300 | Both feet are specified down. Left midfoot is the low point at +46.0. Check whether unloading is intended. | Medium. [Front, row 3](support.jpg) |
| [`bench-thoracic-rotation-pails-rails`](http://localhost:5173/?motion=bench-thoracic-rotation-pails-rails&t=4.5&view=side_right) · RAILs, 4.500 | Brace right palm on bench. Nearest hand point 22.4 away, just beyond threshold. | Medium. [Side, row 6](followup.jpg) |
| [`wall-angels`](http://localhost:5173/?motion=wall-angels&t=1.533&view=side_right) · 90/90 Goalpost Slide, 1.533 | Elbows slide flush along wall. Left elbow region 14.8 inside. | Medium. [Side, row 2](followup.jpg) |
| [`hollow-ankle-taps`](http://localhost:5173/?motion=hollow-ankle-taps&t=3.767&view=1.27_0.67_0.74_0_0.36_0) · Return, 3.767 | A tap is intended. 642 left hand vertices appear inside the near knee region as fingers vanish. | Medium, inspect the return separately from the tap. [Oblique, row 3](contact.jpg) |
| [`suspension-snow-angels`](http://localhost:5173/?motion=suspension-snow-angels&t=3.1&view=three_quarter) · Overhead, 3.100 and [`suspension-alligator`](http://localhost:5173/?motion=suspension-alligator&t=1.5&view=three_quarter) · Right, 1.500 | Under tension, the same suspension strap should retain length. The right straight span changes by 644.7 and the left by 583.4 respectively. The alligator mirrors at 4.700. | Medium, check anchor and slack. [Three-quarter, rows 3–4](attachments.jpg) |
| [`suspension-iron-angels`](http://localhost:5173/?motion=suspension-iron-angels&t=3&view=side_right) · Sweep up, 3.000 | Left strap span changes by 378.3. At [6.017 s](http://localhost:5173/?motion=suspension-iron-angels&t=6.017&view=side_right) in Open wide, the right strap capsule overlaps the elbow group by 9.7. | Medium for span, low for capsule contact. [Side, row 5](attachments.jpg) |
| [`half-kneeling-dowel-paddle`](http://localhost:5173/?motion=half-kneeling-dowel-paddle&t=1.4&view=front) · Lift, 1.400 and [`standing-assisted-dowel-flexion`](http://localhost:5173/?motion=standing-assisted-dowel-flexion&t=2.733&view=front) · Hold, 2.733 | For a fixed grip the hand should keep its place along the dowel. Left palm projection changes by 314.7 in the paddle and both by 66.1 in flexion. Hands remain near the shaft. | Medium, verify changing shaft length and intended regrip. [Front, row 2](equipment.jpg) and [front, row 5](followup.jpg) |
| [`balance-platform-plank-tilt`](http://localhost:5173/?motion=balance-platform-plank-tilt&t=3.5&view=0_0.28_2.12_0_0.22_0.55) · Left, 3.500 | Dome rolls on floor. Bottom 8.4 below plane. | Low, possible compression or model tolerance. [Low front, row 3](equipment.jpg) |

## Passes, intentional releases and speed flags

- [#115](https://github.com/dixmcmillan/anatomy-rig/issues/115) · [`floor-get-up`](http://localhost:5173/?motion=floor-get-up&t=2.6&view=2.15_0.5_1.58_0_0.38_0.1). At Sit (2.600) and Sit through ([10.7 s](http://localhost:5173/?motion=floor-get-up&t=10.7&view=2.15_0.5_1.58_0_0.38_0.1), then 9.7) the seat, left hand and right foot are +1.01, +0.98 and approximately zero. During Sweep ([4.2 s](http://localhost:5173/?motion=floor-get-up&t=4.2&view=2.15_0.5_1.58_0_0.38_0.1)) the seat should rise. It reaches +258.6 while the left hand and shin stay within 1.0. No excursions in 895 samples. The specific test measures those landmarks directly because the source supplies no continuous plant set. [Low oblique, row 5](controls.jpg).
- [`a-skip`](http://localhost:5173/?motion=a-skip&t=1.4&view=side_right) · Right-foot hop, 1.400. Whole-body clearance of 58.3 during flight is appropriate. [`controlled-foot-rollover`](http://localhost:5173/?motion=controlled-foot-rollover&t=3.4&view=-1.54_0.24_0.09_0_0.16_0.09) · Pass, 3.400. Across Heel, Pass and Split the right foot rolls with maximum gap 1.16 and persistent patch travel 0.91. [Side and ankle height, rows 1–2](transfers.jpg).
- [`alternating-wall-march`](http://localhost:5173/?motion=alternating-wall-march&t=1.271&view=1.9_0.57_0.36_0_0.47_0.36) · Left drive, 1.271. Left second toe moves 109.2 in 20.8 ms. [`two-leg-snap-down-to-stick`](http://localhost:5173/?motion=two-leg-snap-down-to-stick&t=1.188&view=side_right) · Snap down, 1.188. Left middle finger travels 230.3 in 20.8 ms as the arms sweep down. Both move in the expected direction. A speed flag alone cannot distinguish a fast drill from a pop. [Low side, row 3](transfers.jpg) and [side, row 4](followup.jpg).
- [`two-pole-single-leg-hip-opener`](http://localhost:5173/?motion=two-pole-single-leg-hip-opener&t=1.717&view=front) · Square Hinged Airplane Start, 1.717. Right upper arm moves 107.5 in 16.7 ms while the hand appears to remain on the pole. The elbow changes direction abruptly during an otherwise slow turn. Inspect the elbow path before editing the grip. Pole contact is outside the box test. [Front, row 3](followup.jpg).

## Shoulder and phone review

For [#216](https://github.com/dixmcmillan/anatomy-rig/issues/216), all ten target **compiled surface** clips stayed within these detection thresholds after [#228](https://github.com/dixmcmillan/anatomy-rig/pull/228). The [shoulder sheet](shoulder.jpg) follows the table in order. Rows marked phone use the [paired theme sheet](phone.jpg). Keep the two shoulder circles, wall slide and quadruped bench gap above on the follow-up list. Blade motion under the skin, cuff and lat cutaways and live solver comparisons remain outside this pass.

| Surface view | What stayed in contact and what moved |
| --- | --- |
| 1–2 · [`scapular-pull-up`](http://localhost:5173/?motion=scapular-pull-up&t=1.83&view=back) and [`pull-up`](http://localhost:5173/?motion=pull-up&t=0.6&view=back), back | At 1.830 the scapular hold keeps long elbows. The full pull starts with shoulder motion before greater elbow bend by 1.800. Through return, maximum palm travel is 1.41 and 0.51 respectively, with bar gaps ≤2.55 and 0.09. |
| 3–4 · [`single-arm-dumbbell-row`](http://localhost:5173/?motion=single-arm-dumbbell-row&t=1.35&view=-2.1_1.85_-1.48_0_0.72_0.34), rear oblique and [`trx-suspension-row`](http://localhost:5173/?motion=trx-suspension-row&t=1.45&view=side_right), side | At 1.350 a small trunk turn accompanies the pull while left hand to bench clearance stays ≤0.02. At 1.450 the suspension row shows the body travelling toward the handles. Maximum strap change 1.89 or less. |
| Phone 3–4 and row 5 · [`push-up`](http://localhost:5173/?motion=push-up&t=1.65&view=side_right), side and [`incline-push-up`](http://localhost:5173/?motion=incline-push-up&t=2.3&view=top), top | At 1.650 the chest lowers between the palms. Hand patch travel ≤0.13, toe patch travel ≤4.12 during the roll. At 2.300 the incline pause keeps both hands within 0.1 of the bench. |
| Phone 1–2 and row 6 · [`dumbbell-lateral-raise`](http://localhost:5173/?motion=dumbbell-lateral-raise&t=1.3&view=back), back and [`half-kneeling-landmine-press`](http://localhost:5173/?motion=half-kneeling-landmine-press&t=2&view=side_right), side | Shoulder caps lift and the axillary fold opens at 1.300. No axial dumbbell drift. At 2.000 the press follows the handle arc with maximum gap 0.65 and axial travel 0.21 or less. |
| 7–8 · [`band-shoulder-external-rotation-at-shoulder-height`](http://localhost:5173/?motion=band-shoulder-external-rotation-at-shoulder-height&t=2&view=front), front and [`standing-overhead-shelf-reach`](http://localhost:5173/?motion=standing-overhead-shelf-reach&t=2.375&view=side_right), side | Elbow remains elevated through the turn at 2.000, band tip gap ≤1.87. The reaching hand appears to clear the shelf at 2.375 and on withdrawal at 3.625, with no box flag. |

**Phone check.** Each [dark and light pair](phone.jpg) repeats the same 360 × 400 view, neutral figure, highlights off. From behind, the arm to waist gap and shoulder outline read well against dark. In light, the bands help pick out the elbow and knee, but fingers and toes merge with the floor shadow. At the bottom of the side push-up the elbow obscures the rib edge in both themes. In the oblique [`floor-get-up`](http://localhost:5173/?motion=floor-get-up&t=4.2&view=three_quarter) sequence the hip and bent knee remain distinct through Sweep and Half kneel. Use the low close-ups to judge small gaps. These are three sampled sequences, with no inference about alternate builds or all screens.

## What was covered

The [source inventory](inventory.csv) combines adjacent keys with identical labels or support sets. Each interval starts at the named key and ends at the next change. A plus or minus records acquisition or release somewhere in the interval. A question mark marks an unclear support. Ground modes were none (267), floor (173), both feet (144), right foot (29), left foot (17) and hands and feet (5). Of 6,776 keys including endpoints, 212 intervals include a release and 209 an acquisition. 198 motions have at least one unclear interval, including transfers without pins. 258 motions use apparatus, 174 use accessories and 20 use built-in props, with overlap.

Counts below are **distinct clips** per class. Checked means at least one eligible measurement. The two visual columns count checked and flagged clips respectively that appear on an inspected sheet. A sampled clip may have other peaks, contacts or angles still unseen. The last column counts clips with no measurement of that class, including inapplicable cases. Unknowns can also occur inside checked clips.

| Class | Checked | Flagged | Visually sampled | Of those flagged | Unmeasured or inapplicable |
| --- | ---: | ---: | ---: | ---: | ---: |
| Skin below floor | 635 | 20 | 42 | 7 | 0 |
| Whole-body clearance | 601 | 7 | 39 | 3 | 34 |
| Named or stance plant gap | 418 | 28 | 32 | 6 | 217 |
| Persistent floor patch slide | 409 | 1 | 31 | 1 | 226 |
| Half-frame displacement | 635 | 8 | 42 | 6 | 0 |
| Velocity change | 635 | 11 | 42 | 6 | 0 |
| Loop endpoint displacement | 606 | 0 | 41 | 0 | 29 non-loops |
| Selected body intersections | 635 | 27 | 42 | 8 | 0 |
| Skin inside box | 180 | 3 | 12 | 3 | 455 |
| Equipment below floor | 352 | 2 | 29 | 2 | 283 without rendered gear |
| Named box surface gap | 129 | 2 | 7 | 2 | 506 |
| Hand to handle gap | 128 | 0 | 16 | 0 | 507 |
| Along-handle travel | 92 | 2 | 12 | 2 | 543 |
| Fixed bar hand travel | 3 | 0 | 2 | 0 | 632 |
| Strap span change | 13 | 8 | 4 | 3 | 622 |
| Shaft or strap intersection | 20 | 1 | 5 | 1 | 615 |
| Slider or wrap proximity | 31 | 2 | 2 | 2 | 604 |

Nine clips with named plants lacked a tracked sliding patch. Of the 352 clips with equipment, 236 include some shape outside the box test, 44 have unmeasured attachments and 14 have unmeasured surface contacts. These sets overlap. A grip can remain close with the wrong wrist orientation. Nearest-point checks can miss a partial release, a rolling contact can change patches and apparent self-intersection can reflect a fold. [Measurement rules, thresholds and blind spots](../../scripts/audit/README.md#interpretation-and-limits) explain the approximations. The generated coverage file lists unknowns by motion and object.

<details>
<summary>Which 64 flagged motions went to the second playback review?</summary>

Each motion appears once, grouped by the first check to make. Use the [review queue](candidates.csv) for individual times, angles and any additional classes. Raw event count can overstate priority. For example, 81 of the 115 velocity excursions come from one long clip, `timed-up-and-go`.

- **Check the floor, starting at 16.2 mm and working down to 4.3 mm (13)**. `suitcase-step-and-balance`, `bear-sit-hip-abduction-pails-rails`, `ankle-dorsiflexion-lift-off`, `kickstand-kettlebell-deadlift`, `kickstand-hip-hinge`, `kneeling-downdog-roll-up`, `tibial-internal-rotation-pails-rails`, `90-90-hip-pails-rails`, `kickstand-dumbbell-hinge`, `long-sitting-block-hover`, `90-90-front-hip-er-lift-off`, `tibial-external-rotation-pails-rails`, `90-90-rear-hip-ir-pails-rails`.
- **Verify stance and knee contacts near the 20 mm cutoff (21)**. `lateral-kickstand-squat`, `kneeling-ball-thoracic-cars`, `quadruped-hip-cars`, `quadruped-hip-capsular-cars`, `prone-ball-hip-car`, `split-stance-horizontal-band-row`, `split-stance-row-to-high-abduction`, `banded-horizontal-abduction-rails`, `split-stance-lateral-band-row`, `standing-banded-shoulder-distraction`, `quadruped-rock-back`, `prone-ball-shoulder-car`, `lumbar-locked-thoracic-segmentation`, `quadruped-wrist-extension-pails-rails`, `bench-shoulder-flexion-pails-rails`, `one-arm-kneeling-scapular-push-up`, `supported-shoulder-er-pails-rails`, `lumbar-cat-stretch`, `cat-cow`, `quadruped-dumbbell-shoulder-extension`, `quadruped-overhead-band-row`.
- **Check strap length under load (5)**. `suspension-horse-squat`, `suspension-overhead-push-up`, `suspension-single-arm-lat-pull`, `suspension-lat-pull`, `suspension-hover-squat`.
- **Distinguish intended contact from clipping, especially stacked feet and hand to head (19)**. `side-lying-clamshell`, `side-lying-external-rotation`, `seated-cervical-lateral-flexion-pails-rails`, `seated-cervical-rotation-pails-rails`, `sleeper-shoulder-ir-pails-rails`, `weighted-prone-shoulder-hover`, `kettlebell-swing`, `kneeling-side-bridge`, `side-lying-adduction-extension`, `side-lying-bent-knee-abduction`, `side-lying-hip-capsular-car`, `side-lying-hip-internal-rotation`, `side-lying-hip-ir-isometric`, `side-lying-lateral-leg-raise`, `side-supported-hip-extension-adduction`, `side-supported-hip-flexion`, `single-knee-to-chest`, `floor-seated-tibial-rotation`, `seated-cervical-flexion-isometric`.
- **Verify takeoff and landing around probable flight (4)**. `lateral-bound-to-single-leg-stick`, `low-two-foot-jump-to-stick`, `squat-jump-to-stick`, `low-pogo-hops`.
- **Review speed changes outside the flight group (2)**. `timed-up-and-go`, `kneeling-overhead-lift-off`.

</details>

## Reproduction record

- Rebuilt the rig and all 635 clips with Blender 5.3.1 at [9dc46d3](https://github.com/dixmcmillan/anatomy-rig/commit/9dc46d3e5e22ba6f9d149c6e66d123029f58c624) in batches of up to 25. Checked the final runtime manifest against the source, each scanned GLB hash against the export and all 635 files against the viewer copies. GLB index SHA-256 is `0291987f686da1a5f3d26b64c5da87f0de14db064425559f6b47c70610307cf0`.
- Sampled all 11,609 deformed skin vertices per pose with Node 24 and Three.js at authored times, baked frames and half frames (48–200 samples/s on the regular grid), through holds, transitions and exact endpoints. The loop test compares end to start. Fast events between samples and speed changes at the wrap can escape. No inference from solver parity.
- Recompiled the three controls separately at the [affected revision](https://github.com/dixmcmillan/anatomy-rig/commit/633adc61da1c9f110ef949652bbf056d7634e14f). The three GLBs matched the audited versions byte for byte. The [nine checks](../../scripts/audit/audit.test.mjs) passed on both revisions, including both hand dips, the bilateral toe failure and the repaired seat.
- Played through the middle time of each triplet in headless Chromium via Playwright, then sought backwards and captured all three times. The 12 sheets contain 53 rows including theme pairs. The [capture script](../../scripts/audit/evidence.mjs) fixes viewpoints and times independently of the detection code. The [run instructions](../../scripts/audit/README.md) regenerate the two CSV snapshots and the detailed evidence in the ignored output directory.
