# Core support repairs

The [core cue review](cue-timing-core.md#pose-follow-up) found gaps that the general contact screen missed. This pass for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221) compares 17 repairs and one unchanged control against [1b974f8](https://github.com/dixmcmillan/anatomy-rig/commit/1b974f8c59b798b1a5e09cfe5b85288e96525fa9). All changes to playback live in the motion files.

Distances are in **millimetres**. Positive means clear, negative means inside. Each pair uses the same time and camera, with props on and shadows and muscle colors off. On selected floor contacts the dot marks the lowest sampled skin point and the line marks the floor directly beneath it. The links open paused poses in the [local viewer](#reproduction).

## Thigh pad, restraint and bench

![Matched views of the folded arms, thigh pad and restraint, lower legs on the bench and half-kneeling row](core-supports.jpg)

**Roman Chair Side Bend** · [Start at 0 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=0&view=0_0.798528_2.498786_0_0.72_0) · [Pad and bar at 1.4 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=1.4&view=0.34_0.42_1.35_0.34_0.37_0) · [Arms at 1.4 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=1.4&view=-0.749851_0.936856_0.879668_-0.4_0.91_0.1) · [End of hold at 2 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=2&view=0.34_0.42_1.35_0.34_0.37_0)

The right thigh sat **57.46 above** the 342-high horizontal pad inside its footprint. The shorter distance to an edge was 36.76. The seat region started at 523. The left shin cut 38.25 into a sleeve and the right shin cut 16.65 into a post. Raising the flat bench alone would leave both intersections.

The existing 35° slant board on the bench puts the deck **0.72 from the right thigh**. Turning the 500-wide bar across the legs leaves **2.02 to the left distal shin** at the sleeve. At 0 s, 11 thigh vertices within 6 of the deck span 141. The restraint has a smaller contact area, with two shin vertices within 6 of the sleeve spanning 9.71. The right foot stays down. No sampled skin triangle crosses the bench, wedge, deck or any of the seven bar pieces. Staggering the forearms across the chest clears the face and reduces the bidirectional hand overlap count from 188–193 to zero. The right bend still holds from 1.4 to 2 s.

**Thoracic Twist Crunch** · [Right at 1.2 s](http://localhost:5173/?motion=thoracic-twist-crunch&t=1.2&view=-1.059901_0.493309_0.28_0_0.46_0.28) · [Left at 3.5 s](http://localhost:5173/?motion=thoracic-twist-crunch&t=3.5&view=-1.82_0.58_0.1_0_0.4_0)

The reported 29.24 gap was at the heels. The calves were farther away. Moving the bench 230 toward the knees, raising its top from 417 to 436 and increasing knee bend from 93° to 94.25° supports both ends of each lower leg throughout the curl.

| Skin over the finite bench top | Before | After |
| --- | ---: | ---: |
| Left calf | +41.99 | +0.79 |
| Right calf | +42.07 | +0.91 |
| Both heels | +29.24 | +0.90 |

At 0 s, each calf has three vertices within 6 of the pad and each heel has eight. Their nearest points are about 309 apart along the bench. The lower legs stay still. Protraction on the reaching side clears the elbow from the trunk as the arm crosses toward the opposite knee. Peak overlap count falls from 29 to zero. The head remains actively raised, 65.69–152.66 above the floor, through the alternating curl.

## Kneeling and floor support

**Half kneeling** · [Row at 2 s](http://localhost:5173/?motion=half-kneeling-anti-rotation-row&t=2&view=-1.235457_0.218169_-0.05_-0.18_0.185_-0.05) · [Band press at 3 s](http://localhost:5173/?motion=half-kneeling-band-press-hold&t=3&view=three_quarter) · [Dumbbell press at 2 s](http://localhost:5173/?motion=half-kneeling-single-arm-dumbbell-press&t=2&view=side_right) · [Ball twist press at 0.8 s](http://localhost:5173/?motion=half-kneeling-ball-twist-press&t=0.8&view=three_quarter) · [Side bend at 1.7 s](http://localhost:5173/?motion=half-kneeling-side-bend&t=1.7&view=front)

The mixed shin and foot pins placed the rear knee center at 35 with the nearest skin still at +18.85. The five clips now use the same fixed leg angles and floor grounding. Rear knee skin is at 0, rear toes at +1.27 and front sole at +0.06. Heel and toes of the front foot both come within 1.1 of the floor. Rear knee and front foot travel round to zero. The wall follows the 24 mm shift in the ball press to retain the [previous ball fit](../motion-audit/ball-hand-contacts/README.md).

![Matched views of forearm plank, loaded bird dog, alternating leg lifts and bent-knee fallout with floor markers](core-floor.jpg)

- **Kneeling Forearm Plank** · [Start at 0 s](http://localhost:5173/?motion=kneeling-forearm-plank&t=0&view=-1.690215_0.248117_0.09_0_0.195_0.09) · [Elbow at 0.7 s](http://localhost:5173/?motion=kneeling-forearm-plank&t=0.7&view=-0.749362_0.090417_-0.389707_-0.1_0.07_-0.41) · [Hold at 1.4 s](http://localhost:5173/?motion=kneeling-forearm-plank&t=1.4&view=-1.690215_0.248117_0.09_0_0.195_0.09). Right knee +4.81–14.07 → +1.39–1.75, left +3.66–12.36 → 0, elbows +1.77–7.53 → +0.92–1.46. The pelvis lowers 46 as the hips straighten, then holds through 4.4 s. The same near-floor skin patches move at most 2.43 at the knees and 0.62 at the elbows. Support includes the distal thigh near the knee. The feet intentionally stay up.
- **Loaded Bird Dog** · [Setup at 0 s](http://localhost:5173/?motion=loaded-bird-dog&t=0&view=1.635159_0.281387_0.26_0_0.23_0.26) · [Reach at 2.6 s](http://localhost:5173/?motion=loaded-bird-dog&t=2.6&view=three_quarter). Left knee −2.50 → +0.35 and foot −0.78 → +1.86 at setup and reset. A fingertip had masked a +16.09 palm gap, now +0.33. The left wrist stays put, the right knee stays at +1.52 and the left knee lifts 373 clear for the reach. The lowest actual dumbbell vertex clears the floor by 2.07.
- **Alternating Leg Lifts** · [Right up at 1.2 s](http://localhost:5173/?motion=alternating-leg-lifts&t=1.2&view=2.157176_0.417792_-0.13_0_0.35_-0.13) · [Left up at 3.5 s](http://localhost:5173/?motion=alternating-leg-lifts&t=3.5&view=2.157176_0.417792_-0.13_0_0.35_-0.13). Resting sole +25.36–34.84 → 0–1.89 and head +49.18–58.66 → 0–2.05. Both overhead hands retain clearance. Each working foot still rises about 490.
- **Bent-Knee Fallout** · [Opening at 1.041667 s](http://localhost:5173/?motion=bent-knee-fallout&t=1.041667&view=1.48391_0.256634_0.3_0_0.21_0.3) · [Full opening at 2 s](http://localhost:5173/?motion=bent-knee-fallout&t=2&view=0_1.46_0.45_0_0.2_0.35). At the former peak the left sole goes from +14.21 to +0.16 and the seat from +28.70 to +2.70. Six in-between poses let the knee move 154 sideways as the lower leg and ankle turn. Right forefoot travel falls from 31.50 to 0.68 and heel travel from 10.98 to 2.45. Among sole vertices that remain within 6 of the floor, maximum travel falls from 47.96 to 4.33.

## Supine support and equipment

The following four movements shared a +14.21 seat gap at setup. In the moving leg exercises a small adjustment to pelvic tilt allows for the changing contour of the thigh. The pelvis center can move about 9 vertically as the hip folds.

| Replay | Seat gap before → after | Check during movement |
| --- | --- | --- |
| [Supine March at 2 s](http://localhost:5173/?motion=supine-march&t=2&view=1.48391_0.256634_0.3_0_0.21_0.3) | Peak +14.49 → +4.19 | Left sole stays within 1.60 as the right foot rises 438. |
| [Double Knee Fold at 2 s](http://localhost:5173/?motion=double-knee-fold&t=2&view=-1.62317_0.33101_-0.05_0_0.28_-0.05) | Peak +15.44 → +4.16 | Both feet start at +1.60, then rise together to +298. |
| [Floor Press at 0 s](http://localhost:5173/?motion=single-arm-floor-press&t=0&view=-1.176285_0.217938_-0.31_-0.16_0.186_-0.31) and [2 s](http://localhost:5173/?motion=single-arm-floor-press&t=2&view=side_right) | +14.21 → +2.42 | Right elbow +52.50 → +0.71 at the floor. Four in-between poses reduce peak horizontal offset between the handle and elbow from 90.14 to 32.38. |
| [Pullover at 0 s](http://localhost:5173/?motion=single-arm-pullover-hold&t=0&view=-2.138417_0.357202_-0.1_0_0.29_-0.1) and [2 s](http://localhost:5173/?motion=single-arm-pullover-hold&t=2&view=-2.138417_0.357202_-0.1_0_0.29_-0.1) | +14.21 → +2.42 | Handle starts 0.04 from directly over the shoulder, previously 179.41. The overhead arc remains free. |

Both weighted supine clips keep the head at +0.08 and both soles at +0.19. The floor press starts with the handle 0.03 horizontally from the elbow and finishes the lift 0.04 from the shoulder. A local little-finger adjustment in all five dumbbell clips clears the heads and collars. Only the holding hand may wrap the handle.

![Matched views of floor press, the supporting diagonal in dead bug, a moving slider and the unchanged foot sweep](core-equipment.jpg)

**Stability Ball Dead Bug** · [Right arm away at 1.8 s](http://localhost:5173/?motion=stability-ball-dead-bug&t=1.8&view=1.31_0.64_-0.21_0_0.547_-0.215) · [Left arm away at 5.2 s](http://localhost:5173/?motion=stability-ball-dead-bug&t=5.2&view=-1.31_0.64_-0.21_0_0.547_-0.215). The opposite hand and knee stay on the 443-diameter sphere as the working pair releases. Nearest stationary hand vertices go from +9.83 left and +9.90 right to −0.17 on both sides. Left knee −5.36 → +0.05, right knee about +0.25 → +0.26. Checking the nearest point on the knee triangles gives −0.10 left and +0.26 right. The head rests at +0.26, previously +59.

**Slider Mountain Climbers** · [Right at 0.7 s](http://localhost:5173/?motion=slider-mountain-climbers&t=0.7&view=-0.771679_0.096417_-0.32_-0.122_0.076_-0.32) · [Left at 2.2 s](http://localhost:5173/?motion=slider-mountain-climbers&t=2.2&view=side_left). Measured only foot skin over each disc's 105 radius, relative to its 12-high top. Both former lows improve from −4.03 to −0.09. Across the loop, the deepest overlap drops from 4.03 to **1.99** and the largest gap from 2.61 to **2.01**. Each forefoot travels about 540 with its disc while the opposite disc stays put. Palm gaps fall from +16.10 to +0.34. The 25 original key times retain the right and left turns at 0.75 and 2.25 s.

**Mini-wipers control** · [Left at 1.2 s](http://localhost:5173/?motion=mini-wipers&t=1.2&view=top) · [Right at 3.5 s](http://localhost:5173/?motion=mini-wipers&t=3.5&view=top). Ankle midpoint excursion is 203.43 to each side and knee midpoint excursion is 23.55. The foot sweep, cues and source are unchanged. The two exports are byte-identical.

## Limits and review points

- No additional geometry was needed for the sampled fits. The Roman chair combines existing rigid pieces. Nearest surface distance does not measure pressure, restraint force or padding.
- Small residuals remain. Check the slider at [0.666667 s](http://localhost:5173/?motion=slider-mountain-climbers&t=0.666667&view=-0.771679_0.096417_-0.32_-0.122_0.076_-0.32) and [0.733333 s](http://localhost:5173/?motion=slider-mountain-climbers&t=0.733333&view=-0.771679_0.096417_-0.32_-0.122_0.076_-0.32) for the low and high points. The supine seat comes within 4.19 throughout. The half-kneeling ball still overlaps the wall by up to 13.78 during the [press at 1.2 s](http://localhost:5173/?motion=half-kneeling-ball-twist-press&t=1.2&view=three_quarter), previously 13.73. This represents compression visually. The shell does not deform. The head stays at least 31.27 clear.
- Skin regions use dominant bone influence. Floor measurements use the lowest vertex in the named region. The chair and bench use thigh, shin and hindfoot vertices separately, finite top faces and triangle clipping against the actual prop pieces. Overlap counts use the [two-sided ray test](../../scripts/audit/geometry.mjs). All results describe sampled poses, with no guarantee between samples.

## Reproduction

Set `REPAIRED` to the absolute path of the repaired checkout. Run these commands from each revision’s root to compare the same 18 clips with the [new compiled tests](../../scripts/audit/core-support.test.mjs) and both audit screens.

```sh
npm --prefix viewer ci
make validate build viewer-lib viewer-build test test-parity viewer-test
python3 -m unittest discover -s scripts/tests
node --test "$REPAIRED/scripts/audit/core-support.test.mjs"
set -- $(grep -Eo 'motion=[a-z0-9-]+' "$REPAIRED/docs/research/core-support-repairs.md" | cut -d= -f2 | sort -u)
node scripts/audit/run.mjs "$@"
node scripts/audit/support-intent.mjs "$@"
npm --prefix viewer run dev
```

Local verification used the repository's Blender 5.3.1 compiler in batches for all 635 clips, rebuilding changed clips and assembling the runtime manifest with the repository helpers. The commands above give the standard single-build path. The local toolchain used Node 24.21.0.

- The [sampling timeline](../../scripts/audit/scan.mjs) includes all keys, frames, half frames and the true endpoints. Across 18 clips, 5,040 samples before and 5,048 after. Maximum half-frame skin motion fell from 33.60 to 28.98. Endpoint mismatch stayed below 0.001. Both general scans reported zero flags. Uncertain support rose from 10 to 16 clips because the five half kneels and plank now use floor grounding in place of explicit pins. The targeted tests check those contacts directly. A second local run at quarter frames also passed all 17 cases across 9,493 samples. The text screen checked 12 contacts in five clips on each build.
- Headless Playwright Chromium played both sets of 18 loops at 1× with equipment through the wrap. Paused, then sought backwards to each key and midpoint, checking labels, cues and both muscle lists at 180 positions before and 200 after. All 99 original keys keep their times, labels, cues, highlights and views. The ten extra poses inherit their surrounding instruction. The cue timing screen reports no warnings for the 18 clips. The built viewer opened all 35 links paused on the intended clip, time and camera, checked via Copy link to its three-decimal precision. Playback comparisons and gallery captures were local checks.
- All 17 new cases fail on the baseline and pass after repair. Validation, rig verification including 224 prop checks, 54 Python tests, 130 compiled tests and 336 viewer tests passed. The two historical controls skipped by default passed separately on the affected `9dc46d3` sources. Solver parity across 635 clips peaked at 0.194 mm, 0.247° and 0.0072 corrective weight. Viewer build, library exports and package dry run passed with the existing Vite chunk-size warning.
