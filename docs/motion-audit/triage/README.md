# Playback review of the remaining 64 flagged movements

**Start with the eight side-lying drills.** The same right hand comes through the head in every one. The scan counted only 38 enclosed hand vertices per clip. By contrast, it counted 376 at an intentional temple contact that still needs interpretation. Counts alone give a poor fix order.

This second pass on 2026-12-29 completes playback sampling of the flagged movements in [the original scan](../README.md) for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221). It covers **34 movements with confirmed defects, 20 acceptable and 10 unresolved**. The [original priorities](../README.md#ranked-findings) still stand. No movement or solver has been changed by this review.

## Fix order for this pass

| Priority | Follow-up | Evidence and acceptance criterion |
| --- | --- | --- |
| 1 | Correct the shared support arm in [eight side-lying drills](#hand-through-head). | Keep the head supported with the palm and wrist outside it through the whole hip motion. Check from above and behind. |
| 2 | Check the common floor anchors for [seven kneeling drills](#kneeling-support) and [eight more](#braced-kneeling). | The specified shin stays clear of bare ground even while the rest of the figure moves. Start with the unsupported ball hold and the two single-knee bases. Bring the supporting knee down without losing the palms or dropping the deliberately suspended leg. Preserve the padded bench control. |
| 3 | Revisit [six two-foot stances](#standing-support). | Five share the same constant 22.38 mm rear gap on mirrored legs. Check the shared leg setup first. The lateral squat loses the kickstand only near upright, so also test the rise and wrap. |
| 4 | Separate [three pairs of stacked feet](#stacked-feet-and-temple-contact). | Restore distinct forefeet in the two identical closed poses and the sleeper stretch. Keep the clamshell heels together. Leave the side bridge for closer inspection. |
| 5 | Smooth the [block touchdown](#turn-and-touchdown) and the [two floor dips](#feet-and-fingers). | Check the adjacent half frames at the hand reset, the pointed toe before the march and the fingertips during the fold. The fold also has the knee gap in priority 2. |

The groupings suggest where to look first. They do not establish the underlying cause. The roll-up appears in priorities 2 and 5.

## What the counts cover

| Review | Flagged movements | Queue rows belonging to them | Additional unflagged samples |
| --- | ---: | ---: | ---: |
| Original scan and visual sample | 30 | 52 | 12 |
| This pass | 64 | 70 | 0 |
| Combined | **94** | **122** | **12** |

Of 635 scanned clips, 106 now have a visual sample. The remaining 529 are among the 541 without a threshold hit. **All 70 listed peaks for the new 64 were played in two views.** The other 52 [queue rows](../candidates.csv) belong to the first 30 sampled movements. That pass did not verify each peak separately. The 398 raw excursions include recurrences and opposite sides. In particular the turn below is the largest of 81 velocity events in one clip.

| Class in this pass | Defect | Acceptable | Unresolved | Peaks |
| --- | ---: | ---: | ---: | ---: |
| Support | 21 | 1 | 0 | 22 |
| Body | 11 | 3 | 5 | 19 |
| Floor | 2 | 11 | 0 | 13 |
| Strap | 0 | 0 | 5 | 5 |
| Hover | 0 | 4 | 0 | 4 |
| Jump | 0 | 2 | 0 | 2 |
| Velocity | 1 | 4 | 0 | 5 |
| **Peaks** | **35** | **25** | **10** | **70** |
| **Distinct movements** | **34** | **20** | **10** | **64** |

The roll-up has two defects. The lateral bound and the two jumps have multiple acceptable peaks. A **defect** is a visible break in support, clearance or continuity corroborated by the compiled geometry and source intent. **Acceptable** includes intended releases and small surface trims where the intended contact and action still read clearly. It does not imply zero penetration. **Unresolved** means the views and measurement cannot distinguish the explanations in the row.

## How to read a row

Each ID opens the source with its setup, cues and contact declarations. Each linked sheet follows its table from top to bottom. The first panel gives context at the peak and the next three show one fixed angle before, at and after it. Times are seconds. For a loop, the sequence can cross from the last phase into the first. The green panel uses the exact time listed in the queue, including zero or the endpoint. L and R refer to the figure.

Use the [camera values](#camera-values) and the ID and time with the viewer query, for example `?motion=lateral-kickstand-squat&t=3.8&view=0.18_0.17_1.34_0_0.11_0.02`. To inspect the running viewer around the peak, [regenerate the playback strips](../../../scripts/audit/README.md#second-pass-playback). Distances are in millimetres. A signed height is relative to the floor. Body counts are vertices in the [intersection estimate](../../../scripts/audit/README.md#interpretation-and-limits).

## Hand through head

[Matched views](cradle.jpg) · The eight sources hold the right shoulder at 155° flexion, 4° abduction and −90° external rotation with 110° elbow flexion. In the wide view the wrist can look hidden behind the head. In the high rear view the hand protrudes from the head, with no visible path around its edge. The [skin checks](#checking-the-overlaps) corroborate that crossing.

| Row and source | Phase · peak (s) | View | Body · vertices | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`side-lying-adduction-extension`](../../../motions/side-lying-adduction-extension.json) | Side-Lying Step Rest · 0 | High rear | R hand / head · 38 | **Defect**. The top ankle presses into the step. The lower hand emerges through the head before and during the press. |
| 2 · [`side-lying-bent-knee-abduction`](../../../motions/side-lying-bent-knee-abduction.json) | Setup · 0 | High rear | R hand / head · 38 | **Defect**. The lower arm stays fixed through the bent-knee lift. The base of the palm disappears into the head. |
| 3 · [`side-lying-hip-capsular-car`](../../../motions/side-lying-hip-capsular-car.json) | Set the axis · 0 | High rear | R hand / head · 38 | **Defect**. The upper leg rotates in both directions while the same wrist crossing stays fixed. |
| 4 · [`side-lying-hip-internal-rotation`](../../../motions/side-lying-hip-internal-rotation.json) | Setup · 0 | High rear | R hand / head · 38 | **Defect**. As the upper foot rises the fingers remain visible above the head, disconnected from the visible forearm. |
| 5 · [`side-lying-hip-ir-isometric`](../../../motions/side-lying-hip-ir-isometric.json) | Setup · 0 | High rear | R hand / head · 38 | **Defect**. The block belongs between the knees. The lower hand still protrudes through the head throughout the hold. |
| 6 · [`side-lying-lateral-leg-raise`](../../../motions/side-lying-lateral-leg-raise.json) | Setup · 0 | High rear | R hand / head · 38 | **Defect**. The long leg lifts without a corresponding change at the head. Palm and forearm are split by the head. |
| 7 · [`side-supported-hip-extension-adduction`](../../../motions/side-supported-hip-extension-adduction.json) | Stack · 0 | High rear | R hand / head · 38 | **Defect**. The top ankle braces on the step. The wrist is buried before the lower leg sweeps forward and stays there. |
| 8 · [`side-supported-hip-flexion`](../../../motions/side-supported-hip-flexion.json) | Stack · 0 | High rear | R hand / head · 38 | **Defect**. The shoulder stack stays still during hip flexion. The same fingers project through the head on both sides of reset. |

## Kneeling support

[Matched views](knees.jpg) · Each flagged shin is explicitly pinned. Heights refer to the lowest skin in that region, including the knee. A raised working leg is expected in rows 2 to 4. Watch the opposite leg.

| Row and source | Phase · peak (s) | View | Support gap | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`kneeling-ball-thoracic-cars`](../../../motions/kneeling-ball-thoracic-cars.json) | Round · 0 | Low knee | Right shin +23.35 | **Defect**. The thorax turns over a kneeling base. Neither knee nor foot reaches the floor. Even the lowest skin is +23.3. |
| 2 · [`quadruped-hip-cars`](../../../motions/quadruped-hip-cars.json) | Float · 0.5 | Left knee | Left shin +22.99 | **Defect**. The right knee should float. The supporting left shin floats too, with the left foot +20.7 and both palms down. |
| 3 · [`quadruped-hip-capsular-cars`](../../../motions/quadruped-hip-capsular-cars.json) | Suspend · 0 | Left knee | Left shin +22.99 | **Defect**. The right thigh stays raised for rotation. The specified left support remains clear throughout, including the reversal. |
| 4 · [`prone-ball-hip-car`](../../../motions/prone-ball-hip-car.json) | Set · 0 | Ball side | Left shin +22.84 | **Defect**. The chest rests on the ball. The only pinned shin never plants as the other leg circles. |
| 5 · [`quadruped-rock-back`](../../../motions/quadruped-rock-back.json) | Return · 2 | Right knee | Right shin +22.03 | **Defect**. Both palms stay low as the hips travel back. The near knee clears the floor even at the forward end (+19.8 minimum). |
| 6 · [`prone-ball-shoulder-car`](../../../motions/prone-ball-shoulder-car.json) | Reach · 0.816667 | Right knee | Right shin +21.62 | **Defect**. Both knees should support the chest-on-ball sweep. Left shin +21.3 too, with no pad under either. |
| 7 · [`lumbar-locked-thoracic-segmentation`](../../../motions/lumbar-locked-thoracic-segmentation.json) | Anchor · 0 | Low knee | Right shin +21.30 | **Defect**. Hands stay planted during the spinal wave. Both knees stay about 21 above the bare floor. |

## Braced kneeling

[Matched views](bracing.jpg) · Both shins are specified down in each source. A hand block, a stick or a band can distract from the knees. Row 3 is the exception where the support itself sits above the floor.

| Row and source | Phase · peak (s) | View | Support gap | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`kneeling-downdog-roll-up`](../../../motions/kneeling-downdog-roll-up.json) | Fold · 0 | Right knee | Right shin +20.47 | **Defect**. Both shins are pinned. Even the lowest skin is +20.1 and both hands are +81.1 despite the hands-down cue. See also the later finger dip. |
| 2 · [`quadruped-wrist-extension-pails-rails`](../../../motions/quadruped-wrist-extension-pails-rails.json) | Set up · 0 | Low knee | Right shin +20.71 | **Defect**. The wrists take the forward rock. Both knees are up at setup and the right gap narrows only to 18.5. |
| 3 · [`bench-shoulder-flexion-pails-rails`](../../../motions/bench-shoulder-flexion-pails-rails.json) | Set up · 0 | Low knee | Right shin +20.67 | **Acceptable**. The setup calls for a thin pad and the viewer draws an 18 mm pad. The residual gap above it is about 2.7. Preserve the pad. |
| 4 · [`one-arm-kneeling-scapular-push-up`](../../../motions/one-arm-kneeling-scapular-push-up.json) | Protract · 1.783333 | Right knee | Right shin +20.63 | **Defect**. The block supports the left palm. It is in front of the knees, which both miss the ground during the press. |
| 5 · [`supported-shoulder-er-pails-rails`](../../../motions/supported-shoulder-er-pails-rails.json) | Sink · 2.216667 | Right knee | Right shin +20.51 | **Defect**. The elbow has a bench and the hand a pole. Both knees are above the unpadded base during the sink. |
| 6 · [`lumbar-cat-stretch`](../../../motions/lumbar-cat-stretch.json) | Round · 2.033333 | Right knee | Right shin +20.47 | **Defect**. Hands reach the floor but neither knee does as the lumbar spine rounds. |
| 7 · [`cat-cow`](../../../motions/cat-cow.json) | Cat Spinal Dome · 1.5 | Right knee | Right shin +20.47 | **Defect**. The source specifies anchored palms and shins. Both palms stay down while both knees remain visibly clear into Cow. |
| 8 · [`quadruped-dumbbell-shoulder-extension`](../../../motions/quadruped-dumbbell-shoulder-extension.json) | Setup · 0 | Right knee | Right shin +20.13 | **Defect**. Both knees and the left hand should brace the arm lift. Only the palm reaches the floor. Left shin +19.8. |
| 9 · [`quadruped-overhead-band-row`](../../../motions/quadruped-overhead-band-row.json) | Reach · 0 | Right knee | Right shin +20.13 | **Defect**. The left palm plants during the high row. Same airborne base as the dumbbell extension. |

## Standing support

[Matched views](stance.jpg) · All six sources use `both_feet`. A light kickstand can unload, but the source never cues a foot lift. The five rear gaps persist across every sample in their respective traces.

| Row and source | Phase · peak (s) | View | Support gap | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`lateral-kickstand-squat`](../../../motions/lateral-kickstand-squat.json) | Reset · 3.8 | Low front | Left midfoot +32.08 | **Defect**. The wide kickstand comes down in the squat, then the whole foot lifts clear at reset and setup while the right stays planted. |
| 2 · [`split-stance-horizontal-band-row`](../../../motions/split-stance-horizontal-band-row.json) | Reach · 0 | Rear R | Right midfoot +22.38 | **Defect**. Left foot forward and down. The entire right sole stays up from the reach through the band pull. |
| 3 · [`split-stance-row-to-high-abduction`](../../../motions/split-stance-row-to-high-abduction.json) | Reach · 0 | Rear R | Right midfoot +22.38 | **Defect**. The rear foot remains airborne as the dumbbell rises. Same stance and gap as the band row. |
| 4 · [`banded-horizontal-abduction-rails`](../../../motions/banded-horizontal-abduction-rails.json) | Set tension · 0 | Rear L | Left midfoot +22.38 | **Defect**. The chest turns away from the anchor. The left sole stays clear even before the turn. |
| 5 · [`split-stance-lateral-band-row`](../../../motions/split-stance-lateral-band-row.json) | Setup · 0 | Rear L | Left midfoot +22.38 | **Defect**. Right foot forward as cued. The back foot never touches during the lateral row. |
| 6 · [`standing-banded-shoulder-distraction`](../../../motions/standing-banded-shoulder-distraction.json) | Set tension · 0 | Rear L | Left midfoot +22.38 | **Defect**. The rear sole stays above ground through tension and release. The forward right foot stays down. |

## Stacked feet and temple contact

[Matched views](stack.jpg) · In the first three rows, follow the top foot into the bottom forefoot in the sole view. Rows 4 to 6 remain unresolved. Check the inside edges of the feet at the bridge peak and the finger pads against the head during resistance before changing those contacts.

| Row and source | Phase · peak (s) | View | Body · vertices | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`side-lying-clamshell`](../../../motions/side-lying-clamshell.json) | Open · 0 | Soles | L foot / R foot · 589 | **Defect**. The heels should stay together. The two forefeet merge at closure. More of the upper toes reappear as the knee opens. |
| 2 · [`side-lying-external-rotation`](../../../motions/side-lying-external-rotation.json) | Rotate out · 0 | Soles | L foot / R foot · 589 | **Defect**. The forearm rotates while both feet stay fixed in the same merged pose as the clamshell. Only one set of toes remains distinct in the sole view. |
| 3 · [`sleeper-shoulder-ir-pails-rails`](../../../motions/sleeper-shoulder-ir-pails-rails.json) | Set up · 0 | Sleeper | L foot / R foot · 186 | **Defect**. The upper sole cuts into the lower forefoot and stays embedded as the working arm turns. The heels are apart. |
| 4 · [`kneeling-side-bridge`](../../../motions/kneeling-side-bridge.json) | Lift · 1.416667 | Bridge | L foot / R foot · 65 | **Unresolved**. Feet approach during the lift and separate on lowering. Both feet stay distinct. The moving stack obscures the inside edge where the toes meet. |
| 5 · [`seated-cervical-lateral-flexion-pails-rails`](../../../motions/seated-cervical-lateral-flexion-pails-rails.json) | Set up · 0 | Temple | R hand / head · 376 | **Unresolved**. Temple resistance is intended. The finger edges fade at setup and emerge as the head tilts. The smooth head obscures where the pads should stop. |
| 6 · [`seated-cervical-rotation-pails-rails`](../../../motions/seated-cervical-rotation-pails-rails.json) | Set up · 0 | Temple | R hand / head · 376 | **Unresolved**. The same spread hand follows the head turn. The contact patch stays partly hidden, so the amount of unintended sink is unclear. |

## Turn and touchdown

[Matched views](speed.jpg) · The speed flag measures the change in velocity between successive half frames in mm/s. The [live frames](speed-live.jpg) show the turn in shoes and the short reversal around the block. The green panel in row 2 of the matched views samples the exact end before the wrap.

| Row and source | Phase · peak (s) | View | Velocity change | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`timed-up-and-go`](../../../motions/timed-up-and-go.json) | Turn · 10.105 | Turn | Left shin 2,813.2 | **Acceptable**. The left shoe comes down across the line as the shin turns over it. The right stays down. The direction change accompanies the step. |
| 2 · [`kneeling-overhead-lift-off`](../../../motions/kneeling-overhead-lift-off.json) | Reset · 5.2 | Block hand | Right middle finger 2,551.2 | **Defect**. The hand should touch down lightly. Fingers flick forward and back into the block across the wrap, even though the endpoint matches the start. |

The right little fingertip, the lowest hand point, moves from 150.6 to 130.4 to 145.7 above the floor at 5.166667, 5.183333 and 5.2. It dips again to 130.5 at 0.016667. The [rounded block](../../../viewer/src/viewer.ts) is 160 mm high. At 5.183333 the tip is near the middle of the top footprint (X −307, Z 1114 against a centre of −298, 1110). That puts it about 30 below the top. The rounded solid is outside the box test. The seam displacement is zero, but the ring finger travels 40.9 in the final half frame. Inspect the interpolation into the touch and out of the reset together.

## Feet and fingers

[Matched views](depth.jpg) · The negative values are real skin below the plane. Prioritize the brief dips that visibly truncate the tips over the stable contact patches. The three hinge toes vary by less than 0.02 mm each across a repetition.

| Row and source | Phase · peak (s) | View | Floor height | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`suitcase-step-and-balance`](../../../motions/suitcase-step-and-balance.json) | Pointed-Toe Split Start · 0.1 | Toe front | Right second toe −16.25 | **Defect**. Only the left foot carries the march. The rear toes should just touch. Their tips disappear into the floor before clearing it on the way up. |
| 2 · [`ankle-dorsiflexion-lift-off`](../../../motions/ankle-dorsiflexion-lift-off.json) | Lift off · 1.5 | Heel | Right heel −7.22 | **Acceptable**. The heel stays in place as the forefoot peels off the block. Its base flattens slightly at maximum lift. |
| 3 · [`kickstand-kettlebell-deadlift`](../../../motions/kickstand-kettlebell-deadlift.json) | Shin-Height Hip Hinge Bottom · 1.616667 | Toe side | Right big toe −6.00 | **Acceptable**. The rear heel stays high through the loaded hinge. A thin slice of the toe stays below the plane from setup through lockout. |
| 4 · [`kickstand-hip-hinge`](../../../motions/kickstand-hip-hinge.json) | Tall Kickstand Braced · 0.65 | Toe side | Right big toe −5.99 | **Acceptable**. Same toe contact through the bodyweight hinge. No extra sink when the torso tips. |
| 5 · [`kneeling-downdog-roll-up`](../../../motions/kneeling-downdog-roll-up.json) | Fold · 0.666667 | Band hand | Left little finger −5.63 | **Defect**. Both hands dip as the band moves in. The left hand goes from +7.5 at 0.483333 to −5.6 and back to +6.7 at 0.833333. The tips briefly vanish. |
| 6 · [`kickstand-dumbbell-hinge`](../../../motions/kickstand-dumbbell-hinge.json) | Stand · 3.783333 | Toe side | Right big toe −4.99 | **Acceptable**. The rear toes remain in place as the dumbbell rises. The shallow trim persists through the return. |
| 7 · [`tibial-internal-rotation-pails-rails`](../../../motions/tibial-internal-rotation-pails-rails.json) | Settle · 2 | Heel | Right heel −5.48 | **Acceptable**. The heel turns on the floor as the shin turns in. The contact edge stays slightly flat, without a pop. |
| 8 · [`tibial-external-rotation-pails-rails`](../../../motions/tibial-external-rotation-pails-rails.json) | Return · 10 | Heel | Right heel −4.31 | **Acceptable**. The heel rolls back onto its base as the toes come upright. No abrupt change at the wrap. |

## Seated floor contact

[Matched views](seated.jpg) · The seat or leg is meant to settle on the plane. These shallow trims leave the intended action visible, including the change from landing to release in the block hover.

| Row and source | Phase · peak (s) | View | Floor height | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`bear-sit-hip-abduction-pails-rails`](../../../motions/bear-sit-hip-abduction-pails-rails.json) | Settle · 2 | Seat | Left proximal thigh −8.02 | **Acceptable**. The seated base stays broad as the knees open. A small flat spot persists under the thigh without a sudden drop. |
| 2 · [`90-90-hip-pails-rails`](../../../motions/90-90-hip-pails-rails.json) | RAILs Effort (Pull Into Deeper Hinge) · 4.416667 | Rear knee | Right distal thigh −5.12 | **Acceptable**. The rear knee stays down while the trunk folds. Only a thin edge of the resting leg is lost. |
| 3 · [`long-sitting-block-hover`](../../../motions/long-sitting-block-hover.json) | Rest · 7 | Block leg | Right shin −4.79 | **Acceptable**. The leg clears the block, settles beside it and lifts again. A brief flattening at rest leaves the landing readable. |
| 4 · [`90-90-front-hip-er-lift-off`](../../../motions/90-90-front-hip-er-lift-off.json) | Set up · 0 | Front knee | Left shin −4.38 | **Acceptable**. The front knee stays low as the ankle starts to lift. Only the contact edge dips at setup. |
| 5 · [`90-90-rear-hip-ir-pails-rails`](../../../motions/90-90-rear-hip-ir-pails-rails.json) | Set up · 0 | Rear knee | Right distal thigh −4.28 | **Acceptable**. The back leg rests in the same shallow contact through the turn and effort. |

## Other hand contacts

[Matched views](contact.jpg) · Check the hidden thumb side in the prone rest and the little-finger side at the bottom of the swing before treating either as a clearance defect. In the last three rows contact is the task and the local finger outlines remain readable.

| Row and source | Phase · peak (s) | View | Body · vertices | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`weighted-prone-shoulder-hover`](../../../motions/weighted-prone-shoulder-hover.json) | Rest · 0 | Prone | L hand / head · 140 | **Unresolved**. The forehead is meant to rest on the hand. The thumb side stays hidden under the head as the weight lifts. Cannot separate resting pressure from clipping visually. |
| 2 · [`kettlebell-swing`](../../../motions/kettlebell-swing.json) | Drive · 0 | Swing | L hand / L knee region · 76 | **Unresolved**. The handle passes between the thighs. The outside fingers appear to brush the inner thigh at the bottom. Thigh and handle obscure the exact contact edge. |
| 3 · [`single-knee-to-chest`](../../../motions/single-knee-to-chest.json) | Draw in · 1.520833 | Knee hold | L hand / R knee · 14 | **Acceptable**. The hands guide the knee inward. The near fingers stay individually readable as contact increases and eases. |
| 4 · [`floor-seated-tibial-rotation`](../../../motions/floor-seated-tibial-rotation.json) | Turn outward · 10.4 | Shin grip | L hand / R knee · 9 | **Acceptable**. The hands steady the thigh as the shin turns out. The spread fingers stay on the knee edge through recentering. |
| 5 · [`seated-cervical-flexion-isometric`](../../../motions/seated-cervical-flexion-isometric.json) | Contact · 1.979167 | Forehead | R hand / head · 9 | **Acceptable**. The palm settles against the forehead before resistance and releases smoothly. Fingers remain outside the head. |

## Suspension straps

[Matched views](spans.jpg) · All five have attached grips and a stationary beam. The [viewer](../../../viewer/src/viewer.ts) draws each visible strap as a straight cylinder from anchor to grip. The values below are its rendered length at setup and at the peak, followed by the signed change. The queue reports the absolute change. Resolve these by specifying a free length and which phases are meant to stay under tension. A straight rendered line alone cannot establish that.

| Row and source | Phase · peak (s) | View | Strap · span (mm) | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`suspension-horse-squat`](../../../motions/suspension-horse-squat.json) | Lower · 1.4 | Side | R 1424.7 → 1675.9 (+251.13) | **Unresolved**. The handles travel down and forward as the knees bend. Both straps stay straight. The cue specifies a reach but gives no load or slack at setup. |
| 2 · [`suspension-overhead-push-up`](../../../motions/suspension-overhead-push-up.json) | Hold · 2 | Side | L 2292.0 → 2083.4 (−208.67) | **Unresolved**. The high rear anchor stays fixed while the hands rise and the span shortens. The press could unload the straps. No slack is depicted. |
| 3 · [`suspension-single-arm-lat-pull`](../../../motions/suspension-single-arm-lat-pull.json) | Hold · 2 | Side | R 1359.2 → 1528.2 (+169.03) | **Unresolved**. Only the right strap is drawn, as authored. The hand moves back with the pull and the straight span grows. Initial tension is unspecified. |
| 4 · [`suspension-lat-pull`](../../../motions/suspension-lat-pull.json) | Hold · 2 | Side | L 1359.2 → 1520.1 (+160.93) | **Unresolved**. Both hands track the grips toward the chest and the spans grow together. The reach cue gives no usable free length. |
| 5 · [`suspension-hover-squat`](../../../motions/suspension-hover-squat.json) | Lower · 1.4 | Side | R 1494.0 → 1590.3 (+96.31) | **Unresolved**. Light starting tension makes this the strongest suspect. The span grows in the deeper squat, but the model cannot establish load or give. |

## Takeoff, flight and landing

[Matched views](flight.jpg) · Hover is the lowest skin above the floor. Jump is a single half-frame displacement in mm, even when the fast point is a finger. Velocity is a change in mm/s. Compare the hands with the timing of takeoff and landing.

| Row and source | Phase · peak (s) | View | Class · landmark · peak | Verdict and playback observation |
| --- | --- | --- | --- | --- |
| 1 · [`lateral-bound-to-single-leg-stick`](../../../motions/lateral-bound-to-single-leg-stick.json) | Bound · 1.57 | Takeoff | Velocity · Right shin 2,094.63 mm/s | **Acceptable**. The right foot rolls off and the shin accelerates up and left at takeoff. It continues in that direction without a reversal. |
| 2 · [`lateral-bound-to-single-leg-stick`](../../../motions/lateral-bound-to-single-leg-stick.json) | Bound · 1.72 | Front | Hover · Right big toe 157.17 mm | **Acceptable**. The right foot pushes off with the left already clear. The left sole takes the landing at 1.88 with the right still clear. |
| 3 · [`low-two-foot-jump-to-stick`](../../../motions/low-two-foot-jump-to-stick.json) | Flight · 1.125 | Side | Hover · Right big toe 76.64 mm | **Acceptable**. Both feet leave together after the dip and land together at 1.25. |
| 4 · [`low-two-foot-jump-to-stick`](../../../motions/low-two-foot-jump-to-stick.json) | Land · 1.270833 | Side | Velocity · Right middle finger 3,125.14 mm/s | **Acceptable**. The forward arm starts descending faster as the forefeet land. The hand keeps travelling down into the bend. |
| 5 · [`low-two-foot-jump-to-stick`](../../../motions/low-two-foot-jump-to-stick.json) | Land · 1.395833 | Side | Jump · Left middle finger 115.61 mm | **Acceptable**. The hand sweeps down and back past the hip while both feet stay down. No isolated hand flip. |
| 6 · [`squat-jump-to-stick`](../../../motions/squat-jump-to-stick.json) | Push off · 1.875 | Side | Jump · Right middle finger 101.33 mm | **Acceptable**. Arms swing forward and up while the legs extend. The hand keeps rising through the peak. |
| 7 · [`squat-jump-to-stick`](../../../motions/squat-jump-to-stick.json) | Flight · 2.020833 | Side | Velocity · Right middle finger 2,844.19 mm/s | **Acceptable**. The upswing slows as both feet leave the ground. The hand stays on the same arc. |
| 8 · [`squat-jump-to-stick`](../../../motions/squat-jump-to-stick.json) | Flight · 2.125 | Side | Hover · Right big toe 76.64 mm | **Acceptable**. A clear two-foot flight follows the squat. Both feet return at 2.25 before the held bend. |
| 9 · [`low-pogo-hops`](../../../motions/low-pogo-hops.json) | Hop · 0.14 | Pogo | Hover · Left big toe 49.05 mm | **Acceptable**. The first small hop has forefoot support on both sides of flight and a short rebound into the next hop. |

## Camera values

Use the value in the second column as the viewer’s `view` parameter. The six numbers give camera position followed by target, in metres.

<details>
<summary>Show the exact detail views</summary>

| View | Parameter |
| --- | --- |
| Ball side | `1.27_0.16_0.31_0.22_0.11_0.05` |
| Band hand | `1.03_0.09_0.71_0.35_0.06_0.71` |
| Block hand | `-0.98_0.255_1.12_-0.3_0.2_1.12` |
| Block leg | `-0.87_0.13_0.76_-0.16_0.1_0.52` |
| Bridge | `0.51_0.17_-1.08_0.51_0.12_-0.4` |
| Forehead | `-0.36_1.56_0.76_0_1.36_0.11` |
| Front | `front` |
| Front knee | `0.64_0.15_0.97_0.1_0.09_0.4` |
| Heel | `-0.86_0.13_0.25_-0.15_0.085_0.46` |
| High rear | `-1.02_0.83_-0.085_-0.68_0.27_0.015` |
| Knee hold | `0.57_0.74_-0.59_-0.08_0.43_-0.21` |
| Left knee | `1.14_0.16_0.22_0.14_0.11_-0.08` |
| Low front | `0.18_0.17_1.34_0_0.11_0.02` |
| Low knee | `-1.12_0.18_0.48_-0.1_0.13_0.21` |
| Pogo | `-1.35_0.274_0.35_0_0.23_0.02` |
| Prone | `0.55_0.19_1.26_0_0.11_0.76` |
| Rear L | `0.92_0.13_-0.53_0_0.08_0` |
| Rear R | `-0.92_0.13_-0.53_0_0.08_0` |
| Rear knee | `-1.06_0.15_-0.34_-0.33_0.09_-0.08` |
| Right knee | `-1.12_0.17_0.38_-0.12_0.12_0.03` |
| Seat | `0.61_0.16_-0.69_0_0.1_0` |
| Shin grip | `0.5_0.65_0.8_-0.08_0.4_0.3` |
| Side | `side_right` |
| Sleeper | `1.29_0.165_-0.39_0.79_0.115_0.14` |
| Soles | `0.67_0.17_-0.635_0.67_0.12_0.045` |
| Swing | `0_0.72_-0.77_0_0.63_-0.09` |
| Takeoff | `-0.3_0.62_1.75_-0.25_0.49_0.08` |
| Temple | `-0.51_1.54_0.52_-0.04_1.32_0.05` |
| Toe front | `-0.66_0.09_0.37_-0.2_0.06_-0.13` |
| Toe side | `-0.86_0.13_0.17_-0.16_0.08_0.02` |
| Turn | `1.41_0.61_2.26_0_0.4_1.62` |

</details>

## Checking the overlaps

As a second check on the ambiguous silhouettes, inspect the same skin in [the geometry reader](../../../scripts/audit/geometry.mjs) at the peak. With the original vertex order, take the point at `skin.vertices[index].p` after `skin.read()`. From that point intersect rays in both world Y directions with the faces of the named target, using Three.js `Ray.intersectTriangle` with backface culling off. The closest hits below and above face outwards. This tests a different direction from the scan. These distances describe the intersections along the rays. They cannot give the shortest penetration depth.

| Source skin point | Target | Distance down / up (mm) |
| --- | --- | ---: |
| Hand through head, all eight at 0 s, right hand 2901 | head | 85.32 / 60.49 |
| Clamshell and side-lying external rotation at 0 s, left midfoot 11023 | foot_R | 34.50 / 39.45 |
| Sleeper stretch at 0 s, left midfoot 10480 | foot_R | 61.52 / 26.61 |

This corroborates the visible loss of the wrist or forefoot outline. Open region boundaries, folds and grazing surfaces still limit any one ray. No verdict comes from an enclosed vertex count alone.

## Reproduction and limits

Reviewed with the [merged viewer at 36826e6](https://github.com/dixmcmillan/anatomy-rig/commit/36826e670d8fc4772aa39e7dbf662ffa82614a5b) and the [baseline exports](../README.md#reproduction-record). Compiler, rig, motion and schema inputs matched the export checkout at `245d851`. All 635 GLB hashes reproduced the original index. The viewer assets matched the copies used for the audit.

The [capture plan](../../../scripts/audit/triage.mjs) uses the built viewer in Playwright Chromium, with the default compiled skin, equipment, light theme and muscle highlights off. The viewer clock runs through each event in both views. Seven frames per view are taken during playback. Separate seeks reproduce the exact samples in the sheets regardless of frame rate. The first panel uses `three_quarter` except for the first four stacked-foot views (`front`) and the first kneeling ball hold (`side_right`).

These are event reviews. They leave other times, the [original measurement gaps](../README.md#what-was-covered), alternate builds and the live solver unverified. The ten unresolved movements comprise five strap spans and five body contacts. The original report retains its own confidence labels and open questions.
