# Arm length: the measurement, a prototype, and what fixing it would cost

**The arms are short by about 65 mm each: roughly 40 in the upper arm and 25 in the forearm. The hands are a normal size. A second, smaller problem sits on top: the shoulders are about 25 mm too high, because the neck is short.** Together they put the standing wrist 90 to 100 mm higher than on an average person of the figure's height.

Nothing here changes the shipped figure. The rig changes are two patch files in this folder: [arms only](arm-length-prototype.patch) and [arms plus shoulders](arms-and-shoulders-prototype.patch). No motion file is edited.

Sizes are in mm and angles in degrees. Left and right are the figure's. "Main" is commit `68ecd1b`. "Prototype" is the same commit with the arms-only patch applied. Sections 1 to 5 come from full builds of those two trees (652 clips each). [Section 6](#6-shoulders) adds the shoulders, with full builds of two more trees. See [Where the numbers come from](#where-the-numbers-come-from).

## The short version

| Question | Answer |
| --- | --- |
| Are the arms short? | Yes. Five independent measures agree on 57 to 79 per side. The prototype uses 65 |
| Is it only the arms? | No. The shoulders also sit about 25 high (20 to 27 on three measures that share no landmark). Longer arms do not fix that |
| Does the prototype build? | Yes. The base figure, all 652 clips and all five optional builds build and render |
| What does it cost? | Of 652 clips: 362 need nothing, 65 re-solve by themselves, 184 need a small adjustment and 41 need re-authoring. 136 of the 619 audit tests fail until that work is done |
| What do the shoulders add? | Done with the arms: 29 more clips (254 instead of 225) and 43 more failing tests. Done later as a second pass: about 148 clips reopened, 125 of them for the second time. See [Shoulders](#6-shoulders) |
| Recommended | Arms plus shoulders in one rig change, once the owner has accepted the look of the longer neck. Then fix 254 clips in three batches |

## Decisions for the owner

1. **Lengthen the arms?** Recommended: yes, by 65 (40 upper arm, 25 forearm), as prototyped.
2. **65 or 80?** The earlier suggestion was 80 (50 and 30). 65 matches what the arm itself is missing. 80 also hides the high shoulders by making the arms a little long. Recommended: 65. See [Why 65 and not 80](#why-65-and-not-80).
3. **Lower the shoulders too?** Recommended: yes, by 25, in the same rig change as the arms. It is measured, prototyped and costed in [Shoulders](#6-shoulders). It changes the neck and the trunk, so the owner should judge the [close view](09-shoulders-neck.jpg) first. If the longer neck is not wanted, choose arms only and do not plan a later shoulder pass.
4. **Or leave the arms alone?** That costs nothing now. See [The alternative: leave the arms alone](#the-alternative-leave-the-arms-alone).

## 1. The measurement

The figure was measured in Blender, on the skeleton and on the skin, standing, with the arms vertical, with the arms out, sitting and with the elbow bent. It is compared with the ANSUR II public body survey of 4,082 men and 1,986 women. "At 1750" is the survey's straight-line prediction for a person of the figure's height, with the spread of real people around it. Ratios are each measure divided by stature.

| Measure | Figure | Figure ratio | Men at 1750 | Men ratio | Women at 1750 | Women ratio | Figure minus survey |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Stature | 1750 | 1.000 | 1750 | 1.000 | 1750 | 1.000 | |
| Crotch height | 848 | 0.485 | 842 ± 24 | 0.482 | 854 ± 24 | 0.480 | −6 to +6, normal |
| Knee joint height (survey: tibial height) | 474 | 0.271 | 466 ± 14 | 0.267 | 478 ± 13 | 0.269 | −4 to +8, normal |
| Sitting height | 920 | 0.526 | 916 ± 22 | 0.523 | 904 ± 21 | 0.526 | +4 to +16, normal |
| Top of breastbone height | 1460 | 0.834 | 1433 ± 12 | 0.819 | 1436 ± 11 | 0.816 | **+24 to +27** |
| Shoulder (acromion) height | 1462 | 0.835 | 1435 ± 16 | 0.820 | 1442 ± 14 | 0.820 | **+20 to +27** |
| Upper arm, shoulder point to under the bent elbow | 314 | 0.179 | 362 ± 10 | 0.207 | 361 ± 10 | 0.205 | **−47 to −48** |
| Forearm, elbow to wrist | 236 | 0.135 | 267 ± 11 | 0.153 | 261 ± 11 | 0.148 | **−25 to −31** |
| Back of elbow to fingertip | 463 | 0.264 | 479 ± 14 | 0.273 | 473 ± 15 | 0.270 | −11 to −16 |
| Hand length | 188 | 0.107 | 193 ± 7 | 0.110 | 193 ± 8 | 0.111 | −5, normal |
| Hand breadth | 85 | 0.049 | 88 ± 4 | 0.050 | 82 ± 3 | 0.048 | normal |
| Arm span | 1676 | 0.958 | 1808 ± 48 | 1.033 | 1789 ± 48 | 1.020 | **−113 to −132** (57 to 66 per side) |
| Shoulder point down to the wrist, arm vertical | 525 | 0.300 | 591 ± 19 | 0.338 | 586 ± 18 | 0.332 | **−61 to −66** |
| Shoulder point down to the fingertip, arm vertical | 712 | 0.407 | 784 ± 22 | 0.448 | 779 ± 22 | 0.443 | **−67 to −72** |
| Wrist height, standing, arm vertical | 937 | 0.535 | 844 ± 22 | 0.483 | 856 ± 20 | 0.488 | **+81 to +93** |
| Wrist height, standing, rest pose | 944 | 0.539 | 844 ± 22 | 0.483 | 856 ± 20 | 0.488 | **+88 to +100** |
| Fingertip height, standing, rest pose | 756 | 0.432 | 652 ± 24 | 0.372 | 663 ± 23 | 0.376 | **+93 to +104** |

In the rest pose the arm hangs 9.5° out from the body, which lifts the wrist 6.5 compared with an arm hanging straight down.

Women of 1750 are at the tall end of the survey (about 1.9 standard deviations above the women's average of 1628), so their column leans on the ratio more than on measured people of that height. Men and women agree closely on every arm measure once height is taken out, so the choice of column does not change the finding.

### What is off, and by how much

| Part | Finding | Confidence |
| --- | --- | --- |
| Upper arm | Short by about 40 (30 to 48) | High. The shoulder-to-elbow measure says 48, which is more than four spreads short. The span and the shoulder-to-wrist drop say the whole arm is short by 57 to 66, which leaves about 40 for the upper arm |
| Forearm | Short by about 25 (25 to 31) | High. More than two spreads short against both sexes |
| Hand | Normal length and breadth | High |
| Shoulder girdle | About 25 high (20 to 27) | Medium here, firmer after the cross-checks in [Shoulders](#6-shoulders). The top of the breastbone is a clean landmark on this mesh and is 24 to 27 high. The acromion is estimated from the shoulder outline on a smooth surface and could be 10 out either way |
| Neck and head | Short by about 27 | Medium. Stature minus breastbone height is 290 against 317 (men) and 314 (women). This is the other side of the high shoulders |
| Legs, pelvis, sitting height, feet | Normal | High |
| Armpit height | 1296 against 1324 and 1341 | Low. The armpit is hard to locate on this mesh. Not used |

**So the real problem is two problems.** About two thirds of the high wrist is arm length (65 of roughly 95). About 25 is the shoulders sitting high. Lengthening the arms by 65 brings the arm itself to average. It leaves the wrist about 16 to 28 high, and that remainder is the shoulders.

The cause is visible in the rig notes. `docs/rig-architecture.md` and `scripts/prepare_mpfb_source.py` show that the body source was prepared with the upper arm, forearm and neck each shortened on purpose. The hands landed in a normal range. The arm segments and the neck went too far.

Sitting adds a third, smaller effect. In a compiled sitting clip the figure sits about 30 higher than a person does (sitting height 946 against 916 and 904), because its seat does not flatten against the floor. That is why a flat palm still does not reach the floor beside the hips on the prototype.

An earlier note on this figure, in [the seated 90/90 position study](../seated-90-90-position/README.md#arm-length), estimated 7 to 10 cm per side. That range came from the standing wrist height, which also counts the shoulders. This page separates the two.

## 2. The prototype

The prototype lengthens each upper arm by 40 and each forearm by 25. Hands, bone names, movement ranges and muscle zones are untouched.

| Measure | Main | Prototype | Men at 1750 | Women at 1750 |
| --- | ---: | ---: | ---: | ---: |
| Upper arm, joint to joint | 238 | 278 | | |
| Forearm, joint to joint | 236 | 261 | 267 ± 11 | 261 ± 11 |
| Upper arm, shoulder point to under the bent elbow | 314 | 352 | 362 ± 10 | 361 ± 10 |
| Back of elbow to fingertip | 463 | 482 | 479 ± 14 | 473 ± 15 |
| Arm span | 1676 | 1806 | 1808 ± 48 | 1789 ± 48 |
| Wrist height, standing, rest pose | 944 | 880 | 844 ± 22 | 856 ± 20 |
| Wrist height, standing, arm vertical | 937 | 872 | 844 ± 22 | 856 ± 20 |
| Fingertip height, standing, rest pose | 756 | 692 | 652 ± 24 | 663 ± 23 |
| Fingertip reach overhead | 2107 | 2171 | | |
| Sitting upright, wrist above the seat | 114 | 50 | 10 ± 34 | 10 ± 33 |
| Sitting tall with legs straight, flat hand above the floor | 106 | 42 | | |
| Seated 90/90, flat hands above the floor | 68 and 80 | 7 and 18 | | |

### What the patch changes

[`arm-length-prototype.patch`](arm-length-prototype.patch) touches three files (sha256 `90592cd421f10c3f472a7add2d7b7b77491086b46494bb1641513c40949f2277`).

| File | Change |
| --- | --- |
| `schemas/rig-schema.json` | Moves the arm, hand and finger bones of both sides. The elbow moves 40 along the upper arm and the wrist a further 25 along the forearm. Only coordinates change |
| `scripts/build_rig.py` | Adds 34 lines that slide the arm skin along the upper arm and forearm to follow the moved joints. The hand moves as one piece. With the shipped schema this code does nothing and the base figure comes out byte-identical to main |
| `viewer/src/viewer.ts` | Moves the two constants that place the elbow and wrist joint bands |

To try it: `git apply docs/motion-audit/arm-length/arm-length-prototype.patch && make build`.

The skin is stretched in the build instead of being regenerated from the MPFB2 targets, for a practical reason. Today's MPFB2 data no longer reproduces the committed body source exactly: the hands come out up to 6.6 different. Regenerating would change the hands as a side effect.

### What was checked on the prototype

| Check | Main | Prototype |
| --- | --- | --- |
| `python3 scripts/validate.py` | Passes | Passes |
| Python unit tests (141) | Pass | Pass |
| Base figure build | Builds | Builds. The muscle mask texture is byte-identical to main |
| All 652 clips compile | Yes | Yes |
| Viewer library build | Passes | Passes |
| Solver parity, Blender against the TypeScript solver, 652 clips | Passes (0.19 max) | Passes (0.21 max) |
| `scripts/verify_rig.py` | All 19 checks pass | Stops at its first failure: the push-up forearm tilts 16.2° against a 14° limit. The 9 checks after it did not run |
| Audit tests (`node --test scripts/audit/*.test.mjs`) | 616 pass, 0 fail, 3 skipped | 480 pass, 136 fail, 3 skipped |

**Optional builds.** Fuller figure, female frame, softer torso, fuller waist and fuller legs all load and render on the prototype ([sheet](07-optional-builds.jpg)). The committed whole-body builds are accepted as they are, because the surface layout is unchanged. Regenerating them on the longer arm (`scripts/prepare_figure_builds.mjs` ran cleanly) changes the upper arm skin by up to 2.5 (fuller), 4.8 (female) and 2.1 (softer torso), and everything else by 1.0 or less. They should be regenerated when the change is applied, but nothing breaks if they are not. `scripts/check_figure_builds.mjs --coverage --check` was not run.

**Open PR #462** ("shape the hands, feet, neck and front of the pelvis") was not used. The patch conflicts with it in `scripts/build_rig.py`: both replace the same loop in `build_figure_mesh`. There is also an ordering trap beyond the text conflict. That PR aims its hand sculpt at finger joints read from the schema, while working on the unstretched source surface. After this patch moves those joints, the sculpt would aim about 64 away from the hands. Whichever lands second has to sculpt first and stretch last, or read the source joint positions. The schema and viewer changes do not conflict.

**Not checked:** the anatomy cutaways that are fitted to the original surface, and the training kit sleeve cuffs in `viewer/src/appearance.ts`, which are placed at fixed heights on the arm. The shoulder corrective shapes use a fixed radius, so their reach along the upper arm shifts slightly.

### Why 65 and not 80

| | +65 (40 and 25), prototyped | +80 (50 and 30), computed from the measurements |
| --- | --- | --- |
| Wrist height, arm vertical | 872. Still 16 to 28 high | 857. On the average |
| Arm span | 1806. On the men's average, 17 over the women's | 1836. 28 to 47 over, about one spread long for women |
| Shoulder point to wrist | 589 against 591 and 586 | 604. 13 to 18 long |
| Upper arm | 352 against 362 and 361 | 362 |
| Forearm | 261 against 267 and 261 | 266 |

Both are inside the normal range. 65 makes the arm itself average and leaves the shoulder error visible as a slightly high wrist. 80 puts the wrist on the average by making the whole arm a little long, which shows up in span and overhead reach. If the shoulders are ever lowered, an 80 arm would then be too long.

## 3. The cost across the library

Both builds were sampled at 25 evenly spaced times per clip plus every keyframe time. At each sample the skin of both hands and forearms was measured against the floor, every piece of equipment and the rest of the body. A contact is a hand or forearm within 8 of the floor or equipment, or within 3 of the body, at two or more samples on main. It "moves" when the gap changes by more than the stated amount, or, for a hand on the body, when the hand slides that far along the skin.

The per-clip results are in [`clips.csv`](clips.csv): one row per clip with its group, the measured change and a deep link query.

### How many contacts move

| Hand or forearm contact with | Clips that have it | Moves more than 5 | Moves more than 20 |
| --- | ---: | ---: | ---: |
| Floor | 138 | 34 | 17 |
| Equipment (props, apparatus, walls, held weights) | 214 | 18 | 3 |
| Own body | 71 | 59 | 52 |
| **Any** | **378** | **109** | **70** |

Equipment fares well because held bars, bells and handles follow the hand. Hands resting on the body fare worst: almost every one moves.

The floor row understates the damage. Many floor clips place the figure by its lowest point, so a hand or elbow that now reaches lower still touches the floor and lifts the rest of the body instead. **66 clips have the whole body shifted by more than 5, and 23 by more than 20.** 56 of the 66 are placed that way. A forearm plank rises 41 and leaves its toes in the air. A high plank rises 64.

### Pinned hands against hands authored in joint angles

| | Clips | Result on the prototype |
| --- | ---: | --- |
| Hand or forearm contact held by a pin (`floor_pins`, `surface_pins`, `self_pins`, or the hands-and-feet ground mode) | 113 | 100 hold within 5. By what the pinned hand touches: 40 of 40 hold on the floor, 49 of 50 on equipment and 15 of 27 on the body |
| Hand or forearm contact authored in joint angles | 299 | 98 move more than 5 and 62 move more than 20 |

A pinned hand that holds is not always a finished clip. The solver absorbs the extra length by bending the elbow. **100 clips bend an elbow more than 5° further than on main, 88 more than 10° and 66 more than 20°.** In 12 clips an arm that was straight on main is now bent by more than 8°, and in 11 of those by 35 to 50°. The push-up is the clearest case: the hands stay put, and the top of the rep is no longer a straight arm.

### New clipping

| Measure | Main | Prototype |
| --- | ---: | ---: |
| Arm or hand inside the trunk or legs by more than 10 (`scripts/audit/arm-depth.mjs --distal-trunk`) | 0 clips | 24 clips |
| The same, by more than 20 | 0 clips | 14 clips, deepest 47 |
| Hand or forearm contact that sinks more than 5 deeper (this comparison) | | 50 clips: 20 into the floor, 30 into the body |
| Scan: hand inside a foot, shin, trunk or head (`body`) | 6 clips | 19 clips |
| Scan: part below the floor (`floor`) | 8 clips | 32 clips |
| Scan: skin more than 12 inside a box, bench, block or wall (`box`) | 0 clips | 27 clips |
| Scan: equipment below the floor (`equipmentFloor`) | 0 clips | 3 clips. A deadlift bar starts 63 under the floor |
| Scan: pole, dowel or bar shaft (`shaft`) | 1 clip | 4 clips. One clears, four are new |

### New hovering

| Measure | Main | Prototype |
| --- | ---: | ---: |
| Hand or forearm contact that ends up more than 8 away (this comparison) | | 33 clips: 4 off the floor, 9 off equipment, 21 off the body. A clip can count twice |
| Balance scan: pelvis, ribs or head hanging above the floor (`rest`) | 53 clips | 82 clips. 30 new, 1 cleared |
| Balance scan: centre of mass outside its supports (`balance`) | 16 clips | 38 clips. 22 new |
| Balance scan: sinking into a support (`sink`) | 0 clips | 3 clips |
| Scan: suspension strap slack or overstretched (`strap`) | 0 clips | 3 clips |
| Scan: foot off its slider (`attachment`) | 0 clips | 1 clip |

### Audit and balance scan, whole result

The contact scan (`scripts/audit/run.mjs`) goes from **24 flagged clips to 96**. There are 75 new clip and class pairs, in 75 clips, and one clears. Classes that do not change: `hover` 5, `support` 1, `palm` 0, `slide` 2, `jump` 3, `velocity` 5, `seam` 0, `surface` 1, `grip` 0, `axial` 0, `barTravel` 0, `ball` 0.

The balance scan (`scripts/audit/drift.mjs`), in clips with at least one event of each kind:

| Kind | Main | Prototype | New | Cleared |
| --- | ---: | ---: | ---: | ---: |
| `rest` | 53 | 82 | 30 | 1 |
| `balance` | 16 | 38 | 22 | 0 |
| `skate` | 57 | 62 | 9 | 4 |
| `pop` | 19 | 22 | 4 | 1 |
| `sink` | 0 | 3 | 3 | 0 |
| `gearPop` | 1 | 2 | 1 | 0 |
| `slip` | 16 | 15 | 0 | 1 |
| `gap` | 5 | 4 | 0 | 1 |
| `span` | 1 | 1 | 0 | 0 |

The audit tests go from 0 failing to **136 failing, in 48 of the 67 test files, naming 103 clips**. They are listed in [`failing-tests.csv`](failing-tests.csv). The largest groups are hands resting on the body (24), floor and core support (9), suspension straps (8) and side-lying floor contact (7). These were reported, not fixed.

### Grouped by the kind of fix

Each clip is placed once, by its worst finding.

| Group | Clips | What it means |
| --- | ---: | --- |
| **Nothing to do** | **362** | 260 have no hand or forearm contact. 102 have one that stays within 5, with no new finding from any scan or test |
| **Re-solves on rebuild** | **65** | A pinned hand holds within 5 and nothing else changes. The elbow bends a little more |
| **Small elbow or shoulder adjustment** | **184** | See the four kinds below |
| **Re-authoring** | **41** | 33 have a hand contact that moves more than 20 while the arm is moving through it, such as crawls, get-ups and taps. 8 have a pinned hand whose contact still ends up more than 20 out |

The 184 small adjustments, by kind:

| Kind | Clips | Typical fix |
| --- | ---: | --- |
| A resting hand or forearm moves more than 5 while the arm is still | 67 | One new arm pose, repeated across the keyframes |
| A lower hand, forearm or elbow lifts the whole body | 43 | Raise the shoulder or bend the elbow a few degrees so the body rests again |
| A pinned hand holds, but a straight arm now bends | 12 | Raise the body at that keyframe so the arm is straight again |
| No contact moves, but a scan or test now objects | 62 | Read each one. Some clear when the others are fixed, some need a limit updated |

The counts are a floor for the first and last groups and a fair estimate for the middle two. A clip with no measured change can still look different, because every arm is longer in every frame. Only contacts and the repo's own checks were counted.

### The worst 15

Ordered by size and by how visible the fault is. Add each query to the viewer address, for example `http://localhost:5173/?motion=push-up&t=0&view=three_quarter`.

| # | Clip | What happens on the prototype | Group | Query |
| ---: | --- | --- | --- | --- |
| 1 | `downward-dog-to-plank` | Both hands are 64 under the floor through the whole transition | Re-author | `?motion=downward-dog-to-plank&t=2.167&view=side_right` |
| 2 | `forward-bear-crawl` | The walking hands are 64 under the floor | Re-author | `?motion=forward-bear-crawl&t=2.083&view=side_right` |
| 3 | `backward-crab-walk` | The same, 65 | Re-author | `?motion=backward-crab-walk&t=2.75&view=side_right` |
| 4 | `turkish-get-up` | The support hand is 63 under the floor | Re-author | `?motion=turkish-get-up&t=7.833&view=side_right` |
| 5 | `floor-get-up` | The support hand is 63 under the floor | Re-author | `?motion=floor-get-up&t=4.2&view=side_right` |
| 6 | `tripod-get-up` | The support hand is 64 under the floor | Re-author | `?motion=tripod-get-up&t=0.292&view=side_right` |
| 7 | `high-plank-shoulder-taps` | The body rises 64, the toes leave the floor and the tapping hand stops 30 short of the shoulder | Re-author | `?motion=high-plank-shoulder-taps&t=1.5&view=three_quarter` |
| 8 | `slider-mountain-climbers` | The palms stay pinned, the body rises 62 and the feet leave their sliders by 65 | Adjust | `?motion=slider-mountain-climbers&t=0.5&view=three_quarter` |
| 9 | `conventional-barbell-deadlift` | The bar starts 63 under the floor. The floor-to-waist kettlebell lift does the same | Adjust | `?motion=conventional-barbell-deadlift&t=0&view=side_right` |
| 10 | `straight-leg-l-sit` | The hands are 62 inside the blocks | Adjust | `?motion=straight-leg-l-sit&t=0&view=three_quarter` |
| 11 | `pilates-single-straight-leg-stretch` | A hand is 47 inside the shin | Re-author | `?motion=pilates-single-straight-leg-stretch&t=0&view=three_quarter` |
| 12 | `seated-banded-ankle-dorsiflexion` | The resting hand is 44 inside the thigh. Two sibling clips match | Adjust | `?motion=seated-banded-ankle-dorsiflexion&t=1.625&view=three_quarter` |
| 13 | `side-lying-lateral-leg-raise` | The hand on the hip sinks 42. Ten other clips fail the same hand-on-hip test | Re-author | `?motion=side-lying-lateral-leg-raise&t=1.52&view=three_quarter` |
| 14 | `hollow-ankle-taps` | The reaching hand goes 32 into the shin and fails two tests | Re-author | `?motion=hollow-ankle-taps&t=1.983&view=three_quarter` |
| 15 | `push-up` | The hands hold, but the elbows are bent 43° at the top instead of straight. Eleven other clips do the same | Adjust | `?motion=push-up&t=0&view=three_quarter` |

## 4. Before and after

Main is on the left and the prototype on the right, with the same camera. Each sheet has a phone-width version.

**Standing.** The orange band is the average wrist height (844 to 856) and the blue band the average fingertip height (652 to 663).

![Standing front and side, arms overhead and arms out](01-standing.jpg)

Phone width: [01-standing-phone.jpg](01-standing-phone.jpg)

**Sitting.** Sitting tall with straight legs, and the seated 90/90 base seat, with the arms hanging and with flat palms.

![Sitting tall and the seated 90/90 base seat](02-seated.jpg)

Phone width: [02-seated-phone.jpg](02-seated-phone.jpg)

The flat palm does not reach the floor beside the hips in either build: 106 short on main, 42 on the prototype. In the 90/90 seat the palms come within 7 and 18.

**Floor.** The push-up re-solves because its hands are pinned. The high plank is authored in joint angles, so it pivots on its hands.

![Push-up top and bottom, and the high plank](03-floor.jpg)

Phone width: [03-floor-phone.jpg](03-floor-phone.jpg)

**Hanging and loads.**

![Pull-up hang, hands on hips, barbell at the thighs, dumbbells at the sides, press overhead](04-hang-and-loads.jpg)

Phone width: [04-hang-and-loads-phone.jpg](04-hang-and-loads-phone.jpg)

**Fuller figure.**

![Fuller figure: hands on hips, barbell, press overhead](05-fuller-figure.jpg)

![Fuller figure: push-up bottom](06-fuller-figure-floor.jpg)

Phone width: [05-fuller-figure-phone.jpg](05-fuller-figure-phone.jpg), [06-fuller-figure-floor-phone.jpg](06-fuller-figure-floor-phone.jpg)

**All five optional builds.**

![Fuller figure, female frame, softer torso, fuller waist and fuller legs](07-optional-builds.jpg)

Phone width: [07-optional-builds-phone.jpg](07-optional-builds-phone.jpg)

## 5. Recommended plan

**Apply the 65 change, rebuild, and fix 225 clips in three batches.**

| Step | Size | What |
| --- | --- | --- |
| 0. Decide | One decision | Arms only, or arms and shoulders together. Doing the shoulders later reopens about 148 clips. With the shoulders included, the batches below grow from 225 clips to 254. See [Shoulders](#6-shoulders) |
| 1. Rig | One PR | Apply the patch. Settle the order with PR #462. Regenerate the three whole-body builds. Update the push-up limit in `scripts/verify_rig.py` and run its remaining 9 checks. Check the anatomy cutaways and the sleeve cuffs. Update the numbers in `docs/rig-architecture.md` |
| 2. Batch one | 53 clips | The 41 re-authoring clips and the 12 where a straight arm now bends. Where a hand is meant to stay on the floor or on a prop, pin it instead of retuning the angles |
| 3. Batch two | 110 clips | The 67 resting hands and the 43 lifted bodies. Mostly one arm pose per clip |
| 4. Batch three | 62 clips | Clips that only a scan or a test objects to. Rerun the scans first. Many should clear after batches one and two |
| 5. Close | One pass | All 136 failing audit tests green, the contact scan back to about 24 flagged clips, the balance scan back to its current counts |

Two things make the work smaller than the counts suggest. Pins do the job: 100 of the 113 pinned contacts held with no edit, so every clip converted to a pin in batch one stops being a cost the next time a proportion changes. And many clips share a pose: the 11 clips with a hand resting on the hip, the supine clips with arms by the sides and the seated clips with a hand on the thigh can each be fixed as a family.

This is a whole-body proportion change, so the repo's rule applies: the owner picks from rendered options before it is applied across clips or merged. The sheets above are those options for the arm.

### The alternative: leave the arms alone

It costs nothing and no clip changes. What stays:

- The standing wrist sits 90 to 100 high and the span is 113 to 132 short. It reads as short arms in the standing sheets, most clearly from the front.
- A flat palm stays 106 from the floor when sitting tall, so seated clips keep needing blocks, a lean or fingertip support, as the [seated 90/90 study](../seated-90-90-position/README.md) found.
- Every clip authored from here on is tuned to the short arm, so the cost of changing later grows with the library. At 652 clips it is 225.

A smaller change was not measured. Contacts are judged at 5 here, so a change of 30 would be expected to move most of the same clips while leaving the arm short.

## 6. Shoulders

**The shoulders sit about 25 too high, with a range of 20 to 27. The cause is a short neck over a rib cage that sits high on the pelvis. It is not a high collarbone, not the legs and not the head. Lowering them with the arms costs 29 more clips than the arms alone. Lowering them later as a second pass would reopen about 148 clips.**

This section uses two more full builds of commit `68ecd1b`: "arms plus shoulders" (the [combined patch](arms-and-shoulders-prototype.patch)) and "shoulders alone" (the shoulder half of that patch without the longer arms, built only to estimate a later second pass). "Arms only" is the prototype from section 2.

### How high, and how sure

Section 1 rated the shoulder finding medium, because the shoulder point is estimated on a smooth surface. Most of these cross-checks do not use that point, and the second column says which do. "Arms-only figure" means the measure was taken on the prototype with average-length arms, so that the short arms do not get counted as high shoulders.

| Measure | Uses the shoulder point | Figure | Men at 1750 | Women at 1750 | Figure minus survey |
| --- | --- | ---: | ---: | ---: | --- |
| Top of the breastbone, standing | No | 1460 | 1433 ± 12 | 1436 ± 11 | **+24 to +27** |
| Wrist height for a person of this height and this arm span (arms-only figure) | No | 872 | 845 ± 19 | 852 ± 16 | **+20 to +27** |
| Shoulder point, standing | Yes | 1462 | 1435 ± 16 | 1442 ± 14 | **+20 to +27** |
| Top of the head down to the breastbone | No | 290 | 317 ± 12 | 314 ± 11 | **−24 to −27** |
| Breastbone down to the crotch | No | 612 | 591 ± 24 | 582 ± 22 | **+21 to +30** |
| Under the bent elbow, standing (arms-only figure) | No | 1109 | 1073 ± 17 | 1081 ± 15 | +28 to +36. About 10 of it is the upper arm still being slightly short |
| Elbow rest height, sitting (arms-only figure) | No | 279 | 245 ± 28 | 238 ± 26 | +34 to +41. About 10 is the upper arm and 4 to 16 is sitting height |
| Breastbone above the seat, sitting | No | 630 | 599 ± 21 | 590 ± 19 | +31 to +40. 4 to 16 of it is sitting height |
| Shoulder point minus breastbone | Yes | +2 | +2 ± 14 | +6 ± 13 | 0 to −4, normal |
| Crotch height | No | 848 | 842 ± 24 | 854 ± 24 | −6 to +6, normal |
| Sitting height | No | 920 | 916 ± 22 | 904 ± 21 | +4 to +16, normal |
| Armpit height | No | 1296 or 1335, by method | 1324 ± 15 | 1341 ± 14 | Does not settle it. See below |

The wrist row needs a word. The survey was asked a question with no shoulder in it: for people of this stature and this arm span, how high is the wrist? The answer is 845 for men and 852 for women. The arms-only figure has that span and its wrist hangs at 872.

**Answer: 25 high, range 20 to 27.** Three measures that share no landmark (the breastbone, the shoulder point and the wrist for a given span) each give 20 to 27. The two elbow measures give 16 to 26 once the slightly short upper arm and the sitting height are taken out. Nothing supports lowering by more than 27. Lowering by less than 20 would leave both the breastbone and the wrist above average.

The breastbone is 2.3 spreads above the men's average and 2.2 above the women's. About one real person in 80 is built like that. The figure is meant to be average, and the short arms make the high shoulders more visible.

**Confidence: high that the shoulders are too high by about 20 or more, medium on the exact figure.** One measure disagrees and is reported here for that reason. The armpit of main sits at 1296 or 1335 depending on how the fold is located on the mesh, and the survey says 1324 and 1341. So the armpit is between 45 low and 11 high, and does not show high shoulders. After lowering, the armpit is at 1308, which is 16 to 33 low. The figure is deeper from shoulder top to armpit than the survey's people (127 against 111 and 101), which means either a thick shoulder cap or an armpit fold that a smooth mesh places lower than a tape measure does. It does not affect where the hands end up, which is what the clips depend on.

### The cause

| Candidate | Verdict | Evidence |
| --- | --- | --- |
| Short neck | **Yes** | Head top to breastbone is 24 to 27 short. Part of it is deliberate: see the test below |
| Rib cage high on the pelvis (long trunk) | **Yes, the same 25 seen from below** | Breastbone to crotch is 21 to 30 long, while the crotch and the sitting height are normal. The seat-to-head total is right. The breastbone sits too high inside it |
| High collarbone, shrugged shoulders | No | The shoulder point is 2 above the breastbone. The survey says 2 and 6 |
| Legs or pelvis | No | Crotch, knee and sitting height are all normal |
| Head | No | The head is 156 wide and 203 long against 154 and 199 (men), 149 and 195 (women). The breastbone sits at 1460 on the source body with its own head too, so replacing the head did not raise the shoulders |
| Skeleton placed high inside a normal skin | No | The shoulder joint in the schema (1411) is within 6 of where the source body's own joint sits (1405). Skin and skeleton are high together |

**How much is deliberate.** `scripts/prepare_mpfb_source.py` shortens the neck with the MPFB2 target `neck/measure-neck-height-decr` at 0.40. The body source was regenerated with that one setting changed, at the same stature:

| Body source | Top of breastbone | Shoulder top |
| --- | ---: | ---: |
| As shipped (0.40) | 1460 | as shipped |
| Neck shortening halved (0.20) | 4 lower | 5 lower |
| No neck shortening | 9 lower (1451) | 10 lower |
| No neck shortening, and all muscle set to average | 9 lower | 10 lower |

So **about 10 of the 25 is the neck shortening that was applied on purpose, and about 15 is how the source body is proportioned before any of this project's adjustments.** Removing the setting is not enough by itself, and regenerating the source also changes the hands (section 2), so the prototype does not do it that way.

One detail matters for the look. The mannequin head is 219 from chin to top. The source body's own head was 232. The chin therefore already sits 13 higher than it did on the source, and the visible neck (chin to breastbone) is 71 on main against 58 on the source body. After lowering the shoulders it is 93. The survey has no chin height, so there is no number to hold that against. It has to be judged by eye in the close view below.

### Can the shoulders be lowered without touching the neck or the trunk?

No. Stature is fixed at 1750 and the legs, pelvis and head are the right size. The only places 25 can come from are the trunk below the shoulders and the neck above them. Any honest version shortens one and lengthens the other.

The prototype does the plainest version of that:

| Part | What happens |
| --- | --- |
| Shoulder girdle and arms | Collarbones, shoulder blades, shoulder joints and both arms move down 25 as one block. The arm keeps the 65 from section 2 |
| Trunk | Shortens evenly by 25 between the lowest lumbar joint (987) and the shoulder joint, which is 5.9% of that length. The waist stays put. The chest moves down by up to 25 |
| Neck | Lengthens between the top of the breastbone and the base of the skull. The neck base moves down 19 |
| Pelvis, legs | Unchanged |
| Head | Unchanged except the underside of the chin, which is inside the stretched zone and moves down 2 |

| Joint height | Main | Arms plus shoulders |
| --- | ---: | ---: |
| Base of the skull (`neck_upper`) | 1535 | 1535 |
| Base of the neck (`neck_lower`) | 1478 | 1459 |
| Shoulder joint | 1411 | 1386 |
| Upper thoracic | 1370 | 1347 |
| Lower thoracic | 1155 | 1145 |
| Upper lumbar | 1058 | 1054 |
| Lower lumbar | 987 | 987 |

This is a straight vertical squeeze of the trunk skin and a stretch of the neck skin, done in the build. It is enough to measure and to cost. A production version would want the rib cage moved as a shape and not squeezed, which means new MPFB2 torso and neck targets in `scripts/prepare_mpfb_source.py`, with the hand difference from section 2 dealt with first. The cost counts below depend on where the joints end up, not on how the skin gets there, so they should carry over.

### The figure after the change

| Measure | Main | Arms only | Arms plus shoulders | Men at 1750 | Women at 1750 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Top of the breastbone | 1460 | 1460 | 1436 | 1433 ± 12 | 1436 ± 11 |
| Shoulder point | 1462 | 1461 | 1437 | 1435 ± 16 | 1442 ± 14 |
| Head top to breastbone | 290 | 290 | 314 | 317 ± 12 | 314 ± 11 |
| Breastbone to crotch | 612 | 612 | 588 | 591 ± 24 | 582 ± 22 |
| Wrist height, standing, arm vertical | 937 | 872 | 847 | 844 ± 22 | 856 ± 20 |
| Wrist height, standing, rest pose | 944 | 880 | 855 | 844 ± 22 | 856 ± 20 |
| Fingertip height, standing, rest pose | 756 | 692 | 667 | 652 ± 24 | 663 ± 23 |
| Under the bent elbow, standing | 1148 | 1109 | 1084 | 1073 ± 17 | 1081 ± 15 |
| Arm span | 1676 | 1806 | 1806 | 1808 ± 48 | 1789 ± 48 |
| Sitting upright, wrist above the seat | 114 | 50 | 25 | 10 ± 34 | 10 ± 33 |
| Sitting tall with legs straight, flat hand above the floor | 106 | 42 | 17 | | |
| Seated 90/90, flat hands above the floor | 68 and 80 | 7 and 18 | on the floor | | |
| Fingertip reach overhead | 2107 | 2171 | 2146 | | |
| Chin to breastbone | 71 | 71 | 93 | | |
| Armpit (fold apex) | 1335 | 1330 | 1308 | 1324 ± 15 | 1341 ± 14 |

With both changes every standing height lands on the survey average. The flat palm beside the hips comes within 17 of the floor, and in the seated 90/90 base seat the palms reach it.

Two things get worse. Overhead reach drops 25 from the arms-only figure. The survey's seated overhead reach is 1422 for men and 1406 for women, and the figure gives 1277, 1341 and 1316, so all three are short. Most of that gap is how little the shoulder girdle rises in the scratch pose used here, not limb length, but lowering the shoulders does move the number the wrong way. And the armpit ends up low, as described above.

### Checks on the new builds

| Check | Main | Arms only | Arms plus shoulders | Shoulders alone |
| --- | --- | --- | --- | --- |
| `python3 scripts/validate.py` | Passes | Passes | Passes | Passes |
| Python unit tests (141) | Pass | Pass | Pass | Pass |
| Base figure build | Builds | Builds | Builds | Builds |
| The patched build script with the shipped schema | | Byte-identical to main | Byte-identical to main | |
| All 652 clips compile | Yes | Yes | Yes | Yes |
| Viewer library build | Passes | Passes | Passes | Passes |
| Solver parity, 652 clips | Passes (0.19 max) | Passes (0.21 max) | Passes (0.21 max) | Passes (0.19 max) |
| `scripts/verify_rig.py` | All 19 checks pass | 10 pass, then the push-up forearm tilts 16.2° against a 14° limit | 10 pass, then the same check at 16.4° | 12 pass, then `90-90-hip-pails-rails` is 23.5 under the floor against an 8 limit |
| Audit tests (619) | 616 pass, 0 fail, 3 skipped | 480 pass, 136 fail | 437 pass, 179 fail | 490 pass, 126 fail |
| Five optional builds load and render | Yes | Yes | Yes ([sheet](12-shoulders-optional-builds.jpg)) | Not rendered |

`scripts/verify_rig.py` stops at its first failure, so the checks after it did not run on any of the three changed builds.

### The cost, three ways

Counted exactly as in section 3: the same sampling comparison against main, the same scans, the same tests, and each clip placed once by its worst finding. All columns are full builds of all 652 clips at `68ecd1b`.

| | Main | Arms only | Arms plus shoulders |
| --- | ---: | ---: | ---: |
| **Nothing to do** | 652 | **362** | **336** |
| **Re-solves on rebuild** | | **65** | **62** |
| **Small elbow or shoulder adjustment** | | **184** | **214** |
| of which a resting hand or forearm moves more than 5 | | 67 | 69 |
| of which a lower hand or elbow lifts the whole body | | 43 | 44 |
| of which a pinned hand holds but a straight arm bends | | 12 | 12 |
| of which only a scan or a test objects | | 62 | 89 |
| **Re-authoring** | | **41** | **40** |
| **Clips left needing work** | **0** | **225** | **254** |
| Audit tests failing, of 619 | 0 | 136 | 179 |
| Test files with a failure, of 67 | 0 | 48 | 54 |
| Clips named by a failing test | 0 | 103 | 132 |
| Contact scan, flagged clips | 24 | 96 | 104 |
| Scan `floor` | 8 | 32 | 32 |
| Scan `body` | 6 | 19 | 23 |
| Scan `box` | 0 | 27 | 29 |
| Scan `equipmentFloor` | 0 | 3 | 3 |
| Scan `shaft` | 1 | 4 | 5 |
| Scan `strap` | 0 | 3 | 4 |
| Scan `attachment`, `axial`, `ball` | 0, 0, 0 | 1, 0, 0 | 1, 1, 1 |
| Scan `velocity` | 5 | 5 | 6 |
| Balance scan `rest` | 53 | 82 | 81 |
| Balance scan `balance` | 16 | 38 | 39 |
| Balance scan `skate` | 57 | 62 | 60 |
| Balance scan `pop` | 19 | 22 | 23 |
| Balance scan `sink`, `gearPop`, `slip`, `gap`, `span` | 0, 1, 16, 5, 1 | 3, 2, 15, 4, 1 | 3, 2, 15, 4, 1 |
| Arm or hand inside the trunk or legs by more than 10 | 0 | 24 | 33 |
| The same, by more than 20 | 0 | 14 | 18 |
| The same, deepest | 8 | 47 | 60 |
| Clips whose hand or forearm contact moves more than 5, of 378 | | 109 | 110 |
| The same, more than 20 | | 70 | 70 |
| Pinned contacts that hold within 5, of 113 clips | | 100 | 99 |
| Clips that bend an elbow more than 5° further | | 100 | 97 |
| The same, more than 20° | | 66 | 77 |
| Clips that lose a straight arm | | 12 | 12 |
| Clips with the whole body shifted more than 5 | | 66 | 72 |
| The same, more than 20 | | 23 | 24 |
| Largest whole-body shift | | 65 | 89 |

Scan classes not listed (`hover`, `support`, `slide`, `jump`, `surface`) do not change in any column.

Per clip: [`clips-three-options.csv`](clips-three-options.csv) has one row per clip with its group under each option. Per test: [`failing-tests-three-options.csv`](failing-tests-three-options.csv) lists the 183 tests that fail under at least one option.

### What the shoulders add now

**29 more clips need work: 254 instead of 225.** 30 clips join the list and 1 leaves it. All 30 are small adjustments, and none is re-authoring.

- 28 of the 30 are clips whose hands do not move. A scan or a test objects to the trunk instead, in 25 of them a test. Nine bridges now rest their upper back 5 to 11 off the floor. Four floor presses and flies leave a gap of about 4 under the seat or trunk. Two racked squats fail their rack clearance test by 3 and 8. The seated press sits 5 off its bench and the incline press fails its head support check.
- The other 224 clips are the same clips as with the arms alone. Their hands had to be re-placed anyway. They are re-placed to a different spot, not a second time.
- They do not get easier. In 40 of the 112 clips where a hand contact moves, it ends up more than 10 further out than with the arms alone. In 2 it ends up closer. The high plank rises 70 instead of 64. The push-up elbow bends 57° instead of 55°. The deepest arm-through-body case goes from 47 to 60.
- **43 more audit tests fail: 179 instead of 136.** 44 are new and 1 clears. The new ones are mostly trunk support: `bridge-top` 10, `pushing-support` 5, `self-contact` 3.

There is also work outside the clips that the arms alone do not need:

- The spine and shoulder cutaways (`viewer/src/spine-atlas.json`, `viewer/src/shoulder-atlas.json` and the fixed heights in `viewer/src/shoulder.ts`) are fitted to the current skeleton. The shoulder one would have to move down 25 and the spine one would have to shorten with the trunk. **Not checked on the prototype.**
- The neck band constant in `viewer/src/viewer.ts` moves (included in the patch).
- The three whole-body optional builds are stored as differences from the current surface. They load and render on the new figure ([sheet](12-shoulders-optional-builds.jpg)). They were not regenerated on it, and `scripts/check_figure_builds.mjs` was not run.
- It is a whole-body proportion change. Every clip looks slightly different, including the 336 with nothing measured. The repo's rule asks the owner to pick from rendered options first. The sheets below are those options.

### What the shoulders would add later

To estimate a second pass, the shoulder change was built alone against today's library, which is tuned to today's figure in the way the library would be tuned to the arms-only figure after an arm pass.

| Shoulders alone, against main | Clips |
| --- | ---: |
| Nothing to do | 412 |
| Re-solves on rebuild | 92 |
| Small adjustment | 132 (45 resting hands, 8 lifted bodies, 4 straight arms that bend, 75 where only a scan or a test objects) |
| Re-authoring | 16 |
| **Clips needing work** | **148** |
| of which the arm pass also had to fix | 125 |
| of which are new to the shoulder pass | 23 |
| Audit tests failing | 126, in 42 files, naming 99 clips. 86 of them are tests the arm change also fails |
| Contact scan, flagged clips | 62 (40 clips newly flagged) |
| Clips whose hand or forearm contact moves more than 5 | 61, and 39 by more than 20 |
| Arm or hand inside the trunk or legs by more than 10 | 20 clips, 5 by more than 20 |

A second measure agrees on the hand contacts. Going from the arms-only build to the arms-plus-shoulders build on the untouched library moves a hand contact by more than 5 in 63 clips and by more than 20 in 38.

**So the two routes compare like this.**

| Route | Clip fixes | Rounds of test repair |
| --- | ---: | --- |
| Arms and shoulders together | 254 | One, 179 tests |
| Arms now, shoulders later | 225, then about 148 more. 373 in total | Two, 136 tests and then about 126 |
| Arms only, shoulders never | 225 | One, 136 tests |

Doing the shoulders with the arms costs 29 clips. Doing them later costs about 148, and 125 of those are clips that were just fixed. The later number is an estimate. It would be lower if the arm pass converts many resting hands to pins, because pinned hands re-solve (92 clips did here). Pins would not help the 75 clips that only a scan or a test objects to, or the 16 re-authoring clips, so it would stay well above 29.

### Before and after, three across

Main, arms only, arms plus shoulders, with the same camera in each row. All sheets come from the builds named above at `68ecd1b`.

**Standing.** The orange band is the average wrist height (844 to 856) and the blue band the average fingertip height (652 to 663).

![Standing front and side, arms overhead and arms out, three across](08-shoulders-standing.jpg)

Phone width: [08-shoulders-standing-phone.jpg](08-shoulders-standing-phone.jpg)

**Neck and shoulders, close.** The purple band is the average height of the shoulder point and the top of the breastbone (1433 to 1442). This is the sheet to judge the look by. The neck is 22 longer and the shoulders slope more, because the skin at the side of the neck drops 9 where the top of the shoulder drops 25.

![Neck and shoulders from the front, the side, three-quarter and the back, three across](09-shoulders-neck.jpg)

**Sitting.** Flat palms beside the hips.

![Sitting tall and the seated 90/90 base seat, three across](10-shoulders-seated.jpg)

Phone width: [10-shoulders-seated-phone.jpg](10-shoulders-seated-phone.jpg)

**Floor.** The push-up hands are pinned, so the elbows take up the extra length. The high plank is authored in joint angles, so it pivots on its hands and the toes lift.

![Push-up top and high plank, three across](11-shoulders-floor.jpg)

Phone width: [11-shoulders-floor-phone.jpg](11-shoulders-floor-phone.jpg)

**Optional builds.**

![Fuller figure, female frame, softer torso, fuller waist and fuller legs, three across](12-shoulders-optional-builds.jpg)

Phone width: [12-shoulders-optional-builds-phone.jpg](12-shoulders-optional-builds-phone.jpg)

### The combined patch

[`arms-and-shoulders-prototype.patch`](arms-and-shoulders-prototype.patch) replaces the arms-only patch. Apply one or the other, not both (sha256 `9ff2b2f31f2cbda68844ac04bd28c2ba21539e2c8c21323eb8b9a06ae71abb9b`).

| File | Change |
| --- | --- |
| `schemas/rig-schema.json` | Moves 52 of the 90 bones: the arms as in section 2 and 25 lower, the collarbones and shoulder blades 25 lower, the spine and neck joints by the heights in the table above. Only coordinates change. Bone names, movement ranges and muscle zones are untouched |
| `scripts/build_rig.py` | Adds 63 lines. They read how far the schema's shoulder joint sits below the source body's, move the arm skin down by that much, squeeze the trunk skin and stretch the neck skin to match, then stretch the arms as before. With the shipped schema this code does nothing and the base figure comes out byte-identical to main |
| `viewer/src/viewer.ts` | Moves the three constants that place the neck, elbow and wrist joint bands |

To try it: `git apply docs/motion-audit/arm-length/arms-and-shoulders-prototype.patch && make build`.

**Open PR #462** ("shape the hands, feet, neck and front of the pelvis") was not used. This patch conflicts with it in `scripts/build_rig.py` in the same place as the arms-only patch. The ordering constraint from section 2 gets wider: that PR also sculpts the neck and collarbones at fixed heights between 1402 and 1572 on the source surface, which is the zone this patch moves. Whichever lands second has to sculpt first and then lower and stretch, or the sculpted hollows will sit up to 25 above the collarbones they belong to. That PR also changes how the neck looks, so the close view above should be rendered again on top of it before the look is judged for good.

**Not checked on arms plus shoulders:** the spine and shoulder cutaways, the sleeve cuffs and collar of the training kit in `viewer/src/appearance.ts`, regenerated optional builds, and the 9 checks of `scripts/verify_rig.py` after its first failure. The viewer test suite was not run on any prototype.

### Recommendation: arms plus shoulders

**Lower the shoulders by 25 in the same rig change that lengthens the arms by 65.**

- The finding holds. Three measures that share no landmark put the shoulders 20 to 27 high.
- It is what the arm fix leaves behind. With the arms alone the wrist still hangs 16 to 28 high and a flat palm stops 42 short of the floor when sitting tall. With both, every standing height is on the survey average and the palm is 17 short.
- It is cheap now and dear later: 29 more clips if done with the arms, about 148 if done afterwards.

Two conditions. The owner should accept the look of the longer neck in the [close view](09-shoulders-neck.jpg) first, ideally rendered again on top of PR #462. And the rig PR should move the rib cage as a shape if the plain squeeze does not look right up close, and refit the spine and shoulder cutaways.

If the longer neck is not wanted, the answer is **arms only, for good**: apply the 65 change, accept a wrist that hangs about 20 high, and do not plan a shoulder pass later. Arms now and shoulders later is the one route this page argues against.

The plan in section 5 stays the same with the shoulders included. Step 1 gains the cutaway refit. Batch one is 52 clips (40 re-authoring and 12 straight arms), batch two is 113 (69 resting hands and 44 lifted bodies) and batch three is 89.

## Where the numbers come from

| Item | Source |
| --- | --- |
| Main | Commit `68ecd1b`. Base figure `dist/base-figure.glb` sha256 `eff7e63cd1e08944736471a48feefe7be7258549be06ede00b43126587e20c0b` |
| Prototype (arms only) | Commit `68ecd1b` plus [`arm-length-prototype.patch`](arm-length-prototype.patch). Base figure sha256 starts `6932fbb7` |
| Arms plus shoulders | Commit `68ecd1b` plus [`arms-and-shoulders-prototype.patch`](arms-and-shoulders-prototype.patch). Base figure sha256 starts `10bc3c90` |
| Shoulders alone | Commit `68ecd1b` plus the shoulder half of that patch: the same build script, the schema with only the 25 lowering, and the neck band constant. Base figure sha256 starts `cb7189ef`. Built to estimate a second pass. Not shipped as a patch |
| Figure measurements | Blender 5.3.1 on both built figures: skeleton joints and skin vertices, in the rest pose and in posed frames |
| Cost counts, scans, tests, sheets | Full builds of all 652 clips on all four trees, compared with the repo's own tools and with a sampling comparison written for this page |
| Neck shortening test | The body source regenerated with `scripts/prepare_mpfb_source.py --targets` from the public MPFB2 CC0 targets, at the same stature, with one setting changed at a time |
| Newer main, sections 1 to 5 | The pull request for those sections sat on `326fd7b`. Between `68ecd1b` and `326fd7b` no rig, schema or pose changed. Sixteen clips had cue text edited. The base figure rebuilt on `326fd7b` with this page added is byte-identical to main's (same sha256 as above) |
| Newer main, section 6 | The pull request for section 6 sits on `0577ad9`. Between `68ecd1b` and `0577ad9` no rig, schema, body source or build script changed. 24 clips were edited, 8 of them in pose or contact, including `high-plank-shoulder-taps`, which the floor sheets show as it was at `68ecd1b`. Five seated 90/90 clips and some audit tests were added, so the library is now 657 clips. The counts were not rerun on `0577ad9`. Both patches apply cleanly there, and the base figure rebuilt there with this section added is byte-identical to main's (same sha256 as above) |
| Survey | ANSUR II, the 2012 anthropometric survey of US Army personnel (Gordon and others, 2014, Natick technical report TR-15/007). Public data files from the Penn State Open Design Lab: <https://www.openlab.psu.edu/ansur2/> |

Limits of the comparison: the survey population is military, so it is young and fit, which suits this figure. The survey measures between skin landmarks and the rig between joint centres, so the upper arm was measured on the skin the way the survey does it. The shoulder point on a smooth mesh is an estimate. Height measures and the span do not depend on it.
