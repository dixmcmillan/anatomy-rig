# Balance with held items: two clips, options and result

**Both fixes are applied and await review.** These are the two clips from the [balance scan with held items](../library-coverage.md#fix-batches-for-these-clips), batches I1 and I2, that needed a posture choice. The recommended option was applied for each, so the pick can still change.

| Clip | Applied | Before | After |
| --- | --- | --- | --- |
| [`banded-single-leg-carry-hip-thrust`](#banded-single-leg-carry-hip-thrust) | **A**, hips over the foot, upright trunk | 151 off balance | 0 |
| [`kneeling-downdog-roll-up`](#kneeling-downdog-roll-up) | **B**, hips halfway back, hands down, long arms | 127 off balance, hands 64 up, feet 36 up | 0 off balance, hands 0 to 1 up while planted, feet 0 to 1 up throughout |

Sizes are in mm. "Off balance" is the distance from the estimated centre of mass to the edge of the skin touching the floor, at the worst key, frame or half frame. 0 means the mass is over the support. "Across" is hip adduction. Left and right are the figure's.

**Text:** nothing changed. Phases, cues, times and muscle highlights are as they were.

## banded-single-leg-carry-hip-thrust

![Before and after](banded-single-leg-carry-hip-thrust-before-after.jpg)

**Why A:** it looks like a steady single-leg stance, keeps "Hips level" true, and changes one angle.

![Current and options A, B and C](banded-single-leg-carry-hip-thrust-options.jpg)

| | Current | A. Hips over the foot | B. Smaller shift, trunk leans | C. Hips over the foot, free thigh wider |
| --- | ---: | ---: | ---: | ---: |
| Most off balance, body alone | 151 | **0** | **0** | **0** |
| Most off balance, two 12 kg weights and a 70 kg person | not measured | **0** | 3 | **0** |
| Pelvis left of the right ankle | 183 to 188 | -2 to -10 | 40 to 45 | -2 to -10 |
| Right hip | 5° out | 8.7° across | 5.2° across | 8.7° across |
| Left hip | 5° out | 5° out | 5° out | 13° out |
| Trunk side bend | 0° | 0° | 11° right | 0° |
| Closest weight to a leg | 78 | 81 | 36 | 73 |
| Left foot, lowest | 48 | 42 | 48 | 55 |

- B makes the lean part of the exercise, which the text does not ask for.
- C pushes the band sideways. The text asks for the thigh to press back.
- No option has an angle within 2° of a limit.

## kneeling-downdog-roll-up

![Before and after](kneeling-downdog-roll-up-before-after.jpg)

**Why B:** the long arms and flat back keep the reach in the name and cues, and the hips only need to rock back a little before the hands lift.

![Current and options A, B and C](kneeling-downdog-roll-up-options.jpg)

| At the start | Current | A. Hips high | B. Hips halfway back | C. Hips near the heels |
| --- | ---: | ---: | ---: | ---: |
| Most off balance, whole clip | 127 | **0** | **0** | **0** |
| Hands up while planted | 64 | 0 to 1 | 0 to 1 | 0 to 1 |
| Feet up, whole clip | 36 | 0 to 1 | 0 to 1 | 0 to 1 |
| Knee bend | 111° | 113° | 129° | 139° |
| Hip bend | 103° | 114° | 116° | 122° |
| Elbow bend | 21° | 76° | 38° | 54° |
| Wrist bent back | 71° | 8° | 8° | 8° |
| Hips rock back before the hands lift | none | about 160 | about 60 | none |

- **How the weight moves.** The hands carry some of it at the start. The hips rock back until the mass is over the shins, and then the hands lift at 0.45 s. The way down is the same path in reverse, and the hands land at about 5.8 s.
- A needs bent elbows at the start, or the hands cannot stay down while the hips travel back.
- C starts more rounded, which weakens "Lengthen your back."
- The fists rest on their little-finger side and hold the band at a nearly constant length, 628 to 642.
- **Near a limit:** the ankles use the full 50° of plantarflexion in every option, as in the other clips with the tops of the feet down. Nothing else is within 2°.
- The shins are no longer floor pins. That pin holds the ankles too high for the feet to rest. The legs are keyed every 0.1 s instead, and the shins and feet stay within 2 of their places.

## Tests

[Item balance](../../../scripts/audit/item-balance.test.mjs) reads both clips at every key, frame and half frame. Both tests fail on the old clips. They cover balance, the planted foot, shins, feet and hands, and the lifted left foot.

## What these sheets cannot show

- They are stills and measurements. Playback was not watched.
- Balance uses standard segment masses. The weights are counted only where the table says so.
- The elbows bend to 90° as the hands come in at about 1.3 s, because the shoulders are still low.
