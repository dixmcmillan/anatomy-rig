# Knee anatomy

What moves when you straighten the knee? Compare a step down with a seated leg extension. The red kneecap moves up the gold thigh bone in both. Watch the shafts to see which bone changes direction most.

Open **All builds & tools → Knee anatomy** and choose a movement. You can also pause on the surface and choose **Knee anatomy** beside the figure. The camera follows the joint and keeps the room upright.

![Left stance knee at the top and bottom of the step down, then the right knee bent and straightened on the bench](knee-cutaway.jpg)

## Follow the kneecap in a reverse lunge

Open **Reverse Lunge → Knee anatomy → Extensor**. The left leg stays in front. Scrub from **1.1 s** to **2.4 s**, where the rise begins. Trace the pale quadriceps tendon to the red kneecap, then the peach patellar ligament to the blue shin.

Switch to **Right knee** without moving the playhead. Both knees bend about the same amount (98° in front, 103° behind), yet the rear kneecap turns toward the floor. The nearly level camera lets you follow the ligament under the shin. Choose **Patellar ligament** to see its attachment through the bone, then **All structures** to follow the return.

![Front and rear knees at 1.1 and 2.4 seconds, then the patellar ligament isolated on both sides at 2.4 seconds](knee-reverse-lunge.jpg)

## Follow the tissues

Start with **Bones**. Switch layers without changing your view or playhead. On narrow screens the layer menu sits beside **All structures**. Tap a colored surface or choose its name to isolate it. Tap again to clear. Pinch or scroll to inspect the attachment sites.

1. In **Long Arc Knee Extension**, choose **Extensor** on the right. At **0 s**, trace the pale quadriceps tendon from the thigh to the top of the red patella. Start again at the lower tip of the patella and follow the peach patellar ligament to the bump on the front of the tibia. Scrub to **2 s**, then back through **4.5 s**. Watch the shin end swing while the kneecap glides.
2. In **Forward Step Down**, pause at **3 s** on the left. Switch to **Inside**. The bones and front tissues fade. Trace the gold anterior cruciate ligament (ACL) from the front of the tibial plateau to the inner face of the outer femoral condyle. Orbit behind the knee to follow the pink posterior cruciate ligament (PCL) from the back of the tibia to the opposite wall of the notch. Watch the ends change direction as the thigh rises at **4 s**.
3. In **Bodyweight Squat**, pause at **1.85 s**. Look down onto the shin. The mint medial meniscus is on the inner side. The blue lateral meniscus forms a tighter crescent on the fibula side. Compare their two roots with the moving rims at **0**, **1.1** and **3.5 s**. Switch knees at the bottom to check which side is medial.

![Extensor and inside layers of the right seated knee at 0 and 2 seconds, left step down at 3 seconds and right squat at 1.85 seconds](knee-tissues.jpg)

The attachment descriptions draw on the [patellar extensor apparatus](https://pubmed.ncbi.nlm.nih.gov/18265971/), [patellar poles](https://pmc.ncbi.nlm.nih.gov/articles/PMC5095942/), [ACL footprint](https://pmc.ncbi.nlm.nih.gov/articles/PMC4363807/), [PCL anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC7571514/) and [meniscus shape and mobility](https://pmc.ncbi.nlm.nih.gov/articles/PMC3435920/). The patellar ligament is also called the patellar tendon. The colors identify structures throughout the movement.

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
| [Reverse Lunge](../motions/reverse-lunge.json) | [0 s](http://localhost:4173/?motion=reverse-lunge&t=0) | [1.1 s](http://localhost:4173/?motion=reverse-lunge&t=1.1), [1.45 s](http://localhost:4173/?motion=reverse-lunge&t=1.45) | [2.4 s](http://localhost:4173/?motion=reverse-lunge&t=2.4) | [3.1 s](http://localhost:4173/?motion=reverse-lunge&t=3.1), [4.2 s](http://localhost:4173/?motion=reverse-lunge&t=4.2) |

## What the rig shows

The [lower limb landmarks](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb), [patella anatomy](https://www.ncbi.nlm.nih.gov/books/NBK519534/) and [patellofemoral mechanics](https://pmc.ncbi.nlm.nih.gov/articles/PMC5095937/) inform the labels and direction of glide. A real kneecap can tilt, shift and engage different parts of the femur as the knee bends. Here the path is illustrative.

The [viewer](../viewer/src/knee.ts) uses the same three transforms relative to bind pose in both modes. The femur follows `thigh_twist`, which includes both shares of thigh roll. The tibia and fibula follow `shin`. The patella follows the independent `patella` child of the distal thigh. The [solver](../viewer/src/solver.ts) and [compiler](../scripts/compile_motion.py) already supply its translation and pitch. No second motion curve is applied.

- The [rig schema](../schemas/rig-schema.json) gives the kneecap marker an arc of 0.62 times the solved bend and a pitch of 0.68 times that bend. The lateral term is 3 mm times the sine of the tibial rotation input, mirrored by side. In the seated extension, the right marker moves from 33.9 mm below the hinge to 6.0 mm above it in thigh coordinates. Its pitch falls from 61.2° to 2.7°.
- The default axial coupling ramps over the first 30° of input flexion. A free leg can gain up to 8° of internal tibial rotation and a planted leg up to 6° of femoral counter-rotation. Explicit rotations and pin solves can change the result. The display reads the final transforms.
- The rig hinge is close to the front of the skin. In neutral, the marker sits 46.4 mm anterior to the hinge, beyond the shell. A common translation seats all four meshes inside the bend without changing their relative transforms. The offset starts behind the hinge and rotates through 90% of the bend in the thigh frame. Its length in millimeters is `44 + 13 × sin²(bend / 2)`. The shaft ends fade. The skin opening follows the selected leg in bind coordinates.

### How the surfaces move

The [tissue generator](../viewer/src/knee-tissues.ts) constructs six original surfaces directly from the checked-in bone atlas. The TypeScript code supplies the profiles and paths. Regenerating the surfaces needs no external mesh archive or Blender step. The control points use millimeters from the shin pivot with positive X outward, Y up and Z forward. At setup the generator projects each attachment rim onto triangles in the mirrored or original bind mesh. All six surfaces are children of the translated knee group, so the bend offset is applied exactly once.

- The tendon and three ligaments each use 32 longitudinal cubic Bézier curves sampled at 21 stations. The first two controls travel with one end and the last two with the other. The quadriceps tendon leaves the upper patellar pole and widens into a shaded continuation carried by the thigh. It fades above the knee without inserting on the femur. The patellar ligament runs from the lower pole to the tibial tuberosity.
- The ACL and PCL start on opposite notch walls and end on separate tibial footprints. Rotating the correspondence between the two elliptical ends keeps each bundle open through the illustrated bend. The paths and fine surface stripes are artistic guides.
- Each meniscus sweeps a wedge along a separate curved path on the tibial plateau. Both roots stay fixed. Between them the rim moves posteriorly with bend, with more excursion on the lateral side. The shift peaks at the middle of the arc and eases from zero to a maximum of 1.2 mm medially and 2.5 mm laterally over two radians of bend. The two end shapes sample the local plateau independently. These small offsets fit the available space in this hinge model.

The regional fits of knee and hip are independent. The illustration omits articular cartilage, separate cruciate bundles, collateral ligaments, retinacula, fat pad, capsule, full muscle bellies, independent fibular motion and measured femoral rolling or sliding. The meshes can change length and thickness. They do not simulate contact, strain, loading or an individual's tracking. Edited drafts outside the reviewed poses may show overlaps.

## Geometry and license

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Retain this credit with the adapted data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). The viewer code, including the original tissue profiles and paths, remains MIT licensed. Keep the atlas credit with the fitted views and gallery.

The [preparation script](../scripts/prepare_knee.py) uses the right femur (FJ3365), tibia (FJ3387), fibula (FJ3366) and patella (FJ3381). It crops the shafts, levels the condyles and plateau, rounds the groove to fit the rig's arc, and sets the articular side of the kneecap behind the marker. It welds and shades the surfaces, baking the two shank bones together and moving parts separately. Coordinates use tenths of a millimeter. The viewer mirrors the right side and reverses triangle winding for the left.

The viewer builds from the checked-in atlas. To regenerate it, download the [IS-A 4.0 OBJ archive at 99% reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) and run this from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_knee.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

The input SHA-256 was `ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793`. Repeated runs in Blender 5.3.1 on macOS produced identical atlas bytes.

## Embedding and verification

Keep the dynamic chunks alongside the viewer entry. After loading a supported clip, use the exported `KneeView` and `KneeStructure` types with these methods.

```ts
await viewer.setKneeCutaway({ side: "left" });
await viewer.setKneeCutaway({ side: "left", focus: "patella" });
await viewer.setKneeCutaway({ side: "left", layer: "extensor", focus: "patellarLigament" });
await viewer.setKneeCutaway({ side: "left", layer: "inside", focus: "acl" });
const angles = viewer.getKneeAngles();
const hit = viewer.pickKneeStructure(clientX, clientY);
viewer.frameKnee();
await viewer.setKneeCutaway(null);
```

Omitting `layer` selects bones. The extensor layer adds `quadricepsTendon` and `patellarLigament`. The inside layer adds `medialMeniscus`, `lateralMeniscus`, `acl` and `pcl` to the bone choices. Omit `focus` to clear isolation. The front tissues stay faint in the inside view and let taps through. Layer and selection are local to the viewer.

Run `make viewer-test` after building the clips. The [viewer tests](../viewer/test/viewer_framing.test.mjs) check picking, isolation, side changes, camera restoration, cancellation, draft rebinding, full bone transforms and patellar glide. They also sample four points per attachment in each parent bone's coordinates, check the meniscus roots during a turn and test for an inverted or collapsed cruciate section. At 2.4 s in Reverse Lunge, the default camera must reach both extensor paths near each end and in the middle on each side. The [library test](../viewer/test/discovery.test.mjs) checks the four supported movements.

The original bone fit sampled every baked frame and authored key time on both sides in View and Studio. The largest difference in marker position relative to the femur between corresponding modes was 0.015 mm. The nearest sampled patella vertex to a femur triangle ranged from 0.89 to 4.36 mm.

A separate local check of the tissue fit used the same **1,552 poses**, including the between-frame squat hold. It transformed each attachment rim back into its moving bone frame and compared every vertex with its initial location and the nearest bone triangle. Both maximum drift and maximum distance were **under 0.001 mm** across the eleven bone attachments. The four sampled underside points per interior meniscus section sat **0.20 to 1.18 mm** from the plateau. In Blender, triangle overlap checks found no tissue self-crossings, tissue pairs crossing each other or tissue crossings of the local skin or bones away from attachment seams. These are sampled model checks. They exclude the footprint caps and immediately adjacent band of faces from the bone intersection count.

For Reverse Lunge, a separate sweep sampled 144 poses per side in each mode, including every baked frame and authored key. The sampled tissue attachments drifted less than 0.001 mm in their bone frames. Triangle checks across those 576 poses found no crossings between tissue interiors or through the local bones or skin, excluding the attachment seams.

### Local playback cost

Headless Chromium 153 with Metal on an Apple M3 Pro requested no regional chunks at startup. Opening the knee fetched **80.44 kB gzip**. The first tissue layer added **2.99 kB gzip**. Switching layers, isolating and changing knees reused those downloads. Hip, hip muscle and shoulder chunks loaded only when selected.

| Movement | Extensor | Inside after Extensor | View bend, left / right | Studio bend, left / right |
| --- | ---: | ---: | --- | --- |
| Forward Step Down | 68 ms | 31 ms | 9–70° / 6–43° | 9–70° / 6–43° |
| Long Arc Knee Extension | 66 ms | 33 ms | 69° / 4–90° | 69° / 4–90° |
| Bodyweight Squat | 71 ms | 29 ms | 6–108° / 6–108° | 6–108° / 6–108° |

Times are medians of three fresh desktop contexts per clip on the full production build, from the click until one animation frame after controls became available. Switching knees took 68 to 78 ms. An earlier first reveal took 247 ms during the asset build.

The playback check used the same production bundles and three compiled clips at 1440 × 960 and a touch viewport of 390 × 844, both at device scale 1. After 18 warmup frames it recorded 125 intervals on the surface and a full loop for each combination of movement, side, tissue layer, viewport and playback mode. The surface and all **48 loops** averaged **60 fps** with 95th percentile frame intervals of 16.7 to 16.8 ms. These are local browser frame timings. The phone-sized views ran on the Mac. Separate checks covered tapping all six structures, orbiting, zooming, seeking, switching joints, a failed tissue download and the controls at widths down to 320 px.

For **Reverse Lunge**, the first Bones view took **110 ms** and the first Extensor layer added **89 ms** at 1440 × 960. At 390 × 844 with touch enabled, they took **66 ms** and **64 ms**. These are medians of three fresh contexts per size. Both legs and all three layers in View and Studio averaged **60 fps** across 24 full loops at normal speed, with 95th percentile intervals of 16.7 to 16.8 ms.
