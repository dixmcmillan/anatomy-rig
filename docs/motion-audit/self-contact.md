# Five self-contacts in playback

All five unresolved body contacts from [triage](triage/README.md) were **confirmed clipping defects**. The revised clips keep the forehead, temple and foot contacts and give the swing clearance on both sides. The [original audit](README.md) for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221) remains unchanged.

| Before · [d359181](https://github.com/dixmcmillan/anatomy-rig/commit/d359181286ab0d14d919f4a637cb65157d9cdb25) | Revised · same cameras and times |
| --- | --- |
| [![Original contact details](self-contact-before.jpg)](self-contact-before.jpg) | [![Revised contact details](self-contact.jpg)](self-contact.jpg) |

Open either sheet at full size. Rows follow the table below. Signed distances are in millimetres. Negative values mean overlap and positive values mean clearance.

| Movement and view | Original playback | Revised playback |
| --- | --- | --- |
| [Swing](../../motions/kettlebell-swing.json) · rear | Both little fingers enter the inner thighs at 0 and 1.8 s (−10.22). They still intersect at 0.1 and 1.7 s (about −4.9). | Opening each hip another 3.25° gives both hands at least +2.21. Grip span stays 90–95 mm. The bell follows the same arc relative to the torso. The wider stance puts the peak 15 mm lower at 0.9 s and shifts the bell forward by at most 5.3 mm. |
| [Side bridge](../../motions/kneeling-side-bridge.json) · soles | The upper foot crosses the lower forefoot at 1.416667 s (−14.94) and throughout the hold. The lower big toe reaches −16.05 at 1.145833 and 4.354167 s. | Turning the upper leg keeps the forefeet stacked (−0.94 to +1.21). The right forearm, knee region and foot stay within 1.5 mm of the floor. The pelvis still rises 68 mm. |
| [Prone hover](../../motions/weighted-prone-shoulder-hover.json) · low, thumb side | The left thumb (−13.33) and back of the hand (−12.83) sink into the head at 0 s and through both sweeps. | The forehead rests on the grounded hand (−0.41). The thumb just clears (+0.08). The right forearm and hand clear both the head and support hand. The dumbbell follows its original path. |
| [Seated side bend](../../motions/seated-cervical-lateral-flexion-pails-rails.json) · front oblique | The fingers sink in at setup (−9.28), lose contact during the hold (+4.59 at 2–8 s) and sink back in on return. | The index and middle fingertips track the temple through the 14° bend and return (−0.45 to −0.34). |
| [Seated turn](../../motions/seated-cervical-rotation-pails-rails.json) · high rear | Same setup. The thumb disappears as the head turns (−20.42 at 1 and 9 s, −32.39 at 2–8 s). | The same fingertips follow the 24° turn (−0.58 to +0.24). The index stays in contact. The thumb clears by at least 21.5 mm. |

Both seated clips keep the hand pinned relative to the head. A new offset places the fingertips at the right temple. The shoulder, forearm and wrist angles now follow the head. The figure stays seated on the bench with both feet on the floor.

## Hands and forearm resting on the body

Eight more clips held a hand or forearm inside the skin. Depth is the largest distance to the skin triangles at every half frame of the clip.

| Movement | Before | After | Change |
| --- | --- | --- | --- |
| [Clamshell](side-lying-setup-clamshell.jpg) | The right forearm passes through the head (57 mm) and the wrist sits 9 mm inside it. | The head rests on two blocks and the arm lies on the floor in front, clear of the head. | The shared [side-lying setup](side-lying-floor.md). |
| [Shin grab](hands-on-skin-shin-grab.jpg) | The left hand sinks 43 mm into the hip and thigh. | At most 4 mm, on the way in and through the turn. | `touch` pins with fitted arm and wrist angles. The hand approaches from further out. |
| [Kickstand hinge](hands-on-skin-kickstand.jpg) | Both hands sink into the hips, 42 mm on the left and 44 mm on the right. | At most 2 mm, with palm and fingers on the skin through the hinge. | `touch` pins with separate offsets for standing and the bottom of the hinge. |
| [Ball-squeeze hinge](hands-on-skin-ball-squeeze.jpg) | The free right hand sinks 50 mm into the hip. | At most 3 mm. | A `touch` pin whose offset and wrist angles follow the pelvis from standing to the bottom. |
| [Dumbbell hinge](hands-on-skin-dumbbell.jpg) | The free right hand sinks 42 mm into the hip. | At most 2 mm. | As above. The hand holding the weight was already clear. |
| [Wall hinge](hands-on-skin-wall-reach.jpg) | Both hands sink 41 mm into the hips. | At most 3 mm. Hands and elbows stay at least 50 mm from the wall. | `touch` pins with separate offsets for standing and the tap. |
| [Side bridge](hands-on-skin-side-bridge.jpg) | The top hand sinks 36 mm into the hip. | At most 1 mm. | A `touch` pin with separate offsets for the start and the hold. |
| [Standing extension](hands-on-skin-lumbar-extension.jpg) | Both hands sink 36 mm into the hips. | At most 2 mm. | `touch` pins with separate offsets for upright and leaning back. |

## Head support in side lying

Nine side-lying clips once ran the lower forearm through the head, by 25 to 70 mm. The first repair stretched that arm overhead with the head on it. It cleared the contact but bent the neck 21 to 27° and did not look like a position a coach would set up. The head now rests on two stacked blocks and the lower arm lies bent on the floor in front of the chest. The neck bends about 10° toward the floor. The [side-lying setup](side-lying-floor.md) covers all 15 clips, with a sheet and measurements for each.

Neither the lower forearm nor the hand enters the head in any of the 15 clips. The [contact test](../../scripts/audit/self-contact.test.mjs) still fails on the original poses.

## One arm through the other

Nine clips ran a hand or forearm through the other arm. Depth is the largest distance of either hand or forearm inside the other arm, at every half frame. Each guiding hand still touches the skin while it holds, stops or guides.

| Movement | Before (mm) | After (mm) | Where the hand goes now |
| --- | ---: | ---: | --- |
| [Cross-body adduction](arms-apart-cross-body.jpg) | 33.9 | 4.1 | The left forearm passes under the right arm and the palm hooks the outer side near the elbow. |
| [Single-hip step bridge](arms-apart-step-bridge.jpg) | 27.9 | 3.4 | Arms crossed, left over right, each hand on the opposite upper arm. |
| [Wrist deviation](arms-apart-wrist-deviation.jpg) | 31.6 | 2.6 | The left hand cups the little finger side from underneath, then stops the thumb side. It drops low between the two. |
| [Sleeper](arms-apart-sleeper.jpg) | 18.5 | 4.4 | The left palm lies on the back of the right wrist and presses toward the feet. |
| [Wrist flexion](arms-apart-wrist-flexion.jpg) | 19.4 | 3.2 | The left palm lies over the back of the right hand. |
| [Wrist extension](arms-apart-wrist-extension.jpg) | 24.4 | 4.5 | The left palm lifts the right fingers from underneath, then withdraws to the side. |
| [Forearm pronation](arms-apart-pronation.jpg) | 18.6 | 3.9 | The left hand supports the right palm from underneath and turns with it. |
| [Single knee to chest](arms-apart-knee-to-chest.jpg) | 12.7 | 2.5 | The hands overlap on the front of the knee. |
| [Forearm supination](arms-apart-supination.jpg) | 12.3 | 3.0 | The left palm faces up and cradles the back of the right hand. |

The sleeper baseline is the clip after its lower hip was brought to the floor. The sheet shows the trunk before the shared [side-lying setup](side-lying-floor.md), which keeps this hand placement and measures 3.2 mm. The survey below measured 21.3 mm on the earlier version.

Clearing the mesh is not enough. A first pass cleared four of these clips by lifting the left elbow, up to 106° from the trunk line in the cross-body clip. The final poses keep it at or below 75° there, 62° in the sleeper, 57° in the bridge and 36° in the wrist deviation.

## Reproduce

With [the audit prerequisites](../../scripts/audit/README.md#run), run from the repository root.

```sh
make build viewer-lib
node --test scripts/audit/self-contact.test.mjs
node scripts/audit/run.mjs kettlebell-swing kneeling-side-bridge weighted-prone-shoulder-hover \
  seated-cervical-lateral-flexion-pails-rails seated-cervical-rotation-pails-rails
node scripts/audit/evidence.mjs self-contact
```

Both sets used Blender 5.3.1 and the same rig, compiler and viewer. To reproduce the original poses, bake the five motion files from `d359181`. The [capture plan](../../scripts/audit/evidence.mjs) writes exact viewer queries to `dist/audit/self-contact-views.json`. The sheets show seeks. Separate Playwright runs played each full loop across the seam in two detail views and a wider view with props on and highlights off.

The [skin reader](../../scripts/audit/geometry.mjs) sampled the default compiled mesh at frames, half frames, authored times and both endpoints (2,350 poses per set). For each source vertex, find the closest point on the target triangles. Sign the distance using the outward face normal and take the minimum over the patch. Check the feet in both directions and each hand against its own distal thigh and knee in the swing. The [tests](../../scripts/audit/self-contact.test.mjs) check the intended contacts within 2 mm and use independent ray counts for hand overlaps.

**The five clips went from 10 audit events to zero.** Skin positions at each loop seam match within 0.001 mm. The inventory still marks two supports as unclear because the bridge and hover specify only `floor`. The tests check the actual support points in those clips. The audit does not cover the full solids of the kettlebell, dumbbell or blocks.

The bridge still reaches one enclosed vertex in each direction at separate samples. A grazing ray can travel farther through a foot than the distance to its nearest surface. Open region boundaries, triangle edges and contacts between samples limit precision. These checks do not measure pressure or cover alternate figure builds.

## Library survey of arm and hand penetration

At [48c12e1](https://github.com/dixmcmillan/anatomy-rig/commit/48c12e11c1096250ca12cac709832b8929f15988), **26 of 639 Original clips exceeded 10 mm** across non-neighbouring regions. The most common patterns were contact between the two arms (9 clips) and a forearm against the trunk (8). Two tibial rotations share a palm pin on the shin. Three band exercises share the same free-arm depth. Both groups are candidates for a shared pose correction.

Run from the repository root with matching compiled assets and viewer dependencies. Each line of JSON gives the deepest sampled contact for one clip, or zero if none qualified. Append exact clip IDs to narrow the scan.

```sh
node scripts/audit/arm-depth.mjs
node scripts/audit/arm-depth.mjs --distal-trunk
```

### Method and controls

- Sample the baked skin at 5% intervals including both endpoints (21 samples per clip, 13,419 total). Probe every hand, finger, forearm and upper-arm vertex on both sides. Assign twist bones to their anatomical segments.
- Exclude all triangles touching the probing arm to avoid the wrist, elbow and shoulder seams. This also excludes a hand touching its own upper arm. Keep the other arm, head, neck, trunk, pelvis, legs and feet, including triangles spanning regions. Omit upper arm against trunk in the main ranking because of the shared armpit. The second pass below checks sensitivity to this choice.
- Screen by target region bounds. Use the [audit ray check](../../scripts/audit/geometry.mjs) to require outward exits more than 1 mm away in both X directions. Find the nearest target triangle and require its normal to point away from the probe, as in the [contact tests](../../scripts/audit/self-contact.test.mjs). Label that face by majority vertex region, using its first vertex for a three-way tie.
- Depth here is **positive inward** in mm. Rank clips by their largest sampled depth, grouped below by suspected cause. Times are seconds from the start. A repeated pose can have several equal peaks. Sampling, open shoulder seams, region boundaries and folded skin can hide crossings or change the nearest label. The scan measures mesh overlap. It cannot estimate tissue compression.

The three repair PRs changed **14 distinct clips** because clamshell appears in both #345 and #347. Including the guarded side-lying sciatic glide gives 15 controls. The main scan peaked at 3.18 mm on the shin grab and found no enclosed vertices meeting the criteria in the eight side-lying controls. Three pre-repair sources from [1a7b0fe](https://github.com/dixmcmillan/anatomy-rig/commit/1a7b0feaa2a9b727d200566e219cc885b05dbb4d) were compiled separately with the same rig and Blender 5.3.1.

| Control | Earlier peak (mm) | Current peak (mm) |
| --- | ---: | ---: |
| `kickstand-hip-hinge` | 43.84 | 1.72 |
| `standing-lumbar-extension` | 36.02 | 2.30 |
| `side-lying-external-rotation` | 69.76 | 0 |

### Non-neighbouring contacts above 10 mm

**All five deepest crossings were visible.** In both tibial rotations the hand sits on the far side of the shin while the forearm goes through it. The seated lift-off brings the face down onto the forearm. The lunge buries the upper arm in the lead thigh. In the cross-body stretch the guiding wrist emerges through the opposite forearm.

[![Five peak poses with close-ups and skin cross-sections](arm-survey.jpg)](arm-survey.jpg)

Rows follow global ranks 1 to 5. The probing arm is orange. The right column cuts the posed skin parallel to the world XY plane through the deepest vertex (black dot). The other blue outlines include any nearby anatomy in the same slice. Equipment is hidden.

#### Guiding a leg or holding a tuck

| Rank | Clip | Source | Target | Depth (mm) | Time (s) | Likely cause |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 1 | `tibial-internal-rotation-pails-rails` | R forearm | R shin | 40.67 | 8 | **Fixed**, see [below](#arms-clear-of-the-legs-and-head). The palm pin draws the forearm across the shin during inward rotation. |
| 3 | `tibial-external-rotation-pails-rails` | R forearm | R shin | 38.44 | 0 | **Fixed**, see [below](#arms-clear-of-the-legs-and-head). The same upper-shin palm pin crowds the forearm at setup. |
| 19 | `seated-hip-adduction-abduction` | R hand | R thigh | 19.18 | 4.275 | **Fixed**, see [below](#arms-clear-of-the-legs-and-head). The opening thigh meets the resting hand. |
| 23 | `shin-box-switch` | R forearm | R thigh | 12.60 | 5.94 | **Fixed**, see [below](#arms-clear-of-the-legs-and-head). The returning thigh passes under the low arm during the switch. |
| 26 | `supine-lumbar-rolls` | R forearm | R shin | 10.97 | 0 | **Fixed**, see [below](#arms-clear-of-the-legs-and-head). The tucked shin presses into the forearm at the start of the roll. |

#### Arm and head support

| Rank | Clip | Source | Target | Depth (mm) | Time (s) | Likely cause |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 2 | `seated-hip-ir-liftoff` | R forearm | head | 39.41 | 4.76 | **Fixed**, see [below](#arms-clear-of-the-legs-and-head). The head drops into the forearm while both hands press on the dowel. |
| 13 | `side-supported-hip-extension-adduction` | R forearm | head | 24.53 | 0 | The lower arm bends under the head during the ankle press. [Fixed](#head-support-in-side-lying). |
| 14 | `side-supported-hip-flexion` | R forearm | head | 24.53 | 0 | The same lower-arm support runs through the head. [Fixed](#head-support-in-side-lying). |

#### Elbow toward the floor

| Rank | Clip | Source | Target | Depth (mm) | Time (s) | Likely cause |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 4 | `worlds-greatest-stretch` | L upper arm | L thigh | 35.28 | 2.88 | **Fixed**, see [below](#arms-clear-of-the-trunk). The upper arm follows the elbow down inside the lead thigh. |

#### Opposite arms meeting

| Rank | Clip | Source | Target | Depth (mm) | Time (s) | Likely cause |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 5 | `cross-body-shoulder-adduction-pails-rails` | L forearm | R forearm | 33.84 | 1.5 | The left palm pin pulls the guiding forearm across the other forearm. [Fixed](#one-arm-through-the-other). |
| 8 | `single-hip-step-bridge` | L forearm | R forearm | 27.90 | 0 | Both arms converge over the sandbag at setup. [Fixed](#one-arm-through-the-other). |
| 9 | `wrist-deviation-lift-offs` | R hand | L forearm | 27.22 | 0.35 | The moving hand runs into the opposite forearm used as a stop. [Fixed](#one-arm-through-the-other). |
| 17 | `sleeper-shoulder-ir-pails-rails` | R hand | L forearm | 21.34 | 8 | The hands stay linked as the guiding forearm rotates over the wrist. [Fixed](#one-arm-through-the-other). |
| 20 | `wrist-flexion-pails-rails` | L forearm | R hand | 18.83 | 0.5 | The guiding wrist crosses the knuckles while the hands stay linked. [Fixed](#one-arm-through-the-other). |
| 21 | `wrist-extension-passive-range-hold` | L hand | R hand | 18.43 | 7 | The supporting hand overlaps the wrist-extension hold on return. [Fixed](#one-arm-through-the-other). |
| 22 | `forearm-pronation-pails-rails` | L hand | R hand | 18.27 | 1.5 | The touch pin crowds the hands as the palm turns down. [Fixed](#one-arm-through-the-other). |
| 24 | `single-knee-to-chest` | L hand | R forearm | 12.53 | 1.25 | Both palms target the same knee and the arms converge. [Fixed](#one-arm-through-the-other). |
| 25 | `forearm-supination-pails-rails` | L hand | R hand | 12.26 | 10 | The touch pin crowds the hands as the palm turns up. [Fixed](#one-arm-through-the-other). |

#### Bent arm beside the trunk

| Rank | Clip | Source | Target | Depth (mm) | Time (s) | Likely cause |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 6 | `suspension-single-arm-lat-pull` | L forearm | trunk | 32.10 | 1.52 | **Fixed**, see [below](#arms-clear-of-the-trunk). The free arm folds against the ribs as the working arm pulls. |
| 7 | `one-arm-kettlebell-swing` | R forearm | trunk | 29.61 | 1.8 | **Fixed**, see [below](#arms-clear-of-the-trunk). The loaded arm comes tight to the trunk at the backswing. |
| 10 | `banded-horizontal-abduction-rails` | R forearm | trunk | 25.43 | 5.5 | **Fixed**, see [below](#arms-clear-of-the-trunk). The free elbow draws inward as the other hand tensions the band. |
| 11 | `split-stance-lateral-band-row` | R forearm | trunk | 25.43 | 0 | **Fixed**, see [below](#arms-clear-of-the-trunk). The free elbow rests against the waist at the start of the row. |
| 12 | `standing-banded-shoulder-distraction` | R forearm | trunk | 25.43 | 5.5 | **Fixed**, see [below](#arms-clear-of-the-trunk). The same bent free arm meets the waist during the band setup. |
| 15 | `bench-braced-side-bend` | L forearm | trunk | 23.39 | 1.52 | **Fixed**, see [below](#arms-clear-of-the-trunk). Bench support keeps the forearm in the path of the bending trunk. |
| 16 | `inferior-shoulder-self-mobilization` | R forearm | trunk | 21.74 | 3 | **Fixed**, see [below](#arms-clear-of-the-trunk). The guiding arm draws the band down close to the side. |
| 18 | `behind-back-shoulder-ir-lift-off` | R forearm | trunk | 19.36 | 5 | **Fixed**, see [below](#arms-clear-of-the-trunk). The forearm meets the back as the hand returns. |

### Sensitivity to the armpit exclusion

**The flag has changed since this survey.** `--distal-trunk` now tests the upper arm against the trunk only past 60% of the way from shoulder to elbow. Mid-arm skin more than 30 mm deep is listed separately under `look`. That leaves 13 clips over 10 mm. The [triage](arm-trunk-triage.md#scan-change) has the list and the reasons. The table below used the earlier rule, which `scan()` still applies with `midArm: true`.

In the survey, `--distal-trunk` tested all upper-arm vertices assigned to the twist bone against the trunk. The following **40** clips have a new maximum above 10 mm on that pair. Nine already appear in the main table, so the wider screen flags **57 distinct clips**. The ranks here are separate. This pass only reports an upper-arm contact if it exceeds the main peak for that clip.

Treat these as lower-confidence measurements. The twist region starts near mid-arm and can still include the axillary fold. In renders of the five highest rows, the bench brace drives the arm into the side well toward the elbow. The other four peaks sit near the armpit and are ambiguous. The clamshell shows the same fold on the **left** as the side-supported hip exercise. This explains why seven of the 15 controls gain 40 to 44 mm peaks in this pass even though the repaired right-side head supports stay clear. Review arm position and skin deformation together before changing those poses. The side-lying rows describe the clips at the time of the survey. In the current [side-lying setup](side-lying-floor.md) none of them exceeds 12 mm.

| Rank | Clip | Upper arm | Depth (mm) | Time (s) | Likely cause |
| ---: | --- | --- | ---: | ---: | --- |
| 1 | `bench-braced-side-bend` | L | 53.92 | 1.52 | **Fixed**, see [below](#arms-clear-of-the-trunk). Bench support brings the upper arm into the bending trunk. |
| 2 | `pilates-side-kick-front-and-back` | L | 49.33 | 0 | The top arm reaches across the ribs to brace on the floor. |
| 3 | `shoulder-car` | R | 47.85 | 2.7 | **Fixed**, see [below](#arms-clear-of-the-chest). The arm crosses the chest during the circle. |
| 4 | `side-lying-shoulder-clock` | L | 44.82 | 6.3 | **Fixed**, see [below](#arms-clear-of-the-chest). The reaching arm sweeps across the ribs. |
| 5 | `side-supported-hip-extension-adduction` | L | 43.95 | 0 | The top arm reaches forward over the chest. |
| 6 | `side-supported-hip-flexion` | L | 43.95 | 0 | The top arm reaches forward over the chest. |
| 7 | `side-lying-bent-knee-abduction` | L | 43.95 | 0 | The top arm reaches forward over the chest. |
| 8 | `side-lying-lateral-leg-raise` | L | 43.95 | 0 | The top arm reaches forward over the chest. |
| 9 | `side-lying-hip-ir-isometric` | L | 43.95 | 0 | The top arm reaches forward over the chest. |
| 10 | `side-lying-adduction-extension` | L | 43.95 | 1.76 | The top arm reaches forward over the chest. |
| 11 | `one-arm-kettlebell-swing` | R | 42.85 | 1.8 | **Fixed**, see [below](#arms-clear-of-the-trunk). The loaded arm returns close to the trunk. |
| 12 | `pilates-single-straight-leg-stretch` | L | 42.69 | 0 | The arms reach inward to cradle the raised calf. |
| 13 | `side-lying-hip-internal-rotation` | L | 41.31 | 0 | The top arm reaches forward over the chest. |
| 14 | `side-lying-sciatic-knee-glide` | L | 40.15 | 0 | The top arm reaches forward over the chest. |
| 15 | `side-lying-clamshell` | L | 40.15 | 0 | The top arm reaches forward over the chest. |
| 16 | `single-leg-cross-body-reach` | L | 34.42 | 2 | The reaching arm crosses the body. |
| 17 | `brush-knee` | R | 33.89 | 7.56 | **Fixed**, see [below](#arms-clear-of-the-chest). The sweeping arm passes close to the turning trunk. |
| 18 | `suspension-single-arm-lat-pull` | L | 33.66 | 1.52 | **Fixed**, see [below](#arms-clear-of-the-trunk). The free upper arm presses inward during the pull. |
| 19 | `bench-thoracic-rotation-pails-rails` | L | 32.71 | 4.41 | The trunk rotates against the braced arm. |
| 20 | `quadruped-knee-to-elbow` | R | 32.47 | 2 | The elbow folds inward during the tuck. |
| 21 | `inferior-shoulder-self-mobilization` | R | 31.85 | 3 | **Fixed**, see [below](#arms-clear-of-the-trunk). The band draw brings the elbow against the side. |
| 22 | `wrist-deviation-lift-offs` | L | 29.12 | 6.65 | The stop hand reaches across to the moving wrist. |
| 23 | `supported-hinge-rotation-reach` | L | 28.96 | 1.71 | The trunk turns under the reaching arm. |
| 24 | `boxing-jab` | R | 26.64 | 0.738 | The rear arm stays tucked during the jab. |
| 25 | `standing-stick-thoracic-opener` | L | 26.61 | 3.8 | The fixed grip draws the arm across the ribs. |
| 26 | `wrist-extension-passive-range-hold` | L | 24.55 | 2.8 | The guiding arm reaches inward to set the wrist. |
| 27 | `club-eccentric-pronation` | L | 22.78 | 0 | The elbow stays tucked during the club rotation. |
| 28 | `neutral-cervical-rotation-isometric` | R | 21.54 | 1.625 | The elbow turns inward as the hand braces the cheek. |
| 29 | `part-the-wild-horses-mane` | L | 21.28 | 1.08 | **Fixed**, see [below](#arms-clear-of-the-chest). The arms round inward before separating. |
| 30 | `supine-cross-body-reach` | R | 20.00 | 2 | The right arm reaches across the rotating chest. |
| 31 | `single-leg-diagonal-arm-sweep` | L | 19.58 | 5 | The arm sweeps across the waist. |
| 32 | `boxing-lead-foot-pivot` | R | 17.13 | 1.2 | The rear elbow stays tucked in guard. |
| 33 | `boxing-step-and-drag` | R | 17.13 | 2.04 | The rear elbow stays tucked in guard. |
| 34 | `boxing-rear-cross` | R | 17.13 | 0 | The rear elbow starts tucked in guard. |
| 35 | `forearm-supination-pails-rails` | L | 16.58 | 2 | The supporting arm crosses inward to cradle the hand. |
| 36 | `single-indian-club-mill` | R | 16.51 | 3.6 | The elbow comes inward during the mill. |
| 37 | `knees-up-cross-crunch` | L | 14.06 | 1.15 | The diagonal curl brings the arm across the trunk. |
| 38 | `prone-ball-shoulder-car` | R | 12.17 | 11.6835 | The shoulder circle brings the arm close to the ribs. |
| 39 | `adductor-twist-squat` | R | 11.70 | 4.65 | The turning trunk meets the tucked arm. |
| 40 | `banded-twist-squat` | R | 11.70 | 4.65 | The turning trunk meets the tucked arm. |

## Arms clear of the legs and head

Six clips from the survey, repaired after it was taken. Its figures stay as measured. Depth here is the scanner's largest reading at **every half frame** of the baked clip, so some peaks are higher than in the 21-pose survey. Each clip keeps its legs, trunk, head, phases, cues and timing.

| Movement | Before (mm) | After (mm) | Change |
| --- | --- | ---: | --- |
| [Tibial internal rotation](arms-clear-tibial-internal.jpg) | Right forearm 41.2 into the shin and 36.6 into the thigh. | 2.0 | The arm goes around the outside of the knee, with the elbow back beside the ribs. A `touch` pin rests the palm and fingers on the outer upper shin, with separate offsets for the start and the hold. |
| [Tibial external rotation](arms-clear-tibial-external.jpg) | Right forearm 38.4 into the shin and 28.2 into the thigh. | 2.2 | As above, fitted to the outward turn. |
| [Seated lift-off](arms-clear-dowel.jpg) | Right forearm 39.4 into the head. The forearms also cross 26.0 into each other. | 0 | Both elbows open out to the sides, clear of the face. The hands stay stacked on the dowel. The collarbones sit 4 to 8° lower, with the left one 8° further forward. |
| [Seated hip sweep](arms-clear-bench.jpg) | Right hand 19.2 into the thigh. | 0 | The right arm turns out by 3°, which moves the hand toward the edge of the bench. The fingertips stay on the pad. |
| [Shin-box switch](arms-clear-shin-box.jpg) | Forearms 17.1 into the left leg and 15.8 into the right. | 0 | Both arms reach 6° higher while seated. |
| [Rocking rolls](arms-clear-rolls.jpg) | Both forearms 11.0 into the shins. | 0 | Both arms open 3° wider. |

In the seated lift-off both elbows stay about 16 cm above the shoulders, level with the hands. The original pose had them there too: the hands rest on top of a tall dowel, and no arm angles tried in the search brought the elbows lower. A lower elbow probably needs a shorter dowel. In both tibial rotations the elbow sits about 12 cm below the shoulder.

The [tests](../../scripts/audit/self-contact.test.mjs) run the scanner on all six clips at every half frame and check that the palm and fingers stay on the shin in both tibial rotations.

## Arms clear of the trunk

Nine clips from the survey where a bent arm pressed into the trunk, or the upper arm into the lead leg. Depth is the scanner's largest reading at **every half frame** of the baked clip, with `distalTrunk` and `midArm` set so the upper arm from mid-arm down counts too. Phases, cues and timing are unchanged.

[![The pose after the fix in each of the nine movements](arms-off-trunk.jpg)](arms-off-trunk.jpg)

| Movement | Before (mm) | After (mm) | Change |
| --- | --- | ---: | --- |
| [Suspension lat pull](arms-off-trunk-suspension.jpg) | Left forearm 32.1 and upper arm 33.7 into the ribs. | 0 | The free arm hangs beside the ribs, 18° less adducted. The elbow stays bent with the hand in front of the waist. |
| [One-arm swing](arms-off-trunk-swing.jpg) | Right forearm 29.6 and upper arm 42.9 into the trunk. | 4.9 | The loaded shoulder reaches forward and the arm turns in through the backswing. The elbow bends about 3° more. |
| [Horizontal abduction](arms-off-trunk-abduction.jpg) | Right forearm 25.4. | 0 | The free elbow rests beside the waist, 15° less adducted. |
| [Lateral band row](arms-off-trunk-row.jpg) | Right forearm 25.4. | 0 | As above. |
| [Banded distraction](arms-off-trunk-distraction.jpg) | Right forearm 25.4. | 0 | As above. |
| [Bench side bend](arms-off-trunk-bench.jpg) | Left forearm 23.4 and upper arm 53.9. | 4.5 | The chest stays higher over straighter arms, with both shoulder blades wide. The left hand sits 4 cm further out. |
| [Shoulder self-mobilization](arms-off-trunk-self-mobilization.jpg) | Right forearm 21.7 and upper arm 31.9. | 0 | The right shoulder reaches forward and the elbow sits in front of the ribs. The hand keeps its path on the band, 1 cm further from the chest. |
| [Lift-off](arms-off-trunk-lift-off.jpg) | Right forearm 19.4 into the back. | 2.7 | The elbow opens by 15°, so the hand starts on the low back instead of the middle of the back. |
| [Lunge](arms-off-trunk-lunge.jpg) | Left upper arm 39.2 and forearm 37.1 into the lead leg. | 3.4 | The lead foot steps slightly wider (6.5° at the hip), so the trunk leans about 3° further toward it at the bottom. The left arm drops inside the knee to the instep and lifts back out the same way. A [later pass](#the-lunge-starts-with-both-palms-down) plants the left palm at the start and end. |

In the lunge the trunk now rises before it turns, which lifts the elbow clear. The elbow still touches the instep, which is the 3.4 mm, and never passes around the outside of the lead knee. In the swing the hips, legs and free arm are unchanged. The bell travels up to 5 cm lower through the backswing and reaches the same height at the top.

The [tests](../../scripts/audit/self-contact.test.mjs) scan all nine clips at every half frame. They also check that the lunge elbow stays inside the lead knee and reaches the instep, and that the lift-off starts with the back of the hand on the low back.

### The lunge starts with both palms down

![World's greatest stretch before and after: the left palm starts and ends on the floor](lunge-planted-start.jpg)

After the arm repair the lunge still began and ended with the left arm bent and the hand held about 280 mm above the floor. It now starts in the lunge a learner expects: both palms on the floor under the shoulders, inside the lead foot. The palm lifts about 120 mm, the arm folds, and the elbow drops to the instep on the same path as before. On the way back the arm lowers in front of the shoulder on its earlier path, the hand opens, and the palm settles onto the floor.

Phase labels, cues and timing are unchanged. Three keys were added inside existing phases: the lift at 0.35 s, the fold at 0.75 s and the arm in front of the shoulder at 5.65 s.

| Check | Result |
| --- | --- |
| Left hand, lowest point at every half frame | Never more than 0.1 mm under the floor. 0 mm at 0 s and 6.4 s. |
| Arm against the body, every half frame, with `--distal-trunk` | 3.7 mm, the upper arm passing under the lead thigh as it folds. The forearm on the instep still reads 3.4. |
| Elbow inside the lead knee to 3.05 s | Still at least 40 mm inside. |

## Arms clear of the chest

Four clips from the [arm and trunk triage](arm-trunk-triage.md) where the upper arm passed through the front or side of the chest. Depth is the scanner's largest reading at **every half frame** of the baked clip, with `--distal-trunk`. Phases, cues and timing are unchanged, and so are the trunk, legs and the other arm.

| Movement | Before (mm) | After (mm) | Change |
| --- | ---: | ---: | --- |
| [Shoulder clock](arms-clear-chest-shoulder-clock.jpg) | 48.2 | 4.9 | The left elbow rides up with the shoulder, by up to 5 cm and 10 cm toward the head, so the upper arm lies over the ribs as the shoulder blade draws back. The shoulder blade keeps its full circle. The fingertips stay at the same place on the floor. |
| [Shoulder CAR](arms-clear-chest-shoulder-car.jpg) | 48.4 | 3.9 | The shoulder reaches 5 cm further forward as the arm crosses, then settles back overhead. The arm lifts a little before it crosses, and goes 3° further across at chest height. The return follows the same path. |
| [Brush knee](arms-clear-chest-brush-knee.jpg) | 34.0 | 8.3 | The gathering shoulder rounds forward by 5 cm. The elbow moves 7 cm forward and 2.5 cm up, and the hand 3 cm forward. Both sides match. |
| [Wild horse's mane](arms-clear-chest-wild-horses-mane.jpg) | 21.6 | 0 | A smaller version of the same change for the lower arm. The shoulder and elbow move 4 cm forward and the hand 2 cm. |

The 8.3 mm left in brush knee is the raised arm pressing forward, a pose that did not change. It sits in the fold at the front of the armpit. Nothing past the middle of the upper arm enters the chest.

In the clock the left wrist bends back up to 33° to keep the hand in place under the higher elbow. It was 5° before.

The [tests](../../scripts/audit/self-contact.test.mjs) scan all four clips at every half frame and check that the clock's fingertips stay on the floor.
