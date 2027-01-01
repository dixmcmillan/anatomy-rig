# Equipment that drifted from the body

The three clips in [batch 6 of the library report](library-coverage.md#suggested-fix-batches). Each had a different cause. Labels, cues and timing are unchanged, and no keys were added.

Every number is the range over **every half frame** of the baked clip, measured against the equipment the viewer draws.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [Ball scapular circles](#the-ball-shrank) | Ball diameter (mm) | 579 to 647 | 619.7 to 619.8 |
| | Nearest palm skin to the ball (mm) | 12.1 to 12.5 | 0 to 0.2 |
| | Deepest hand skin in the ball (mm) | 0 | 2.6 |
| [Thoracic opener](#the-hand-swung-round-the-pole) | Palm's angle round the pole | 79° of travel | 0.5° of travel |
| | Palm to the pole's center (mm) | 16.6 to 32.0 | 17.1 to 17.2 |
| | Palm height (mm) | 5.7 of travel | 0.1 of travel |
| [Step bridge](#the-sandbag-floated) | Bag to the hip crease (mm) | 7.2 to 15.7 | -2.7 to 1.1 |

`drift.mjs` reported 65.2 mm of `span`, 33.8 mm of `slip` and 23.2 mm of `hold`. It now reports nothing for these clips.

## The ball shrank

![Ball scapular circles before and after: the ball keeps its size and the palms lie on it](equipment-drift-ball.jpg)

**Cause:** the motion file. The viewer draws a ball to fit the gap between the palms. The clip moved only the shoulder blades, which also changed that gap.

- The shoulder angles now keep the hands 620 mm apart at each key. A hand-to-hand pin holds that between keys, where they would otherwise bow out by 12 mm.
- The elbows bend 22° instead of 9°. Any straighter, and the pin turns the left elbow out further than the right.
- Only the thumbs used to touch the ball. The hands now lie flat on it. The viewer leaves 20 mm for cupped fingers, so a new `flat-palms` tag closes that space.
- The ball also dropped 17 mm in the first two frames of each loop, because one key left out a collarbone angle that the next key set. Every key now sets it.

The pin moves the left hand only, so the ball drifts up to 6 mm sideways between keys.

### Other clips with a ball

None has this fault to the same degree, and none shares a one-line fix. They are unchanged.

| Clip | Held by | Diameter (mm) | Change |
| --- | --- | ---: | ---: |
| `half-kneeling-ball-hip-flexor-stretch` | Hands | 577 to 587 | 10.2 |
| `single-leg-overhead-ball-lift` | Hands | 360 to 371 | 11.2 |
| `half-kneeling-ball-twist-press` | Hands | 619 to 624 | 5.3 |
| `kneeling-ball-thoracic-cars` | Hands | 600 | 0 |
| `seated-ball-adduction` | Knees | 397 to 414 | 16.8 |
| `kickstand-ball-squeeze-hinge` | Knees | 260 | 0 |

`seated-ball-adduction` is a squeeze, so some change is intended. The first two would need the same hand-to-hand pin. In all four held by the hands, the fingers touch and the palms sit 16 to 27 mm off.

`prone-ball-hip-car`, `prone-ball-shoulder-car`, `stability-ball-dead-bug`, `stability-ball-hover-squat` and `wall-ball-slider-hinge` use a ball with a fixed size.

## The hand swung round the pole

![Thoracic opener before and after: the hand closes round the pole and the elbow bends behind it](equipment-drift-pole.jpg)

**Cause:** the motion file. The pole stood 3 cm beyond the reach of a straight arm. The grip pin fell short at the start and caught up as the body leaned in, which looked like the hand swinging.

- The pole stands within reach, so the elbow starts softly bent and the pin holds all the way through. The pole is 5 cm further out and 4 cm closer to the front of the body than before, and the grip is 3 cm lower.
- The grip turns 43° outward to line up with the forearm. The wrist used to bend 104° in the hinge. It now bends 36°.
- The elbow travels back as the chest turns away, instead of dropping under the hand.
- The pole used to rest on the heel of the palm beside a closed fist. The fingers and thumb now close on it.

The hinge, the turn and the free left arm are unchanged.

## The sandbag floated

![Step bridge before and after: the bag moves from above the thigh to resting on it](equipment-drift-bag.jpg)

**Cause:** the viewer. It held the bag a fixed 145 mm from the thigh bone. The skin there is 92 to 95 mm from the bone and the bag reaches down 37 mm, so 13 to 16 mm of air was left.

- The bag sits 16 mm lower and 2 cm closer to the midline, where the crease is highest.
- It tips 10° down the outside of the thigh, and a quarter of the way toward the pelvis, so it stays across the crease as the hip folds.

No pose changed. The bag is rigid, so its outer end still overhangs where the thigh curves away. On the right hip, which no clip uses yet, the gap is -1.1 to 1.7 mm. A bag on the pelvis, also unused, keeps its old position and was not checked.

**The first report's 23 mm was partly the ruler.** The scan measured to the bag's corners, which overhang the thigh. It now measures to the faces, and reads 19.7 mm on the old bag.

## Release

**The bag and the flat palms need a new viewer release as well as new assets.** New clips in an older viewer are safe: the ball keeps its size but sits about 27 mm off the palms, and the bag floats as before. The pole needs only the assets. There are no new equipment kinds or manifest fields.

## Checks

The [tests](../../scripts/audit/equipment-drift.test.mjs) check all three at every half frame, and each fails on the old clips and viewer. Only the Original figure was measured. The sheets are still frames from software rendering.
