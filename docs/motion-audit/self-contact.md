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
| [Clamshell](hands-on-skin-clamshell.jpg) | The right forearm passes through the head (57 mm) and the wrist sits 9 mm inside it. | The head rests on the forearm, which lies on the floor. The hand is clear of the head. | The arm and neck angles of the [side-lying sciatic glide](../../motions/side-lying-sciatic-knee-glide.json). Since replaced by [the upper-arm support](#head-support-in-side-lying). |
| [Shin grab](hands-on-skin-shin-grab.jpg) | The left hand sinks 43 mm into the hip and thigh. | At most 4 mm, on the way in and through the turn. | `touch` pins with fitted arm and wrist angles. The hand approaches from further out. |
| [Kickstand hinge](hands-on-skin-kickstand.jpg) | Both hands sink into the hips, 42 mm on the left and 44 mm on the right. | At most 2 mm, with palm and fingers on the skin through the hinge. | `touch` pins with separate offsets for standing and the bottom of the hinge. |
| [Ball-squeeze hinge](hands-on-skin-ball-squeeze.jpg) | The free right hand sinks 50 mm into the hip. | At most 3 mm. | A `touch` pin whose offset and wrist angles follow the pelvis from standing to the bottom. |
| [Dumbbell hinge](hands-on-skin-dumbbell.jpg) | The free right hand sinks 42 mm into the hip. | At most 2 mm. | As above. The hand holding the weight was already clear. |
| [Wall hinge](hands-on-skin-wall-reach.jpg) | Both hands sink 41 mm into the hips. | At most 3 mm. Hands and elbows stay at least 50 mm from the wall. | `touch` pins with separate offsets for standing and the tap. |
| [Side bridge](hands-on-skin-side-bridge.jpg) | The top hand sinks 36 mm into the hip. | At most 1 mm. | A `touch` pin with separate offsets for the start and the hold. |
| [Standing extension](hands-on-skin-lumbar-extension.jpg) | Both hands sink 36 mm into the hips. | At most 2 mm. | `touch` pins with separate offsets for upright and leaning back. |

## Head support in side lying

Six more side-lying clips ran the lower forearm through the head. [Two supports were compared](head-support-options.jpg) on the clamshell, with the same trunk and legs:

| Support | Neck side bend | Contact |
| --- | --- | --- |
| (a) Head on the bent forearm | 33.8° | The forearm lies on the floor and points behind the head. |
| **(b) Head on the upper arm, used in all seven clips** | 25.9° | The arm reaches overhead along the floor, palm up. The head rests just above the elbow. |

Depth is the largest distance inside the skin triangles over the whole forearm and hand, at every half frame. After the change neither enters the body in any clip. The nearest forearm skin is at least 12 mm away.

| Movement | Forearm in the head before | Neck side bend toward the floor, before to after |
| --- | --- | --- |
| [Clamshell](head-support-clamshell.jpg) | 0 mm | 33.8° to 25.9° |
| [External rotation](head-support-external-rotation.jpg) | 70 mm, and the hand 9 mm | 23° to 25.9° |
| [Adduction into extension](head-support-adduction-extension.jpg) | 25 mm | 0° to 22.6° |
| [Bent-knee abduction](head-support-bent-knee-abduction.jpg) | 25 mm | 0° to 16.1° |
| [Hip internal rotation](head-support-hip-internal-rotation.jpg) | 25 mm | 0° to 22.5° |
| [Hip internal rotation isometric](head-support-hip-ir-isometric.jpg) | 25 mm | 0° to 24.5° |
| [Lateral leg raise](head-support-lateral-leg-raise.jpg) | 25 mm | 0° to 16.9° |

In the five clips that started at 0°, only the forearm inside the head held it up, so the neck now bends to bring the head down to the arm. In bent-knee abduction only the lower foot touched the floor, and the arm hovered 22 mm above it. The lower leg now sits 2.5° closer to the trunk line, which brings the shoulder and arm down too. In four clips the lower hip still sits 35 to 53 mm above the floor, as it did before (35 to 77 mm).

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
