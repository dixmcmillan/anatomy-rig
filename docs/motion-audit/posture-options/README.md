# Posture fixes: seven clips, options and result

**The picks are applied.** These are batches P2, P3 and P5 from the [second pass](../library-coverage.md#fix-batches). Each fix changes posture or support, so the maintainer chose from rendered options first.

| Clip | Pick | Before | After |
| --- | --- | --- | --- |
| [`supported-hinge-rotation-reach`](#supported-hinge-rotation-reach) | **B**, right foot under the middle of the bench | 182 off balance | 0 |
| [`dumbbell-suitcase-march`](#dumbbell-suitcase-march) | **B**, hips over each foot, feet under the hips | 148 off balance | 0 |
| [`kickstand-hip-hinge`](#kickstand-hip-hinge) | **B**, hips back, feet hip width | 73 off balance | 0 |
| [`mini-wipers`](#mini-wipers) | **C**, head down, arms resting overhead | Head 67 up, hands 14 to 149, 165 off balance | Head 0 to 1, hands 0 to 3, 0 off balance |
| [`supine-to-prone-segmental-roll`](#supine-to-prone-segmental-roll) | **B**, forehead on the floor | Head 19 up, hips 18, thighs 12 to 14 | Head 1, hips 8, thighs 0 |
| [`leg-led-segmental-roll`](#leg-led-segmental-roll) | **B**, head turned as before | Hips 20 up, thighs 15 to 17 | Hips 8, thighs 0 |
| [`prone-press-up`](#prone-press-up) | **A**, forehead on a folded towel | Hips 21 up, thighs 18, head 58 | Hips 8 to 9, thighs 0 to 1, head on the towel |

Sizes are in mm. "Off balance" is the distance from the estimated centre of mass to the edge of the skin touching a support, at the worst key, frame or half frame. 0 means the mass is over the support. "Across" is hip adduction. Left and right are the figure's.

Phases, cues, times and muscle highlights are unchanged. Each section shows the result first, then the options it was picked from. In the option sheets and tables, "Current" is the old clip.

## Changes since the options were rendered

- **Kickstand hands.** The hips bend further now, which pushed the right fingers 11 into the thigh and the left hand 5. Both hands were refitted. They rest on the hips, at most 3 deep at any half frame.
- **Reach elbows.** A stricter scan that includes the middle of the upper arm found the right arm 20 inside the ribs in option B. The option table missed that. Both elbows now sit further out, up to 37 for the right one in the hold, and clear the ribs. The hands did not move.

## Text

One line changed, in the setup of `prone-press-up`. It is still a draft.

- Before: "Lie face down with your palms beside your shoulders and elbows pointing back."
- After: "Lie face down with your forehead on a folded towel, your palms beside your shoulders and elbows pointing back."

## Tests

All run at every key, frame and half frame, and all fail on the old clips.

- [Standing support](../../../scripts/audit/standing-support.test.mjs): the three P2 clips stay over what touches the floor or bench, and the march carries the hips over each standing foot.
- [Supine support](../../../scripts/audit/supine-curl.test.mjs): `mini-wipers` rests its head, ribs and both hands, and stays balanced.
- [Face-down floor](../../../scripts/audit/face-down-floor.test.mjs): the press-up throughout, and both rolls while they pause face down. These three allow the hips 9 up, where the other clips allow 6.

## P2. Weight beside or ahead of the foot

### supported-hinge-rotation-reach

![Before and after](supported-hinge-rotation-reach-before-after.jpg)

The options:

![Current and options A and B at the start and in the hold](supported-hinge-rotation-reach.jpg)

| | Current | A. Hips over the foot, same stance | B. Foot under the middle of the bench |
| --- | ---: | ---: | ---: |
| Most off balance | 182 | 1 | **0** |
| Pelvis left of the right ankle, start to hold | 185 to 368 | 55 to 70 | 45 to 65 |
| Right foot moved in | 0 | 0 | 140 |
| Whole body turned left | 0° | 9 to 17° | 0° |
| Right hip across | none | 2 to 10° | 5 to 14° |
| Right knee bend | 26° | 22° | 22° |
| Left heel sweep to the left | 411 | 130 | 248 |
| Left hip below the right in the hold | 42 | 42 | 42 |
| Right upper arm inside the ribs | 0 | **23** | 20, [since fixed](#changes-since-the-options-were-rendered) |

- Both hands keep their places on the bench. The left elbow still bends 83 to 87° in the hold (94° now).
- In both, the heel sweeps less because the hips no longer swing left with it. The leg keeps its angle to the pelvis.
- A has to turn the whole body to keep the hands where they are. That hides most of the sweep.
- **Text:** nothing becomes untrue. A weakens "the left heel sweeps out to the left".

### dumbbell-suitcase-march

![Before and after](dumbbell-suitcase-march-before-after.jpg)

The options:

![Current and options A and B at six moments of the march](dumbbell-suitcase-march.jpg)

| | Current | A. Same stance | B. Feet under the hips |
| --- | ---: | ---: | ---: |
| Most off balance, body alone | 148 | 4 | **0** |
| Most off balance, 16 kg bell and 70 kg person | 190 | 10 | **0** |
| Feet apart | 347 | 348 | 200 |
| Hips travel side to side | 0 | 355 | 211 |
| Fastest sideways hip speed | 0 | 1.2 m/s | 0.7 m/s |
| Standing hip across | none | 7 to 9° | 7 to 10° |
| Standing knee bend | 7° | 14 to 19° | 14 to 19° |
| Foot slide near the floor | 39 | not reported | not reported |
| Closest bell to a leg | 54 | 45 | 51 |

- This uses the method from the suitcase step repair ([#390](https://github.com/dixmcmillan/anatomy-rig/pull/390)): hips over the standing foot, trunk upright, shoulders level, foot lifted before it swings.
- The weight crosses while both feet are down, for a quarter of a second on each side of 0 and 1.6 s. The unloading heel comes up first. The knee lifts to the same hip and knee angles as now.
- The free arm stays out to the side as it is today.
- **Text:** nothing becomes untrue.

### kickstand-hip-hinge

![Before and after](kickstand-hip-hinge-before-after.jpg)

The options:

![Current and options A and B at the start and the bottom](kickstand-hip-hinge.jpg)

| At the bottom | Current | A. Same stance | B. Feet hip width |
| --- | ---: | ---: | ---: |
| Most off balance | 73 | **0** | **0** |
| Hips behind the front ankle | 37 | 140 | 140 |
| Feet apart, sideways | 407 | 426 | 238 |
| Weight on the front foot, estimated | falls ahead of both feet | 77% | 72% |
| Left hip bend, knee bend | 73°, 18° | 77°, 20° | 77°, 20° |
| Back hip opens sideways | 6° | 18° | 6° |
| Right fingers inside the thigh | 2 | **15** | **11** |

- Trunk lean is the same 56° in all three.
- The back hip now bends 25 to 29° more as the hips travel back, so the right fingers press into the thigh at the bottom. That hand has [since been refitted](#changes-since-the-options-were-rendered).
- **Text:** nothing becomes untrue.

## P3. Head and arms hang

### mini-wipers

A later pass [rested the arms down and out from the sides](../floor-prop-review/README.md#mini-wipers) and changed the swing. This section records the earlier pick.

![Before and after](mini-wipers-before-after.jpg)

The options:

![Current and options A, B and C from the side, above and the head end](mini-wipers.jpg)

| | Current | A. Arms out | B. Hands by the hips | C. Arms overhead |
| --- | ---: | ---: | ---: | ---: |
| Most off balance | 165 | **0** | **0** | **0** |
| Head above the floor | 67 to 68 | 0 to 1 | 0 to 1 | 0 to 1 |
| Ribs | 5 to 21 | 1 to 2 | 1 to 2 | 0 |
| Hands | 14 to 149 | 0 to 4 | 0 to 3 | 0 to 3 |
| Head moves to each side | 173 | 0 | 0 | 0 |
| Feet sweep to each side | 203 | 205 | 205 | 209 |
| Low back side bend | 0° | 20° of 30° | 20° of 30° | 20° of 30° |
| Trunk twist | 14° | 0° | 0° | 0° |

- **The whole trunk swings today.** A resting head would be dragged 173 along the floor. In all three options the head, shoulders and hands stay still, and the low back side-bends to let the pelvis turn. The pelvis and leg sweep is as before.
- C was added because it is the only option that matches the setup text.
- **Text that A and B make untrue**, from the setup: "Reach your arms overhead."

## P5. Face down in a roll or press

All options use the [face-down setup](../face-down-setup/README.md) already chosen: pelvis tipped 4°, hips bent 4°, knees 9°, tops of the feet down. They differ only at the head. "Hips" is the lowest skin on the pelvis and upper thighs, as the audit measured it.

### supine-to-prone-segmental-roll

![Before and after](supine-to-prone-segmental-roll-before-after.jpg)

The options:

![Current and options A and B face down and on the way down](supine-to-prone-segmental-roll.jpg)

| Face down | Current | A. Forehead on a towel | B. Forehead on the floor |
| --- | ---: | ---: | ---: |
| Head | 19 | on the towel | 1 |
| Nose | 22 | 23 | 8 |
| Hips | 18 | 8 | 8 |
| Thighs | 12 to 14 | 0 | 0 |
| Neck and head bend | −1°, turned 16° | −1° | 17° |

- In A the arms clear the towel by 72 during the roll. It still asks the head to land on a small target.
- **Text:** nothing becomes untrue. A would need the towel mentioned, and this clip has no setup line yet.

### leg-led-segmental-roll

![Before and after](leg-led-segmental-roll-before-after.jpg)

The options:

![Current and options A and B face down and on the way down](leg-led-segmental-roll.jpg)

| Face down | Current | A. Forehead on a towel | B. Head turned as now |
| --- | ---: | ---: | ---: |
| Head | 0 | on the towel | 1 |
| Nose | 15 | 23 | 21 |
| Hips | 20 | 8 | 8 |
| Thighs | 15 to 17 | 0 | 0 |
| Neck bend, turn | 5°, 36° | −1°, 0° | 16°, 36° |
| Right forearm inside the towel, 8.5 s | | **15** | |

- A would need a different arm path or towel position before it could be used.
- **Text that A makes untrue:** "Finish face down with the head turned, then unwind." in the description, and the cue "Turn head left."

### prone-press-up

![Before and after](prone-press-up-before-after.jpg)

The options:

![Current and options A and B at the start, halfway and the top](prone-press-up.jpg)

| | Current | A. Forehead on a towel | B. Forehead on the floor |
| --- | ---: | ---: | ---: |
| Hips, start | 21 | 8 | 8 |
| Hips, top | 21 | **9** | **9** |
| Thighs | 17 to 18 | 0 to 1 | 0 to 1 |
| Head, start | 58 | on the towel | 1 |
| Nose, start | 61 | 23 | 8 |
| Lowest ribs, top | 90 | 108 | 108 |
| Elbow bend, start (limit 145°) | 143° | 140° | 140° |
| Low back extension, top (limit 30°) | 29° | 29° | 29° |

- The hips stay down as the chest rises. The chest goes a little higher because the trunk starts tipped up 4°, not because the back bends more.
- The palms sit 36 closer to the hips, still beside the shoulders, which gives the elbows a little room.
- **Text:** nothing becomes untrue. The setup line [now mentions the towel](#text).

## Near a limit

- Tops-down feet use the full 50° of ankle plantarflexion in every P5 option, as in the 14 clips already repaired.
- Both rolls already reach 178 to 180° of shoulder flexion, limit 180°. The options do not change that.
- In the rolls, the last part of the turn is written as `pelvis_rotation_left`, which reaches its −90° limit face down. It is the same roll, and it leaves the pelvis free to tip the 4°.
- No P2 or P3 option has an angle within 2° of a limit.

## What these sheets cannot show

- They are stills and measurements. Playback was not watched.
- The sheets and tables use the Original figure. The [figure build check](../../figure-builds.md) passes for the press-up and the kickstand, the two clips here that offer other builds. In the press-up, Female frame's thighs hang up to 18 above the floor near the top.
- Balance uses standard segment masses. The bell is counted only where the table says so.
- The skin does not squash, so "hips 8" with the thighs at 0 is the resting pose of the chosen setup.
