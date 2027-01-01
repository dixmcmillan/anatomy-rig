# Roman chair options and the next apparatus

**Pick the open-front Roman chair (option B). Then build a fixed rack, an adjustable bench, and a cable tower, in that order.** Wedges and bolsters need no new equipment type.

This is an options study for the first two items of [#272](https://github.com/dixmcmillan/anatomy-rig/issues/272). Nothing in the viewer or the motion files changes here.

## Roman chair

**The problem.** #272 describes a thigh resting on a bench, a wedge and a loose bar. [#331](https://github.com/dixmcmillan/anatomy-rig/pull/331) has since joined those into one frame, so that frame is "now" in this comparison. Three things still read poorly:

- The front post stands between the front camera and the feet, in the view the clip opens with.
- The restraint is two short sleeves with a gap. Only the edge of one sleeve meets the shin.
- The pad supports the middle of the thigh. Many gym benches also support the hip.

![Five chairs at setup, in the hold and on the return, from the front and from an angle](apparatus-options.jpg)

Each row uses one camera and one time. The figure and the clip are the same in every column.

| Option | What changes | For | Against |
| --- | --- | --- | --- |
| **A. Full roller** | The shipped frame with one 100 mm roller in place of two sleeves | Smallest change. Wider shin contact. | The front post still covers the feet. |
| **B. Open front** | The beam and the single restraint post sit behind the legs. The pad and roller reach forward from them. | Both feet are clear from the front. Most room around the grounded foot. | The roller is held at one end, so the post has to look sturdy. |
| **C. Hip and thigh pads** | A second pad under the hip, a center spine and a forked restraint | Looks most like a 45° gym bench. Supports more of the body. | The fork hides the most leg from the front. Most parts, and the tightest fit. |

**Recommendation: B.** It fixes the blocked view, which the other two do not, and it holds the thigh and shin as closely as A. The hip pad from C can be added to B later if a coach wants support higher up.

### Measured through the whole rep

Distances are in millimetres from the skin to the nearest equipment surface. The legs hold still while the trunk bends, so each gap stayed within 0.01 mm across the rep.

| | Before #331 | Now | A | **B** | C |
| --- | ---: | ---: | ---: | ---: | ---: |
| Right thigh to pad | 0.72 | 0.72 | 0.68 | **0.68** | 0.68 |
| Right hip to hip pad | none | none | none | **none** | 0.28 |
| Left shin to restraint | 2.02 | 2.02 | 1.65 | **1.65** | 1.65 |
| Width of left shin contact | 10 | 10 | 32 | **32** | 32 |
| Right shin to restraint | 187.55 | 187.55 | 187.96 | **187.96** | 187.96 |
| Left / right shin to rear post | 130 / 171 | 130 / 171 | 130 / 176 | **150 / 182** | 131 / 128 |
| Left / right shin to front post | 244 / 268 | 244 / 268 | 244 / 271 | **no post** | 242 / 241 |
| Lowest right foot point to floor | 0.00 | 0.00 | 0.00 | **0.00** | 0.00 |
| Right foot slide | 0.00 | 0.00 | 0.00 | **0.00** | 0.00 |
| Right foot to frame | 62 | 84 | 84 | **102** | 65 |
| Lower legs and feet hidden, front view | 5% | 5% | 5% | **0%** | 9% |
| Lower legs and feet hidden, angled view | 13% | 10% | 14% | **8%** | 13% |
| Skin crossing any part | none | none | none | **none** | none |
| Separate bodies | 2 | 1 | 1 | **1** | 1 |

All five meet the limits in the [existing contact test](../../scripts/audit/core-support.test.mjs): thigh within 2 mm, left shin within 3 mm, shins at least 120 mm from each post, right foot down.

**Only the right foot is on the floor.** The left foot hangs about 125 mm up in every option, held by the restraint on the left shin. That comes from the pose, and changing the chair does not fix it.

### Building B

The change fits in [`roman-chair.ts`](../../viewer/src/roman-chair.ts), plus the bar drawing in `viewer.ts`. It keeps the motion file, the three show and hide controls and the public API. Older viewers would keep drawing what they draw today. The support guides and the contact test pick out the restraint and posts by position, so both need updating.

Prototype dimensions, in millimetres and viewer axes (X across, Y up, Z toward the front camera):

- **Pad:** unchanged from the shipped chair.
- **Roller:** 100 across, 370 long, centered at X 693, Y 333, from Z −180 to 190. The axis moves 8 mm out and 8 mm up from today so that the thicker roller clears the shin.
- **Beam:** 55 square, from (30, 395) down to (720, 30) at Z −235.
- **Restraint post:** 45 square at X 693, Z −235. An arm of the same beam carries the pad.
- **Feet:** two 500-long floor bars at X −60 and X 800, both clear of the right foot.

### Limits

- The five setups were measured on the compiled clip at 229 times: every frame, half frame and key. Crossings between those times could be missed.
- Gaps use skin points, so a true gap to a skin face can be slightly smaller. Contact width is the spread of left shin points within 6 mm of the restraint.
- "Hidden" counts leg and foot skin facing the camera that has equipment in front of it. It ignores one leg covering the other.
- The prototypes were not run in Studio, on a phone, on other figure builds or at playback speed. Padding does not compress, and no forces are modelled.

## Which apparatus next?

Main already holds two rankings that disagree. [One](equipment-priorities.md#which-apparatus-next) puts the rack first, the [other](roman-chair.md#what-to-build-next) puts it last. This section replaces both. Counts come from the 641 motion files on `c1ca322`.

| Order | Apparatus | Existing clips it improves | New exercises it opens up | Existing parts enough? | Work |
| ---: | --- | ---: | ---: | --- | --- |
| 1 | Rack with adjustable safeties | 5 | 3 | Yes, while it stands still | Small |
| 2 | Adjustable bench | 0 (1 already done) | 5 | Yes, up to 45° | Small, plus one new clip each |
| 3 | Cable and pulley | 0 | 16 | No | Large |
| 4 | Wedges and bolsters | 1 | 4 | Yes | Small, one clip at a time |

**By exercise count alone, the cable comes first.** It ranks third because it is the only one that needs a new moving part, and because of what that does to older viewers.

### What older viewers do

I tested the published 0.3.0, 0.7.0 and 0.8.0 packages with edited manifests. All three behave the same way:

- An unknown apparatus, accessory or `prop` **rejects the whole manifest**, so every exercise fails to load, not only the new one.
- A slope above 45° does the same.
- An extra field on a known part is ignored, and the clip loads.

Any new type therefore has to reach host apps in a viewer release before they move to assets that use it. Building from known parts avoids that.

### 1. Rack with adjustable safeties

- **Improves:** `barbell-front-squat`, `barbell-back-squat`, `barbell-bench-press`, `incline-barbell-bench-press` and `overhead-press`. The front squat already says "Use a rack", and none is drawn.
- **Opens up:** pin squat, pin press and rack pull.
- **Reference movement:** `barbell-front-squat`.
- **What moves:** only the bar, which already follows the hands.
- **What anchors it:** four uprights on the floor. The safeties are set to a height before the rep and stay there.
- **Parts and pins:** four thin `box` uprights and two `bar` rails turned 90° draw a readable rack in the current viewer, and all three older packages accept it. No pins are needed.
- **Fit:** across the five clips the widest skin point is 440 mm from the midline and the collars start at 562 mm. A 50 mm upright centered at 500 mm leaves about 35 mm each side. The lowest shaft height sets the safeties: 935 mm in the front squat, 881 in the back squat, 616 in the flat press and 740 in the incline press.
- **Engine work:** draw the six parts as one rack with one show and hide control, as the Roman chair does. Taking the bar off the hooks is separate and larger, because the bar must pass from rack to hands.
- **Older viewers:** plain posts and rails.

### 2. Adjustable bench

- **Improves:** nothing else today. The locked 20° setting shipped with `incline-barbell-bench-press` in [#336](https://github.com/dixmcmillan/anatomy-rig/pull/336). Of 122 clips that use a bench, most only need a flat seat.
- **Opens up:** incline dumbbell press, chest-supported row, incline curl, incline Y and T raise, and seated supported shoulder press. Starting poses exist in `dumbbell-bench-press`, `dumbbell-bent-over-row`, `dumbbell-hammer-curl`, `prone-y-raise` and `prone-t-raise`.
- **Reference movement:** incline dumbbell press at 30°, then the chest-supported row.
- **What moves:** the arms and weights. The backrest is locked for the whole rep.
- **What anchors it:** the seat frame on the floor.
- **Parts and pins:** the `seat` bench and `backrest` slant board already join into one bench. The existing `sit_bones` pin can hold the hips to a seat. There is no pin for the back or chest, so each new pose has to be fitted and measured.
- **Engine work:** none up to 45°. An upright seat for the shoulder press needs the 45° limit raised in the schema, the validators and the viewer.
- **Older viewers:** before 0.8.0, a bench and a wedge as separate parts. An angle above 45° rejects the manifest.

### 3. Cable and pulley

- **Improves:** nothing. The band clips are correct as band exercises and should stay.
- **Opens up:** cable versions of 12 clips where a hand pulls a band tied to a pole:
  - **Rows:** `half-kneeling-anti-rotation-row`, `split-stance-horizontal-band-row`, `split-stance-lateral-band-row`, `quadruped-overhead-band-row`.
  - **Presses:** `standing-single-arm-anti-rotation-press`, `tall-kneeling-band-anti-rotation-press`, `half-kneeling-band-press-hold`.
  - **Arm and shoulder:** `standing-band-external-rotation`, `standing-band-internal-rotation`, `band-shoulder-external-rotation-at-shoulder-height`, `band-shoulder-extension`, `band-resisted-elbow-flexion`.
  - **New:** lat pulldown, seated low row, triceps pushdown and face pull.
- **Reference movement:** `split-stance-lateral-band-row`.
- **What moves:** the handle follows the hand, the cable between hand and pulley gets longer, and the weight stack rises by the same amount.
- **What anchors it:** a tower on the floor, with the pulley height set before the rep.
- **Parts and pins:** the pole and hand attachment can place it. A band stretches, so it cannot show a fixed cable length or a rising stack. The hand drives everything, so no new pin is needed for one hand.
- **Engine work:** a new type across the schema, validators, both viewing modes, Studio and the package, plus the tower, the stack and a fixed-length cable that stays correct when scrubbing backwards.
- **Older viewers:** a new type rejects the whole manifest. Keeping the pole and band underneath and marking them as a cable with an extra field would fall back to a band. That route is untested in a real clip.

### 4. Wedges and bolsters

- **Improves:** `short-arc-knee-extension`, where a rounded bolster would suit the knee better than the block. Nine side-lying clips mention "two stacked blocks or a firm pillow" and already draw the blocks.
- **Opens up:** heel-raised goblet squat, heel-raised split squat, lying on the back with the knees over a bolster, and a supported child's pose.
- **Reference movement:** `short-arc-knee-extension` for the bolster, `slant-board-squat` for the wedge.
- **What moves:** the body only.
- **What anchors it:** the floor.
- **Parts and pins:** the `slant_board` takes foot pins today. A `foam_roller` with no travel can stand in for a bolster, and its fit under the knee still needs checking.
- **Engine work:** none to start. A half-round or soft shape can wait until a fixed roller fails.
- **Older viewers:** no change, since these parts are already known.

**Walking aids** stay with [#141](https://github.com/dixmcmillan/anatomy-rig/issues/141) and the cane follow-up in [#363](https://github.com/dixmcmillan/anatomy-rig/issues/363).

## Questions for the maintainer

1. Is B the right chair, or does the more familiar look of C matter more than a clear view of the feet?
2. Should the pad support the hip as well as the thigh for this exercise?
3. Is it right that the left foot hangs free, or should both feet be supported?
4. Is a rack that only stands there useful enough to ship before the bar can be taken off the hooks?
