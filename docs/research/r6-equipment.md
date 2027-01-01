# R6. Equipment and changing supports

**Try a short Nordic curl first.** Both heels stayed within 0.6 mm of an existing fixed bar through a 17° forward lean. A straight sled drag needs a moving prop. A landmine press needs a pivot and a different grip. The [cane prototype](#cane-prototype) now plants and lifts the tip independently of the hand. Clinical review of the timing is still open.

The [#107 trials](https://github.com/dixmcmillan/anatomy-rig/issues/107) on [`02b3a22`](https://github.com/dixmcmillan/anatomy-rig/tree/02b3a22bf186bf891f28e158f29cf3eb48c96225) measure geometry. Load paths describe what the animation should show. The rig computes no forces.

## Nordic hamstring curl

Keep both knees on the floor and both heels under a fixed restraint through lowering and return. The [bar setups in figure 3](https://www.mdpi.com/1660-4601/19/18/11225) resist heel lift as the trunk and thighs tip forward. Stop before any hand catch or release.

Start with the [reverse Nordic](../../motions/tall-kneeling-reverse-nordic.json). Keep `ground_contact: "floor"`, the six-second timing and the −48° ankle angles. Set both hip abductions to zero throughout. At 4 s use +17° pelvic anterior tilt, 79° knee flexion and −135.9 mm pelvic Y offset. Center a [bar](../../viewer/src/viewer.ts#L1270-L1300) of size (480, 80, 80) at (0, 366, 201.5) mm.

| Contact trial | Result across both sides |
| --- | --- |
| Original reverse Nordic | Ankle moved 10.4 mm from its start. |
| Forward trial with both heel pins and grounding off | Feet sank up to 146 mm below the floor. |
| Same trial with both shin pins instead | Knee and shin skin stayed at least 15 mm above the floor. |
| Forward trial with floor grounding alone | Ankle motion fell to 1.01 mm. Knee and shin skin came within 0.32 mm of the floor. Heel gap ranged from −0.36 to +0.56 mm. |

Measure hindfoot triangle edges against each 160 mm sleeve in YZ. Subtract the nominal 44.8 mm radius. The [H2 follow-up](https://github.com/dixmcmillan/anatomy-rig/pull/71) added a [slider](../../viewer/src/training-props.ts#L225-L234) that follows the heel underneath and cannot resist lift. [Leg pins](../../scripts/validate.py#L375-L390) exclude simultaneous shin and heel pins. The short trial needs no new pin. Recheck the heels before increasing the lean.

## Forward sled drag

Use the [farmer’s walk](../../motions/farmers-walk.json) without dumbbells. Preserve the [foot contacts](https://github.com/dixmcmillan/anatomy-rig/pull/57). Each stance foot drives the body forward. A [waist belt](https://www.roguefitness.com/sled-pulling-belt) pulls the sled forward and up against floor drag. Keep the line taut across foot changes and park the sled at the stop.

Set hitch `H` to pelvis position plus (0, 102, 60) mm. For a 2,000 mm tow line, set the sled eye to X = 0, Z = 100 and `Y = H.y + √(2000² − H.x² − (H.z − 100)²)`. The eye traveled 1,240 mm. Holding it still like a [pole tie](../../viewer/src/training-props.ts#L289-L298) required 1,158 mm of extra line.

A 10 mm radius line cleared leg vertices by at least 102.9 mm. At 0.62 s the live path reversed by 0.20 mm. Holding the furthest advance left 0.18 mm slack. Precompute that path for repeatable seeking. A 500 × 600 mm sled behind the eye overran the [2.8 m floor](../../viewer/src/viewer.ts#L462-L479) by 307 mm at setup. Moving the whole route 400 mm forward kept it inside. Add the belt, tow eye and runners. Retest starts, slack and stopping before adding turns.

## Half-kneeling landmine press

Keep the left sole, right knee support and [pivot](https://www.roguefitness.com/landmines?sku=RA0017) fixed. The right hand lifts the loaded end up and forward, holds it and lowers it along the same arc. The base and hand share the load throughout. The [two-hand barbell](../../viewer/src/viewer.ts#L1976-L1986) follows both hands and has no fixed end.

Use the [dumbbell press](../../motions/half-kneeling-single-arm-dumbbell-press.json) with a pivot at (−377.147, −1975.065, 100) mm, 2,000 mm from the initial [closed grip center](../../viewer/src/viewer.ts#L1918-L1928). The original path overshot this radius by 274 mm. A 280 × 240 × 18.85 mm box with its base centered at (−250, 72.4, 0) filled the knee gap.

Copy the right finger and grip angles from the [M18 bench press](../../motions/barbell-bench-press.json). At 12 Hz solve shoulder flexion, forearm pronation and wrist radial deviation to keep that radius and align the [pinky-to-index axis](../../viewer/src/viewer.ts#L1637-L1672) with the bar. Interpolate linearly, hold from 2 to 4 s and reverse. Radius error stayed below 0.26 mm.

Allow a dedicated 28 mm handle. The closest hand edges cleared that shaft by about 0.5 mm. A 50 mm sleeve would overlap by about 10.5 mm. A [390 × 34 mm plate](../../viewer/src/viewer.ts#L1082-L1097) 350 mm toward the pivot left over 107 mm between its bounding sphere and body vertices. Check the fingers and plate again with final hardware.

## Cane-assisted walking

This [timing example](https://medlineplus.gov/ency/patientinstructions/000343.htm) tests animation only. It provides no individual fitting or gait advice. In the farmer’s walk, advance the right cane with the left foot over 0.60–1.08, 1.88–2.36 and 3.16–3.64 s. The right foot supports swing. Once the left foot and tip land, support can pass from hand through shaft to ground as the right foot steps through. Unload before the next lift.

Set tip X to −320 mm and Y to the left hindfoot origin’s Y at setup and each landing. Hold between moves. During swing use smoothstep travel and a 40 mm lift times `sin²(πu)` for normalized time `u`. Freeze the length from tip to right closed grip center at 1.08 s.

- A vertical shaft following the hand slid 353 mm during the 1.08–1.88 s plant. A [fixed pole](../../viewer/src/solver.ts#L2196-L2221) misses the next plant by 620 mm.
- With the tip path prescribed, the unmodified arm missed the handle by up to 9.74 mm on that plant and 37.8 mm during swing. A flat cap of radius 22 mm tilted 5.1 mm into the floor. Fit the arm to the moving handle and plant the lowest point of a rounded tip. Check swing clearance, tip drift, handle contact and both feet through each transfer.

### Cane prototype

**Timing awaits clinical review before cataloguing.** The [MedlinePlus example](https://medlineplus.gov/ency/patientinstructions/000343.htm) describes the order of events. The times below belong to one local animation.

The trial kept the [farmer’s walk](../../motions/farmers-walk.json) foot contacts and removed the weights. The right tip advanced with the left foot over the three intervals above. The [travel sampler](../../viewer/src/solver.ts) interpolated forward position in world space. The lowest point of a spherical cap rose 40 mm in each swing. The shaft rotated about the stationary cap center during each plant.

The cap center and grip center stayed 850 mm apart, with the grip 75 mm behind the bend along the handle. Authored arm angles aligned the hand with the handle. Extra keys eased the free leg through pin changes while preserving the original lower-body poses at 25 Hz. Both solvers used the same 50 Hz keys.

| Measured over 4.48 s, in mm | Studio | Baked View |
| --- | ---: | ---: |
| Maximum grip center error | 0.321 | 0.303 |
| Minimum gap from equipment to either leg | 85.60 | 85.60 |
| Maximum planted tip drift | 0.00 | 0.00 |
| Maximum floor penetration of either planted sole | <0.001 | 0.141 |
| Maximum drift of planted sole vertices, left / right | 0.229 / 0.229 | 0.293 / 0.293 |

Each path had 4,481 samples, one per millisecond including both endpoints. All 17 out-of-order seeks matched the forward pass. The [finite grip check](../../viewer/test/rigid-grip.mjs) measured a 0.231–0.683 mm gap to hand triangles. A flat disk centered on the floor penetrated 5.11 mm in the original trial and 6.51 mm with the new shaft angle.

The tip and left sole shared lift and landing keys. Their clearance curves differed slightly. Across all three swings in both modes, the tip rose past 1 mm of clearance 6–8 ms after the sole and dropped below it 6–8 ms earlier.

At 1× on desktop and an emulated phone, both modes showed the same phase changes through replay. Studio flagged near-full leg extension at some transfers in both the prototype and the source walk. Support and unloading are animation labels. The rig measures no force.

**Committed prototype.** [Cane-Assisted Walking](../authoring-motions.md#cane-with-a-planted-tip) repeats this trial with the same foot contacts at 1.5625 times the duration, so each stride takes 2 s and each transfer 0.25 s. Multiply the times above by 1.5625 for the clip. Its tip lands 120 mm in front of the left hindfoot origin, 305 mm right of the midline, with a 35 mm lift. The cap radius is 18 mm.

| Measured over 7 s, in mm | Studio | Baked View |
| --- | ---: | ---: |
| Grip error at keys / between keys, sampled at 500 Hz | 0.002 / 1.012 | 0.003 / 0.390 |
| Planted tip drift and floor gap | 0.00 | 0.00 |
| Change in cane length | 0.00 | 0.00 |
| Change after an out-of-order seek | 0.00 | 0.00 |
| Peak clearance in swing, tip / sole | 35.0 / 34.0 | 35.0 / 34.0 |
| Minimum gap from cane to either leg | 123.3 | 123.3 |
| Minimum gap between the lower legs | 21.9 | 21.9 |
| Gap from hand to handle | 0.41 to 1.21 | 0.42 to 0.89 |
| Planted sole height error / drift | <0.001 / 0.229 | 0.069 / 0.250 |

The shaft tilts up to 8.4° during a plant. A flat cap of the same width would dig in 2.6 mm at that angle. The 22 mm cap from the first trial would dig in 3.2 mm.

**For clinical review**, does simultaneous tip and left-foot contact at 1.08 and 2.36 s read correctly, with 0.16 s before the right step, 0.48 s of step-through and 0.16 s of unloading before lift? Should any of these events shift, including the final plant at 3.64 s?

## Reusable work and verification

Extend the [apparatus data](../../schemas/motion-schema.json#L6-L45) with timed positions for the sled and cane tip. Share the fixed-length grip check between cane and landmine. Keep the tow calculation, pivot hardware and tip contact specific to each prop. The fitted press uses authored keys. If a moving target drives arm IK, implement it in [both solvers](../relational-constraints-spec.md#deterministic-5-stage-evaluation-pipeline).

Use [Blender coordinates](../rig-architecture.md#coordinate--axis-contract). Sample live poses and Blender GLBs at twice the clip frame rate, 48 Hz for kneeling and 50 Hz for walking. Include both endpoints. Negative gaps indicate overlap. Vertex and edge checks can miss face intersections. Headless Playwright ran each draft at 1× with temporary viewer geometry. The side view exposed the sled overhang and the oblique view showed the cane handle lifting out of the hand.
