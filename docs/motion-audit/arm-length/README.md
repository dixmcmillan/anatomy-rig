# Arm length: the measurement, a prototype, and what fixing it would cost

**The arms are short by about 65 mm each: roughly 40 in the upper arm and 25 in the forearm. The hands are a normal size. A second, smaller problem sits on top: the shoulders are about 25 mm too high, because the neck is short.** Together they put the standing wrist 90 to 100 mm higher than on an average person of the figure's height.

Nothing here changes the shipped figure. The rig change is a [patch file](arm-length-prototype.patch) in this folder. No motion file is edited.

Sizes are in mm and angles in degrees. Left and right are the figure's. "Main" is commit `68ecd1b`. "Prototype" is the same commit with the patch applied. Every number and sheet on this page comes from full builds of those two trees (652 clips each). See [Where the numbers come from](#where-the-numbers-come-from).

## The short version

| Question | Answer |
| --- | --- |
| Are the arms short? | Yes. Five independent measures agree on 57 to 79 per side. The prototype uses 65 |
| Is it only the arms? | No. The shoulders also sit about 25 high (medium confidence). Longer arms do not fix that |
| Does the prototype build? | Yes. The base figure, all 652 clips and all five optional builds build and render |
| What does it cost? | Of 652 clips: 362 need nothing, 65 re-solve by themselves, 184 need a small adjustment and 41 need re-authoring. 136 of the 619 audit tests fail until that work is done |
| Recommended | Apply the 65 change, then fix 225 clips in three batches. Decide about the shoulders first, because lowering them later would move the same contacts again |

## Decisions for the owner

1. **Lengthen the arms?** Recommended: yes, by 65 (40 upper arm, 25 forearm), as prototyped.
2. **65 or 80?** The earlier suggestion was 80 (50 and 30). 65 matches what the arm itself is missing. 80 also hides the high shoulders by making the arms a little long. Recommended: 65. See [Why 65 and not 80](#why-65-and-not-80).
3. **Lower the shoulders too?** It is a separate change to the neck and trunk, it needs its own rendered options, and it would move every hand contact by another 25. If it is wanted, it should land in the same rig change as the arms so the clips are fixed once.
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
| Shoulder girdle | About 25 high (20 to 27) | Medium. The top of the breastbone is a clean landmark on this mesh and is 24 to 27 high. The acromion is estimated from the shoulder outline on a smooth surface and could be 10 out either way |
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
| 0. Decide | One decision | Arms only, or arms and shoulders together. Doing the shoulders later repeats much of steps 2 to 4 |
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

## Where the numbers come from

| Item | Source |
| --- | --- |
| Main | Commit `68ecd1b`. Base figure `dist/base-figure.glb` sha256 `eff7e63cd1e08944736471a48feefe7be7258549be06ede00b43126587e20c0b` |
| Prototype | Commit `68ecd1b` plus the patch in this folder. Base figure sha256 starts `6932fbb7` |
| Figure measurements | Blender 5.3.1 on both built figures: skeleton joints and skin vertices, in the rest pose and in posed frames |
| Cost counts, scans, tests, sheets | Full builds of all 652 clips on both trees, compared with the repo's own tools and with a sampling comparison written for this page |
| Newer main | The pull request for this page sits on `326fd7b`. Between `68ecd1b` and `326fd7b` no rig, schema or pose changed. Sixteen clips had cue text edited. The base figure rebuilt on `326fd7b` with this page added is byte-identical to main's (same sha256 as above) |
| Survey | ANSUR II, the 2012 anthropometric survey of US Army personnel (Gordon and others, 2014, Natick technical report TR-15/007). Public data files from the Penn State Open Design Lab: <https://www.openlab.psu.edu/ansur2/> |

Limits of the comparison: the survey population is military, so it is young and fit, which suits this figure. The survey measures between skin landmarks and the rig between joint centres, so the upper arm was measured on the skin the way the survey does it. The shoulder point on a smooth mesh is an estimate. Height measures and the span do not depend on it.
