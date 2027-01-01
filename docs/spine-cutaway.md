# Spine anatomy

How much of a forward bend comes from the pelvis? Open **All builds & tools → Spine anatomy → Barbell Romanian Deadlift**. From standing to the pause at **2 s**, the blue pelvis tips forward **60°**. The gold lower back and coral upper back each bend just **2°**. Choose **Discs → L5–S1**. The front and back gaps above the sacrum change by less than **0.2 mm** each. Now try **Cat-Cow**. The front gap opens by **1.7 mm** from Cat to Cow while the back closes by **2.1 mm**.

| Matched views | Front / back at L5–S1 in model mm |
| --- | --- |
| [Cat-Cow, five frames](spine-cat-cow.jpg) | Tabletop 8.6 / 13.5, Cat 7.8 / 14.6, tabletop, Cow 9.5 / 12.5, tabletop |
| [Wall-Reach Hip Hinge](#reach-the-wall) | Standing, halfway and at the wall all read 8.9 / 13.2 |
| [Prone Press-Up](#lift-the-chest) | Lying 8.9 / 13.2, both ends of the pause 10.2 / 11.6, lying |
| [Barbell Romanian Deadlift, four frames](spine-hinge.jpg) | Standing 8.9 / 13.2, both ends of the pause 8.8 / 13.4, standing |
| [Lumbar Roll-Up, before and after](spine-roll-up.jpg) | Setup 8.9 / 13.2, both ends of the hold 8.7 / 13.4 in the picture and [8.2 / 14.1 now](#does-the-roll-up-stay-curled), setup |

The [roll-up comparison](#does-the-roll-up-stay-curled) shows the revised curl. The overview below records the original v0.5.0 movements.

![Matched side views of Cat and Cow, the start and hold of Lumbar Roll-Up, and standing and lowered positions of Barbell Romanian Deadlift](spine-cutaway.jpg)

## Replay the comparison

Run `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. Each link pauses the surface. Choose **Spine anatomy** beside the figure in View or Studio. The camera follows the trunk and stays level with the room. In the press-up it stays at a fixed height above the floor. Use the barbell control to hide or show the weight.

| Movement | Replay times | Pelvis / lumbar / thoracic |
| --- | --- | --- |
| [Cat-Cow](../motions/cat-cow.json) | [Setup](http://localhost:4173/?motion=cat-cow&t=0), [1.5 s](http://localhost:4173/?motion=cat-cow&t=1.5), [2.8 s](http://localhost:4173/?motion=cat-cow&t=2.8), [4.2 s](http://localhost:4173/?motion=cat-cow&t=4.2), [5.6 s](http://localhost:4173/?motion=cat-cow&t=5.6) | Tabletop +90° / +4° / +4°. Cat +54° / +18° / +36°. Back through tabletop to Cow +105° / −10° / −22°, then tabletop again. |
| [Lumbar Roll-Up](../motions/lumbar-roll-up.json) | [Setup](http://localhost:4173/?motion=lumbar-roll-up&t=0), [1.4 s](http://localhost:4173/?motion=lumbar-roll-up&t=1.4), [2 s](http://localhost:4173/?motion=lumbar-roll-up&t=2), [3.8 s](http://localhost:4173/?motion=lumbar-roll-up&t=3.8) | Start and finish −90° / 0° / 0°. Hold −104° / +11° / +1°. |
| [Barbell Romanian Deadlift](../motions/barbell-romanian-deadlift.json) | [Setup](http://localhost:4173/?motion=barbell-romanian-deadlift&t=0), [2 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=2), [2.45 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=2.45), [4.2 s](http://localhost:4173/?motion=barbell-romanian-deadlift&t=4.2) | Start and finish +4° / 0° / 0°. Pause +64° / +2° / +2°. |
| [Wall-Reach Hip Hinge](../motions/wall-reach-hip-hinge.json) | [Setup](http://localhost:4173/?motion=wall-reach-hip-hinge&t=0&view=side_right), [1.25 s](http://localhost:4173/?motion=wall-reach-hip-hinge&t=1.25&view=side_right), [2.5 s](http://localhost:4173/?motion=wall-reach-hip-hinge&t=2.5&view=side_right), [3.5 s](http://localhost:4173/?motion=wall-reach-hip-hinge&t=3.5&view=side_right), [4.75 s](http://localhost:4173/?motion=wall-reach-hip-hinge&t=4.75&view=side_right), [6 s](http://localhost:4173/?motion=wall-reach-hip-hinge&t=6&view=side_right) | Pelvis 0°, +28°, +56°, +56°, +28°, 0°. Lumbar and thoracic stay at 0°. |
| [Prone Press-Up](../motions/prone-press-up.json) | [Setup](http://localhost:4173/?motion=prone-press-up&t=0&view=side_right), [1.1 s](http://localhost:4173/?motion=prone-press-up&t=1.1&view=side_right), [2.25 s](http://localhost:4173/?motion=prone-press-up&t=2.25&view=side_right), [3 s](http://localhost:4173/?motion=prone-press-up&t=3&view=side_right), [3.4 s](http://localhost:4173/?motion=prone-press-up&t=3.4&view=side_right), [5.25 s](http://localhost:4173/?motion=prone-press-up&t=5.25&view=side_right) | Pelvis +86° throughout. Lumbar 0°, −18°, −29°, −29°, −25°, 0°. Thoracic +2°, −11°, −19°, −19°, −16°, +2°. |

## Reach the wall

Open **Wall-Reach Hip Hinge**. In View, use **What if? → See gap** to see where the shorter reach stops. Choose **Close**, leave the wall visible and open **Spine anatomy → Bones** at **2.5 s**. The cutaway follows the source movement. Scrub back to standing, then forward to the tap.

Watch the blue pelvis in relation to the wall. It tips forward **56°**. Now watch the gold lower back in relation to the pelvis. The whole column leans forward with the pelvis, keeping its fitted curves. **Lumbar 0°** means the lower back has stayed at its starting angle relative to the pelvis.

Choose **Discs → L5–S1**. The blue disc turns with the sacrum. The matching front and back points stay **8.9 mm** and **13.2 mm** apart in this model. Try **Ligaments**, **Erector spinae** and **Multifidus** at the same instant. Use **Props** to hide the wall when looking from behind, and restore it for the side view.

![Wall reach from standing through halfway to the tap, the same three poses at L5–S1 and three soft tissue layers at 2.5 seconds](spine-wall-reach.jpg)

## Lift the chest

As the chest comes off the floor, does the pelvis lift, or does the curve come from the spine? Open **Prone Press-Up** and choose **Spine anatomy → Bones**. Scrub from **0 s** to the pause at **2.25 s**.

The view keeps its height above the floor, so any lift of the blue pelvis would show. The pelvis holds at **+86°**, facing the floor with the front of the hips resting down, and its height stays within about 1 mm. The gold lower back extends from **0°** to **−29°** and the coral upper back from **+2°** to **−19°**. The curve comes from the spine.

Choose **Discs → L5–S1**. The front gap opens from **8.9 mm** to **10.2 mm** as the back narrows from **13.2 mm** to **11.6 mm** in this model. **Erector spinae** and **Multifidus** look down on the back from above. **Ligaments → Anterior** looks up from below the floor to reach the front of the column.

![Prone press-up lying, partway and at the pause with the pelvis level, the same three poses at L5–S1 and three soft tissue layers at 2.25 seconds](spine-press-up.jpg)

The picture was taken before the [face-down setup](motion-audit/posture-options/README.md#prone-press-up) tipped the pelvis 4° so the hips rest.

## Follow a structure

Tap the blue hip bones, teal sacrum, gold lumbar spine or coral thoracic spine. Use **All structures** to reach a hidden part or clear selection. Tap a selected part again to clear it. Drag to orbit, scroll or pinch to zoom and choose **Recenter spine** for the starting angle. The region menu has one Spine entry. **×** restores the previous camera at the current moment. The cutaway uses Original and stays local to the viewer.

![Touch views isolating the pelvis, sacrum, lower back and upper back in Cat at 1.5 seconds](spine-structures.jpg)

**Discs.** Pick any blue disc from T1–T2 down to L5–S1. The camera follows that joint and keeps the neighboring bones visible. **Front** and **Back** measure straight-line distances between corresponding midline rim points on the two moving endplates. Compare the same edge at different moments. The fit is uneven even at rest. Values round to 0.1 mm and describe this model only. Neither reading gives minimum thickness, pressure or strain.

**Ligaments.** Choose **Anterior** to see the ivory anterior longitudinal ligament on the fronts of the bodies. Choose **Posterior** to look through the arches at the pink posterior longitudinal ligament inside the canal. Farther back, **Supraspinous** follows the tips of the processes in green. **Interspinous** zooms in on the violet sheets between the lumbar processes.

![Four isolated ligament views in Cat at 1.5 seconds](spine-ligaments.jpg)

## Compare the back muscles

Pause in [Cat](http://localhost:4173/?motion=cat-cow&t=1.5). Choose **Erector spinae** and trace a red column from the sacrum toward the shoulders. The shorter orange slip starts farther out on the hip. Switch to **Multifidus** at the same moment. The deep bundles run inward to the midline over just two or three levels. Scrub to [Cow](http://localhost:4173/?motion=cat-cow&t=4.2) to see the paths follow the changing curve.

Tap a muscle or choose its left or right entry to bring the bones at its ends into view. The pale tips mark the attachment sites. Try the outer slip from underneath in the [roll-up](http://localhost:4173/?motion=lumbar-roll-up&t=1.4), then a lower bundle during the [hinge](http://localhost:4173/?motion=barbell-romanian-deadlift&t=2). In the gallery the first two columns share a camera at each pose. The third shows a selected attachment in closer detail.

![Erector spinae, multifidus and an isolated path in Cat, Cow, the revised roll-up and the Romanian deadlift](spine-muscles.jpg)

These are [illustrative paths](../viewer/src/spine-muscles.ts) fitted to the [BodyParts3D bones](#source-and-fit). Color distinguishes structures. It conveys no measured activation, tension, force or pathology. The surface highlights remain the movement author's teaching choices.

- **Erector spinae.** Longissimus runs from the sacral tendon region to the T3 transverse process. The lateral iliocostalis example runs from the posterior iliac crest to L1. These simplify the common tendon and the many lumbar and thoracic attachments. The view omits spinalis, rib insertions and neck continuations. See [Gray's deep muscles of the back](https://anatomie.cosminpopa.ro/en/6-the-fasci-and-muscles-of-the-trunk-a-the-deep-muscles-of-the-back/) (1918, public domain) and the [lumbar and thoracic subdivisions in this spine model](https://www.frontiersin.org/journals/bioengineering-and-biotechnology/articles/10.3389/fbioe.2015.00111/full) (CC BY).
- **Multifidus.** The lower examples span sacrum to L4, L4 to L2 and L2 to T12. The upper examples span T12 to T9, T10 to T7, T8 to T5 and T6 to T3. They approximate paths from the sacrum, lumbar mammillary region or thoracic transverse processes to the sides of spinous processes. The separate bundles leave room to see both ends. Real bundles overlap and blend, as shown in [Soer et al.'s dissections and ultrasound study](https://link.springer.com/article/10.1186/s12891-022-05590-5) (2022, CC BY 4.0).

The geometry and fiber shading are original. The viewer projects both ends onto each side's bone triangles at rest. Those footprints move rigidly with their bones. Each intermediate cross-section blends the transforms of two neighboring levels along the path. Width, depth and the pale transitions are fitted for visibility on this figure. They do not reconstruct individual fibers or predict how tissue deforms under load.

## Does the roll-up stay curled?

At [1.4 s](http://localhost:4173/?motion=lumbar-roll-up&t=1.4&view=side_right) and [2 s](http://localhost:4173/?motion=lumbar-roll-up&t=2&view=side_right) the lower back flexes **11°** as the pelvis tips back **14°** and rises **41 mm**. The upper back stays close to its resting curve. Watch the back edge of L5–S1 open from 13.2 to **14.1 mm** as the front closes from 8.9 to **8.2 mm**. At [3.8 s](http://localhost:4173/?motion=lumbar-roll-up&t=3.8&view=side_right) both feet settle into the starting pose.

The rest of this section records the first repair, which stopped at 3° because the pelvis could not tip further. The [low back repair](motion-audit/low-back-curl/README.md#lumbar-roll-up) then widened the curl.

![Matched right views of the original and revised setup, hold, spine and L5–S1 at the hold](spine-roll-up.jpg)

The [v0.5.0 clip](https://github.com/dixmcmillan/anatomy-rig/blob/c7e8840e94f74f0bd8878f006a6d6432b0d52efe/motions/lumbar-roll-up.json) lifted the hips high but extended the lumbar spine. The [first Studio draft](spine-studio-hold.jpg) changed just the two regional angles at both hold keys, keeping total torso pitch by extending the thoracic spine 8°. With the same arm positions, +4° lumbar and 0° thoracic lifted the upper back about 34 mm. Bringing the shoulders and clavicles closer to their setup positions lets the back settle. At +4° / 0° the pelvic skin barely rose. +3° / 0° gives a clearer lift while retaining a small curl.

| Hold measurement | v0.5.0 | Studio draft | Revised |
| --- | ---: | ---: | ---: |
| Lumbar / thoracic | −8° / +4° | +4° / −8° | +3° / 0° |
| L5–S1 front / back (mm) | 9.4 / 12.6 | 8.6 / 13.5 | 8.7 / 13.4 |
| Pelvis pivot height (mm) | 185.4 | 136.2 | 127.1 |
| Pelvic skin (mm) | 77.0 | 26.4 | 16.5 |
| Feet, each (mm) | 302.0 | 252.9 | 281.3 |
| Mid / upper back (mm) | 4.2 / 0.7 | 3.7 / 0.7 | 2.5 / 2.5 |
| Head (mm) | 19.8 | 19.8 | 0.3 |
| Upper arm / forearm / hand (mm) | 0.0 / 11.0 / 1.3 | 0.0 / 11.0 / 1.3 | 0.0 / 10.7 / 0.2 |

Skin values are lowest vertices above the floor grouped by strongest bone weight. The revised neck angles seat the head throughout. The upper arms and hands support the pose while the forearms stay about 11 mm clear. The thighs flex to 82° and open from 6° to 11° each to clear the trunk. The surface highlights still identify the intended abdominal and oblique emphasis.

A local check at 60 Hz covered 229 baked poses including the loop seam. The three displayed angles followed the eased targets within 0.003°. The head stayed within 0.5 mm of the floor, mid and upper back within 3.2 mm, and the arm and hand contact patches slid at most 3.1 mm. Both feet rose and returned together without reversals. At both ends the soles were within 0.1 mm and heels within 0.9 mm. Blender found no crossings between leg and trunk triangles, excluding faces sharing a vertex across a mesh seam. This check excludes the pelvic fold itself. The [support checks](../scripts/audit/support-intent.test.mjs) and [baked and live angle checks](../viewer/test/viewer_framing.test.mjs) cover the revised motion.

## Read the angles

The [viewer](../viewer/src/spine.ts) reads world transforms times inverse bind matrices from the displayed skeleton. View uses the baked clip and Studio uses the [live solver](../viewer/src/solver.ts). Readings round to degrees. Small differences between frames are expected, such as +63.98° versus +64° for the pelvis at 2.45 s.

- **Pelvis** measures pitch from room upright. Forward is positive. Facing down reads +90° and lying on the back reads −90°. This includes the orientation of the whole body. Compare the change within each movement.
- **Lumbar** measures the upper lumbar control relative to the pelvis. **Thoracic** measures the upper thoracic control relative to the upper lumbar control. Positive means flexion, negative means extension. Zero retains the fitted curves.
- Each reading projects the reference up vector into the moving frame’s sagittal plane. With glTF up +Y and forward +Z, use `atan2(−referenceUp · movingForward, referenceUp · movingUp)`. Keeping both components preserves the direction past horizontal. A change of heading leaves the readings intact. Twisting and side bending can affect this projection. It loses meaning if the reference points directly sideways.

## What moves

The [rig](../schemas/rig-schema.json) has **two lumbar and three thoracic controls**. L4, L1, T9, T5 and T1 take their respective rotations from bind. The other vertebrae illustrate the turn within each group, using spherical interpolation biased toward the control at its base. The deep press-up shares each turn evenly within its group instead. The groups run L5–L4, L3–L1, T12–T9, T8–T5 and T4–T1. These are rigid shapes with shared pivots in the disc spaces. The sacrum moves with the pelvis. No level moves independently of the five controls.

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

Keep the optional chunks beside the viewer entry. After loading a pilot clip, use the exported `SpineView` and `SpineStructure` types. All layers accept `pelvis`, `sacrum`, `lumbar` and `thoracic`. Discs and Ligaments accept the interval IDs. Ligaments also accepts `anterior`, `posterior`, `supraspinous` and `interspinous`. Append `Left` or `Right` to `longissimus`, `iliocostalis`, `multifidusLower` or `multifidusUpper` for muscle selection.

```ts
await viewer.setSpineCutaway({});
await viewer.setSpineCutaway({ layer: "discs", focus: "L5-S1" });
const angles = viewer.getSpineAngles();
const gaps = viewer.getSpineDiscGaps(); // { front, back } in mm, null without a selected disc
await viewer.setSpineCutaway({ layer: "ligaments", focus: "posterior" });
await viewer.setSpineCutaway({ layer: "erectors", focus: "longissimusLeft" });
await viewer.setSpineCutaway({ layer: "multifidus", focus: "multifidusLowerRight" });
const part = viewer.pickSpineStructure(clientX, clientY);
viewer.frameSpine();
await viewer.setSpineCutaway(null);
```

Run `make viewer-test` after building the clips. The [tests](../viewer/test/viewer_framing.test.mjs) check readings, rigid transforms, joint centers, seating on both bones, attachment continuity, picking, camera restoration and rebinding in View and Studio.

For the wall reach, a local sweep sampled all **362 poses** at 30 fps including both endpoints in View and Studio. At the tap the surface came within **0.01 mm** of the front face of the wall. The illustrated spine and pelvis stayed at least **51 mm** clear. L5–S1 rim distances and sampled disc, ligament and muscle attachments varied by less than **0.001 mm** in their local frames. Blender triangle checks found no crossings with the skin or wall and no crossings between neighboring bones. These are model fit checks. They cannot establish pressure at the wall or loading in the spine.

Before the pelvis was tipped 4°, a local sweep of the press-up sampled **213 poses**. View used every 24 fps frame, points halfway between frames and the authored times. Studio used every third frame. The lowest bone stayed **68.7 mm** above the floor and the lowest tissue **92.9 mm**.

The usual bias pushed the L3 and L4 spinous processes up to **1.9 mm** into each other at the pause. Sharing the turn evenly clears every neighboring pair of bones. Three small contacts remain near the pause.

- The back of the sacrum passes the skin by up to **1.1 mm**.
- The interspinous sheet between L3 and L4 grazes the edge of L3.
- The long erector column crosses the lowest multifidus bundle on each side. The viewer never shows those two layers together.

A local sweep of the other three clips including the revised roll-up covered **826 poses** in View and Studio at 30 Hz plus authored times. All 864 muscle footprint vertices stayed within **0.001 mm** of their initial positions relative to the attached bone. The lowest muscle vertex cleared the floor by **28.9 mm**. The closest vertex to the skin was **1.81 mm** away.

Blender 5.3.1 found no unintended muscle triangle crossings against the other muscles, 20 bones, 17 discs, seven ligament meshes or skinned shell. The test allows the cap and first strip at either end to meet their own attachment bone. It skips faces sharing a vertex within a muscle and excludes props. Clearance between samples and in arbitrary Studio edits remains unverified.

A separate local sweep for v0.5.0 sampled every 30 fps frame plus authored times, including both ends. The **941 poses** included 826 across the three pilots in both modes and 115 for the Studio alternative.

- All sampled cap vertices were within **0.001 mm** of the matching endplate triangles. Drift of rigid attachment points in their local frames and separation at the shared disc and band points also stayed below **0.001 mm**. The closest corresponding rim pair was **1.77 mm** apart. Every pair retained at least **1.72 mm** along the lower bone’s up axis. All tissue triangles exceeded **0.009 mm²**.
- Blender 5.3.1 triangle checks covered 20 bone meshes, 17 discs, seven ligament meshes and the skinned shell, including nonadjacent faces within each tissue. No unintended crossings appeared. Tissue vertices cleared the skin by at least **0.64 mm**. The lowest bone and tissue vertices cleared the floor by **32.5 mm** and **49.8 mm** respectively.
- Attachment seams allow the disc caps and first wall strips to meet their endplates, inner band surfaces to meet their own walls or tips, and sheet ends and first strips to meet their processes. The inner posterior band flares also meet the disc surface at T1–T2, T2–T3 and T8–T9. This sampled check excludes prop geometry and cannot guarantee clearance between samples or in other edits.

## Loading and playback cost

The surface fetched none of these chunks. Opening Spine loaded **165.10 kB** of gzipped JavaScript plus **116.64 kB** for the shared hip atlas on a cold visit. Discs and Ligaments share another **3.06 kB**. The first muscle selection adds **2.43 kB** for both muscle layers. Each builds its own geometry on first use. Switching layers reuses the geometry and updates only the visible paths.

| Layer | Vertices | Triangles |
| --- | ---: | ---: |
| Bones | 19,715 | 39,458 |
| Discs | 8,840 | 17,612 |
| Ligaments | 5,000 | 9,972 |
| Erector spinae | 5,856 | 11,696 |
| Multifidus | 6,384 | 12,712 |

### Wall-Reach Hip Hinge

| Viewport | First Bones with hip atlas | First Discs | First Erector spinae | Full loops | Mean fps | 95th percentile frame interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 × 960 | 114.9 ms | 89.3 ms | 72.7 ms | 12 | 60 | 16.7–16.8 ms |
| 390 × 844 with touch | 99.7 ms | 91.9 ms | 60.5 ms | 12 | 60 | 16.7–16.8 ms |

Each viewport started in a fresh headless Chromium 153 context on an M3 Pro with Metal at pixel ratio 1. The local production build used a nine-clip library. First reveal runs from input to the frame after the structure selector became available. After 18 warmup frames, each run crossed one loop boundary at normal speed. View and Studio each covered the surface and all five layers. These are 60 Hz desktop measurements with phone emulation. Physical phone and network costs remain unmeasured.

### Original three movements

With Bones open, the first local selection of Erector spinae took **90.5–139.6 ms** at 1440 × 960 and **62.7–105.8 ms** at 390 × 844 with touch emulation. Switching to Multifidus took **78.6–94.7 ms** and **80.0–98.1 ms** respectively. Timing ran from the layer input through two animation frames after the structure selector became available. Each clip started in a fresh headless Chromium 153 context at pixel ratio 1 on an M3 Pro with Metal.

After 18 warmup frames, the surface and both muscle layers each averaged **60 fps** with 95th percentile frame intervals of **16.7–16.8 ms**. Playwright measured a full loop per clip, layer, layout and mode (View and Studio), **36 loops** in all. It also checked backward seeks, selection, recentering, switching back to L5–S1 and the posterior ligament, and leaving the cutaway at the same time. These measurements reflect the local 60 Hz desktop setup. Mobile hardware and network latency remain untested.

In the [v0.5.0 measurements](https://github.com/dixmcmillan/anatomy-rig/blob/c7e8840e94f74f0bd8878f006a6d6432b0d52efe/docs/spine-cutaway.md#loading-and-playback-cost), Discs and Ligaments also averaged 60 fps over 24 loops.
