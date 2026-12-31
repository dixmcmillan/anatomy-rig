# Five movement comparisons at matched moments

Two of the [five candidates](comparison-candidates.md#4-push-up-incline) in [#226](https://github.com/dixmcmillan/anatomy-rig/issues/226) benefit from synchronized playback. In the hinge and squat, watch the path to the pause. In the push-ups, watch the change in slope. Matched stills show the rear knee and step setups more clearly. A single wrist marker is enough for the supported mini squat.

## Decisions

| Pair | Decision | Reason | What would unblock it |
| --- | --- | --- | --- |
| Wall hinge and bodyweight squat | **Shipped**, synchronized | One line from pelvis to ankle answers the question at the matched pause. It opens from a second button, so What if? and the hip-led squat stay the defaults. | |
| Forward and lateral step-ups | **Shipped**, synchronized, with a jump to the still at 0 | See start pauses on the starting position, which is the lesson. The clips share their timing, so playback needs no time map. The lift differs too and the caption says so. | |
| Backward reach and reverse lunge | **Shipped**, paired stills | The reach holds a toe tap from 1.8 to 2.4. The lunge turns at an instant, 2.4, after a lowering phase the reach lacks. No reversible time map joins an interval to an instant, so each figure is pinned at its own named event, 2.1 and 2.4, and shared playback is hidden. The straight and bent rear legs read clearly at 320 and 390 px from either entry. | |
| Floor and incline push-ups | **Shipped**, synchronized | One line from ankle to shoulder answers the question at every matched time. The floor foot rocked 15° because its ankle angle barely changed. A corrected clip pivots 7° over the planted toes, with 17 mm of ankle travel. The shared side view keeps the heads, toes and bench top in view at 320 and 390 px. | |
| Ordinary and hand-supported mini squats | **Shipped**, single guide | The ordinary wrist moves about 9 px in a phone split view, and only the supported clip pauses. One steady dot on the supported wrist, with no path, shows the level hand with less clutter. It stays easy to find at 320 px. The hand stays 0.7 mm off the pole throughout. What if? on the ordinary squat is unchanged. | |

The sections below record the evidence for these decisions. They describe the viewer before any of these pairs were added. The push-up section also covers the later foot correction.

Run `make build`, then `cd viewer && npm ci && npm run dev` on port 5173. Open the two motion links in each section separately with equal, roughly square canvases. Read paired times in heading order. The links set `motion`, `t` in seconds and `view` (camera XYZ followed by target XYZ in meters). Keep props visible and switch off muscle colors. In an active comparison, the [viewer](../motion-comparisons.md) shares the first clip’s selection across both panes.

## Wall hinge and bodyweight squat

**Where does the pelvis travel relative to the heels?** Synchronize the paths. Both go back. The squat travels farther back and drops much lower. Watch the second half of the descent from the right, with the wall edge and the near heel of each figure in frame.

| From standing | Halfway to the pause, back / down | At the pause, back / down | Pelvis behind heel at pause |
| --- | ---: | ---: | ---: |
| [Wall tap at 2.5](http://localhost:5173/?motion=wall-reach-hip-hinge&t=2.5&view=-3_1.06_0.2_0_0.9_0.2) | 79 / 10 mm | 158 / 40 mm | 45 mm |
| [Squat bottom at 1.85](http://localhost:5173/?motion=bodyweight-squat&t=1.85&view=-3_1.06_0.2_0_0.9_0.2) | 156 / 148 mm | 187 / 399 mm | 102 mm |

Match start **0 / 0**, tap and bottom **2.5 / 1.85**, release **3.5 / 2.3** and finish **6 / 4**. Check halfway down at 1.25 / 0.925. The wall gap at the back of the hips closes from 178 mm to under 0.1 mm. The rear edge of the right heel moves less than 0.2 mm in either clip. Use the heel to judge how far back the pelvis travels. Stance width, knee bend, arms and the rear target all differ.

Both clips already offer a [single-figure pelvis path](../../viewer/src/motion-guides.ts) against a steady right ankle. Start there to study one path. Synchronizing both descents would show how much of the drop happens in the second half without asking the learner to remember the first path. The [comparison controls](../../viewer/src/comparison-controls.ts) draw straight segments between bones. Showing a pelvis trail on **both** figures needs a new overlay. The study tested the timing and camera without those trails.

**Keep the existing choices.** [The lookup](../../viewer/src/comparisons.ts) takes one comparison per motion and falls back to [What if?](../../viewer/src/travel-limits.ts). Registering a second squat pair there would replace the first and hide the hinge illustration. Preserve the current links from [bodyweight](http://localhost:5173/?motion=bodyweight-squat&t=1.85&view=side_right&compare=1), [hip-led](http://localhost:5173/?motion=hip-led-squat&t=2.6&view=side_right&compare=1) and [wall hinge](http://localhost:5173/?motion=wall-reach-hip-hinge&t=2.5&view=side_right&compare=1). Give the new pair a separate menu choice and a [link parameter](../../viewer/src/share.ts) that identifies it from either end.

## Backward reach and reverse lunge

**Where does the rear knee go?** Use stills from the right. For this pair and the step-ups, a paired still view would need to pin each event, label it and omit the shared playback controls. Today the separate pose links let you inspect each event. The [reach at 2.1](http://localhost:5173/?motion=hip-hinge-reverse-lunge&t=2.1&view=-3_1.06_-0.2_0_0.9_-0.2) keeps the right knee **423 mm** above the floor. At the [lunge turn at 2.4](http://localhost:5173/?motion=reverse-lunge&t=2.4&view=-3_1.06_-0.2_0_0.9_-0.2) it is **97 mm** up. Keep the left foot, right toe, knee and chest visible. The right ankle reaches 190 mm farther back in the first pose. Trunk lean and pelvis height also differ.

The reach holds the toe tap from **1.8 to 2.4** and returns by 4.2. The lowest right toe skin is within 0.6 mm of the floor in both stills. The captions switch to Stand at the end of the tap and Rise at the lunge turn, so label the stills by event. In the lunge the knee is still 379 mm high at 1.3, drops to the turn at 2.4, rises to 379 mm at 3.4 and steps in by 4.7. The same clock time of 1.8 would catch that knee partway down at 224 mm. Only the lunge has a separate lowering phase. From either entry, show the selected clip first at its own event. Mapping the tap interval onto an instant would lose the hold and prevent an inverse seek.

## Floor and incline push-ups

**How steep is the line from ankle to shoulder?** Synchronize start **0 / 0**, bottom **1.65 / 2.3**, press **2.15 / 2.7** and finish **4 / 4.6**. The right-side line starts at 13.2° / 36.3° above horizontal and flattens to **[1.2° on the floor](http://localhost:5173/?motion=push-up&t=1.65&view=-3.25_0.73_0.17_0_0.6_0.17) / [24.1° on the bench](http://localhost:5173/?motion=incline-push-up&t=2.3&view=-3.25_0.73_0.17_0_0.6_0.17)**. The 460 mm bench, wrist spacing, stance, elbows and trunk shape all vary. Keep each clip’s own cues, including the incline changes at 1.1 and 3.54.

**Toe roll.** The [earliest floor source](https://github.com/dixmcmillan/anatomy-rig/blob/633adc6/motions/push-up.json) moved the right ankle forward 181 mm from 0 to 1.65, and [#228](https://github.com/dixmcmillan/anatomy-rig/pull/228) cut that to 37 mm. The rest was a defect in the clip. The legs drop 13° but the ankle angle stayed within 3°, so the foot had to turn with the leg. The sole reached 88° from the floor with the toes flat. The rig allows 70° of toe extension. These are the baked clips at every half frame:

| Right foot | Before | Now | Incline |
| --- | ---: | ---: | ---: |
| Ball of foot to ankle, from vertical, start / bottom | 6° / 21° forward | 4° back / 3° forward | 21° back throughout |
| Toe extension, start / bottom | 73° / 88° | 63° / 70° | 58° throughout |
| Most ankle travel | 36.7 mm | 17.0 mm | 2.1 mm |
| Most travel at the ball of the foot | 0.5 mm | 1.0 mm | 2.1 mm |
| Lowest toe skin, against the floor | 0.4 mm below | 0.9 mm below | 0.1 mm above |

The ankle now bends from 12° to 18° as the leg drops and passes over the ball of the foot. Holding the foot completely still would leave the shoulders 35 mm farther back over the fixed hands at the bottom. That tips the forearms up to 18° from vertical, past the 14° limit in the [rig check](../../scripts/verify_rig.py). The 7° pivot keeps them within about 13°. The slope at each matched time, the cues, labels and key times are unchanged. The hands start about 4 mm closer to the feet and stay planted.

Use `view=-0.86_0.215_-0.61_-0.07_0.12_-0.61` at the start and bottom for the foot. With lines off, check the elbows and hands at `view=-1.52_0.52_0.69_-0.22_0.32_0.57`. The lowest points on both hands stay within 0.1 mm of the floor in the floor push-up and about 0.1 mm above the bench in the incline push-up.

## Forward and lateral step-ups

**Where does the free foot begin relative to the box?** Use matched stills at **0** from above and to the figure’s front right. Keep the left foot on the 125 mm box and show its rear and right edges. The [forward step](http://localhost:5173/?motion=forward-step-up&t=0&view=-1.45_1.31_1.28_0_0.46_0.04) starts with the right ankle 235 mm behind the rear face and 122 mm outside the right face. The [lateral step](http://localhost:5173/?motion=lateral-step-up&t=0&view=-1.45_1.31_1.28_0_0.46_0.04) starts 123 mm outside that side, level with the middle of the box front to back.

The lowest right toe skin is **3.85 mm above the floor** in the forward setup and 0.10 mm below it laterally. The forward gap recurs at 5. Check it from the side with `view=-1.06_0.22_0.06_-0.12_0.16_0.01`. Review the [forward setup cue](../../motions/forward-step-up.json) before describing a planted start. Both clips rise from 0, turn at 2 without a hold and return at 5. At 1 the right ankle is alongside the box in both, and by 2 the right knee heights differ by 195 mm. Playback shifts attention from the starting position to a different lift.

## Ordinary and hand-supported mini squats

**Can one marker show the wrist staying level on the pole?** Use the [supported figure alone](http://localhost:5173/?motion=hand-supported-mini-squat&t=2&view=-2.94_1.15_0.86_0_0.9_0.12). A steady dot needs a new guide entry and support for a marker without a moving path. Put it at the right wrist and keep the pole, elbow and hips in view. The wrist stays within 0.02 mm of its start at 1,165 mm high while the pelvis drops 52 mm. The [ordinary mini squat](http://localhost:5173/?motion=mini-squat&t=2&view=-2.94_1.15_0.86_0_0.9_0.12) moves the wrist 76 mm forward and 16 mm up. Its pelvis drops 38 mm and its stance is wider.

The ordinary clip turns at **2** and finishes at 4. The supported one pauses from **1.625 to 2.375**, stands by 3.75 and settles through 4.25. There is no matching pause in the ordinary clip. Keep [What if? → See depth](http://localhost:5173/?motion=mini-squat&t=2&view=side_right&compare=1) on the ordinary squat. A wrist marker shows position only. Inspect the grip at 2 with `view=-1.05_1.29_0.62_-0.35_1.17_0.39`. Four hand triangles near the thumb intersect the shaft at all 205 samples, even though the nearest hand vertex sits about 0.7 mm outside. Review the grip before teaching finger placement.

**Grip review.** I measured the baked clip at 205 times: every half frame, every key and the middle of each interval between keys. The nearest hand vertex stays 0.68 to 0.69 mm outside the shaft. The same four triangles, joining the hand to the thumb, dip 0.47 to 0.48 mm into it. The wrist moves at most 0.019 mm and the palm center 0.024 mm, while the pelvis drops 51.7 mm. The gap does not open or close during the rep, so the marker sits on a hand that holds its place. The contact is close enough for a position lesson. It still says nothing about finger placement or grip effort.

## Phone framing

The current squat comparison gave panes of 160 × 224 at 320 × 700 and 195 × 387 at 390 × 844. I rendered the proposed matches at those pane sizes using one camera per pair. Here are the `view` values for the taller phone. At 320 use the linked views with the push-up adjustment below.

| Pair | Shared view at 390 | Phone observations and checks |
| --- | --- | --- |
| Hinge | `-3.6_1.092_0.2_0_0.9_0.2` | The near heel in each pane and the wall face stay visible. The hand overlaps the hip, so keep a pelvis trace visible through the surface. |
| Reach | `-4.55_1.143_-0.2_0_0.9_-0.2` | Rear knees differ by about 39 screen pixels. At 320 the reaching heel nearly touches the edge. Allow margin before adding labels. |
| Push-up | `-6.1_0.844_0.17_0_0.6_0.17` | At 320 the square view clips the floor figure’s head and the incline figure’s foot. Use `-4.45_0.778_0.17_0_0.6_0.17` for both. The lines span about 94 px each. Keep the toes and bench top visible with lines off. The shipped pair uses the viewer’s own Right Side fit, which covers both whole movements at any pane size. |
| Step | `-2.3_1.808_2.007_0_0.46_0.04` | Crop to knees, feet and box. The lateral shin hides part of the corner. The forward toe gap projects to about half a pixel, too small to judge contact. |
| Mini squat | `-3.2_1.172_0.925_0_0.9_0.12` | The ordinary wrist moves only about 9 px in the 320 split view. A dot on the single supported figure leaves the pole and moving elbow easy to follow. |

## Replay and verification

I validated all 635 motions at [cbcbbfc](https://github.com/dixmcmillan/anatomy-rig/tree/cbcbbfc248e54551433a94e6c80cd26dc67d83d2) and rebuilt the selected GLBs with Blender 5.3.1. To repeat, run `npm ci --prefix viewer`, then `make build` and `make viewer-lib`. Use the [audit timeline](../../scripts/audit/scan.mjs) and [skin reader](../../scripts/audit/geometry.mjs) at every frame, midpoint and authored key, including endpoints. I included two extra squat samples at 0.925 and 2.075 for 2,542 samples across the ten clips. The historical push-up and existing hip-led squat are separate controls.

Read world-space Y up and Z forward after updating the animation mixer and world matrices. Use the origins of `pelvis`, `shin_R` (knee), `hindfoot_R` (ankle), `upper_arm_R` (shoulder) and `hand_R` (wrist). Measure the ankle-to-shoulder slope from horizontal and forefoot-to-ankle rotation from vertical in the YZ plane. Measure wall distance from the `sit_bones` group. Use the hand groups including digits for hand contact, and vertices led by right toe bones for toe gaps. For heel position take the rearmost right hindfoot vertex. Check skin against the floor and [viewer props](../../scripts/audit/equipment.mjs), including [triangle intersections](../../scripts/audit/solids.mjs) at the pole. These are sampled rig distances. They cannot establish pressure or effort.

For synchronized pairs, let the selected clip drive the clock. Map each interval linearly between the listed events and swap the two time columns for reverse entry. With a whole-clip percentage, hinge release lands at 2.33 in the squat, already rising. The floor press starts opposite 2.47 in the incline clip, still paused until 2.7. Check the middle of each hold at 3 / 2.075 and 1.9 / 2.5. At the exact release both captions should change together.

I used the existing [comparison API](../motion-comparisons.md#embedding-a-pair) in headless Chromium for 58 paused captures and 184 seek checks. The wrist dot is an annotation on the study stills. Both orders gave the same matched times and phase labels on forward and reverse seeks. For the two synchronized pairs I checked 5 ms to either side of both hold boundaries and sought within the loop ranges. I set the reach and mini squat times independently and used equal times for the step-ups. The wall, bench and pole labels changed pane letters on reversal. The boxes shared one toggle. The prop controls reported the expected hidden and visible states in both orders. Keep the equipment visible when opening a lesson that depends on it.

Before shipping, check the actual controls, shared links, phase loops and continuous playback at 1× on a 60 Hz display in both orders. Recheck the phone fit with captions, lines and equipment toggles. These stills and paused seeks cannot verify playback cadence or learner comprehension.
