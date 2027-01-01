# Equipment that drifted from the body

The three clips in [batch 6 of the library report](library-coverage.md#suggested-fix-batches). Each had a different cause. Labels, cues and timing are unchanged, and no keys were added. Three more ball clips were [fixed later](#three-more-balls), then [two more](#the-last-two-balls).

Every number is the range over **every half frame** of the baked clip, measured against the equipment the viewer draws.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [Ball scapular circles](#the-ball-shrank) | Ball diameter (mm) | 579 to 647 | 619.1 to 619.3 |
| | Nearest palm skin to the ball (mm) | 12.1 to 12.5 | 0.1 |
| | Deepest hand skin in the ball (mm) | 0 | 2.5 |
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

The first version pinned only the left hand, so the ball drifted up to 6 mm sideways between keys. Now [each hand is pinned to the other](#the-sideways-drift) and it stays on the midline.

## Three more balls

These clips had the same fault to a smaller degree. Each ball now keeps one size, with flat palms on it. Every number is the range over every half frame.

| Clip | Diameter before (mm) | After | Palm gap before (mm) | After | Deepest hand skin after (mm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `half-kneeling-ball-hip-flexor-stretch` | 577 to 587 | 586.0 to 586.1 | 15.6 to 15.8 | 0.4 to 0.5 | 0.7 |
| `single-leg-overhead-ball-lift` | 360 to 371 | 364.9 to 365.0 | 23.1 to 23.5 | 0.6 | 0.6 |
| `half-kneeling-ball-twist-press` | 619 to 624 | 620.8 to 621.4 | 23.8 to 27.9 | 0.7 to 0.8 | 0.6 |

Only the fingertips and thumbs used to touch. The hands come in by the old gap and lie flat, so the arms change slightly. Largest changes at any key, in degrees:

| Clip | Elbow | Shoulder flexion | Shoulder abduction | Shoulder rotation | Wrist flexion |
| --- | --- | --- | --- | --- | --- |
| Hip flexor stretch | 29 to 26 at the start, 13 to 9 in the press | +2 | under 1 | under 1 | +18 |
| Overhead lift | under 1 | under 1 | 3 closer | under 1 | +5 |
| Twist press, at center | 58 to 57 | +1 | 3 closer | 1 inward | -1 |
| Twist press, pressing arm | 24 to 27 | 77 to 70 | 3 closer | 1 outward | +1 |
| Twist press, bent arm | 65 to 56 | 52 to 65 | under 1 | 14 inward | -2 |

![Hip flexor stretch before and after: the palm lies on the ball instead of only the fingertips](equipment-drift-ball-hip-flexor.jpg)

![Overhead lift before and after: the same ball at the chest and overhead](equipment-drift-ball-overhead.jpg)

![Twist press before and after: both palms lie on the ball and the bent elbow sits a little higher](equipment-drift-ball-twist.jpg)

**The twist press needed the most change.** With the palm flat, the forearm of the bent arm would have sunk 11 mm into the ball. So the bent elbow lifts outward, and the ball sits 12 mm further forward at center and 18 mm in the turns. That forearm now rests on the ball, at most 1.7 mm in. It used to clear it by 3 mm. The wall moved 18 mm back to match. The ball still presses into the wall midway through each turn, by 9 mm at most instead of 16.

### The sideways drift

A pin used to move one hand to suit the other, and the ball followed it. When both hands now pin to each other in `touch` mode, each one goes half way. The gap holds and the middle of the ball stays on the authored path. A nearly straight arm also keeps its own elbow direction, so the elbow cannot flip.

This is a small change in both solvers. No other clip pins both hands to each other, so nothing else moves. These three clips and the scapular circle use it. The ball in the hip flexor stretch still moves 4 mm sideways, because the body shifts onto the front foot.

### The seated squeeze

In `seated-ball-adduction` the knees press in, and the whole ball used to shrink from 414 to 397 mm. A real ball would not shrink in every direction. It now narrows between the knees and bulges up, down and forward, so it keeps its volume. The dashed ring is the ball's outline at rest.

![Seated squeeze before and after: the ball used to shrink all round, and now narrows and bulges](equipment-drift-ball-squeeze.jpg)

| Measure, over every half frame (mm) | Before | After |
| --- | ---: | ---: |
| Width between the knees | 397 to 414 | 397 to 414 |
| Height and depth | 397 to 414 | 414 to 423 |
| Deepest leg skin in the ball | 0.5 to 3.1 | 2.5 to 3.2 |

**This is a viewer change.** A new `soft-ball` tag turns it on, so older viewers ignore it and draw the even shrink as before. No pose changed. The thighs close in behind the ball, so the back of it stays put and the bulge goes forward. At full squeeze its center sits 4 mm further forward than before.

### Every held ball

| Clip | Held by | Diameter now (mm) | Change |
| --- | --- | ---: | ---: |
| `standing-ball-scapular-cars` | Hands | 619 | 0.2 |
| `half-kneeling-ball-hip-flexor-stretch` | Hands | 586 | 0.1 |
| `single-leg-overhead-ball-lift` | Hands | 365 | 0.1 |
| `half-kneeling-ball-twist-press` | Hands | 621 | 0.6 |
| `kneeling-ball-thoracic-cars` | Hands | 600 | 0 |
| `seated-ball-adduction` | Knees | 397 to 414 wide, 414 to 423 tall | 16.8 and 8.7 |
| `kickstand-ball-squeeze-hinge` | Knees | 260 | 0 |

**Only the seated squeeze still changes by more than 3 mm, on purpose.** In `kickstand-ball-squeeze-hinge` the ball is at the smallest size the viewer draws.

`prone-ball-hip-car`, `prone-ball-shoulder-car`, `stability-ball-dead-bug`, `stability-ball-hover-squat` and `wall-ball-slider-hinge` use a ball with a fixed size.

## The last two balls

These balls already kept their size, but the body did not quite touch them. Only the motion files changed. Every number is the range over every half frame, in millimetres, and a negative number is inside.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| `kneeling-ball-thoracic-cars` | Palm to the ball | 25.9 | 0.3 |
| | Deepest hand skin in the ball | 2.8 | 0.1 |
| | Shin to the floor | 5.6 | -0.6 |
| | Top of the forefoot to the floor | 54.2 | 2.3 |
| | Toes to the floor | 37.6 | -0.9 |
| | Body outside its support | 215 to 284 | 0 |
| `kickstand-ball-squeeze-hinge` | Left knee to the ball | 1.4 to 5.0 | -0.8 to 0.2 |
| | Right knee to the ball | 0.4 to 4.9 | -0.8 to -0.2 |

### The kneeling circle

![Kneeling circle before and after: the palms lie on the ball, and the shins and feet lie on the floor](equipment-drift-ball-kneeling.jpg)

- **Palms.** It uses the `flat-palms` tag and the same method as the three clips above. Each hand comes in by 27 mm and the fingers open. The elbow bends 3° more and the upper arm sits 3° closer. The ball keeps its 600 mm size and its place. The arms hold one pose against the chest, so no hand-to-hand pin is needed.
- **Shins and feet.** The shins sloped up and the feet hung, so the body balanced on the fronts of the knees. The ankle now points 50° instead of 39°, the knee bends 3° more, and the shins and toes lie flat. The weight stays over the shins, at least 21 cm behind the knees and 29 cm ahead of the toes. That estimate leaves out the ball.
- **The shin pins are gone.** With both shins pinned, the solver sets the ankle height before the shin tilts, so the feet stay up even when the toes point. The legs never move in this clip, so the same leg angles and pelvis height at every key hold them still. Most other clips that kneel on two pinned shins have a similar gap, with the toes about 30 to 46 mm up. They are unchanged.

### The kickstand hinge

![Kickstand hinge before and after: the knees stay on the ball at the bottom](equipment-drift-ball-knees.jpg)

Both feet turned out a little, so the knees drifted apart as they bent. The left foot now turns in by 2.5° and the right by 2.1°, at every key. The knees stay on the ball all the way down and up.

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

**The bag, the flat palms and the soft ball need a new viewer release as well as new assets.** New clips in an older viewer are safe: each ball keeps its size but sits about 27 mm off the palms, the bag floats, and the squeezed ball shrinks evenly as before. Motion Studio in an older viewer would draw both hands together in the four pinned ball clips, because it solves the pins live. The pole needs only the assets. There are no new equipment kinds or manifest fields.

## Checks

The [tests](../../scripts/audit/equipment-drift.test.mjs) check all nine clips at every half frame, and every clip fails at least one of them on its old version. Only the Original figure was measured. The sheets are still frames from software rendering.
