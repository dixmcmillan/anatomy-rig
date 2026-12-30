# Hip anatomy

Open **All builds & tools → Hip anatomy** and choose **Hip CAR**. Pause at **1 s** with the right knee high. The gold thigh has moved about 102° from its neutral direction relative to the pelvis. The blue pelvis is still upright. Switch to **Left hip** at that same instant to see the supporting side.

Now try **Bodyweight Squat**. As you lower, watch the top of the pelvis tip forward and the thigh turn up toward it. The camera follows the socket’s travel but stays level with the room, so you can see both changes.

![Matched rear oblique views of the right hip during a hip CAR and a bodyweight squat](hip-cutaway.jpg)

## Read the view

- **Pelvis tilt** measures the angle between the pelvis’s neutral up axis, carried with the pelvis, and room vertical.
- **Thigh to pelvis** measures the angle between the hip-to-knee direction and the pelvis’s down axis. The starting stance can already have a small angle. Both readings are unsigned, rounded to degrees and taken from the displayed pose. They combine motion in multiple planes. A turn around the thigh’s own axis can leave both readings unchanged. Follow the **femoral neck** for that turn.
- The blue pelvic ring carries the teal **acetabulum**. The gold **femoral head** sits inside it. The neck joins the head to the shaft. Tap a structure or use **All structures** to isolate it. Selecting **Pelvis** includes the socket and selecting **Femur** includes the head and neck. Choose **All structures** again to clear.
- Switch joints and sides in the top menu. Right and left refer to the figure. Drag to orbit, pinch or scroll to zoom, and choose **Recenter hip** after exploring another angle. Close with **×** to restore the prior camera at the current playhead. Opening and closing leave playback running or paused.
- The surface is the default. Both cutaways use **Original** and share one set of controls. Close guides or comparison first. Switching back to a shoulder retains the chosen layer and optional lat. Only the two pilot clips offer hip inspection in the library, including when opened in Studio.

![Phone views at the squat bottom with the left hip open, then the right socket and right femoral head isolated](hip-structures.jpg)

## Reproduce the poses

Run `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. These links pause the local viewer. Choose **Hip anatomy** and keep the default rear oblique view. Display layers are local to the viewer and are omitted from shared links and GLBs.

| Movement | Paused poses | What to compare |
| --- | --- | --- |
| [Hip CAR](../motions/hip-car.json) | [Start](http://localhost:4173/?motion=hip-car&t=0), [1 s](http://localhost:4173/?motion=hip-car&t=1), [1.9 s](http://localhost:4173/?motion=hip-car&t=1.9), [2.8 s](http://localhost:4173/?motion=hip-car&t=2.8), [3.7 s](http://localhost:4173/?motion=hip-car&t=3.7), [4.9 s](http://localhost:4173/?motion=hip-car&t=4.9), [Return](http://localhost:4173/?motion=hip-car&t=6.4) | Follow the right neck through the wide sweep, inward turn, extension and return. At 1 s the left thigh stays near 5°. |
| [Bodyweight Squat](../motions/bodyweight-squat.json) | [Start](http://localhost:4173/?motion=bodyweight-squat&t=0), [1.1 s](http://localhost:4173/?motion=bodyweight-squat&t=1.1), [1.85 s](http://localhost:4173/?motion=bodyweight-squat&t=1.85), [3.5 s](http://localhost:4173/?motion=bodyweight-squat&t=3.5) | Compare either hip on the descent and return. At 1.85 s the pelvis tilts 33°. This instant falls between two baked frames, so the thigh angle rounds to 108° in View and 109° in Studio. |

## Fit and limits

The [hip joint](https://www.ncbi.nlm.nih.gov/books/NBK470555/) and [femoral landmarks](https://www.ncbi.nlm.nih.gov/books/NBK538501/) guide the labels. This is an illustration of the rig. It cannot determine an individual’s joint clearance, injury, safe range or tissue loading.

The [preparation script](../scripts/prepare_hip.py) uses the right hip bone (FJ3152), sacrum (FJ3393) and right femur (FJ3365). It registers the source head center at (−87, −78.78, 811.46) mm to the right hip pivot at (−115.3, 913.9, 12.8) mm in glTF space. It fits the cup and head together, widens the inner ring, tapers the outer crests and trochanter to the shell, and aligns the shaft toward the knee. The shaft fades inside the thigh. The mesh stops above the knee. The script welds seams, simplifies the sacrum, rounds sparse edges and bakes shading separately for the ring and thigh.

The [viewer](../viewer/src/hip.ts) mirrors the right hip bone and femur for the left side. It draws both hip bones and the sacrum as a single rigid ring with the selected femur. The cup, head and neck are softly marked regions on those surfaces. There is no separate cartilage, capsule, muscle layer, sacroiliac motion or collision response. The small space between head and socket is illustrative.

The ring follows `pelvis` relative to bind pose. The full turn of `thigh_twist_L` or `thigh_twist_R` includes both parts of the rig’s distributed thigh roll. The viewer applies that rotation to the whole femur about the corresponding moving socket. Live solver and baked playback use the same transforms. The skin window follows bind coordinates.

## Source and regeneration

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Retain this credit with the adapted meshes under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). Viewer code remains MIT licensed.

The viewer builds directly from the checked-in atlas. To regenerate it, download [BodyParts3D IS-A 4.0 OBJ, 99% reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) and run the following from the repository root.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_hip.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

The source ZIP used here has SHA-256 `ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793`. Positions use tenths of a millimeter. Blender 5.3.1 produced identical output on repeat generation.

## Embedding and verification

After loading a pilot clip, keep the generated dynamic chunks alongside the viewer entry point.

```ts
await viewer.setHipCutaway({ side: "right" });
await viewer.setHipCutaway({ side: "left", focus: "acetabulum" });
const angles = viewer.getHipAngles();
viewer.frameHip();
await viewer.setHipCutaway(null);
```

Use `pickHipStructure(clientX, clientY)` and the exported `HipView` and `HipStructure` types for custom controls. Run `make viewer-test` with the compiled clips present for both sides, draft rebinding, angle and pivot checks, and shoulder regressions.

In a local production preview, headless Chromium 153 on an Apple M3 Pro requested **zero** regional chunks at startup and one **119 kB gzip** hip chunk on first open. The shoulder atlas stayed unloaded. With a 1440 × 960 viewport and 872 × 688 canvas at device scale 1, first open took 74 ms for the CAR and 82 ms for the squat. Reopening took 35 and 40 ms respectively. Timings run from the click to the animation frame after controls appear, with a fresh browser context per clip.

Both clips averaged **60 fps** on the surface and in the cutaway. The 95th percentile frame interval was 16.7 to 16.8 ms. Each sample measured 150 animation frame intervals after 24 warmup frames during playback. These are local desktop observations. Phone checks used a touch viewport in the same browser.
