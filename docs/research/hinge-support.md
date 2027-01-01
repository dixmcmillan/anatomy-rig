# Dumbbell clearance, hinge paths and foot support

The right dumbbell cut into the rising leg in **147 of 229 samples**. It now clears the leg at every sample. Nine more clips change how the hips, weights or feet travel. Across the library, only these ten animations changed. All cues, draft teaching, highlights, phase boundaries, easing and loop settings are intact.

[Movement audit #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Cue review #222](https://github.com/dixmcmillan/anatomy-rig/issues/222) · [Baseline after #257 and #258](https://github.com/dixmcmillan/anatomy-rig/tree/ab94655f008f96a9c7f9ba01336a7e92aaea28b0) · [Original pose findings](cue-timing-hinges.md#pose-follow-up) · [Original support findings](support-follow-up.md#travel-release-and-other-decisions)

Times are seconds. Distances are millimeters. Sides belong to the figure. Positive clearance means a gap. Forward is world +Z. Each pair uses the same camera and time with muscle colors off. Follow the replay links in a local viewer with matching assets.

![Six pairs compare the lower dumbbell head at the knee, three weights at the bottom of their hinges, and the two staggered hinges.](hinge-paths.jpg)

## The lower dumbbell head

[Seated loaded hip flexion, three-quarter](http://localhost:5173/?motion=seated-loaded-hip-flexion&t=1.4&view=three_quarter) · Lift 0, Hold 1.4, Lower 2, reset 3.8.

- The lower hex head crossed the skin from **0.600 to 3.033**. Right thigh and thigh-twist vertices started 19.40 clear and reached **−15.01** at 1.4–2. Changing right shoulder abduction from 1° to 5.3° at those two keys brings the hold to **+15.50**. A smaller edit cleared the thigh but still cut into the knee.
- Clipping the skin triangles against the actual handle, collars and heads found **no intersections** in the revised clip. Across both legs the nearest skin vertex is +3.00 at 2.1. The surfaces come closer between vertices. A separate triangle distance check puts the smallest sampled gap at **0.91 during Hold**. The draft setup puts the weight beside the knee. The pose leaves room for a light brush without assuming it bears down on the thigh.
- The handle rises from 726 to 856, still in the right hand. Right sole height runs from 76 to 267 and back. The left sole stays within 0.02 of the floor and the seat within 3.66 of the 440 bench. The figure stays upright.

## Load paths in right view

In the three unsupported hinges the load traveled **214, 234 and 311** beyond the toes respectively. The hips barely moved back on the descent. The edits coordinate hip flexion, ankle angle and shoulder reach. Each weight center stays between the heel and toe in side view throughout its clip. This is a check for these particular poses. It does not specify a balance point, contact with the shins or a preferred loading technique.

| Replay and phases | What changed at the turn |
| --- | --- |
| [Barbell Romanian deadlift](http://localhost:5173/?motion=barbell-romanian-deadlift&t=2&view=side_right) · Hinge 0 and 1.4, Pause 2, Stand 2.45 and 3.55, reset 4.2 | Shaft ahead of knee **397 → 162**. Pelvis travels back 40 → 181. Bar height falls from 905 to 573, still above the 466 knee center. Keeping shoulder abduction at 8° reduces each palm's travel along the bar from 18.81 to 1.34. |
| [Suitcase hip hinge](http://localhost:5173/?motion=suitcase-hip-hinge&t=2&view=side_right) · Hinge 0, Hold 2, Stand 4–6 | Right wrist ahead of knee **357 → 193**, handle 379 → 204. Pelvis goes back 35 → 232. The handle finishes the descent 3 behind the shoulder, consistent with letting the weight hang. |
| [Dumbbell stiff-leg deadlift](http://localhost:5173/?motion=dumbbell-stiff-leg-deadlift&t=2.3&view=side_right) · Lower 0, Stand 2.3–3.8 | Wrists ahead of knees **456 → 217**, handles 476 → 218. Pelvis goes back 30 → 256. The small 7–12° knee bend and long arms remain. |
| [Supported single-leg dumbbell RDL](http://localhost:5173/?motion=supported-single-leg-dumbbell-rdl&t=1.4&view=side_right) · Hinge 0, Hold 1.4, Return 2–3.8 | **Unchanged.** The right handle starts 363 ahead of the knee and comes back to 301. It moves from 41 ahead of the shoulder to 60 behind. The left hand stays within 0.09 of the 775 bench, right sole stays down and left sole rises from 204 to 846. The nearest leg vertex stays 186.7 away. The bench supplies another support. A closer path here would be a coaching choice. |

## Staggered hinges and free foot

The [progressions](../../viewer/src/relationships.ts) add a weight to the same staggered hinge. The dumbbell version explicitly sends the hips back. In the two other versions the pelvis went forward as the torso lowered, then back on standing. Both now move back during the hinge and forward on standing, each through its own range.

| Replay and phases | What to look for |
| --- | --- |
| [Kickstand hip hinge, left](http://localhost:5173/?motion=kickstand-hip-hinge&t=1.5&view=side_left) · Hinge 0, Pause 1.5, Stand 2.2–3.8 | **61 forward → 53 back**. Both hands stay on the hips. Nearest hand vertices remain within 0.14 of hip triangles. |
| [Kickstand kettlebell deadlift, left](http://localhost:5173/?motion=kickstand-kettlebell-deadlift&t=1.6&view=side_left) · Hinge 0, Stand 1.6 and 2.4, Reset 3.2–4.4 | **83 forward → 31 back**. The handle drops from 877 to 535, ending 159 ahead of the left knee instead of 384. It still reaches 63 beyond the front toes and at the turn sits 180 behind the shoulder. The bell body stays at least 49 from non-hand vertices. The elbow stays at 6°. Review how far to let this bell hang forward. The brisk rise at 1.617 remains visible. |
| [Kickstand dumbbell hinge, left](http://localhost:5173/?motion=kickstand-dumbbell-hinge&t=2.667&view=side_left) · Push back 0, Pause 2.667, Stand 3.367, Brace 5.333–6.133 | **192 back** retained. The handle reaches 40 beyond the front toes. Only the rear arch angle changed. |
| [Single-leg Romanian deadlift, right](http://localhost:5173/?motion=single-leg-romanian-deadlift&t=5.604&view=side_right) · Hinge 0, Stand 4–6 | The free left toes clipped around 0.5–1.02 and 5.5–5.75, down to −3.11 at 5.604. Opening and closing dorsiflexion increases from 10° to 15°. Clearance is now 17.7 at the seam, **7.30 minimum** and 579.55 at the top. The right sole stays down. |

All three kickstands keep the original right foot roll angles. Arch flexion of −5.7° with 48° roll and −4.5° with 44° roll brings the right toes from about −6, −6 and −5 to +0.07, +0.07 and +0.10 respectively. Heels stay 56–59 up and left soles within 0.21 of the floor.

![Front detail of the seated grip, rear toes and free toes, the squeeze, and the bridge at both ends of the lift.](hinge-support.jpg)

## Planted feet

- [Seated ball adduction, front](http://localhost:5173/?motion=seated-ball-adduction&t=1.4&view=front) · **Squeeze 0, Hold 1.4, Release 4.2–6**. The description explicitly calls for planted feet. Each ankle translated 31.9 inward with almost no change in pitch. Adjusting hip rotation, flexion and the lower leg lets the knees still close from 684 to 630 apart while each ankle moves 1.6 outward and 1.4 forward. Sole patch travel falls from 30.16 to 9.81. Sole clearance is −0.07 to +0.71, the seat stays down, and peak overlap with the ball stays 3.05. The rigid ball does not simulate squeezing force.
- [Banded glute bridge, right](http://localhost:5173/?motion=banded-glute-bridge&t=0&view=side_right) · **Lift 0, Hold 1.5, Lower 2.4–4**. Both soles were +25.91 and heels +28.22 at both ends. At the top the upper back cleared the mat by 42.88. The cues describe no step or head lift. Adjusting the legs, thorax and neck keeps the feet and upper back supported together. Soles now stay down, heels within 1.06, upper back within 3.28 and head within 2.28. Foot patch travel drops from 29.48 to 4.45. The knees still open from 414 to 560 apart. The band-to-thigh vertex check peaks near 20 both ways.
- **Review the bridge height at [1.5](http://localhost:5173/?motion=banded-glute-bridge&t=1.5&view=side_right)**. Pelvis rise falls from 186 to 136 to preserve support. The upper back rocks through 45 of patch travel and the arms stay raised. At the top the authored neck flexion is 34.8°, ankle inversion −21° and lumbar flexion still −14°. Decide whether to demonstrate a different height or spinal shape. The band check cannot show tension. [Since fixed](../motion-audit/bridge-top-position.md#banded-glute-bridge): the hips finish the lift, the low back stays at 2° and the arms keep their direction.

## Retained motion and open decisions

[Earlier detail views](support-checks.jpg) still match the unchanged exports. For support travel, track the same low skin vertices and the joint center. The point directly under a rolling segment can change.

| Replay and phases | Evidence and decision |
| --- | --- |
| [Long-lever heel bridge, right](http://localhost:5173/?motion=long-lever-heel-bridge&t=6.5&view=side_right) · Lift 0, Hold 2, Lower 5–8 | Both heels stay within 0.21. In lowering the ankle moves 20 forward, foot pitch rises from 31.0° to 42.7° and the patch travels 39.63. The cue keeps the heels down. Review the amount of forward drift at 6.5 before fixing a pivot. [Since fixed](../motion-audit/bridge-top-position.md): the heels stay in place. |
| [Seated tibialis raise, right](http://localhost:5173/?motion=seated-tibialis-raise&t=1.5&view=side_right) · Lift 0, Hold 1.5, Lower 2.5, Reset 4 | Heels −1.31 to +1.11. Toes rise 0.78 → 63.60. Ankle moves 11 forward and 13 up as pitch changes −23.5° → −2.9°. Patch travel 38.86 includes a roll. Preserve forefoot lift. Decide whether the heel should pivot in place. |
| [Side-lying hip IR isometric, front](http://localhost:5173/?motion=side-lying-hip-ir-isometric&t=5.6&view=front) · Lift 0, Hold 1.4, Lower 3.8–5.6 | Left foot to right foot triangles **73.75 → 300.75 → 73.75**. Both knees remain within 1.07 of the block by the attachment check. Right foot and upper arm stay within 0.22, elbow +2.34, shin +2.13 to +12.57, seat +35.13 to +38.57. The cue asks to lower the foot. Feet together and additional hip or shin support would need a choice of setup. |
| [Lumbar roll-up, right](http://localhost:5173/?motion=lumbar-roll-up&t=1.4&view=side_right) · Curl 0, Hold 1.4, Lower 2–3.8 | Soles +0.06 at rest and +302 in the curl. Arms, elbows and hands within 1.30, trunk within 2.66. Keep the two-foot release. The pelvis rises 77.5 but the [authored lumbar angle](cue-timing.md#poses-that-may-contradict-good-advice) reaches −8° in Hold. Decide whether to show spinal flexion as well as the pelvic roll before changing the curl. |
| [Seated good morning, right](http://localhost:5173/?motion=seated-good-morning&t=2.625&view=side_right) · Hinge 0, Pause 2.375, Sit tall 3.125, Reset 5.5–6.125 | Seat within 2.04 of the bench. Patch travels 36.97 by 2.625 with no forward pelvis translation. Both feet stay down. The cue allows rocking on the seat. |
| [Tall kneeling hinge, right](http://localhost:5173/?motion=tall-kneeling-hip-hinge&t=3&view=side_right) · Hips back 0, Come up 3–5 | Foot patches travel 32.10, shins 8.62. Shins stay within 2.25 as the pelvis goes back 280. Keep the rock toward the heels. A fixed foot position would constrain the kneeling stance. |

Two controls retain their earlier contact sequences. In the [side-lying press, front](http://localhost:5173/?motion=side-lying-adduction-extension&t=1.6&view=front) the inner ankle remains within 0.03 of the step through Press and extend 0, Hold 1.6 and Return 2.6–4.4. Check the pelvis turn from above. In the [snap-down, right](http://localhost:5173/?motion=two-leg-snap-down-to-stick&t=1.125&view=side_right) the heels intentionally descend from 30.83 at 1 through 21.83 at 1.125 to 1.11 at 1.25 before Stick 1.375–3.375. The forefeet stay down. The standard glute bridge, conventional barbell deadlift, wall reach and mini squat were unchanged playback controls.

## Repeat the review

Build the two revisions with matching sources, rig and manifest using the [build instructions](support-intent.md#repeat-the-review). To reproduce the failures, run the revised test by absolute path with the baseline build root as the working directory. The test reads the manifest and exported geometry relative to that directory.

```sh
make validate
make build
make viewer-build viewer-lib
node --test scripts/audit/hinge-support.test.mjs
make test
make test-parity
make viewer-test
make audit
node scripts/audit/support-intent.mjs
python3 scripts/audit_cue_timing.py --ref ab94655 > dist/timing-before.csv
python3 scripts/audit_cue_timing.py > dist/timing-after.csv
python3 scripts/validate.py --warnings
```

- Use the [timeline](../../scripts/audit/scan.mjs) at keys, frames, half frames and the true endpoint. The [tests](../../scripts/audit/hinge-support.test.mjs) read the [skinned figure](../../scripts/audit/geometry.mjs) and update the [viewer props](../../scripts/audit/equipment.mjs) on that same pose. For the seated clip count a sample once if any [convex piece](../../scripts/audit/solids.mjs) intersects any triangle with a pelvis, thigh, patella or shin vertex. Use just right thigh and thigh twist for the signed vertex comparison. For the revised surface gap, take all nearby skin and weight triangle pairs within 5 mm. Minimize vertex-to-triangle distances in both directions and all nine edge-to-edge distances per pair. These are discrete samples. They cannot prove continuous clearance or pressure.
- Read the pelvis, shin, upper arm, hand and hindfoot origins for hip travel, knee, shoulder, wrist and ankle. Use the center of the bar shaft, dumbbell handle or kettlebell grip for paths. Use [support patches](support-intent.md#what-the-screen-can-detect) inside each floor or bench footprint. Grip checks confirm proximity and travel. The existing fingers overlap the rigid handles, including about 11 at the seated grip before and after. They do not model finger compression.
- The ten new tests all fail on the original exports. The first triangle intersection fails at 0.6. All ten pass after. A temporary launcher ran the unmodified compiler in batches. After the full baseline build it rebuilt the figure and 23 reviewed clips, verifying identical sources and GLBs for the other 612. The combined manifest matched the builder. The figure, mask, rig schema, runtime manifest and 625 GLBs match the baseline byte for byte. Only joint angles differ across the 6,838 keys.
- Across 635 clips and 225,315 samples the [previous flags](../motion-audit/post-repair/flags.csv) went from 136 in 25 clips to 133 in 22. Only the three kickstand floor rows dropped out. Thresholds are unchanged. The ten edited clips have no flags and less than 0.001 of seam displacement. The largest half-frame displacement is 22.81 and velocity change 1,403 mm/s at the kettlebell reversal. The support text screen goes from four flagged clips to three, the two heel movements and snap-down. All 39 prior fixed checks pass. Timing remains at 2,650 warnings in 503 clips and 177 candidates. The 32 pushing and pulling clips are outside this pass.
- Headless Chromium played the 23 originals and ten revisions at 1× with props, comparing current label, cue and both muscle lists to the manifest. Scrub backward through keys and midpoints, step a frame each way, and check the full loop and each interval including the endpoint. The edits cover 36 interval wraps and 72 steps. All 25 Learn steps in the nine edits with teaching stop at their intended ends. Check the single-leg and wall reach guides with the start pose shown. In the wall comparison scrub 2.5 → 3.5 → 1, then jump to Tap at 2.5. In mini squat check 2 → 1 → 2. Software rendering limits playback speed.

After interruptions during the Blender equipment checks, a temporary launcher split that loop across three processes. Their inputs account for all 635 IDs exactly once. The Blender equipment checks passed on 78, 69 and 77 clips, covering selected apparatus and accessories. The rest of the Blender verifier passed, including asset sync. The separate compiled tests cover the actual dumbbell heads. In total 97 audit tests passed. Two historical detection controls require older affected exports for #219 and #220 and were skipped.

The viewer builds, 327 viewer tests, 44 Python tests, 15 detector tests and packaging dry run passed. Maximum solver differences across 635 exports were 0.194 mm, 0.253° and 0.0072 for corrective shapes.

For matched details call `restoreCameraView` with `preset: null` and extended zoom enabled. Positions and targets are in meters.

| Picture | Position | Target |
| --- | --- | --- |
| Knee from behind | −0.30, 0.78, 0.065 | −0.21, 0.735, 0.37 |
| Knee from in front | −0.14, 0.76, 0.68 | −0.21, 0.735, 0.37 |
| Kickstand toes | −0.65, 0.026, 0.105 | −0.18, 0.052, 0.04 |
| Free toes | 0.64, 0.027, 0.26 | 0.12, 0.047, 0.095 |
| Ball and feet | 0.002, 0.42, 1.61 | 0, 0.159, 0.5 |
| Bridge soles | −0.8, 0.011, 0.562 | −0.14, 0.037, 0.645 |
