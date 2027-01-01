# Roman chair fit and equipment priorities

**Superseded.** This describes the first connected chair. The [open-front chair with a footplate](apparatus-options.md#the-chair-as-built) replaced it.

The [side bend](../../motions/incline-roman-chair-side-bend.json) already had close support. The gap was in the picture. The thigh rested on a wedge stacked on a bench, with a freestanding bar beyond the feet. Two rails now join the pad upright to the restraint posts, leaving floor space between them for the right foot.

The existing `roman_chair` equipment entry and aligned bench, thigh pad and bar select the [connected rendering](../../viewer/src/roman-chair.ts). A 52 mm cushion follows the 35° deck. Two padded sleeves keep their original diameters on a thinner axle. The frame, pad and restraint retain the three visibility IDs and the same support guides. Studio still edits the underlying parts. Removing a part or changing the expected orientation restores the ordinary shapes. No new solver target, apparatus type or motion data is needed.

## Matched playback

Each row uses the [same camera](http://localhost:5173/?motion=incline-roman-chair-side-bend&t=0&view=0_0.798528_2.498786_0_0.72_0). Read across for the [original setup](core-support-repairs.md#thigh-pad-restraint-and-bench), connected chair and hidden props. Read down for setup, both ends of the hold and the return. At phone width the near post partly covers the far foot. Hiding props exposes the staggered feet without moving the camera.

![Desktop viewer at 1280 by 800, cropped to the movement](roman-chair-desktop.jpg)

![Phone viewport at 390 by 844, cropped to the movement](roman-chair-phone.jpg)

## Measured gaps

The [core support audit](../../scripts/audit/core-support.test.mjs) sampled the compiled clip at 60 Hz for 3.8 s, including both endpoints, all keys and each half frame. The following distances in mm stayed constant to the precision shown across all 229 poses. The posts are ordered by their local X sign on the transverse bar.

| Skin vertices to finite surface | Original | Connected |
| --- | ---: | ---: |
| Right thigh to pad top | 0.72 | 0.72 |
| Left shin to nearest sleeve | 2.02 | 2.02 |
| Right shin to transverse restraint | 187.55 | 187.55 |
| Left shin to negative / positive post | 243.63 / 129.82 | 243.63 / 129.82 |
| Right shin to negative / positive post | 268.02 / 171.26 | 268.02 / 171.26 |
| Right thigh and both shins to bench or frame | 36.76 | 51.18 |
| Lowest right foot vertex to floor, absolute | <0.001 | <0.001 |

A separate Studio draft run on the same grid reproduced the thigh, sleeve and floor gaps to the precision shown. No sampled skin triangle intersected any of the 11 connected solids (four frame tubes, backing, cushion, axle, two sleeves and two posts). The original 15 solids also cleared the compiled skin.

**Coverage limits.** The general scan found no flags and recorded right foot contact from 0 to 3.8 s. It marked all three phases unclear because the clip has no explicit support pins. It checks boxes but lists `solid:bar` as untested. This pilot clips skin triangles against the actual convex meshes, including cylinder end caps. Positive gaps use skin vertices and can overestimate edge or face clearance. Sampling can miss a crossing between observations. The checks cover this figure and setup only. They do not model cushion compression, force, stability, arbitrary Studio edits or full equipment self-collision.

To repeat the contact and guide checks with compiled assets, run `node --test --test-name-pattern="Roman chair|chair marks" scripts/audit/core-support.test.mjs viewer/test/viewer_framing.test.mjs` after building the assets and viewer library. The table also uses temporary distance logging on the same samples. The committed tests check tolerances and frame connections.

## What to build next

**Superseded** by the [later ranking](apparatus-options.md#which-apparatus-next), which settles the two earlier orders.

Ranked by the exercises that gain a distinct setup or movement, with preference for parts that can be reused. Counts are from the 638 source motions on `fa8eaba`. They describe the starting inventory.

1. **Adjustable bench.** The [20° barbell press trial](incline-bench.md) covers one locked setting. Next test a second angle, then chest-supported rows and seated presses. A backrest pivots about the seat hinge during setup and locks for the rep. The feet of the frame and seat stay fixed while the hands move the bar. Of 121 clips using a bench, many just need a seat. Keep those flat. Defer a shared hinge until the seat seam, shoulder support and bar clearance work at two angles.
2. **Cable and pulley.** Adapt the [split-stance lateral band row](../../motions/split-stance-lateral-band-row.json) for a cable row, then try a high pulldown and an anti-rotation press. The tower and selected pulley height stay fixed. The handle follows the hand and the stack rises as the free span lengthens. Reuse the pole and hand attachment for placement. A stretching band cannot show fixed cable length or stack travel. Test slack and seeking around reversals before adding multiple pulleys.
3. **Wedges and bolsters.** Compare a stationary bolster with the block in [short arc knee extension](../../motions/short-arc-knee-extension.json). Keep the support fixed to the floor under the knee as the shin rotates and heel lifts. Try the same contour under the knees for supine work. The [slant board squat](../../motions/slant-board-squat.json) already has a heel wedge. Try the existing roller without travel and check the knee crease before introducing another shape.
4. **Rack with adjustable safeties.** Start with a pin squat based on the [barbell front squat](../../motions/barbell-front-squat.json), then a pin press. Floor-mounted uprights hold two rails at a selected height. The bar descends onto both rails and lifts away. Existing bars can mark heights for a static trial. Defer the rack until a clip needs simultaneous rail contact or an unrack and a transition between supported and hand-driven bar motion.

Walking aids stay with [#141](https://github.com/dixmcmillan/anatomy-rig/issues/141). See the [equipment trials](r6-equipment.md) for the distinction between fixed supports, moving anchors and pivots.
