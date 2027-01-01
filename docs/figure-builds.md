# Figure builds

Pause **Bodyweight Squat** near the bottom. Open **Figure appearance** and switch **Figure build** between **Original**, **Fuller figure**, **Female frame**, **Softer torso**, **Fuller waist** and **Fuller legs**. The camera and playhead stay put. Try a side view with **Start pose** on, then switch to a front view. The starting figure follows the build too.

**Fuller figure**, **Female frame** and **Softer torso** change the whole body. **Fuller waist** and **Fuller legs** change one section.

| Compiled demonstrations | Fuller figure | Female frame | Softer torso | Waist | Legs | What to compare |
| --- | --- | --- | --- | --- | --- | --- |
| Bodyweight Squat, Hip-led Squat | Yes | Yes | Yes | Yes | Yes | Trunk, thighs and calves in the descent and rise |
| Kettlebell Goblet Squat (Banded) | Yes | Yes | Yes | Yes | Yes | Bell grip and thigh loop |
| Standing Overhead Press, Wall Slide, Shoulder CAR | Yes | Yes | Yes | Yes | Yes | Bar, wall contact and reach from the same skeleton |
| Straight and bent knee heel drops off a step | Yes | Yes | Yes | Yes | Yes | Calf outline and the forefoot on the step |
| Floor Get-Up | Yes | Yes | Yes | Yes | Yes | Hips, back and thighs on the floor, then the same figure standing |
| Prone Press-Up | Yes | Yes | Yes | Yes | Yes | Abdomen and pelvis on the floor as the trunk lifts |
| Standing Overhead Shelf Reach, Bench-Supported Kettlebell Row | Yes | Yes | Yes | Yes | Yes | Shoulder and trunk outline with the same hand on the shelf, bell and bench |
| Glute Bridge, Supine Pelvic Tilt, Dead Bug | Yes | Yes | Yes | Yes | Yes | Back and hips resting on the floor, then lifting off it |
| Bird Dog, Cat-Cow, Full Forearm Plank | Yes | Yes | Yes | Yes | Yes | Trunk outline from the side over the same hands and knees or forearms |
| Push-Up, Incline Push-Up on a Bench | Yes | Yes | Yes | Yes | Yes | Chest and abdomen above the floor or bench at the bottom |
| Pull-Up, Scapular Pull-Up, TRX Suspension Row, Single-Arm Dumbbell Row | Yes | Yes | Yes | Yes | Yes | Shoulders, back and trunk with the same grip |
| Barbell Front Squat | Yes | Yes | Yes | Yes | Yes | Bar on the shoulders, thighs and trunk at the bottom |
| Barbell Back Squat, Bench Sit to Stand | No | No | Yes | Yes | Yes | Upper back under the bar, thighs on the bench. Fuller figure and Female frame enter the support or, under the bar, leave it |
| Split Squat, Reverse Lunge, Forward Step Up, Lateral Step Up | Yes | Yes | Yes | Yes | Yes | Thighs and hips on each side as one leg takes the load |
| Barbell Romanian Deadlift, Dumbbell Deadlift, Farmer’s Walk | Yes | Yes | Yes | Yes | Yes | Hips and thighs beside the bar or dumbbells |
| Kickstand Hip Hinges | Yes | Yes | Yes | No | Yes | Both hands on the hips through the hinge |
| Side-Lying Hip Internal Rotation, Side-Lying Sciatic Knee Glide | Yes | Yes | Yes | Yes | Yes | Top hand on the hip as the leg moves |
| Side Lying Clamshell | Yes | Yes | Yes | Yes | Yes | Top hand on the hip as the leg moves. With Fuller waist the resting forearm sits up to 4.8 mm into the waist |
| Side-Lying Lateral Leg Raise, Side-Lying Bent-Knee Hip Abduction | Yes | Yes | Yes | No | Yes | Top hand on the hip as the leg moves. Fuller waist lets the resting hand sink in |
| Side-Lying Adduction into Extension | Yes | Yes | No | Yes | Yes | Top hand on the hip. Softer torso enters the head block. With Fuller waist the base of the thumb sits up to 4.5 mm into the waist |
| Side-Lying Hip Internal Rotation Isometric | No | No | No | Yes | No | Top hand on the hip during the hold. The other builds push the lower thigh into the yoga block. With Fuller waist the base of the thumb sits up to 4.2 mm into the waist |
| Side-Lying Hip Capsular Rotation | Yes | Yes | No | Yes | Yes | Top hand on the hip. The thumb sinks in with Softer torso |
| Hip CAR, Standing Calf Raise | Yes | Yes | Yes | Yes | Yes | Lifted thigh and hip, or calf outline |
| Hip Thrust | No | No | No | Yes | Yes | Waist or thighs as the hips lift. The whole-body builds enter or leave the bench |
| Wall Reach Hip Hinge | No | No | No | No | Yes | Thighs and calves through the hinge. The whole-body builds enter the wall |

A movement offers only the builds that passed on it, so **Figure build** can list all five, some of them or only **Original**.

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

The [coverage list](figure-builds/coverage.md) gives the result for every build on each of the 48 reviewed movements, offered or not, with the difference from Original in mm and the reason where a build is not offered. All 215 offered combinations pass. The 25 that are not offered all fail, and [Checked and not offered](#checked-and-not-offered) gives the reasons.

[The review by eye](figure-builds/unreviewed-review.md) gives a verdict for each **Fuller waist** and **Fuller legs** combination added since the first eight movements.

Before a release, or after changing a reviewed clip or a build, check the list with `--coverage --check` and regenerate it with `--coverage` if it is out of date:

```sh
node scripts/check_figure_builds.mjs --coverage --check
node scripts/check_figure_builds.mjs --coverage
```

Each needs current exports and the viewer library (`make build viewer-lib`) and takes about five minutes. The comparison allows 0.3 mm for small differences between exports.

"Nearest hand" compares the smallest distance over the rep from a hand to the changed surface elsewhere on the body. Hands that rest on the body are listed under **Hand depth**. No other hand entered the body. "Pressed flat" is the most added surface the floor holds up at any instant. "Lifted off floor" is the largest gap where Original rests and a slimmer build does not. The check reports it without a limit.

**Equipment gap** shows the largest increase in clearance over the rep. At each sample, the check finds each body region's nearest skin vertex to each visible equipment mesh. If Original is less than 5 mm from the mesh, it subtracts Original's distance from the build's distance at that instant. The nearest vertex can change within the region. A hand still gripping the bar cannot hide a gap at the upper back.

The thigh band refits to each build. The check compares it with the band as Original wears it for the gap, and looks for the build's own skin outside the band for depth.

The check fails if the added gap exceeds 10 mm. The largest increase among listed builds is 8.7 mm. Female frame loses upper-back support in Barbell Back Squat and Hip Thrust, adding 12.3 and 14.2 mm respectively.

**Hand depth.** The check reads hand depth within 30 mm of the surface, along the normal of the nearest skin vertex. Where the skin is coarse or folds, such as a bent hip, that reads deeper than the hand really sits. In `seated-shin-grab-stretch` it reads 13 to 14 mm on Original, while the distance to the skin triangles is at most 4 mm. In `kickstand-hip-hinge` it reads about 7 mm and the triangles give at most 3 mm. Compare a build with Original rather than reading the depth alone.

Depth of the resting hand, with the hand left where Original has it and then carried with the build:

| Movement | Build | Original, mm | Build, hand left in place, mm | Build, hand carried, mm | Wrist moves, mm |
| --- | --- | --- | --- | --- | --- |
| `kickstand-hip-hinge` | Fuller figure | 6.1 | not remeasured | 5.4 | 9.8 |
| `kickstand-hip-hinge` | Female frame | 7.2 | not remeasured | 5.8 | 24.0 |
| `kickstand-hip-hinge` | Softer torso | 5.4 | not remeasured | 5.1 | 16.4 |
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

"Fails" means the contact check reports it. Every combination that is not offered fails.

| Movement | Build | Reason |
| --- | --- | --- |
| `seated-shin-grab-stretch` | All three | Fails: the left hand slides between the trunk and the thigh as the figure turns. Following the skin there carries it 41.0, 45.8 and 49.9 mm, at 100 to 150 mm/s |
| `side-lying-hip-capsular-car` | Softer torso | Fails: the thumb goes 5.1 mm deeper into the crease of the hip |
| `side-lying-adduction-extension` | Softer torso | Fails: the head enters the block by 6.5 mm |
| `side-lying-hip-ir-isometric` | All three | Fails: the lower thigh enters the yoga block by 11.8, 25.4 and 10.9 mm |
| `wall-reach-hip-hinge` | All three | Fails: hips enter the wall by 7.9, 15.5 and 6.7 mm. The hands on the hips pass |
| `hip-thrust` | Fuller figure, Softer torso | Fails: upper back enters the bench by 7.5 and 24.5 mm |
| `hip-thrust` | Female frame | Fails. The upper back stays at least 10.5 mm above the bench. The largest increase over Original is 14.2 mm at 2.56 s |
| `barbell-back-squat` | Fuller figure | Fails: upper back enters the bar by 7.7 mm |
| `barbell-back-squat` | Female frame | Fails. The bar stays at least 13.8 mm off the back. The largest increase over Original is 12.3 mm at 2.83 s |
| `bench-sit-to-stand` | Fuller figure, Female frame | Fails: thighs enter the bench by 6.5 and 17.1 mm |
| `seated-shin-grab-stretch` | Fuller waist, Fuller legs | Fails: the hand goes 14.4 and 5.5 mm deeper into the body |
| `side-lying-hip-ir-isometric` | Fuller legs | Fails: the lower thigh enters the yoga block by 5.1 mm |
| `kickstand-hip-hinge`, `side-lying-lateral-leg-raise`, `side-lying-bent-knee-abduction`, `wall-reach-hip-hinge` | Fuller waist | Fails: a hand goes 8.6, 11.7, 17.6 and 9.4 mm deeper into the body |

For the whole-body builds, values follow the order Fuller figure, Female frame, Softer torso.

A neighbouring region can still support a bar when one region moves away. For example, Softer torso adds 8.7 mm at the right shoulder blade in `barbell-front-squat`. Direct measurements put the nearest point on Softer torso 5.5 mm from the bar in `barbell-back-squat` and 8.1 mm in `barbell-front-squat` (Original 1.7 and 3.7 mm), and within 3.5 mm of the seat in `bench-sit-to-stand`. Builds with more than 10 mm of absolute clearance at a load-bearing support were left out.

## Comparison views

Each sheet shows one build beside Original at the same camera, floor and pose, at the start, the middle and the end of the rep. Close views follow each full view. A red frame marks a visible miss. A build appears only on the movements that offer it.

| Sheet | Tasks shown |
| --- | --- |
| [Fuller figure](figure-builds/fuller.jpg), [Female frame](figure-builds/female.jpg), [Softer torso](figure-builds/soft_torso.jpg), [Fuller waist](figure-builds/waist.jpg), [Fuller legs](figure-builds/legs.jpg) | Shelf reach, bench-supported row, squat with a thigh band, heel drop, overhead press, floor get-up, and the thighs in the prone press-up |

`node docs/figure-builds/sheets.mjs` renders them again from [views.json](figure-builds/views.json), which also holds the marks. Marks are placed by hand after measuring, so review them when a pose changes.

## Remaining fit issues

One offered combination shows a miss of more than 15 mm. It does not change what is offered here.

- **Female frame, `prone-press-up`, 1.97 s.** The thighs sit 18.2 mm above the floor where Original rests on it. The check reports lift off the floor without a limit, so this passes.

The thigh band in `kettlebell-goblet-squat` also stood off the thighs on every build. It now [fits the skin of the build it is worn on](motion-audit/thigh-band/README.md).

Smaller misses on offered builds:

| Build | Movement | Time, s | What shows |
| --- | --- | --- | --- |
| Female frame | `glute-bridge`, `floor-get-up` | 0 | Upper back 10.4 and 9.4 mm above the floor while lying |
| Female frame | The seven side-lying movements that offer it | 0 to 4 | Lower upper arm 9.2 to 9.5 mm above the floor |
| Female frame | `bird-dog`, `cat-cow` | 0.5, 4.2 | Shin 7.3 mm above the floor in both |
| Softer torso | `prone-press-up` | 1.97 | Thighs 8.7 mm above the floor |
| Softer torso | `prone-press-up` | 5.25 | Abdomen pressed flat by 21.3 mm, the most of any offered build |
| Female frame | `floor-get-up` | 11.64 | Left thigh pressed flat by 15.4 mm |
| Softer torso | `barbell-front-squat` | 3.54 | Right shoulder blade 8.7 mm further from the bar |
| Softer torso | `bench-sit-to-stand` | 1.31 | Left thigh 5.1 mm further from the bench |
| Fuller figure, Female frame | `side-lying-adduction-extension` | 2.89, 1.24 | Head 4.0 and 4.4 mm into the block |
| Fuller waist | `side-lying-clamshell` | 2.03 | Left forearm up to 4.8 mm into the waist, near the wrist |
| Fuller waist | `side-lying-adduction-extension`, `side-lying-hip-ir-isometric` | 3.99, 4.72 | Base of the left thumb up to 4.5 and 4.2 mm into the waist |

The viewer carries a resting hand only for whole-body builds, so under Fuller waist it stays where Original has it. Those three pass the check and [read right by eye](figure-builds/unreviewed-review.md#recommended-listings), so they are offered with the contact as it is. Their depths are measured to the skin surface and differ a little from the coverage list.

Combinations that fail stay unlisted. [Checked and not offered](#checked-and-not-offered) explains them, and the coverage list gives each time and region.

## Still needs work

- **Slimmer regions.** Female frame's upper back sits up to 9.4 mm above the floor when lying in Floor Get-Up, and its knees up to 7.3 mm above it in Bird Dog and Cat-Cow. Closing those gaps, and the larger ones that keep a build unlisted, needs the pose solved again for the build.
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
