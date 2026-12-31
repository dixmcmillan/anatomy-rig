# Floor support in the crawl and bench support in the loaded stand

[Movement review #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Original findings](cue-timing-floor-transitions.md#physical-review) · [Before](https://github.com/dixmcmillan/anatomy-rig/tree/ebc6b8bba3e8aecb140e966fa04ef37658c21d62) · [Compiled checks](../../scripts/audit/crawl-and-stand.test.mjs)

The crawl now keeps a palm and the opposite knee down while the other pair lifts. In the stand, the seat stays on the bench through both hinges. The figure carries both weights for the whole repetition. The description now matches that action. All eleven key times, cues, labels, highlights and easing settings are unchanged.

![Matching viewer frames before and after at the crawl setup, left palm support, mirrored lift, two bench contacts and right dumbbell grip.](crawl-and-stand.jpg)

## Crawl in place

The floor mode grounds the lowest point on the whole figure. A thumb tip or the swinging foot could lift every intended support. Turning the forearms and opening the thumbs let both palms settle with a small increase in upper back flexion. The bent knee now folds another 13° during the lift to carry the foot with it. The elbow still bends from 8° to 49° and the opposite hip from 85° to 118°.

Distances are in millimeters. Positive values indicate clearance and negative values indicate overlap. Sides belong to the figure.

| Replay in seconds | Before | Revised |
| --- | --- | --- |
| [Start](http://localhost:5173/?motion=crawl-in-place&t=0&view=-1.786_0.396_0.2_0_0.34_0.08) and [switch at 1.6](http://localhost:5173/?motion=crawl-in-place&t=1.6&view=front) | Only thumbs down. Both palms +34.68, knees +23.66 and +24.03. | Palms +0.43, knees +0.19 and +0.55. Same at 3.2. |
| [Right hand and left knee at 0.8](http://localhost:5173/?motion=crawl-in-place&t=0.8&view=three_quarter) | Right hand +140.14 and left knee +99.28, but left foot down and right knee +28.81. | Right hand +102.08, left knee +95.32 and left foot +96.03. Right knee +0.55. |
| [Left palm at 1.067](http://localhost:5173/?motion=crawl-in-place&t=1.067&view=0.827_0.125_0.682_0.2_0.105_0.51) and [right palm at 2.667](http://localhost:5173/?motion=crawl-in-place&t=2.667&view=-0.827_0.125_0.682_-0.2_0.105_0.51) | Even the lower hand +9.26, palm +43.94. | Each supporting palm +0.43. The free hand still clears by about 64 during the return. |
| [Left hand and right knee at 2.4](http://localhost:5173/?motion=crawl-in-place&t=2.4&view=-1.779_0.43_0.78_0_0.37_0.1) | Right foot down, left knee +28.44 and right palm +39.45. | Left hand +102.08, right knee +95.43 and right foot +96.03. Left knee +0.19. |

On both diagonals, 19 vertices assigned to the hand or palm bones stay within 5 of the floor across a span of 48. The lowest shin vertex stays within 17 of the knee joint. Supporting wrist and knee centers move less than 0.001. The foot behind the supporting knee stays about 5 mm clear.

## Seated pick up and stand

The original hinge moved the pelvis forward 147 mm, past the front of the pad. With the feet farther under the knees, the bench 108 mm farther forward and the hip angles adjusted, the pelvis travels 22 mm. The bench height stays at 352 mm. Each handle now stays between the heel and toes in side view throughout the rise and descent.

| Replay in seconds | Before | Revised |
| --- | --- | --- |
| [Rest at 0](http://localhost:5173/?motion=seated-pick-up-to-stand&t=0&view=-1.3_0.481_-0.47_0_0.44_-0.31) and 8.3 | Seat +14.74 over the pad. | Seat +1.73. Both handles at 478. |
| [Stand starts at 1.6](http://localhost:5173/?motion=seated-pick-up-to-stand&t=1.6&view=-1.95_0.622_0.07_0_0.56_-0.185) and [come upright at 6.7](http://localhost:5173/?motion=seated-pick-up-to-stand&t=6.7&view=side_right) | Seat +58.74. Lowest weight point +158.72. | Seat +1.73. Handles at 205, lowest weight point +131.21. The seat clears by 7.56 at 1.7 on the rise. |
| [Stand at 3.3](http://localhost:5173/?motion=seated-pick-up-to-stand&t=3.3&view=front) and [right grip](http://localhost:5173/?motion=seated-pick-up-to-stand&t=3.3&view=-0.979_0.896_0.099_-0.33_0.876_0.075) | Little finger side of each hand inside the collar by 6.67 and head by 1.67. | Collar +1.68, head +6.68. Handles at 873. The seat rises 411 above pad height. |
| [Sit back at 5.1](http://localhost:5173/?motion=seated-pick-up-to-stand&t=5.1&view=-1.429_0.492_-0.14_0_0.447_-0.316) | Seat +81.00. | Seat +1.18. Handles at 387. From here to 6.7 the hip-to-shoulder line tips from 30° to 57° forward of vertical. |

- **Support.** Measure the lowest pelvis or proximal thigh vertex inside the pad footprint. Checking each half separately gives −1.37 to +1.97 mm during 0–1.6 and 5.1–8.3. The [contact patch check](../../scripts/audit/support-intent.mjs) gives at most 10.77 of seat travel during the hinges and 0.09 of sole travel over the whole clip. Heel and toe heights stay within 1.12. These distances cannot establish pressure or balance.
- **Grip.** Both grip values stay at 79. Local palm, finger and thumb angles let the fingers wrap without striking the ends. Using the [viewer transforms](../../scripts/audit/equipment.mjs), test each handle, both collars and both heads against [skin triangles](../../scripts/audit/solids.mjs). Only the holding hand may intersect its own handle. Both original weights crossed the hand at every sample. Neither revised weight crosses other skin. The nearest digit vertices range from −2.50 to +0.84 relative to the handle at the keys. The hand still overlaps the handle by 5.87 mm. This is a posed grasp. There is no simulated compression, pickup or release.
- **Equipment.** The nearest sampled leg or pelvis vertex clears the weights by at least 92. The weight bounds clear the bench by at least 41. Only the figure is baked into the GLB.

## Repeat the comparison

Build matching assets for each revision following the [audit instructions](../../scripts/audit/README.md). Run the viewer with `npm --prefix viewer run dev -- --port 5173 --strictPort` for the links. The gallery uses the same cameras at 480 × 320 with muscle colors off.

```sh
node scripts/audit/run.mjs crawl-in-place seated-pick-up-to-stand
node --test scripts/audit/crawl-and-stand.test.mjs
python3 -m unittest discover -s scripts/tests -p 'test_cue_timing*.py'
```

The general scan flagged neither version. It does not infer the crawl diagonals, a seated plant or all dumbbell collisions. All three focused checks fail on the original exports and pass after the repairs. The measurements use the default skin at 30 fps, half frames and endpoints, giving 193 crawl and 499 stand samples. The 1.067 and 2.667 links round to milliseconds. Skin regions follow the first exported influence. Sub-frame crossings, other figure builds and contact forces remain untested.

Temporary headless Playwright runs used the Mac Metal renderer at 1× through a wrap in right and three-quarter views. The revised crawl averaged 59.95 and 60.51 frames/s respectively. The stand averaged 60.17 and 60.00. These rates count animation callbacks per elapsed second. Display cadence can vary. The runs checked forward and reverse seeks, prop visibility, phase text, muscle lists and all 34 shader values. Neither clip has Learn steps. Loop seam displacement stayed below 0.001 mm. Comparing the live solver to every baked frame gave maximum differences of 0.001 mm and 0.039°.
