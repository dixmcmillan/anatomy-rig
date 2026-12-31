# Joint circles and controlled articular rotations

[Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Original review](cue-timing.md) · [635-clip audit](cue-timing-635.md) · [Physical review](#physical-review) · [Verification](#verification)

In the seated ankle circle, **Lift** used to appear just as the foot started to roll outward. The top of the circle at 5 s is the reversal. The cue now reads **Reverse out**. The shin lights up while the toes rise toward that point.

Reviewed all 24 clips in family 18 against [09113c0](https://github.com/dixmcmillan/anatomy-rig/tree/09113c01c87126c57de9eb95168d70788157025a). The original review marked 12 late and seven partly late, covering 130 starts and 14 highlight checks with unchanged phase data. The figure eight and standing shoulder circle previously rated fine needed shorter cues. Three revised shoulder clips needed a fresh look at pauses and rotation direction. All 24 loop.

![Before and after at the same six moments. The right knee lifts, the left foot rises, both shoulders shrug, the right arm turns in, the ankle reverses and the fist pauses by the hip.](cue-timing-joint-circles.jpg)

Times are seconds. Left and right belong to the figure. Angles come from the source. Distances in millimetres come from the compiled rig. Highlights mark the focus of each interval. The 34 regions cannot isolate the cuff, individual hip rotators, wrist extensors or every shoulder blade muscle.

## Shoulder sweeps and turns

| Replay | What changes at the key |
| --- | --- |
| [Prone on the ball, right side, 23](http://localhost:5173/?motion=prone-ball-shoulder-car&t=23&view=side_right) and [overhead, 14](http://localhost:5173/?motion=prone-ball-shoulder-car&t=14&view=top) | The right fist is still from **22.667 to 23.367**. No skin vertex moved between the start, 23 s and the end at 0.0001 mm precision. Give it an unlit *Pause* and start *Reach* at the wrap. Keep the earlier active pause at 11.033–11.633 before lifting back. Distinguish the two old *Open* instructions. From 6.8 to 9.767 the wrist sweeps 757 mm back. From 13.433 to 16.867 it travels 753 mm forward. The left arm keeps hugging the ball. |
| [Standing, right side, 5.6](http://localhost:5173/?motion=shoulder-car&t=5.6&view=side_right&compare=1) and [front, 13.9](http://localhost:5173/?motion=shoulder-car&t=13.9&view=front) | Shorten the cues and keep both still intervals, 0–1.5 and 13.5–14.3. Turn in at 5.3, reach behind at 10.1, return alongside at 12.3333, reverse at 14.3 and press down at 22.5. Keep *High turn*, *To your side*, *Press down* and *Peel open* as [rig test landmarks](../../scripts/verify_rig.py). The illustrated variation compares trunk position at 5.6. |
| [Bent arm, front, 4.7](http://localhost:5173/?motion=bent-arm-shoulder-car&t=4.7&view=front) and [seated pair, side, 6.2](http://localhost:5173/?motion=bilateral-shoulder-cars&t=6.2&view=side_right) | In both, cue the lift from 0. The bent elbow opens at 2.6. Turn the forearm over at 4, when the wrist is 234 mm above the elbow. By 5.4 it is 159 mm below. Reach back then and return at 6.6. Both seated wrists reach 1,523 mm at 3 and 9.4. Open at 3, sweep back at 4.6, reverse at 6.2 and lower in front at 9.4. Keep the continuous shoulder groups. |
| [Wall, three-quarter, 9.6](http://localhost:5173/?motion=wall-shoulder-cars&t=9.6&view=three_quarter) | The left palm stays within 1.3 mm of the wall. Keep the left serratus secondary throughout. Lift the right arm at 0. Turn inward at 3, sweep wide at 4.5 and reach back at 6. Return at 7.5. The hand passes the hip at 9 and immediately reaches back. Turn out from −50° to 30° at 13.5–15, then lower in front. |
| [Overhead, 1.5](http://localhost:5173/?motion=overhead-shoulder-axial-rotation&t=1.5&view=three_quarter) and [in extension, back, 1.55](http://localhost:5173/?motion=shoulder-axial-rotation-in-extension&t=1.55&view=back) | Both revised captions already give the correct direction. Only the colors change. At 1–2 the arm turns from 54° to −48° overhead and from 41° to −57° behind the trunk. Move the lat and chest emphasis to that interval and the inward return at 3–4. Restore the deltoid at 2 for the outward turn. The right elbow moves less than 0.001 mm between key poses. |

## Hips and support

| Replay | What to follow |
| --- | --- |
| [Standing, front, 0.55](http://localhost:5173/?motion=hip-car&t=0.55&view=front) | Start the right knee lift and thigh emphasis at 0. Keep the left stance hip lit throughout. Open at 1, turn in at 1.9 as the ankle rises 245 mm, then sweep back at 2.8. Reverse at 3.7 and lower the foot from 4.9. The knee stays on the figure’s right at 1, so omit the old instruction to cross the midline. |
| [Quadruped, 7.5](http://localhost:5173/?motion=quadruped-hip-cars&t=7.5&view=three_quarter) and [prone ball, back, 4.5](http://localhost:5173/?motion=prone-ball-hip-car&t=4.5&view=back) | In quadruped tuck at 0, open at 1.5, turn in at 3 and reach back at 4.5. Fold at 6 and reverse at 7.5. Reach back before sweeping wide at 9, circling forward at 10.5 and tucking at 12. Return at 13.5. On the ball the right knee starts at 144°, already deeply bent. Lift the heel, reach back at 1.3, open at 2.8, fold forward at 4.5 and return at 6.1. Both clips shift emphasis from the back of the hip to its side as the knee moves out. |
| [Side-lying, 1.1](http://localhost:5173/?motion=side-lying-hip-capsular-car&t=1.1&view=three_quarter), [supine, top, 1.7](http://localhost:5173/?motion=supine-hip-capsular-car&t=1.7&view=top) and [quadruped, back, 1](http://localhost:5173/?motion=quadruped-hip-capsular-cars&t=1&view=back) | The top **left** thigh turns inward first on the side. Its ankle rises from 369 to 574 mm, drops to 207 and recenters. The **right** foot swings out first on the back. Reverse at 1.7 and center at 4.7 in both. In quadruped the right heel swings out, in, out and back to center at one-second intervals. Emphasize the moving side only, lateral hip on the inward thigh turn and posterior hip on the outward turn. |

## Shoulder blades, neck and trunk

| Replay | What to follow |
| --- | --- |
| [Standing, back, 0.7](http://localhost:5173/?motion=standing-scapular-cars&t=0.7&view=back) and [on hands and knees, top, 5.5](http://localhost:5173/?motion=quadruped-scapular-cars&t=5.5&view=top) | The first shrug starts at 0. The right shoulder rises 52 mm standing and moves 34 mm toward the head in quadruped. Draw back, lower, spread and shrug at 1, 2, 3 and 4. Reverse directly into spreading at 5. Lower at 6, draw back at 7, shrug at 8 and settle at 9. Move the upper trapezius and serratus emphasis to those shrug and spread intervals. Both palms stay down in quadruped. |
| [Standing with ball, right side, 1.9](http://localhost:5173/?motion=standing-ball-scapular-cars&t=1.9&view=side_right) | Lift from 0, draw the ball 66 mm closer from 1.3, lower from 2.7 and reach from 4. Keep the deltoids lit. The upper trapezius leads the shrug and the serratus leads the final reach. Elbow flexion stays at 9°. |
| [Neck, front, 3.9](http://localhost:5173/?motion=cervical-car&t=3.9&view=front) | Nod first. Trace left from 1, tilt left and look up from 2.2, then cross from 38 mm left to 26 mm right at 3.4–4.6. Lower the chin on the right and return to center at 5.8. Move the side highlights with the tilt. Keep the first nod free of a primary highlight because there is no neck flexor zone. |
| [Standing trunk, front, 7.4](http://localhost:5173/?motion=standing-thoracic-cars&t=7.4&view=front) and [kneeling with ball, 4.8](http://localhost:5173/?motion=kneeling-ball-thoracic-cars&t=4.8&view=front) | Round from 0, turn left at 1, lift through 2–4, tilt right at 4 and round back to center at 5–7. Reverse from 32° of flexion at 7, mirror the path and uncurl at 13. Keep the erector emphasis through both lifts. The kneeling trunk starts rounded. Turn right at 0, tilt at 1.6 and lift at 3. The ball is already high at 4.8. Turn left then, curl at 6.4 and face forward at 7.8. |

## Elbows, wrists, knees and ankles

| Replay | What to follow |
| --- | --- |
| [Elbows, 3.75](http://localhost:5173/?motion=elbow-cars&t=3.75&view=three_quarter) and [wrists, front, 5.5](http://localhost:5173/?motion=wrist-cars&t=5.5&view=front) | Both palms turn forward at 0. Bend at 1.5 and turn away at 3 while the elbows stay at 126°. Highlight the triceps while straightening at 4.5 and 9. Reverse into the second curl at 6. Turn back at 7.5 and return thumbs forward at 10.5. The wrists flex at 0, 4 and 8. Sweep toward the thumbs at 1 and 7, toward the little fingers at 3 and 5. Drop flexor emphasis while lifting at 2, 6 and 9. |
| [Right knee, front, 4.4](http://localhost:5173/?motion=seated-knee-cars&t=4.4&view=front) | The first second turns the shin 19° inward with the knee at 90°. Straighten at 1, bend and turn out at 2, then draw the heel back from 3. The second reach starts at 4 with the shin turned 26° out. Keep the quadriceps primary to 6. Bend and turn inward at 6, then face the shin forward at 7. |
| [Ankle, front, 5.6](http://localhost:5173/?motion=seated-ankle-cars&t=5.6&view=front) and [figure eight, front, 4](http://localhost:5173/?motion=seated-ankle-figure-eights&t=4&view=front) | In the circle the sole turns in from 1, points from 2, turns out from 3 and lifts at 4. Reverse outward at 5, point at 6, turn in at 7, lift at 8 and center at 9. The upper shin stays still. Keep the figure eight’s two four-second loops and the calf and shin changes at 1, 3, 5 and 7. Both cross the same center with the ankle at −17° and zero inversion. |

## Physical review

For [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221). These observations are unchanged by the cue edits. No event exceeded the [scan limits](../../scripts/audit/scan.mjs). Start with the arm transition and the two floor poses. The other measurements give context for small gaps and intended ball compression.

| Replay | Compiled observation |
| --- | --- |
| [prone-ball-shoulder-car, 5.783, top](http://localhost:5173/?motion=prone-ball-shoulder-car&t=5.783&view=top) and [16.883, top](http://localhost:5173/?motion=prone-ball-shoulder-car&t=16.883&view=top) | Inspect the switch between two overhead angle combinations at 5.767–5.8 and back at 16.867–16.9. The largest upper-arm skin displacement in half a frame is 30.5 mm on both passes. The peak velocity change is 1,822 mm/s at 5.817. The right fist clears the floor by at least 9.4 mm. |
| [side-lying-hip-capsular-car, 4.7, three-quarter](http://localhost:5173/?motion=side-lying-hip-capsular-car&t=4.7&view=three_quarter) | Only the right upper arm and elbow region come within 1 mm of the floor. The trunk is 18.9 mm up, the right shin 13.3 mm and the seat about 56 mm. Check lower-body support through the turn. |
| [supine-hip-capsular-car, 1.7, right side](http://localhost:5173/?motion=supine-hip-capsular-car&t=1.7&view=side_right) | The back touches the floor. The bent left leg stays still with the foot 33.7–34.8 mm clear and the head about 58 mm up. Confirm whether to support the foot. Neither floor clip names a pinned support. |
| [hip-car, 6.267, front](http://localhost:5173/?motion=hip-car&t=6.267&view=front) | The right foot dips 2.37 mm below the floor near the wrap. The stance foot stays within 1 mm of the floor. |
| [kneeling-ball-thoracic-cars, 7.8, right side](http://localhost:5173/?motion=kneeling-ball-thoracic-cars&t=7.8&view=side_right), [prone-ball-hip-car, 0, right side](http://localhost:5173/?motion=prone-ball-hip-car&t=0&view=side_right) and [prone-ball-shoulder-car, 0, right side](http://localhost:5173/?motion=prone-ball-shoulder-car&t=0&view=side_right) | The largest shin gaps at intended supports are 5.7, 4.1 and 2.1 mm respectively. Peak trunk overlap with the spherical shell is 10.1, 15.4 and 16.6 mm. These may represent soft contact. At 0, 2.8 and 6.1 in the hip circle, the left and right hands clear the ball by 80 and 106 mm. Both are about 16 mm above the floor. Check the intended arm support. The [ball review](../motion-audit/ball-hand-contacts/README.md) covers the hugging hand. Both hands on the standing ball come within 1.7 mm of the shell. The scan covers the sphere and leaves some decorative geometry unclassified. |

## Review counts

Counts are warnings / distinct clips. The original 19 candidates all had unique text at the loop endpoint. Seven also had a moving setup. There were no moving hold warnings in this family.

| Screen | Family before | Family after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 0 | 0 | 11 / 10 | 11 / 10 |
| Moving setup | 7 / 7 | 0 | 50 / 50 | 43 / 43 |
| Lost loop text | 19 / 19 | 0 | 99 / 99 | 80 / 80 |
| Long cue | 139 / 22 | 0 | 708 / 141 | 569 / 119 |
| **Any** | **165 / 22** | **0** | **868 / 144** | **703 / 122** |

On this base 122 originals remain unchanged, 15 changed outside the phases and 483 have revised phases. All 15 additions remain. Of the old findings, 14 late and 34 partly late clips still share the original phases, covering 113 starts and 16 highlight checks. Add the two [revised cases](cue-timing-635.md#revised-phases) in families 19 and 21 for **50 candidates including 18 highlight checks**. The separate judgment on the prone shoulder pause is addressed here.

| Family | Timing candidates | With highlight checks | Warnings / clips |
| --- | ---: | ---: | ---: |
| 1–16 | 0 | 0 | 39 / 14 |
| 17. Nerve glides | 0 | 0 | 0 / 0 |
| 18. Joint circles | 0 | 0 | 0 / 0 |
| 19. PAILs, RAILs and lift-offs | 41 | 15 | 248 / 41 |
| 20. Band and self traction | 2 | 0 | 147 / 27 |
| 21. Pilates, yoga and ballet | 3 | 1 | 138 / 23 |
| 22. Tai chi and qigong | 1 | 0 | 88 / 8 |
| 23. Boxing and jumping | 3 | 2 | 43 / 9 |
| 24–25 | 0 | 0 | 0 / 0 |

## Verification

Repeat the [audit](cue-timing-635.md#repeat-the-audit) with `--ref 09113c0` and again on the edited tree, filtering for family 18. Run `python3 -m unittest scripts.tests.test_cue_timing_joint_circles` for the [five focused checks](../../scripts/tests/test_cue_timing_joint_circles.py). After building, run `npm --prefix viewer run dev -- --port 5173 --strictPort` to use the replay links.

- **Source.** Compared all 7,010 keys. Within the 291 family keys, 260 cues, 172 labels and 137 muscle lists changed. Nineteen clips changed highlights during playback. The opening text and effective highlights repeat at the end of every loop. All times, joints, cameras, props, contacts, descriptions, teaching and review fields match the base.
- **Exports.** Built the base rig with Blender 5.3.1. Reused verified matching sources and exports outside the family and rebuilt the four unrelated animations changed by the rebase. Recompiled all 24 before and after in batches of four. Both manifests matched source. SHA-256 and direct byte comparisons matched for all 635 animation files.
- **Playback.** Temporary headless Playwright checks used a local viewer bundle with software WebGL, reduced resolution and shadows off. Played all 24 through the wrap at 1× on `ca10e03` plus the edits. Checked labels, cues, muscle lists and all 34 shader states. The rebases preserved the family sources, animations and viewer code. Checked 1,116 seeks across keys, midpoints and endpoints in both directions, 534 single-frame steps and 184 phase loops near their boundaries. Learn stayed hidden on all 24 because none has teaching data.
- **Reading limits.** Playback can take longer than the clip on software WebGL. Some short keys pass between rendered frames. Exact seeks cover those separately. Of 184 playable captions, 62 reach four words per second and none lasts less than half a second. The reading screen counts only cue words. Check the one-second reversals with a learner.
- **Controls.** Checked the shoulder cutaway across all 24, the hip and ankle layers on their respective circles, and the wrist, hand and toe guides. Checked both alternate builds and the 5.6 s comparison on the standing shoulder circle. The comparison substitutes its own cue. Closing it restores the ordinary caption.
- **Geometry.** The before and after scans matched over 13,288 poses each, including traces, peaks and zero events. Maximum skin displacement at a loop seam was below 0.001 mm. The full rig and compiled checks ran on `045a05c` with these edits. Blender verified all 635 animations, 639 synced assets and prop clearances in 224 clips. Of 152 compiled tests, 150 passed and two historical controls needed older affected exports. After the floor-transition and nerve-glide rebases, verified the 39 changed sources against matching exports and checked both manifests, all animation bytes and asset sync again.
- **Checks.** All five focused tests failed on the originals and passed on the corrections. The app and library builds, 350 viewer tests, export checks and package dry run passed on `ebc6b8b` plus these edits, with the existing chunk size warning. On the final base, validation, 105 Python tests including 67 cue tests, 57 viewer checks and solver parity across 635 clips passed. Maximum differences were 0.194 mm, 0.253° and 0.0072 corrective weight.
