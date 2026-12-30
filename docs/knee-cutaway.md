# Knee anatomy

What moves when you straighten the knee? Compare a step down with a seated leg extension. The red kneecap moves up the gold thigh bone in both. Watch the shafts to see which bone changes direction most.

Open **All builds & tools → Knee anatomy** and choose a movement. You can also pause on the surface and choose **Knee anatomy** beside the figure. The camera follows the joint and keeps the room upright.

![Left stance knee at the top and bottom of the step down, then the right knee bent and straightened on the bench](knee-cutaway.jpg)

## Compare the two legs

- **Forward Step Down** opens on the left knee. Scrub from **0 to 3 s**. The foot stays on the step. The thigh tips from 7° to 50° from vertical, while the shin tips from 6° to 20°. On the way back up, watch the kneecap move toward the hip. Switch to **Right knee** to follow the free leg reaching forward.
- **Long Arc Knee Extension** opens on the right. From **0 to 2 s** the thigh stays horizontal. The shin swings from vertical to 86° from vertical as the knee straightens from 90° of bend to 4°. The kneecap slides toward the upper end of the groove. Switch to **Left knee** to see the foot resting on the floor.
- **Bodyweight Squat** shows both knees at about 108° of bend at **1.85 s**. Compare the two sides, then choose the hip on the same side. Watch the pelvis and the other end of the same thigh bone as you stand.

**Bend** is the angle between the thigh and shin directions. **Thigh** and **Shin** are their inclinations from vertical. All three are unsigned, rounded readings from the displayed pose. They include movement out of the side plane. A turn about a shaft can leave its inclination unchanged.

Tap a bone or use **All structures**. The **Trochlear groove** is the amber channel on the front of the femur. Isolate it to see through the kneecap. The blue tibia and slender teal fibula move together. Tap the selection again or choose **All structures** to clear. Orbit to look between the rounded condyles from behind. **Recenter knee** returns to the front oblique view. **×** restores the earlier camera at the current playhead. Playback keeps its running or paused state.

![Phone views of the squat at 1.85 s with the left knee, isolated groove and isolated patella](knee-structures.jpg)

The controls work in View and Studio. Close guides or comparison first. Cutaways use Original and leave saved movements and shared links unchanged. On small screens the default hint may be hidden. Selecting a structure shows its explanation.

## Reproduce the poses

Run `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. Open one of the paused links and choose **Knee anatomy**. Use the same camera for each pair.

| Clip | Start | Descent or extension | End range | Return |
| --- | --- | --- | --- | --- |
| [Forward Step Down](../motions/forward-step-down.json) | [0 s](http://localhost:4173/?motion=forward-step-down&t=0) | [1.5 s](http://localhost:4173/?motion=forward-step-down&t=1.5) | [3 s](http://localhost:4173/?motion=forward-step-down&t=3) | [4 s](http://localhost:4173/?motion=forward-step-down&t=4) |
| [Long Arc Knee Extension](../motions/long-arc-knee-extension.json) | [0 s](http://localhost:4173/?motion=long-arc-knee-extension&t=0) | [1 s](http://localhost:4173/?motion=long-arc-knee-extension&t=1) | [2 s](http://localhost:4173/?motion=long-arc-knee-extension&t=2) | [4.5 s](http://localhost:4173/?motion=long-arc-knee-extension&t=4.5) |
| [Bodyweight Squat](../motions/bodyweight-squat.json) | [0 s](http://localhost:4173/?motion=bodyweight-squat&t=0) | [1.1 s](http://localhost:4173/?motion=bodyweight-squat&t=1.1) | [1.85 s](http://localhost:4173/?motion=bodyweight-squat&t=1.85) | [3.5 s](http://localhost:4173/?motion=bodyweight-squat&t=3.5) |

## What the rig shows

The [lower limb landmarks](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb), [patella anatomy](https://www.ncbi.nlm.nih.gov/books/NBK519534/) and [patellofemoral mechanics](https://pmc.ncbi.nlm.nih.gov/articles/PMC5095937/) inform the labels and direction of glide. A real kneecap can tilt, shift and engage different parts of the femur as the knee bends. Here the path is illustrative.

The [viewer](../viewer/src/knee.ts) uses the same three transforms relative to bind pose in both modes. The femur follows `thigh_twist`, which includes both shares of thigh roll. The tibia and fibula follow `shin`. The patella follows the independent `patella` child of the distal thigh. The [solver](../viewer/src/solver.ts) and [compiler](../scripts/compile_motion.py) already supply its translation and pitch. No second motion curve is applied.

- The [rig schema](../schemas/rig-schema.json) gives the kneecap marker an arc of 0.62 times the solved bend and a pitch of 0.68 times that bend. The lateral term is 3 mm times the sine of the tibial rotation input, mirrored by side. In the seated extension, the right marker moves from 33.9 mm below the hinge to 6.0 mm above it in thigh coordinates. Its pitch falls from 61.2° to 2.7°.
- The default axial coupling ramps over the first 30° of input flexion. A free leg can gain up to 8° of internal tibial rotation and a planted leg up to 6° of femoral counter-rotation. Explicit rotations and pin solves can change the result. The display reads the final transforms.
- The rig hinge is close to the front of the skin. In neutral, the marker sits 46.4 mm anterior to the hinge, beyond the shell. A common translation seats all four meshes inside the bend without changing their relative transforms. The offset starts behind the hinge and rotates through 90% of the bend in the thigh frame. Its length in millimeters is `44 + 13 × sin²(bend / 2)`. The shaft ends fade. The skin opening follows the selected leg in bind coordinates.

This is a local illustration fitted to one figure. The knee and hip use separate regional fits. The model omits cartilage, menisci, ligaments, tendons, independent fibular motion and measured rolling or sliding between the joint surfaces. It cannot establish contact, forces, tracking abnormalities or an individual's range. Edited drafts outside the reviewed poses may show overlaps.

## Geometry and license

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Retain this credit with the adapted data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). The viewer code remains MIT licensed.

The [preparation script](../scripts/prepare_knee.py) uses the right femur (FJ3365), tibia (FJ3387), fibula (FJ3366) and patella (FJ3381). It crops the shafts, levels the condyles and plateau, rounds the groove to fit the rig's arc, and sets the articular side of the kneecap behind the marker. It welds and shades the surfaces, baking the two shank bones together and moving parts separately. Coordinates use tenths of a millimeter. The viewer mirrors the right side and reverses triangle winding for the left.

The viewer builds from the checked-in atlas. To regenerate it, download the [IS-A 4.0 OBJ archive at 99% reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) and run this from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_knee.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

The input SHA-256 was `ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793`. Repeated runs in Blender 5.3.1 on macOS produced identical atlas bytes.

## Embedding and verification

Keep the dynamic chunks alongside the viewer entry. After loading a pilot clip, use the exported `KneeView` and `KneeStructure` types with these methods.

```ts
await viewer.setKneeCutaway({ side: "left" });
await viewer.setKneeCutaway({ side: "left", focus: "patella" });
const angles = viewer.getKneeAngles();
const hit = viewer.pickKneeStructure(clientX, clientY);
viewer.frameKnee();
await viewer.setKneeCutaway(null);
```

Run `make viewer-test` after building the clips. The [viewer tests](../viewer/test/viewer_framing.test.mjs) check picking, isolation, side changes, camera restoration, cancellation, draft rebinding, full bone transforms and patellar glide. The [library test](../viewer/test/discovery.test.mjs) checks the three supported movements.

A separate local sweep sampled each baked frame and each authored key time on both sides in View and Studio. Across 1,552 poses, the largest difference in marker position relative to the femur between corresponding modes was 0.015 mm. Blender triangle overlap checks found no crossings between the fitted bones or with the local skinned surface. The nearest sampled patella vertex to a femur triangle ranged from 0.89 to 4.36 mm. These numbers describe the model fit at sampled times only.

### Local playback cost

Headless Chromium 153 with Metal on an Apple M3 Pro requested no regional chunks at startup. Opening the knee fetched **80.16 kB gzip**. Switching sides and isolating structures reused the download. The hip, hip muscle and shoulder chunks loaded only when selected.

| Movement | First open | View bend, left / right | Studio bend, left / right |
| --- | ---: | --- | --- |
| Forward Step Down | 63 ms | 9–70° / 6–43° | 9–70° / 6–43° |
| Long Arc Knee Extension | 63 ms | 69° / 4–90° | 69° / 4–90° |
| Bodyweight Squat | 66 ms | 6–108° / 6–108° | 6–108° / 6–108° |

Each clip used a fresh browser context at 1440 × 960, with an 872 × 688 canvas in View and device scale 1. First open runs from the click to the frame after controls appeared. The surface and all 12 cutaway runs averaged **60 fps**, with 95th percentile frame intervals of 16.7 to 16.8 ms. After 24 warmup frames the check recorded 150 intervals on the surface and at least one complete loop per side and mode in the cutaway. Phone checks used touch viewports in this browser. These are local observations.
