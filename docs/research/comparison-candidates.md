# Which movements benefit from a second view?

For [#200](https://github.com/dixmcmillan/anatomy-rig/issues/200), start with **heel drops, squat strategies and ankle band direction**. In each, a viewer can look across at the same instant and see what changed around a shared landmark. These are recommendations for [the comparison viewer](../motion-comparisons.md). A separate change would enable each pair.

I checked the 635-motion catalog at [4d10509](https://github.com/dixmcmillan/anatomy-rig/tree/4d1050941c83b441ddcb7cd5d69fbb8c9c3f2a6d), including the [related exercise links](../../viewer/src/relationships.ts), source poses, supports and phase times. The rankings favor a clear question and a difference visible on a phone. Shared contacts and corresponding events reduce the work and the chance of a misleading comparison.

| Rank | Pair | Teaching value | Visibility | Timing | Work |
| --- | --- | --- | --- | --- | --- |
| 1 | Heel drops | Compare knee positions with the ankle in the same place | Clear in a leg close-up | Identical | Low |
| 2 | Squats | See shin travel and depth together at each pause | Clear side silhouettes | Match both ends of the pause | Low |
| 3 | Ankle rocks | Trace the band between two visible endpoints at different heights | Needs a close-up and a visible anchor | Identical | Moderate |
| 4 | Push-ups | Compare body slopes, with a foot contact caveat | Clear across the full body | Match descent, hold and press | Moderate |
| 5 | Reach and lunge | Distinguish a toe tap from a lowering phase | Clear rear knee difference | A tap and a drop differ | Moderate |
| 6 | Hinge and squat | Separate downward and backward travel | Clear hip path, wall adds clutter | Match the stops | Moderate |
| 7 | Step approaches | Find where the free foot starts relative to the box | Oblique view needed | Identical | High |
| 8 | Mini squats | Identify a fixed hand, also easy to see alone | Small difference | Only one clip pauses | High |

## Events to match

Times are seconds in source order, A / B. Equal times apply to both clips. Start at 0 and map each interval between events separately, including the return. Use one camera, one scale and the same floor plane for both panes. Keep supports visible. If colors are linked to A, label that fact or switch them off. They cannot establish a difference in effort.

### 1. Heel drops

[Straight knee](../../motions/straight-knee-heel-drop-off-a-step.json) / [bent knee](../../motions/bent-knee-heel-drop-off-a-step.json). Both lower from high, start the drop at 2.375, pause low at **4.5**, rise at 5 and finish at 6.75. From Right Side, connect the right hip, knee and ankle. Compare the knee relative to the step edge.

Both clips use a 140 mm step. At the low pause the right ankle bone origins coincide to the nearest millimeter, but the bent-knee version places the knee about 74 mm farther forward. Pelvis and trunk position change too. Both are valid ways to keep a chosen knee bend through the drop. Avoid inferring which muscle works harder.

**Phone check.** At 390 px wide, frame hips through toes together. Scrub across 4.5 and back through 2.375. Keep the forefeet, step edge and near heel in each pane visible with the lines off.

### 2. Squat strategies

[Hip-led squat](../../motions/hip-led-squat.json) / [bodyweight squat](../../motions/bodyweight-squat.json). Match tall, bottom arrival **2.6 / 1.85**, departure 3.5 / 2.3 and tall again 6 / 4. From Right Side, follow ankle to knee and pelvis to upper chest. The shins tip farther forward in B as the pelvis drops lower.

The starting feet match. At bottom, the pelvis bone is about 750 / 534 mm above the floor. Arm reach and hip opening also differ. Both strategies fit their own goals. If the task specifically asks for nearly upright shins, B demonstrates a different goal. A claim about trunk tilt at equal depth would require a new matched illustration.

**Phone check.** Pause at both boundaries of the hold, then reverse across the first. Verify both figures start rising together in playback and that the ankles stay in frame. Do not enlarge the shallower squat independently.

### 3. Band direction at the ankle

[Floor rock](../../motions/banded-ankle-dorsiflexion-mobilization.json) / [elevated rock](../../motions/elevated-foot-banded-ankle-rock.json). Both start rocking at 1, pause at **2.75**, return at 4.25 and reset at 6. Watch the right knee move over the planted foot. Trace the steady band from the instep strap to the rear tie. The orange arrow shows direction only. Band tension is unknown.

Both setups are valid for illustrating different lines of pull. In B the foot rests on a 240 mm step, the anchor rises 40 mm and the rear knee leaves the floor. The figure also leans farther forward. A comparison cannot isolate the effect of step height.

Use one camera directly to the right of both figures. The standalone Right Side button gives these clips different oblique angles. Sharing either angle can distort the slope or hide the band behind the far foot. The current `frameComparison` fits bone origins. Extend that fit to include both instep straps, rear ties and the step along with the knees and feet.

**Phone check.** At 390 px wide, scrub into and out of the pause. At the same scale the floor band should look nearly level and the elevated band should slope down toward the pole. Follow both bands all the way to their ties. Check that the far foot and step edge leave the lines and direction arrows readable.

### 4. Push-up incline

[Floor](../../motions/push-up.json) / [bench](../../motions/incline-push-up.json). Match top, bottom **1.65 / 2.3**, press 2.15 / 2.7 and top 4 / 4.6. From Right Side compare only the shoulder-to-ankle slope at the bottom. A 460 mm bench raises the palms in B.

The [shoulder review](../shoulder-cutaway.md#pulls-pushes-and-reaches) reduced the floor figure’s forward ankle travel from 181 mm to 37 mm between the start and bottom. Its forefeet stay planted. The bench figure's ankle barely moves. Stance, hand spacing, trunk curve and elbow flare also differ. Hand height alone cannot explain the differences. Avoid load comparisons or judging either strategy. Both clips solve palm contacts, so inspect the baked elbows and palms.

**Phone check.** At 320 px wide, follow the near foot through the descent in each pane. Rotate slightly to see where the palms meet the bench or floor. Keep the toes, full body line and bench top in view together.

### 5. Backward reach or lunge

[Hip-hinge reverse lunge](../../motions/hip-hinge-reverse-lunge.json) / [reverse lunge](../../motions/reverse-lunge.json). Both reach the right foot back and keep the left foot planted. From Right Side, watch right toe, rear knee and chest. Compare A’s **1.8 to 2.4** toe tap with B’s **2.4** low turn. B lands at 1.3 and starts stepping in at 3.4. Finish at 4.2 / 4.7. A lacks a separate lowering phase. Compare stills at the turn before attempting synchronized playback. Reach length and trunk angle change. Neither clip steps forward. A direction-only comparison needs a matched forward step.

### 6. Hinge or squat

[Wall reach](../../motions/wall-reach-hip-hinge.json) / [bodyweight squat](../../motions/bodyweight-squat.json). From Right Side compare the pelvis path against the heels and knees. Align wall tap / bottom **2.5 / 1.85**, release 3.5 / 2.3 and finish 6 / 4. The wall gives a rear target in A. Stance width, knee bend and arm positions differ. Use this for the direction of travel only. A single hip trace is enough to teach the tap.

### 7. Step approach

[Forward step up](../../motions/forward-step-up.json) / [lateral step up](../../motions/lateral-step-up.json). Both plant the left foot on a 125 mm box, turn at 2 and lower until 5. Orbit to a front-right three-quarter view. Inspect **0** to see the right ankle behind or beside the step, then follow it through 1. Track the right toe and knee against the near corner. The knee lift also differs. Verify the forward clip’s toe clearance at setup before calling it a planted start. Neither this pair nor the [reverse step](../../motions/reverse-step-up.json) isolates height. The latter uses a 100 mm step, a different lead side and a different stepping sequence. Author and check a second height on the same path first.

### 8. Hand support

[Mini squat](../../motions/mini-squat.json) / [hand-supported mini squat](../../motions/hand-supported-mini-squat.json). Use Right Side, then orbit enough to see the right wrist on the pole. Compare A’s turn at **2** with B’s pause from **1.625 to 2.375**. Both return upright at 4 / 3.75, with B settling until 4.25. The wrist stays at one height in B. Stance width and squat depth change too. A steady hand marker in B conveys the point with less clutter. A controlled support comparison needs matching lower-body poses and review of the grip.

## When one figure is clearer

A [knee-to-wall rock](../../motions/knee-to-wall-ankle-rock.json) needs a view of heel contact and the distance to the wall. A [seated ankle circle](../../motions/seated-ankle-cars.json) needs a toe path and a steady shin. For the wall hinge above, show the hip approaching its target. A second figure would reduce the space available for each detail.

To reproduce the geometry checks, run `make build`, load each compiled GLB with Three.js and sample its animation at the named times. After updating world matrices, read Y for the pelvis and Z for the right shin and all three coordinates for the right hindfoot origin. These are rig landmarks in meters. Inspect the skinned surface separately for actual contact. New illustrations and any claims about real people need their own review.
