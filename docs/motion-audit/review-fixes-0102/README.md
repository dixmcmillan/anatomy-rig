# Four pose fixes

Four clips posed a movement in a way the exercise does not work. Each sheet below shows the clip before (top row) and after (bottom row) from the same views. Lengths are in millimetres and angles in degrees unless a unit is given.

## Seated internal rotation lift-off

![Seated lift before and after, from the front at rest and in the hold, and from three quarters in the hold](seated-hip-ir-liftoff.jpg)

Both hands pressed on top of a dowel in front of the face, and the block between the knees rode up and tipped as the right knee lifted.

- **The dowel is gone. Each palm presses down on a block beside the hip.** The shoulder sits 583 above the bench and the arm measures 474 from shoulder to wrist, so a flat palm cannot reach the bench, and the floor is out of reach from a 440 bench. Fingertips alone would reach the bench but carry no load. A 100 block under each palm leaves the elbows 30° bent at rest and 22° in the hold. The bench is 800 wide, was 560, to carry the two blocks.
- **The right thigh turns about its own length.** The foot unweights in the first 0.4 s, then only the hip rotation and shin turn change until 5.1 s. The hip rotates 36° inward, was 32°, so the ankle still rises without the knee lifting.

| | Before | After |
| --- | ---: | ---: |
| Knee block travel over the rep | 23.4 | 5.0 |
| Knee block travel from 0.4 to 5.1 s, while the shin turns | 19.7 | 1.7 |
| Knee block tilt | 10.9° | 1.9° |
| Right knee travel over the rep | 53.3 | 9.2 |
| Spread of the knee spacing | 12.5 | 3.0 |
| Right ankle rise | 102.5 | 86.8 |
| Lowest skin of the right foot in the hold | 90.0 | 65.6 |
| Block off the right knee, at most | 1.6 | 8.7 |
| Block off the left knee, at most | 1.4 | 1.3 |
| Block inside either knee, at most | 1.6 | 1.8 |
| Either palm off its block, at most | n/a | 0.0 |

The 5.0 of block travel is the foot unweighting: the right knee rises 9 and the block, drawn midway between the thighs, follows by half. The block then stays within 1.7 while the shin turns.

**Still open.** The inner knee is narrower across the turned joint than across the resting one, so a block that stays put stands up to 8.7 off the right knee at the end of the turn. The viewer draws the block midway between the thighs, so closing that gap means moving the block again. The block test allows 9.5 on the right knee of this clip and 2 everywhere else. The trunk also rises 7 as the thigh turns on the bench, was 4.

## Half-kneeling hip extension

![Half-kneeling hip extension before and after from the right side](half-kneeling-hip-extension.jpg)

The pelvis tucked 4° during the same 2 s as the forward shift, so the tuck could not be seen.

- **The tuck has its own beat.** From 0 to 2 s the pelvis rolls under by 19° (7° forward tilt to 12° back) with the thigh vertical and the knee still. It holds from 2 to 3 s. The shift forward runs from 3 to 5 s with the tuck kept.
- **The phases name it.** Tuck, Hold the tuck, Shift forward, Hold, PAILs, RAILs, Release. The clip is 13 s, was 10 s.
- **The hands rest on the hips**, was hanging at the sides. The right arm hid the pelvis from the side, and a hand on the hip turns with it.

| | Before | After |
| --- | ---: | ---: |
| Pelvis roll before the shift starts | 0° | 19° |
| Pelvis roll by the end of the shift | 4° | 19° |
| Kneeling knee travel during the tuck | n/a | 0.0 |
| Kneeling knee travel during the shift | 11.3 | 10.8 |

**Still open.** The start pose carries 7° of forward pelvic tilt so the tuck has somewhere to come from. It reads as a slightly arched low back at 0 s.

## Half-kneeling pole shoulder opener

![Pole shoulder opener before and after from the right side and the front](half-kneeling-pole-shoulder-opener.jpg)

The figure gripped a pole out to its right at shoulder height and turned the chest away from it. A pole that only stands on the floor cannot hold a sideways pull.

- **The pole stands in front of the right shoulder and the palm rests on its top.** It is 1.16 m tall and starts 0.56 m ahead of the hips.
- **The figure presses down and leans the chest forward under the hand.** The trunk leans from 8° to 28°, the hips ease back 118 over the kneeling knee, and the arm stays long. The angle between the upper arm and the trunk opens from 135° to 167°.
- **The cues, goal and watch points say the same**: press straight down, bring the chest forward and down, do not lean or turn away.

| | Before | After |
| --- | ---: | ---: |
| Trunk turn away from the pole | 21° | 0° |
| Trunk lean forward | -2° | 8° to 28° |
| Upper arm to trunk | 89° to 91° | 135° to 167° |
| Elbow bend | 24° to 20° | 18° to 17° |
| Hand travel on the pole | 0.1 | 0.1 |
| Kneeling knee travel, fore and aft | 0.0 | 2.1 |
| Kneeling knee travel, sideways | 0.0 | 9.3 |

The clip is 6.8 s, was 3.8 s: 2.4 s into the lean, a 2 s hold and 2.4 s back. The lean has a key every 0.4 s because the front leg has to be solved at each step to keep the kneeling knee in place.

**Still open.** The kneeling knee creeps 9.3 sideways as the hips ease back. The fingers reach past the pole top and stay flat.

## Supine straight-knee hip flexion

![Supine straight-knee hold before and after from a custom camera, close from the head end and from above](supine-straight-knee-hip-flexion.jpg)

In the hold the right hand hovered beside the thigh with the fingers splayed, the wrist bent back and the elbow held up in the air.

- **The hand wraps the outer thigh.** The palm sits on the outside of the thigh, the fingers curl round the back and the thumb stays on the outside.
- **The arm rests.** The elbow drops out to the side and the wrist is close to straight.

| At 2.47 s | Before | After |
| --- | ---: | ---: |
| Nearest hand skin to the thigh | 17.1 | 4.1 |
| Wrist bend | 65° | 31° |
| Elbow height above the floor | 296 | 180 |
| Middle fingertip, out to the side of the thigh's centre line | 165 | 27 |
| Hand vertices inside the leg | 0 | 0 |

**Still open.** The tips of the thumb and index finger nearly meet in front of the thigh.

## Reproduce

```sh
make build
node --test scripts/audit/knee-blocks.test.mjs scripts/audit/ball-hand-contacts.test.mjs \
  scripts/audit/lift-before-sliding.test.mjs scripts/audit/floating-knees.test.mjs \
  scripts/audit/seat-curl.test.mjs scripts/audit/supine-rest.test.mjs
```
