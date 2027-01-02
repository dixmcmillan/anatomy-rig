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

**Picked since:** the wall unit (C) for the cable, an upright back for the hinged bench, no hip pad, and today's slant board as the heel wedge. The first two are built: see [the wall unit](#the-wall-unit-built) and [the upright back](#the-upright-back-built). The other two need nothing.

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

### The upright back, built

The same `seat` and `backrest` parts now take a back of up to 85°. Nothing new is authored: the `slope_deg` limit rose from 45 to 85 in the motion schema, `validate.py`, the manifest registry and Studio. The limit stops short of 90 because the part is described by its footprint, which shrinks to nothing when the pad stands straight up.

Reference clip: [`seated-dumbbell-shoulder-press`](../../motions/seated-dumbbell-shoulder-press.json), with the back at 80°. It stayed out of the library behind the `prototype` tag until a coach approved the pose, and is now listed.

[![The seated press at the bottom, middle and top, with the bench hidden and shown, from the side, three-quarter, front and behind](apparatus-next/upright-built.jpg)](apparatus-next/upright-built.jpg)

- **Anchored:** the whole bench. The back is set before the set and locked by the strut. Nothing on it moves during a rep.
- **Moves:** only the figure and the two dumbbells, which follow the hands as before.
- **The drawing past 45°.** The strut used to stand almost upright under a steep back. Its foot now stays at least 120 mm behind the point where it meets the back, and the base rail runs out to reach it. The 20° and 30° benches are drawn exactly as before. No shipped clip uses 45° or more.
- **The pose.** The pelvis sits back 11.5° so the lower and upper back meet the pad, and the chest lifts 2.5° at the top. The head stays off the pad and looks ahead, as it does when pressing on a real upright bench.

Distances in mm at every key, frame and half frame (205 samples), with the values at the bottom, the middle and the top of the press:

| | Least to most | Bottom, 0 s | Middle, 0.8 s | Top, 1.6 s |
| --- | ---: | ---: | ---: | ---: |
| Hips to the seat pad | 1.0 | 1.0 | 1.0 | 1.0 |
| Lower back to the back pad | 1.5 | 1.5 | 1.5 | 1.5 |
| Left upper back to the back pad | 1.7 to 4.5 | 1.7 | 3.3 | 4.5 |
| Right upper back to the back pad | 1.7 to 4.5 | 1.7 | 3.3 | 4.5 |
| Head to the back pad | 25.4 to 42.8 | 42.8 | 34.1 | 25.4 |
| Arms and hands to the bench | 59.3 to 77.5 | 72.6 | 72.7 | 60.1 |
| Calves to the bench | 120.8 | 120.8 | 120.8 | 120.8 |
| Left sole to the floor | 0.0 | 0.0 | 0.0 | 0.0 |
| Right sole to the floor | 0.0 | 0.0 | 0.0 | 0.0 |
| Weight heads to the head, trunk and upper arms | 140.5 to 195.8 | 140.5 | 181.0 | 193.2 |
| Gap between the two weights | 89.7 to 430.8 | 398.4 | 416.9 | 89.7 |
| Wrist off the line above the elbow, left | 0.1 to 2.8 | 0.2 | 0.4 | 0.3 |
| Wrist off the line above the elbow, right | 0.1 to 2.8 | 0.2 | 0.4 | 0.3 |
| Left wrist above the shoulder | 162.9 to 470.2 | 162.9 | 316.8 | 470.2 |
| Skin crossing the bench or a weight head (0 is none) | 0.0 | 0.0 | 0.0 | 0.0 |
| Balance point outside the feet and bench (0 is inside) | 0.0 | 0.0 | 0.0 | 0.0 |

`node docs/research/apparatus-next/built-contact.mjs` repeats the table and [`seated-dumbbell-press.test.mjs`](../../scripts/audit/seated-dumbbell-press.test.mjs) holds the clip to it. The [hinged bench test](../../viewer/test/barbell_mesh.test.mjs) draws the bench at 5° to 85°, three seat heights and three pad lengths, and checks that both pads still fill the authored parts, that every other piece stays under the pads and above the floor, and that the strut stands on the rail behind the hinge.

The built site playing both reference clips at 1280 by 800 and at 390 by 844:

![Desktop playback of the cable row and the seated press, three frames each](apparatus-next/built-desktop.jpg)

![Phone playback of the cable row and the seated press, three frames each](apparatus-next/built-phone.jpg)

- **Older viewers reject the whole library.** The published 0.9.0 package refuses the new manifest with `slope_deg: must be within [5, 45]`, and accepts all 643 other clips once this one is taken out. 0.3.0, 0.7.0 and 0.8.0 refuse the press on its own with the same message. They already refuse today's library for accessories added after them. **A viewer release has to reach every host before assets that hold this clip are published.**
- **Left for later.** The seat stays level (option C was not picked). Only 80° has a fitted clip, so the angles between 45° and 75° are drawn and tested but not posed. There is no footrest and no head contact. A coach has not reviewed the arm path.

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

### The wall unit, built

Option C was picked. The viewer draws it from parts every published viewer already knows, as the Roman chair and the rack are drawn:

- a `wall`,
- a `pole` standing 0.15 to 0.3 m in front of it, whose top is the pulley,
- a `resistance_band` held in one hand,
- and the word `cable` in `equipment`.

Reference clip: [`half-kneeling-anti-rotation-cable-row`](../../motions/half-kneeling-anti-rotation-cable-row.json), a copy of the band row with a closed grip. The band clip is unchanged. The new clip stayed out of the library behind the `prototype` tag until a coach approved the pose, and is now listed.

[![The cable row at the start, middle and hold, with the unit hidden and shown, from the side, from behind and close on the handle, then the same clip as older viewers draw it](apparatus-next/cable-built.jpg)](apparatus-next/cable-built.jpg)

- **Anchored:** the wall, the rail bolted to it, and the carriage pinned at the height of the pole's top. None of them moves during a rep.
- **Moves:** the grip sits in the closed hand where a dumbbell handle would. Two straps run from its ends to a ring 160 mm toward the pulley, and the line runs straight from the ring to the slot between the pulley wheels. The pulley housing turns on its swivel to face the hand.
- **Through the rep:** everything is placed from the hand at the current frame, so scrubbing and playing backwards stay correct. The line grows from 463 to 718 mm as the elbow comes back. That 255 mm is the travel the study measured (254 mm) with the hand now closed on a handle.
- **One control.** "Cable unit" hides the rail, pulley, line and handle together. The wall keeps its own control.
- **In Studio,** moving the pole off the wall, dropping a part or removing `cable` from the equipment list shows the plain pole and band again.

Distances in mm at every key, frame and half frame (289 samples), with the values at the start and in the hold:

| | Least to most | Start, 0 s | Hold, 2 s |
| --- | ---: | ---: | ---: |
| Line from the pulley to the handle ring | 463.0 to 718.4 | 463.0 | 718.4 |
| Line end to the pulley exit | 0.0 | 0.0 | 0.0 |
| Line end to the handle ring | 0.0 | 0.0 | 0.0 |
| Pulley housing off the line's direction (degrees) | 0.0 | 0.0 | 0.0 |
| Rail, carriage, swivel and wall moved | 0.0 | 0.0 | 0.0 |
| Holding hand to the grip | 2.2 | 2.2 | 2.2 |
| Holding hand to the straps | 3.1 to 5.7 | 5.2 | 5.7 |
| Rest of the body to the grip | 56.5 to 58.2 | 56.5 | 58.2 |
| Rest of the body to the straps | 71.0 to 72.9 | 71.0 | 72.9 |
| Holding hand to the line | 111.0 to 114.0 | 114.0 | 111.6 |
| Rest of the body to the line | 225.7 to 232.5 | 231.5 | 225.7 |
| Whole body to the rail and pulley | 553.8 to 798.6 | 553.8 | 798.6 |

The band grip left room for a 5 mm bar, so the clip uses the dumbbell finger angles, with 3° of ulnar deviation on the reach and 10° of radial deviation in the hold to keep the straps out of the fist. `node docs/research/apparatus-next/built-contact.mjs` repeats the table, and [`cable-unit.test.mjs`](../../scripts/audit/cable-unit.test.mjs) holds the clip to it. The [viewer test](../../viewer/test/cable.test.mjs) moves a bare hand and checks the fallback. Playback at both screen sizes is shown [above](#the-upright-back-built).

- **Older viewers** draw the wall, a pole and a band tied to its top, as in the last row of the sheet. The published 0.3.0, 0.7.0, 0.8.0 and 0.9.0 packages all accept the clip's manifest entry, and 0.9.0 accepts the whole library with it. Hosts need a viewer release only to see the unit, not to keep working.
- **Left for later.** There is no weight stack, so nothing but the line shows how far the load travels. That was the cost of option C. The line is straight, with no sag and no wrap around the body. Only a single handle in one hand is drawn: no rope, bar, ankle strap or two-handed handle. The unit needs a `wall`, so the free-standing column and station (A and B) are not built. Nothing pins the hand to the line, so the hand path is authored, as it is for a band.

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

**Picked: the board stays.** Nothing was built.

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

**Picked: A.** Nothing was built.

If the chair is later wanted to look more like a full gym bench, choose C. It adds 35 mm of contact and keeps one clean shape. Revisit the question if a back extension is added, since that movement folds at the hip and the pad position would matter.

## Build order

| Order | Build | Size | In a viewer release |
| ---: | --- | --- | --- |
| 1 | Round bolster in `short-arc-knee-extension` | Small | Nothing. New assets only, and older viewers draw a roller |
| 2 | Incline dumbbell press at 30° with the existing parts | Small | Nothing. New assets only |
| 3 | Hinged look for the bench, and the towel look | Small | A drawing change. No schema change, so assets and package can ship in either order |
| 4, built | Wall cable unit with the half-kneeling row (C was picked over the column) | Medium | New drawing. Ship the package first so hosts show a cable, not a band |
| 5, built | Upright back for a shoulder press | Medium | A higher slope limit. The package **must** reach hosts before the assets |
| Not planned | Hip pad, heel-only wedge, pillow | None | None |

The chest-supported row, incline curl and incline raises can follow step 2 one at a time. Each is a small motion-only change, but needs its own fit to the pad.

## Limits

- **The 30° press is a draft, not a finished clip.** A coach has not reviewed the arm path, and its two dumbbells were not checked against the bench or each other.
- Bench, cable, heel wedge and chair gaps were checked at every exported frame, and the bolster and head supports at every second frame. A crossing between those times could be missed.
- Gaps use skin points, so the true gap to a skin face can be slightly smaller. Padding does not compress, and no forces are modelled.
- The list of bench clips checks the skin at every key and each quarter of the clip, and counts contact within 10 mm.
- The mocks were not run in Studio, on a phone, at playback speed or on other figure builds. The pilot for each pick still needs that.
- Older packages were not loaded for the study itself. What they accept comes from the [earlier test](apparatus-options.md#what-older-viewers-do) of 0.3.0, 0.7.0 and 0.8.0. The unmoving roller was checked only against the current registry. The `cable` marker and the 80° back were since loaded into 0.3.0, 0.7.0, 0.8.0 and 0.9.0, as their built sections say.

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

The two built sections need no drafts. After `make viewer-build` as well:

```sh
node docs/research/apparatus-next/built-contact.mjs                   # writes built-contact.json
node docs/research/apparatus-next/sheets.mjs cable-built upright-built
node docs/research/apparatus-next/playback.mjs                        # writes built-desktop.jpg and built-phone.jpg
```

[measurements.json](apparatus-next/measurements.json) also holds the smallest and largest value over each rep.
