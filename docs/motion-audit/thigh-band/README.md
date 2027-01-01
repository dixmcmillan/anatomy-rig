# The thigh band stood off the thighs

**Cause:** the viewer. It drew every thigh band as a fixed oval, 152 mm wide and 164 mm deep, centred on each thigh bone. The thigh is narrower than that at the band's height, so the loop hung clear of the skin. All twelve clips that use the band had the gap. No motion file was at fault, and none has changed.

**Fix:** the [band](../../../viewer/src/thigh-band.ts) now takes its shape from the posed skin. At nine heights across its width it finds the outline of both thighs and runs a taut line round them, 2 mm clear. Like fabric, it bridges a hollow, such as the fold behind a bent knee. It also fits whichever [figure build](../../figure-builds.md) is shown.

## Gap to the outer thigh

Each value is the distance from the middle of the strip, at the outermost part of the loop, to the nearest skin. The range covers every half frame, which includes every key and frame.

| Clip | Left before, mm | Left after, mm | Right before, mm | Right after, mm |
| --- | --- | --- | --- | --- |
| `kettlebell-goblet-squat` | 30.1 to 35.7 | 3.1 to 5.9 | 30.0 to 35.7 | 2.8 to 5.6 |
| `alternating-loaded-seated-calf-raise` | 33.5 to 34.9 | 4.6 to 5.7 | 33.5 to 34.9 | 4.3 to 5.6 |
| `balance-platform-band-bridge` | 32.6 to 33.4 | 6.0 to 6.2 | 32.6 to 33.4 | 5.4 to 5.5 |
| `banded-farmer-side-steps` | 29.6 to 35.1 | 2.0 to 5.6 | 29.7 to 35.1 | 2.0 to 5.4 |
| `banded-glute-bridge` | 32.1 to 32.5 | 6.2 to 7.2 | 32.4 to 33.1 | 5.3 to 6.5 |
| `banded-hip-abduction-bridge` | 32.5 to 33.2 | 5.8 to 6.7 | 32.5 to 33.5 | 5.0 to 6.3 |
| `banded-seated-hip-abduction-hold` | 31.8 to 32.6 | 5.7 to 7.3 | 32.5 to 32.7 | 5.0 to 6.6 |
| `banded-single-leg-carry-hip-thrust` | 24.4 to 28.0 | 2.0 to 3.1 | 28.4 to 31.2 | 2.2 to 4.2 |
| `banded-twist-squat` | 23.9 to 34.5 | 2.6 to 5.0 | 24.4 to 34.5 | 2.5 to 5.3 |
| `banded-v-steps` | 29.2 to 34.5 | 2.0 to 5.7 | 29.2 to 34.5 | 2.0 to 5.3 |
| `seated-banded-calf-raise` | 34.7 to 34.8 | 5.1 to 5.2 | 34.7 to 34.8 | 5.2 to 5.4 |
| `wall-sit-hinge-fly` | 34.2 to 34.2 | 5.3 to 5.3 | 34.2 to 34.2 | 5.6 to 5.6 |

No skin above the knee passes more than 0.2 mm through the band in any of these frames. The gap that remains is the hollow above the knee, which the 56 mm strip bridges. The edges of the strip are within 4 mm of the skin.

`scripts/audit/thigh-band.test.mjs` fails on all twelve clips with the old band. It allows an 8 mm gap and 0.5 mm of skin through the band.

## Before and after

![The goblet squat from the front, side and back before and after: the band lies on both thighs](goblet-squat.jpg)

![The other eleven clips before and after](other-clips.jpg)

## Still odd

- The shape follows the skin but the band does not slide, stretch or press into the thigh.
- In `alternating-loaded-seated-calf-raise` the dumbbells rest on the thighs where the band runs, so they overlap it. This was the same before.
