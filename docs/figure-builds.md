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

**Original** restores the exact mesh. Loading a movement, opening a comparison, entering Studio or opening an anatomy cutaway uses the original build. The lat attachment and pelvic ring are fitted to that surface. Material and outfit choices are separate: clothing, joint bands and muscle regions keep the place they have on the original skin. Builds are local to the current view and do not change exported clips or shared links.

## What changes

Every build keeps the original skeleton, skin weights, shape corrections and UV coordinates. Hands, feet, height, reach and joint paths stay unchanged. A build illustrates a different outline. It does not simulate different limb lengths, segment mass, strength, age or movement capacity.

### Whole-body builds

Each whole-body build comes from the same CC0 MPFB source as the original figure. A [recipe](../rig/builds) lists the source targets, and the [preparation script](../scripts/prepare_figure_builds.mjs) rigs it beside a freshly prepared neutral figure. The build is the difference between the two at each vertex, added to the original surface. Target names identify source geometry only.

- **Fuller figure** mixes the source's heavier and more muscular targets: average muscle at maximum weight (0.55), maximum muscle at maximum weight (0.25) and average muscle at average weight (0.20). The surface moves up to 22 mm.
- **Female frame** swaps each `-male-` target in the original recipe for its `-female-` counterpart at the same weights and adds the smallest chest target (`mincup`, `maxfirmness`). Shoulders and waist are narrower and the hips wider. The surface moves up to 44 mm.
- **Softer torso** swaps each `-young` target in the original recipe for its `-old` counterpart at the same weights. The chest is softer, the lower abdomen and upper back are rounder and the thighs slimmer. The surface moves up to 42 mm. The fit below removes this source shape's different posture.

Two steps keep a build on the shared skeleton.

1. **Fit to the joints.** A source shape can also move where its knees, elbows and shoulders sit. Left alone, Female frame had the knee surface 45 mm from the knee joint, and Softer torso was up to 59 mm off the skeleton. The script measures how far the surface around each joint drifted and removes that along the limb and trunk. It also holds each level of a limb at its own height. Hip and shoulder width stay with the shape. After fitting, the surface sits within 2 mm of every joint.
2. **Keep the hands and feet.** Vertices on the hand, finger, foot and toe bones do not move. The change eases in over 80 mm of forearm and shin. Grips, fingertips, palms and soles are therefore identical to Original at every instant.

The viewer loads a whole-body build the first time it is chosen, about 140 KB each. It refuses a build whose vertex count or UV layout differs from the loaded figure.

### Lying and sitting on the floor

A larger build shares Original's joints, so its added surface would sink into the floor wherever Original rests on it. The viewer lays that added surface flat on the floor at each instant, like soft tissue under load. It lifts only what would pass below the floor, straight up, and never higher than Original's own surface at that point. Hands, feet and every other vertex the build leaves alone do not move. Once the region leaves the floor, the full shape returns.

Shading, clothing edges and joint bands keep their usual place. Guides, framing and the starting figure use the same flattened surface. The flattening shows contact. It does not simulate pressure, bulging or how soft a region is.

The alternative was to trim each build where it bears on the floor. One trimmed shape has to serve the whole clip, so clearing the floor in Floor Get-Up took up to 20 mm off Female frame's shape while standing too.

### Waist and legs

The viewer widens the rest mesh around the waist or the middle of the thighs and calves. Each change tapers smoothly to zero before the adjoining joints.

## Coverage

`node scripts/check_figure_builds.mjs` plays each offered movement in the viewer and samples the whole rep. It compares each build with Original at the same instant and fails if a build adds more than 5 mm under the floor, into equipment, or of a hand inside the body. It also fails if more than 25 mm is pressed flat, since nothing deeper has been reviewed by eye, or if the rendered depth below the floor differs from the measured one by more than 1 mm. Hand depth is read within 30 mm of the surface. A hand that Original already holds about that deep, as in some hands-on-hips poses, cannot be compared, so the check fails that movement too.

| Movement | Build | Under floor, mm | Pressed flat, mm | Lifted off floor, mm | Into equipment, mm | Nearest hand to body, mm | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `bodyweight-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 77.0 | Pass |
| `bodyweight-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 88.5 | Pass |
| `bodyweight-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 90.4 | Pass |
| `hip-led-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 77.0 | Pass |
| `hip-led-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 88.5 | Pass |
| `hip-led-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 89.3 to 90.4 | Pass |
| `kettlebell-goblet-squat` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 171.7 to 163.6 | Pass |
| `kettlebell-goblet-squat` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 171.7 to 182.2 | Pass |
| `kettlebell-goblet-squat` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 171.7 to 175.4 | Pass |
| `overhead-press` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 150.2 to 144.5 | Pass |
| `overhead-press` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 150.2 to 167.4 | Pass |
| `overhead-press` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 150.2 to 159.9 | Pass |
| `wall-slide` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 248.9 to 241.4 | Pass |
| `wall-slide` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 248.9 to 261.8 | Pass |
| `wall-slide` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 248.9 to 251.7 | Pass |
| `shoulder-car` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 41.6 to 33.6 | Pass |
| `shoulder-car` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 41.6 to 18.8 | Pass |
| `shoulder-car` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 41.6 to 31.3 | Pass |
| `straight-knee-heel-drop-off-a-step` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 232.9 to 223.7 | Pass |
| `straight-knee-heel-drop-off-a-step` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 232.9 to 218.6 | Pass |
| `straight-knee-heel-drop-off-a-step` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 232.9 to 216.3 | Pass |
| `bent-knee-heel-drop-off-a-step` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 231.0 to 219.3 | Pass |
| `bent-knee-heel-drop-off-a-step` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 231.0 to 219.6 | Pass |
| `bent-knee-heel-drop-off-a-step` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 231.0 to 216.5 | Pass |
| `standing-overhead-shelf-reach` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 153.8 to 142.7 | Pass |
| `standing-overhead-shelf-reach` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 153.8 to 141.5 | Pass |
| `standing-overhead-shelf-reach` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 153.8 to 138.1 | Pass |
| `bench-supported-kettlebell-row` | Fuller figure | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 123.2 to 108.2 | Pass |
| `bench-supported-kettlebell-row` | Female frame | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 123.2 to 131.6 | Pass |
| `bench-supported-kettlebell-row` | Softer torso | 0.0 to 0.0 | 0.0 | 0.0 | 0.0 | 123.2 to 119.3 | Pass |
| `floor-get-up` | Fuller figure | 0.0 to 0.0 | 7.8, pelvis at 11.5 s | 0.0 | 0.0 | 100.6 to 98.7 | Pass |
| `floor-get-up` | Female frame | 0.0 to 0.0 | 15.4, left thigh at 10.8 s | 9.4, upper back at 0.0 s | 0.0 | 100.6 to 101.5 | Pass |
| `floor-get-up` | Softer torso | 0.0 to 0.0 | 10.2, upper back at 0.0 s | 2.3, left forearm at 0.0 s | 0.0 | 100.6 to 100.3 | Pass |
| `prone-press-up` | Fuller figure | 0.0 to 0.0 | 11.2, lower trunk at 5.2 s | 0.0 | 0.0 | 86.2 to 78.9 | Pass |
| `prone-press-up` | Female frame | 0.0 to 0.0 | 13.1, lower trunk at 0.3 s | 0.0 | 0.0 | 86.2 to 103.7 | Pass |
| `prone-press-up` | Softer torso | 0.0 to 0.0 | 22.5, lower trunk at 0.2 s | 0.0 | 0.0 | 86.2 to 93.1 | Pass |

Each range reads Original to build. "Nearest hand" is the smallest distance over the rep from a hand to the changed surface elsewhere on the body. No hand entered the body in any row. "Pressed flat" is the most added surface the floor holds up at any instant. "Lifted off floor" is the largest gap where Original rests and a slimmer build does not. The check reports it without a limit.

Other floor movements measured but not offered yet. Each figure is how far the build would sink without flattening, and the region that reaches deepest:

| Movement | Fuller figure | Female frame | Softer torso |
| --- | --- | --- | --- |
| `glute-bridge` | 6.1 mm, upper back | 0.6 mm | 5.2 mm, upper back |
| `supine-pelvic-tilt` | 0.1 mm | 1.9 mm, lower back | 6.2 mm, upper back |
| `side-lying-clamshell` | 15.5 mm, upper arm | 13.7 mm, thigh | 7.4 mm, thigh |
| `seated-shin-grab-stretch` | 12.4 mm, thigh | 5.0 mm, shin | 0.0 mm |
| `bird-dog` | 4.4 mm, shin | 0.0 mm | 2.9 mm, shin |
| `cat-cow` | 1.4 mm, shin | 0.0 mm | 0.0 mm |

Hands and knees movements stay within the 5 mm limit even without flattening. Lying and sitting ones usually do not. With flattening, all six pass. Slimmer builds leave gaps instead: Female frame's supporting arm sits 15.2 mm above the floor in `side-lying-clamshell`, and its knees 7.0 mm above it in `bird-dog`.

## Still needs work

- **More floor work.** Two floor movements are offered. The others above need their own renders reviewed before they are listed.
- **Slimmer regions.** Female frame's upper back sits up to 9.4 mm above the floor when lying in Floor Get-Up, while the head and hips rest on it. Closing that gap needs the pose solved again for the build.
- **Benches and other supports.** Only the floor presses a build flat. A build that enters a bench, box or wall by more than 5 mm still fails the check.
- **Other movements.** Only the movements above were measured. Run the script with a movement ID to qualify another: `node scripts/check_figure_builds.mjs barbell-back-squat`.
- **Body against body.** The check covers hands. Thigh against trunk and upper arm against chest were reviewed by eye in the squat, press, reach and row, not measured.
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
