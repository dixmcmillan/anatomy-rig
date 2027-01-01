# Rolling without sliding

**`supine-lumbar-rolls` now travels 148 mm along the floor as it rolls, and its seat slides 4 mm instead of 123.** It used to turn in place, like a wheel spinning on ice. This is the first half of batch T5 in the [third pass](third-pass.md#still-open).

Two follow-ups are also done: the rock [no longer stalls partway](#one-move-per-rock), and the seat in `pilates-roll-up` [no longer slides 66](#pilates-roll-up).

![The roll from the right side at seven times, before above and after below. Before, the red mark stays near the dashed line. After, it moves back with the body and returns](roll-travel.jpg)

The camera does not move. The dashed line is where the seat touches the floor at 0 s. The red mark is where the body touches now. "Skin slid" follows all the touching skin as one contact.

## What changed

The three middle keys each gained a `pelvis_offset_m`: 84 mm back at 1.1 s, 148 at 2.1 s and 83 at 3.1 s. The first and last keys have none, so the loop closes. No joint angle, time, label, cue or teaching text changed in this step.

| At every key, frame and half frame | Before | After |
| --- | ---: | ---: |
| Seat slides | 123 | 4 |
| Back slides | 51 | 4 |
| Feet slide at lift-off and landing | 5 | 5 |
| All touching skin, as one contact | 140 | 4 |
| Hips travel | 0 | 148 |
| Change in body shape | | 0.0 |
| Seat and both heels above the floor at 0 and 4.3 s | 0 | 0 |
| Lowest skin above or below the floor | 0 | 0 |
| Skin jump where the loop restarts | 0 | 0 |

Sizes are in mm. The hands and head touch nothing in this clip and keep their places beside the shins and clear of the floor.

[`roll-travel.test.mjs`](../../scripts/audit/roll-travel.test.mjs) checks the slide of every part, the travel, the floor and the loop. It fails on the old clip.

## One move per rock

**Each rock is now one continuous move.** Every key used `smooth`, which stops at each key, so the body nearly halted at 1.1 and 3.1 s, partway through each rock. It now slows only where it turns around, at 2.1 s and where the loop restarts.

![Speed of the fastest point on the body. Before, it drops almost to zero at 1.1 and 3.1 s. After, it stays above 700 through both](roll-travel-rock-speed.jpg)

| | Before | After |
| --- | ---: | ---: |
| Speed at 1.1 s | 49 | 750 |
| Speed at 3.1 s | 41 | 718 |
| Top speed | 841 | 770 |
| Largest change between two frames | 103 | 152 |
| Seat slides | 4 | 4 |
| All touching skin, as one contact | 4 | 5 |
| Feet slide at lift-off and landing | 5 | 5 |
| Change in pose at the five original keys | | 0.0 |

Speeds are in mm/s and the rest in mm.

- **Method:** one smooth curve runs through the same five poses at the same times, as in [speed changes](speed-changes.md#causes-and-fixes). 25 waypoints carry it. Each repeats the label, cue and muscles already showing.
- **Between keys**, parts of the body run up to 128 mm earlier or later along their path.
- **Hip travel** is unchanged at the original keys.

[`speed-changes.test.mjs`](../../scripts/audit/speed-changes.test.mjs) checks that each rock keeps moving and has no jolt. The first check fails on the old clip.

## pilates-roll-up

**The hips now roll forward on the seat, and the long legs carry the heels along the floor.** Before, the pelvis turned 101° over one spot while both heels stayed planted, so 66 mm of skin slid under it.

![The roll-up from the side at seven times, before above and after below. After, the heels move out past the dashed line and come back](roll-travel-roll-up.jpg)

The dashed line is where the heel rests at 0 s. The red mark is where it rests now.

| At every key, frame and half frame | Before | After |
| --- | ---: | ---: |
| Seat slides | 66 | 2 |
| Heels slide along the floor | 1 | 82 |
| Ribs and low back slide as they peel up and settle | 9 | 3 |
| Hips travel | 0 | 81 |
| Change in body shape | | 0.0 |
| Seat and both heels above the floor | 0 | 0 |
| Skin jump where the loop restarts | 0 | 0 |

Sizes are in mm. Only `pelvis_offset_m` changed, at 22 of the 28 keys. Joint angles, times, phases, labels, cues and the description are the same.

### Options

![The current clip and options A, B and C at the start, mid-roll and top, from the side and three-quarter](roll-travel-roll-up-options.jpg)

| | Current | **A. Heels slide, applied** | B. Knees soften | C. Ankles point |
| --- | ---: | ---: | ---: | ---: |
| Seat slides | 66 | **2** | 3 | 6 |
| Heels slide | 1 | **82** | 12 | 3 |
| Knee bend at the top | 7° | **7°** | 54° | 7° |
| Hip bend at the top | 103° | **103°** | 126° | 104° |
| Ankle at the top | 3° up | **3° up** | 26° up | 48° pointed |
| Joint within 2° of a limit | none | **none** | none | none, but the ankle is 2.1° away |

- **On the floor in all of them:** the head, low back, seat and heels at the start, then the seat or the backs of the thighs, and the heels.
- **A is applied** because the legs stay long and every pose keeps its shape. The seat carries more of the weight than the heels, so the heels are the part that would slide.
- **B needs far more than a few degrees.** With the heels still, the hips can only come forward if the knees bend to 54°. The chest then presses into the thighs at the top.
- **C looks the least natural.** The heels roll in place only if the feet go from upright to fully pointed, and nothing in the text asks for that.

| Text in the clip | A | B | C |
| --- | --- | --- | --- |
| "Lie long with arms overhead and knees soft." | True | True | True |
| "Roll all the way to sitting, reach over the legs" | True | True, but the legs are no longer long | True |
| "Stay rounded, heels down." | True, the heels rest on the floor as they slide | True | True, but only the backs of the heels |
| "Tip your pelvis back." and the other cues | True | True | True |

[`roll-travel.test.mjs`](../../scripts/audit/roll-travel.test.mjs) checks the seat slide, the heels on the floor, the travel and the loop. It fails on the old clip.

## Other rolling clips

Every clip was scanned with [drift.mjs](../../scripts/audit/drift.mjs). These are the rolling, turning and rocking clips where some part slides more than 20 along the floor. **The same travel would not fix most of them.** Only `pilates-roll-up` was changed here, and three more have [since been fixed another way](resting-parts/README.md). "Trunk" is the most the seat, back or head slides. Sizes are in mm.

| Clip | Most slide | Trunk | Why it is left |
| --- | --- | ---: | --- |
| `modified-90-90-liftoff-rollover` | Left foot 247, pinned seat 107 | 107 | Handled in [#413](https://github.com/dixmcmillan/anatomy-rig/pull/413). |
| `shin-box-switch` | Left foot 241, pinned seat 114 | 114 | The feet sweep from side to side. The pelvis only tips 10° and stays put, and the thighs turn under it. An [earlier check](../../scripts/audit/transition-contacts.test.mjs) keeps it there. |
| `leg-led-segmental-roll` | Right hand 135, right elbow 86, right foot 41 | 26 | The body already travels 460. The arm under it sweeps along the floor. |
| `side-sit-to-all-fours` | Right foot 105 | under 20 | [Since fixed](resting-parts/README.md#side-sit-to-all-fours), now 5. Both feet lift before they swing. |
| `side-lying-open-book` | Right upper arm 79, elbow 64, hand 61 | under 20 | [Since fixed](resting-parts/README.md#side-lying-open-book), now 3. The lower arm lies still. |
| `turkish-get-up` | Left foot 77, seat 58 | 58 | [Since fixed](resting-parts/README.md#turkish-get-up), seat now 16. The hips roll forward and the long left leg slides out 44 with them, then the heel holds for the hip lift. |
| `supine-to-prone-segmental-roll` | Right elbow 67, hand 60, upper arm 50 | 25 | The body already travels 438. The arm under it sweeps along the floor. |
| `pilates-roll-up` | Seat 66 | 66 | **[Since fixed](#pilates-roll-up).** The seat slides 2 and the heels now slide 82. |
| `floor-get-up` | Seat 58, left foot 30 | 58 | The same planted foot and hand as the get-up above. |
| `controlled-foot-rollover` | Left foot 47 | none | Standing. The foot turns on its heel. |
| `dumbbell-arm-bar-roll` | Head 30 | 30 | Under 40. |
| `head-and-knee-counter-rotation` | Seat 29 | 29 | Under 40. |
| `hip-flexion-twist-bridge` | Seat 28 | 28 | Under 40. Listed in batch T2. |
| `kettlebell-get-up-to-elbow` | Seat 28 | 28 | Under 40. |
| `seated-heel-and-toe-rock` | Right foot 25 | none | Under 40. The foot rolls from heel to toes. |

`lower-trunk-rotations` slides its seat 19. `hollow-rock`, `lumbar-roll-up`, `pelvic-roll-up-fly`, `segmental-spinal-roll-down`, the foam roller clips and the kneeling rock-backs slide no free part more than 16. `quadruped-rock-back` turns its pinned shins 20.

## Left as it was

- **It reads 162 off balance at 2.1 s**, as it reverses on the low back. The body is moving, and the reading did not change.
- **`drift.mjs` now lists the feet and calves of `pilates-roll-up`** under `skate` in place of the seat, because the legs slide. That is intended.

Measured on the Original figure and judged from stills, not live playback.
