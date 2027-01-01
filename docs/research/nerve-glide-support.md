# Floor support in three nerve glides

[Issue #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Original observations](cue-timing-nerve-glides.md#physical-review) · [Compiled tests](../../scripts/audit/self-contact.test.mjs)

> The side-lying pose described here has since been replaced by the shared [side-lying setup](../motion-audit/side-lying-floor.md), with the head on blocks. The prone pose has been replaced by the [face-down setup](../motion-audit/face-down-setup/README.md), with the forehead on a folded towel.

The right forearm now rests under the head in the side-lying glide. The still left heel now rests on the mat in the supine glide. The prone setup is unchanged. All three retain the same instructions, highlights and four-second loop with a reversal at 2 s.

![Matched viewer frames. From behind and from the head end the right hand used to emerge above the head. It now lies beside it on the floor. The bottom pair shows the left heel settling onto the mat.](nerve-glide-support.jpg)

## Side lying

[Back at 2 s](http://localhost:5173/?motion=side-lying-sciatic-knee-glide&t=2&view=back) · [Back detail](http://localhost:5173/?motion=side-lying-sciatic-knee-glide&t=2&view=-0.68_0.245_-0.8_-0.64_0.19_0.01) · [Head end](http://localhost:5173/?motion=side-lying-sciatic-knee-glide&t=2&view=-1.4_0.23_-0.09_-0.63_0.19_0) · [Knee path](http://localhost:5173/?motion=side-lying-sciatic-knee-glide&t=2&view=top)

The elbow stays bent at 110°. Changing right shoulder abduction and rotation turns the forearm across the mat. Pronation brings the little-finger side of the hand down. The fixed neck bend to the right increases from 23° to 33.8° to meet the forearm. The left knee still opens from 99° to 30° while the lower knee stays at 102°. The left ankle travels 451.65 mm from the opening pose in both exports.

| Compiled skin across the loop | [Before](https://github.com/dixmcmillan/anatomy-rig/tree/7c63dd6345b19835ae995be2c80dae28f60cc755) | After |
| --- | ---: | ---: |
| Right elbow group vertices inside head / head vertices inside elbow group | 63 / 48 | 0 / 0 |
| Right hand inside head / head inside hand | 0 / 2 | 0 / 0 |
| Proximal right upper arm inside head / reverse | 0 / 0 | 0 / 0 |
| Signed forearm to head gap, mm | −69.76 | +0.65 |
| Head / right hand above floor, mm | 109.32 / 255.68 | 80.49 / 0.07 |
| Right elbow group / seat / lower shin above floor, mm | 0.00 / 1.85 / 1.40 | 0.00 / 0.46 / 0.01 |

The elbow group includes the distal upper arm. All 63 buried vertices were on the forearm. The new low point is on the forearm too. The proximal upper arm clears the floor by 15.92 mm. The head and elbow joints remain stationary. The upper hand remains free.

## Supine

[Right at 1 s](http://localhost:5173/?motion=supine-sciatic-knee-glide&t=1&view=side_right) · [Heel detail](http://localhost:5173/?motion=supine-sciatic-knee-glide&t=1&view=-0.442639_0.120354_0.91_0.205_0.065_0.91)

The entire still lower leg was suspended. The left shin group cleared the mat by 18.03 mm and the heel by 8.71 mm. With no lift cued on that side, the long leg and the [earlier heel fit](m36-supine-ankle-pump.md#geometry-only) support resting it on the heel. Reducing left hip flexion from 2° to 1.42° brings the heel to **0.02 mm** throughout. Head and hand gaps stay at 0.14 and 0.00 mm. The right thigh stays at 86° hip flexion, the knee opens from 92° to 29° and the ankle travels 416.64 mm in both versions.

## Prone

[Right at 2 s](http://localhost:5173/?motion=prone-femoral-nerve-glide&t=2&view=side_right) · [Head](http://localhost:5173/?motion=prone-femoral-nerve-glide&t=2&view=-0.7_0.16_0.69_0_0.095_0.66) · [Hand](http://localhost:5173/?motion=prone-femoral-nerve-glide&t=2&view=-1.06_0.14_0.02_-0.35_0.08_0) · [Thigh](http://localhost:5173/?motion=prone-femoral-nerve-glide&t=2&view=-1_0.16_-0.34_0_0.115_-0.34)

At 2 s the 31.09 mm reading for the right shin group comes from a distal thigh vertex. The shin lifts with the foot as intended. The knee joint moves at most 0.14 mm and the right foot returns to the floor at 4 s. The trunk and left foot stay within 0.41 mm of the floor. The head clears it by 7.00–7.13 mm and the lowest points of both hands, the thumbs, by 12.69–12.82 mm. The cue asks for a steady thigh. Whether the turned head, hands or thigh should bear weight remains unclear. None has a named contact.

These readings are from before the face-down setup. The head now faces down on a towel, the hips and both thighs rest on the floor, and the knee bends to 89° to keep the same shin angle.

## Recheck

Run `make build viewer-lib`, then `node --test --test-name-pattern=sciatic scripts/audit/self-contact.test.mjs`. Start the viewer with `npm --prefix viewer run dev -- --port 5173 --strictPort` for the links.

- Sample the baked mesh at 48 Hz, including half frames and both endpoints, for 193 poses per clip. Both tests fail on the original GLBs. The [standard scan](../../scripts/audit/README.md) returned no events on either build. It checks hand vertices against the head and misses both the forearm and the reverse direction. Floor mode anchors only the lowest point.
- Counts use outward triangle crossings along world X with 1 mm clearance on each side. The signed gap uses the closest head triangle per forearm vertex. The tests separately require proximity to the underside of the head and the mat. The head group includes the neck. Open group edges, triangle interiors and times between samples can hide crossings. Proximity alone cannot establish load.
- Headless Playwright on a Mac with Chromium and Metal played the back, top and back detail for side lying, the right side and heel detail for supine, and the right side and head detail for prone. At 1× all seven views averaged 60.0 fps through the wrap in each build on a 632 × 468 canvas. The longest animation frame interval was 16.8 ms. This measures browser callbacks on one machine. Checks included 14 seeks per view in both directions, visible cues, all 34 highlight states and the highlights toggle. All three clips have empty prop lists and Learn stays hidden.
