# Floating knees and sudden starts

Batches 4 and 7 of the [library report](library-coverage.md#suggested-fix-batches). **Four kneeling clips now rest the knee, shin and toes on the floor, and six clips start moving from rest.** No key time, authored pose, phase, cue or muscle highlight changed.

## Floating knees

![The rear leg of each clip from floor level, before on the left and after on the right](floating-knees.jpg)

Height of the lowest skin above the floor, at every half frame, in mm. Negative is below the floor.

| Clip | Shin before | Shin after | Rear toes before | Rear toes after | Pelvis lower by |
| --- | ---: | ---: | ---: | ---: | ---: |
| `half-kneeling-ankle-rock` | 18.2 to 18.9 | -0.8 to -0.2 | 25.8 to 26.1 | 1.1 to 1.5 | 19 |
| `half-kneeling-hip-extension-pails-rails` | 18.6 to 19.4 | -1.1 to -0.2 | 25.9 to 26.5 | 1.1 to 1.2 | 16 to 20 |
| `half-kneeling-ankle-dorsiflexion-pails-rails` | 18.0 to 19.0 | -1.0 to -0.1 | 24.0 to 24.5 | 0.6 to 1.0 | 18 to 19 |
| `half-kneeling-pole-shoulder-opener` | 19.6 | -0.4 | 24.0 | 1.8 | 5 |

**Cause.** The pin itself was too high. The compiler kept the knee joint of a pinned shin at least 35 mm up whenever the other foot was planted. The skin under this knee is only about 16 mm thick, so the rest showed as a gap. Clips that kneel on both knees already measured the skin instead.

**Fix.** Both solvers now measure the skin for half kneeling too. The pelvis comes down with the knee, so the width of the stance stays the same. The ankle is then fitted until the toes touch. The four motion files did not need to change.

**The exercise is the same.** The front heel stays 1.1 mm and the toes 0.8 mm from the floor, as before, and the sole moves less than 1 mm. The front shin keeps its angle to within 0.2° and the front knee bends up to 2.5° more. In the pole clip the rear thigh is 6° closer to upright and the right elbow is 1° straighter.

**No pad.** None of the four texts mentions a pad or mat, so the knee goes to the floor. The library does have one: a thin box named `knee_pad`, used by [Half-Kneeling Paddle Stretch](../../motions/half-kneeling-dowel-paddle.json). That clip also pins a shin and a foot. The solvers leave a knee alone when a box or yoga block is under it, and its compiled file is identical byte for byte.

The kneecap sits 9 to 15 mm up because the top of the shin touches first. There is also a small natural arch under the middle of the shin.

## Sudden starts

![Speed over time for each clip. Before, the line jumps to full speed at the start. After, it climbs from zero](sudden-starts.jpg)

Largest change in speed of any point on the body between two baked frames, in mm/s. Each figure covers the key and one frame either side.

| Clip | Start (s) | Before | After | End of the same move (s) | Before | After | New easing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `double-yoga-block-pike-fold` | 0 | 3,424 | 82 | 2 | 15 | 43 | `smooth` |
| `suitcase-step-and-balance` | 0 | 1,440 | 85 | 1.6 | 25 | 71 | `smooth` |
| `kickstand-kettlebell-deadlift` | 1.6 | 1,402 | 160 | 2.4 | 113 | 152 | `smooth` |
| `pilates-saw` | 10 | 1,365 | 159 | 11 | 168 | 168 | `smooth` |
| `warrior-ii-to-reverse-warrior` | 1.58 | 1,017 | 281 | 2.13 | 98 | 169 | `ease_in` |
| `kettlebell-goblet-squat` | 2.3 | 977 | 50 | 4.2 | 19 | 22 | `smooth` |

A key's easing shapes the move that arrives at it. `ease_out` and `linear` leave at speed. `smooth` and `ease_in` leave from rest. `smooth` also stops at the end, while `ease_in` arrives moving.

The warrior needs `ease_in` because the arm keeps going through the next key. With `smooth` it would stop there and jump again, by 760 mm/s at 2.13 s.

The moves take the same time as before, so a gentle start means a faster middle in the warrior: it peaks at 1,415 mm/s, up from 1,079.

## Follow-up: a sudden stop and an elbow twitch

Two faults that the first fix left alone. Phases, cues and teaching text are unchanged.

![Speed over time. The warrior now slows to zero at 6.17 s, and the spikes in the pike are gone](stops-and-settling.jpg)

Largest change in speed of any point on the body between two baked frames, in mm/s.

| Clip | Move (s) | Before | After |
| --- | --- | ---: | ---: |
| `warrior-ii-to-reverse-warrior` | 4.5 to 5.54 | 573 at 5 s | 289 at 4.54 s |
| `warrior-ii-to-reverse-warrior` | 5.54 to 6.75 | 881 at 6.17 s | 271 at 6.71 s |
| `double-yoga-block-pike-fold` | 0 to 2, down | 1,226 at 1.7 s | 128 at 1.93 s |
| `double-yoga-block-pike-fold` | 3.2 to 5.2, up | 1,226 at 3.5 s | 128 at 3.27 s |

**Warrior.** The arm ran at a steady speed into 6.17 s and stopped there. `ease_out` alone would have moved the jolt to 5.54 s, because it starts at twice the average speed. The poses at 5 and 5.54 s now sit further along the same path, so each part hands over at the speed the next one starts with. This also removes a smaller jolt at 5 s. The held poses and all key times are the same. The way back starts faster as a result, peaking near 1,300 mm/s, up from about 1,050.

**Pike fold.** The hand pin was pulling on an arm that could not reach yet. Until 1.7 s the solver held the arm straight toward the block. The palm then landed while the trunk was still sinking, so the elbow snapped from 7° to 56°. The file asked for 12°, which never showed.

![Hands on the blocks from the left side, before above and after below](pike-fold-hands.jpg)

The arm now bends on the way down to the angles the hold needs. The palm reaches the block at 1.9 s and the pin takes over from there. It lets go at 3.3 s on the way up. Two keys were added for this, each repeating the phase and cue already showing. From 1.9 to 3.3 s the palm stays within 1.3 mm of the block top and its skin moves less than 4 mm. In the hold the shoulder and elbow sit within 6 mm of where they were. The hands now come down from in front of the blocks instead of straight above them.

**Kickstand deadlift, left alone.** It still pauses for an instant at 2.4 s. One key cannot fix it: easing only the key at 2.4 s makes the lift stop dead there, and easing only the key at 3.2 s makes it start with a jolt. Changing both, to `ease_in` then `ease_out`, removes the pause and leaves a 275 mm/s change at 2.4 s. [Since fixed](speed-changes.md) that way.

## Checks

- [floating-knees.test.mjs](../../scripts/audit/floating-knees.test.mjs) holds the knee, shin, rear foot and front foot within 3 mm of the floor at every half frame. It also limits the speed change at both ends of each move to 350 mm/s. All ten tests fail on the old clips. Four more check every frame of the moves in the follow-up, and all four fail on the clips before it.
- `node scripts/audit/drift.mjs` on the ten clips no longer reports the four `gap` leads, the three false `balance` leads they caused, or a `pop` at any of the named starts.
- The main scan flags nothing in the ten clips.
- The TypeScript solver matches every compiled clip.

These are stills and measurements. Playback was not watched in real time.
