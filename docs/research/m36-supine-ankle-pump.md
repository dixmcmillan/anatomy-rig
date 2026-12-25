# M36. Self-supported supine ankle pump

**Keep both versions out of the library.** The working knee stays bent in the demonstration linked from [#149](https://github.com/dixmcmillan/anatomy-rig/issues/149). Neither the bent nor the straight version has clinical confirmation of the support and knee angle.

## What the sources show

- [Physical Therapy First, 0:08–0:28](https://www.youtube.com/watch?v=ZEpQQQPBzXY&t=8s) shows repeated ankle motion with the raised thigh and bent knee nearly still. The head stays down and the other leg rests outstretched. The description specifies hands behind the thigh and dorsiflexion followed by plantarflexion. The side view partly obscures the far hand and gives no measured knee angle.
- [Hope Physical Therapy and Aquatics, 0:11–0:23](https://www.youtube.com/watch?v=H0MY0wxSD90&t=11s) shows the knee extending before the pumps, with the other foot planted. The description leaves the final knee angle open.
- [Alshami et al., methods and figure 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC9148322/) studied **passive** dorsiflexion. A therapist moved the ankle with the participant on their side, trunk belted and a pillow between the thighs. Positions 1–3 used an extended knee and 4–6 a flexed knee. This cannot establish an active, self-supported supine technique.

The rig trials use both hands behind the thigh and a fixed knee. The [seated ankle pump](../../motions/ankle-pump.json) uses a bench, the [supine knee glide](../../motions/supine-sciatic-knee-glide.json) moves the knee and the [seated traction proposal](https://github.com/dixmcmillan/anatomy-rig/issues/114) adds a band and anchor.

## Geometry only

On [`6254eeb`](https://github.com/dixmcmillan/anatomy-rig/tree/6254eeb87740943e6ac6724a1952c7c5cc8098a3), the [R4 ankle-only control](r4-nerve-glides.md#hand-contact-checks) reproduced the resting heel gap. Changing only left hip flexion from 2° to 1.35° reduced the gap to 0.264 mm. The head gap rounded to 0.00 mm throughout. The bent control holds the knee at the midpoint of M34’s sweep.

| Fixed right knee | Left arm | Heel gap (mm) | Left / right hand gaps (mm) | Crossing pairs per sample |
| --- | --- | ---: | ---: | ---: |
| Straight, original heel | R4 | 10.045 | 0.82 / 0.89 | 196–201 |
| Straight | R4 | 0.264 | 0.82 / 0.89 | 196–201 |
| Bent | R4 | 0.264 | 0.82 / 1.23 | 196 |
| Straight | Refit | 0.264 | 0.81 / 0.89 | 67–72 |
| Bent | Refit | 0.264 | 0.81 / 1.23 | 67 |

Tracked finger drift stayed below 0.01 mm. Neither hand crossed the thigh, shin or other hand. The [M34 arm refit](m34-supine-knee-and-ankle.md#rig-measurements) cleared 102 left arm–torso triangle pairs per sample. Six pairs remained near the left shoulder and 61 near the right hip.

With a straight knee, up to five more pairs crossed at the right second toe. Each involved a vertex sharing weight with the other foot. Four such vertices on the left second toe moved up to 0.15 mm while the heel stayed still.

At 1× in Studio and baked View, the low side view showed the heel refit, the foot end showed both hands and the side close-up showed ankle reversal with a steady hip and knee. Headless Playwright checked desktop and phone viewports. Joint angles agreed within 0.013° across paths. Every loop closed within 0.01 mm across the mesh.

<details>
<summary>Repeat the geometry checks</summary>

These are rig inputs only. Use the R4 smooth three-second loop with right hip flexion 105°, ankle dorsiflexion −18° to +5° and back, and zero right inversion and tibial rotation. The bent control freezes the midpoint of M34’s 82° to 20° sweep at 51°. No angle was inferred from video.

| Left arm refit at every key | Degrees, in order |
| --- | --- |
| Shoulder flexion, abduction, external rotation | 4.257652, −9.081294, −59.662926 |
| Elbow flexion, forearm pronation | 36.311909, −56.737689 |
| Wrist flexion, radial deviation | 17.504603, −1.741108 |
| Clavicle protraction, elevation, posterior rotation | 13.648937, −3.174463, 21.260838 |

Sample each path at 48 Hz, including both endpoints and all midpoints between 24 fps frames (145 samples). Use relative bone rotations with rest roll removed, minimum head and left hindfoot vertex heights, and R4’s skinned surface distances and drift. Weld coincident rest vertices and count nonadjacent triangle pairs with noncoplanar edge–face crossings. Sampling cannot rule out crossings between observations or establish load at the hands.

</details>

## Questions for clinical review

1. Should the working knee stay bent throughout, or is full extension intended? What hip and knee positions should the model show?
2. Where should both hands sit relative to the knee, and should the fingers meet behind the thigh?
3. Should the opposite leg rest long with the heel down or stay bent with the foot planted? Should the head rest directly on the mat?
