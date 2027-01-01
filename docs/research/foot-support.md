# Foot support during presses and ankle lifts

[Issue #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Family 8 findings](cue-timing-calf-ankle-foot.md#physical-findings-for-221) · [Baseline v0.6.0](https://github.com/dixmcmillan/anatomy-rig/tree/3b4ddc95783d9551be69c8d6a7a8bc579c40e9a7)

Four clips needed pose changes. The banded lift still slides and needs a decision about knee motion. The supported toe already sits within 0.1 mm of the bevel. Times are seconds and distances are millimeters. Negative gaps indicate overlap. Geometry cannot establish pressure or load.

![Matched views at setup and during each hold. The fingertips settle on the bench, the trailing toes still release, both heels roll and the toe pads stay down during the two arch actions.](foot-support.jpg)

## Four repairs

**[Rear foot press](http://localhost:5173/?motion=rear-foot-plantarflexion-press&t=1.6&view=side_right).** The [original setup](https://github.com/dixmcmillan/anatomy-rig/blob/6de8d02a563309c25c5041a204c9efabf348c326/motions/rear-foot-plantarflexion-press.json) uses the bench for balance. The fingertips now stay on the bench as the left knee bends from 23° to 39°. The right toes still release on the rise. Only the arms and the rear knee angle during the press (+0.4°) change.

| Time | Each hand above the bench (892 mm), before → after | Right second toe above floor, before → after |
| --- | --- | --- |
| 0 and 4.9 | +28.07 → −0.67 | +43.04 → +43.04 |
| 0.8 and 4.15 | +14.72 → +0.80 | +22.12 → +23.39 |
| 1.6 through 3.4 | −2.68 → −0.68 | −2.43 → +0.05 |

Middle and ring fingertips stay within 0.81 of the top. Fingertip points initially within 2 mm travel at most 2.75 mm horizontally. The left sole stays planted and the right heel clears the floor by at least 106.56.

| Motion | Baseline | Revised |
| --- | --- | --- |
| [Seated tibialis raise](http://localhost:5173/?motion=seated-tibialis-raise&t=1.5&view=side_right) | Each heel slips 40.40 forward on the lift and back on return. Heel gaps −1.31 to +1.11. | Small hip adjustments and 4.55° more knee bend let each ankle move back 22.46. The low point rolls back 26.74 while local slip falls to **0.80 per stroke**. Heel gaps +0.19 to +1.12. Both ankles still reach 19°. Lowest toe at 1.5–2.5 goes from 63.60 to 51.32, returning to 0.78 at 4. |
| [Seated short foot](http://localhost:5173/?motion=seated-short-foot&t=1.5&view=side_right) | At 1.5–3.5 the heel, inner ball and big toe read −1.22, +6.41 and +8.94. | +0.89, +0.15 and +0.13. The outer ball stays within 0.79. The 12° dome and long toes remain. Inner arch skin rises from 15.97 to 22.43 and settles by 5. Both seated drills keep the seat on the bench. |
| [Floor big toe press](http://localhost:5173/?motion=isometric-hallux-press&t=1.2&view=side_right) | Distal pad +3.70 at setup, still +3.10 at 1.2–3.2. Lesser toes +4.58 to +6.10. | Pad **+5.26 → +0.03 → +5.26** by 4.2. Each lesser toe stays within 0.40. Forefoot angles and 1.3° of heel roll compensate for the 5° dome. Arch skin rises 2.56. Big toe extension still falls from 15° to neutral without curling the tip. |

## Two unchanged clips and two controls

![The band stays on the forefoot as the heel rolls and slides. The block stays against the big toe. The alternating weights follow the knees and the left foot stays on the step.](foot-support-checks.jpg)

**[Banded dorsiflexion](http://localhost:5173/?motion=seated-banded-ankle-dorsiflexion&t=1.75&view=side_right).** Right heel gap −0.26 to +0.64. The lowest point advances 19.11. Nearby skin slips **43.06 forward** at 0–1.75 and back at 2.5–4.75. The left heel and seat stay still. The band span grows from 335.58 to 395.22 and returns. A solver trial with 104.4° hip and 34° knee flexion at the pause raised the knee 74 mm and drove the thigh through the hand. The clip retains the −16° to 16° ankle sweep and low anchor. A fixed heel would need a separate review of the knee and hand positions.

**[Supported big toe](http://localhost:5173/?motion=standing-hallux-press&t=8&view=side_right).** The nearest foot vertex clears the shell by 3.02. Clipping toe triangles against the rendered bevel shows no crossing. A copy raised 0.064 mm still clears. At 0.065 mm it intersects the distal pad. The heel, inner and outer ball read +1.26, −0.19 and −0.31 throughout. The 23.45 mm support and 55° toe stay fixed through the arrow change.

**Controls.** In [alternating raises](http://localhost:5173/?motion=alternating-loaded-seated-calf-raise&t=1&view=three_quarter) the handles stay within 11 horizontally of the knees without either head crossing the thighs. In the [kettlebell raise](http://localhost:5173/?motion=supported-kettlebell-calf-raise&t=1.3&view=three_quarter) the left sole stays −0.81 to +1.77 from the step while the right heel rises from 1.11 to 46.98. Since then the [body moved over the right forefoot](../motion-audit/heel-raise-balance/README.md) and the sole stays −1.6 to +1.9 from the step.

## Repeat the checks

After [building the clips and viewer library](../../scripts/audit/README.md#run), run `node --test scripts/audit/calf-support.test.mjs`. The [tests](../../scripts/audit/calf-support.test.mjs) follow skinned vertices and viewer props at keys, frames, half frames and endpoints. Across eight loops that gives 2,654 samples per build. Between samples, brief events can escape detection.

For local slip, take the mean horizontal displacement of identical heel vertices within 1 mm of the heel minimum at both ends of each step. Sum its magnitude over the stroke. The [earlier screen](support-follow-up.md#travel-release-and-other-decisions) follows the least moving vertex in a persistent patch within 6 mm of the floor. For the ball and arch, follow the same plantar regions selected in the starting pose.

Headless Chromium played each loop at 1× through wrap and sought the keys in both directions. Each sheet uses 320 × 190 views with highlights off. Camera position and target in meters follow in row order. Close captures allow a shorter orbit distance and a level camera.

| Repairs | Unchanged clips |
| --- | --- |
| −.590 .934 .721 → −.260 .934 .576 | −.700 .125 1.114 → −.115 .125 1.033 |
| −.372 .050 −.432 → −.110 .050 −.485 | −.337 .052 .906 → −.115 .052 .866 |
| −.501 .065 .490 → −.160 .065 .495 | .015 .050 .228 → −.149 .050 .170 |
| .082 .050 .603 → −.140 .050 .554 | −1.420 .830 1.320 → −.010 .425 .425 |
| .015 .050 .255 → −.150 .050 .163 | −.220 .200 −.860 → 0 .130 .140 |
