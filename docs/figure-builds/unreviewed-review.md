# Review by eye of the builds not yet offered

**Result: of the 74 combinations that pass the fit check but are not offered, 71 read right, 3 read right with a small flaw, and none fail to read right.** The three flaws are all Fuller waist in side lying, where the resting arm or hand sinks up to 4.8 mm into the waist. [Recommended listings](#recommended-listings) records what was decided.

The two offered `prone-press-up` cases also hold up. See [Thighs above the floor](#thighs-above-the-floor-in-the-prone-press-up).

## How it was judged

The bar: the picture looks like that build doing the movement. No part passes through another part, the floor or equipment, no hand or foot is visibly off what it holds or stands on, and no band, strap or prop is visibly through or off the body.

- **Stills.** Every combination was compared with Original at the same camera and pose, at two times. The first is where the two differ most, shown in full and close. The second is an ordinary pose. The view is the one of 24 directions that shows the most change, except `split-squat` with Fuller waist, which uses a hand-picked side view because the contact was hidden.
- **Motion.** Three borderline combinations were watched as frame strips at 10 per second, Original above the build: [clamshell](strip-waist-side-lying-clamshell.jpg), [side-lying adduction into extension](strip-waist-side-lying-adduction-extension.jpg) and [back squat](strip-waist-barbell-back-squat.jpg), all with Fuller waist. The arm and the trunk stayed steady against each other, with no flicker or jump. **The other 71 were judged from stills only.**
- **Extra close views.** The resting hand was checked from three sides on all six side-lying Fuller waist combinations, and the thigh band from four sides on the goblet squat.

The fit check measures hands, floor and equipment, not other body parts against each other. A separate measurement at the same 33 instants therefore looked for build skin that passes through the surface of another body part. It found up to 19.1 mm where the fuller abdomen meets the thighs in `barbell-back-squat`, and 11 to 16 mm in `bench-sit-to-stand`, `split-squat` and `cat-cow`. By eye this is an ordinary skin fold: the two surfaces meet along one clean line, and the overlap is hidden inside it. Calf against thigh behind a bent knee adds up to 6.2 mm with Fuller legs and looks the same way.

## Coverage on current `main`

The coverage was run again at `ec21ddf` with all 48 clips compiled from that revision. The counts are unchanged: 141 offered combinations pass, 25 not offered fail and 74 not offered pass. Six rows moved by more than the 0.3 mm allowance. None is one of the 74, and no result changed between pass and fail.

| Movement | Build | Committed | Now |
| --- | --- | --- | --- |
| `prone-press-up` | Fuller figure | 0.9 mm into equipment | 0.5 mm |
| `kickstand-hip-hinge` | Softer torso | Nearest hand 0.0 mm | -0.4 mm |
| `seated-shin-grab-stretch` | Fuller figure | Hand carried 28.8 mm, slides at 97 mm/s | 41.0 mm, 150 mm/s. Now also carried too far |
| `seated-shin-grab-stretch` | Female frame | Hand carried 45.7 mm, slides at 229 mm/s | 45.8 mm, 132 mm/s |
| `seated-shin-grab-stretch` | Softer torso | Hand carried 57.5 mm, slides at 197 mm/s | 49.9 mm, 100 mm/s, hand 4.3 mm deeper |
| `seated-shin-grab-stretch` | Fuller waist | Hand 14.8 mm deeper | 14.4 mm |

So `--coverage --check` reports the [committed list](coverage.md) as out of date. It was left as it is, because this page is a review only.

## Every combination

**Largest difference** is the largest contact or overlap change from Original over the rep, in mm, when it is more than 1 mm. Otherwise only the outline differs, and the value is how far the build moves the skin: 19.5 mm at the waist or 7.8 mm at the thigh, the same at every instant. In those rows **Time** is where the change shows most. For the hand, the fit check reads depth from the nearest vertex and can read deeper than the surface crossing measured here, so both are given where the check reads more.

| Movement | Build | Verdict | Largest difference, mm | Time, s | Sheet | Judged from |
| --- | --- | --- | --- | --- | --- | --- |
| `barbell-back-squat` | Fuller waist | Reads right | 19.1, right thigh and trunk overlap | 2.12 | [squats and steps](unreviewed-waist-squats-and-steps.jpg) | Motion |
| `barbell-front-squat` | Fuller waist | Reads right | 19.5, outline only | 1.13 | [squats and steps](unreviewed-waist-squats-and-steps.jpg) | Stills |
| `bench-sit-to-stand` | Fuller waist | Reads right | 16.3, right thigh and trunk overlap | 5.25 | [squats and steps](unreviewed-waist-squats-and-steps.jpg) | Stills |
| `split-squat` | Fuller waist | Reads right | 14.0, left thigh and trunk overlap | 1.71 | [squats and steps](unreviewed-waist-squats-and-steps.jpg) | Stills |
| `reverse-lunge` | Fuller waist | Reads right | 19.5, outline only | 1.18 | [squats and steps](unreviewed-waist-squats-and-steps.jpg) | Stills |
| `forward-step-up` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [squats and steps](unreviewed-waist-squats-and-steps.jpg) | Stills |
| `lateral-step-up` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [squats and steps](unreviewed-waist-squats-and-steps.jpg) | Stills |
| `standing-overhead-shelf-reach` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `farmers-walk` | Fuller waist | Reads right | 19.5, outline only | 3.36 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `standing-calf-raise` | Fuller waist | Reads right | 19.5, outline only | 11.25 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `hip-car` | Fuller waist | Reads right | 6.9, right thigh and trunk overlap | 1.00 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `barbell-romanian-deadlift` | Fuller waist | Reads right | 19.5, outline only | 0.53 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `dumbbell-stiff-leg-deadlift` | Fuller waist | Reads right | 19.5, outline only | 0.95 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `bench-supported-kettlebell-row` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `single-arm-dumbbell-row` | Fuller waist | Reads right | 19.5, outline only | 1.50 | [standing and hinges](unreviewed-waist-standing-and-hinges.jpg) | Stills |
| `push-up` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [push pull plank](unreviewed-waist-push-pull-plank.jpg) | Stills |
| `incline-push-up` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [push pull plank](unreviewed-waist-push-pull-plank.jpg) | Stills |
| `forearm-plank` | Fuller waist | Reads right | 19.5, outline only | 0.72 | [push pull plank](unreviewed-waist-push-pull-plank.jpg) | Stills |
| `pull-up` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [push pull plank](unreviewed-waist-push-pull-plank.jpg) | Stills |
| `scapular-pull-up` | Fuller waist | Reads right | 19.5, outline only | 3.72 | [push pull plank](unreviewed-waist-push-pull-plank.jpg) | Stills |
| `trx-suspension-row` | Fuller waist | Reads right | 19.5, outline only | 1.50 | [push pull plank](unreviewed-waist-push-pull-plank.jpg) | Stills |
| `floor-get-up` | Fuller waist | Reads right | 5.3, right thigh and trunk overlap | 2.31 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `prone-press-up` | Fuller waist | Reads right | 8.8, pressed flat, lower abdomen | 5.25 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `bird-dog` | Fuller waist | Reads right | 5.4, left thigh and trunk overlap | 4.84 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `cat-cow` | Fuller waist | Reads right | 11.6, left thigh and trunk overlap | 4.20 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `supine-pelvic-tilt` | Fuller waist | Reads right | 19.5, outline only | 0.00 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `dead-bug` | Fuller waist | Reads right | 19.5, outline only | 2.50 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `glute-bridge` | Fuller waist | Reads right | 19.5, outline only | 2.25 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `hip-thrust` | Fuller waist | Reads right | 19.5, outline only | 0.97 | [floor](unreviewed-waist-floor.jpg) | Stills |
| `side-lying-clamshell` | Fuller waist | Reads right, small flaw: left forearm sinks up to 4.8 mm into the flank, near the wrist | 4.8, left arm and trunk overlap | 2.03 | [side lying](unreviewed-waist-side-lying.jpg) | Motion |
| `side-lying-adduction-extension` | Fuller waist | Reads right, small flaw: base of the left thumb sinks up to 4.5 mm into the waist | 4.5, left hand and trunk overlap | 3.99 | [side lying](unreviewed-waist-side-lying.jpg) | Motion |
| `side-lying-hip-internal-rotation` | Fuller waist | Reads right | 19.5, outline only (hand check reads 4.0) | 0.95 | [side lying](unreviewed-waist-side-lying.jpg) | Stills |
| `side-lying-hip-capsular-car` | Fuller waist | Reads right | 1.4, left hand and trunk overlap (hand check reads 1.8) | 5.32 | [side lying](unreviewed-waist-side-lying.jpg) | Stills |
| `side-lying-sciatic-knee-glide` | Fuller waist | Reads right | 19.5, outline only (hand check reads 4.6) | 1.00 | [side lying](unreviewed-waist-side-lying.jpg) | Stills |
| `side-lying-hip-ir-isometric` | Fuller waist | Reads right, small flaw: base of the left thumb sinks up to 4.2 mm into the waist | 4.2, left hand and trunk overlap (hand check reads 4.6) | 4.72 | [side lying](unreviewed-waist-side-lying.jpg) | Stills |
| `kettlebell-goblet-squat` | Fuller legs | Reads right | 4.5, band to right thigh and knee gap | 1.58 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `barbell-back-squat` | Fuller legs | Reads right | 5.4, right shin and right thigh overlap | 2.55 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `barbell-front-squat` | Fuller legs | Reads right | 5.7, right shin and right thigh overlap | 2.55 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `bench-sit-to-stand` | Fuller legs | Reads right | 2.5, left shin and left thigh overlap | 1.31 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `split-squat` | Fuller legs | Reads right | 5.5, right shin and right thigh overlap | 1.71 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `reverse-lunge` | Fuller legs | Reads right | 4.7, right shin and right thigh overlap | 2.20 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `forward-step-up` | Fuller legs | Reads right | 7.8, outline only | 1.88 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `lateral-step-up` | Fuller legs | Reads right | 7.8, outline only | 1.88 | [squats and steps](unreviewed-legs-squats-and-steps.jpg) | Stills |
| `standing-overhead-shelf-reach` | Fuller legs | Reads right | 7.8, outline only | 0.00 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `farmers-walk` | Fuller legs | Reads right | 7.8, outline only | 2.24 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `standing-calf-raise` | Fuller legs | Reads right | 7.8, outline only | 0.00 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `hip-car` | Fuller legs | Reads right | 7.8, outline only | 0.80 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `barbell-romanian-deadlift` | Fuller legs | Reads right | 7.8, outline only | 0.53 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `dumbbell-stiff-leg-deadlift` | Fuller legs | Reads right | 7.8, outline only | 1.42 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `kickstand-hip-hinge` | Fuller legs | Reads right | 7.8, outline only | 0.47 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `wall-reach-hip-hinge` | Fuller legs | Reads right | 7.8, outline only | 0.00 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `bench-supported-kettlebell-row` | Fuller legs | Reads right | 7.8, outline only | 2.55 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `single-arm-dumbbell-row` | Fuller legs | Reads right | 7.8, outline only | 0.00 | [standing and hinges](unreviewed-legs-standing-and-hinges.jpg) | Stills |
| `push-up` | Fuller legs | Reads right | 1.1, left thigh and right thigh overlap | 0.25 | [push pull plank](unreviewed-legs-push-pull-plank.jpg) | Stills |
| `incline-push-up` | Fuller legs | Reads right | 7.8, outline only | 0.00 | [push pull plank](unreviewed-legs-push-pull-plank.jpg) | Stills |
| `forearm-plank` | Fuller legs | Reads right | 7.8, outline only | 5.08 | [push pull plank](unreviewed-legs-push-pull-plank.jpg) | Stills |
| `pull-up` | Fuller legs | Reads right | 7.8, outline only | 2.75 | [push pull plank](unreviewed-legs-push-pull-plank.jpg) | Stills |
| `scapular-pull-up` | Fuller legs | Reads right | 7.8, outline only | 1.59 | [push pull plank](unreviewed-legs-push-pull-plank.jpg) | Stills |
| `trx-suspension-row` | Fuller legs | Reads right | 7.8, outline only | 1.00 | [push pull plank](unreviewed-legs-push-pull-plank.jpg) | Stills |
| `floor-get-up` | Fuller legs | Reads right | 6.2, right shin and right thigh overlap | 2.31 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `prone-press-up` | Fuller legs | Reads right | 5.3, pressed flat, thigh (left) | 0.82 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `bird-dog` | Fuller legs | Reads right | 3.8, left shin and left thigh overlap | 0.31 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `cat-cow` | Fuller legs | Reads right | 3.4, right shin and right thigh overlap | 3.32 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `supine-pelvic-tilt` | Fuller legs | Reads right | 3.8, right shin and right thigh overlap | 0.62 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `dead-bug` | Fuller legs | Reads right | 7.8, outline only | 2.50 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `glute-bridge` | Fuller legs | Reads right | 5.0, right shin and right thigh overlap | 6.00 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `hip-thrust` | Fuller legs | Reads right | 4.3, left shin and left thigh overlap | 1.10 | [floor](unreviewed-legs-floor.jpg) | Stills |
| `side-lying-clamshell` | Fuller legs | Reads right | 2.6, pressed flat, thigh (right) | 0.00 | [side lying](unreviewed-legs-side-lying.jpg) | Stills |
| `side-lying-lateral-leg-raise` | Fuller legs | Reads right | 2.4, pressed flat, shin (right) | 0.00 | [side lying](unreviewed-legs-side-lying.jpg) | Stills |
| `side-lying-bent-knee-abduction` | Fuller legs | Reads right | 2.8, pressed flat, shin (right) | 0.00 | [side lying](unreviewed-legs-side-lying.jpg) | Stills |
| `side-lying-adduction-extension` | Fuller legs | Reads right | 3.1, pressed flat, thigh (right) | 3.99 | [side lying](unreviewed-legs-side-lying.jpg) | Stills |
| `side-lying-hip-internal-rotation` | Fuller legs | Reads right | 4.5, left thigh and right thigh overlap | 0.00 | [side lying](unreviewed-legs-side-lying.jpg) | Stills |
| `side-lying-hip-capsular-car` | Fuller legs | Reads right | 1.8, pressed flat, shin (right) | 0.00 | [side lying](unreviewed-legs-side-lying.jpg) | Stills |
| `side-lying-sciatic-knee-glide` | Fuller legs | Reads right | 1.4, pressed flat, shin (right) | 0.00 | [side lying](unreviewed-legs-side-lying.jpg) | Stills |

## Thighs above the floor in the prone press-up

![Original, Female frame and Softer torso at 1.97 s from the right side, three-quarter and near floor level](press-up-thigh-gap.jpg)

The gap is not limited to 1.97 s. The lowest point of the thighs stays 17.7 to 19.0 mm up on Female frame and 8.2 to 9.5 mm up on Softer torso for the whole rep. The pelvis or abdomen rests on the floor throughout on both, so the figure is supported and does not float.

- **Female frame.** Front and three-quarter views hide the gap. In the side view, which is the first recommended view for this clip, a thin pale line shows between the thigh and its shadow. A person comparing it with Original could find it. A person watching it alone is unlikely to, because it looks like thighs held just off the floor. Near floor level it is plain. Watched [in motion](strip-female-prone-press-up.jpg) it does not change, so nothing draws the eye.
- **Softer torso.** Not noticeable in any usual view, and faint even near floor level. Judged from stills only.

Both read right with that small flaw. Nothing here argues for removing either.

## Recommended listings

**Decided:** all three items are accepted, so all 74 combinations are now offered. Items 1 and 2 were accepted first. The three in item 3 were accepted later and are listed as they are: the poses are unchanged, and the left forearm or the base of the left thumb still sits 4.2 to 4.8 mm into the waist. `side-lying-hip-ir-isometric` offers **Fuller waist** as its only build besides **Original**.

1. **All 39 Fuller legs combinations**, including `kettlebell-goblet-squat`. The refitted band lies on the fuller thigh from the front, side, back and above, so the rule that withholds it no longer has a reason.
2. **The 32 Fuller waist combinations that read right.**
3. **The three Fuller waist combinations with a flaw:** `side-lying-clamshell`, `side-lying-adduction-extension` and `side-lying-hip-ir-isometric`. This is the closest call. The arm looks as if it rests on the flank, and the depth is like that of Softer torso on `side-lying-clamshell`, which is offered at 4.6 mm. Refuse these three if a resting hand should never sink. The viewer carries a resting hand with the skin only for whole-body builds, and doing the same for Fuller waist would remove the flaw.

Two things to know before listing:

- `side-lying-hip-ir-isometric`, `wall-reach-hip-hinge` and `hip-thrust` offer only **Original** today. Accepting them would make a section build the only choice there.
- The viewer lists Fuller waist and Fuller legs from one shared set of movements. Some movements pass with only one of them, such as `kickstand-hip-hinge`, `side-lying-lateral-leg-raise`, `side-lying-bent-knee-abduction` and `wall-reach-hip-hinge` with legs, and `side-lying-hip-ir-isometric` with waist. They need a list for each build.

## Pass the check but should stay unlisted

None.

## Not judged

Clothing, muscle highlights and the dark theme were not reviewed. Every picture uses the plain figure in the light theme. Poses between the sampled times were not seen for the 71 combinations judged from stills.
