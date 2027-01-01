# Six clips on balls, domes and straps

**All six clips now rest on what they should rest on.** These are batches U1 to U4 from the [clips balance cannot judge](../library-coverage.md#fix-batches-for-the-80). Only the motion files changed. Phases, cues, times, muscle highlights and teaching text are the same.

Sizes are in mm over every key, frame and half frame. "Off balance" is the distance from the estimated centre of mass to the edge of the support. Negative is inside the ball or dome.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [`stability-ball-hover-squat`](#u1-stability-ball-hover-squat) | Most off balance | 63 | **0** |
| | Closest the seat gets to the ball | 45 | **22** |
| [`balance-dome-myotatic-crunch`](#u2-balance-dome-myotatic-crunch) | Pelvis to the dome | 43 to 47 | **1 to 2** |
| | Low back to the dome | 28 to 31 | **-11 to -9** |
| [`prone-ball-hip-car`](#u3-prone-ball-hip-car) | Most off balance | 123 | **0** |
| | Hands above the floor | 16 | **0** |
| | Left foot above the floor | 42 | **4** |
| [`kneeling-suspension-triceps-extension`](#u4-feet-in-kneeling) | Feet above the floor | 44 | **4 to 5** |
| [`quadruped-overhead-band-row`](#u4-feet-in-kneeling) | Feet above the floor | 42 | **4** |
| [`prone-ball-shoulder-car`](#u4-feet-in-kneeling) | Feet above the floor | 41 | **4** |

## Picks to review

U1, U2 and U3 change posture or support. The maintainer was away and asked for the recommended option to be applied, then reviewed. **Option A is applied in all three.** No option makes any text untrue.

### U1. stability-ball-hover-squat

![Before and after](stability-ball-hover-squat-before-after.jpg)

![Current pose and options A, B and C at the bottom](stability-ball-hover-squat-options.jpg)

| At the bottom | Current | A. Lean and reach | B. Lean, hands stay in | C. Knees forward and reach |
| --- | ---: | ---: | ---: | ---: |
| Most off balance | 63 | **0** | **0** | **0** |
| Seat to ball | 45 | 22 | 19 | 21 |
| Trunk lean | 21° | 38° | 52° | 29° |
| Hip bend | 97° | 110° | 126° | 98° |
| Knee bend | 98° | 99° | 101° | 105° |
| Ankle bend (limit 40°) | 22° | 27° | 27° | 36° |

**Why A:** reaching forward is a common way to sit back without falling, and it avoids an extreme lean or ankle bend. B folds the trunk close to the thighs. C uses most of the ankle bend the figure has.

- **The ball is 450 wide instead of 412** and sits 74 further forward, under the hips. At the old size the seat would clear it by about 65. The other way to close the gap is a deeper squat.
- The arms start where they did and reach as the hips go back.
- The legs clear the ball by more than 40 throughout.

### U2. balance-dome-myotatic-crunch

A later pass [moved the seat to the floor](../floor-prop-review/README.md#balance-dome-myotatic-crunch), close to option C. This section records the earlier pick.

![Before and after](balance-dome-myotatic-crunch-before-after.jpg)

![Current pose and options A, B and C, lying back and curled](balance-dome-myotatic-crunch-options.jpg)

| | Current | A. Low back on the crown | B. Pelvis on the crown | C. Seat on the floor |
| --- | ---: | ---: | ---: | ---: |
| Pelvis to the dome | 43 to 47 | **1 to 2** | -5 to -4 | 27 to 29, seat on the floor |
| Low back to the dome | 28 to 31 | **-11 to -9** | -11 to -10 | -16 to -10 |
| Mid back to the dome, lying back | 1 to 3 | -7 to -3 | 32 to 53 | -8 to -3 |
| Back arch at the start, low and upper | 0°, 12° | 6°, 14° | 6°, 9° | 12°, 15° |
| Curl at the top, low and upper | 25°, 31° | 20°, 31° | 20°, 31° | 12°, 28° |
| Head above the floor at the start | 103 | 46 | 84 | 320 |

**Why A:** it is the only option where the pelvis, low back and mid back all lie on the dome at the start, so the upper back really extends over it as the description says. In B the mid back hangs in the air. C is closer to a reclined sit-up.

- The pelvis stays in place, tipping back 4° as the ribs curl. The low back never leaves the dome.
- The low back presses in up to 11. The chest on the ball in `prone-ball-shoulder-car` presses in 17.
- The hips sit 28 lower and the dome 59 closer to the feet. The arms point almost straight up at the top, as before.

### U3. prone-ball-hip-car

![Before and after](prone-ball-hip-car-before-after.jpg)

![Current pose and options A, B and C at 2.3 seconds](prone-ball-hip-car-options.jpg)

| | Current | A. Palms beside the ball | B. Palms wide | C. Palms ahead of the ball |
| --- | ---: | ---: | ---: | ---: |
| Most off balance | 123 | **0** | **0** | **0** |
| Palms above the floor | 78, fingertips 16 | **0** | **0** | **0** |
| Elbow bend | 91° | 39° | 18° | 28° |
| Wrists ahead of the shoulders | 87 | 13 | 9 | 136 |
| Wrists apart | 580 | 557 | 697 | 517 |

**Why A:** the hands land under the shoulders with soft elbows, which is where a person would put them. B and C need straighter arms for no gain in balance.

- "Most off balance" counts the skin on the floor and on the ball. With A the figure is balanced on the hands and left leg alone, without the ball.
- The trunk, ball and right leg circle are unchanged. The left shin and foot also come down, as in U4.

## U4. Feet in kneeling

![Before and after for each clip, with a close view of the foot](feet-before-after.jpg)

**Cause.** The foot pointed only 35 to 40°, so the toes were the lowest part of it. The solver lifts the ankle to make room for the toes, and the shin then slopes up from the knee. That slope lifts the toes too, which left the whole foot in the air.

**Fix.** The ankle now points 46° of the 50° limit, the midfoot bends 24° and the sole turns outward 6°. The shin and the top of the foot lie along the floor. The hip and knee angles and the pelvis position now match the solved pose, so the trunk stays within 0.3 of where it was.

**Since refitted.** The [solver fix](../kneeling-feet.md#four-clips-refitted) lets the toes rest too, with the midfoot bent 18° instead of 24°. The sizes and pictures here are from before it.

- The toes are 12 to 16 up and the calf side of the shin 10 to 12. The instep touches first because the skin does not squash.
- The straps keep their length and both hands keep their places.

## Near a limit

- The right knee in `prone-ball-hip-car` starts at 144° of 145°, and the right shoulder in `quadruped-overhead-band-row` reaches 177° of 180°. Both were like that before.
- No changed angle is within 2° of a limit, in any option.

## Still open

- **26 other clips kneel with the feet 26 to 46 up**, for the same reason. `cat-cow` and `lumbar-cat-stretch` are the highest. [Since fixed](../kneeling-feet.md), except one that kneels on a pad.
- In the lying-back pose of the crunch, the head hangs 46 above the floor with nothing under it. The text does not ask for head support.
- These are stills and measurements of the Original figure. Playback was not watched.

## Tests

[balls-domes-straps.test.mjs](../../../scripts/audit/balls-domes-straps.test.mjs) checks balance, ball and dome contact, palms, shins and feet at every key, frame and half frame. All seven tests fail on the old clips.
