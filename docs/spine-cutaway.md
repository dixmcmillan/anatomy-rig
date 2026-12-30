# Spine anatomy

How much of a forward bend comes from the pelvis? Open **All builds & tools → Spine anatomy → Barbell Romanian Deadlift**. From standing to the pause at **2 s**, the blue pelvis tips forward **60°**. The gold lower back and coral upper back each bend just **2°**. Now try **Cat-Cow**. As the back rounds, the pelvis tips in the opposite direction.

![Matched side views of Cat and Cow, the start and hold of Lumbar Roll-Up, and standing and lowered positions of Barbell Romanian Deadlift](spine-cutaway.jpg)

## Replay the comparison

Run `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. Each link pauses the surface. Choose **Spine anatomy** beside the figure in View or Studio. The camera follows the trunk and stays level with the room. Use the barbell control to hide or show the weight.

| Movement | Replay times | Pelvis / lumbar / thoracic |
| --- | --- | --- |
| [Cat-Cow](../motions/cat-cow.json) | [Setup](http://localhost:4173/?motion=cat-cow&t=0), [1.5 s](http://localhost:4173/?motion=cat-cow&t=1.5), [2.8 s](http://localhost:4173/?motion=cat-cow&t=2.8), [4.2 s](http://localhost:4173/?motion=cat-cow&t=4.2), [5.6 s](http://localhost:4173/?motion=cat-cow&t=5.6) | Tabletop +90° / +4° / +4°. Cat +54° / +18° / +36°. Back through tabletop to Cow +105° / −10° / −22°, then tabletop again. |
| [Lumbar Roll-Up](../motions/lumbar-roll-up.json) | [Setup](http://localhost:4173/?motion=lumbar-roll-up&t=0), [1.4 s](http://localhost:4173/?motion=lumbar-roll-up&t=1.4), [2 s](http://localhost:4173/?motion=lumbar-roll-up&t=2), [3.8 s](http://localhost:4173/?motion=lumbar-roll-up&t=3.8) | Start and finish −90° / 0° / 0°. Hold −95° / −8° / +4°. |
| [Barbell Romanian Deadlift](../motions/barbell-romanian-deadlift.json) | [Setup](http://localhost:4173/?motion=barbell-romanian-deadlift&t=0), [2 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=2), [2.45 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=2.45), [4.2 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=4.2) | Start and finish +4° / 0° / 0°. Pause +64° / +2° / +2°. |

**Open coaching question.** The roll-up cue says to stay curled. The pelvis lifts, yet the hold explicitly sets `lumbar_flexion` to −8°, which extends the lower back relative to the pelvis. Is that the intended action, or should the exercise show lumbar flexion? The motion and its sign are unchanged.

## Follow the bones

Tap the blue hip bones, teal sacrum, gold lumbar spine or coral thoracic spine. Use **All structures** to reach a hidden part or clear selection. Tap a selected part again to clear it. Drag to orbit, scroll or pinch to zoom and choose **Recenter spine** for the starting angle. The region menu has one Spine entry. **×** restores the previous camera at the current moment. The cutaway uses Original and stays local to the viewer.

![Touch views isolating the pelvis, sacrum, lower back and upper back in Cat at 1.5 seconds](spine-structures.jpg)

## Read the angles

The [viewer](../viewer/src/spine.ts) reads world transforms times inverse bind matrices from the displayed skeleton. View uses the baked clip and Studio uses the [live solver](../viewer/src/solver.ts). Readings round to degrees. Small differences between frames are expected, such as +63.98° versus +64° for the pelvis at 2.45 s.

- **Pelvis** measures pitch from room upright. Forward is positive. Facing down reads +90° and lying on the back reads −90°. This includes the orientation of the whole body. Compare the change within each movement.
- **Lumbar** measures the upper lumbar control relative to the pelvis. **Thoracic** measures the upper thoracic control relative to the upper lumbar control. Positive means flexion, negative means extension. Zero retains the fitted curves.
- Each reading projects the reference up vector into the moving frame’s sagittal plane. With glTF up +Y and forward +Z, use `atan2(−referenceUp · movingForward, referenceUp · movingUp)`. Keeping both components preserves the direction past horizontal. A change of heading leaves the readings intact. Twisting and side bending can affect this projection. It loses meaning if the reference points directly sideways.

## What moves

The [rig](../schemas/rig-schema.json) has **two lumbar and three thoracic controls**. L4, L1, T9, T5 and T1 take their respective rotations from bind. The other vertebrae illustrate the turn within each group, using spherical interpolation biased toward the control at its base. The groups run L5–L4, L3–L1, T12–T9, T8–T5 and T4–T1. These are rigid shapes with shared pivots in the disc spaces. The sacrum moves with the pelvis. No level moves independently of the five controls.

The fit follows the regional curves, vertebral bodies, posterior processes and sacral base described in OpenStax’s [vertebral column](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column) and [pelvic girdle](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-3-the-pelvic-girdle-and-pelvis). Disc spaces are left open. This illustration omits the neck, ribs, soft tissues and independent sacroiliac movement. It cannot assess loading, pathology or an individual’s range of motion.

## Source and fit

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Retain that credit with the adapted meshes and images under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [archive license](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). Viewer code remains MIT licensed.

The [hip atlas](hip-cutaway.md#fit-and-limits) supplies FJ3152 and FJ3393. The spine view smooths a small fold in each crest, draws the front crests up to 4 mm inward and narrows the sacral wings by up to 3 mm. The hip view is unchanged. The [preparation script](../scripts/prepare_spine.py) lists the FJ numbers for each bone and disc in order from the sacrum up. It centers each joint on the disc bounding box at the midline, starting at (0, 998, 7.5) mm in glTF space. It tapers depth, brings the upper column forward, eases overlapping processes apart, bakes shading and stores tenths of a millimeter. These adjustments fit this mannequin.

Normal builds use the [checked-in atlas](../viewer/src/spine-atlas.json). Regeneration reads the [shared ring geometry](../viewer/src/hip-atlas.json) and requires [BodyParts3D IS-A 4.0 OBJ, 99% reduction](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) (SHA-256 `ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793`). Blender 5.3.1 gave identical output twice.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python scripts/prepare_spine.py -- /path/to/isa_BP3D_4.0_obj_99.zip
```

## Embedding and verification

Keep the optional chunks beside the viewer entry. After loading a pilot clip, use the exported `SpineView` and `SpineStructure` types. Other focus IDs are `pelvis`, `sacrum` and `thoracic`.

```ts
await viewer.setSpineCutaway({});
await viewer.setSpineCutaway({ focus: "lumbar" });
const angles = viewer.getSpineAngles();
const part = viewer.pickSpineStructure(clientX, clientY);
viewer.frameSpine();
await viewer.setSpineCutaway(null);
```

Run `make viewer-test` after building the clips. The [tests](../viewer/test/viewer_framing.test.mjs) check the readings, rigid transforms, joint centers, isolation, camera restoration and rebinding. A separate local check sampled each 30 fps frame plus authored times, including both ends, across all three clips and both modes. In **826 poses**, adjacent transforms agreed at every shared pivot to within **0.001 mm**. Blender triangle tests found **zero crossings** between distinct bones or with the skinned figure. From sacrum to T1, the minimum distance from vertices on each lower bone to triangles on the next ranged from **0.91 to 3.50 mm**. The bones also cleared the floor by at least **32.5 mm**. These figures measure the fitted model at the sampled times. Edits outside those poses can overlap.

## Loading and playback cost

The surface fetched neither anatomy chunk. Opening Spine loaded **163.72 kB** of gzipped JavaScript plus **116.64 kB** for the shared hip atlas on a cold visit. Switching modes reused both. The cutaway draws 19,715 vertices and 39,458 triangles.

On an M3 Pro with headless Chromium 153 and Metal, the first local reveal took **90–104 ms** at 1440 × 960 and **80–82 ms** at 390 × 844 with touch emulation. Each clip started in a fresh browser context at pixel ratio 1. Timing ran from the click to the frame after the readings appeared. After 18 warmup frames, the surface (100 intervals) and Spine (one full loop per clip and mode) both averaged **60 fps** with 95th percentile frame intervals of **16.7–16.8 ms**. These measurements reflect the 60 Hz desktop setup. Mobile hardware and network latency remain untested.
