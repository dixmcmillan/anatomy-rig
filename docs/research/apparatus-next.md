# Four open apparatus candidates: looks and scope

**Build the bolster first, then the adjustable bench, then the cable. Leave the hip pad out.** The bolster and the 30° press work with parts every published viewer already knows.

This is an options study for [#395](https://github.com/dixmcmillan/anatomy-rig/issues/395). Parts built since then are marked in their sections. The equipment on the sheets is mock geometry drawn by [throwaway scripts](#repeat-the-study).

## Picks to make

| Candidate | Options | Recommended | Why |
| --- | --- | --- | --- |
| [Adjustable bench](#1-adjustable-bench) | A existing parts, B hinged back, C hinged back with tilted seat | **B**, drawn from the existing parts | It looks adjustable, fits as closely as A and needs no new type |
| [Cable and pulley](#2-cable-and-pulley) | A slim column, B two-post station, C wall unit | **A** | The moving stack is easy to see and the tower covers least of the scene |
| [Bolster](#3-wedges-and-bolsters) | A round, B half round, C knee wedge | **A** | It supports the leg in the hold, where today's block is 34 mm away |
| [Heel wedge](#heel-wedge) | Today's board, A one wedge per foot, B heel only | **Keep the board** | No clip uses a block as a heel wedge |
| [Head support](#head-support) | Today's blocks, or a towel and a pillow | **Towel yes, pillow no** | 13 clips use a block named as a towel |
| [Roman chair hip pad](#4-roman-chair-hip-pad) | A none, B separate pad, C one longer pad | **A** | The pelvis does not move and the thigh pad already holds the leg |

Distances are in millimetres from skin to the nearest equipment surface. A negative number means the skin is inside the part. "Skin crossing" counts sampled frames where skin cuts a part.

## 1. Adjustable bench

### What sits or lies on a bench today

103 clips rest the back, hips or thighs on a bench, slant board or box. [The full list](apparatus-next/bench-clips.csv) gives the trunk angle for each one. Angles are above horizontal, so 0° is lying flat and 90° is upright.

| Group | Clips | Trunk angle |
| --- | ---: | --- |
| Lying on the back | 7 | About 0° |
| Incline barbell press | 1 | 18°, on a 20° back |
| Hip thrust, upper back on the bench edge | 1 | 0° to 34° as the hips move |
| Roman chair side bend | 1 | 25° to 42°, on its thigh pad |
| Sitting upright with no backrest | 81 | 82° to 89° |
| Sitting with a lean, or moving to or from sitting | 12 | 9° to 89° |

The seven lying clips are `barbell-bench-press`, `dumbbell-bench-press`, `bench-fly-stretch-rotations`, `bench-passive-external-rotation`, `bench-bridge-march`, `elevated-bridge-march` and `single-hip-step-bridge`. The list leaves out clips that only put hands, feet or heels on a bench.

![The flat press, the shipped 20 degree incline and a draft 30 degree incline at both ends of the press](apparatus-next/bench-now.jpg)

**No current clip needs a different angle.** The flat ones are meant to be flat, and the seated ones work on a plain seat. The gain is in clips that are missing:

- **Incline dumbbell press at 30°.** Start here. The draft on these sheets is the flat dumbbell press with the trunk raised 30°.
- **Chest-supported row at 30° to 45°.** Based on `dumbbell-bent-over-row`.
- **Incline curl at 45°.** Based on `dumbbell-hammer-curl`.
- **Incline Y and T raises at 30°.** Based on `prone-y-raise` and `prone-t-raise`.
- **Seated supported shoulder press at 75° or more.** Blocked by today's 45° limit.

### Options

![Four columns: no bench, existing parts with a fixed post, a hinged back on a strut, and a hinged back with a tilted seat. Side and angled views at three points in the press](apparatus-next/bench-options.jpg)

Each cell reads start / bottom of the press / return.

| | A. Existing parts | **B. Hinged back** | C. Tilted seat |
| --- | ---: | ---: | ---: |
| Upper back to pad | 4.3 / 1.6 / 4.3 | **4.1 / 1.4 / 4.1** | 4.1 / 1.4 / 4.1 |
| Hips to seat | 1.0 / 1.1 / 1.0 | **1.0 / 1.1 / 1.0** | 0.9 / 1.0 / 0.9 |
| Head to pad | 1.1 / 1.1 / 1.1 | **1.0 / 0.9 / 1.0** | 1.0 / 0.9 / 1.0 |
| Arms to bench | 66 / 33 / 66 | **66 / 33 / 66** | 66 / 33 / 66 |
| Feet to bench | 137 / 137 / 137 | **125 / 125 / 125** | 113 / 113 / 113 |
| Skin crossing | none | **none** | none |

- **A** is the shipped incline bench with `slope_deg` set to 30. It works now, but reads as a bench welded at one angle.
- **B** adds a hinge pin, a strut and a row of stops under the same two pads.
- **C** tips the seat up 10° so the hips do not slide. The level-seat pose does not fit it. The mock uses a second draft with the knees lifted 10°, which also lowers the body about 75 mm.

**Recommendation: B.** The body contact matches A, and the frame shows that the angle is a setting. C needs its own leg pose for every clip and a seat part that can slope.

![The hinged bench alone at 0, 20, 30, 45 and 75 degrees](apparatus-next/bench-range.jpg)

### Are the existing parts enough?

**Yes, up to 45°.** The `seat` bench and `backrest` slant board already join into one bench at any angle the schema allows. A hinge that moves during a rep is not needed, because a backrest is locked before the set.

| Part of the repo | For B up to 45° | For an upright back |
| --- | --- | --- |
| Motion schema and `validate.py` | No change | Raise the 45° slope limit |
| Manifest registry | No change | Raise the same limit |
| Studio | No change. It edits the two parts today | Raise the limit in two places |
| Compiled viewer | Redraw the frame in `incline-bench.ts` | Check the steeper strut |
| Embedded package | New package to show the new frame. Older ones draw today's look | New package first. Older ones reject the whole manifest |

Redrawing the frame also changes how the shipped 20° press looks, so that clip needs a fresh clearance check against its rack.

### The hinged look, built

The viewer now draws option B from the same `seat` and `backrest` parts. Three versions were compared with the old drawing.

[![The welded bench and three hinged versions at 20, 30 and 45 degrees, from the side, three-quarter and front](apparatus-next/bench-looks.jpg)](apparatus-next/bench-looks.jpg)

| | **B. Hinge, long strut** | B2. Seat post, high strut, thin pads | B3. High rail, short strut |
| --- | --- | --- | --- |
| Hinge and strut | **One sloping post to the hinge. The strut meets the middle of the back** | Two upright posts. The strut meets the back two thirds up | The strut stands on a rail under the seat |
| Pads | **55 mm, as before** | 45 mm | 55 mm |
| From the side | **One clear triangle that changes with the angle** | The strut looks like a third post at 45° | Closest to the old bench |
| From three-quarter | **Strut and stops show behind the hips** | The same, with more posts behind the calves | The thigh and seat hide most of the strut |

**Applied: B.** The front foot and both pads stay where they were. The rear foot moves back to stand under the raised end. The sheet hides the rack and barbell in the 20° clip.

Only two clips use this bench, at 20° and 30°. The 45° column is a throwaway draft, not a library clip. Distances in mm at every key, frame and half frame, before → after where they differ:

| | `incline-barbell-bench-press`, 20° | `incline-dumbbell-bench-press`, 30° | Draft, 45° | Largest change |
| --- | ---: | ---: | ---: | ---: |
| Samples | 290 | 205 | 205 | |
| Hips to seat pad | 0.7 to 0.8 | 1.0 to 1.1 | 5.1 to 5.2 | 0.0 |
| Upper back to back pad | 0.3 to 3.6 | 1.6 to 4.3 | 1.7 to 5.0 | 0.0 |
| Head to back pad | 0.9 | 1.1 to 1.2 | 0.9 to 1.0 | 0.0 |
| Hands to bench | 205.5 to 527.8 | 310.4 to 510.4 | 313.5 to 461.4 | 0.0 |
| Forearms and elbows to bench | 17.7 to 195.7 | 76.6 to 198.9 | 93.7 to 197.5 | 0.0 |
| Calves to bench | 57.4 | 68.2 | 68.2 | 0.0 |
| Heels and feet to bench | 125.3 | 137.3 | 137.3 | 0.0 |
| Any skin to the frame under the pads | 55.3 to 55.9 → 55.3 to 55.8 | 56.1 to 56.2 → 56.0 to 56.1 | 55.9 to 56.0 | 0.2 |
| Held weight to bench | 212.0 to 574.7 | 287.5 to 525.2 | 274.1 to 449.2 | 0.0 |
| Samples with skin crossing | 0 → 0 | 0 → 0 | 0 → 0 | |

The last distance is to the frame, hinge, strut and backing together. It is the one row that moves, because the backing under the pads is now 16 mm thick instead of 24. `node docs/research/apparatus-next/bench-contact.mjs` repeats the table.

- **Hiding.** "Seat and frame" holds the hinge and stops. "Backrest" holds the strut.
- **Older viewers** keep drawing the welded post. No motion file, schema or manifest field changed.
- **Rerunning the study.** Column A in `bench-options` and the two incline tiles in `bench-now` now draw the hinged look. Use the `bench-welded` mock for the old one.

## 2. Cable and pulley

**Reference movement: [`half-kneeling-anti-rotation-row`](../../motions/half-kneeling-anti-rotation-row.json), as a new cable clip.** The band version stays. This replaces the earlier suggestion of `split-stance-lateral-band-row`, because its hand hardly moves relative to the anchor:

| Band clip | Change in distance from hand to anchor |
| --- | ---: |
| `standing-single-arm-anti-rotation-press` | 32 |
| `split-stance-lateral-band-row` | 94 |
| `standing-band-external-rotation` | 206 |
| **`half-kneeling-anti-rotation-row`** | **251** |
| `split-stance-horizontal-band-row` | 388 |
| `band-shoulder-extension` | 603 |

A weight stack that rises 94 mm barely reads on a phone. The half-kneeling row raises it about 250 mm, pulls in one clear line, and keeps the feet and trunk still. The two with more travel are poorer starters: one also turns the trunk, and the other sweeps the arm down in a wide arc.

### What moves and what stays

- **Anchored:** the tower on the floor, and the pulley at a height set before the rep.
- **Moves:** the handle follows the hand, the cable runs from the handle to the pulley, and the stack rises by exactly the length drawn out.
- **Through the rep:** the hand drives everything. At any time, stack height is the current hand-to-pulley distance minus the shortest distance in the clip. It depends only on the pose at that moment, so scrubbing backwards stays correct.

**Closest code to reuse:**

1. The **suspension strap** update in `viewer.ts` already draws a handle in the hand and a line to a fixed point. This is the nearest match.
2. The **resistance band** tied to a `pole` supplies the anchor position and the hand attachment in the motion file.
3. The **sled** already samples a whole clip on load. The shortest distance needs the same step.

### Options

![Five columns: no equipment, today's band and pole, a slim column, a two-post station and a wall unit. Side and angled views at three points in the row](apparatus-next/cable-options.jpg)

Each cell reads start / elbow back / end of the hold.

| | **A. Slim column** | B. Two-post station | C. Wall unit |
| --- | ---: | ---: | ---: |
| Hand to pulley | **626 / 879 / 879** | 626 / 879 / 879 | 626 / 879 / 879 |
| Stack rise | **0 / 254 / 254** | 0 / 254 / 254 | no visible stack |
| Cable to body, except the holding hand | **233 / 228 / 228** | 233 / 228 / 228 | 233 / 228 / 228 |
| Tower to body | **628 / 671 / 671** | 476 / 476 / 476 | 628 / 709 / 709 |
| Skin crossing, except the holding hand | **none** | none | none |
| Handle in the closed hand | **does not fit** | does not fit | does not fit |

**The band grip is too tight for a handle.** It leaves room for a bar of about 5 mm radius, and the mock handle is 14 mm. The handle on the sheet therefore cuts into the fingers by 13 to 14 mm. The fist in `single-arm-dumbbell-row` leaves 15 mm, so the cable clip should use those finger angles.

**Recommendation: A.** It shows the weight moving, which is what separates a cable from a band, and it takes the least space beside the figure. B looks most like a full gym station, but it is taller, sits closer to the front foot and pushes the camera back. C is the least work, but hides the moving weight and its wall blocks part of the angled view.

### What would have to change

| Part of the repo | Change |
| --- | --- |
| Motion schema and registry | None if `equipment` carries the word `cable` beside a `pole` and a hand-held `resistance_band`. This is how `roman_chair` is marked |
| Studio | Draw the cable while those parts are aligned, and fall back to the band when they are not |
| Compiled viewer | Tower, pulley, handle, line, moving stack, and one show and hide control |
| Embedded package | A release to see the cable. Older packages should draw a band and pole |

The current registry accepts a manifest marked this way. **Confirm it in the published packages before relying on it.** A separate `cable` type would be cleaner to author, but older viewers would reject the whole manifest.

## 3. Wedges and bolsters

### Every stand-in

39 supports in 38 clips stand in for a towel, pillow, pad or bolster. `side-lying-open-book` has two.

![A still of every stand-in, grouped by what it replaces](apparatus-next/stand-ins.jpg)

| Stands in for | Part today | Clips | Worth changing? |
| --- | --- | ---: | --- |
| Bolster under the knee, calf or thigh | Block in 4, roller in 1 | 5 | `short-arc-knee-extension` first |
| Knee pad | Thin box in 3, thin block in 1 | 4 | No. They already read as pads |
| Folded band or towel under the toe | Tiny block | 1 | No. The text offers a block first |
| Folded towel under the forehead | Block 30 mm thick | 13 | Yes, drawing only |
| Pillow under the head | Two blocks in 15, one in 1 | 16 | No. Where the text names a support, it says "two stacked blocks or a firm pillow" |

**No block stands in for a heel wedge.** `slant-board-squat` already uses a real wedge under the whole foot. `barbell-front-squat` mentions raising the heels on small plates, but its figure stands flat.

Blocks that a clip truly calls for, such as a block squeezed between the knees or a step under the foot, are not counted.

### Bolster

![Five columns: no support, today's block, a round bolster, a half-round bolster and a knee wedge, from the side and at an angle](apparatus-next/bolster-options.jpg)

Each cell reads start / hold / lowered again.

| | Block today | **A. Round, 146 across** | B. Half round, 143 high | C. Knee wedge, 138 high |
| --- | ---: | ---: | ---: | ---: |
| Right leg to support | 3.1 / 34.5 / 3.1 | **4.9 / 2.0 / 4.9** | 4.9 / 3.0 / 4.9 | 13.0 / 6.0 / 13.0 |
| Length of leg within 6 mm in the hold | 0 | **40** | 38 | 0 |
| Frames with skin crossing | 4 of 73 | **none** | none | none |

**Today's block is in the wrong place.** It sits under the top of the calf, so the leg rises 34 mm off it in the hold. The thigh is then held up by nothing. All three options sit under the knee crease.

**Recommendation: A.** It stays close to the leg for the whole rep and is an existing `foam_roller` with no travel, so no viewer has to change. B is nearly as close and could not roll away, but needs a new shape. C has to be lower to clear the skin as the knee bends, so it never gives close support.

The clip text says "a low block" and would change to "a bolster". The other four clips each need their own fit.

### Heel wedge

![Four columns: no wedge, today's board, one wedge per foot and a heel-only wedge, at the top, middle and bottom of the squat](apparatus-next/heel-wedge-options.jpg)

The feet do not move, so each gap is the same at the start, middle and end.

| | Board today | A. One wedge per foot | B. Heel only |
| --- | ---: | ---: | ---: |
| Heel to wedge | −1.8 | 1.1 | 1.1 |
| Midfoot to wedge | −1.9 | 0.0 | 26.5 |
| Ball of foot and toes to wedge | −1.8 | 0.8 | 78.7 |
| Skin crossing | every frame, under 2 mm deep | none | none |

**Recommendation: keep the board.** A can already be made from two `slant_board` parts if a clip ever needs separate feet. B leaves the front of the foot in the air, so it needs a new pose with the toes on the floor. Save it for a heel-raised goblet squat, if that clip is wanted.

### Head support

![Two rows, face down and lying on the side: no support, today's blocks, and a folded towel or pillow](apparatus-next/head-support-options.jpg)

The head is still at the three times measured in `prone-y-raise` and `side-lying-clamshell`.

| | Block today | Towel or pillow |
| --- | ---: | ---: |
| Forehead to support, face down | −2.1 | −0.5 |
| Head to support, on the side | −0.6 | 0.5 |

**Recommendation: draw the towel, keep the blocks.** All 13 clips already name that block `head_towel`, so the viewer can draw it as cloth with no motion change. Older viewers keep drawing the block.

The towel is now built. See [the looks compared and the contact check](../motion-audit/face-down-setup/README.md#the-drawn-towel).

## 4. Roman chair hip pad

One clip uses the open-front chair, `incline-roman-chair-side-bend`.

![Four columns: no chair, today's chair, a separate hip pad and one longer pad. Front and angled views at setup, in the hold and on the return](apparatus-next/hip-pad-options.jpg)

Each cell reads setup / hold / end of the rep.

| | **A. No hip pad** | B. Separate hip pad | C. One longer pad |
| --- | ---: | ---: | ---: |
| Thigh or hip to the pad shown | **0.5 / 0.5 / 0.5** | 1.9 / 2.2 / 1.9 | 0.5 / 0.5 / 0.5 |
| Length of leg and hip within 6 mm of that pad | **128 / 128 / 128** | 113 / 109 / 113, plus 128 on the thigh pad | 163 / 163 / 163 |
| Waist and ribs to that pad | **141 / 143 / 141** | 29 / 23 / 29 | 73 / 67 / 73 |
| Skin crossing | **none** | none | none |

**Recommendation: A, no hip pad.** The top of the thigh pad ends about 90 mm below the hip joint. The bend happens above that, in the waist, while the pelvis and legs stay still. A hip pad would support something that does not move, and B fills the space the waist bends toward.

If the chair should look more like a full gym bench, choose C. It adds 35 mm of contact and keeps one clean shape. Revisit the question if a back extension is added, since that movement folds at the hip and the pad position would matter.

## Build order

| Order | Build | Size | In a viewer release |
| ---: | --- | --- | --- |
| 1 | Round bolster in `short-arc-knee-extension` | Small | Nothing. New assets only, and older viewers draw a roller |
| 2 | Incline dumbbell press at 30° with the existing parts | Small | Nothing. New assets only |
| 3 | Hinged look for the bench, and the towel look | Small | A drawing change. No schema change, so assets and package can ship in either order |
| 4 | Cable column with the half-kneeling row | Large | New drawing and stack motion. Ship the package first so hosts show a cable, not a band |
| 5 | Upright back for a shoulder press | Medium | A higher slope limit. The package **must** reach hosts before the assets |
| Not planned | Hip pad, heel-only wedge, pillow | None | None |

The chest-supported row, incline curl and incline raises can follow step 2 one at a time. Each is a small motion-only change, but needs its own fit to the pad.

## Limits

- **The 30° press is a draft, not a finished clip.** A coach has not reviewed the arm path, and its two dumbbells were not checked against the bench or each other.
- Bench, cable, heel wedge and chair gaps were checked at every exported frame, and the bolster and head supports at every second frame. A crossing between those times could be missed.
- Gaps use skin points, so the true gap to a skin face can be slightly smaller. Padding does not compress, and no forces are modelled.
- The list of bench clips checks the skin at every key and each quarter of the clip, and counts contact within 10 mm.
- The mocks were not run in Studio, on a phone, at playback speed or on other figure builds. The pilot for each pick still needs that.
- Older packages were not loaded for this study. What they accept comes from the [earlier test](apparatus-options.md#what-older-viewers-do) of 0.3.0, 0.7.0 and 0.8.0. The `cable` marker and the unmoving roller were checked only against the current registry.

## Repeat the study

The scripts sit [beside the sheets](apparatus-next/) and are not part of the viewer. After `make build` and `npm --prefix viewer run build:lib`, run from the repository root:

```sh
node docs/research/apparatus-next/draft-clip.mjs
blender --background --python-exit-code 1 --python scripts/compile_motion.py -- \
  --rig dist/base-figure.blend --schema schemas/rig-schema.json \
  --motions-dir dist/mock/source --out-dir dist/mock/motions
node docs/research/apparatus-next/measure.mjs      # writes measurements.json
node docs/research/apparatus-next/bench-clips.mjs  # writes bench-clips.csv
node docs/research/apparatus-next/sheets.mjs       # or name one, such as bench-options
```

[measurements.json](apparatus-next/measurements.json) also holds the smallest and largest value over each rep.
