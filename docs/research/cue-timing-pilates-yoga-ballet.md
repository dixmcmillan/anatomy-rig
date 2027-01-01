# Pilates, yoga and ballet cue timing

[Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Original review](cue-timing.md#21-pilates-yoga-and-ballet) · [635-clip audit](cue-timing-635.md) · [Physical review](#physical-review) · [Verification](#verification)

In **Footwork**, the heels were already coming down when the viewer first said to lift them. Both calves now light up for the rise at 3.65 seconds. At 4.4 the cue changes to **Lower heels**. The calf emphasis continues through the controlled descent. The fronts of the shins take over at 4.92 as the forefeet lift.

Reviewed the 23 clips assigned to family 21 by [the audit](../../scripts/audit_cue_timing.py) against [a4e5639](https://github.com/dixmcmillan/anatomy-rig/tree/a4e56393522faac0891fb5cb8b76b0fd1619e585). The two partly late findings still applied to Relevé and Reverse Warrior. Footwork had changed since the first review and needed a fresh reading. All 23 had long cues. All loop.

![The same five moments before and after editing. The heel rise, heel descent and rise from plié now start on time. Reverse Warrior stays still and the seated spine finishes straightening.](cue-timing-pilates-yoga-ballet.jpg)

Times below are seconds. Left and right belong to the figure. Angles are authored values. Distances are measurements from the compiled animation. Colors mark a coaching focus. The rig groups muscles into 34 regions and cannot distinguish individual toe muscles or measure effort.

## Footwork and ballet

| Replay | What to watch |
| --- | --- |
| [Footwork, 1.6](http://localhost:5173/?motion=footwork-toe-articulation&t=1.6&view=0.55_0.1_0.78_0.2_0.055_0.1) · [4.1](http://localhost:5173/?motion=footwork-toe-articulation&t=4.1&view=side_left) · [4.67](http://localhost:5173/?motion=footwork-toe-articulation&t=4.67&view=side_left) | Dome and spread at 0. Lift the big toes at 1, switch to the smaller toes at 2.1 and settle at 3.2. Keep the foot muscles primary through those four actions. Heel roll goes 0° → 48° → 0° at 3.65, 4.4 and 4.92, then to −18° at 5.4. Lower the forefeet from 5.4 to 6.4. |
| [Demi-plié, 0.25](http://localhost:5173/?motion=demi-plie&t=0.25&view=front) · [Relevé, 0.97](http://localhost:5173/?motion=releve&t=0.97&view=front) | Both bends start at 0. Demi-plié reverses at 52° of knee flexion at 2, with both heels down. Relevé reverses at 34° at 0.8. Keep the thigh emphasis as the knees first straighten. Switch to calves and feet at 1.1 when both heels start up. The heels stay 54 mm high from 2.2 to 2.8, then lower together. |
| [Battement tendu, 2.3](http://localhost:5173/?motion=battement-tendu&t=2.3&view=front) | The pelvis shifts 19 mm left in the first 0.4 while the right foot brushes out. Point from 1.1, sustain the side reach from 2 to 2.6 and draw in. Lower the right heel as the feet close at 3.7–4.6. |
| [Rond de jambe, 3.9](http://localhost:5173/?motion=rond-de-jambe-a-terre&t=3.9&view=top) | The right ankle sweeps 793 mm back from 2 to 6.4. The foot passes through the side without a pause. Brush forward from 6.4 and close at 7.7. Both brushes keep the left stance hip and pointing right calf highlighted. |

## Pilates

| Replay | What to watch |
| --- | --- |
| [Spine stretch forward, 5.1](http://localhost:5173/?motion=pilates-spine-stretch-forward&t=5.1&view=side_right) | Nod, exhale into rounding at 0.75 and sustain the reach from 2.5 to 3. Inhale and roll up at 3. **Sit tall** at 4.75 is an action. By 5.5, thoracic and neck flexion drop from 14° and 12° to zero. The head moves 105 mm back and 19 mm up, then stays still until 6. Keep the spinal extensors highlighted and retain the setup warning triggered by 15° of shoulder motion. |
| [Hundred, 2.5](http://localhost:5173/?motion=pilates-hundred&t=2.5&view=side_right) · [Double leg stretch, 2](http://localhost:5173/?motion=pilates-double-leg-stretch&t=2&view=side_right) | One pump takes half a second. Hands move between 118 and 49 mm above the mat. Inhale for five pumps, exhale for five and restart on the inhale. In Double Leg Stretch, inhale as the legs straighten and arms reach overhead. Sustain from 1.75 to 2. Exhale into the arm circle at 2, gather from 3.5 and stay curled at 4–4.5. |
| [Single straight leg stretch, 1.125](http://localhost:5173/?motion=pilates-single-straight-leg-stretch&t=1.125&view=side_right) | Keep the curl and both legs long. The right calf starts between the hands. Release at 0.25 and 2.5. The legs pass at 1.125 and 3.375 with both hips at 47°. Gather left from 1.5, right from 3.75. The right-leg pause spans 4.25 through the wrap to 0.25. |
| [Single leg circle, 3](http://localhost:5173/?motion=pilates-single-leg-circle&t=3&view=top) · [Side kick, 1.5](http://localhost:5173/?motion=pilates-side-kick-front-and-back&t=1.5&view=top) | The right ankle crosses the midline, sweeps out at 1.5 and reverses outward at 3. Cross back from 4.5 with the left heel down. In the kick the top leg is the **left**. Its small pulse at 1.25–2 goes 71° → 65° → 75° in hip flexion. One cue covers both short beats. Switch to the back of the left hip and thigh for the sweep at 2. Return at 3.875. |
| [Roll-up, 0.85](http://localhost:5173/?motion=pilates-roll-up&t=0.85&view=side_right) | Lift the arms at 0. The nod and shoulder curl share one cue from 0.75. Roll to sitting at 1.75, reach at 3 and stay rounded from 3.625 to 4.125. Roll back, lower ribs at 5.5 and head at 6.5. The arms finish overhead from 7 to 7.75. |
| [Saw, 2.5](http://localhost:5173/?motion=pilates-saw&t=2.5&view=three_quarter) · [Mermaid, 3](http://localhost:5173/?motion=pilates-mermaid-side-bend&t=3&view=front) | Turn left at 0, right at 5.5. Reach the opposite hand toward the foot at 1 and 6.5. Keep the reach through each half-second pause. Roll up still turned at 3 and 8.5, then unwind at 4.5 and 10. In Mermaid the right arm arcs left over the supporting left hand. Sustain at 2.75–3.25. Shift the oblique emphasis to the right on rising. |
| [Swimming, 0.25](http://localhost:5173/?motion=pilates-swimming&t=0.25&view=three_quarter) | The right arm and left leg start high. The left wrist rises 122 mm as the right ankle rises 139 mm in the first half-second. Keep the shoulder and opposite hip highlights alternating every half-second, with two longer instructions across the eight exchanges. |

## Yoga

| Replay | What to watch |
| --- | --- |
| [Warrior I to III, 1.25](http://localhost:5173/?motion=warrior-i-to-warrior-iii&t=1.25&view=side_left) · [balance, 5.4](http://localhost:5173/?motion=warrior-i-to-warrior-iii&t=5.4&view=three_quarter) | The left heel is already 16 mm up at the old lift cue at 1.45833. Cue its rise with the shift from 0.75. The toes leave at 2.5. Reach forward and extend the left leg behind. The left foot clears the floor by 778 mm at 4.75–6 while the right foot stays planted. Step back at 6. Lower the left heel from toe contact at 8.25 as the chest rises. Carry the left calf as secondary into both rolls, leaving the right hip primary in balance. |
| [Reverse Warrior, 3.8](http://localhost:5173/?motion=warrior-ii-to-reverse-warrior&t=3.8&view=front) | The right arm arcs up from 1 to 3.1667. The left wrist has already dropped 606 mm by then. It stays at 639 mm until 4.5. Keep the right knee bent through the pause and open the arms from 4.5. |
| [Triangle, 3](http://localhost:5173/?motion=triangle-pose&t=3&view=front) | From 0.75 the pelvis shifts 102 mm left as the trunk tips right. Keep both legs long and the left arm high at 2.75–4.5. Rise from 4.5. |
| [Half split, 3.6](http://localhost:5173/?motion=low-lunge-to-half-split&t=3.6&view=side_right) · [Lunge twist, 3.5](http://localhost:5173/?motion=low-lunge-to-twist&t=3.5&view=top) | In the split the left knee stays down. Shift back at 0.75 and lift the right toes. The right knee opens from 104° to 8° and holds from 3 to 4.25. Bend it on return. In the twist the **left** foot leads. Open at 0.66667, turn left and reach the left arm back. Keep the pelvis forward at 3–4, unwind and lift both arms at 5.125. |
| [Chair to fold, 4](http://localhost:5173/?motion=chair-pose-to-forward-fold&t=4&view=side_right) | Lift the hips at 0.66667, lower the head at 2.33333 and stay folded from 3.5 to 4.5. Both knees retain 14° of flexion. The hands clear the floor by 33 mm. Bend the knees as the chest rises and sweep up at 5.66667. |
| [Child’s pose to cobra, 4.5](http://localhost:5173/?motion=childs-pose-to-cobra&t=4.5&view=side_right) | Glide at 0.75 and plant the palms at 2.33333. Lower the hips at 2.875. Lift the chest at 4.125 and sustain from 5.25 to 6.25 with elbows bent 89°. Lower the chest, press back at 7.375 and slide back at 8.625. Both hands stay within 1 mm of the floor. |
| [Downward dog to plank, 3](http://localhost:5173/?motion=downward-dog-to-plank&t=3&view=side_right) | Shift toward the wrists at 0.75. Heel clearance rises from 27 to 63 mm. Keep the legs long from 2.75 to 4, then press back. Lowering the heels leaves them clear of the floor. |

## Physical review

These observations predate the cue changes. None crossed the [scan thresholds](../../scripts/audit/scan.mjs). They are replay points for a movement review.

- **Toe separation.** In [footwork-toe-articulation, 2.1 to 3.2, close oblique](http://localhost:5173/?motion=footwork-toe-articulation&t=3.2&view=0.55_0.1_0.78_0.2_0.055_0.1), the lowest skin point assigned to the left big toe’s distal bone drops from 14.0 to 6.3 mm above the floor. The second toe rises from 6.8 to 14.3 mm, but the fifth changes only from 3.8 to 4.5 mm. Check whether the smaller toes separate clearly enough. Avoid promising big-toe contact. The lowest point on either foot stays 0.7–3.3 mm above the plane through the clip.
- **Foot travel.** In [footwork-toe-articulation, 4.4, left side](http://localhost:5173/?motion=footwork-toe-articulation&t=4.4&view=side_left), even the least mobile tracked point on each foot travels 11.8 mm horizontally from 3.7167 to 4.4. The heel skin rises from 2.2 mm at 3.65 to 66.8 mm at 4.4 and returns to 2.3 mm at 4.92. Inspect the pivot during the rise.
- **Hand speed.** In [pilates-double-leg-stretch, 3.542, top](http://localhost:5173/?motion=pilates-double-leg-stretch&t=3.542&view=top), the left middle fingertip travels 40.9 mm in half a frame as the hands gather. By 4 the nearest hand vertices are about 1 mm from the respective shin surfaces. In [pilates-saw, 10.021, top](http://localhost:5173/?motion=pilates-saw&t=10.021&view=top), the largest change in velocity is 1,365 mm/s at the right middle fingertip as the torso unwinds.

## Counts

Individual warnings / distinct clips. The five lost endings were the two brushes, Demi-plié, Relevé and Footwork.

| Screen | Family before | Family after | Library before | Library after |
| --- | ---: | ---: | ---: | ---: |
| Moving hold | 0 | 0 | 11 / 10 | 11 / 10 |
| Moving setup | 1 / 1 | 1 / 1 | 43 / 43 | 43 / 43 |
| Lost loop text | 5 / 5 | 0 | 80 / 80 | 75 / 75 |
| Long cue | 132 / 23 | 0 | 569 / 119 | 437 / 96 |
| **Any** | **138 / 23** | **1 / 1** | **703 / 122** | **566 / 100** |

## Verification

Repeat [the audit](cue-timing-635.md#repeat-the-audit) with the base and the edited tree. Filter the CSV on family 21. Run the [five focused tests](../../scripts/tests/test_cue_timing_pilates_yoga_ballet.py) with `python3 -m unittest scripts.tests.test_cue_timing_pilates_yoga_ballet`. After building, run `npm --prefix viewer run dev -- --port 5173 --strictPort` to open the replay links.

- **Scope.** Checked all 7,042 keys. On the 472 family keys, 472 cue strings, 85 labels and 20 muscle lists changed. Footwork, Relevé and Warrior I to III changed highlights during playback. Six other clips repeat the opening highlights at the endpoint. All times, joint values, contacts, descriptions, teaching data, cameras and other fields match the base.
- **Exports.** Rebuilt the base figure and all 23 family clips with Blender 5.3.1 in batches of up to four. Reused verified exports from an identical source tree at 7c63dd6. After rebasing, rebuilt the 11 changed inputs outside the family once for both sides of the comparison. The 23 family inputs and viewer code were unchanged by that rebase. Compared the two manifests against their respective sources. SHA-256 and direct byte comparisons matched across all 635 animations.
- **Pacing.** Of 118 playable caption intervals, 36 reach four cue words per second. The screen excludes labels. Two short Footwork cues last 0.45 and 0.48 seconds. The quarter-second pauses at either end of the straight-leg stretch form one half-second pause across the wrap. Check these at normal speed with a learner.
- **Playback.** A temporary local viewer bundle in headless Playwright played all 23 through the wrap at 1×. Checked labels, cues, muscle lists and 34 shader states over 3,029 frames, plus 1,842 forward and reverse seeks across keys, midpoints and endpoints, 898 single-frame steps and 118 phase loops near their boundaries. Software WebGL used reduced resolution with shadows off. Wall time can exceed clip time. Exact seeks cover keys that fall between rendered frames.
- **Controls.** Checked the shoulder cutaway on all 23 and switched sides and layers in Swimming and Reverse Warrior. None of these clips has teaching data, a dedicated guide or a comparison. Learn, guides and comparison controls stayed hidden. All 23 repeat the opening cue, label and effective highlights at the endpoint. There are no non-looping finish cues in this family.
- **Geometry.** The before and after scans matched across 7,719 poses, including the traces and peaks. Maximum displacement at a loop seam was below 0.001 mm. Blender reimported all 23 exports. Its Footwork check measured 19.8 mm of arch lift and 75.4 mm of ankle rise. These are bone measurements. The heel clearances above use the skin. The compiled foot contact test also passed.
- **Checks.** All five focused tests failed against the original family and passed on the corrections. Validation, 110 Python tests including 72 cue tests, 15 detector tests, both viewer builds, 350 viewer tests, export checks and the package dry run passed. Vite reported its existing chunk size warning. Solver parity passed on all 635 motions with maximum differences of 0.194 mm, 0.253° and 0.0072 corrective weight.
