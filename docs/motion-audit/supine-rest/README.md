# Supine rest: the other clips that lie on the back

Part of the [library audit](../library-coverage.md). The [fifth pass](../fifth-pass/README.md#lying-on-the-back-not-on-the-head) found that five supine clips lay on the back of the head, the hands or a heel, so the back, the seat and the long leg floated. It fixed those five and named others that share the lying pose. This pass measures every clip that lies on its back and fixes the ones with the same fault.

**27 clips are repaired here.** In most of them the back floated 3 to 10 above the floor and the seat up to 20. Each now lies on its back, with the seat about 2 up in the hollow under it wherever both legs are down. Nothing about how a position looks was changed. Two changes that would show are offered as [options](../supine-rest-options/README.md) and are not applied.

Sizes are in mm above the floor, read from the compiled clips at every key, frame and half frame. Negative is below the floor. Left and right are the figure's. "Back" is the lowest skin anywhere on the trunk. "Upper back" is the lowest skin on the ribs and shoulder blades. "Seat" is the lowest skin of the pelvis and thighs. "up" means the part is in the air.

## Which clips were measured

100 clips tip the pelvis at least 60° back at some key. That is every clip that lies face up, and it also catches bench presses, bridges and get-ups. Each was measured over the frames where it lies down: the pelvis within 135 of the floor and the head within 12.

| Group | Clips |
| --- | ---: |
| [Repaired here](#repaired) | 27 |
| [Already resting](#already-resting) | 37 |
| [Head and shoulders held up, or rocking](#head-and-shoulders-held-up-or-rocking) | 8 |
| [Left as found](#left) | 10 |
| [Prototypes, not touched](#prototypes) | 3 |
| [Never on the floor](#never-on-the-floor) | 15 |

## The cause

A clip with `"ground_contact": "floor"` is set down on its lowest point at every frame, whatever that point is. A clip with a pinned foot is set down on that foot. In these clips the lowest point was a forefoot, a heel, a hand or the back of the head, and the trunk hung a few millimetres above it. It is the cause the fifth pass found, in four more lying poses.

| Lying pose | Clips | What it lay on |
| --- | ---: | --- |
| One or both knees bent, feet flat | 7 | The forefeet. The back was 6 to 10 up and the seat 8 to 14 |
| Both legs long, or one foot pinned, for a hip distraction | 7 | The heels or the pinned foot. The back was 2 to 8 up and the seat 5 to 10 |
| One leg long, the other raised | 6 | The long leg's heel, or the low back with the head propped up. The back was up to 6 up and the seat up to 10 |
| Both legs in the air | 7 | The back of the head. The back was up to 10 up |

## The fix

The same as the fifth pass. Fractions of a degree at the hips, ankles, shoulders and neck bring the resting parts level with the back, so the back is the lowest point and the head, the hands and the long leg's heel sit 0.5 above the floor. A bent leg's sole stays flat with the heel 1.0 and the toes 0.5 up. Where the back was tipped, the whole figure turns by up to 1.7° about its hips so the upper and the low back land together.

Each change is one amount added to a joint at every key it applies to, so a joint that moves during the clip keeps its travel. No key, time, phase, cue or pin changed. Only joint angles did.

### Repaired

| Clip | Lay on | Back | Upper back | Seat | Left heel | Right heel |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `assisted-double-knee-to-chest` | head | 5.1 to 9.7 → **0.0** | 10.2 → **0.5 to 5.1** | 11.8 to 19.6 → **6.7 to 10.0** | up | up |
| `bent-knee-hollow-hold` | low back, head | 0.0 to 2.9 → **0.0** | 3.4 to 5.7 → **2.8 to 4.7** | 1.4 to 4.4 → **1.4 to 1.5** | up | up |
| `chin-tuck-with-head-lift` | left forefoot | 6.2 → **0.0** | 6.2 → **0.0** | 14.2 → **1.9** | 1.7 → **1.1** | 1.7 → **1.1** |
| `dead-bug-arm-lowering` | head | 2.9 → **0.0** | 9.5 to 13.5 → **6.6 to 10.6** | 4.4 → **1.5** | up | up |
| `dead-bug` | head | 2.9 to 3.1 → **0.0** | 9.5 → **6.4 to 6.6** | 4.4 to 4.7 → **1.5 to 1.6** | up | up |
| `foam-roller-banded-hip-traction` | left forefoot | 6.6 to 7.3 → **0.0 to 0.2** | 6.6 to 7.3 → **0.0 to 0.2** | 8.8 to 9.2 → **2.0 to 2.5** | 1.1 | up |
| `lower-trunk-rotations` | right forefoot, left forefoot | 1.4 to 6.7 → **0.0 to 1.6** | 1.4 to 6.7 → **0.0 to 1.6** | 0.0 to 14.1 → **0.0 to 1.9** | 3.1 to 14.2 → **0.9 to 14.2** | 3.1 to 14.0 → **0.9 to 14.0** |
| `offset-dead-bug-leg-reach` | left hand | 3.0 to 3.2 → **0.0** | 5.4 → **2.2 to 2.4** | 4.5 to 4.9 → **1.5 to 1.6** | up | up |
| `pilates-single-leg-circle` | left heel | 1.0 to 5.7 → **0.0** | 5.7 → **0.0** | 3.5 to 7.5 → **2.7 to 6.6** | 0.0 → **0.6** | up |
| `pnf-leg-d1` | left heel | 1.3 → **0.0** | 1.3 → **0.0** | 5.1 to 10.2 → **0.0 to 7.6** | 0.0 → **0.6** | 4.8 to up → **4.7 to up** |
| `pnf-leg-d2` | left heel | 1.3 → **0.0 to 0.4** | 1.3 → **0.0 to 0.4** | 9.2 to 10.2 → **0.0 to 1.1** | 0.0 → **0.4 to 0.8** | 18.8 to up → **24.6 to up** |
| `posterior-hip-capsule-stretch-lateral-pull` | left heel, low back | 0.0 to 5.8 → **0.0** | 6.4 to 6.5 → **0.0 to 0.4** | 4.7 to 7.1 → **1.3 to 5.1** | 0.0 to 0.1 → **0.5 to 0.9** | up |
| `single-knee-to-chest` | left forefoot | 5.7 to 8.6 → **-0.5 to 0.0** | 8.6 to 8.7 → **-0.5 to 0.0** | 13.5 to 14.5 → **7.9 to 8.7** | 1.7 → **0.7 to 1.0** | up |
| `supine-banded-long-axis-hip-distraction` | left heel | 6.5 → **0.0** | 6.5 → **0.0** | 8.4 → **1.8** | 0.0 → **0.5** | 0.0 → **0.5** |
| `supine-bent-knee-hip-flexion-pails-rails` | low back | 0.0 | 8.8 to 13.1 → **0.0 to 0.1** | 0.2 to 4.5 → **0.4 to 4.7** | 3.5 to 7.7 → **0.5 to 0.6** | up |
| `supine-chin-nod` | left forefoot | 6.2 → **0.0** | 6.2 → **0.0** | 14.2 → **1.9** | 1.7 → **1.1** | 1.7 → **1.1** |
| `supine-cross-body-reach` | left forefoot | 9.3 to 10.4 → **0.0** | 9.3 to 10.4 → **0.0** | 14.2 → **2.1** | 1.7 → **0.9 to 1.0** | 1.7 → **0.9 to 1.0** |
| `supine-hip-distraction-external-rotation` | left heel, right heel | 6.5 to 7.8 → **0.0 to 1.1** | 6.5 to 7.8 → **0.0 to 1.1** | 8.4 to 9.6 → **1.8 to 2.8** | 0.0 to 1.3 → **0.5 to 1.6** | 0.0 to 0.6 → **0.0 to 0.5** |
| `supine-hip-distraction-internal-rotation` | left heel, right heel | 6.5 to 7.0 → **0.0 to 0.2** | 6.5 to 7.0 → **0.0 to 0.2** | 6.3 to 8.4 → **0.0 to 1.8** | 0.0 to 0.4 → **0.5 to 0.8** | 0.0 to 0.2 → **0.0 to 0.7** |
| `supine-hip-distraction-slight-abduction` | left heel | 6.5 → **0.0** | 6.5 → **0.0** | 8.4 → **1.8** | 0.0 → **0.5** | 0.0 → **0.5 to 0.6** |
| `supine-knee-to-chest-inferior-pull` | left forefoot | 2.1 to 4.9 → **-1.4 to 0.0** | 6.6 → **1.7 to 4.0** | 4.6 to 10.5 → **1.5 to 5.7** | 1.1 | up |
| `supine-pelvic-tilt` | left forefoot | 6.2 to 6.6 → **0.0** | 6.2 to 6.6 → **0.0 to 3.5** | 12.8 to 14.2 → **1.8 to 3.6** | 1.7 → **1.0 to 1.1** | 1.7 → **1.0 to 1.1** |
| `supine-sciatic-knee-glide` | left hand | 4.1 → **0.0** | 5.4 → **0.0** | 5.7 → **1.7** | 0.0 → **0.5** | up |
| `supine-single-leg-stretch` | head | 2.1 to 3.0 → **0.0** | 5.8 to 6.0 → **2.8 to 3.8** | 4.2 to 6.9 → **1.5 to 4.0** | up | up |
| `supine-straight-leg-raise` | left forefoot | 6.2 → **0.0** | 6.2 → **0.0** | 8.0 to 12.1 → **0.0 to 4.3** | 1.7 → **1.1** | 12.0 to up → **0.6 to up** |
| `supported-supine-hip-distraction` | left forefoot | 6.6 to 7.2 → **0.0 to 0.5** | 6.6 to 7.2 → **0.0 to 0.5** | 8.4 to 9.0 → **1.8 to 2.3** | 1.1 | 0.1 to 0.7 → **0.5 to 1.0** |
| `tabletop-heel-tap` | left hand, right heel | 3.0 to 5.2 → **0.0** | 5.4 to 7.6 → **2.4** | 4.5 to 6.7 → **1.5** | up | 0.0 to up → **0.5 to up** |

![Both knees bent: the seven clips before and after, whole figure and close at the seat](hook-lying.jpg)

![The seven hip distraction clips before and after](distraction.jpg)

![One leg long: six clips before and after](one-leg-long.jpg)

![Both legs in the air: seven clips before and after](legs-up.jpg)

In each row the first pair is the whole figure from its left at floor level and the second pair is close at the seat. The pose reads the same. What changes is the band of light under the seat and thigh, which closes.

### What could not stay identical

Every start, end and held pose differs from the clip on main by the angles below, and the figure lies lower by the height it used to float. The largest single change is 3.9° at the neck.

| Clip | Change from the clip on main, degrees |
| --- | --- |
| `assisted-double-knee-to-chest` | neck +2.10 to +3.77 |
| `bent-knee-hollow-hold` | neck +0.00 to +1.27 |
| `chin-tuck-with-head-lift` | ankle L −0.88, ankle R −0.88, hip L +2.22, hip R +2.22, neck +0.49, whole body +0.86, shoulder L +1.45, shoulder R +1.45 |
| `dead-bug-arm-lowering` | neck +1.27 |
| `dead-bug` | neck +1.27 |
| `foam-roller-banded-hip-traction` | hip L +0.71, hip R +1.53 to +1.78, neck +2.17, shoulder L +0.59, shoulder R +0.59 |
| `lower-trunk-rotations` | ankle L −0.22 to +0.00, ankle R −0.22 to +0.00, hip L +0.00 to +1.99, hip R +0.00 to +1.99, neck +0.00 to +0.65, whole body +0.00 to +0.77, shoulder L +0.00 to +1.38, shoulder R +0.00 to +1.38 |
| `offset-dead-bug-leg-reach` | neck +1.27, shoulder L +0.40 |
| `pilates-single-leg-circle` | hip L −0.54, neck +3.39, whole body −0.63, shoulder L +0.03, shoulder R +0.03 |
| `pnf-leg-d1` | hip L +0.33 to +1.06, hip R +0.00 to +1.04, neck −0.63 to +0.25, whole body +0.12 to +0.58, shoulder L +0.17 to +0.59, shoulder R +0.17 to +0.59 |
| `pnf-leg-d2` | hip L +1.68 to +1.91, hip R +0.00 to +2.26, neck −1.72 to −1.44, whole body +1.01 to +1.16, shoulder L +0.98 to +1.11, shoulder R +0.98 to +1.11 |
| `posterior-hip-capsule-stretch-lateral-pull` | hip L −0.84 to +0.33, neck +2.26 to +3.73, whole body −0.85 to −0.08, shoulder L −0.20 to +0.50, shoulder R +0.06 to +0.70 |
| `single-knee-to-chest` | ankle L −0.09, hip L +0.16, neck +3.85, whole body −0.40 |
| `supine-banded-long-axis-hip-distraction` | hip L +0.46, hip R +0.46, neck +2.17, shoulder L +0.59, shoulder R +0.59 |
| `supine-bent-knee-hip-flexion-pails-rails` | hip L −2.25 to −1.41, neck +0.62 to +1.67, whole body −1.74 to −1.19 |
| `supine-chin-nod` | ankle L −0.88, ankle R −0.88, hip L +2.22, hip R +2.22, neck +0.49, whole body +0.86, shoulder L +1.45, shoulder R +1.45 |
| `supine-cross-body-reach` | ankle L −0.84, ankle R −0.84, hip L +1.61, hip R +1.61, low back +0.00 to +1.67, neck +3.08, whole body +0.30 |
| `supine-hip-distraction-external-rotation` | hip L +0.46, hip R +0.42 to +0.46, neck +2.17, shoulder L +0.59, shoulder R +0.59 |
| `supine-hip-distraction-internal-rotation` | hip L +0.46, hip R +0.44 to +0.46, neck +2.17, shoulder L +0.59, shoulder R +0.59 |
| `supine-hip-distraction-slight-abduction` | hip L +0.46, hip R +0.47 to +0.48, neck +2.17, shoulder L +0.59, shoulder R +0.59 |
| `supine-knee-to-chest-inferior-pull` | hip L +0.28 to +0.53, neck +0.69 to +1.53, shoulder L +0.14 to +0.40, shoulder R +0.14 to +0.40 |
| `supine-pelvic-tilt` | ankle L −0.88 to −0.52, ankle R −0.88 to −0.52, hip L +1.85 to +2.22, hip R +1.85 to +2.22, neck −3.91 to +0.49, whole body +0.86, shoulder L −1.98 to +1.45, shoulder R −1.98 to +1.45 |
| `supine-sciatic-knee-glide` | hip L +0.12, neck +2.52, whole body −0.18, shoulder L +0.50, shoulder R +0.50 |
| `supine-single-leg-stretch` | neck +1.27 |
| `supine-straight-leg-raise` | ankle L −0.36, hip L +1.06, hip R +1.00, knee R +2.00, neck +1.72, whole body +0.23, shoulder L +0.88, shoulder R +0.88 |
| `supported-supine-hip-distraction` | hip L +0.62 to +0.71, hip R +0.46, neck +2.17, shoulder L +0.59, shoulder R +0.59 |
| `tabletop-heel-tap` | hip R +0.00 to +0.58, neck +1.27, shoulder L +0.40, shoulder R +0.40 |

"Whole body" is the turn of the whole figure about its hips. Positive lowers the hips and negative lowers the head. A range means the amount differs between keys.

Differences that are more than a settling onto the floor:

- **`supine-pelvic-tilt`.** In the hold the head used to lift 9.4 and the hands 27.8 as the pelvis tucked. They now stay down, which takes 3.9° more neck extension and 2.0° less shoulder flexion in the hold than it had.
- **`supine-cross-body-reach`.** The low back bends 1.7° more at the top of the reach so the pelvis stays down while the shoulders lift. The head reaches 114 above the floor at the top, was 97.
- **`supine-straight-leg-raise`.** The working knee is 2° bent at every key, was straight, so the calf rests at the start and not the heel alone. The working heel starts 0.6 up, was 12.0, and reaches 502, was 513.
- **`supine-bent-knee-hip-flexion-pails-rails`.** The back was already down, but the head was propped 14 to 18 up and the long leg's heel 4 to 8. The figure turns 1.2° to 1.7° toward the head and the long leg's hip extends 1.4° to 2.3°.
- **`lower-trunk-rotations`.** Only the centre pose is changed. The pelvis is 108 high at the centre and 120 rolled onto one hip, so it now rises 12 as the knees drop to a side. It used to float at 119 to 121 throughout. The forefeet lift to 4.2 mid-roll, was 3.8.
- **`posterior-hip-capsule-stretch-lateral-pull`.** The pelvis rises 5.8 as the knee crosses the body, because the figure now rolls on its seat. It used to hang at one height.
- **`pnf-leg-d1` and `pnf-leg-d2`.** Each pose of the diagonal is laid down on its own, so the whole-body turn differs by up to 0.5° between keys and the pelvis moves 3.4 in height through the first diagonal. In the first diagonal the seat is 7.6 up at the top of the lift, where the figure lies on the skin of the low back.
- **`assisted-double-knee-to-chest`, `single-knee-to-chest` and `pilates-single-leg-circle`.** The back is down, but the seat stays up to 10 up with a knee drawn in. On this figure the skin of the low back bulges below the seat when the hip bends past 90°, and the figure lies on that.
- **`supine-knee-to-chest-inferior-pull`.** The foot is pinned, so the trunk is not set on the floor by itself. Between keys the low back dips 1.4 below the floor.
- **`foam-roller-banded-hip-traction`.** The right thigh sat 0.3 inside the roller and now sits 0.5 above it.

## Watched at normal speed

Each of the 27 clips was played at 1x in headless Chromium, once through and then with every phase looped twice, and filmed from the figure's left a little above the floor. The software renderer on the build machine draws a few frames a second, so the page clock was stepped 1/30 s per filmed frame and the viewer's own playback loop advanced the clip. Measured that way the clip ran at 0.99 of real speed in every clip and phase. Each sheet lays every third filmed frame of a loop over the others, so a part that moves leaves a trail and a part that is still stays sharp.

![Lower trunk rotations, whole and each phase, in stepped 1x playback](lower-trunk-rotations-playback.jpg)

![The straight leg raise, whole and each phase](supine-straight-leg-raise-playback.jpg)

- **Feet flat (7).** The trunk, the feet and the resting arms stay sharp in every phase. In the two chin clips only the head moves. In the pelvic tilt the head and hands no longer lift in the hold. In the cross-body reach the shoulders lift and the pelvis and feet stay put. In the straight leg raise the leg leaves the floor from the calf and heel together and comes back to the same place. In `lower-trunk-rotations` the knees sweep side to side and the pelvis rises 12 and settles again, 0.4 a frame at its fastest, which reads as rolling onto a hip and not as a bob.
- **Hip distraction (7).** The figure slides along the floor toward the head and back with the back, seat and heels level on it. The roller stays under the thigh. The pelvis changes height by 1.0 at most, in the turned-out clip.
- **One leg long (6).** The long leg and the trunk are still while the other leg works. The single-leg circle keeps its pelvis at one height through all 24 quarter-second phases. In the capsule stretch the pelvis rises 5.8 as the knee crosses, 0.1 a frame. The two diagonals start and end flat.
- **Legs in the air (7).** The low back stays down and the head stays down through the reaches. The heel tap touches and lifts without the trunk moving. In the hollow hold the pelvis rolls 7.4 as the knees move away, where it rolled 10.3. In the double knee to chest it settles 4.5 as the knees come in, where it used to hang at one height.

No pose jumps anywhere in whole-clip playback: the largest change in pelvis height between two filmed frames is 0.38. Looped phases snap at the loop point wherever a phase ends in a different pose than it starts, as they always have.

Still not as a coach would set it: the free arm in `supine-bent-knee-hip-flexion-pails-rails` hangs in the air, and `pnf-leg-d2` starts with its working heel 25 up. Both are listed under [Left](#left).

## Every other clip

The upper end of a seat range in a bridge clip is the hips starting to lift.

### Already resting

| Clip | Rests on | Back | Upper back | Seat | Left heel | Right heel |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `bent-knee-curl-up` | right forefoot | 0.2 to 2.4 | 0.2 to 2.4 | 1.8 | 0.8 | 1.2 |
| `bent-knee-fallout` | low back | 0.0 | 3.7 | 2.5 to 2.7 | 1.0 | 1.6 to 4.4 |
| `double-knee-fold` | low back, head | 0.0 to 0.4 | 3.0 to 9.0 | 1.2 to 4.2 | 2.4 to up | 2.4 to up |
| `dumbbell-arm-bar-roll` | head, low back | 0.0 to 0.6 | 4.2 to 6.5 | 2.4 to 3.2 | 1.0 to 2.0 | 1.0 to 2.0 |
| `eccentric-slider-hamstring-curl` | head, seat | 0.0 to 2.1 | 0.0 to 2.1 | 0.0 to 27.0 | 11.6 to 12.0 | 11.6 to 12.0 |
| `floor-get-up` | right forefoot | 0.9 to 2.0 | 0.9 to 4.8 | 1.0 to 1.1 | 1.0 | 1.1 |
| `floor-half-angel-fly` | upper back, seat | 0.0 to 2.8 | 0.0 to 2.8 | 0.0 to 0.5 | 0.2 to 0.7 | 0.2 to 0.7 |
| `floor-press-hover` | low back | 0.0 | 4.0 to 4.3 | 2.4 | 1.0 | 1.0 |
| `glute-bridge` | left forefoot | 1.0 to 2.0 | 1.0 to 2.0 | 3.2 to 28.8 | 0.0 | 0.0 |
| `banded-hip-abduction-bridge` | left forefoot | 1.2 to 2.0 | 1.5 to 2.0 | 3.2 to 28.8 | 0.0 | 0.0 |
| `head-and-knee-counter-rotation` | upper back, left forefoot | 0.0 to 0.1 | 0.0 to 0.1 | 0.2 to 2.3 | 0.1 to 0.5 | 0.0 to 0.5 |
| `heel-dig-with-block` | left forearm, upper back | 0.0 | 0.0 | 0.3 to 21.7 | up | up |
| `kettlebell-get-up-to-elbow` | right forefoot | 0.9 to 2.0 | 0.9 to 4.7 | 1.0 to 1.1 | 1.0 | 1.1 |
| `knees-up-cross-crunch` | upper back | 0.0 | 0.0 | 3.7 to 4.1 | up | up |
| `long-lever-heel-bridge` | left heel | 2.2 to 2.6 | 2.2 to 2.6 | 1.1 to 24.4 | 0.0 | 0.0 |
| `lumbar-roll-up` | left hand, left upper arm | 0.1 to 2.6 | 2.4 to 2.7 | 2.5 to 28.8 | 0.9 to up | 0.9 to up |
| `mini-wipers` | head, left forearm | 0.3 to 1.8 | 1.0 to 1.8 | 0.0 to 2.9 | up | up |
| `modified-curl-up` | right forefoot | 0.5 to 5.1 | 0.5 to 5.1 | 1.6 | 0.3 | 1.3 |
| `pelvic-roll-up-fly` | head | 0.2 to 1.2 | 0.4 to 1.3 | 3.6 to 28.9 | up | up |
| `reverse-crunch` | head | 1.2 to 1.4 | 1.2 to 1.4 | 3.3 to 24.0 | up | up |
| `short-arc-knee-extension` | upper back | 0.0 | 0.0 | 1.8 | 0.4 | 0.5 to up |
| `single-arm-floor-fly` | low back | 0.0 | 4.2 | 2.4 | 1.0 | 1.0 |
| `single-arm-floor-press` | low back | 0.0 | 3.6 to 3.7 | 2.4 | 1.0 | 1.0 |
| `single-arm-pullover-hold` | low back | 0.0 | 3.7 | 2.4 | 1.0 | 1.0 |
| `single-leg-heel-dig-bridge` | head | 0.8 to 1.4 | 1.4 | 2.6 to 25.2 | up | up |
| `supine-figure-four-stretch` | head, low back | 0.0 to 0.2 | 0.1 to 0.3 | 2.1 to 6.0 | 1.9 to up | up |
| `supine-hamstring-activation` | head | 0.8 to 1.4 | 1.4 | 2.6 to 25.2 | up | up |
| `supine-heel-slide` | upper back, right forefoot | 0.0 to 0.1 | 0.0 to 0.1 | 1.8 to 1.9 | 0.6 to 0.7 | 0.1 to 1.0 |
| `supine-march` | low back, left forefoot | 0.0 to 0.6 | 3.0 to 8.2 | 1.4 to 4.2 | 0.8 to 2.4 | 2.4 to up |
| `supine-pelvic-clock` | seat, low back | 0.0 to 1.3 | 0.7 to 1.7 | 0.0 to 4.6 | 0.6 to 1.1 | 0.6 to 1.1 |
| `supine-quad-set` | upper back | 0.0 | 0.0 | 1.8 | 0.6 | 0.1 to 10.5 |
| `supine-straight-knee-hip-flexion-pails-rails` | upper back, low back | 0.0 | 0.0 to 0.9 | 2.9 to 5.2 | 0.6 to 1.5 | up |
| `thoracic-twist-crunch` | low back | 0.0 | 0.4 to 0.5 | 2.0 | up | up |
| `turkish-get-up` | right forefoot | 0.9 to 2.0 | 0.9 to 4.7 | 1.0 to 1.1 | 1.0 | 1.1 |
| `wall-bridge` | left forefoot | -0.9 to 1.5 | 1.4 to 1.5 | 0.8 to 28.2 | 0.0 | 0.0 |
| `wall-hamstring-activation` | left forearm, upper back | 0.0 | 0.0 | 0.3 to 21.7 | up | up |
| `wide-to-supinated-floor-press` | low back | 0.0 | 4.0 to 7.0 | 2.4 | 1.0 | 1.0 |

The five clips from the fifth pass are in this table. `long-lever-heel-bridge` lies 2.2 to 2.6 up on its pinned heels, which is at the edge of what this pass repairs. `eccentric-slider-hamstring-curl` rests its heels on sliders 12 thick.

### Head and shoulders held up, or rocking

† The head is off the floor for the whole clip, so these are measured wherever the pelvis is down.

| Clip | Rests on | Back | Upper back | Seat | Left heel | Right heel |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `hollow-ankle-taps` † | low back | 0.0 | 4.8 to 9.5 | 11.8 to 12.2 | up | up |
| `pilates-double-leg-stretch` † | low back | 0.0 | 0.8 to 8.6 | 6.1 to 14.3 | up | up |
| `pilates-hundred` † | low back | 0.0 | 2.1 | 6.0 | up | up |
| `pilates-single-straight-leg-stretch` † | low back | 0.0 to 0.1 | 0.8 to 7.9 | 7.8 to 11.2 | up | up |
| `self-resisted-hamstring-hold-relax` † | low back | 0.0 | 0.5 | 5.6 | 0.9 | up |
| `floor-press-hover-abduction` † | upper back, low back | 0.0 to 1.4 | 0.0 to 8.6 | 0.4 to 6.8 | 0.8 to 1.2 | 0.8 to 1.2 |
| `hollow-rock` † | seat, upper back | 0.0 to 8.3 | 0.0 to up | 0.0 to 27.0 | up | up |
| `supine-lumbar-rolls` † | seat, low back | 0.0 to 23.4 | 47.7 to up | 0.0 to 11.5 | 0.1 to up | 0.1 to up |

The hollow holds and the curled positions lie on the low back with the seat 6 to 14 above it, as the knee-to-chest clips do. `floor-press-hover-abduction` rests its head on a block. `hollow-rock` and `supine-lumbar-rolls` rock on purpose.

### Left

| Clip | Rests on | Back | Upper back | Seat | Left heel | Right heel |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `alternating-leg-lifts` | low back, head | 0.0 to 0.3 | 10.2 to 16.5 | 1.2 to 3.9 | 0.8 to up | 0.8 to up |
| `stability-ball-dead-bug` | low back | 0.0 to 0.1 | 16.5 | 1.8 to 2.1 | up | up |
| `supine-hip-capsular-car` | left forefoot, low back | 0.0 to 0.8 | 12.6 to 12.8 | 1.3 to 2.9 | 0.9 to 1.1 | up |
| `supine-serratus-punch` | low back | 0.0 | 7.3 to 8.9 | 2.4 | 1.0 | 1.0 |
| `leg-led-segmental-roll` | seat, head | 1.9 to 5.5 | 5.4 to 7.2 | 0.0 to 7.8 | 0.0 to up | 0.7 to 30.4 |
| `supine-to-prone-segmental-roll` | head, left heel | 3.1 to 3.6 | 5.9 to 7.1 | 0.0 to 7.8 | 0.0 to 33.0 | 0.8 to 28.6 |
| `pilates-roll-up` | seat | 3.3 to 3.5 | 3.3 to 7.0 | 0.0 | 0.4 | 0.4 |
| `balance-platform-band-bridge` | left forearm | -2.4 to 1.3 | 0.8 to 1.3 | 0.8 to 30.0 | up | up |
| `banded-glute-bridge` | left forearm | -1.3 to 1.0 | 0.6 to 1.0 | 0.5 to 29.2 | 0.0 | 0.0 |
| `hip-flexion-twist-bridge` | left forearm, right forearm | -1.2 to 2.5 | 0.4 to 2.5 | 0.0 to 27.3 | 0.0 to 0.1 | 0.0 to up |

- **Low back down, upper back up.** `alternating-leg-lifts`, `stability-ball-dead-bug`, `supine-hip-capsular-car` and `supine-serratus-punch` lie on the low back with the upper back 7 to 17 above the floor. Closing that gap tips the figure 1.1° to 2.4° and brings the chin 5° to 11° toward the chest, which shows at the head. The same gap, 0.5 to 11, is left in the seven repaired clips with both legs in the air. It is the first of the [options](../supine-rest-options/README.md).
- **The two segmental rolls and `pilates-roll-up`** start with the arms overhead, lying on the seat and the heels with the upper back 5 to 7 up. It is the same gap from the other end, and their rolls are keyed densely against that pose, so they wait for the same pick.
- **Three bridges** press the forearms 1 to 2.4 into the floor at rest. That is [an earlier decision](../bridge-top-position.md) about where the arms sit and is unchanged.
- **`supine-bent-knee-hip-flexion-pails-rails`** holds its free left arm level in the air, 131 to 135 above the floor. Laying it down re-poses the arm. It is the second of the options.
- **`pnf-leg-d2`** starts with the working heel 25 up and the calf on the floor, as posed.

### Prototypes

| Clip | Rests on | Back | Upper back | Seat | Left heel | Right heel |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `supported-supine-ankle-pump-bent-knee` | head | 1.0 | 7.1 | 4.4 | 0.3 | up |
| `supported-supine-ankle-pump-straight-leg` | head | 1.0 | 7.1 | 4.4 | 0.3 | up |
| `supported-supine-common-fibular-glide` | left forefoot | 1.0 | 7.1 | 4.4 | 0.3 | up |

These carry the `prototype` tag and are unchanged. They show the same gap under the upper back.

### Never on the floor

`barbell-bench-press`, `dumbbell-bench-press`, `incline-barbell-bench-press`, `incline-dumbbell-bench-press`, `bench-fly-stretch-rotations`, `bench-passive-external-rotation` and `heel-supported-dumbbell-pullover` lie on a bench. `bench-bridge-march`, `elevated-bridge-march`, `hip-thrust` and `single-hip-step-bridge` rest the shoulders or the feet on a bench or step. `upper-back-foam-roll` lies on a roller. `bridge-march` and `hamstring-bridge-walkout` hold the hips up for the whole clip, and `crab-reach` is on its hands and feet.

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/supine-rest.test.mjs
```

The 27 tests added to `supine-rest.test.mjs` fail on the clips from main and pass on these. Each plays its clip at every key, frame and half frame and holds the lowest skin of the back within 2 of the floor, the seat within 6 where the seat rests, and each resting heel within 3. The six tests from the fifth pass are unchanged.
