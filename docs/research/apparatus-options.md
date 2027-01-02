# Roman chair options and the next apparatus

**Pick the open-front Roman chair (option B). Then build a fixed rack, an adjustable bench, and a cable tower, in that order.** Wedges and bolsters need no new equipment type.

This began as an options study for the first two items of [#272](https://github.com/dixmcmillan/anatomy-rig/issues/272). The maintainer has since decided, and the results are under [Decisions](#decisions). The sections after that are the study as it was written.

## Decisions

1. **Roman chair:** option B, the open front.
2. **Feet:** both on a footplate, as on a 45° bench. The left foot no longer hangs under the roller.
3. **Next apparatus:** a rack with safeties that stands still. The bar is not taken off the hooks.

A hip pad was not decided, so the chair has none and the thigh pad keeps its place along the leg.

### The chair as built

![The shipped chair and the open-front chair at setup, in the hold and on the return, with close views of the feet](roman-chair-open-front.jpg)

The legs now come together, with the left foot about 155 mm ahead of the right and both knees slightly bent. Both feet stand flat on a 45° plate. The trunk, arms, timing, phases and cues are unchanged. The body sits about 60 mm higher so the plate clears the floor, and the pad moves up with it.

Measured on the compiled clip at 229 times (every frame, half frame and key), in millimetres. Each gap stayed the same to 0.01 mm.

| | Before | Now |
| --- | ---: | ---: |
| Left heel / ball of foot to plate | no plate, foot 125 above the floor | 1.75 / 1.36 |
| Right heel / ball of foot to plate | no plate, foot edge on the floor | 1.82 / 1.28 |
| Foot slide, either foot | 0.00 | 0.00 |
| Right thigh to pad | 0.72 | 0.52 |
| Left shin to roller | 2.02 | 0.99 |
| Width of left shin contact | 10 | 41 |
| Left / right shin to nearest post | 130 / 171 | 254 / 131 |
| Lower legs and feet hidden by equipment, front view | 5% | 0% |
| Lower legs and feet hidden by equipment, angled view | 10% | 16% |
| Skin crossing any part | none | none |

The angled view hides more than before because the plate and the full roller sit in front of the feet from the far side. The front view, which the clip opens with, is clear.

**Older viewers.** The footplate is a `slant_board`, a part every published viewer knows. Packages 0.3.0, 0.7.0 and 0.8.0 accept the new manifest entry. (They still reject the full manifest on main because of the `cane` in `cane-assisted-walking`. With that one clip filtered out, 0.7.0 and 0.8.0 accept all the rest.) Loaded and drawn in 0.8.0, the clip shows the old frame with a solid wedge under the feet. A newer viewer given the older motion file still draws the open frame, without a plate.

### The rack as built

![Five barbell exercises in the rack at both ends of the rep, from the front and from an angle](rack-safeties.jpg)

Each clip has four uprights, two safeties and two hooks, drawn as one rack with one show and hide control. Nothing on the rack moves, and the bar still follows the hands. The uprights are shorter for the bench presses so the figure stays large on screen. They stand close enough to the bar that in the default angled view the near one crosses only the edge of the body.

Closest approach over every frame, half frame and key, in millimetres:

| | Front squat | Back squat | Overhead press | Bench press | Incline press |
| --- | ---: | ---: | ---: | ---: | ---: |
| Top of the safeties above the floor | 910 | 856 | 1,489 | 591 | 715 |
| Lowest bar to safeties | 25 | 25 | 25 | 25 | 25 |
| Any skin to rack | 82 | 54 | 130 | 93 | 72 |
| Feet to rack | 82 | 62 | 143 | 585 | 585 |
| Collars and plates to rack | 44 | 44 | 44 | 44 | 44 |
| Bench to rack | no bench | no bench | no bench | 66 | 170 |
| Skin or bar crossing the rack | none | none | none | none | none |

The [rack test](../../scripts/audit/rack.test.mjs) checks these after a build. `RACK_LOG=1 node --test scripts/audit/rack.test.mjs` prints them.

**Older viewers.** The uprights and hooks are `box` parts and the safeties are `bar` parts. Packages 0.3.0, 0.7.0 and 0.8.0 accept all five clips and draw plain posts and rails, with a separate control for each.

**Limits.** The overhead press starts just above its safeties, so they only guard a bar dropped back to the shoulders. Taking the bar off the hooks is not shown, and the hooks sit a step away from the starting bar.

### The power tower as built

![The power tower alone from four sides](power-tower.jpg)

One freestanding frame with a station on each side of two uprights. It belongs to [#395](https://github.com/dixmcmillan/anatomy-rig/issues/395). Side 1 carries the top bar on two short arms, two short handles for a neutral grip between the bar and the uprights, and two push-up loops on the floor skids. Side 2 carries a back pad between the uprights, two forearm pads with an upright grip at the front of each, and a level dip handle beyond and a little below each grip. Each clip holds fourteen plain parts with fixed names, drawn as one frame with one show and hide control. The viewer draws the uprights, crossbars, arms and braces from those fourteen, so they are not in the motion files. Nothing on the tower moves.

![Seven clips on the tower at their end positions](power-tower-clips.jpg)

Seven prototype clips use it: a chin-up, a neutral-grip pull-up, a hanging straight-leg raise, a parallel-bar dip, a supported knee raise, a supported straight-leg raise and a push-up on the loops. The pull-up, the scapular pull-up and the hanging knee raise keep their bare bar.

**Which way the figure faces.** On side 1 the chin-up and the neutral-grip pull-up face the uprights, so the frame is in front of the figure and the Back view shows the whole back. The hanging straight-leg raise turns its back to the uprights, because straight legs raised toward the frame would pass between the uprights. On side 2 the figure has its back to the frame. In both of those cases the Back view looks through the back pad.

![The pull-up and the scapular pull-up from the Back view on a bare bar and on the tower, then the chin-up, the neutral-grip pull-up, the hanging straight-leg raise and the supported knee raise on the tower](power-tower-back-view.jpg)

The next sheet puts the three bare-bar clips on the tower without changing their motion files. The hanging knee raise fits facing the uprights: the toes come no closer than 23 cm to the plane of the uprights.

![The pull-up, the scapular pull-up and the hanging knee raise on the tower from the Back view, the angled view and the side](power-tower-listed-clips.jpg)

**What facing the uprights costs.** The Front view and the angled view of a clip that faces the uprights look through the frame and the back pad. The chin-up and the neutral-grip pull-up therefore list the side and Back views first. In the neutral-grip pull-up the wide bar passes 55 mm behind the head and crosses the neck in the Back view at the top of the pull.

**Size in the frame.** The default camera fits the whole tower, which is 1.67 m long at the floor. Measured on the pull-up as the share of the frame height between the hands and the toes, bare bar against tower: 0.77 against 0.76 from the Back view, 0.73 against 0.64 from the angled view and 0.78 against 0.64 from the Front view, all in a frame wider than it is tall. From the side it is 0.72 against 0.76 in a wide frame and 0.72 against 0.59 in a tall one. The handle push-up is the smallest, at 0.26 of a wide frame and 0.13 of a tall one from the side.

![Seven clips in the app on a desktop view](power-tower-desktop.jpg)

![The same seven clips in the app on a phone view](power-tower-phone.jpg)

The parts are sized to this figure, not to a product:

| Part | Size | Place |
| --- | --- | --- |
| Uprights and skids | Skids 60 mm wide and 1.67 m long | Uprights and skids 0.60 m apart. The skids run 0.72 m out on side 1 and 0.95 m on side 2 |
| Top bar | 1.10 m wide, 26 mm thick | Axis 2.255 m up and 0.55 m out on side 1. The hanging feet are 19 to 24 cm off the floor |
| Neutral handles | 0.24 m long, 30 mm thick | Axis 2.255 m up, 0.44 m apart, 0.12 to 0.36 m out on side 1. The wrists hang 0.54 m apart |
| Back pad | 0.30 m wide, 0.50 m tall | 1.27 to 1.77 m up, its face 9 cm out on side 2 |
| Forearm pads | 0.11 m by 0.30 m | Top 1.30 m up, centres 0.50 m apart |
| Upright grips | 0.21 m tall, 30 mm thick | 1.23 to 1.44 m up, 0.45 m apart, 0.42 m in front of the back pad |
| Dip handles | 0.30 m long, 30 mm thick | Axis 1.20 m up and 0.57 m apart, starting 6 cm beyond the upright grips |
| Push-up loops | 0.16 m long, 30 mm thick | Axis 0.17 m up and 0.60 m apart, on the skids 0.60 m out on side 1, in line with them |

Closest approach on the compiled clips over every frame, half frame and key, in millimetres. A negative number is skin inside the part.

| Clip | Body to the frame, least | Hands on their part | Forearms and back on the pads | Most a hand moves | Feet above the floor, least |
| --- | --- | --- | --- | --- | --- |
| Chin-up | 44.8 | -0.4 to 0.1 | | 0.6 | 189 |
| Neutral-grip pull-up | 55.2 | -1.1 to -0.7 | | 0.6 | 195 |
| Hanging straight-leg raise | 57.1 | 0.1 | | 0.1 | 239 |
| Parallel-bar dip | 58.8 | -1.2 | | 0.1 | 364 |
| Supported knee raise | 41.6 | -1.5 | 0.8 to 1.0 | 0.0 | 136 |
| Supported straight-leg raise | 41.6 | -1.5 | 0.8 to 1.0 | 0.0 | 159 |
| Handle push-up | 56.4 | -1.9 to -1.2 | | 1.0 | Toes -0.2 to 1.7 |

The [tower test](../../scripts/audit/tower.test.mjs) checks these after a build. `TOWER_LOG=1 node --test scripts/audit/tower.test.mjs` prints them.

**Grips.** A hand pinned to a `bar` with `"contact": "palm"` is a support grip: the hand presses down with the wrist stacked over the bar. The neutral handles are `bar` parts turned a quarter turn, so the hanging grip closes with the palms facing each other. The upright grips are `pole` parts, and the existing pole grip closes a fist around them with the palm facing in. Neither needed a solver change.

**Older viewers.** Every part is a `bar`, `box` or `pole` that earlier releases already know. The manifest check from releases 0.7.0, 0.8.0, 0.9.0 and 0.10.0, run from source against this build, accepts all seven clips. Those viewers have no tower code, so they should draw the fourteen parts as plain bars, pads and posts with a separate control for each and no frame between them. That drawing was not rendered.

**Where the figure's short arms forced a compromise.** The upper arm and forearm are each about 24 cm long.

- **Dip depth.** The clip stops with the upper arms level, which lowers the shoulders 22 cm. A longer upper arm would travel further at the same elbow angle.
- **Forearm pads.** The forearm and hand together are 42 cm, so the upright grips stand 42 cm in front of the back pad and the pads are 30 cm long.
- **Push-up depth.** The wrist sits 8 cm above the loop. With a 24 cm upper arm the shoulders stop 17 cm above the wrists at the bottom.
- **Bar height.** The bar keeps the height of the existing clips. The feet hang 19 cm off the floor, so the bar is a short jump away.

**Limits.** Getting on and off the tower is not shown, and there are no foot pegs. The dip, the chin-up, the neutral-grip pull-up and the handle push-up keep 17° of elbow bend at their straightest point, because a straighter arm lets the solver flip the elbow for a frame. In the supported raises the elbows rest 7 cm outside the shoulder joints. The pads cannot come much closer, because the knee raise lifts the thighs between them, and the body is 42 mm from the frame at its closest in that clip. The push-up loops sit on the skids, so the hands are 0.60 m apart, wider than the shoulders.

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

**Only the right foot is on the floor.** (The footplate has since fixed this.) The left foot hangs about 125 mm up in every option, held by the restraint on the left shin. That comes from the pose, and changing the chair does not fix it.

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

**Followed up** in [four open apparatus candidates](apparatus-next.md), which adds rendered options for the bench, cable, wedges and hip pad and revises this order.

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
