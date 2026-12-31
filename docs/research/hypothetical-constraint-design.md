# Can the hips still reach the wall with less knee bend?

In the [Wall-Reach Hip Hinge](../../motions/wall-reach-hip-hinge.json), **watch the knee against the ankle as well as the space behind the hips**. Stopping early leaves a gap. A different path brings the hips within the wall-tap tolerance with almost the same knee bend as the early stop. At the pause, the knees sit behind the ankles.

This study for [#218](https://github.com/dixmcmillan/anatomy-rig/issues/218) uses the [original figure and motion](https://github.com/dixmcmillan/anatomy-rig/tree/937c6195be431253daae7a2d41d7c720c9b4f711). The [existing What if? view](../illustrative-limits.md) shows A and B. C was a temporary, hypothetical example. It has no clinical review.

## What the rig showed

All paths start in the same stance. Both feet stay planted and the palms follow the hips. The wall stays fixed. No pin pulls the hips toward it.

| Path | Approach | Hold | Return |
| --- | --- | --- | --- |
| A · Library hinge | The knees bend past the proposed limit. | The hips reach the tap tolerance. The knees are just ahead of the ankles. | The hips come forward and the knees straighten toward setup. |
| B · Earlier stop | The figure follows A and slows sooner. | A clear gap remains. The knees are farther forward than in A. | The figure retraces the shorter path. |
| C · Authored alternative | The pelvis keeps A’s tilt and the knees travel farther back. | The hips reach the tap tolerance with a small positive gap. The knees are behind the ankles. | The knees cross forward over the ankles again. |

B and C stayed within the limit on both sides. Halfway out and halfway back, A and C had similar wall gaps but different knee positions. A wall close-up alone would hide that difference. The fixed goal here is the wall tap. C tilts the shins slightly backward, so it does not preserve A’s separate teaching goal of upright shins.

### At the wall

The assumed ceiling is **13°**. At 2.5 s, B stops **96.12 mm short**. C gets within **0.69 mm** while the right knee moves about 43 mm farther back than in B. These are sampled distances on the rig. The ceiling is a teaching choice with no clinical significance.

| Baked path at 2.5 s | Hip gap to wall | Right knee bend | Right knee relative to ankle |
| --- | ---: | ---: | ---: |
| A · Library | 0.01 mm | 21.27° | 3.92 mm ahead |
| B · Earlier stop | 96.12 mm | 12.38° | 14.90 mm ahead |
| C · Alternative | 0.69 mm | 12.39° | 28.38 mm behind |

## Reproduce the choices

**Limit.** Take B’s authored knee flexion at its stop as the ceiling for each knee throughout C. For this smooth hinge that is the midpoint between the 4° setup and 22° tap knee keys. Apply the same ceiling to the measured bend below. A has no added limit. B limits travel along the whole path.

**Alternative.** Copy A outside the library. At both ends of the hold, set both knee keys to the ceiling. Reduce both hip flexion keys equally. Set ankle dorsiflexion on each side to pelvis anterior tilt plus knee flexion minus hip flexion, following the [flat-foot authoring rule](../authoring-motions.md). Keep the original pelvis tilt, stance, hand pins, wall, timing and easing. Leave the setup and reset keys unchanged.

To reproduce the hip choice, evaluate the 2.5 s pose in the live solver. Try whole degrees of hip flexion below A’s tap value within the [rig limits](../../schemas/rig-schema.json). Accept a supported setting if it is already within the nonnegative tap range. Otherwise find adjacent settings where the seat goes from short of the wall to crossing it. Bisect that interval, keeping the half that brackets the wall and updating the ankles as above. Take the first midpoint with a nonnegative gap inside the [hinge test’s tap tolerance](../../viewer/test/strength_demos.test.mjs). Discard crossing poses. For this example allow up to five bisections. If the search yields no supported tap, show the remaining gap at the closest supported noncrossing pose tested. Label it as a miss in this search. Keep the supports and target fixed. Never stretch the figure to force a tap.

For C, the live solver gave 11.88 mm short at 72° hip flexion and 3.04 mm of overlap at 73°. The first midpoint (72.5°) left 4.41 mm. The second (72.75°) left 0.69 mm and met the chosen 0 to under 3 mm criterion. At both hold keys, set pelvis tilt to 56°, hip flexion to 72.75°, knee flexion to 13° and ankle dorsiflexion to −3.75°. Multiple inputs change, so this cannot isolate the effect of a single joint.

**Timing.** Build the base rig and [compile](../../scripts/compile_motion.py) A and the copy in a separate output directory. Play A and C on A’s clock. For B, sample A with the [existing time map](../../viewer/src/travel-limits.ts).

| Shared event | A and C | B’s source pose |
| --- | --- | --- |
| Reach back · 0 s | Setup | Setup |
| Hold begins · 2.5 s | Arrive | 1.25 s, halfway through A’s approach in source time |
| Stand · 3.5 s | Leave the hold | Still at 1.25 s |
| End · 6 s | Reset | Setup |

The compiler solves stance and hand contacts. The [viewer](../../viewer/src/viewer.ts) plays baked poses, maps comparison time and copies the camera. The path and limit are author choices. The following measurements are separate checks.

## Check the result in both directions

Sample every frame on A’s clock through the end. At 30 fps this gives 181 samples including both endpoints. Add the exact midpoints of approach and return (1.25 and 4.75 s) for 183 times. Testing three paths in both orders with the live solver and the baked clips gave 2,196 measurements. Seek in increasing and decreasing order. Update world matrices after each seek. In glTF world coordinates Y is up and Z is forward.

- **Knees.** Measure the angle between the vectors from thigh origin to shin origin and from shin origin to hindfoot origin. Straight segments give zero bend. The posed angle can differ from the authored key. Subtract hindfoot Z from shin Z for the signed knee position. Positive means forward.
- **Target.** Select skin vertices whose first bone influence starts with `pelvis` or `thigh`. Subtract the near wall face’s Z from their minimum deformed world Z. Positive means space, negative means overlap. Check clearance throughout and the tap across the full hold.
- **Contacts.** Measure displacement from setup at each `hindfoot` and `toe_1_02` origin. Use foot vertices led by hindfoot, midfoot, forefoot or toe bones. At setup, select heel vertices behind each ankle and forefoot vertices more than 90 mm ahead. Measure each patch’s minimum height. Separately select all foot vertices less than 3 mm above the floor at setup (28 per foot). Track the horizontal drift of those same vertices. Compare each [palm contact point to its hip target](../../viewer/src/solver.ts). Apply the inverse bind rotation to the target offset without the inverse bind translation, then transform it by the posed pelvis. Cross-check the maximum error against the live solver’s `selfPinErrorM` in meters.

I used the strength demo’s 3 mm foot tolerance for these checks. Across all three paths in both the live solver and the baked clips, ankle and toe drift stayed below 0.50 mm, sole slide below 0.06 mm and palm pin error below 1.92 mm. The heel and forefoot patches stayed within 1.60 and 0.49 mm of the floor respectively. All passed the 3 mm tolerance in both seek orders. Forward and reverse seeks agreed to measurement precision. Comparing corresponding live and baked samples, the largest differences were under 0.012° for knee bend and 0.040 mm for the linear measurements. Both maxima occurred on B, whose time map samples between baked frames. The live solver and the baked clips agreed on which paths met the limit and target. Sampling cannot establish pressure, balance or continuous contact between frames.

## Proposed view

Keep **What if?** for B and offer C separately beside A. Share a right-side camera and scale from setup through reset. Keep the wall, pelvis, knees and soles visible. Toggle thigh and shin guides together and mark the ankle vertical. Show the assumed ceiling, measured bend and remaining gap separately. Turn muscle highlights off because both panes follow A’s highlight selection. Use event labels instead of replaying A’s tap cue over a missed target.

**What this means.** A shorter hinge can be an ordinary preference. For a wall tap, the gap shows a missed target. It cannot explain why. C shows one way this figure can approach the wall under an invented rule. A person could move differently. A pose cannot diagnose a condition, estimate injury risk or tell someone what treatment to choose.

### Clinician review checklist

- [ ] Confirm the task, allowed motion, starting pose, supports and target. Separate ordinary variation from a difference specific to this goal.
- [ ] Check both knees, the wall gap, soles and palms through approach, hold, return and reverse scrubbing, with and without guides. Record residual errors.
- [ ] Verify which choices were authored and which contacts were solved. Check that captions allow other strategies and show any miss.
- [ ] Before using a condition-specific name, document applicable clinical sources, population, context, uncertainties and competing explanations. The sources here describe the rig only.
- [ ] Record the qualified reviewer, date, exact revision, scope, decision and limitations. Keep the hypothetical label unless a clinician approves that specific example and wording for the stated context.
