# Rolling without sliding

**`supine-lumbar-rolls` now travels 148 mm along the floor as it rolls, and its seat slides 4 mm instead of 123.** It used to turn in place, like a wheel spinning on ice. This is the first half of batch T5 in the [third pass](third-pass.md#still-open).

![The roll from the right side at seven times, before above and after below. Before, the red mark stays near the dashed line. After, it moves back with the body and returns](roll-travel.jpg)

The camera does not move. The dashed line is where the seat touches the floor at 0 s. The red mark is where the body touches now. "Skin slid" follows all the touching skin as one contact.

## What changed

The three middle keys each gained a `pelvis_offset_m`: 84 mm back at 1.1 s, 148 at 2.1 s and 83 at 3.1 s. The first and last keys have none, so the loop closes. No joint angle, time, label, cue or teaching text changed. The easing of each key carries the travel in step with the turn, so no waypoints were needed.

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

## Other rolling clips

Every clip was scanned with [drift.mjs](../../scripts/audit/drift.mjs). These are the rolling, turning and rocking clips where some part slides more than 20 along the floor. **The same travel would not fix any of them, so none was changed.** "Trunk" is the most the seat, back or head slides. Sizes are in mm.

| Clip | Most slide | Trunk | Why it is left |
| --- | --- | ---: | --- |
| `modified-90-90-liftoff-rollover` | Left foot 247, pinned seat 107 | 107 | Handled in [#413](https://github.com/dixmcmillan/anatomy-rig/pull/413). |
| `shin-box-switch` | Left foot 241, pinned seat 114 | 114 | The feet sweep from side to side. The pelvis only tips 10° and stays put, and the thighs turn under it. An [earlier check](../../scripts/audit/transition-contacts.test.mjs) keeps it there. |
| `leg-led-segmental-roll` | Right hand 135, right elbow 86, right foot 41 | 26 | The body already travels 460. The arm under it sweeps along the floor. |
| `side-sit-to-all-fours` | Right foot 105 | under 20 | The feet swing behind as it pivots on the knee. |
| `side-lying-open-book` | Right upper arm 79, elbow 64, hand 61 | under 20 | The ribs turn over hips that stay still, and that draws the lower arm along. |
| `turkish-get-up` | Left foot 77, seat 58 | 58 | The right foot and left hand are planted. Moving the body would drag them. |
| `supine-to-prone-segmental-roll` | Right elbow 67, hand 60, upper arm 50 | 25 | The body already travels 438. The arm under it sweeps along the floor. |
| `pilates-roll-up` | Seat 66 | 66 | **The closest to this fault.** Both heels stay planted, so moving the hips would drag the heels or bend the knees more. That changes the long-leg position, so it needs a pick. |
| `floor-get-up` | Seat 58, left foot 30 | 58 | The same planted foot and hand as the get-up above. |
| `controlled-foot-rollover` | Left foot 47 | none | Standing. The foot turns on its heel. |
| `dumbbell-arm-bar-roll` | Head 30 | 30 | Under 40. |
| `head-and-knee-counter-rotation` | Seat 29 | 29 | Under 40. |
| `hip-flexion-twist-bridge` | Seat 28 | 28 | Under 40. Listed in batch T2. |
| `kettlebell-get-up-to-elbow` | Seat 28 | 28 | Under 40. |
| `seated-heel-and-toe-rock` | Right foot 25 | none | Under 40. The foot rolls from heel to toes. |

`lower-trunk-rotations` slides its seat 19. `hollow-rock`, `lumbar-roll-up`, `pelvic-roll-up-fly`, `segmental-spinal-roll-down`, the foam roller clips and the kneeling rock-backs slide no free part more than 16. `quadruped-rock-back` turns its pinned shins 20.

## Left as it was

- **The roll slows to a stop at 1.1 and 3.1 s**, partway through each rock, because every key uses `smooth`. That timing is older than this fix.
- **It reads 162 off balance at 2.1 s**, as it reverses on the low back. The body is moving, and the reading did not change.

Measured on the Original figure and judged from stills, not live playback.
