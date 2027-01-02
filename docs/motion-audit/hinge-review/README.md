# Hinge and split squat clips: five playback fixes

Five clips read differently in playback from the movement they name. Each one is re-authored here. Sizes are in mm and left and right are the figure's. "Off balance" is the distance from the estimated centre of mass to the edge of the skin touching the floor, and 0 means the mass is over the feet.

| Clip | What was off | What changed |
| --- | --- | --- |
| [`alternating-loaded-hip-hinges`](#alternating-loaded-hip-hinges) | Two dumbbells, feet wide, a side shift with both feet flat | One dumbbell held at the chest. Feet level and hip-width. A deep hinge over one leg with the other heel raised, a full stand, then the heels swap |
| [`kickstand-hip-hinge`](#kickstand-hip-hinge) | Shallower and quicker than the kickstand dumbbell hinge beside it in the library | Same stance, depth, trunk line and timing as that clip. Hands stay on the hips |
| [`kickstand-kettlebell-deadlift`](#kickstand-kettlebell-deadlift) | Chest dropped forward with little hip travel, 107 off balance at the bottom | Same stance, depth, trunk line and timing as the kickstand dumbbell hinge. Kettlebell stays in the left hand |
| [`dumbbell-stiff-leg-deadlift`](#dumbbell-stiff-leg-deadlift) | Legs leaned back as one piece while the trunk tipped | The hips lead, the knees bend and the shins stay close to upright. Shown as "Dumbbell Deadlift" |
| [`dumbbell-split-squat-slow-lowering`](#dumbbell-split-squat-slow-lowering) | Started between the feet and dropped straight down, hips drifting forward | Starts over the front leg and lowers with the hips travelling back |

Ids and file names are unchanged. All five keep `teaching.status: "draft"`.

## Needs a pick

These change whole-body posture or support, so they wait for a pick before merge.

1. **Chest hold in the alternating hinge.** The rig has no mode for one dumbbell shared by two hands. The right hand grips the handle of an upright dumbbell and the left palm rests under the lower head. A cupped two-hand hold needs a new accessory mode in the viewer and schema, so it is not part of this change. That mode was built later. The clip now holds the dumbbell [level across the chest by its ends](../dumbbell-end-hold/README.md).
2. **Stance in the alternating hinge.** "In line with the standing leg" is read as feet level and hip-width, ankles 262 apart, with the pelvis 70 toward the standing foot. The old clip stood 578 apart. A staggered stance is the other reading. It cannot swap sides with planted feet.
3. **Centre moment in the alternating hinge.** Between sides the figure stands tall on two flat feet for an instant. The loop is 11.2 s, up from 6.
4. **Kickstand stance.** Both kickstand clips now use the staggered stance of the kickstand dumbbell hinge, rear toes level with the front heel. The hip hinge had an earlier pick for [feet hip width](../posture-options/README.md#kickstand-hip-hinge).
5. **Knee bend in the dumbbell deadlift.** 32° at the bottom, up from 12°.
6. **Trunk lean in the split squat.** 9° at the top and 27° at the bottom.

## alternating-loaded-hip-hinges

![Before and after from the left side and the front](alternating-loaded-hip-hinges.jpg)

| | Before | After |
| --- | --- | --- |
| Load | A dumbbell in each hand, held in front | One dumbbell at the chest, 12 off the sternum |
| Ankles apart | 578 | 262 |
| Raised heel | None | 47 |
| Hips back at the bottom | 33 | 194 |
| Off balance | 0 | 0 |

The hinge matches the kickstand dumbbell hinge: pelvis tilt 58°, standing hip 93°, knee 35°. The dumbbell clears the thighs by 107 at the bottom and the head by 107 or more. No hand or forearm crosses the other, and the supporting palm sits 1.6 under the lower head.

![One loop at 1x from the front quarter](playback-alternating-loaded-hip-hinges.jpg)

## kickstand-hip-hinge

The top row is the kickstand dumbbell hinge, the clip to match.

![Reference, then before and after from the left side and the front](kickstand-hip-hinge.jpg)

| | Before | After | Reference |
| --- | --- | --- | --- |
| Length, s | 3.8 | 6.133 | 6.133 |
| Bottom at, s | 1.5 | 2.667 | 2.667 |
| Hips back | 105 | 192 | 192 |
| Hips lower by | 40 | 91 | 91 |
| Off balance | 0 | 0 | 0 |

Both hands rest on the hips through the rep. The left arm mirrors the reference clip's right arm.

![One rep at 1x from the left](playback-kickstand-hip-hinge.jpg)

## kickstand-kettlebell-deadlift

![Reference, then before and after from the left side and the front](kickstand-kettlebell-deadlift.jpg)

| | Before | After |
| --- | --- | --- |
| Length, s | 4.4 | 6.133 |
| Hips back | 31 | 192 |
| Off balance at the bottom | 107 | 0 |
| Bell to the leg, closest | 50 | 39 |

The right hand now rests on the hip, as in the reference clip, in place of a hanging fist.

![One rep at 1x from the left](playback-kickstand-kettlebell-deadlift.jpg)

## dumbbell-stiff-leg-deadlift

![Before and after from the right side and the front quarter](dumbbell-stiff-leg-deadlift.jpg)

| | Before | After |
| --- | --- | --- |
| Hips back at 0.8 s | 71 | 128 |
| Hips back at the bottom | 256 | 254 |
| Knee bend at the bottom | 12° | 32° |
| Shin lean back at the bottom | 14° | 4° |
| Weights ahead of the ankles | 116 | 111 |

The display name is "Dumbbell Deadlift". The description, cues and teaching text describe a hinge with soft knees.

This clip is the original for the draft example "Low back rounds". The example keeps its numbers and still passes its test. B still rounds the low back and sends the hips back 42 less than A.

![A and B before and after](dumbbell-stiff-leg-deadlift-low-back-rounds.jpg)

![One rep at 1x from the right](playback-dumbbell-stiff-leg-deadlift.jpg)

## dumbbell-split-squat-slow-lowering

![Before and after from the right side and the front quarter](dumbbell-split-squat-slow-lowering.jpg)

| | Before | After |
| --- | --- | --- |
| Pelvis ahead of the midpoint between the ankles at the start | 44 | 150 |
| Hip travel while lowering | 85 forward | 121 back |
| Front shin lean at the bottom | about 38° | about 22° |
| Off balance | 0 | 0 |

The cue for the descent is "Sit your hips back and lower slowly over your front foot."

![One rep at 1x from the right](playback-dumbbell-split-squat-slow-lowering.jpg)

## Checks

- `make validate` passes with no new timing warnings.
- The five clips were recompiled and the audit tests pass, with new key times in the [hinge support](../../../scripts/audit/hinge-support.test.mjs), [self-contact](../../../scripts/audit/self-contact.test.mjs), [speed change](../../../scripts/audit/speed-changes.test.mjs) and [sudden start](../../../scripts/audit/floating-knees.test.mjs) tests.
- Largest speed change between frames, in mm/s: 240, 135, 135, 162 and 51 in the order above. The limit used elsewhere is 350.
- The figure builds offered for the kickstand hip hinge and the dumbbell deadlift still pass `scripts/check_figure_builds.mjs`.
- Each clip was played through at 1x in a headless viewer. The strips above are frames from that playback.
