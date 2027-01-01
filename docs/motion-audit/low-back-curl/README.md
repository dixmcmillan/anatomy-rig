# Low back curl in three clips on the back

**`supine-hamstring-activation` is fixed. `single-leg-heel-dig-bridge` and `lumbar-roll-up` need a pick, and their motion files have not changed.**

[`supine-hamstring-activation`](#supine-hamstring-activation) · [`single-leg-heel-dig-bridge`](#single-leg-heel-dig-bridge) · [`lumbar-roll-up`](#lumbar-roll-up) · [Checks](#checks)

These clips were [listed](../../research/cue-timing.md#poses-that-may-contradict-good-advice) as arching the low back where the text asks for a curl. The fix follows the [medium curl](../supine-curl-support/README.md) already picked for `reverse-crunch`.

| Clip | The text asks for | The figure did | Cause |
| --- | --- | --- | --- |
| `supine-hamstring-activation` | "Curl the pelvis up while the ribs stay low" | Arched 11°, head 5 to 41 mm up | The pelvis stopped at -95°, so the arch made the lift |
| `single-leg-heel-dig-bridge` | "Roll the pelvis off the mat" | Arched 8°, head 21 to 41 mm up | The same |
| `lumbar-roll-up` | "A small pelvic lift as your lower back rounds" | Curled 3°, all supports down | The listing was out of date. An [earlier repair](../../spine-cutaway.md#does-the-roll-up-stay-curled) had already removed the 8° arch |

Lengths below are mm above the floor, lowest to highest over every key, frame and half frame. A positive low back angle is a curl. Pelvis tilt is -90° lying flat.

## supine-hamstring-activation

| | Before | After |
| --- | ---: | ---: |
| Low back at the top | -11° | 24° |
| Pelvis tilt at the top | -95° | -118° |
| Hip joint height | 115 to 205 | 116 to 175 |
| Seat | 2 to 94 | 3 to 70 |
| Head | 5 to 41 | 0 |
| Upper back | 0 to 1 | 2 |
| Ribs | 0 to 5 | 1 |
| Hands | 426 to 432 | 0 to 1 |
| Most movement of a heel's contact skin | 3.3 | 0.9 |

![Supine hamstring activation before and after](supine-hamstring-activation-before-after.jpg)

- **Arms.** They used to hang in the air with the elbows bent. They now rest beside the body as in `reverse-crunch`. The text does not mention them.
- **Lift.** The hips rise 59 where they rose 90. The extra height came from the arch.
- **Keys.** One waypoint halfway up and one halfway down keep the heels still. They repeat the label and cue of their phase.
- **Text.** Phases, cues, timing, muscles and teaching text have not changed.

## single-leg-heel-dig-bridge

**Needs a pick. Recommended: option A.** "Roll the pelvis off the mat" reads as a curl, and A matches the two-leg version. The name says bridge, and other bridges here keep the low back still, which is option C.

| | Now | A, medium curl | B, small curl | C, back stays straight |
| --- | ---: | ---: | ---: | ---: |
| Low back at the top | -8° | 24° | 11° | -3° |
| Pelvis tilt at the top | -94° | -118° | -104° | -98° |
| Hip joint height | 115 to 176 | 116 to 175 | 116 to 146 | 116 to 175 |
| Seat at the top | 64 | 70 | 36 | 64 |
| Head | 21 to 41 | 0 | 0 | 0 to 1 |
| Ribs | 0 to 2 | 1 | 1 | 1 to 2 |
| Hands | 218 to 256 | 0 to 1 | 0 to 1 | 1 |
| Most movement of the left heel's contact skin | 2.0 | 0.9 | 0.5 | 0.9 |

![The current clip and three options](single-leg-heel-dig-bridge-options.jpg)

All three put the head and arms on the floor. The right heel stays at least 111 above the bench. With C, "roll the pelvis off the mat" should become "lift the pelvis off the mat".

## lumbar-roll-up

**Needs a pick. Recommended: option A.** The clip is not wrong today, but 3° is hard to see where the text says the lower back rounds. A makes it visible and still fits "just off the floor". B matches `reverse-crunch`.

| | Now | A, small curl | B, medium curl |
| --- | ---: | ---: | ---: |
| Low back at the top | 3° | 11° | 25° |
| Pelvis tilt at the top | -95° | -104° | -118° |
| Hip joint height | 106 to 127 | 106 to 147 | 106 to 175 |
| Seat at the top | 17 | 37 | 69 |
| Head, arms and hands | 0 | 0 | 0 |
| Upper back and ribs | 2 to 3 | 2 to 3 | 2 to 3 |
| Off balance | 0 | 42 | 50 |

![The current clip and two options](lumbar-roll-up-options.jpg)

The off balance reading comes midway, when the seat lifts before the knees are fully in. Drawing the knees in slightly earlier should reduce it once an option is picked. Either option also needs new numbers in the [lift test](../../../scripts/audit/support-intent.test.mjs), the [angle test](../../../viewer/test/viewer_framing.test.mjs) and the [spine guide](../../spine-cutaway.md).

## Checks

[`supine-curl.test.mjs`](../../../scripts/audit/supine-curl.test.mjs) now covers `supine-hamstring-activation`: the curl, every support and both planted heels. It fails on the old clip. The other two clips get a test with their pick.

The [block test](../../../scripts/audit/knee-blocks.test.mjs) expected this clip's hips to rise more than 85. It now expects more than 60.

The options are in [`prototypes`](prototypes) so a pick can be copied straight in. Measured on the Original figure and judged from stills, not live playback.
