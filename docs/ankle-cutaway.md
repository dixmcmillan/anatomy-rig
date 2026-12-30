# Ankle and foot anatomy

Which end of the ankle moves when the foot and shin come closer together? Open **All builds & tools → Ankle anatomy**. Choose **Ankle Pump**, then **Knee-to-Wall Ankle Rock**. Watch the red talus under the blue shin.

![Right ankle pump at 0 and 1.5 seconds, followed by the right wall rock at 0 and 1.75 seconds](ankle-cutaway.jpg)

## Try the four movements

The ordinary surface opens first unless you use the anatomy filter. In View or Studio, pause at any point and choose **Ankle anatomy** beside the figure. Each exercise starts inspection on the right. The two heel drops move both legs together.

- **Ankle Pump** starts with the right foot pointing away from the shin. The ankle moves from −30° to +17° at **1.5 s** and back to −30° at **3 s**. The shin stays 35° from vertical. Switch to the resting left foot at the same instant.
- **Knee-to-Wall Ankle Rock** keeps the right foot level. Watch the blue tibia advance from 9° to 28° from vertical by **1.75 s**. The red talus and gold heel stay steady as the shin returns. The left foot trails behind the kneeling leg.
- **Straight-Knee Heel Drop Off a Step** starts with the heels high. Watch the gold heel travel below the step by **4.5 s**, pause until **5 s**, then rise. The shin holds at 9°. The ankle changes from −13° to +26°.
- **Bent-Knee Heel Drop Off a Step** repeats the same hindfoot pitch change, −22° to +17°. With the shin already inclined 20°, the ankle changes from −2° to +37°. Compare the outer ankle bump with the red dome, then follow the small bones across the arch to the ball of the foot.

![Matched heel drops at 0 and 4.5 seconds with the knee nearly straight and bent](ankle-heel-drops.jpg)

Tap a structure or choose it from **All structures** to isolate it. Tap again or choose **All structures** to clear. Select **Left ankle** to switch sides. Orbit to see the inner arch, pinch or scroll to zoom and choose **Recenter ankle** to return to the starting angle. **×** restores the earlier camera at the current playhead. Opening and closing preserve playback. Close guides or comparison first. As with the other cutaways, inspection uses Original. The selection stays local to the viewer.

![Phone close-ups showing isolation and the opposite ankle in Studio](ankle-structures.jpg)

### Read the three angles

The [cutaway](../viewer/src/ankle.ts) reads the final bone transforms relative to bind in both modes. The room is Y-up. Forward in neutral is +Z. Values round to the nearest degree.

| Reading | Direction and reference |
| --- | --- |
| Ankle | Project hindfoot forward onto the plane of shin forward and shin up. Measure from shin forward toward shin up using the signed angle. Positive means dorsiflexion, negative means plantarflexion. |
| Foot | Elevation of hindfoot forward above room horizontal, positive up. The arch, ball and toes can turn relative to it. |
| Shin | Unsigned inclination of shin up from room vertical. It includes sideways lean and can exceed 90° on the trailing leg. |

Neutral reads zero on all three. Only in a side-plane movement with the shin leaning forward does adding the unsigned shin angle to the foot pitch give the ankle reading. The projection loses out-of-plane information, and a rotation about forward can leave the readings unchanged. These describe the model. They cannot establish joint loading, clinical range or individual clearance.

## Review poses

Run `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. Open each paused link and choose **Ankle anatomy**. The camera stays level with the room. It follows the supported ball in the heel drops and the ankle pivot for the free pump. Toggle the step in the props control to inspect the sole.

| Movement | Setup | Approach | End range | Return |
| --- | --- | --- | --- | --- |
| [Pump](../motions/ankle-pump.json) | [0 s](http://localhost:4173/?motion=ankle-pump&t=0) | [0.75 s](http://localhost:4173/?motion=ankle-pump&t=0.75) | [1.5 s](http://localhost:4173/?motion=ankle-pump&t=1.5) | [3 s](http://localhost:4173/?motion=ankle-pump&t=3) |
| [Wall rock](../motions/knee-to-wall-ankle-rock.json) | [0 s](http://localhost:4173/?motion=knee-to-wall-ankle-rock&t=0) | [0.875 s](http://localhost:4173/?motion=knee-to-wall-ankle-rock&t=0.875) | [1.75 s](http://localhost:4173/?motion=knee-to-wall-ankle-rock&t=1.75) | [4.25 s](http://localhost:4173/?motion=knee-to-wall-ankle-rock&t=4.25) |
| [Straight knee](../motions/straight-knee-heel-drop-off-a-step.json) | [0 s](http://localhost:4173/?motion=straight-knee-heel-drop-off-a-step&t=0) | [2.375 s](http://localhost:4173/?motion=straight-knee-heel-drop-off-a-step&t=2.375) | [4.5 s](http://localhost:4173/?motion=straight-knee-heel-drop-off-a-step&t=4.5) | [6 s](http://localhost:4173/?motion=straight-knee-heel-drop-off-a-step&t=6) |
| [Bent knee](../motions/bent-knee-heel-drop-off-a-step.json) | [0 s](http://localhost:4173/?motion=bent-knee-heel-drop-off-a-step&t=0) | [2.375 s](http://localhost:4173/?motion=bent-knee-heel-drop-off-a-step&t=2.375) | [4.5 s](http://localhost:4173/?motion=bent-knee-heel-drop-off-a-step&t=4.5) | [6 s](http://localhost:4173/?motion=bent-knee-heel-drop-off-a-step&t=6) |

## What moves

The labels and descriptions draw on [OpenStax lower limb bones](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb), [the ankle mortise and talar dome](https://www.ncbi.nlm.nih.gov/books/NBK545158/) and [foot joints and articulations](https://www.ncbi.nlm.nih.gov/books/NBK536941/). The [rig schema](../schemas/rig-schema.json) and [solver](../viewer/src/solver.ts) define the available movement. Ten choices expose 28 bone surfaces. The table gives right-side BodyParts3D file numbers, each prefixed with FJ.

| Structure | Source elements | Rig attachment |
| --- | --- | --- |
| Tibia, fibula | 3387, 3366 | Both follow `shin` including its axial rotation. |
| Talus, calcaneus | 3385, 3360 | Both follow `hindfoot` through ankle flexion and inversion. |
| Navicular, cuboid | 3308, 3364 | Both follow `midfoot` through arch flexion and supination. |
| Cuneiforms | 3377, 3370, 3373 | Medial, intermediate and lateral move together on `midfoot`. |
| Metatarsals | 3351, 3353, 3355, 3357, 3359 | Each bone moves rigidly with `midfoot` from base to head. |
| Big toe | 3310, 3192 | Proximal and distal phalanges use `toe_1_01` and `toe_1_02`. |
| Lesser toes | Proximal 3319, 3320, 3321, 3324. Middle 3300, 3301, 3302, 3305. Distal 3189, 3190, 3191, 3195. | Each toe has its own proximal segment. Its middle and distal phalanges share that toe’s second segment. |

All surfaces use the displayed skeleton and inverse bind matrices, including roll, solved counter-rotation and toe edits. The four clips do not independently curl the toes. In a heel drop, follow the gold heel up and watch where the toes turn relative to the metatarsals. The metatarsals stay rigid with the arch. The toes inherit the rig's shared `forefoot` pivot, 140 mm forward in bind coordinates.

The fit brings the three outer toe joints closer to that pivot while keeping the toe tips and metatarsal bases in place. This lengthens the outer metatarsals and shortens the corresponding toe bones in the illustration. The space at the little toe varies most during the heel drop. The fitted proportions are specific to this mannequin.

The fit omits cartilage, sesamoids, separate fibular and subtalar motion, independent tarsal glides, muscles and connective tissues. The heel and talus have distinct shapes and colors but no independent joint here. The model does not solve bone contact. Edited poses beyond the reviewed clips may overlap.

## Source and regeneration

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Retain this credit with the adapted meshes and images under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). The code remains MIT licensed.

The [preparation script](../scripts/prepare_ankle.py) uses the [IS-A 4.0 OBJ archive at 99% reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html). Check the element numbers against `isa_element_parts.txt` from the same download page. The ZIP used here has SHA-256 `ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793`. Run from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_ankle.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

The script levels the oblique source foot, registers the dome near the right ankle pivot (−115.3, 75.2, 12.8) mm in glTF space, crops the shank and fits each ray to the mannequin. It relieves overlapping facets with a smoothed correction, sampling the dome through the pilot arc, the midfoot through the arch turn and the base of each toe through the heel drop. It welds and shades the surfaces and writes tenths of a millimeter. The viewer mirrors X and reverses winding for the left. The regional fit is independent of the knee. Two Blender 5.3.1 runs on macOS produced identical [atlas](../viewer/src/ankle-atlas.json) bytes. Normal builds use the checked-in data.

## Embedding

Keep the dynamic chunks beside the viewer entry. Use the exported `AnkleView` and `AnkleStructure` types after loading a pilot movement.

```ts
await viewer.setAnkleCutaway({ side: "right" });
await viewer.setAnkleCutaway({ side: "left", focus: "talus" });
const angles = viewer.getAnkleAngles();
const hit = viewer.pickAnkleStructure(clientX, clientY);
viewer.frameAnkle();
await viewer.setAnkleCutaway(null);
```

## Checks and limits

Run `make viewer-test` after building the clips. The [framing tests](../viewer/test/viewer_framing.test.mjs) sample the fitted dome, compare 19 landmarks against their own rig transforms on both sides, check live and baked poses through reverse seeks and exercise independent toe turns. A separate test holds the arch still, turns the forefoot in both directions and checks every metatarsal vertex and the gap at the little toe. It runs even without compiled clips. [Discovery tests](../viewer/test/discovery.test.mjs) check the four entries.

A separate local Blender check used all 24 fps frames plus authored times on both sides in both modes, including both loop endpoints. Across **2,056 poses**, triangle overlap tests found no crossings between distinct bones or between bones and the local skinned shell. Minimum distances from the sampled vertices of the first bone to triangles of its neighbor were as follows.

| Pair | Range in mm |
| --- | --- |
| Talus to tibia | 0.54 to 1.59 |
| Talus to fibula | 1.36 to 1.74 |
| Calcaneus to talus | 0.78 |
| Talus to navicular | 0.53 to 1.19 |
| Calcaneus to cuboid | 0.44 to 2.10 |
| Medial cuneiform to first metatarsal | 0.52 |
| Big toe to first metatarsal | 0.35 to 1.03 |
| Second metatarsal to second toe | 0.54 to 0.90 |
| Third metatarsal to third toe | 0.38 to 0.97 |
| Fourth metatarsal to fourth toe | 0.36 to 1.60 |
| Fifth metatarsal to little toe | 0.37 to 2.44 |

Across these same poses, a local check of the built viewer measured each metatarsal between two fixed groups of vertices. Each group comprised the first or last 10% of vertices along the forward axis in the bind pose. The distance between group centers changed by less than **0.001 mm** from rest in all 10,280 samples.

The lowest bone vertex stayed at least **8.1 mm** above the floor. In both heel drops the minimum bone vertex distance to the 140 mm step box was **8.6 mm**. The lowest point of the heel bone moved from 211.4 to 127.5 mm above the floor, behind the step edge. The forefoot pivot stayed within 0.9 mm of its starting fore-aft position. Bone spacing leaves room for the overlying sole. These samples measure this fitted illustration, without certifying skin contact or clearance between sampled frames.

## Loading and playback cost

The production app keeps the ankle in one optional chunk, **558.96 kB minified, 206.94 kB gzip**. It contains 13,784 vertices and 27,382 triangles across ten skinned meshes. The library build keeps its own optional chunk at 208.80 kB gzip. No regional chunk loaded during ordinary playback of these clips. Opening the ankle fetched just that region once per fresh page. Switching sides, selecting structures and changing modes reused it.

Local headless Chromium 153 on an Apple M3 Pro with Metal ran the production build at normal speed. Each viewport covered four clips, both sides and both View and Studio. Each run passed at least one loop boundary and advanced a full clip duration after 15 warmup frames. For comparison, each ordinary View clip contributed 100 frame intervals.

| Viewport | Full anatomy loops | Mean frame rate, surface and anatomy | 95th percentile frame interval | First open across four fresh contexts |
| --- | --- | --- | --- | --- |
| 1440 × 960 | 16 | 60 fps | 16.7 to 16.8 ms | 83 to 91 ms |
| 390 × 844 with touch | 16 | 60 fps | 16.7 to 16.8 ms | 64 to 81 ms |

Intervals measure animation callbacks at a 60 Hz refresh limit. First open measures from click to the frame after the controls become available over localhost. These figures describe this Mac at pixel ratio 1. Mobile hardware and network costs remain unmeasured.

The desktop plates show the right side in View. The narrow captures show the right talus at 1.5 s in the pump, the right metatarsals from above at 1.75 s in the wall rock and the left heel at 4.5 s in the straight-knee drop in Studio. After switching joints and closing inspection, the paused stage matched its original pixels and time on all four clips. Blocking the optional download left the ordinary view at the requested time.
