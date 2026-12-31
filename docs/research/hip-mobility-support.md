# Seated and side-lying hip support

[Issue #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Original questions](cue-timing-hip-mobility.md) · [Baseline](https://github.com/dixmcmillan/anatomy-rig/tree/ca10e03414aa03ba991cc41e83a67bada869b6d8) · [Compiled checks](../../scripts/audit/hip-mobility-support.test.mjs)

> The side-lying pose described here has since been replaced by the shared [side-lying setup](../motion-audit/side-lying-floor.md), with the head on blocks.

The [earlier setups](https://github.com/dixmcmillan/anatomy-rig/tree/b4e2fd57990aeedf4fcfc66fae919b3b526a9e2d/motions) describe leaning back on the hands in long sitting and bracing beside the hips on the bench. All three seated clips now show light fingertip support. The right foot stays deliberately off the ground. On the right side, the lower hip, shin and foot join the arm on the mat. The knees stack without the upper knee pressing into the lower one.

![Matched full and detail views before and after at the inward turns and the side-lying pause. The straight heel and fingers settle, the bench hands move in and the lower leg rests on the mat.](hip-mobility-support.jpg)

Distances below are in millimetres. Positive height means clearance, negative means overlap. Times are seconds. The links use the same cameras as the sheet.

| Replay | Before | After, across the loop |
| --- | --- | --- |
| Long sitting at 1.5 · [right](http://localhost:5173/?motion=long-sitting-hip-rotations&t=1.5&view=-2.44_0.32_0.59_0_0.29_0.29) · [hands](http://localhost:5173/?motion=long-sitting-hip-rotations&t=1.5&view=-0.93_0.137_-0.63_-0.265_0.117_-0.16) | Seat down, both hands +128.51, left heel +73.16. | Seat at zero, left heel +0.10, index and middle fingertips +0.27 and +0.38 on each hand. Right foot +148.58 to +218.75. The right ankle swings 208 inward, centers, swings 204 outward and returns with a stationary knee. |
| Bench sweep at 1.6 · [whole](http://localhost:5173/?motion=seated-hip-adduction-abduction&t=1.6&view=-1.35_0.9_2.22_0_0.68_0.18) · [edge](http://localhost:5173/?motion=seated-hip-adduction-abduction&t=1.6&view=-0.8597_0.561_0.7896_-0.27_0.53_0) | Each hand 47.59 from the finite top, lowest finger 31.03 below the plane. Seat +2.66 to +3.09. | Middle and ring fingertips −1.38 and −0.78. Seat +1.16 to +1.65, right foot at least +205.11. Right knee moves 91 inward, then 245 outward, then returns. |
| Bench turn at 1.6 · [whole](http://localhost:5173/?motion=seated-hip-ir-er&t=1.6&view=-1.35_0.9_2.22_0_0.68_0.18) · [edge](http://localhost:5173/?motion=seated-hip-ir-er&t=1.6&view=-0.8597_0.561_0.7896_-0.27_0.53_0) | Hand distance 47.59 at 1.6, up to 49.68 at the other turn. Seat 0 to +3.09. | Same two fingers within 1.38 of the top, seat −1.50 to +1.65. Right knee moves at most 2.16, ankle swings 411 across the two turns. Right foot at least +206.06. |
| Side lying at 1.7 · [front](http://localhost:5173/?motion=side-lying-hip-internal-rotation&t=1.7&view=0_0.34_2.66_0_0.21_0.17) · [lower leg](http://localhost:5173/?motion=side-lying-hip-internal-rotation&t=1.7&view=0.42_0.2316_1.8193_0.31_0.18_0.18) | Right arm down, hip +55.51, lower shin +13.34, lower foot +39.46. Knee centers offset 68.67 across the mat. | Hip +0.41, lower shin +0.02, lower foot +0.48, upper arm at zero and elbow +0.38. Knee centers offset 0.81 across the mat. The left knee stays still and the left ankle rises 290.89, holds at 1.4–2 and returns by 3.8. |

## What the contacts mean

- The seated hands provide balance. Flat palm targets were beyond this rig’s reach with the torso held as shown. The fingertips stay fixed horizontally. On both benches they land at least 36.73 inside the pad. The old 47.59 was the shortest 3D distance to the top rectangle. Lateral separation alone was only 5.02.
- The bench keeps its 560 × 390 × 460 dimensions. A 1.5 downward seat offset centers the small residuals. Left sole height stays at zero and heel height at +1.11. The left seat patch travels at most 0.53 horizontally. The moving thigh can carry individual vertices of the opening seat patch 30.69 during rotation, unchanged from baseline. The pelvis has no horizontal travel.
- The older side-lying setup asked for upper knee contact. The current Learn setup asks for a stack. Forcing the knees together intersected the thighs. Moving the lower shin under the upper knee displaced the lower knee far forward. Matching hip flexion at 63° and counterbending the lumbar and thoracic regions keeps the stack and the lower supports. The left hip still turns from 10° to −34°. The upper foot clears the mat by at least 92.
- At 1.7 the nearest pair in the audit's two shin groups went from 31.10 to 7.71. These groups include thigh skin. Restricting each group to vertices within 90 of its own knee center gives 121.20 before and 59.43 after. That narrower distance ranges from 58.12 to 60.89 after the change. Neither measure establishes knee contact. Whether a different setup should use a spacer is open.

## Reproduce

Build each revision separately with `npm --prefix viewer ci` and `make build viewer-lib`. Run `node --test scripts/audit/hip-mobility-support.test.mjs` on the revised checkout. For a trace on either export run

```sh
node scripts/audit/run.mjs long-sitting-hip-rotations seated-hip-adduction-abduction \
  seated-hip-ir-er side-lying-hip-internal-rotation
```

Start `npm --prefix viewer run dev` for the links. Use the light theme with highlights off for the sheet. The [audit sampler](../../scripts/audit/README.md) reads the default skinned GLB in world space at keys, frames, half frames and both endpoints. Each revision has 349, 343, 343 and 229 samples respectively. For the bench, measure the lowest points of each digit's distal segment against the rendered pad bounds. Follow the same vertices for travel, starting with left seat vertices within 6 of the pad. Use hindfoot skin for the heel, shin skin for the lower shin and shin and hindfoot bone heads for knee and ankle travel. The vertex tests can miss crossings between faces or samples. They cannot measure force, comfort or tissue compression.

## Playback and checks

On a Mac, headless Playwright Chromium played each compiled clip at 1× through the wrap in front, three-quarter and right-side views. The 360 × 400 viewer used default shadows, highlights on and props visible. Across 12 runs, 3,876 animation-frame intervals took 64.598 s (60.0 fps, longest interval 16.8 ms). This measures browser callbacks, not physical display refresh. The baked clips remain 30 fps. No scan events fired across 1,264 poses. The largest half-frame skin step was 6.55 mm and every start-to-end skin difference was below 0.001 mm.

Reverse seeks to every key matched its cue and both highlight lists. The two benches toggled off and back on in the app. The floor clips showed no apparatus. Learn showed setup, four steps in long sitting or three in each other clip, then the finish checks. Each step stopped at its phase boundary to the scrubber's precision. All four new tests failed on the baseline and passed on the repaired clips. The four-clip parity check peaked at 0.002 mm position error, 0.094° rotation error and less than 0.0001 morph weight error.
