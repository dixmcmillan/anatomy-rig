# Motion feasibility review

The six follow-up reviews use the [612-motion library at `02b3a22`](https://github.com/dixmcmillan/anatomy-rig/tree/02b3a22bf186bf891f28e158f29cf3eb48c96225/motions). Experimental clips stay outside the library.

**Start with a low two-foot jump to a steady landing.** It passed the contact and playback checks with the current rig. Recheck the feet between baked frames whenever the timing changes.

| Review | Finding | Next step |
| --- | --- | --- |
| [R1. Moving foam roller](research/r1-foam-roller.md) | Moving the cylinder 60 mm under a 120 mm hip shift reduced peak contact error from 12.9 to 1.3 mm or less. | Add timed roller travel and visible spin. Keep the supporting foot planted for the first calf roll. |
| [R2. Two-foot flight](research/r2-flight.md) | The toes cleared the floor by 76.6 mm. Holding whole-foot pins through push-off disrupted flight. | Release the pins before heel rise. Author the toe pivot and landing explicitly. Test rebounds separately. |
| [R3. Functional assessments](research/r3-assessments.md) | The 17-inch chair fits a revised starting pose. Existing walking and stance clips miss the prescribed route or foot contacts. | Prototype the 30-Second Chair Stand with crossed wrists, examiner cues and a fixed cutoff. |
| [R4. Nerve glides](research/r4-nerve-glides.md) | Both hands stayed within 1.3 mm of the thigh during paired knee and ankle motion. The assisting index finger still slid 7.2 mm in the thumb test. | Verify the supine common fibular glide with the moving ankle first. Keep existing labels pending review. |
| [R5. Breathing and gaze](research/r5-breathing-and-gaze.md) | Two temporary shape keys moved the ribs and abdomen independently. In a full-body phone view, the pupils moved less than one pixel during tracking. | Start with abdominal movement in profile. Use a close view for eye tracking and test a still head first. |
| [R6. Equipment](research/r6-equipment.md) | Both heels stayed within 0.6 mm of a low bar during a shallow Nordic curl. A cane following the hand slid 353 mm during one plant. | Prototype the partial Nordic with the current bar. Add separate controls for a traveling sled, a pivoting bar and a planted cane tip. |

Two changes could serve several demos. A timed position track would let the roller and sled move across the floor. Checking the distance from a hand to a fixed point would catch errors in both a landmine press and a cane plant.

## Original reviews

These findings describe the 468-motion library at `ab79836`. For current decisions on nerve glides and flight, use R4 and R2 above.

| Area | Next step |
| --- | --- |
| Nerve glides | Confirm the self-supported common fibular glide first. Confirm the clinical label for the existing active wrist pump. |
| Resistance and sliding | Implemented in [#70](https://github.com/dixmcmillan/anatomy-rig/issues/70). See the [attachment guide](authoring-motions.md#keyframe-authoring-rules). |
| Flight | Test one small two-foot jump with existing offsets and explicit contact timing before deciding whether the solver needs changes. |

## Nerve glides ([#48](https://github.com/dixmcmillan/anatomy-rig/issues/48))

The catalog has 16 clips tagged `nerve-glide`. For this review, a **slider** coordinates movement at two sites so that one releases as the other loads. [Coppieters et al.](https://pubmed.ncbi.nlm.nih.gov/17415752/) describe that mechanism for the median nerve. Nerve excursion during a single joint movement alone does not establish that coordination. The rig shows joint motion and cannot measure nerve strain or establish a safe range.

### Six-position median nerve glide

**Hold for a thumb contact test.** [Aurora BayCare's six drawings](https://ahc.aurorahealthcare.org/fywb/baycare/x19013bc.pdf#page=1) progress from a fist to an open hand, then to wrist extension with a neutral thumb. The thumb extends next, the forearm turns palm up and the opposite hand assists the thumb in the last position. The existing [elbow and wrist slider](../motions/median-nerve-elbow-and-wrist-slider.json) alternates elbow and wrist motion. It lacks the finger sequence and the assisted step.

The last position is self-assisted, so one figure can demonstrate it. The [self-pin schema](../schemas/motion-schema.json) accepts the other hand as a target but rejects a thumb target. The [solver](../viewer/src/solver.ts) locates a hand between the wrist and middle finger base. First try an offset from that landmark with explicit finger poses. In a close view, check that the assisting fingers arrive at the thumb before it moves, stay in contact without crossing the thumb mesh and release before reset. If this fails, add a thumb landmark before authoring. Have a clinician confirm thumb direction and which positions keep the thumb neutral.

### Side-lying tibial slider

**Defer a solo version.** In the [trial's experimental intervention and figure 1](https://link.springer.com/article/10.1186/s12906-025-05168-3), the treated side is down, the spine supported and the knee straight with the hip flexed. The clinician dorsiflexes and everts the ankle and extends the toes as the participant extends the neck. The opposing combination pairs plantarflexion, inversion and toe flexion with neck flexion. The [side-lying sciatic glide](../motions/side-lying-sciatic-knee-glide.json) moves the upper knee instead.

The tested protocol divides control between two people. A solo clip needs a source or clinical review confirming active ankle motion, support for the lower leg and head, and whether the two techniques should form one continuous cycle. Check that the foot can turn without rolling the pelvis or clipping the floor.

### Supine common fibular (peroneal) glide

**Best candidate for a solo prototype after technique review.** The [NOI handbook, pages 4–5](https://www.noigroup.com/wp-content/uploads/2019/07/noi_neurodynamics_handbook_peroneal_nerve.pdf#page=5) distinguishes the therapist moving the ankle toward dorsiflexion and eversion during knee extension from a self-supported variation. In the latter, the hands support the flexed thigh and the foot stays pointed and turned inward as the knee straightens and bends again.

The [supine sciatic knee glide](../motions/supine-sciatic-knee-glide.json) keeps the hands away and has no inversion. Test both hands on the back of the thigh, a fixed hip angle, and a visible sole from the foot end. Confirm the ankle position and whether to add neck movement before naming the clip. Use “glide” for the fixed-ankle version.

### Straight-leg sciatic ankle pump

**Separate the ankle pump from a two-site slider.** [Alshami et al., figure 2](https://pubmed.ncbi.nlm.nih.gov/34036554/) measured excursion during passive dorsiflexion in 27 healthy participants, including a raised, straight-knee position. [Hope Physical Therapy's solo demonstration](https://www.youtube.com/watch?v=H0MY0wxSD90) shows hands supporting the thigh while the foot alternates pointing and lifting. The existing [ankle pump](../motions/ankle-pump.json) is seated with a bent knee. The [supine glide](../motions/supine-sciatic-knee-glide.json) moves the knee with a fixed ankle.

A supported, active ankle pump is mechanically feasible. Confirm the hip support, knee angle and intended active range with a clinician. Only label it a slider if a source specifies which second joint releases during dorsiflexion and what reverses on return.

### Existing seated ulnar nerve wrist pump

**Keep the current motion unchanged and flag the clinical label for review.** The [four-second active loop](../motions/seated-ulnar-nerve-wrist-pump.json) keeps the elbow at 88° flexion and the forearm at 70° supination. The wrist moves from 25° flexion to 23° extension and back. [Mihata et al.](https://pubmed.ncbi.nlm.nih.gov/40275806/) tested passive movement in seven cadaveric arms. The largest excursion during wrist movement occurred with the elbow at 90° and the forearm maximally supinated. Elbow flexion also increased nerve tension.

The setup resembles one experimental position. The study does not validate the clip's active effort, angles, dosing or treatment effect. Ask whether an active demonstration belongs under the nerve-glide tag and whether to revise the elbow position or describe it simply as an active wrist pump. Do not increase the range to reproduce the passive experiment.

## Bands and sliders ([#49](https://github.com/dixmcmillan/anatomy-rig/issues/49))

**Follow-up to the assessment.** All five variations now use dedicated [band and slider attachments](authoring-motions.md#keyframe-authoring-rules). The requirements and measurements below describe the original review.

At the time of review the [prop renderer](../viewer/src/training-props.ts) joined points with a straight band. It follows an accessory's attachments and supplies no resistance or support to the solver. A single hand connects to the top of the first pole, a toe connects to the same-side hand, and `between_toes` joins the two big toes. The [thigh band](../viewer/src/viewer.ts) wraps the thighs 70% of the way from hip to knee and has no fixed anchor.

| Candidate | Required contact and verification |
| --- | --- |
| Banded seated knee extension | Keep the seat and free foot support from [Long Arc Knee Extension](../motions/long-arc-knee-extension.json). For the [foot-loop variant](https://northcheshireandmersey.nhs.uk/media/exriqrct/post-op-knee-strengthening-exercises-patient-advice-sheet.pdf#page=4), connect a broad loop across the front of the foot to a low point on the chair behind it. Check that extension lengthens the band and that it clears the other leg. An [above-ankle cuff](https://www.racgp.org.au/FSDEDEV/media/documents/Clinical%20Resources/HANDI/Knee-Strengthening-exercises.pdf#page=4) needs its own attachment. |
| Banded ankle plantarflexion | Route both tails from a loop under the ball of the foot to the hands as in the [ankle exercise guide](https://leicspart.nhs.uk/wp-content/uploads/2022/07/474-ankle-exercises.pdf#page=8). The loop should follow the forefoot through pointing and return even if the big toe moves independently. Check that the pull opposes pointing. |
| Seated banded ankle eversion | For the [bilateral version](https://leicspart.nhs.uk/wp-content/uploads/2022/07/474-ankle-exercises.pdf), connect two forefoot loops. A single working foot would need a medial anchor. Check the inward pull as the feet turn out, steady knees and heels, and clearance between band and toes. |
| Spanish squat | A [strap just below the knee joint](https://ijspt.scholasticahq.com/article/89267-the-basas-spanish-squat-superimposition-of-electrical-stimulation-to-optimize-patellar-tendon-strain-a-case-series) needs a forward anchor and a path behind each upper shin. Track the strap through descent, hold and ascent. Check for sliding onto the thighs, a line through the legs or slack while leaning back. |
| Eccentric slider hamstring curl | Place a [slider under each working heel](https://my.uiw.edu/wellness/_docs/w-corestability2.pdf#page=2). Track the sole under the heel as the knee opens. Allow travel along the floor, keep the heel on top of the disc and distinguish the loaded outward phase from the reset. A fixed heel pin would arrest the slide. |

### Checks behind the decisions

- In [Hallux Extension](../motions/hallux-extension-pails-rails.json) and [Seated Hallux Adduction](../motions/seated-hallux-adduction.json), the right `toe_1_02` joint was 48–58 mm from the forefoot bone origin across baked frames, rounded to whole millimetres. A toe endpoint follows the wrong segment for a forefoot strap.
- A slider follows the forefoot horizontally. Its top is 12 mm above the floor with a 105 mm radius. In [Supine Heel Slide](../motions/supine-heel-slide.json), the lowest right hindfoot vertex moved up to 181 mm horizontally from that projected center. A forefoot-centered disc would miss the heel.
- Across the baked frames of [Standing Slider Adduction](../motions/standing-slider-adduction.json), the lowest right foot vertex inside the projected disc ranged from 14 mm below to 48 mm above its top. The same check on [Wall Slider Hamstring Lunge](../motions/wall-slider-hamstring-lunge.json) ranged from 2 mm below to 18 mm above. These are sampled vertex distances. Merely displaying the disc cannot enforce contact.

The [validator](../scripts/validate.py) and [registry](../viewer/src/registry.ts) restrict attachment pairs. For example, `foot_R` is valid for a slider and invalid for a resistance band. Add distinct attachment choices to the schema, validator, registry, [Studio](../viewer/src/studio.ts) and renderer together. Preserve the old toe and slider behavior. Test accepted and rejected pairs, then compare live and baked placement throughout a full repetition in close and wide views. For a heel slider, measure both horizontal distance to the center and signed vertical gap to the disc top.

## Airborne movements ([#50](https://github.com/dixmcmillan/anatomy-rig/issues/50))

**Test one vertical takeoff and landing first.** Both the [Blender compiler](../scripts/compile_motion.py) and the [live solver](../viewer/src/solver.ts) interpolate `pelvis_offset_m` using the destination keyframe's easing. The offset uses metres in Blender coordinates, with X left, negative Y forward and Z up. Neither path computes a ballistic trajectory from the duration.

### What the current rig can do

A one-second diagnostic held all joints neutral at 24 fps. The three linearly interpolated offsets were `[0, 0, 0]`, `[0.05, 0, 0.10]` and `[0.10, 0, 0]` at 0, 0.5 and 1 second. The straight segments isolate translation. They would give a jump an abrupt reversal at the apex.

| Support | Observed result |
| --- | --- |
| `none`, no pins | Both feet rose 100 mm at midpoint and translated 100 mm sideways by the end. |
| `floor` | The lowest mesh point stayed on the floor. Horizontal travel remained. |
| `both_feet` | The stance solver still tried to reach the original anchors. The feet lifted despite the stance setting and ended about 7 mm above the floor. |
| `none`, both feet pinned at the ends and `floor_pins: []` at midpoint | The rig released and recaptured both feet. At 0.25 seconds the pelvis had moved 12.5 mm sideways and 25 mm up, half the unpinned displacement. Blending the pinned and free poses changes the path between keys. |

Across all 100 baked samples the largest bone differences from the live solver rounded to 0.001 mm and 0.008°. Agreement between implementations can still reproduce a poorly timed takeoff.

### Smallest acceptance test

1. Start with one non-looping, two-foot vertical jump. Use a shallow load, push through the forefeet, release both feet, reach an apex, touch down and settle into a stationary bend. Mark the last supported frame and the first landing frame explicitly. Clear inherited foot and surface contacts across flight.
2. For an initial timing check use six frame intervals at 24 fps between launch and landing, with equal takeoff and landing height. A free center of mass would rise about 77 mm at midflight (`9.81 × 0.25² / 8`). Use a fixed airborne shape for that check. Pelvis height alone is a poor proxy when the legs tuck. Sample the arc between the contact frames and compensate for blending at release and landing.
3. Track the active sole, forefoot or toe contact patch on both sides through every frame. A useful initial target is under 2 mm of horizontal drift while planted and under 2 mm of penetration. Check positive clearance during flight, heel rise around the toe pivot, a continuous landing and a steady final hold. Repeat with a deliberate offset error to confirm the check catches slip.
4. Compare every baked frame and the same times in Studio. Extend the [parity check](../scripts/verify_solver_parity.mjs) beyond keyframes and quarter points for this test. Keep the existing limits of 3 mm position, 1° rotation and 0.02 corrective weight. Check intermediate playback times for floor clipping and inspect at 1×.
5. The [viewer](../viewer/src/viewer.ts) samples phases and times across the clip for framing. Include a key at the apex and at the widest travel. Inspect the projected body, feet and floor at phone and desktop widths, including the landing and reset.

| Candidate | Decision after the vertical test |
| --- | --- |
| Squat jump to stick | First candidate. Add the deeper load once the small test lands cleanly. Keep the final hold visible. |
| Pogo hops | Follow with repeated bilateral rebounds. Test the short toe-contact interval and velocity across the loop seam. |
| A-skip | Keep the march grounded until alternating single-foot takeoff, swing-leg clearance and replanting work. Check forward travel through flight and avoid a backward jump at the loop seam. |
| Lateral bound to stick | Last candidate. Test lateral travel with a new opposite-foot landing anchor, no drift during the hold, and camera room on both sides. Use a one-way clip or an explicit return. |

Try authored offsets and pin timing before changing the schema. If blending still breaks release or landing, isolate that failure in the small test and give both solvers the same explicit flight interval.
