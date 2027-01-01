# Figure builds

Pause **Bodyweight Squat** near the bottom. Open **Figure appearance** and switch **Figure build** between **Original**, **Fuller figure**, **Female frame**, **Softer torso**, **Fuller waist** and **Fuller legs**. The camera and playhead stay put. Try a side view with **Start pose** on, then switch to a front view. The starting figure follows the build too.

**Fuller figure**, **Female frame** and **Softer torso** change the whole body. **Fuller waist** and **Fuller legs** change one section.

| Compiled demonstrations | Fuller figure | Female frame | Softer torso | Waist | Legs | What to compare |
| --- | --- | --- | --- | --- | --- | --- |
| Bodyweight Squat, Hip-led Squat | Yes | Yes | Yes | Yes | Yes | Trunk, thighs and calves in the descent and rise |
| Kettlebell Goblet Squat (Banded) | Yes | Yes | Yes | Yes | No | Bell grip and thigh loop. The band fits the original thighs, which Fuller legs widen |
| Standing Overhead Press, Wall Slide, Shoulder CAR | Yes | Yes | Yes | Yes | Yes | Bar, wall contact and reach from the same skeleton |
| Straight and bent knee heel drops off a step | Yes | Yes | Yes | Yes | Yes | Calf outline and the forefoot on the step |
| Floor Get-Up | Yes | Yes | Yes | No | No | Hips, back and thighs on the floor, then the same figure standing |
| Prone Press-Up | Yes | Yes | Yes | No | No | Abdomen and pelvis on the floor as the trunk lifts |
| Standing Overhead Shelf Reach, Bench-Supported Kettlebell Row | Yes | Yes | Yes | No | No | Shoulder and trunk outline with the same hand on the shelf, bell and bench |
| Glute Bridge, Supine Pelvic Tilt, Dead Bug | Yes | Yes | Yes | No | No | Back and hips resting on the floor, then lifting off it |
| Bird Dog, Cat-Cow, Full Forearm Plank | Yes | Yes | Yes | No | No | Trunk outline from the side over the same hands and knees or forearms |
| Push-Up, Incline Push-Up on a Bench | Yes | Yes | Yes | No | No | Chest and abdomen above the floor or bench at the bottom |
| Pull-Up, Scapular Pull-Up, TRX Suspension Row, Single-Arm Dumbbell Row | Yes | Yes | Yes | No | No | Shoulders, back and trunk with the same grip |
| Barbell Front Squat | Yes | Yes | Yes | No | No | Bar on the shoulders, thighs and trunk at the bottom |
| Barbell Back Squat, Bench Sit to Stand | No | No | Yes | No | No | Upper back under the bar, thighs on the bench. The other two enter the support or, under the bar, leave it |
| Split Squat, Reverse Lunge, Forward Step Up, Lateral Step Up | Yes | Yes | Yes | No | No | Thighs and hips on each side as one leg takes the load |
| Barbell Romanian Deadlift, Dumbbell Stiff-Leg Deadlift, Farmer’s Walk | Yes | Yes | Yes | No | No | Hips and thighs beside the bar or dumbbells |
| Kickstand Hip Hinges | Yes | Yes | Yes | No | No | Both hands on the hips through the hinge |
| Side Lying Clamshell, Side-Lying Lateral Leg Raise, Side-Lying Bent-Knee Hip Abduction, Side-Lying Hip Internal Rotation, Side-Lying Sciatic Knee Glide | Yes | Yes | Yes | No | No | Top hand on the hip as the leg moves |
| Side-Lying Adduction into Extension, Side-Lying Hip Capsular Rotation | Yes | Yes | No | No | No | Top hand on the hip. Softer torso enters the head block in the first and the thumb sinks in the second |
| Hip CAR, Standing Calf Raise | Yes | Yes | Yes | No | No | Lifted thigh and hip, or calf outline |

A movement offers only the builds that passed on it, so **Figure build** can list one, all three or only **Original**.

**Original** restores the exact mesh. Loading a movement, opening a comparison, entering Studio or opening an anatomy cutaway uses the original build. The lat attachment and pelvic ring are fitted to that surface. Material and outfit choices are separate: clothing, joint bands and muscle regions keep the place they have on the original skin. Builds are local to the current view and do not change exported clips or shared links.

## What changes

Every build keeps the original skeleton, skin weights, shape corrections and UV coordinates. Hands, feet, height, reach and joint paths stay unchanged, except that [a hand resting on the body](#hands-resting-on-the-body) moves with the skin below it. A build illustrates a different outline. It does not simulate different limb lengths, segment mass, strength, age or movement capacity.

### Whole-body builds

Each whole-body build comes from the same CC0 MPFB source as the original figure. A [recipe](../rig/builds) lists the source targets, and the [preparation script](../scripts/prepare_figure_builds.mjs) rigs it beside a freshly prepared neutral figure. The build is the difference between the two at each vertex, added to the original surface. Target names identify source geometry only.

- **Fuller figure** mixes the source's heavier and more muscular targets: average muscle at maximum weight (0.55), maximum muscle at maximum weight (0.25) and average muscle at average weight (0.20). The surface moves up to 22 mm.
- **Female frame** swaps each `-male-` target in the original recipe for its `-female-` counterpart at the same weights and adds the smallest chest target (`mincup`, `maxfirmness`). Shoulders and waist are narrower and the hips wider. The surface moves up to 44 mm.
- **Softer torso** swaps each `-young` target in the original recipe for its `-old` counterpart at the same weights. The chest is softer, the lower abdomen and upper back are rounder and the thighs slimmer. The surface moves up to 42 mm. The fit below removes this source shape's different posture.

Two steps keep a build on the shared skeleton.

1. **Fit to the joints.** A source shape can also move where its knees, elbows and shoulders sit. Left alone, Female frame had the knee surface 45 mm from the knee joint, and Softer torso was up to 59 mm off the skeleton. The script measures how far the surface around each joint drifted and removes that along the limb and trunk. It also holds each level of a limb at its own height. Hip and shoulder width stay with the shape. After fitting, the surface sits within 2 mm of every joint.
2. **Keep the hands and feet.** Vertices on the hand, finger, foot and toe bones do not move. The change eases in over 80 mm of forearm and shin. Grips, fingertips, palms and soles are therefore identical to Original at every instant, apart from a hand resting on the body.

The viewer loads a whole-body build the first time it is chosen, about 140 KB each. It refuses a build whose vertex count or UV layout differs from the loaded figure.

### Lying and sitting on the floor

A larger build shares Original's joints, so its added surface would sink into the floor wherever Original rests on it. The viewer lays that added surface flat on the floor at each instant, like soft tissue under load. It lifts only what would pass below the floor, straight up, and never higher than Original's own surface at that point. Hands, feet and every other vertex the build leaves alone do not move. Once the region leaves the floor, the full shape returns.

Shading, clothing edges and joint bands keep their usual place. Guides, framing and the starting figure use the same flattened surface. The flattening shows contact. It does not simulate pressure, bulging or how soft a region is.

The alternative was to trim each build where it bears on the floor. One trimmed shape has to serve the whole clip, so clearing the floor in Floor Get-Up took up to 20 mm off Female frame's shape while standing too.

### Hands resting on the body

A hand on the hip is posed for Original's skin. Under a build with a fuller hip it would sink in. The viewer carries the whole hand with the skin below it instead. The wrist moves and tilts with the surface, and the elbow and shoulder turn to reach it. Finger joints and bone lengths do not change, so the hand keeps its shape. Original and hands clear of the body are untouched.

![Close views of a hand on the hip on Original and each whole-body build, before and after](figure-builds-resting-hands.jpg)

- **Finding the contact.** A hand within 30 mm of Original's skin is resting on it, and the change eases in from there. Clips cannot say so themselves. The published manifest leaves out `self_pins`, and the side-lying clips rest the hand with joint angles and have no pin. Measuring the skin needs no new data, so it works with assets already published.
- **When a build is chosen.** The viewer samples the clip six times a second, up to 90 intervals. At each sample it finds the small move and tilt that give about 150 points on each hand the same height above the build that they have above Original.
- **While it plays.** Each resting hand needs one interpolation and one two-joint arm solve per frame. No vertices are read. Original, and a movement with no resting hand, add none of this.

Moving only the skin of the hand and forearm would stretch the forearm, and everything that reads the wrist joint would disagree with the picture. Baking a clip for each build would add three clips to every movement.

Among listed movements the wrist moves by up to 23 mm.

### Waist and legs

The viewer widens the rest mesh around the waist or the middle of the thighs and calves. Each change tapers smoothly to zero before the adjoining joints.

## Coverage

`node scripts/check_figure_builds.mjs` plays each offered movement in the viewer and samples the whole rep. It compares each build with Original at the same instant and fails if a build adds more than 5 mm under the floor, into equipment, or of a hand inside the body. It fails if a resting hand is carried more than 30 mm or its change moves faster than 60 mm/s, since it would then slide over the skin. It also fails if more than 25 mm is pressed flat, since nothing deeper has been reviewed by eye, or if the rendered depth below the floor differs from the measured one by more than 1 mm. Hand depth is read within 30 mm of the surface. A hand that Original already holds about that deep, as in some hands-on-hips poses, cannot be compared, so the check fails that movement too.

| Movement | Build | Under floor, mm | Pressed flat, mm | Lifted off floor, mm | Into equipment, mm | Equipment gap, mm | Nearest hand to body, mm | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `bodyweight-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 77.0 | Pass |
| `bodyweight-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 88.5 | Pass |
| `bodyweight-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 90.4 | Pass |
| `hip-led-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 77.0 | Pass |
| `hip-led-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 88.5 | Pass |
| `hip-led-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 90.4 | Pass |
| `kettlebell-goblet-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 171.7 to 163.6 | Pass |
| `kettlebell-goblet-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 171.7 to 182.2 | Pass |
| `kettlebell-goblet-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 171.7 to 175.4 | Pass |
| `overhead-press` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 150.2 to 144.5 | Pass |
| `overhead-press` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 150.2 to 167.4 | Pass |
| `overhead-press` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 150.2 to 159.9 | Pass |
| `wall-slide` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 248.9 to 241.4 | Pass |
| `wall-slide` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 248.9 to 261.8 | Pass |
| `wall-slide` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 248.9 to 251.7 | Pass |
| `shoulder-car` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 41.6 to 33.6 | Pass |
| `shoulder-car` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 41.6 to 18.8 | Pass |
| `shoulder-car` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 41.6 to 31.3 | Pass |
| `straight-knee-heel-drop-off-a-step` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 232.9 to 223.7 | Pass |
| `straight-knee-heel-drop-off-a-step` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 232.9 to 218.6 | Pass |
| `straight-knee-heel-drop-off-a-step` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 232.9 to 216.3 | Pass |
| `bent-knee-heel-drop-off-a-step` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 231.0 to 219.3 | Pass |
| `bent-knee-heel-drop-off-a-step` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 231.0 to 219.6 | Pass |
| `bent-knee-heel-drop-off-a-step` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 231.0 to 216.5 | Pass |
| `standing-overhead-shelf-reach` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 153.8 to 142.7 | Pass |
| `standing-overhead-shelf-reach` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 153.8 to 141.5 | Pass |
| `standing-overhead-shelf-reach` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 153.8 to 138.1 | Pass |
| `bench-supported-kettlebell-row` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 123.2 to 108.2 | Pass |
| `bench-supported-kettlebell-row` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 123.2 to 131.6 | Pass |
| `bench-supported-kettlebell-row` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 123.2 to 119.3 | Pass |
| `floor-get-up` | Fuller figure | 0.0 to 0.0 | 7.8, pelvis at 11.5 s | 0.0 | 0.0 | 0.0 | 100.6 to 98.7 | Pass |
| `floor-get-up` | Female frame | 0.0 to 0.0 | 15.4, left thigh at 10.8 s | 9.4, upper back at 0.0 s | 0.0 | 0.0 | 100.6 to 101.5 | Pass |
| `floor-get-up` | Softer torso | 0.0 to 0.0 | 10.2, upper back at 0.0 s | 2.3, left forearm at 0.0 s | 0.0 | 0.0 | 100.6 to 100.3 | Pass |
| `prone-press-up` | Fuller figure | 0.3 to 0.3 | 8.9, lower trunk at 5.2 s | 0.0 | 0.9 | 0.0 | 75.8 to 68.6 | Pass |
| `prone-press-up` | Female frame | 0.3 to 0.1 | 12.7, lower trunk at 4.9 s | 18.2, thigh at 2.0 s | 0.0 | 0.0 | 75.8 to 92.7 | Pass |
| `prone-press-up` | Softer torso | 0.3 to 0.0 | 21.3, lower trunk at 5.2 s | 8.7, thigh at 2.0 s | 1.6 | 0.0 | 75.8 to 83.7 | Pass |
| `glute-bridge` | Fuller figure | 0.2 to 0.2 | 8.6, upper back at 4.3 s | 0.0 | 0.0 | 0.0 | 376.2 to 371.5 | Pass |
| `glute-bridge` | Female frame | 0.1 to 0.0 | 10.6, pelvis at 6.0 s | 10.4, upper back at 0.0 s | 0.0 | 0.0 | 376.2 to 373.1 | Pass |
| `glute-bridge` | Softer torso | 0.2 to 0.0 | 13.9, upper back at 6.0 s | 2.3, head at 0.2 s | 0.0 | 0.0 | 376.2 to 370.4 | Pass |
| `supine-pelvic-tilt` | Fuller figure | 0.0 to 0.0 | 0.1 | 0.0 | 0.0 | 0.0 | 219.8 to 209.4 | Pass |
| `supine-pelvic-tilt` | Female frame | 0.0 to 0.0 | 1.9, lower back at 2.0 s | 0.0 | 0.0 | 0.0 | 219.8 to 194.4 | Pass |
| `supine-pelvic-tilt` | Softer torso | 0.0 to 0.0 | 6.2, upper back at 1.7 s | 2.2, head at 0.3 s | 0.0 | 0.0 | 219.8 to 205.7 | Pass |
| `dead-bug` | Fuller figure | 0.0 to 0.0 | 3.2, lower back at 0.0 s | 0.0 | 0.0 | 0.0 | 324.5 to 326.1 | Pass |
| `dead-bug` | Female frame | 0.0 to 0.0 | 8.2, lower back at 0.0 s | 0.0 | 0.0 | 0.0 | 324.5 to 323.1 | Pass |
| `dead-bug` | Softer torso | 0.0 to 0.0 | 6.1, upper back at 0.0 s | 2.2, head at 0.0 s | 0.0 | 0.0 | 324.5 to 323.9 | Pass |
| `bird-dog` | Fuller figure | 0.0 to 0.0 | 1.3, right shin at 0.3 s | 0.0 | 0.0 | 0.0 | 314.5 to 316.0 | Pass |
| `bird-dog` | Female frame | 0.0 to 0.0 | 0.0 | 7.1, right shin at 0.5 s | 0.0 | 0.0 | 314.5 to 312.7 | Pass |
| `bird-dog` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 314.5 to 314.1 | Pass |
| `cat-cow` | Fuller figure | 0.0 to 0.0 | 1.4, left shin at 4.2 s | 0.0 | 0.0 | 0.0 | 305.4 to 298.0 | Pass |
| `cat-cow` | Female frame | 0.0 to 0.0 | 0.0 | 6.7, left shin at 4.2 s | 0.0 | 0.0 | 305.4 to 312.7 | Pass |
| `cat-cow` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 305.4 to 305.0 | Pass |
| `forearm-plank` | Fuller figure | 0.0 to 0.0 | 5.0, right forearm at 5.1 s | 0.0 | 0.0 | 0.0 | 191.7 to 193.2 | Pass |
| `forearm-plank` | Female frame | 0.0 to 0.0 | 0.0 | 5.0, left forearm at 4.3 s | 0.0 | 0.0 | 191.7 to 191.5 | Pass |
| `forearm-plank` | Softer torso | 0.0 to 0.0 | 0.0 | 3.9, right forearm at 4.3 s | 0.0 | 0.0 | 191.7 to 189.9 | Pass |
| `push-up` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 68.2 to 62.4 | Pass |
| `push-up` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 68.2 to 75.9 | Pass |
| `push-up` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 68.2 to 68.9 | Pass |
| `incline-push-up` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 96.2 to 90.8 | Pass |
| `incline-push-up` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 96.2 to 99.6 | Pass |
| `incline-push-up` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 96.2 to 92.2 | Pass |
| `pull-up` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 144.2 to 138.3 | Pass |
| `pull-up` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 144.2 to 161.2 | Pass |
| `pull-up` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 144.2 to 153.6 | Pass |
| `scapular-pull-up` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 258.0 to 259.6 | Pass |
| `scapular-pull-up` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 258.0 to 255.6 | Pass |
| `scapular-pull-up` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 258.0 to 258.0 | Pass |
| `trx-suspension-row` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 193.5 to 186.4 | Pass |
| `trx-suspension-row` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 193.5 to 205.4 | Pass |
| `trx-suspension-row` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 193.5 to 194.1 | Pass |
| `single-arm-dumbbell-row` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 113.3 to 98.7 | Pass |
| `single-arm-dumbbell-row` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 113.3 to 119.2 | Pass |
| `single-arm-dumbbell-row` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 113.3 to 110.7 | Pass |
| `barbell-back-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 3.8, upper back at 0.57 s | 187.6 to 178.7 | Pass |
| `barbell-front-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 1.2 | 0.0 | 132.6 to 133.3 | Pass |
| `barbell-front-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 132.6 to 135.4 | Pass |
| `barbell-front-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 8.7, right shoulder blade at 3.54 s | 132.6 to 123.5 | Pass |
| `bench-sit-to-stand` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 5.1, left thigh at 1.31 s | 175.4 to 174.3 | Pass |
| `split-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 241.0 to 227.9 | Pass |
| `split-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 241.0 to 239.0 | Pass |
| `split-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 241.0 to 230.5 | Pass |
| `reverse-lunge` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 139.2 to 127.6 | Pass |
| `reverse-lunge` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 139.2 to 139.9 | Pass |
| `reverse-lunge` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 139.2 to 136.7 | Pass |
| `forward-step-up` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 372.8 to 360.0 | Pass |
| `forward-step-up` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 372.8 to 358.0 | Pass |
| `forward-step-up` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 372.8 to 360.1 | Pass |
| `lateral-step-up` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 375.7 to 364.9 | Pass |
| `lateral-step-up` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 375.7 to 358.0 | Pass |
| `lateral-step-up` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 375.7 to 360.1 | Pass |
| `barbell-romanian-deadlift` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 113.9 to 102.6 | Pass |
| `barbell-romanian-deadlift` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 113.9 to 116.1 | Pass |
| `barbell-romanian-deadlift` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 113.9 to 110.7 | Pass |
| `dumbbell-stiff-leg-deadlift` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 100.8 to 89.8 | Pass |
| `dumbbell-stiff-leg-deadlift` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 100.8 to 93.0 | Pass |
| `dumbbell-stiff-leg-deadlift` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 100.8 to 96.0 | Pass |
| `farmers-walk` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 56.7 to 45.8 | Pass |
| `farmers-walk` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 56.7 to 49.7 | Pass |
| `farmers-walk` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 56.7 to 54.2 | Pass |
| `hip-car` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 58.5 to 55.3 | Pass |
| `hip-car` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 58.5 to 64.1 | Pass |
| `hip-car` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 58.5 to 64.2 | Pass |
| `standing-calf-raise` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 240.9 to 234.5 | Pass |
| `standing-calf-raise` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 240.9 to 252.5 | Pass |
| `standing-calf-raise` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 240.9 to 242.7 | Pass |
| `kickstand-hip-hinge` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.7 to 0.9 | Pass |
| `kickstand-hip-hinge` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.7 to 1.7 | Pass |
| `kickstand-hip-hinge` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.7 to 0.7 | Pass |
| `side-lying-clamshell` | Fuller figure | 0.0 to 0.0 | 11.9, lower right thigh at 0.0 s | 0.0 | 3.9 | 0.0 | 0.6 to 2.0 | Pass |
| `side-lying-clamshell` | Female frame | 0.0 to 0.0 | 8.9, right thigh at 0.0 s | 9.2, right upper arm at 0.0 s | 0.8 | 0.0 | 0.6 to 2.0 | Pass |
| `side-lying-clamshell` | Softer torso | 0.0 to 0.0 | 0.8 | 5.6, right forearm at 0.0 s | 0.8 | 0.1 | 0.6 to 2.6 | Pass |
| `side-lying-lateral-leg-raise` | Fuller figure | 0.0 to 0.0 | 10.5, right upper arm at 0.0 s | 0.0 | 3.9 | 0.0 | 0.3 to 0.9 | Pass |
| `side-lying-lateral-leg-raise` | Female frame | 0.0 to 0.0 | 7.7, right thigh at 0.0 s | 9.2, right upper arm at 0.0 s | 0.8 | 0.0 | 0.3 to 1.0 | Pass |
| `side-lying-lateral-leg-raise` | Softer torso | 0.0 to 0.0 | 0.6 | 5.6, right forearm at 0.0 s | 0.8 | 0.1 | 0.3 to 1.0 | Pass |
| `side-lying-bent-knee-abduction` | Fuller figure | 0.0 to 0.0 | 13.1, lower right thigh at 0.0 s | 0.0 | 3.9 | 0.0 | 1.0 to 1.0 | Pass |
| `side-lying-bent-knee-abduction` | Female frame | 0.0 to 0.0 | 6.3, right shin at 0.0 s | 9.2, right upper arm at 0.0 s | 0.8 | 0.0 | 1.0 to 0.9 | Pass |
| `side-lying-bent-knee-abduction` | Softer torso | 0.0 to 0.0 | 2.1, right thigh at 0.0 s | 5.6, right forearm at 0.0 s | 0.8 | 0.1 | 1.0 to 1.7 | Pass |
| `side-lying-adduction-extension` | Fuller figure | 0.0 to 0.0 | 11.6, lower right thigh at 4.0 s | 0.0 | 4.0 | 0.1 | 3.3 to 2.2 | Pass |
| `side-lying-adduction-extension` | Female frame | 0.0 to 0.0 | 7.1, right shin at 3.4 s | 9.5, right upper arm at 4.0 s | 4.4 | 0.2 | 3.3 to 1.1 | Pass |
| `side-lying-hip-internal-rotation` | Fuller figure | 0.0 to 0.0 | 10.5, right upper arm at 0.0 s | 0.0 | 3.9 | 0.0 | 3.0 to 2.5 | Pass |
| `side-lying-hip-internal-rotation` | Female frame | 0.0 to 0.0 | 7.0, right thigh at 0.0 s | 9.2, right upper arm at 0.0 s | 0.8 | 0.0 | 3.0 to 0.2 | Pass |
| `side-lying-hip-internal-rotation` | Softer torso | 0.0 to 0.0 | 0.0 | 5.6, right forearm at 0.0 s | 0.8 | 0.1 | 3.0 to 1.5 | Pass |
| `side-lying-hip-capsular-car` | Fuller figure | 0.0 to 0.0 | 10.5, right upper arm at 0.0 s | 0.0 | 3.9 | 0.0 | 0.9 to 1.2 | Pass |
| `side-lying-hip-capsular-car` | Female frame | 0.0 to 0.0 | 7.6, right thigh at 0.0 s | 9.2, right upper arm at 0.0 s | 0.8 | 0.0 | 0.9 to 0.8 | Pass |
| `side-lying-sciatic-knee-glide` | Fuller figure | 0.0 to 0.0 | 10.5, right upper arm at 0.0 s | 0.0 | 3.9 | 0.0 | 3.8 to 2.9 | Pass |
| `side-lying-sciatic-knee-glide` | Female frame | 0.0 to 0.0 | 7.7, right thigh at 0.0 s | 9.2, right upper arm at 0.0 s | 0.8 | 0.0 | 3.8 to 1.8 | Pass |
| `side-lying-sciatic-knee-glide` | Softer torso | 0.0 to 0.0 | 0.0 | 5.6, right forearm at 0.0 s | 0.8 | 0.1 | 3.8 to 3.3 | Pass |

Each range reads Original to build. "Nearest hand" is the smallest distance over the rep from a hand to the changed surface elsewhere on the body. Hands that rest on the body are listed under **Hand depth**. No other hand entered the body. "Pressed flat" is the most added surface the floor holds up at any instant. "Lifted off floor" is the largest gap where Original rests and a slimmer build does not. The check reports it without a limit.

**Equipment gap** shows the largest increase in clearance over the rep. At each sample, the check finds each body region's nearest skin vertex to each visible equipment mesh. If Original is less than 5 mm from the mesh, it subtracts Original's distance from the build's distance at that instant. The nearest vertex can change within the region. A hand still gripping the bar cannot hide a gap at the upper back.

The check fails if the added gap exceeds 10 mm. The largest increase among listed builds is 8.7 mm. Female frame loses upper-back support in Barbell Back Squat and Hip Thrust, adding 12.3 and 14.2 mm respectively.

**Hand depth.** The check reads hand depth within 30 mm of the surface, along the normal of the nearest skin vertex. Where the skin is coarse or folds, such as a bent hip, that reads deeper than the hand really sits. In `seated-shin-grab-stretch` it reads 13 to 14 mm on Original, while the distance to the skin triangles is at most 4 mm. In `kickstand-hip-hinge` it reads about 7 mm and the triangles give at most 3 mm. Compare a build with Original rather than reading the depth alone.

Depth of the resting hand, with the hand left where Original has it and then carried with the build:

| Movement | Build | Original, mm | Build, hand left in place, mm | Build, hand carried, mm | Wrist moves, mm |
| --- | --- | --- | --- | --- | --- |
| `kickstand-hip-hinge` | Fuller figure | 6.6 | not remeasured | 5.0 | 11.0 |
| `kickstand-hip-hinge` | Female frame | 7.6 | not remeasured | 4.5 | 19.0 |
| `kickstand-hip-hinge` | Softer torso | 7.4 | not remeasured | 4.7 | 16.3 |
| `side-lying-clamshell` | Fuller figure | 3.2 | 14.5 | 4.9 | 8.3 |
| `side-lying-clamshell` | Female frame | 5.4 | 14.5 | 2.9 | 23.2 |
| `side-lying-clamshell` | Softer torso | 3.5 | 20.8 | 8.0 | 22.1 |
| `side-lying-lateral-leg-raise` | Fuller figure | 5.5 | 14.0 | 6.0 | 9.1 |
| `side-lying-lateral-leg-raise` | Female frame | 6.0 | 23.2 | 5.8 | 21.1 |
| `side-lying-lateral-leg-raise` | Softer torso | 6.0 | 21.9 | 5.9 | 16.6 |
| `side-lying-bent-knee-abduction` | Fuller figure | 4.4 | 20.9 | 5.3 | 14.9 |
| `side-lying-bent-knee-abduction` | Female frame | 6.4 | 16.9 | 6.0 | 20.6 |
| `side-lying-bent-knee-abduction` | Softer torso | 5.8 | 17.9 | 4.9 | 16.1 |
| `side-lying-adduction-extension` | Fuller figure | 3.6 | 13.2 | 5.0 | 7.9 |
| `side-lying-adduction-extension` | Female frame | 5.3 | 14.5 | 4.8 | 21.2 |
| `side-lying-hip-internal-rotation` | Fuller figure | 4.0 | 13.2 | 4.8 | 9.5 |
| `side-lying-hip-internal-rotation` | Female frame | 4.5 | 15.1 | 4.0 | 20.6 |
| `side-lying-hip-internal-rotation` | Softer torso | 4.1 | 20.7 | 7.6 | 17.6 |
| `side-lying-hip-capsular-car` | Fuller figure | 4.7 | 13.8 | 5.7 | 10.8 |
| `side-lying-hip-capsular-car` | Female frame | 6.3 | 25.1 | 5.8 | 22.6 |
| `side-lying-sciatic-knee-glide` | Fuller figure | 4.9 | 14.2 | 5.7 | 8.9 |
| `side-lying-sciatic-knee-glide` | Female frame | 4.0 | 14.5 | 4.1 | 18.4 |
| `side-lying-sciatic-knee-glide` | Softer torso | 4.7 | 21.0 | 7.7 | 16.7 |

### Checked and not offered

"Fails" means the contact check reports it. The rest pass the check. They were rendered against Original at the same locked cameras and left out because the renders or a direct measurement showed the contact was wrong.

| Movement | Build | Reason |
| --- | --- | --- |
| `seated-shin-grab-stretch` | All three | Fails: the left hand slides between the trunk and the thigh as the figure turns. Following the skin there carries it 28.8, 45.7 and 57.5 mm, at 97 to 229 mm/s |
| `side-lying-hip-capsular-car` | Softer torso | Fails: the thumb goes 5.1 mm deeper into the crease of the hip |
| `side-lying-adduction-extension` | Softer torso | Fails: the head enters the block by 6.5 mm |
| `side-lying-hip-ir-isometric` | All three | Fails: the lower thigh enters the yoga block by 11.8, 25.4 and 10.9 mm |
| `wall-reach-hip-hinge` | All three | Fails: hips enter the wall by 7.9, 15.5 and 6.7 mm. The hands on the hips pass |
| `hip-thrust` | Fuller figure, Softer torso | Fails: upper back enters the bench by 7.5 and 24.5 mm |
| `hip-thrust` | Female frame | Fails. The upper back stays at least 10.5 mm above the bench. The largest increase over Original is 14.2 mm at 2.56 s |
| `barbell-back-squat` | Fuller figure | Fails: upper back enters the bar by 7.7 mm |
| `barbell-back-squat` | Female frame | Fails. The bar stays at least 13.8 mm off the back. The largest increase over Original is 12.3 mm at 2.83 s |
| `bench-sit-to-stand` | Fuller figure, Female frame | Fails: thighs enter the bench by 6.5 and 17.1 mm |

Values follow the order Fuller figure, Female frame, Softer torso.

A neighbouring region can still support a bar when one region moves away. For example, Softer torso adds 8.7 mm at the right shoulder blade in `barbell-front-squat`. Direct measurements put the nearest point on Softer torso 5.5 mm from the bar in `barbell-back-squat` and 8.1 mm in `barbell-front-squat` (Original 1.7 and 3.7 mm), and within 3.5 mm of the seat in `bench-sit-to-stand`. Builds with more than 10 mm of absolute clearance at a load-bearing support were left out.

## Still needs work

- **Slimmer regions.** Female frame's upper back sits up to 9.4 mm above the floor when lying in Floor Get-Up, and its knees up to 7.1 mm above it in Bird Dog and Cat-Cow. Closing those gaps, and the larger ones that keep a build unlisted, needs the pose solved again for the build.
- **Benches and other supports.** Only the floor presses a build flat. A build that enters a bench, bar or wall by more than 5 mm still fails the check. This limits the builds available for Hip Thrust, Bench Sit to Stand and Barbell Back Squat.
- **Hands in a fold.** A hand is carried as one piece. Where it sits deep between two parts of the body, as in Seated Shin Grab, the whole arm needs to be solved again for the build.
- **Equipment contact.** The check measures separation but cannot tell which regions carry load. Review the reported region and time to see whether the build has lost support or shifted contact to a nearby region.
- **Other movements.** To check another movement, run the script with its ID. `node scripts/check_figure_builds.mjs bulgarian-split-squat`.
- **Body against body.** The check covers hands. Thigh against trunk and upper arm against chest were reviewed by eye, not measured.
- **Different proportions.** Longer or shorter limbs and a different reach need a refitted skeleton and clips solved again. [The feasibility study](research/full-body-feasibility.md) lists those gates.
- **Other source targets.** Three recipes are prepared. Another needs the same fit, contact check and review of the neck, armpits and folds before it is offered.

## Embedding

After loading a clip, use the supported values for that viewer.

```ts
const available = viewer.getFigureBuilds();
if (available.includes("fuller")) viewer.setFigureBuild("fuller");
const active = viewer.getFigureBuild();
viewer.setFigureBuild("original");
```

An unsupported selection returns `false` and leaves the current figure intact. A whole-body build reports as active at once and appears when it has loaded. If it cannot load, the figure and `getFigureBuild()` return to the previous build.

## Adding a build or movement

Add a recipe to `rig/builds/` and run `node scripts/prepare_figure_builds.mjs`. It needs Blender and the MPFB data described in [the rig notes](../rig/README.md). On another machine the existing builds can come out a few thousandths of a millimetre different. Commit only the build you added. Then list the movements that pass `scripts/check_figure_builds.mjs` in [`motions.json`](../viewer/src/figure-builds/motions.json), and review hand and foot contacts, equipment fit and clothing through the whole range.
