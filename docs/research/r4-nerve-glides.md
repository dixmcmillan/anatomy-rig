# R4. Nerve glides

**Verify the supine common fibular glide with a moving ankle first.** The [Prehab description](https://theprehabguys.com/vimeo-video/supine-peroneal-nerve-glider/) pairs active knee and ankle movement with two hands behind the thigh. Both hands stayed within 1.3 mm of the thigh in a temporary test. This changes the [H1 priority](https://github.com/dixmcmillan/anatomy-rig/blob/2a3088118eda51fe7dca0e5189b04324bc2bfae8/docs/motion-feasibility.md#L27-L31) from the fixed-foot version. [#105](https://github.com/dixmcmillan/anatomy-rig/issues/105) leaves all 16 tagged clips and their labels unchanged.

> The coach these demonstrations are for now reviews them in place of a separate clinician. The [prototypes for coach review](nerve-glide-prototypes.md) show the best-supported version of each movement below, with the questions still open.

## Which movement the evidence supports

### Supine common fibular (peroneal) glide

**Prototype the paired motion.** Both knees start bent. The working foot points down and in, then moves into dorsiflexion and eversion as the knee straightens. [NOI, pages 4–5](https://www.noigroup.com/wp-content/uploads/2019/07/noi_neurodynamics_handbook_peroneal_nerve.pdf#page=4) shows this pairing with a therapist. Its self-supported example holds plantarflexion and inversion throughout knee motion. Neck extension is optional there.

[Prehab calls the held-foot version a tensioner](https://library.theprehabguys.com/vimeo-video/supine-peroneal-biased-nerve-tensioner-2/). The [M34 playback and contact checks](m34-supine-knee-and-ankle.md) verify the sole turn on the rig and identify mesh crossings outside the grip. The active setup, return, foot motion and name still need clinical review. The [existing supine glide](../../motions/supine-sciatic-knee-glide.json) lacks thigh support and inversion.

### Six-position median glide

**Hold for grip review.** [East Sussex](https://eastsussexmsk.nhs.uk/wp-content/uploads/2024/10/Carpal-tunnel-exercises.pdf#page=2) corroborates [Aurora BayCare](https://ahc.aurorahealthcare.org/fywb/baycare/x19013bc.pdf). The active sequence opens a fist with the wrist neutral, extends the wrist with the thumb neutral, extends the thumb, then turns the palm up. Position six adds the opposite hand. [AAOS, exercise 3](https://www.orthoinfo.org/globalassets/pdfs/a00789_therapeutic-exercise-program-for-carpal-tunnel_final.pdf#page=3) shows the straightened thumb close to the fingers until position four. Confirm the assisting finger placement and thumb path before fitting all six poses. The [elbow and wrist slider](../../motions/median-nerve-elbow-and-wrist-slider.json) has a different sequence.

### Side-lying tibial slider

**Defer the solo version.** [Ashoori et al., figure 1a–c](https://pmc.ncbi.nlm.nih.gov/articles/PMC12642109/) describe two techniques from the same start, treated side down, spine supported, hip flexed and knee extended. The therapist pairs ankle dorsiflexion, eversion and toe extension with the participant's neck extension. In the other technique, plantarflexion, inversion and toe flexion accompany neck flexion.

[A separate study](https://pubmed.ncbi.nlm.nih.gov/42972206/) includes active and passive side-lying mobilization in a slump posture. The [M37 evidence review](m37-side-lying-tibial-slider.md) found a demonstration of active ankle and neck movement with the working side down. It does not confirm active foot turns, toe movements or a return linking the two assisted techniques.

### Supported straight-leg sciatic ankle pump

**Test as an ankle pump.** [Physical Therapy First's description](https://www.youtube.com/watch?v=ZEpQQQPBzXY) specifies hands behind the thigh, a fixed **bent** knee and active dorsiflexion alternating with plantarflexion. [Alshami et al., figure 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC9148322/) include a straight knee during passive dorsiflexion in side-lying. Neither confirms the fully straight, self-supported supine variant. Confirm the knee position and support with a clinician. With only the ankle moving there is no second joint to justify “slider.”

### Existing seated ulnar nerve wrist pump

**Leave the label under review.** The [active loop](../../motions/seated-ulnar-nerve-wrist-pump.json) fixes elbow flexion at 88° and supination at 70° while the wrist cycles from 25° flexion to 23° extension and back. H1 cited a [passive cadaver study](https://pubmed.ncbi.nlm.nih.gov/40275806/). The [clinical series](https://pmc.ncbi.nlm.nih.gov/articles/PMC12145072/) averaged 88.5° elbow flexion, but a therapist moved the wrist with patients supine and chose elbow position individually. An [active NHS sequence, A–C](https://royalwolverhampton.nhs.uk/wp-content/uploads/2025/06/Nerve-Gliding-Exercises.pdf#page=3) moves the wrist with the elbow straight, then bends the elbow. The [M38 evidence review](m38-seated-ulnar-wrist-pump.md) found a seated active glide that also moves the neck. The wrist-only label and angles still need clinical review.

## Hand contact checks

Five temporary loops on [`02b3a22`](https://github.com/dixmcmillan/anatomy-rig/tree/02b3a22bf186bf891f28e158f29cf3eb48c96225) passed `python3 scripts/validate.py --stdin` individually and a scoped [Blender compile](../../scripts/compile_motion.py). Headless Playwright replayed each at 1× as a live draft and exported GLB. Both paths were sampled at 48 Hz, including midpoints between 24 fps frames. The tests measure geometry only. They cannot establish nerve strain, force or a clinical range.

**Thigh support.** With the hip fixed, constant arm angles sufficed. The [default thigh landmark](../../viewer/src/solver.ts#L2622-L2631) faces forward and outward. Fitting the fingers behind the thigh avoided a pin. No sampled hand crossed the thigh, shin or other hand. Finger drift relative to the thigh stayed below 0.01 mm.

| Test | Left and right hand gaps (mm) | Palm regions alone (mm) | Opposite foot gap (mm) |
| --- | --- | --- | ---: |
| Paired knee and ankle | 0.82 and 1.23 | 2.43–3.17 | 0.00 |
| Knee only, foot held | 0.82 and 1.23 | 2.43–3.17 | 10.05 |
| Straight knee, ankle only | 0.82 and 0.89 | 2.07–2.46 | 10.05 |

The paired test kept the head 0.88 mm above the floor. Check both hands and the initial sole from the foot end, then the knee and ankle from the side. The three-quarter view hides part of the grip. A separate check on both controls reduced left hip flexion from 2° to 1.35°. The heel gap fell to 0.264 mm with the head on the floor in both playback paths.

**Assisted thumb.** The [schema](../../schemas/motion-schema.json#L84-L115) has no thumb target. The [hand landmark](../../viewer/src/solver.ts#L2565-L2574) lies between wrist and middle finger base. In the test of positions five and six alone, the [pin error](../../viewer/src/solver.ts#L2925-L2952) stayed near 1.83 mm in both cases.

| Left hand offset during assistance | Index to right thumb (mm) | Thumb to thumb (mm) | Index drift (mm) | Samples crossing |
| --- | ---: | ---: | ---: | ---: |
| Fixed | 0–2.50 | 1.55–8.04 | 15.11 | 21 of 49 |
| [Interpolated](../../viewer/src/solver.ts#L2815-L2828) | 0.16–1.71 | 1.08–2.17 | 7.18 | 0 of 49 |

With moving offsets the hands closed from 21.34 to 1.13 mm apart before the right thumb moved. They separated by 23.50 mm before reset. No hand-to-hand crossings appeared across 193 samples per path. Close playback still showed the index sliding toward the thumb tip. The [M35 contact and release tests](m35-assisted-thumb.md) reduced slip with explicit digit keys and an experimental distal thumb landmark. Arm and torso crossings remain, and the grip still needs clinical review.

<details>
<summary>Repeat the geometry tests</summary>

Use smooth keys, floor contact and zero for unspecified angles. These values in degrees reproduce the tests only.

| Arm input | Thigh L | Thigh R | Thumb L | Thumb R |
| --- | ---: | ---: | ---: | ---: |
| Shoulder flexion | 12.92 | −0.03 | 34.96 | 16 |
| Shoulder abduction | −25.69 | 3.56 | −6.87 | 5 |
| Shoulder external rotation | −6.09 | −23.46 | −41.29 | −49 |
| Elbow flexion | 3.83 | 32.96 | 67.17 | 88 |
| Forearm pronation | −2.20 | −35.95 | 79.36 | −87 |
| Wrist flexion | 30.91 | 40.91 | 40.52 | −24 |
| Wrist radial deviation | 6.64 | −4.30 | 0 | 0 |
| Hand grip | −3.88 | −2.84 | 16.43 | 0 |
| Clavicle protraction | 22.55 | 15.68 | −9.27 | 0 |
| Thumb CMC flexion | −11.47 | −3.95 | 0 | −10 |
| Thumb CMC abduction | 11.70 | 15.41 | 0 | 12 |

For the three supine loops hold pelvic tilt −90°, lumbar flexion −2°, thoracic flexion 1°, neck flexion −11°, right hip flexion 105° and explicit `tibial_external_rotation_R` zero. Use keys at 0, 1.5 and 3 seconds, ending at the start pose.

- Paired uses the [supine march](../../motions/supine-march.json) initial left leg. Right knee flexion goes from 82° to 20°, ankle dorsiflexion from −18° to 5° and inversion from 12° to −6°.
- Both controls use left hip flexion 2°, abduction 7°, knee flexion 6° and ankle dorsiflexion −12°. Repeat the knee sweep with ankle angles held at their start values, or repeat the dorsiflexion sweep with knee flexion and inversion zero.

For the thumb loops use `hand_L` to `hand_R` in `touch` mode. At seconds 0 through 4 set right thumb CMC abduction to 12, 12, 22, 22 and 12 degrees. Use offsets A + D, A, B, B + D and A + D in hand coordinates. In millimetres, A = (106, −38.5, −49.6), B = (108.2, −45.7, −44.5) and D = (35, −18, −18). Replace B with A for the fixed control.

Assign a skinned triangle to a region when at least two vertices have their largest weight there. Include the fingers in whole hands and both thigh bones in the thigh. The palm region uses the hand bone alone. Measure minimum vertex-to-face and edge-to-edge distances, testing edges against opposite faces for crossings. For drift, track the change in separation vector between the initially nearest digit vertex and its closest point on the opposing triangle, keeping barycentric coordinates fixed.

</details>
