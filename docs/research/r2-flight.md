# R2. Two-foot flight

**A low vertical jump to a steady landing is ready to author.** The temporary jump passed the [H3 test](../motion-feasibility.md#smallest-acceptance-test) on [`02b3a22`](https://github.com/dixmcmillan/anatomy-rig/tree/02b3a22bf186bf891f28e158f29cf3eb48c96225) using existing keys. Release the whole-foot pins *before* heel rise. Use the pelvis offset to keep the toes planted until takeoff and from touchdown until the feet flatten. No schema or solver change is needed for this case. The diagnostic for [#103](https://github.com/dixmcmillan/anatomy-rig/issues/103) stays outside the library.

| Candidate | Decision |
| --- | --- |
| Two-foot takeoff and squat jump to stick | Author the low version first. Repeat the contact checks after deepening the load. Keep the stationary finish. |
| Pogo hops | Prototype two rebounds next. Check the short toe contacts for sliding and compare vertical speed on each side of the loop seam. |
| A-skip | Keep the [march](../../motions/straight-leg-march.json) grounded. Test alternating takeoff, swing clearance, forward travel and a seam without backward travel first. |
| Lateral bound to stick | Defer until the opposite foot can take a new lateral anchor and hold it. Test both ends of the camera view and stop on the landing. |

## What cleared the floor

The grounded [snap-down](../../motions/two-leg-snap-down-to-stick.json) keeps both feet in contact. The [lateral step](../../motions/lateral-step-to-single-leg-stick.json) keeps at least one. At 48 Hz the closest foot stayed within 0.92 mm of the floor in both drills. Their largest live versus baked bone differences at frame midpoints were 20.44 and 9.81 mm respectively, despite agreement within 0.002 mm at baked frames. Checking only the baked frames would miss errors in fast transitions.

The jump used `ground_contact: "none"`, 24 fps and no loop. Both feet (`foot_L`, `foot_R`) were pinned through frame 21 and again from 33. Empty `floor_pins` on frames 22–32 and empty `surface_pins` throughout kept inherited contacts out of flight. The toes stayed down through **frame 24** (1.000 s), then landed together at **frame 30** (1.250 s).

| Zero-based frame | 24 | 25 | 26 | 27 | 28 | 29 | 30 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Target clearance (mm) | 0 | 42.578 | 68.125 | 76.641 | 68.125 | 42.578 | 0 |

Live and baked clearance on each side matched these targets to within 0.001 mm. The shape stayed fixed, so pelvis rise matched foot rise. For equal endpoint heights, [vertical motion under gravity, equation 4.22](https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion) gives `4.905 × t × (0.25 − t)` metres from takeoff. Both paths followed straight segments through those samples, up to 2.129 mm below the parabola halfway between frames. This comparison would need a center-of-mass estimate if the legs tucked.

## Contact and playback checks

The test compared the [Studio solver](../../viewer/src/solver.ts) with the [Blender export](../../scripts/compile_motion.py) played by Three.js. It applied the [parity checks](../../scripts/verify_solver_parity.mjs) to all 90 bones and eight corrective weights at 384 Hz, including 15 intermediate times per frame interval.

| Samples | Max position | Max rotation | Max weight difference |
| --- | ---: | ---: | ---: |
| 88 baked frames | 0.0012 mm | 0.026° | <0.000001 |
| 1,305 intermediate times | 0.895 mm | 0.579° | 0.0044 |
| Limits | 3 mm | 1° | 0.02 |

- **Support.** For each foot, the active patch included all skinned vertices within 2 mm vertically of its lowest point. Maximum horizontal displacement from the same vertex at frame 0 was 1.48 mm. Even comparing any two times that vertex was active gave at most 1.60 mm. A deliberate +10 mm pelvis X error at frame 23 failed both paths with 9.87 mm left and 10.27 mm right drift.
- **Release and landing.** Heel clearance climbed from 1.11 to 60.53 mm and reversed on landing. Every interior flight sample cleared the floor by at least 2.66 mm. The worst penetration was 1.63 mm at the half-frames just before release and just after touchdown. Both drift and penetration stayed under 2 mm.
- **Hold and replay.** The pelvis descended from the apex to frame 39 without reversing. Bone positions changed by less than 0.001 mm during the two-second bent hold through frame 87. In headless Chrome at 1×, [View and Studio](../../viewer/src/viewer.ts) stopped there and replayed from the start. In side and three-quarter views at 390 × 844 and 1440 × 960, the full body and floor under the feet stayed in frame. Projecting the mesh every half-frame left at least 24 CSS pixels below the floor contact area.

## Why pin timing matters

With both feet pinned through launch and from touchdown, adding `foot_roll` equal to the forefoot angle on supported keys changed the launch pose. The live foot went 5.60 mm below the floor during nominal flight. Bone disagreement reached 74.91 mm between frames.

A separate test isolated blending by repeating just the seven arc keys with the initial flat stance and pins only at the two endpoints. Halfway into the first interval and halfway through the last, the pelvis was 10.645 mm above launch height live versus 21.289 mm baked. The [live solver](https://github.com/dixmcmillan/anatomy-rig/blob/02b3a22bf186bf891f28e158f29cf3eb48c96225/viewer/src/solver.ts#L3215-L3221) blends the pinned and free pelvis shifts after interpolating the offset. The [compiler](https://github.com/dixmcmillan/anatomy-rig/blob/02b3a22bf186bf891f28e158f29cf3eb48c96225/scripts/compile_motion.py#L2371-L2377) does the same at bake time, but playback interpolates the resulting poses.

Try the earlier release for rebounds and travel first. If short contacts leave no time to pose the toe pivot, the smallest fallback is a shared takeoff and landing interval. Preserve the solved boundary poses, skip pin blending strictly inside the interval and use the same sampled free trajectory in both paths. A new landing anchor still needs a separate check.

<details>
<summary>Recreate the temporary jump</summary>

Use linear keys at every frame from 0 through 39, then repeat frame 39 at 87. Angles below are knee flexion K, forward shin angle A, pelvis anterior tilt T, forefoot dorsiflexion F and shoulder flexion S in degrees.

```text
frame   K   A   T   F    S    pelvis Y,Z (mm)
 0     12   6   2   0    5     3.4425,  -4.6899
15     48  20  17   0  -24
16     47  20  16   0  -22
17     45  20  15   0  -17
18     43  20  13   0  -10
19     40  19  11   0   -1
20     36  18   9   0   10
21     34  17   7   0   30     9.0333, -37.1145
22     30  16   5   1   41    -6.7725, -26.9613
23     21  12   3  10   52   -28.0115,   6.1901
24     10   6   1  24   62   -44.8692,  42.8898
```

Interpolate the five angles between frames 0 and 15 with weight `(1 − cos(π × frame / 15)) / 2`. Set both hip flexions to `K − A + T`, ankle dorsiflexions to `A − F`, tibial external rotations explicitly to zero, shoulder abductions to 8°, elbow flexions to 12° and neck flexion to `−0.68 × T`. All unlisted offsets are zero. Convert offsets to metres in Blender axes. Repeat frame 24 through 30 adding the arc above to Z, then reverse frames 23–15 for 31–39.

Validate with [the single-document workflow](../authoring-motions.md#workflow). Point the compiler's `--motions-dir` and `--out-dir` at separate temporary directories. Sample the resulting GLB and the source draft at `i / 384` seconds for integers 0–1392, without rounding to the closest baked frame.

</details>
