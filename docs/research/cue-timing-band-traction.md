# Band and self traction cues

[Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [635-clip audit](cue-timing-635.md) · [Physical review](#physical-review) · [Verification](#verification)

**The wrist grip and the standing shoulder turn both start at 0 s.** The old cues arrived after the movement. In standing hip extension, the right thigh also starts moving back immediately. Its glute highlight now starts with that first movement. The other edits shorten instructions, name the direction of travel and put setup or release information where it can be read.

All 27 clips loop. Each last key repeats the first instruction and highlights. Scrubbing to the end now shows the instruction for the next pass. Setup details remain in the descriptions. Sides below belong to the figure. Angles are authored values. Distances are from compiled joints, skin or rendered equipment. Arrows illustrate direction. They cannot establish tension, joint separation or muscle activity.

![The original and revised instructions at the same six moments. The left fingers close before the wrist arrow appears. The chest stays turned and then returns. The right glute lights up on the initial reach. The ankle weight rises with its arrow still pointing down.](cue-timing-band-traction.jpg)

The [phase buttons](../../viewer/src/main.ts) combine consecutive keys with the same label. Each of the 126 intervals here keeps a separate jump target and loop. The viewer takes highlights from the current key or the clip default. Only the lunge, squat, standing shoulder turn and standing hip extension have highlights. An empty list makes no claim about actual effort. The [prop code](../../viewer/src/training-props.ts) uses the attachment and first pole to locate a tie. The words “return” and “release” do not turn off the arrow or reverse it.

## Hand and shoulder

| Replay | What changes during the interval |
| --- | --- |
| [Manual wrist, 0.85 s](http://localhost:5173/?motion=manual-wrist-self-distraction&t=0.85&view=three_quarter) | **0–1.4** Cup the right fist. Left grip increases from 12° to 32° and the left middle finger drops 76 mm. **1.4–2** Hold the grip, with identical poses. **2–3.3** Draw gently toward the knuckles. **3.3–4** Pause. **4–5** Ease the pull with the grasp intact. **5–6** Lift the left hand. The right wrist stays still. |
| [Standing shoulder, 2.75 s](http://localhost:5173/?motion=standing-banded-shoulder-distraction&t=2.75&view=front) and [return, 4.6 s](http://localhost:5173/?motion=standing-banded-shoulder-distraction&t=4.6&view=three_quarter) | **0–1.7** Turn right, away from the left anchor. **1.7–3.7** Stay turned at 28° while the left shoulder moves another 3° into extension. **3.7–5.5** Turn back to center. The elbow stays at 8°. Keep the left deltoid, upper trapezius and both obliques throughout. This band runs from the grip to the pole top without a separate arrow. |
| [Overhead, 2.4 s](http://localhost:5173/?motion=overhead-banded-shoulder-distraction&t=2.4&view=side_right) | **0–1.2** Left wrist loop, hand loose. **1.2–3** Sit back 117 mm as both knees bend from 17° to 42°. The wrist drops 102 mm even though the band points up and forward. **3–4** Pause. **4–6** Come forward. |
| [Inferior shoulder, 2.5 s](http://localhost:5173/?motion=inferior-shoulder-self-mobilization&t=2.5&view=front) | **0–1.5** The strap runs from under the left foot over the left shoulder. **1.5–3** The right wrist lowers 64 mm. **3–4** Relax the left shoulder. **4–6** Raise the right hand. The arrow still points down and the left forearm stays on its rest. |

The [manual arrow](../../viewer/src/traction-props.ts) uses the third, fourth, fifth and sixth keys by position. It starts at zero size at 2 s, stays along the right forearm, moves back from 4 s and disappears at 5 s. The grasp and the pull need separate steps. The wrist, overhead and seated shoulder clips keep their empty muscle lists.

## Left thigh cuff, left anchor

All eight begin by shifting **right** against the leftward pull, then ease left toward the anchor from **6.5 to 8 s**. The pelvis moves 38–48 mm right during the first 1.5 s. The main action runs from **1.5 to 3.5**, the pause to **4.5** and the return to **6.5**. The leftward arrow stays visible through all five intervals.

| Replay | Action and return |
| --- | --- |
| [Elevated foot, 2.5 s](http://localhost:5173/?motion=elevated-foot-lateral-hip-distraction&t=2.5&view=front) | Hinge toward the left thigh, then rise. The left foot stays on the 240 mm box. |
| [Half kneel, 2.5 s](http://localhost:5173/?motion=half-kneeling-lateral-hip-distraction&t=2.5&view=front) | Rock over the left foot, then back. Left ankle dorsiflexion goes from 5° to 22° and back with the right knee down. |
| [Kneeling turn, 3.5 s](http://localhost:5173/?motion=kneeling-active-rotation-lateral-hip-distraction&t=3.5&view=back) | Turn the left thigh inward 24°. The left ankle swings 156 mm out, then returns behind the knee. |
| [Wide foot, 3.5 s](http://localhost:5173/?motion=quadruped-internal-rotation-bias-lateral-hip-distraction&t=3.5&view=back) | Rock back 97 mm, then forward. The left ankle stays about 130 mm outside the knee. This is a held foot position, unlike the kneeling turn. |
| [Rock back, 3.5 s](http://localhost:5173/?motion=quadruped-rock-back-lateral-hip-distraction&t=3.5&view=back) | The pelvis travels 119 mm back and forward with both palms down. The left ankle stays directly behind the knee. |
| [Lunge, 2.5 s](http://localhost:5173/?motion=lunge-lateral-hip-distraction&t=2.5&view=three_quarter) | Lower the right knee, then rise through the left foot. The rear heel stays about 35 mm up. Keep left quadriceps and gluteus maximus on descent and ascent. |
| [Squat, 5.5 s](http://localhost:5173/?motion=squat-lateral-hip-distraction&t=5.5&view=three_quarter) | Both knees bend from 18° to 76° and return to 18°. Highlight both quadriceps and gluteus maximus on the way down and up. As in the lunge, the pause and lateral shifts have no highlights. |
| [Supported shift, 3.5 s](http://localhost:5173/?motion=supported-weight-shift-lateral-hip-distraction&t=3.5&view=front) | Shift another 109 mm right, then back toward center. Keep both heels down and the right fingertips on the box. The last 44 mm left is the release. |

## Other thigh cuff directions

The same five intervals apply. In particular, **return** and **release** can go opposite ways. Watch the tie and the cuff together.

| Replay | Entry, movement and release |
| --- | --- |
| [Rear anchor, 2.5 s](http://localhost:5173/?motion=elevated-foot-hip-flexion-posterior-pull&t=2.5&view=side_left) | Shift toward the box, fold over the raised left thigh and rise. Only then move back toward the tie. Left hip flexion goes 73°, 81°, 97°, 97°, 81°, 73°. |
| [High rear anchor, 2.5 s](http://localhost:5173/?motion=quadruped-rock-back-inferior-posterior-pull&t=2.5&view=side_left) | Shift forward 60 mm on hands and knees. Rock back 173 mm with the arrow pointing back and up. Come forward, then settle back toward the tie. |
| [Front anchor, kneeling, 2.5 s](http://localhost:5173/?motion=half-kneeling-hip-flexor-anterior-pull&t=2.5&view=side_right) | The cuff is on the trailing right thigh. Shift back 61 mm, glide forward 143 mm, pause and reverse those shifts. The left heel and right knee stay down. |
| [Front anchor, standing, 0.85 s](http://localhost:5173/?motion=standing-hip-extension-anterior-pull&t=0.85&view=three_quarter) | Keep both grips and left stance support. Right hip flexion falls from 15° to 5° before the longer reach to 14° extension. Highlight right gluteus maximus from 0 through the pause and controlled return. Drop it as the knee bends on release. Left gluteus medius stays secondary. The free foot clears the floor by at least 15 mm. |
| [Right anchor, 3.5 s](http://localhost:5173/?motion=posterior-hip-capsule-stretch-lateral-pull&t=3.5&view=back) | Center the right knee, then bring it toward the left shoulder against the outward pull. Right hip abduction goes from 13° to 2° to −16°. Return over the hip before reopening to the right. |
| [Low anchor beyond feet, 2.5 s](http://localhost:5173/?motion=supine-knee-to-chest-inferior-pull&t=2.5&view=side_right) | Lift the right knee over the hip, then draw it toward the chest. Hip flexion goes from 82° to 93° to 116°. The knee moves 170 mm toward the head during the draw. Reverse in two stages with the left foot down. |

## Ankle bands and weights

| Replay | Action, support and return |
| --- | --- |
| [Ankle rock, 2.75 s](http://localhost:5173/?motion=banded-ankle-dorsiflexion-mobilization&t=2.75&view=side_right) | At 1 s move the right shin forward while the ankle band points back. Dorsiflexion changes from 5° to 17°. Pause at 2.75 and rock back at 4.25, keeping the foot down. The exit precaution is now readable. The loop shows no step out. |
| [Seated knee, 4.75 s](http://localhost:5173/?motion=seated-knee-traction&t=4.75&view=side_right) | At 1 s let the right shin settle. The ankle moves back 117 mm. At 2.75 let the weight hang. At 4.25 ease the foot forward. Keep the instruction to support the leg before cuff removal. The left foot stays on the 160 mm step and the right foot clears the floor by at least 136 mm. |
| [Standing hip, 6.6 s](http://localhost:5173/?motion=supported-standing-hip-traction&t=6.6&view=side_right) | Both hands hold the posts. The left foot stays on the 210 mm step. Lower the right ankle 38 mm at 1.5, hang at 3.5, then bend the knee to lift at 5.5. Both weighted clips keep the gravity arrow down, even on the lift. |
| [Roller, 2.75 s](http://localhost:5173/?motion=foam-roller-banded-hip-traction&t=2.75&view=three_quarter) | Rest the right thigh on the fixed roller. From 1 to 2.75 press through the left foot and slide 51 mm toward the head. Rest with the right heel clear, then slide back at 4.25. |

In the five supine variations below the right shin cuff points toward the low pole beyond the foot. Slide **80 mm toward the head at 1.5 s**, rest at **3.5**, then slide back toward the tie at **5.5**. There are no muscle highlights for these holds or the weighted hangs.

- [Neutral, 2.5 s](http://localhost:5173/?motion=supine-banded-long-axis-hip-distraction&t=2.5&view=top) and [supported, 2.5 s](http://localhost:5173/?motion=supported-supine-hip-distraction&t=2.5&view=top) return directly to the start at 8 s. In neutral both heels slide. In the supported variation the left sole stays down and the left knee opens from 101° to 86°.
- [External rotation, 1.5 s](http://localhost:5173/?motion=supine-hip-distraction-external-rotation&t=1.5&view=top) and [internal rotation, 1.5 s](http://localhost:5173/?motion=supine-hip-distraction-internal-rotation&t=1.5&view=top) turn the right thigh out and in respectively by 18° **before** the slide. The right big toe moves 39 mm out or 38 mm in. Keep that turn through release and roll back to neutral from 7 to 8 s.
- [Slight abduction, 1.5 s](http://localhost:5173/?motion=supine-hip-distraction-slight-abduction&t=1.5&view=top) moves the right ankle 71 mm outward, then slides along the angled band. At 7 s bring the heel inward. The leg finishes slightly open at 11°.

## Physical review

The [compiled scan](../../scripts/audit/scan.mjs) sampled 9,981 poses at twice each clip's frame rate, 48 or 60 Hz. No events crossed the existing thresholds. The largest skin displacement at a loop seam was 0.000202 mm. The scan checks attachment against sampled vertices. It does not cover every band, roller or weight surface.

For 21 straight band segments from a cuff to a pole, checked the visible span at every frame. Excluding the first 50 mm around the cuff join, the smallest sampled skin clearance was 2.2 mm at the [right heel in external rotation, 8 s, side_right](http://localhost:5173/?motion=supine-hip-distraction-external-rotation&t=8&view=side_right). All thigh bands met the cuff perimeter.

Three observations for visual review on Mac follow. The poses, support pins and descriptions are unchanged. The measurements use sampled skin vertices, so small gaps may differ from the closest distance between surfaces.

| Clip and camera | What to inspect |
| --- | --- |
| [`supported-weight-shift-lateral-hip-distraction`, 3.5 s, front](http://localhost:5173/?motion=supported-weight-shift-lateral-hip-distraction&t=3.5&view=front) | The description and pin specify palm contact. Above the 1.13 m box, the lowest right index and middle finger vertices are −0.02 and +0.97 mm from the top. The lowest vertices assigned to the hand and palm bones are 16.09 and 19.36 mm above it. Those gaps vary by just 0.02 mm across the clip. Grouping all hand vertices together hides this distinction. The cue names the visible fingertips. |
| [`standing-banded-shoulder-distraction`, 1.7 s, top](http://localhost:5173/?motion=standing-banded-shoulder-distraction&t=1.7&view=top) and [3.7 s, top](http://localhost:5173/?motion=standing-banded-shoulder-distraction&t=3.7&view=top) | The description places the arm behind the shoulder. Projecting from the left shoulder along the horizontal chest heading, the elbow is 8.4 then 9.6 mm behind it. The wrist is 9.9 then 6.3 mm ahead and the grip center is 17.5 then 12.1 mm ahead. The heading follows upper thoracic rotation from the opening pose. Band length goes from 947 to 1,199 to 1,189 mm and back to 947 mm. The cue describes the chest turn. |
| [`foam-roller-banded-hip-traction`, 4.958 s, side_right](http://localhost:5173/?motion=foam-roller-banded-hip-traction&t=4.958&view=side_right) | On the return the closest sampled right thigh vertex briefly sits 2.75 mm above the 60 mm radius roller. It sits 0.31 mm inside the cylinder at 0 s and 0.27 mm inside at 2.75 s. Check whether this small change is visible during playback. |

The nearest sampled gap between the hands in the manual wrist clip drops from 20.25 mm at the start to 1.08 mm on grasp and 0.59 mm during the pull. It returns to 1.08 mm before the fingers lift. The right forearm stays within 0.3 mm of the pad. In the seated shoulder and knee clips the supported left forearm and right thigh stay within 0.6 mm of their rests.

## Verification

The [audit](../../scripts/audit_cue_timing.py) assigns exactly 27 clips to family 20. Run it with `--ref aa538b9`, then again on the edited tree, and filter the CSV by family. Cells count warnings / distinct clips. All 21 endpoint warnings concerned text that received no reading interval. The five moving setups were the standing shoulder turn, standing hip extension, both supine thigh rotations and the knee lift toward the chest. Each now names the action.

| Screen | Family before | Family after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 0 | 0 | 0 | 0 |
| Moving setup | 5 / 5 | 0 | 9 / 9 | 4 / 4 |
| Lost loop text | 21 / 21 | 0 | 34 / 34 | 13 / 13 |
| Long cue | 121 / 27 | 11 / 11 | 275 / 55 | 165 / 39 |
| **Any** | **147 / 27** | **11 / 11** | **318 / 59** | **182 / 43** |

**Follow-up** · [All eleven pause cues now fit their second](cue-timing.md#addendum-641-motions). The note below describes the earlier build.

**Remaining reading time.** Eleven one-second pauses at 3.5 s keep the original safety wording. These are the six other thigh cuff directions above and five left-anchor clips (elevated foot, half kneel, both quadruped variations and squat). The longest two, the cross-body stretch and squat, have nine words each. Pause to read them. The six stop instructions about worsening discomfort, numbness or tingling remain in both the descriptions and the two-second rest or hang cues.

- **Source.** All 635 IDs and 7,042 keys matched outside the three permitted fields. The 153 family keys include 152 changed cues, 66 changed labels and two changes to primary highlights in standing hip extension. No camera, timing, pose, equipment, description or teaching fields changed.
- **Exports.** Built the base rig with Blender 5.3.1. Compiled each of the 27 originals and edits in batches of at most four. Reused the other exports after matching the build inputs, source, base figure and hashes. Between `09113c0` and `aa538b9`, rechecked 88 updated exports and rebuilt 11 more outside this family for both sides of the comparison. All 635 final GLBs matched the originals by direct comparison and SHA-256.
- **Reproduction.** Run `python3 -m unittest scripts.tests.test_cue_timing_band_traction` for the [five focused tests](../../scripts/tests/test_cue_timing_band_traction.py). Each caught a failure on the original sources. For the replay links, build the assets and run `npm --prefix viewer run dev -- --port 5173 --strictPort`.
- **Playback.** Temporary headless Playwright checks used a local bundle of this viewer and software WebGL with reduced resolution and shadows off. Reviewed four poses per original. Played all 27 edits through a wrap at 1× in two runs (22 and five clips). Replayed the supported shift after clarifying fingertip contact. Checked the displayed label, cue, primary and secondary lists, all 34 shader values, prop controls and arrow directions. Checked 126 phase loops, 252 single-frame steps and 1,062 forward and reverse seeks including both endpoints. At frame-aligned seeks, 12 joint positions matched the independent GLB samples to 0.05 mm per coordinate after rounding. Software rendering took longer than the nominal 201.5 seconds.
- **Controls.** Learn stayed hidden throughout. No clip has teaching data. Only the ankle rock has a dedicated guide or comparison. Checked the knee path, steady ankle, start pose, fade, focus, band switch and individual prop switches. The guide replaces the ordinary arrow, follows the outside band tail and asks for the band and pole if either is hidden. Closing restores the original arrow. Compared floor and step at 2.75 and 4.25 in both seek directions. Closing the comparison restores the single cue on the next frame. The weight and shoulder arrows are ordinary props. No family clip has a separate support guide.
