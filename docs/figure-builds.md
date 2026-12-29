# Figure builds

Pause **Bodyweight Squat** near the bottom. Open **Figure appearance** and switch **Figure build** between **Original**, **Fuller waist** and **Fuller legs**. The camera and playhead stay put. Try a side view with **Start pose** on, then switch to a front view. The starting figure follows the build too.

| Compiled demonstrations | Waist | Legs | What to compare |
| --- | --- | --- | --- |
| Bodyweight Squat, Hip-led Squat | Yes | Yes | Trunk, thighs and calves in the descent and rise |
| Kettlebell Goblet Squat (Banded) | Yes | No | Bell grip and thigh loop. The band fits the original thighs |
| Standing Overhead Press, Wall Slide, Shoulder CAR | Yes | Yes | Bar, wall contact and reach from the same skeleton |
| Straight and bent knee heel drops off a step | Yes | Yes | Calf outline and the forefoot on the step |

**Original** restores the exact mesh. Loading a movement, opening a comparison, entering Studio or looking inside the shoulder uses the original build. The cutaway includes a lat attachment fitted to the original lower back. Material and outfit choices are separate. Builds are local to the current view and do not change exported clips or shared links.

## What changes

The viewer widens the rest mesh around the waist or the middle of the thighs and calves. Each change tapers smoothly to zero before the adjoining joints. The new surface follows the existing skin weights and shape corrections, with the same UV coordinates and muscle regions. Hands, feet, height, reach and joint paths stay unchanged. This illustrates differences in outline. It does not simulate different limb lengths, segment mass, strength, age or movement capacity.

The dimensions were informed by comparing the neutral and fuller adult targets in the CC0 MPFB source at the same height. The full target also changed the hands and reduced hand-to-thigh clearance, so these options use local sections instead. An older adult target failed the neutral source's neck loop check. It needs a separate head fit and a full contact and anatomy review. Neither full-body target ships here.

## Embedding

After loading a clip, use the supported values for that viewer.

```ts
const available = viewer.getFigureBuilds();
if (available.includes("legs")) viewer.setFigureBuild("legs");
const active = viewer.getFigureBuild();
viewer.setFigureBuild("original");
```

An unsupported selection returns `false` and leaves the current figure intact. To add a demonstration, check the sampled movement, hand and foot contacts, equipment fit and any cutaways through the whole range before adding it to the [supported set](../viewer/src/figure-build.ts).
