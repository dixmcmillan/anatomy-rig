# Hip anatomy

Open **All builds & tools → Hip anatomy** and choose **Hip CAR**. Pause at **1 s** with the right knee high. The gold thigh has moved about 102° from its neutral direction relative to the pelvis. The blue pelvis is still upright. Switch to **Left hip** at that same instant to see the supporting side.

Now try **Bodyweight Squat**. As you lower, watch the top of the pelvis tip forward and the thigh turn up toward it. The camera follows the socket’s travel but stays level with the room, so you can see both changes.

![Matched rear oblique views of the right hip during a hip CAR and a bodyweight squat](hip-cutaway.jpg)

## Compare the two squats

Open **Hip-Led Squat** in View. Choose **Compare → See bottom** to line up both pauses. The thigh slopes down toward the knee in the hip-led squat. Does that mean it turns less in the socket?

Choose **Close**, then **Hip anatomy → Bones**. The playhead stays at **2.6 s**. Repeat from **Bodyweight Squat** to inspect its bottom at **1.85 s**. Keep the same side and watch the top of the blue pelvis as you scrub back to standing.

The pelvis tips **56°** in the hip-led squat and **33°** in the deeper squat. The gold thigh makes almost the same angle with the pelvis in both, **107°** and **108°** in View. Switch to **Deep rotators** to follow the sacral and femoral ends of piriformis. The close-ups below come from separate inspections after closing Compare.

![Matched squat bottoms in profile, then the right hip with bones and deep rotators at the same two instants](hip-squats.jpg)

## Follow the muscle attachments

Start with **Bones**. On narrow screens the layer menu sits beside **All structures**. Changing the layer keeps your camera and playhead.

1. At **1 s** in Hip CAR, choose **Glutes**. Gluteus maximus covers the back of the hip in red. The orange fan above it is gluteus medius. Isolate **Gluteus minimus** to see the smaller fan underneath. Orbit toward the front to see its pale end.
2. Choose **Deep rotators**. The glutes become transparent so you can tap through them. From top to bottom, look for piriformis, superior gemellus, obturator internus in teal, inferior gemellus and quadratus femoris in plum. The menu can reach muscles hidden by bone.
3. Isolate **Piriformis**. Scrub through the wide sweep at **1.9 s** to the inward turn at **2.8 s**. Follow its pale tip on the greater trochanter, the prominence beside the femoral neck. Its other end stays on the sacrum. Tap it again or select **All structures** to clear.
4. At **1.85 s** in Bodyweight Squat, repeat on the left. This time the sacral end moves with the tipping pelvis too. Follow both ends as the figure stands.

![Matched hip layers at high flexion and inward rotation of the right hip, then at the bottom of a squat on the left](hip-muscles.jpg)

Colors distinguish structures. The descriptions give general actions, which vary with hip position. They draw on the [Texas Tech hip and posterior thigh anatomy tables](https://anatomy.ttuhscep.edu/schemes/gluteal_tables.html), [TeachMeAnatomy’s gluteal region guide](https://teachmeanatomy.info/Lower-limb/Muscles/Gluteal-region/) and the [StatPearls entry on piriformis](https://www.ncbi.nlm.nih.gov/sites/books/NBK519497/). The view does not estimate muscle activity.

## Read the view

- **Pelvis tilt** measures the angle between the pelvis’s neutral up axis, carried with the pelvis, and room vertical.
- **Thigh to pelvis** measures the angle between the hip-to-knee direction and the pelvis’s down axis. The starting stance can already have a small angle. Both readings are unsigned, rounded to degrees and taken from the displayed pose. They combine motion in multiple planes. A turn around the thigh’s own axis can leave both readings unchanged. Follow the **femoral neck** for that turn.
- The blue pelvic ring carries the teal **acetabulum**. The gold **femoral head** sits inside it. The neck joins the head to the shaft. Tap a structure or use **All structures** to isolate it. Selecting **Pelvis** includes the socket and selecting **Femur** includes the head and neck. Choose **All structures** again to clear.
- Switch joints and sides in the top menu. Right and left refer to the figure. Drag to orbit, pinch or scroll to zoom, and choose **Recenter hip** after exploring another angle. Close with **×** to restore the prior camera at the current playhead. Opening and closing leave playback running or paused.
- The surface is the default. All cutaways use **Original** and share one set of controls. In Bodyweight Squat, switch to the [knee](knee-cutaway.md) at the same instant. Close guides or comparison first. Switching back to a shoulder retains the chosen layer and optional lat. All three hip examples work in View and Studio.

![Phone views at the squat bottom with the left hip open, then the right socket and right femoral head isolated](hip-structures.jpg)

## Reproduce the poses

Run `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. These links pause the local viewer. Choose **Hip anatomy** and keep the default rear oblique view. Display layers are local to the viewer and are omitted from shared links and GLBs.

| Movement | Paused poses | What to compare |
| --- | --- | --- |
| [Hip CAR](../motions/hip-car.json) | [Start](http://localhost:4173/?motion=hip-car&t=0), [1 s](http://localhost:4173/?motion=hip-car&t=1), [1.9 s](http://localhost:4173/?motion=hip-car&t=1.9), [2.8 s](http://localhost:4173/?motion=hip-car&t=2.8), [3.7 s](http://localhost:4173/?motion=hip-car&t=3.7), [4.9 s](http://localhost:4173/?motion=hip-car&t=4.9), [Return](http://localhost:4173/?motion=hip-car&t=6.4) | Follow the right neck through the wide sweep, inward turn, extension and return. The left hand holds a post and the pelvis sits nearer the left foot. At 1 s the left thigh stays near 5°. |
| [Bodyweight Squat](../motions/bodyweight-squat.json) | [Start](http://localhost:4173/?motion=bodyweight-squat&t=0), [1.1 s](http://localhost:4173/?motion=bodyweight-squat&t=1.1), [1.85 s](http://localhost:4173/?motion=bodyweight-squat&t=1.85), [3.5 s](http://localhost:4173/?motion=bodyweight-squat&t=3.5) | Compare either hip on the descent and return. At 1.85 s the pelvis tilts 33°. This instant falls between two baked frames, so the thigh angle rounds to 108° in View and 109° in Studio. |
| [Hip-Led Squat](../motions/hip-led-squat.json) | [Start](http://localhost:4173/?motion=hip-led-squat&t=0), [1.3 s](http://localhost:4173/?motion=hip-led-squat&t=1.3), [2.6 s](http://localhost:4173/?motion=hip-led-squat&t=2.6), [3.5 s](http://localhost:4173/?motion=hip-led-squat&t=3.5), [4.75 s](http://localhost:4173/?motion=hip-led-squat&t=4.75) | Compare the descent and return on either side of the 2.6–3.5 s pause. [Replay the pair](http://localhost:4173/?motion=hip-led-squat&t=2.6&compare=1). |

## Fit and limits

The [hip joint](https://www.ncbi.nlm.nih.gov/books/NBK470555/) and [femoral landmarks](https://www.ncbi.nlm.nih.gov/books/NBK538501/) guide the labels. This is an illustration of the rig. It cannot determine an individual’s joint clearance, injury, safe range or tissue loading.

The [preparation script](../scripts/prepare_hip.py) uses the right hip bone (FJ3152), sacrum (FJ3393) and right femur (FJ3365). It registers the source head center at (−87, −78.78, 811.46) mm to the right hip pivot at (−115.3, 913.9, 12.8) mm in glTF space. It fits the cup and head together, widens the inner ring, tapers the outer crests and trochanter to the shell, and aligns the shaft toward the knee. The shaft fades inside the thigh. The mesh stops above the knee. The script welds seams, simplifies the sacrum, rounds sparse edges and bakes shading separately for the ring and thigh.

The [viewer](../viewer/src/hip.ts) mirrors the right hip bone and femur for the left side. It draws both hip bones and the sacrum as a single rigid ring with the selected femur. The cup, head and neck are softly marked regions on those surfaces. The view omits cartilage, capsule and independent sacroiliac motion. The small space between head and socket is illustrative.

The ring follows `pelvis` relative to bind pose. The full turn of `thigh_twist_L` or `thigh_twist_R` includes both parts of the rig’s distributed thigh roll. The viewer applies that rotation to the whole femur about the corresponding moving socket. Live solver and baked playback use the same transforms. The skin window follows bind coordinates.

The [muscle preparation script](../scripts/prepare_hip_muscles.py) fits eight right-side surfaces from the same archive. It removes disconnected fragments, rounds sparse edges, tapers the outer layers to the figure and shifts the minimus tendon toward the anterior facet. It bakes soft shading and an 8-bit weight along each muscle. The [muscle layer](../viewer/src/hip-muscles.ts) mirrors the result for the left side.

| Surface | BodyParts3D element | Attachment shown |
| --- | --- | --- |
| Gluteus maximus | FJ1418 | Posterior ilium and sacrum to the gluteal tuberosity |
| Gluteus medius | FJ1419 | Outer ilium to lateral greater trochanter |
| Gluteus minimus | FJ1420 | Outer ilium to anterior greater trochanter |
| Piriformis | FJ1428 | Front of sacrum to upper greater trochanter |
| Superior gemellus | FJ1417 | Ischial spine to the obturator internus tendon region |
| Obturator internus | FJ1426 | Inner pelvic wall around the lesser sciatic notch to medial greater trochanter |
| Inferior gemellus | FJ1416 | Ischial tuberosity to the obturator internus tendon region |
| Quadratus femoris | FJ1432 | Ischial tuberosity to the posterior intertrochanteric ridge |

Weights 0 and 255 use the exact ring and femur transforms. In between, four sets of guides curve the surfaces around the joint. The gemelli share a bend with obturator internus and converge on its insertion region. The pale tips and fine surface stripes are illustrative. The model omits a separate common tendon, the iliotibial tract contribution of maximus, obturator externus, tensor fasciae latae and other nearby tissues. It does not simulate fibre lengths or collisions. Surfaces may cross or obscure each other at end range, particularly around the greater trochanter.

## Source and regeneration

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Retain this credit with the adapted meshes under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). Viewer code remains MIT licensed.

The viewer builds directly from the two checked-in atlases. To regenerate them, download [BodyParts3D IS-A 4.0 OBJ, 99% reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) and run the following from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_hip.py -- /path/to/isa_BP3D_4.0_obj_99.zip
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_hip_muscles.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

The source ZIP used here has SHA-256 `ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793`. Positions use tenths of a millimeter. Blender 5.3.1 produced identical output on repeat generation.

## Embedding and verification

Keep the generated dynamic chunks alongside the viewer entry point. After loading a supported clip, use the following methods.

```ts
await viewer.setHipCutaway({ side: "right" });
await viewer.setHipCutaway({ side: "left", focus: "acetabulum" });
await viewer.setHipCutaway({ side: "left", layer: "glutes", focus: "gluteusMedius" });
await viewer.setHipCutaway({ side: "left", layer: "deep", focus: "piriformis" });
const angles = viewer.getHipAngles();
viewer.frameHip();
await viewer.setHipCutaway(null);
```

Use `pickHipStructure(clientX, clientY)` and the exported `HipView` and `HipStructure` types for custom controls. Omit `layer` for bones. Pass a focus from the active layer or one of the five bone structures. Omit `focus` to clear it.

Run `make viewer-test` with the compiled clips present. The [framing tests](../viewer/test/viewer_framing.test.mjs) check both sides, surface picking, draft rebinding, a pure 90° distal roll and shoulder switching. They locate one vertex at each end of each muscle, check its bind distance to the bone triangles (under 0.5 mm) and compare its skinned position with the corresponding rig transform. A separate local sweep at every exported frame plus the reference times sampled 194 CAR and 122 squat poses per side and playback mode. The largest discrepancy over 20,224 comparisons was below 0.001 mm. That figure measures attachment drift within the model. It says nothing about the anatomical accuracy of the fit.

In both squats, the outer glutes intersect the translucent skin and some deep muscle surfaces overlap. Isolate a muscle to follow its ends. Sampling both sides in View and Studio at all 181 Hip-Led Squat frames found less than 0.001 mm of drift at the sampled attachments.

### Local playback cost

In a production preview, headless Chromium 153 on an Apple M3 Pro requested no regional detail on the surface. First opening the hip fetched **119 kB gzip**. The first muscle layer added **156 kB gzip** for all eight muscles. Changing layers or sides reused those downloads. The shoulder atlas loaded only when switching to the shoulder.

| Movement | First Bones | First Glutes after Bones | Reopen with muscles |
| --- | ---: | ---: | ---: |
| Hip CAR | 96 ms | 49 ms | 53 ms |
| Bodyweight Squat | 79 ms | 46 ms | 63 ms |

Each clip used a fresh browser context at 1440 × 960 with a canvas measuring 872 × 688 pixels at device scale 1. Timings run from the click to the frame after the controls became available. Both clips averaged **60 fps** on the surface and in all three layers. The 95th percentile frame interval was 16.7 to 16.8 ms over 150 intervals after 24 warmup frames per sample. These are local desktop observations. Mobile checks used touch viewports in the same browser.

For **Hip-Led Squat**, the first Bones view took **100 ms** and the first Glutes layer added **76 ms** at 1440 × 960. At 390 × 844 with touch enabled, they took **83 ms** and **41 ms**. These are medians of three fresh contexts per size. Both sides and all three layers in View and Studio averaged **60 fps** across 24 full loops at normal speed, with 95th percentile intervals of 16.7 to 16.8 ms.
