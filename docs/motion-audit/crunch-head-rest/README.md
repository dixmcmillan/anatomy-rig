# Two crunches that rest between reps

**Decision: option A for both clips.** The head and upper back now lie on the floor between reps. In `knees-up-cross-crunch` the elbows rest too, with the weights above them. Before, both clips held the head 66 to 67 up and balanced on the seat and low back.

[`thoracic-twist-crunch`](#thoracic-twist-crunch) · [`knees-up-cross-crunch`](#knees-up-cross-crunch) · [What changed in the pose](#what-changed-in-the-pose) · [Limits of this check](#limits-of-this-check)

This is batch T3 of the [third pass](../third-pass.md#still-open). Option A is the agent's recommendation. It follows the maintainer's earlier picks for [mini wipers](../posture-options/README.md#mini-wipers) and the [straight-knee hold](../seat-curl-support/README.md), and **the maintainer has not reviewed it yet**.

Sizes are in mm, measured at every key, frame and half frame unless a time is given. "Off balance" is how far the centre of mass is outside everything that touches. "Between reps" is 0, 2.3 and 4.6 s, which share one pose. The tops are at 1.2 and 3.5 s.

## Why rest the head

No line in either clip asks the head or shoulders to stay up. Both ask for the opposite:

- **Twist crunch:** "Lie on your back", "Lower both shoulders" and "Lower your shoulders together before switching sides."
- **Cross crunch:** "Settle back and bend the elbow before changing sides."

**No text changed.** Phases, cues, times and muscle highlights are the same too.

## Thoracic twist crunch

| | Before | After |
| --- | ---: | ---: |
| Most off balance | 136 | **0** |
| Head, between reps | 66 | 1 |
| Upper back, between reps | 17 | 2 |
| Lowest ribs, whole clip | 15 to 20 | 0 to 2 |
| Seat, whole clip | 2 | 2 to 3 |
| Calves above the bench | 1 | 1 to 2 |
| Head, top | 216 | 197 |
| Closest the reaching fingertip comes to the opposite knee joint | 129 | 123 |

![Before and after](thoracic-twist-crunch-before-after.jpg)

The options:

![Current and options A and B at the start, top and between reps](thoracic-twist-crunch-options.jpg)

| | Current | A. Head and upper back rest | B. Head hovers |
| --- | ---: | ---: | ---: |
| Most off balance | 136 | **0** | **0** |
| Head, between reps | 66 | 1 | 20 |
| Upper back, between reps | 17 | 2 | 2 |
| Neck bend, between reps and top | 9°, 14° | −5.5°, 14° | 1.5°, 14° |
| Low back bend, between reps and top | 0°, 0° | 0°, 4° | 0°, 4° |
| Upper back bend, between reps and top | 0°, 24° | 0°, 26° | 0°, 26° |
| Upper back turn at the top | 28° | 28° | 28° |
| "Lie on your back" | Head and shoulders up | **True** | Head up |
| "Lower both shoulders" | They stop 17 up | **True** | **True** |
| "Arms reaching up", "Reach toward right knee" | True | True | True |

## Knees-up cross crunch

| | Before | After |
| --- | ---: | ---: |
| Most off balance, weights ignored | 132 | **0** |
| Most off balance, two 5 kg weights on a 70 kg person | 187 | **0** |
| Head, between reps | 67 | 2 |
| Upper back, between reps | 17 | 1 |
| Lowest ribs, whole clip | 16 to 24 | 0 to 5 |
| Elbows, between reps | 70 | 1 |
| Elbow that is not pressing, whole curl | 42 to 70 | 0 to 1 |
| Head, top | 225 | 205 |
| Pressing hand, top | 562 | 571 |
| Closest dumbbell to the knee block | 16 | 37 |
| Closest dumbbell to a leg | 77 | 57 |

![Before and after](knees-up-cross-crunch-before-after.jpg)

The options:

![Current and options A, B and D at the start, top and between reps](knees-up-cross-crunch-options.jpg)

| | Current | A. Head, upper back and elbows rest | B. Head hovers | D. Arms as now |
| --- | ---: | ---: | ---: | ---: |
| Most off balance, weights ignored | 132 | **0** | **0** | **0** |
| Head, between reps | 67 | 2 | 23 | 0 |
| Upper back, between reps | 17 | 1 | 1 | 1 |
| Elbows, between reps | 70 | 1 | 1 | 54 |
| Closest dumbbell to the knee block | 16 | 37 | 37 | **touches** |
| Neck bend, between reps and top | 9°, 20° | −6.5°, 20° | 1.5°, 20° | −6.5°, 20° |
| Low back bend, between reps and top | 0°, 0° | 0°, 4° | 0°, 4° | 0°, 4° |
| Upper back bend, between reps and top | 0°, 24° | 0°, 26° | 0°, 26° | 0°, 26° |
| Upper back turn at the top | 24° | 24° | 24° | 24° |
| "Hold the weights above the elbows" | **Untrue** | **True** | **True** | **Untrue** |
| "Settle back" | Head and shoulders up | **True** | Head up | **True** |
| "Press left weight up", "Lower and bend" | True | True | True | True |

- **D was added** because resting the head alone leaves the weights hanging out past the head. The setup says "above the elbows", so A moves the arms as well.
- **The pressing arm finishes 7° higher at the shoulder.** With the old angle, the new arm path took the dumbbell 11 into the knee block. Neither audit scan catches that, so the new test checks it.

## What changed in the pose

| | Between reps | Top |
| --- | --- | --- |
| Pelvis tip | −90° → −92° | −90° → −96° |
| Hips, which keeps the legs in place | 90° → 88° | 90° → 84° |
| Low back | 0° | 0° → 4° |
| Upper back | 0° | 24° → 26° |
| Neck | 9° → −5.5° in the twist crunch, −6.5° in the cross crunch | unchanged |

- As in the [seat curls](../seat-curl-support/README.md), the pelvis tips back with the low back. The ribs stay down while the shoulders curl up.
- **No option has an angle within 2° of a limit.** The closest neck limit is 30° away at the top.
- Each joint used in the curl is now named at every key.

[`crunch-head-rest.test.mjs`](../../../scripts/audit/crunch-head-rest.test.mjs) checks the supports, the resting elbow and the dumbbell clearance. Both tests in it fail on the old clips. `drift.mjs` and the main scan raise nothing on either clip.

## Limits of this check

- Judged from stills and measurements on the Original figure. Playback was not watched. Neither clip offers other figure builds.
- Balance uses standard segment masses.
- The bottom edge of the rib cage sits 12 to 15 up between reps. The ribs above it and the low back below it are down.
