# Spine anatomy

How much of a forward bend comes from the pelvis? Open **All builds & tools → Spine anatomy → Barbell Romanian Deadlift**. From standing to the pause at **2 s**, the blue pelvis tips forward **60°**. The gold lower back and coral upper back each bend just **2°**. Choose **Discs → L5–S1**. The front and back gaps above the sacrum change by less than **0.2 mm** each. Now try **Cat-Cow**. The front gap opens by **1.7 mm** from Cat to Cow while the back closes by **2.1 mm**.

| Matched views | Front / back at L5–S1 in model mm |
| --- | --- |
| [Cat-Cow, five frames](spine-cat-cow.jpg) | Tabletop 8.6 / 13.5, Cat 7.8 / 14.6, tabletop, Cow 9.5 / 12.5, tabletop |
| [Barbell Romanian Deadlift, four frames](spine-hinge.jpg) | Standing 8.9 / 13.2, both ends of the pause 8.8 / 13.4, standing |
| [Lumbar Roll-Up, four frames](spine-roll-up.jpg) | Setup 8.9 / 13.2, both ends of the hold 9.4 / 12.6, setup |

Each gallery pairs the same moment in Discs, Ligaments and a close-up. The [Studio comparison](#does-the-roll-up-stay-curled) tests a different hold.

![Matched side views of Cat and Cow, the start and hold of Lumbar Roll-Up, and standing and lowered positions of Barbell Romanian Deadlift](spine-cutaway.jpg)

## Replay the comparison

Run `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. Each link pauses the surface. Choose **Spine anatomy** beside the figure in View or Studio. The camera follows the trunk and stays level with the room. Use the barbell control to hide or show the weight.

| Movement | Replay times | Pelvis / lumbar / thoracic |
| --- | --- | --- |
| [Cat-Cow](../motions/cat-cow.json) | [Setup](http://localhost:4173/?motion=cat-cow&t=0), [1.5 s](http://localhost:4173/?motion=cat-cow&t=1.5), [2.8 s](http://localhost:4173/?motion=cat-cow&t=2.8), [4.2 s](http://localhost:4173/?motion=cat-cow&t=4.2), [5.6 s](http://localhost:4173/?motion=cat-cow&t=5.6) | Tabletop +90° / +4° / +4°. Cat +54° / +18° / +36°. Back through tabletop to Cow +105° / −10° / −22°, then tabletop again. |
| [Lumbar Roll-Up](../motions/lumbar-roll-up.json) | [Setup](http://localhost:4173/?motion=lumbar-roll-up&t=0), [1.4 s](http://localhost:4173/?motion=lumbar-roll-up&t=1.4), [2 s](http://localhost:4173/?motion=lumbar-roll-up&t=2), [3.8 s](http://localhost:4173/?motion=lumbar-roll-up&t=3.8) | Start and finish −90° / 0° / 0°. Hold −95° / −8° / +4°. |
| [Barbell Romanian Deadlift](../motions/barbell-romanian-deadlift.json) | [Setup](http://localhost:4173/?motion=barbell-romanian-deadlift&t=0), [2 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=2), [2.45 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=2.45), [4.2 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=4.2) | Start and finish +4° / 0° / 0°. Pause +64° / +2° / +2°. |

## Follow a structure

Tap the blue hip bones, teal sacrum, gold lumbar spine or coral thoracic spine. Use **All structures** to reach a hidden part or clear selection. Tap a selected part again to clear it. Drag to orbit, scroll or pinch to zoom and choose **Recenter spine** for the starting angle. The region menu has one Spine entry. **×** restores the previous camera at the current moment. The cutaway uses Original and stays local to the viewer.

![Touch views isolating the pelvis, sacrum, lower back and upper back in Cat at 1.5 seconds](spine-structures.jpg)

**Discs.** Pick any blue disc from T1–T2 down to L5–S1. The camera follows that joint and keeps the neighboring bones visible. **Front** and **Back** measure straight-line distances between corresponding midline rim points on the two moving endplates. Compare the same edge at different moments. The fit is uneven even at rest. Values round to 0.1 mm and describe this model only. Neither reading gives minimum thickness, pressure or strain.

**Ligaments.** Choose **Anterior** to see the ivory anterior longitudinal ligament on the fronts of the bodies. Choose **Posterior** to look through the arches at the pink posterior longitudinal ligament inside the canal. Farther back, **Supraspinous** follows the tips of the processes in green. **Interspinous** zooms in on the violet sheets between the lumbar processes.

![Four isolated ligament views in Cat at 1.5 seconds](spine-ligaments.jpg)

## Does the roll-up stay curled?

The shipped hold lifts the pelvis while the lower back **extends 8°** relative to it. The front of L5–S1 opens. If “Stay curled” is meant to cue lumbar flexion, I would use the **gentler lift** on the right as a starting point. It trades away about **49 mm of pelvic lift** and extends the upper back. It does not show the whole spine rounding. If the high lift is the goal, keep the motion and consider “Keep your hips lifted and knees in.”

![Studio hold at 1.4 seconds, shipped motion beside a temporary draft with gentle lumbar flexion. Each row uses identical cameras.](spine-studio-hold.jpg)

To reproduce, import a temporary copy of the roll-up in Studio. At **both 1.4 and 2 s** change only `lumbar_flexion` to **+4°** and `thoracic_flexion` to **−8°**. Pelvis stays at −95°. This preserves the combined torso pitch. Changing the lumbar angle alone left the upper back **50 mm** and head **126 mm** above the mat at the hold. The comparison uses identical camera positions and targets for each pair at 0, 1.4, 2 and 3.8 s. Only the 1.4 s pair is pictured. The shipped file is unchanged.

| Studio measurement | Setup and return | Shipped hold | Temporary hold |
| --- | ---: | ---: | ---: |
| L5–S1 front / back (mm) | 8.9 / 13.2 | 9.4 / 12.6 | 8.6 / 13.5 |
| Pelvis pivot height (mm) | 107.9 | 185.4 | 136.2 |
| Pelvic skin (mm) | 2.5 | 77.0 | 26.4 |
| Feet, each (mm) | 0.1 | 302.0 | 252.9 |
| Mid / upper back (mm) | 2.7 / 3.2 | 4.2 / 0.7 | 3.7 / 0.7 |
| Head (mm) | 49.5 | 19.8 | 19.8 |
| Upper arm / forearm / hand (mm) | 0.3 / 10.8 / 0.0 | 0.0 / 11.0 / 1.3 | 0.0 / 11.0 / 1.3 |

Except for the pivot and disc measurements, these are lowest skin vertices above the floor, grouped by strongest bone weight. At 30 samples per second, both feet rose and returned together, with no dips on the way up or rebounds on the way down. The upper arms reached the mat at the hold. The head and forearms stayed clear in both versions. Floor placement grounds the lowest point of the figure and does not guarantee contact along the whole back or arms.

## Read the angles

The [viewer](../viewer/src/spine.ts) reads world transforms times inverse bind matrices from the displayed skeleton. View uses the baked clip and Studio uses the [live solver](../viewer/src/solver.ts). Readings round to degrees. Small differences between frames are expected, such as +63.98° versus +64° for the pelvis at 2.45 s.

- **Pelvis** measures pitch from room upright. Forward is positive. Facing down reads +90° and lying on the back reads −90°. This includes the orientation of the whole body. Compare the change within each movement.
- **Lumbar** measures the upper lumbar control relative to the pelvis. **Thoracic** measures the upper thoracic control relative to the upper lumbar control. Positive means flexion, negative means extension. Zero retains the fitted curves.
- Each reading projects the reference up vector into the moving frame’s sagittal plane. With glTF up +Y and forward +Z, use `atan2(−referenceUp · movingForward, referenceUp · movingUp)`. Keeping both components preserves the direction past horizontal. A change of heading leaves the readings intact. Twisting and side bending can affect this projection. It loses meaning if the reference points directly sideways.

## What moves

The [rig](../schemas/rig-schema.json) has **two lumbar and three thoracic controls**. L4, L1, T9, T5 and T1 take their respective rotations from bind. The other vertebrae illustrate the turn within each group, using spherical interpolation biased toward the control at its base. The groups run L5–L4, L3–L1, T12–T9, T8–T5 and T4–T1. These are rigid shapes with shared pivots in the disc spaces. The sacrum moves with the pelvis. No level moves independently of the five controls.

The fit follows the regional curves, vertebral bodies, posterior processes and sacral base described in OpenStax’s [vertebral column](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column) and [pelvic girdle](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-3-the-pelvic-girdle-and-pelvis).

The [tissue geometry](../viewer/src/spine-tissues.ts) is generated from the fitted bones. No extra atlas, solver or motion tracks are needed.

- **Disc surfaces.** Each of the [17 spaces](../viewer/src/spine-levels.ts) has its own sampling angle, width, depth and offset. Rays project four rings of 40 points onto each facing bone in the bind pose. A shallow posterior notch leaves room at the canal. Each cap follows its bone’s final rigid transform. Five rows between the moving rims round the outer wall, with 0.65 mm of fullness plus up to 1.8 mm at fitted lips. This single surface simplifies the [cartilaginous endplates, annulus and nucleus](https://pmc.ncbi.nlm.nih.gov/articles/PMC9029037/).
- **Longitudinal ligaments.** The [anterior and posterior paths](https://pmc.ncbi.nlm.nih.gov/articles/PMC7571515/) run from T1 to the sacrum here. The [posterior band](https://www.ncbi.nlm.nih.gov/books/NBK560691/) narrows over the bodies and spreads over the discs. Each band follows five sections per body and shares a moving point with the wall of every disc. Wall samples guide the path across each body. They simplify the regional widths, fiber attachments and space behind the bodies.
- **Posterior support.** The [process tips and intervening spaces](https://pmc.ncbi.nlm.nih.gov/articles/PMC8590454/) guide a cord from T1 to L4 and four representative sheets from L1–L2 to L4–L5. Each sheet bridges two projected footprints. The cord tapers under the upper thoracic skin. The L4 cutoff and separate colors simplify [lumbar attachments](https://pubmed.ncbi.nlm.nih.gov/7177139/) and [regional blending with tendons and fascia](https://pubmed.ncbi.nlm.nih.gov/12194001/).

The cutaway omits the neck, ribs, other soft tissues and independent sacroiliac motion. The tissue shapes illustrate changing space without modeling material behavior or individual fibers. They cannot establish loading, injury or a person’s range of motion.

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

Keep the optional chunks beside the viewer entry. After loading a pilot clip, use the exported `SpineView` and `SpineStructure` types. All layers accept `pelvis`, `sacrum`, `lumbar` and `thoracic`. Both tissue layers accept the interval IDs. The ligament layer also accepts `anterior`, `posterior`, `supraspinous` and `interspinous`.

```ts
await viewer.setSpineCutaway({});
await viewer.setSpineCutaway({ layer: "discs", focus: "L5-S1" });
const angles = viewer.getSpineAngles();
const gaps = viewer.getSpineDiscGaps(); // { front, back } in mm, null without a selected disc
await viewer.setSpineCutaway({ layer: "ligaments", focus: "posterior" });
const part = viewer.pickSpineStructure(clientX, clientY);
viewer.frameSpine();
await viewer.setSpineCutaway(null);
```

Run `make viewer-test` after building the clips. The [tests](../viewer/test/viewer_framing.test.mjs) check readings, rigid transforms, joint centers, seating on both bones, attachment continuity, picking, camera restoration and rebinding in View and Studio.

A separate local sweep sampled every 30 fps frame plus authored times, including both ends. The **941 poses** included 826 across the three pilots in both modes and 115 for the Studio alternative.

- All sampled cap vertices were within **0.001 mm** of the matching endplate triangles. Drift of rigid attachment points in their local frames and separation at the shared disc and band points also stayed below **0.001 mm**. The closest corresponding rim pair was **1.77 mm** apart. Every pair retained at least **1.72 mm** along the lower bone’s up axis. All tissue triangles exceeded **0.009 mm²**.
- Blender 5.3.1 triangle checks covered 20 bone meshes, 17 discs, seven ligament meshes and the skinned shell, including nonadjacent faces within each tissue. No unintended crossings appeared. Tissue vertices cleared the skin by at least **0.64 mm**. The lowest bone and tissue vertices cleared the floor by **32.5 mm** and **49.8 mm** respectively.
- Attachment seams allow the disc caps and first wall strips to meet their endplates, inner band surfaces to meet their own walls or tips, and sheet ends and first strips to meet their processes. The inner posterior band flares also meet the disc surface at T1–T2, T2–T3 and T8–T9. This sampled check excludes prop geometry and cannot guarantee clearance between samples or in other edits.

## Loading and playback cost

The surface fetched none of these chunks. Opening Spine loaded **164.46 kB** of gzipped JavaScript plus **116.64 kB** for the shared hip atlas on a cold visit. The first tissue layer added **3.06 kB** for both layers. Switching modes reused them. The bones use 19,715 vertices and 39,458 triangles. The discs add 8,840 vertices and 17,612 triangles. The ligaments add another 5,000 vertices and 9,972 triangles.

With Bones already open, the first local selection of Discs took **90.5–92.8 ms** at 1440 × 960 and **79.5–83.0 ms** at 390 × 844 with touch emulation. Timing ran from the layer input through two animation frames after the structure selector became available. Each clip started in a fresh headless Chromium 153 context at pixel ratio 1 on an M3 Pro with Metal.

After 18 warmup frames the surface (100 intervals per clip and layout) and the two tissue layers (one full loop each in View and Studio per clip and layout, 24 loops total) averaged **60 fps** with 95th percentile frame intervals of **16.7–16.8 ms**. These measurements reflect the 60 Hz desktop setup. Mobile hardware and network latency remain untested.
