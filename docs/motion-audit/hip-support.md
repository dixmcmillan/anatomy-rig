# Hand support in the pike and hip opener

The [hip review](../research/cue-timing-hip-mobility.md#physical-questions-for-221) found a gap above both blocks and thumbs inside both poles. The right elbow also bent beyond the [rig limit](../../schemas/rig-schema.json) when the hip opener looped. Only these two motions changed. Both retain their phase timing, teaching and muscle highlights.

![Original poses above the repairs. From left to right, block support, the right elbow at the seam, the right grip during the turn and the left grip in the hold.](hip-support.jpg)

The top row uses [befd2c9](https://github.com/dixmcmillan/anatomy-rig/tree/befd2c93df2d2b0c6a46cb2cc4d3696d0221547e). Use the [local viewer](../../scripts/audit/README.md) with props on. Distances are in millimetres.

## Double block pike

At [2.6 s from low on the right](http://localhost:5173/?motion=double-yoga-block-pike-fold&t=2.6&view=-0.9298_0.2538_0.48_-0.18_0.23_0.38), the old wrists met their height targets. The solver calibrated height from the lowest fingers, which were out in front of the blocks. Both blocks now sit lengthwise, 40 mm farther forward. Placing the wrist pins 50 mm behind the centres and 15 mm lower brings the palms onto the flat tops.

| Both hands, 2–3.2 s | Before | After |
| --- | ---: | ---: |
| Nearest palm skin to flat top, excluding digits | 16.3 | 1.1 |
| Lowest fingertip beyond front edge | 122.5 | 42.5 |
| Signed gap from any hand vertex to block | +14.5 | −0.9 |

The [lunge at 2.4 s](http://localhost:5173/?motion=yoga-block-lunge-reach&t=2.4&view=-0.9297_0.2556_0.49_-0.115_0.23_0.46) has a 2.1 mm gap to the nearest hand vertex. Across the repaired pike, including touchdown and release, the deepest overlap is 1.91 mm at 1.525 s. Baking at 60 fps keeps the maximum difference between Studio and the interpolated export to 2.07 mm at half frames, down from 5.41 mm in a trial fit at 30 fps.

## Two-pole hip opener

The poles now stand farther forward, staggered to accommodate the changing reach. A 20 mm shaft with a roughly 25 mm sleeve, revised grip offsets and more thumb flexion put the thumb and curled fingers on opposite sides of the sleeve. Both grips stay at 1.26 m.

| Replay | Left elbow before → after | Right elbow before → after | Left / right thumb gap before → after |
| --- | ---: | ---: | ---: |
| [Seam at 0 and 5.2 s](http://localhost:5173/?motion=two-pole-single-leg-hip-opener&t=0&view=side_right) | 101.4° → 51.2° | 152.3° → 132.7° | −15.4 / −15.3 → +0.18 / +0.10 |
| [Right grip at 1.717 s](http://localhost:5173/?motion=two-pole-single-leg-hip-opener&t=1.717&view=-0.55_1.36_0.97_-0.18_1.26_0.42) | 135.6° → 61.0° | 53.6° → 48.7° | −15.3 / −15.4 → +0.08 / +0.14 |
| [Left grip at 2.5 s](http://localhost:5173/?motion=two-pole-single-leg-hip-opener&t=2.5&view=0.87_1.36_0.97_0.42_1.26_0.42) | 133.8° → 57.3° | 42.0° → 35.6° | −15.2 / −15.4 → +0.08 / +0.16 |

Over the whole loop the left elbow spans 51.2–72.9° and the right 35.6–132.7°. The deepest hand overlap is 2.50 mm or less at the middle fingers. Each wrist moves less than 0.17 mm from its start. The left ankle moves less than 0.01 mm and the right ankle still rises 182.3 mm. The largest difference between Studio and the interpolated export at half frames is 0.13 mm or less.

## Reading the elbow

The 22° and 18° inputs help define the initial pose. The [arm solver](../../scripts/compile_motion.py) then fits the wrist to the grip. Once the shoulder and wrist positions are fixed, the lengths of the arm segments constrain how far the elbow must bend.

The [reader](../../scripts/audit/grip-elbows.mjs) removes each bone's bind rotation from its world rotation and measures the forearm relative to its parent, the upper arm twist bone. In schema order, flexion about −X multiplies pronation about Z. Transforming the Z unit vector (glTF +Y) cancels the pronation. Its signed angle projected onto the flexion plane gives the flexion component. IK can also move off that plane, by up to 15.5° here after the repair. A temporary check with grips removed recovered 22° on each side with opposite forearm turns.

The line through shoulder, elbow and wrist already bends about 3° at rest. At the original right seam the positional estimate is 152.27° and local flexion is 152.25°. Both exceed 145°. At the original hold the readings diverge to 43.99° and 42.02°.

## Other grip constraints

The screen covers both sides of all ten motions with hand grip surface pins, including the repaired opener. It excludes self-grabs and carried accessories. Across 2,992 sampled poses no other elbow exceeds 145°. The highest other reading is 135.2° in the pull-up.

| Other pinned arms | Authored flexion | Solved flexion |
| --- | ---: | ---: |
| Half-kneeling pole shoulder opener, right | 8–43° | 19.2–26.4° |
| Hand-supported mini squat, right | 55° | 43.9–59.9° |
| Loaded eccentric step-down, right | 9° | 53.9–66.8° |
| Pull-up, both | 17–118° | 10.6–135.2° |
| Standing hip extension with anterior pull, both | 72° | 35.7° |
| Standing slider adduction, left | 9° | 27.3–66.9° |
| Standing stick thoracic opener, right | 8° | 9.7–80.4° |
| Supported shoulder ER PAILs/RAILs, right | 91° | 33.8–39.4° |
| Supported standing hip traction, both | 72° | 42.9° |

The [standing stick hinge at 1.7 s](http://localhost:5173/?motion=standing-stick-thoracic-opener&t=1.7&view=-2.13_1.35_0.88_-0.23_1.12_0.38) explicitly teaches elbow bend. The positional estimate changes from 7.0° to 82.7°. The grip merits separate review. The right wrist travels 33.9 mm from its opening position at 0.383 s, and the hand reaches 16.8 mm inside the pole at [3.667 s](http://localhost:5173/?motion=standing-stick-thoracic-opener&t=3.667&view=-0.91_1.37_0.93_-0.49_1.29_0.43). These observations do not establish whether a hand slides along a pole. No other motion was edited.

## Reproduce

After `make build viewer-lib`, run the following from the repository root.

```sh
node --test scripts/audit/hip-support.test.mjs scripts/audit/transition-contacts.test.mjs
node scripts/audit/grip-elbows.mjs
node scripts/audit/run.mjs double-yoga-block-pike-fold two-pole-single-leg-hip-opener yoga-block-lunge-reach standing-stick-thoracic-opener
```

The [contact tests](../../scripts/audit/hip-support.test.mjs) sample the skinned figure against the viewer's bevels and cylinders at every frame and midpoint, including both loop endpoints. The pike has 625 samples after the repair and 313 before. Each pole loop has 313. A separate triangle check found no intersections outside the gripping or supporting hands. Both seams match within 0.001 mm. Sampling can miss brief crossings and vertex distances cannot measure pressure.

Headless Chromium on macOS played both clips at 1×. Six 5.7 s runs covered the right and low views of the pike and the front, right and two grip views of the turn. Each crossed the seam once. Animation callbacks averaged 59.83–60.00 Hz with a longest interval of 33.4 ms. Physical display refresh was not measured. Playback checks included 16 reverse seeks with cues and highlights, both pairs of props toggled off and on, and all six Learn stops.
