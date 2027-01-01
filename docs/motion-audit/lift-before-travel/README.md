# Lift before moving: three knees, one foot, one kneeling knee and one elbow

Batches P4 and P6 of the [second pass](../library-coverage.md#fix-batches). Three knees and one foot slid across the floor, one kneeling knee never reached it, and one elbow jumped 63 mm in a single frame. All six clips are repaired.

Sizes are in mm, read at every key, frame and half frame. Left and right are the figure's. "Slide" is how far the touching skin travels sideways in one contact.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [`quadruped-knee-to-elbow`](../../../motions/quadruped-knee-to-elbow.json) | Left knee slide | 180 | **0**, at least 19 clear |
| [`bird-dog`](../../../motions/bird-dog.json) | Left knee slide | 167 | **0**, at least 18 clear as it passes |
| [`quadruped-leg-extension`](../../../motions/quadruped-leg-extension.json) | Left knee slide | 167 | **0**, at least 18 clear as it passes |
| [`hip-hinge-reverse-lunge`](../../../motions/hip-hinge-reverse-lunge.json) | Right foot slide | 81 | **1.5** |
| [`half-kneeling-hamstring-curl`](../../../motions/half-kneeling-hamstring-curl.json) | Right knee above the floor | 43 to 51 | **-1.3 to 0**, slides 1.0 |
| [`seated-shin-grab-stretch`](../../../motions/seated-shin-grab-stretch.json) | Largest left elbow step in one frame, from 5.2 s | 63 | **18** |

Every start, end and held pose is unchanged, except in the curl, where the whole figure comes down to the floor.

## Knee drags

![Left knee of three clips at five moments, before and after](knees.jpg)

Numbers on the sheets are the height of the lowest skin. Red text marks a knee on or within 6 of the floor.

- **Bird dog and leg extension.** The knee rises from its 8 mm hover to 35 in the first 0.4 s, and only then reaches back. On the return it stops above its place and lowers in the last 0.4 s. The reach itself now takes 1.6 s instead of 2.
- **Knee to elbow.** The knee stays in the air for the whole clip. Only the two passing poses, at 1.25 and 3.75 s, changed.
- **The left hip rises 23 to 26 mm** while the knee passes under it, then levels again. A straight swing cannot clear the floor, because the thigh is as long as the hip is high. The lower back turns 6° to 7° the other way, so the chest stays level.

## Foot slide

![Right foot leaving, returning and tapping, before and after](hip-hinge-reverse-lunge.jpg)

The foot lifts straight up before it moves back and comes down flat onto its own place. The toe tap slid 21 mm as it landed and left, so it now comes down onto one spot too. The trunk, the left leg and the timing did not change.

## Kneeling knee

![Whole figure and right knee, before and after](half-kneeling-hamstring-curl.jpg)

The hips are 43 to 51 lower. The front knee and hip bend about 6° more, and the front foot stays where it was. At the top of the curl the right thigh is 1.4° further forward, so the knee rolls on the floor instead of slipping.

**The knee is not declared as a contact.** The only pin for it, `shin_R`, holds the whole lower leg on the floor. A trial kept the ankle 59 mm up all clip, where the curl takes it to 333, so it removed the exercise. The test below guards the knee instead, and the setup text now says where it rests. The library scan still cannot see this contact. A knee-only pin would fix that.

## Elbow jump

![Left elbow at seven moments, before and after](seated-shin-grab-stretch.jpg)

The elbow jumped twice, at 5.83 and 6.03 s. The authored arm passed through a straight line to the hand there, so the solver had no side to bend towards and used its default. A pause of 0.15 s at "Sit tall" now turns the shoulder slightly first. The elbow then keeps one side all the way. The rise that follows takes 1.05 s instead of 1.2.

## Text

One line changed, in the setup of `half-kneeling-hamstring-curl`:

- Before: "Hold the pole in your right hand with your bent right knee low beneath your hip."
- After: "Hold the pole in your right hand with your bent right knee on the floor beneath your hip."

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/lift-before-travel.test.mjs
node scripts/audit/drift.mjs bird-dog quadruped-leg-extension quadruped-knee-to-elbow hip-hinge-reverse-lunge half-kneeling-hamstring-curl seated-shin-grab-stretch
```

All six tests fail on the old clips. The scan now reports only the two leads in `seated-shin-grab-stretch` that the second pass judged harmless. These are stills and measurements. Playback was not watched in real time.
