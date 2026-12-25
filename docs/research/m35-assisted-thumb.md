# M35. Assisted thumb contact and release

**Keep the six-position median glide out of the library.** The grip needs clinical review and the left upper arm crosses the torso. Adding explicit finger keys to the [R4 test of positions five and six](r4-nerve-glides.md#hand-contact-checks) reduced peak index drift from 7.18 to 0.94 mm. A local experiment with a distal thumb landmark and a closer finger fit kept both digit gaps below 0.13 mm during assistance. These results apply only to the hypothetical grip on this mesh.

## What the illustrations establish

[AAOS, exercise 3, PDF page 3](https://www.orthoinfo.org/globalassets/pdfs/a00789_therapeutic-exercise-program-for-carpal-tunnel_final.pdf#page=3) shows the thumb close to the fingers in positions two and three, then extended away from them in four. The forearm turns palm up in five. In six the other hand overlaps the thumb. [Aurora BayCare, positions 2–6](https://ahc.aurorahealthcare.org/fywb/baycare/x19013bc.pdf) describes the thumb as extended in two and neutral in three. Its final drawing shows a digit over the thumb and an arrow pointing down the page. Both handouts describe gentle assistance. Neither gives a three-dimensional path or shows all contact surfaces.

Before fitting the sequence, ask a clinician to mark two views of the grip and confirm the following.

1. How should the thumb pad face in positions two through five? Which joints move as the thumb separates from the fingers?
2. Which parts of the opposite fingers and thumb contact which sides of the working thumb, and where relative to its joints?
3. Which way does assistance act relative to the palm and forearm? What should stay still, and when should contact end before reset?

## What moved during assistance

The left hand approached from 0 to 1 s and withdrew from 2 to 3 s. Between those phases, R4 varies right thumb CMC abduction from 12° to 22°. This sweep is a geometry input. The illustrations leave the actual direction open. The thumb reset from 3 to 4 s.

The table covers **1–2 s** at 48 Hz, including midpoints between 24 fps frames. Each gap is the minimum distance from the indicated left digit to the right thumb. Ranges and peak displacements in mm span both the live solver and the Blender GLB. Both paths gave the same counts of distinct samples with hand crossings.

| Test | Index gap | Thumb gap | R4 index drift | Index / thumb slip | Crossings out of 49 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed palm offset | 0–2.50 | 1.55–8.04 | 15.11 | 11.08 / 5.60 | 21 |
| Moving palm offset | 0.16–1.71 | 1.08–2.17 | 7.18 | 6.92 / 2.54 | 0 |
| Moving offset with digit keys | 0.37–1.87 | 0.97–2.18 | 0.94 | 0.87 / 0.71 | 0 |
| Distal landmark alone | 0–1.13 | 0–1.55 | 4.10 | 3.19 / 1.84 | 22 |
| Distal landmark with digit keys | 1.13–1.30 | 1.51–1.55 | 0.07 | 0.49 / 0.21 | 0 |
| Distal landmark with closer fit | 0.09–0.13 | 0.11–0.12 | 0.45 | 0.04 / 0.04 | 0 |

The live palm-pin error stayed near 1.83 mm in every test. With moving offsets and digit keys, R4 index drift was only 0.03 mm at 2 s but peaked near 1.30 s. The distal landmark alone still crossed the thumb in nine more samples after 2 s.

**Drift and slip track different index points.** R4 follows the nearest left index vertex and its projection on the right thumb at 1 s. Drift is the change in their world separation vector. For slip, start with the closest points on the two surfaces at 1 s. Here the closest index point lies inside a triangle opposite a right thumb vertex. Keep both material points fixed by their barycentric weights. Express their separation in the moving frame of the right thumb triangle and measure the change perpendicular to the initial separation. This measures tangential motion even when the minimum gap stays small.

## Close-up playback

Headless Chrome played Studio and baked View at 1× in desktop (1440 × 960) and emulated phone (390 × 844) viewports. The side view shows the index and release but hides part of the assisting thumb. From above, both contacts appeared steady in the closer fit.

The hands came together before assistance and separated before reset. The table tracks the **minimum gap between the hands** in mm. Both paths agree to the precision shown.

| Test | Start | At 1 s | At 2 s | Releasing at 2.5 s | Before reset at 3 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Moving offset with digit keys | 21.34 | 1.13 | 1.34 | 10.04 | 22.77 |
| Distal landmark with closer fit | 20.94 | 0.12 | 0.11 | 9.74 | 22.25 |

At 192 Hz, both tests showed zero crossings between hands or between nonadjacent triangles within each hand across 769 samples per loop per path. Both kept over 20 mm of clearance throughout reset. Corresponding live and baked hand vertices differed by less than 0.022 mm during assistance and 0.078 mm over the loop. The small positive gaps simulate visible contact. Sampling cannot rule out crossings between samples or establish pressure, nerve strain or a clinical range.

**The whole figure still fails the clearance check.** At 48 Hz the closer fit had 104–116 intersecting triangle pairs per sample across the body. The left upper arm crossed the torso in all 193 samples on both paths. Crossings also persisted at the left shoulder, within the left upper arm and at the right elbow. The left forearm crossed itself intermittently. Recheck the entire pose after the grip and direction are confirmed.

<details>
<summary>Repeat the geometry comparison</summary>

Use the [R4 thumb inputs and offsets](r4-nerve-glides.md#hand-contact-checks) on [`b2a9e55`](https://github.com/dixmcmillan/anatomy-rig/tree/b2a9e55a8cd1603d2411e5b5e99469496b42bd68). Keep R4's smooth easing, right thumb sweep and left grip macro. The first two tests are unchanged. For the third, keep the moving offsets exactly as given. Override the left digits below at 0, 1 and 4 s with the start values and at 2 and 3 s with the end values. Use zero index convergence throughout.

| Left digit inputs in degrees | Thumb CMC flexion, abduction, opposition, MCP and IP flexion | Index MCP flexion, abduction, PIP and DIP flexion |
| --- | --- | --- |
| Start for both standard fits | 0.8215, −5.2576, 4.6004, 3.6146, 3.6146 | 13.144, 1.643, 15.1156, 7.2292 |
| Moving offset end | 1.499, −5.922, 5.199, 0.913, 2.679 | 6.402, −9.105, 20.357, 8.518 |
| Distal end | 1.834, −5.351, 5.199, 4.803, 4.117 | 6.250, −2.998, 21.504, 8.643 |
| Closer fit start | −0.176, −4.745, 3.874, 3.185, 3.445 | 15.893, 1.372, 11.596, 7.202 |
| Closer fit end | −0.300, −2.889, 6.916, 6.268, 3.775 | 8.678, −3.777, 19.522, 8.251 |

For the three distal tests, use experimental copies of the [Studio solver](../../viewer/src/solver.ts) and [Blender compiler](../../scripts/compile_motion.py). The public [self-pin targets](../../schemas/motion-schema.json) exclude the thumb. For left-hand `touch`, anchor at the posed head of `thumb_03_R` with zero clearance. Rotate the offset by the **right hand's** world rotation relative to rest. Use C + D, C, C, C + D, C + D, where C = (98.017505, 29.591856, −11.824204) mm matches the R4 target at 1 s and D is R4's approach offset. Test the grip macro alone, then the two distal fits. The standard fits minimize endpoint drift. The closer fit also adjusts the starting gaps and tracks the closest surface pairs during assistance.

Use R4's dominant-weight regions, vertex-to-face and edge-to-edge distances and bidirectional edge-to-face crossing tests. For the whole figure, weld duplicate rest positions and skip triangle pairs that share a vertex. For a right thumb vertex, take the first incident thumb triangle in mesh order. Use its first edge, oriented normal and their cross product for the local frame. Use the same vertex indices and weights for live and baked playback, each relative to its own 1 s pose. Compare corresponding skinned vertices at equal times.

For the upper close-up, aim from (−0.083, 1.416, 0.232) at (−0.058, 1.212, 0.388) in glTF metres. For the side, move to (−0.248, 1.317, 0.298). Both use a local zoom override.

</details>
