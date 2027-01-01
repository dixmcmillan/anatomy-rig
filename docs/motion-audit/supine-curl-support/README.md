# Support for three clips on the back

**Decision: option A for all three.** The two curl clips now rest on the shoulder blades, ribs and head, not on the head alone. The rocking rolls start and end with the seat and both heels down. `pelvis_anterior_tilt` may now go to -120°.

[`reverse-crunch`](#reverse-crunch) · [`pelvic-roll-up-fly`](#pelvic-roll-up-fly) · [`supine-lumbar-rolls`](#supine-lumbar-rolls) · [Known leftovers](#known-leftovers)

This is fix batch 2 of the [library audit](../library-coverage.md#suggested-fix-batches).

## What was wrong

The clips use `"ground_contact": "floor"` with no pins, which puts the single lowest skin point on the floor.

- **Curl clips:** the low back arched where the cue asks for a curl. That sloped the chest down toward the head by 7° in the crunch and 23° in the fly, so the head landed first and lifted the rest.
- **Rocking rolls:** the heels were 49 mm lower than the seat.
- **Schema limit:** the pelvis stopped at -95°, 5° past lying flat, so a real curl over a flat chest was out of reach. The new minimum is -120°.

Phases, cues, timing, muscles and teaching text have not changed.

[`supine-curl.test.mjs`](../../../scripts/audit/supine-curl.test.mjs) checks these supports. Every test for these clips fails on the old clips.

Lengths below are mm above the floor, lowest to highest over every half frame. "Off balance" is how far the centre of mass is outside everything that touches.

## Reverse crunch

| | Before | After |
| --- | ---: | ---: |
| Head | 0 | 0 |
| Upper back | 6 to 20 | 2 to 3 |
| Ribs | 5 to 21 | 1 to 2 |
| Hands | 0 to 99 | 1 |
| Seat | 4 to 28 | 3 to 67 |
| Low back at the top | 15° extended | 24° curled |
| Off balance | 502 | 0 |

![Reverse crunch before and after](reverse-crunch-before-after.jpg)

Option B rounded the upper back for a bigger curl, with the seat 144 up, but needed -130°. Option C stayed within the old limit and lifted the seat only 13.

![The old clip and three options](reverse-crunch.jpg)

## Pelvic roll-up fly

| | Before | After |
| --- | ---: | ---: |
| Head | 0 to 66 | 0 |
| Upper back | 0 to 29 | 1 to 3 |
| Ribs | 0 to 41 | 0 to 1 |
| Seat | 3 to 148 | 4 to 60 |
| Low back at the top | 13° extended | 25° curled |
| Off balance | 470 | 70 |
| Closest dumbbell to a thigh | 258 | 163 |
| Closest dumbbell to a shin | 262 | 147 |

The hips lift less than half as high. The old height came from tipping onto the head.

From the side a dumbbell seems to touch the thigh. The view from the feet shows the gap. Nothing crosses at any half frame, so the arm path did not change.

![Pelvic roll-up fly before and after](pelvic-roll-up-fly-before-after.jpg)

![The old clip and option A](pelvic-roll-up-fly.jpg)

## Supine lumbar rolls

| At 0 and 4.3 s | Before | After |
| --- | ---: | ---: |
| Seat | 49 | 0 |
| Heels | 0 | 0 |
| Off balance | 163 | 0 |

Only the first and last keys changed. The tuck keeps its shape and leans back 8°. Option B put the feet further out, which opened the knees from 127° to 101° against "Keep your knees close".

![Supine lumbar rolls before and after](supine-lumbar-rolls-before-after.jpg)

![The old clip and two options](supine-lumbar-rolls.jpg)

## Known leftovers

- **The fly still reads 70 off balance** at 0.57 and 2.48 s, as the hips pass through the lift with no arms on the floor. The reading ignores the dumbbells. With two 5 kg weights on a 70 kg body it is 55.
- **The rocking rolls still slide the seat about 120** along the floor, because the body turns in place and does not travel as it rolls. [Since fixed](../roll-travel.md). Rocked back at 2.1 s, it reads 162 off balance as it reverses.

Measured on the Original figure and judged from stills, not live playback.
