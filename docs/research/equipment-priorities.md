# Equipment priorities and Roman chair fit

**Pilot the connected Roman chair first. Then try a rack with adjustable safeties.** The chair can keep the current pose and inclined support plane. A thicker roller needs a different axis. The front squat already asks for a rack that the viewer does not draw.

This is a geometry study for [#272](https://github.com/dixmcmillan/anatomy-rig/issues/272) on [cbcbbfc](https://github.com/dixmcmillan/anatomy-rig/tree/cbcbbfc248e54551433a94e6c80cd26dc67d83d2). The chair is a repair to an existing setup. It goes first because it is the only candidate with a measured replacement that preserves the authored contacts. The ranking below covers new apparatus. The links open **current** poses in the local viewer after `npm --prefix viewer ci`, `make build` and `npm --prefix viewer run dev`. No new equipment ships with this study.

## Which apparatus next?

**Superseded** by the [later ranking](apparatus-options.md#which-apparatus-next), which settles the two earlier orders.

The rack ranks first because an existing setup requires it. Optional supports such as the folded towel in [Bird Dog](../../motions/bird-dog.json) and the pillow in [Side-Lying Clamshell](../../motions/side-lying-clamshell.json) carry less weight. These examples come from reading individual cues. The catalog counts cover structured fields.

Next, prioritize exercises that need capabilities the current parts lack. Both the bench and cable proposals enable two examples below. A locked bench is easier to check than a moving stack, so it comes first. The wedge and bolster examples can start with shapes already available. The counts below include each of the 635 [motion files](../../motions) once per matching field. They overlap and include movements that need no change.

### 1. Rack with adjustable safeties

**Existing.** [Front squat at 2.1 s](http://localhost:5173/?motion=barbell-front-squat&t=2.1&view=three_quarter) has an explicit [rack setup](../../motions/barbell-front-squat.json). A frame would also show where the bar travels relative to the rails in the [back squat](http://localhost:5173/?motion=barbell-back-squat&t=2.1&view=side_right) and [bench press](http://localhost:5173/?motion=barbell-bench-press&t=2.1&view=three_quarter). All three start with the lifter holding the bar. They cover three of six clips with `prop: barbell`. The two deadlifts and overhead press do not establish a need for catches.

**Measured without a rack.** Across 290 samples per baked clip, including half frames and authored times, the lowest vertex of the [28 mm shaft](../../viewer/src/viewer.ts) reached 934.9 mm above the floor in the front squat, 881.2 in the back squat and 616.1 in the press. The back squat had the widest hand span. The outermost hand vertex reached 439.9 mm from the centerline, compared with 354.7 mm in the bench press and 333.1 mm in the front squat. The inner collar edge was at 562.0 mm. That leaves about 122 mm per side between those lateral limits before allowing for hardware and clearance. These dimensions apply only to the animation. The existing [barbell tests](../../viewer/test/barbell_mesh.test.mjs) passed for all three clips in live and baked modes. Rack clearances remain untested.

**New.** Pin squats and presses from stops would need a supported start. First fix the uprights to the floor, set paired hook and rail heights per clip, and leave them stationary while the existing hand-driven bar moves. Reuse the shaft, collars, plates, bench and box geometry. A fixed `bar` lacks catches and independent rails. Check both ends of the shaft, hands, elbows, plates and bench against hooks, rails and uprights throughout. Defer unracking and re-racking until the bar can transfer between grips and supports without a jump.

### 2. Adjustable bench

**Existing.** The [dumbbell press at 1.8 s](http://localhost:5173/?motion=dumbbell-bench-press&t=1.8&view=side_right) and barbell press give flat controls for the pad, head, upper back, pelvis and feet. A visible hinge and brace could show the locked flat setting. Neither exercise calls for an incline. Of 121 clips with a `bench` apparatus, 116 list bench equipment. The other five cover three chair tasks, a bed transfer and the Roman chair. Even [Incline Push-Up](../../motions/incline-push-up.json) uses a horizontal bench.

**New.** Incline dumbbell press and chest-supported row could share one floor frame and a seat hinge. Set the back angle before playback, lock the brace and let the arms and weights move. Reuse the flat pad and legs. A slant board supplies a slope but no seat joint. Check skin at the hinge and foot reach. Track elbows and weights past the pad edges and brace. Both new exercises can use fixed geometry throughout each rep.

### 3. Cable and pulley

**Existing.** [Half-kneeling row at 2 s](http://localhost:5173/?motion=half-kneeling-anti-rotation-row&t=2&view=three_quarter) and the [split-stance row](../../motions/split-stance-horizontal-band-row.json) supply reach and grip references. Of 50 clips with a `resistance_band` accessory, 15 also have a pole and a single `hand_L` or `hand_R` band attachment. Keep their elastic bands and cues. None is a cable exercise.

**New.** Try a single-handle low row, then a high-to-low pull. Fix the tower and pulley center at setup. Let the hand draw the handle, rotate the sheave and lift a guided stack as the free span lengthens. Reuse the [pole tie and span drawing](../../viewer/src/training-props.ts) and the [sled's line-length checks](../../viewer/src/sled.ts) as references. A stretchy span and a one-way sled track cannot provide reversible cable travel. Check wrap tangency, cable length, stack limits, body crossings and backward seeks before adding multiple pulleys.

### 4. Wedges and bolsters

**Existing.** Two clips use a `slant_board`, the [20° squat](../../motions/slant-board-squat.json) and the chair below. Another 20 use fixed `yoga_block` supports. Eleven use blocks as accessories. The [short arc knee extension at 2 s](http://localhost:5173/?motion=short-arc-knee-extension&t=2&view=side_right) explicitly calls for a low block. Preserve it and the two supports in [Side-Lying Open Book](../../motions/side-lying-open-book.json).

**New.** A heel-elevated split squat can start with the existing board. Check the lead sole against the finite deck and the trailing foot against the raised edge. For a bolster-supported knee extension, trial a stationary [foam roller](../../viewer/src/viewer.ts) beneath the knee as the heel rises and returns. Check the knee against the curved surface and ends, heel release and floor clearance. Defer a new type until a fixed cylinder or block fails a specific contour or anchoring requirement. No compression was modeled.

### Related work

The [R6 trials](r6-equipment.md) have since gained catalog examples for the [partial Nordic](../../motions/partial-nordic-hamstring-curl.json), [sled drag](../../motions/forward-sled-drag.json) and [landmine press](../../motions/half-kneeling-landmine-press.json). The Nordic is a second possible use for a padded restraint. Its two heels need their own fit check. Walking aids stay with [#141](https://github.com/dixmcmillan/anatomy-rig/issues/141).

## Roman Chair Side Bend

[Setup, 0 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=0&view=0_0.799_2.499_0_0.72_0) · [Lowering, 0.7 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=0.7&view=1.32_0.91_1.34_0.35_0.31_0) · [Hold, 1.4 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=1.4&view=0.34_0.42_1.35_0.34_0.37_0) · [Both posts, 1.7 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=1.7&view=1.32_0.91_1.34_0.35_0.31_0) · [Start of rise, 2 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=2&view=0.34_0.42_1.35_0.34_0.37_0) · [Return, 2.9 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=2.9&view=1.32_0.91_1.34_0.35_0.31_0) · [End, 3.8 s](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=3.8&view=0_0.799_2.499_0_0.72_0)

The [current repair](core-support-repairs.md#thigh-pad-restraint-and-bench) uses a bench under a wedge and a separate transverse bar. The [motion](../../motions/incline-roman-chair-side-bend.json) holds the lower body still while the trunk bends and returns. Keep the floor under the right foot open. A crosspiece there would compete with the foot.

**Temporary model.** The dimensions below describe the final frame in millimetres, in viewer coordinates (X across, Y up, Z toward the front camera). Replace the 4 mm deck with a 40 mm pad, retaining the exact 35° top face and footprint. At X = 62, two 50 × 50 struts at Z = −115 and +125 rise from a floor crosspiece (64 × 30 × 460, centered at (62, 15, 40), dimensions in X × Y × Z order) to Y = 418. Two 40-wide, 30-high floor rails run from X = 22 to 733 under 40 × 40 posts at Z = −210 and +290. The posts are centered at X = 693 and extend from the rail tops at Y = 30 to 20 above the axle center. A 500-long axle of diameter 36 carries a single rigid roller, length 420 and diameter 100. The frame stays fixed.

At the old axis (685, 325, 40), the deepest sampled left-shin vertex was **9.64 mm inside** the larger roller at setup. Moving the axis and post centers 8 mm toward +X and raising the axis 8 mm to **(693, 333, 40)** cleared that intersection. The nearest shin point now faces the middle of the roller instead of a sleeve edge.

| Baked skin to surface, mm | Current | Connected trial |
| --- | ---: | ---: |
| Lowest right foot to floor | 0.00 | 0.00 |
| Right thigh to finite pad top | 0.72 | 0.72 |
| Left shin to sleeve or roller | 2.02 | 1.65 |
| Right shin to sleeve or roller | 187.55 | 187.96 |
| Left / right shin to post at Z = −210 | 129.82 / 171.26 | 127.75 / 166.06 |
| Left / right shin to post at Z = +290 | 243.63 / 268.02 | 241.20 / 262.96 |
| Any skin to posts at −210 / +290 | 117.50 / 94.25 | 111.54 / 90.12 |
| Right foot to base feet or rails | 61.99 | 89.72 |

**Through the rep.** The origin of `spine_thoracic_upper` moved 50.53 mm from setup at 0.7 s, held at 100.65 mm from 1.4 through 2 s, then returned through 50.53 mm at 2.9 s to zero at 3.8 s. Every gap in the table held to the precision shown.

The same 35 right-foot vertices stayed within 6 mm of the floor with less than 0.01 mm horizontal drift. The lowest hindfoot vertex was 7.23 mm up. Eleven right-thigh vertices within 6 mm of the pad spanned 141.07 mm in both models. The corresponding left-shin sample grew from two vertices spanning 9.71 mm to three spanning 32.42 mm. That is still a small patch. Vertex counts do not measure contact area or force.

### Checks and limits

- The [compiled contact test](../../scripts/audit/core-support.test.mjs) and [guide visibility test](../../viewer/test/viewer_framing.test.mjs) passed on current equipment. The [general scan](../../scripts/audit/equipment.mjs) returned zero events but listed `solid:thigh_pad` and `solid:bar` as unknown. Its box and floor checks alone miss the wedge body, sleeves, posts and flanges.
- For each model, use the [audit timeline](../../scripts/audit/scan.mjs) from 0 through 3.8 s in 1/60 s steps, 229 samples including all four keys. Recompute the [skinned vertices](../../scripts/audit/geometry.mjs) at each time with the baked GLB and separately with `RigSolver` on the base figure. Use `thigh_twist_R`, `shin_L`, `shin_R` and the right foot group. Distances are vertex minima to finite faces. Only the pad top and transverse restraint count toward the 2 mm thigh and 3 mm shin thresholds. The trial used 48-sided cylinders and unscaled boxes.
- [Triangle clipping](../../scripts/audit/solids.mjs) found no skin crossing any of the 15 current or 10 trial solids in either run. The live and baked support gaps agreed within 0.001 mm. Eleven shared points checked that adjacent frame parts meet. This tests a single figure and sampled poses. It cannot establish continuous clearance, padding behavior, structural strength or a fit for another build.
- Matched paused views at 960 × 720 and 390 × 844 with current equipment, trial geometry and equipment hidden show why both angles matter. From the front a post partly hides the upper foot. The oblique view separates the two posts but obscures part of the lower foot. Check both with equipment off. These views do not establish playback cadence.
- For a pilot, keep the existing [visibility controls](../../viewer/src/prop-items.ts) for frame, pad and restraint. The [support guides](../../viewer/src/guide-geometry.ts) select deck child 1 and sleeve children 1 and 2. The [contact test](../../scripts/audit/core-support.test.mjs) also indexes the deck and the first three bar pieces. Update both the guides and the test to select the intended contact pieces when replacing those meshes. Test independent hiding, all-off, restore, seeking and wrap in Studio, compiled View and the embed. The temporary overlay bypassed the visibility and guide bindings. If a new type proves necessary, carry it through the [schema](../../schemas/motion-schema.json), [registry](../../viewer/src/registry.ts), both viewing modes and the package together.

To rerun the existing checks after the build, run `make viewer-lib` followed by the commands below. They cover the current chair and barbells. The comparative measurements above used separate local scripts.

```sh
node --test --test-name-pattern="Roman chair" scripts/audit/core-support.test.mjs
node --test --test-name-pattern="the chair marks" viewer/test/viewer_framing.test.mjs
node --test --test-name-pattern="barbell-(front-squat|back-squat|bench-press)" viewer/test/barbell_mesh.test.mjs
```
