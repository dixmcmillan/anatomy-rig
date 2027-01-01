# Ball and hand contacts through the full movement

The [equipment review](../equipment/README.md) found the head inside two balls and several hands inside their supports. On fresh exports of `52ebb29` and the repairs, the same [audit](../../../scripts/audit/README.md#equipment-contacts) flagged eight clips before and one after. The remaining flag measures the upper hand against the dowel. It rests on the lower hand.

Both runs covered 5,938 poses in 14 clips, including half frames, key times and loop endpoints. Each row shows the original and repaired pose at the same time and camera, then another time after repair. Links open the detail view on a [local viewer](../../../scripts/audit/README.md#read-the-output). Distances are in millimetres. The phase times and holds are unchanged.

## Ball support

| Motion and original peak | Change at that time | Support through the loop |
| --- | --- | --- |
| [Kneeling thoracic circle, 0 s](http://localhost:5173/?motion=kneeling-ball-thoracic-cars&t=0&view=1.81_0.92_0.03_0_0.81_0.35) | Head went from 166.0 inside to 27.5 clear. | The lower cradle keeps the radius at 299.9. Each hand overlaps by 2.8. Chest overlap peaks at 10.1. |
| [Half-kneeling twist press, 4.6 s](http://localhost:5173/?motion=half-kneeling-ball-twist-press&t=4.6&view=-1.9_1.18_0.18_0_1.05_0.23) | Head went from 62.1 inside to 31.3 clear. | Both hands stay within 5.2 of the shell. Radius ranges from 309.5 to 312.2. The shell ranges from 0.6 clear of the wall to 13.7 inside during the press. |
| [Prone shoulder circle, 0 s](http://localhost:5173/?motion=prone-ball-shoulder-car&t=0&view=0.95_0.28_1.15_0.14_0.25_0.55) | Left thumb depth fell from 52.4 to 1.0. | Peak depth anywhere on that hand is 5.1. The left forearm is 0.2 clear. Chest compression stays at 16.6 and the sweeping right hand clears by at least 94.0. |
| [Seated adduction, 6 s](http://localhost:5173/?motion=seated-ball-adduction&t=6&view=0_1.87_0.71_0_0.46_0.37) | Both inner thighs went from 73.0 inside to 3.0 inside. | The shell meets the sloping thighs first. Fitting the radius to both femurs keeps each side in contact as the radius falls from 206.9 to 198.6 through the squeeze. The figure GLB is unchanged. |

The two kneeling carries use finger and thumb contact. Both have [since moved to flat palms](../equipment-drift.md). In the thoracic circle the head clears by 27.5 on both sides of the wrap at 9.183 and 0.017 s. In the press it clears by 31.3 at 4.583 and 0.017 s. Both clips keep their original foot and shin heights at every sample.

![Matched ball views showing the cradle, wall press, hugging hand and seated squeeze](balls.jpg)

## Hands and pads

| Motion and original peak | Change at that time | Support through the loop |
| --- | --- | --- |
| [Hip rotation lift-off, 5.533 s](http://localhost:5173/?motion=seated-hip-ir-liftoff&t=5.533&view=-0.525_1.19_0.81_-0.03_1.17_0.51) | Right hand to cap fell from 22.6 to 0.2. | The cap sits under the palm. The left hand is 37.2 above the cap, with palm vertices within 2.3 of the right hand. The two-way hand intersection count fell from 39 to zero. |
| [Scapular depression, 2 s](http://localhost:5173/?motion=seated-scapular-depression&t=2&view=0.85_1.03_0.83_0.25_1_0.56) | Left thumb and index depth fell from 44.9 and 43.8 to 2.4 and 2.6. | The open palm faces up under the block through the reach, hold and reset. |
| [Prone abduction press, 5.05 s](http://localhost:5173/?motion=prone-shoulder-abduction-pails&t=5.05&view=-1.072_0.115_0.927_-0.44_0.07_0.78) | The right thumb went from 32.5 inside to 1.1 clear. | The hand lies across the pad. Maximum hand depth is 3.8 and thumb depth is 0.1. |
| [Swimmer, 6.733 s](http://localhost:5173/?motion=prone-block-swimmer&t=6.733&view=-0.949_0.088_1.061_-0.3_0.06_1.05) | The right hand went from 17.1 inside to 17.6 clear. At 6.717 and 6.750 s it clears by 17.0 and 18.2. | The front pad has at least 3.6 clearance, including the outbound pass at 0.133–0.150 s. The rear hover holds at 17.9 from 3 to 3.7 s. |

The swimmer's brief contact was part of a larger error. The arm swept toward the floor and the floor constraint raised the whole figure. In the [last row at 0.55 s](http://localhost:5173/?motion=prone-block-swimmer&t=0.55&view=-1.98_0.43_1.56_-0.12_0.17_0.33), compare the trunk with the blocks. Sweeping through shoulder abduction keeps the lowest trunk point at 6.1 throughout, down from a peak of 342.4.

![Matched views showing the stack, open palm carry, prone press and both swimmer angles](hands.jpg)

## Repeat and interpret

Use matching exports and viewer libraries on each revision. Run the regression tests on the repaired build. This comparison used Blender 5.3.1 and Node 24.21.0. Headless Playwright Chromium played all 14 loops on each build at normal speed with props on and muscle highlights off. The stills use exact seeks. The six other ball clips produced identical per-clip audit reports across both builds.

```sh
npm --prefix viewer ci
make build viewer-lib
node scripts/audit/run.mjs kneeling-ball-thoracic-cars half-kneeling-ball-twist-press \
  prone-ball-shoulder-car seated-ball-adduction seated-hip-ir-liftoff \
  seated-scapular-depression prone-shoulder-abduction-pails prone-block-swimmer \
  half-kneeling-ball-hip-flexor-stretch prone-ball-hip-car single-leg-overhead-ball-lift \
  stability-ball-dead-bug stability-ball-hover-squat standing-ball-scapular-cars
node --test scripts/audit/ball-hand-contacts.test.mjs
```

Measurements use the default skinned figure and the viewer's prop geometry. The tables also isolate individual digits and head vertices, measure the shell against the wall's near face and compare palm vertices. The audit records the deepest region and can miss smaller simultaneous overlaps. Small overlaps represent soft contact visually. The surfaces do not deform locally and the viewer does not model forces. Camera occlusion can still hide the head from the front. Knee-block placement is unchanged.
