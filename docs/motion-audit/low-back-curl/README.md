# Low back curl in three clips on the back

**Decision: option A for the single-leg bridge and the roll-up.** Both bench clips now curl the low back 24°, and the roll-up curls 11°. The head, back and hands rest on the floor in all three. Phases, cues, timing, muscles and teaching text have not changed.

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

**Picked: option A**, which reads "roll the pelvis off the mat" as a curl and matches the two-leg version.

![Single-leg bridge before and after](single-leg-heel-dig-bridge-before-after.jpg)

The arms and waypoints changed as in the two-leg clip. The right leg stays level with the block and its heel clears the bench by at least 111, down from 118.

| | Before | A, medium curl | B, small curl | C, back stays straight |
| --- | ---: | ---: | ---: | ---: |
| Low back at the top | -8° | 24° | 11° | -3° |
| Pelvis tilt at the top | -94° | -118° | -104° | -98° |
| Hip joint height | 115 to 176 | 116 to 175 | 116 to 146 | 116 to 175 |
| Seat at the top | 64 | 70 | 36 | 64 |
| Head | 21 to 41 | 0 | 0 | 0 to 1 |
| Ribs | 0 to 2 | 1 | 1 | 1 to 2 |
| Hands | 218 to 256 | 0 to 1 | 0 to 1 | 1 |
| Most movement of the left heel's contact skin | 2.0 | 0.9 | 0.5 | 0.9 |

![The old clip and three options](single-leg-heel-dig-bridge-options.jpg)

Option C kept the low back still, as other bridges here do.

## lumbar-roll-up

**Picked: option A.** The old 3° was hard to see where the text says the lower back rounds. 11° is visible and still fits "just off the floor".

![Lumbar roll-up before and after](lumbar-roll-up-before-after.jpg)

| | Before | A, small curl | B, medium curl |
| --- | ---: | ---: | ---: |
| Low back at the top | 3° | 11° | 25° |
| Pelvis tilt at the top | -95° | -104° | -118° |
| Hip joint height | 106 to 127 | 106 to 147 | 106 to 175 |
| Seat at the top | 17 | 37 | 69 |
| Head, arms and hands | 0 | 0 | 0 |
| Upper back and ribs | 2 to 3 | 2 to 3 | 2 to 3 |
| Off balance | 0 | 42 | 50 |

![The old clip and two options](lumbar-roll-up-options.jpg)

**Known leftover.** The off balance reading peaks midway up and down, when the seat leaves the floor before the knees are fully in. It is brief and the audit scan does not flag it. Drawing the knees in first only lowered it to 23 to 34 and made the lift less even, so the picked movement stayed as shown.

## Checks

[`supine-curl.test.mjs`](../../../scripts/audit/supine-curl.test.mjs) checks the curl, the supports and the planted heels in each clip. All three tests fail on the old clips.

- The [block test](../../../scripts/audit/knee-blocks.test.mjs) now expects both bench clips to lift the hips more than 60. It was 85 for two legs and 55 for one.
- The [lift test](../../../scripts/audit/support-intent.test.mjs) now expects the roll-up to rise 35 to 45, up from 15 to 25.
- The [angle test](../../../viewer/test/viewer_framing.test.mjs) has the new roll-up angles.

Measured on the Original figure and judged from stills, not live playback.
