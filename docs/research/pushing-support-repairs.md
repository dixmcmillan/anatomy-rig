# Hand, floor and bench repairs

[Contact audit #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Original findings](pushing-pulling-support.md) · [Regression checks](../../scripts/audit/pushing-support.test.mjs)

Left images show the merged `93f4228` export. Right images use the same viewer, camera, props and time after the nine motion edits. Distances are millimetres from the skinned surface. Negative values mean overlap. Replay links use the local viewer on port 5173 with muscle colors off.

## Hands

![Before and after the descent, hold and overhead hand placement on the deck, the thigh clearance, and the left hand at two points on the assisted return.](pushing-hand-repairs.jpg)

**Balance platform.** Check the low right view at [0.5](http://localhost:5173/?motion=balance-platform-push-up-hold&t=0.5&view=-1.062_0.266_0.707_-0.28_0.215_0.605) and [1.4](http://localhost:5173/?motion=balance-platform-push-up-hold&t=1.4&view=-1.062_0.266_0.707_-0.28_0.215_0.605), then [both rims](http://localhost:5173/?motion=balance-platform-push-up-hold&t=1.4&view=0.03_1.31_0.88_0_0.2_0.626). The flat top is 208 high. Its 64 sides enclose a circle of radius 344.58. Hand skin previously reached radius 380.85. The lowest part went from 33.14 through the deck to 19.73 above it. Both hands now stay inside radius 327.4, with the nearest palm 0.46–1.08 above the deck, thumb 0.80–1.50 and fingers 0.85–1.43. Wrist travel stays below 2. Using the [same continuously grounded points](../../scripts/audit/scan.mjs), peak slide at the deck falls from 64.67 to 0.69. At the toes it falls from 39.16 to 0.08 or less as the ankles adjust. The pivot can be steady while individual fingertips reposition within the rim.

Ten intermediate poses coordinate the shoulders, elbows, open hands and body travel. The elbow bend measured between segments changes from 19° to 88°. Lower still lasts 0–1.4 s, Hold 1.4–3.9 and Press 3.9–5.7. Repeated text and colors collapse to the original three spans in Learn and phase loops.

**Eccentric curl.** Inspect the [right thigh at 3.65](http://localhost:5173/?motion=eccentric-dumbbell-curl&t=3.65&view=-0.412_1.179_1.078_-0.21_0.94_0.16), [front left at 5](http://localhost:5173/?motion=eccentric-dumbbell-curl&t=5&view=0.158_1.19_1.21_-0.12_1.076_0.24), [near the top at 5.917](http://localhost:5173/?motion=eccentric-dumbbell-curl&t=5.916667&view=0.146_1.25_1.19_-0.14_1.205_0.25) and [release at the wrap](http://localhost:5173/?motion=eccentric-dumbbell-curl&t=0&view=-0.034_1.37_0.914_-0.12_1.33_0.26).

| Check | Before | After |
| --- | --- | --- |
| Minimum weight to leg | −33.02 at 3.65 s | +15.47 at 4.3 s |
| Left hand within 5 on return | 5.733 s | 4.967 s |
| Left hand gap at Assist, 5 s | +173.25 | +3.26 |
| Left hand during Assist | As deep as −35.71 | +1.72 to +3.35 |
| Samples with skin crossing a weight piece outside the right hand | 122 of 373 | 0 of 373 |
| Peak left elbow group vertices inside trunk | 85 | 0 |

The right arm holds high during release. The left gap grows from 3.08 to 20.67 by 0.1 s and 535.82 by 0.7. The weight descends continuously from 1371 to 896 over 0.7–4.3. **The right arm starts the rise** as the left reaches in. At the 5 s Assist boundary the center is at 1111, about 45% of the ascent. The open hand follows the underside of the inner head for the remaining rise. Full assistance from the bottom would need a different return cue and timing. The right pinky previously crossed the head and collar. A small palm adjustment clears both with the original grip value. Only right-hand triangles on the handle are exempt from the solid check. The grip still encloses the handle. These measurements cannot establish force or pressure.

## Resting contacts

![The three resting postures and two bench contacts in matched low right views.](pushing-rest-repairs.jpg)

| Replay from the right | Before | After and intent |
| --- | --- | --- |
| [Floor press hover](http://localhost:5173/?motion=floor-press-hover&t=0&view=-2.54_0.255_0.03_0_0.17_0.02), [single-arm fly](http://localhost:5173/?motion=single-arm-floor-fly&t=0&view=-2.54_0.255_0.03_0_0.17_0.02), [wide to supinated](http://localhost:5173/?motion=wide-to-supinated-floor-press&t=0&view=-2.54_0.255_0.03_0_0.17_0.02) | Head 49.21, feet 25.39 | Shared bent-knee rest with neck −12.4°, hips 45.17° and ankles −31.17°. Head 0.08, soles 0.19, heels 1.01, trunk 0, seat 2.42. |
| [Half angel fly](http://localhost:5173/?motion=floor-half-angel-fly&t=0&view=-2.54_0.255_0.03_0_0.17_0.02) | Head 53.80, feet 79.85 | The arm sweep calls for no leg lift. Straight legs rest on heels at 0.19–0.72. Toes stay raised. Head 0.42–0.95, back 0–2.77, weights at least 96.6 clear. |
| [Tuck at 1.4](http://localhost:5173/?motion=floor-press-hover-abduction&t=1.4&view=-2.54_0.255_0.03_0_0.17_0.02) and [opening at 5.8](http://localhost:5173/?motion=floor-press-hover-abduction&t=5.8&view=-2.54_0.255_0.03_0_0.17_0.02) | Feet 22.70–31.61, head above block 1.70–10.52 | Soles 0–0.36, head 0.24–0.76 over the 60 high block. Trunk 0–1.36. Seat rocks up to 6.78 through the tuck, elbows 18.25–60.76 clear. |
| [Pullover at 0](http://localhost:5173/?motion=heel-supported-dumbbell-pullover&t=0&view=-0.79_0.52_0.55_0_0.46_0.48) | Heels 2.53–9.85 above pad, head 8.93–16.25 | Heels 0.08–0.65 above the 417 high pad, head 0.30–0.88. Upper back down and pelvis still 52–60 up. |
| [Seated extension at 0](http://localhost:5173/?motion=seated-dumbbell-triceps-extension&t=0&view=-0.72_0.5_-0.105_0_0.46_-0.08) | Nearest seat vertex over pad 7.72 | Lowered the sit offset 4.6. Nearest vertex 2.90. Interpolating triangle edges at the pad front gives 5.25 before and 0.67 after. The lowest vertex is beyond the pad. |

**Open coaching choice.** The floor press return says “toward the floor”. The elbow region within 90 of the joint stays 66.5–109 clear. The separate abduction version also lowers into a small hover. A deliberate elbow tap would change those paths. Neither exercise was given a tap.

## Reproduction

Build each revision with `make build viewer-lib`. From each build root run `node --test /path/to/repaired/scripts/audit/pushing-support.test.mjs`. The same nine tests fail on the old exports and pass on the new ones. Sample all 2,985 keys, frames and half frames across the nine clips, including endpoints. Use the [vertex method](pushing-pulling-support.md#recheck) and clip every candidate skin triangle against the five viewer dumbbell solids. Compare bench contacts inside their footprints. For the front edge interpolate each crossing at world Z −15.5 inside X ±205.

Unchanged controls at the same sample rate show palm gaps under 0.11 on the incline push-up and 0.013 on the supported dumbbell row, head and seat within 0.07 on the dumbbell bench press, and grounded feet within 0.004 during a banded glute bridge with a purposeful seat lift. The general audit thresholds are unchanged. Half-frame checks do not bound unsampled instants. The nine clips retained their original phase times, instructions, highlights, gear and Learn content.
