# Wall ball squat and banded lunge, re-authored

**Two clips showed a different exercise from the one their names describe. Both are re-authored.** `stability-ball-hover-squat` is now a squat against a ball on a wall. `lunge-lateral-hip-distraction` is now a kneeling lunge in which the hand guides the banded knee in and out.

The squat's ball was fixed in place at first. It now [rolls down the wall and back up](#the-ball-rolls). The squat sizes in the first table are from the fixed ball, and the later section gives the current ones.

Sizes are in mm over every key, frame and half frame unless a time is given.

## stability-ball-hover-squat

![Before and after from the right side and from an oblique view, at the start, half way down and at the bottom](stability-ball-hover-squat-before-after.jpg)

Before, the ball sat on the floor behind the heels and the hips hovered above it. The exercise is a wall squat with the ball behind the back.

- **Setup.** A 550 ball sits between the low back and a wall, with its centre 900 up. That is 54 above the hip joints at the start. The feet are hip-width apart and the ankles are 319 ahead of the hips, so the body leans back into the ball.
- **Movement.** The knees bend from 12° to 90° and the hips lower 275. The shins finish 14° forward of upright and the trunk stays upright. The arms reach forward as the hips lower.
- **Hold.** The low position is held for 2 s against the ball. Lowering and standing take 2 s each. The clip was 3.8 s with a 0.6 s pause and is now 6 s.

| | Before | After |
| --- | ---: | ---: |
| Wall | none | 968 behind the ankles |
| Ball | 450, on the floor | 550, centre 900 up, touching the wall |
| Back to the ball | hips 22 above it at the closest | 4 to 9 pressed in |
| Where the ball touches the back, above the hip joints | no contact | 30 at the start, 345 at the bottom |
| Nearest arm, head or leg to the ball | leg, over 40 | upper arm 116 |
| Heels and toes above the floor | 1 | 1 |
| Ankles move | 0 | 0 |

The hips also move up to 30 toward the wall and back on the way down, because the ball passes over the curve of the low back.

### The ball rolls

![Before and after from the right side, an oblique view and close on the ball, at the start, half way down and in the hold](stability-ball-hover-squat-rolling-before-after.jpg)

At first the ball was fixed, because only a `foam_roller` could `travel`. The back slid down a still ball, which ended behind the lower shoulder blades, about 137 too high. The maintainer picked a ball that rolls.

**What a real ball does.** The wall holds the back of the ball still and the back carries the front of it down. So the centre comes down half as far as the back does, and the ball turns as it goes. The trunk keeps its angle in this clip, so the back comes down as far as the hips.

**What the clip does now.** A `stability_ball` takes the same `travel` keys as a roller, and `"travel_axis": "up"` runs them up and down the wall behind it. The ball has one travel key for every pose key. Each is half the hip drop at that key, to the nearest 0.1.

| | Fixed ball | Rolling ball |
| --- | ---: | ---: |
| Hips lower | 275 | 289 |
| Ball centre comes down | 0 | 144.5 |
| Ball centre above the hip joints, start to bottom | 54 to 329 | 54 to 199 |
| Ball turns | 0° | 30° |
| Back to the ball | 4 to 9 pressed in | 8 to 9 pressed in |
| Ball to the wall | touching | touching |
| Ball travel against half the hip drop | 137 apart at the bottom | 0.3 apart at most |
| Nearest arm, head or leg to the ball | upper arm 116 | thigh 141 |
| Knee bend at the bottom | 90° | 90° |
| Shins forward of upright at the bottom | 14° | 12° |
| Hip bend at the bottom | 74° | 76° |
| Ankles ahead of the hips, start and bottom | 319, 326 | 319, 347 |
| Hold | 2 s | 2 s |

- **The pose is the one that was approved.** The start is unchanged. The knees follow the same path to 90° and the hold is the same 2 s. The ankle and hip angles of the other keys moved by up to 2.5° to keep the back on the ball where it now sits, because the ball meets a lower part of the back.
- **The hips sit 21 closer to the wall at the bottom.** They move 32 toward the wall by 1.7 s and finish 28 closer than they started. With the fixed ball they moved 30 and came most of the way back.
- **The ball visibly turns.** It has no logo or valve, but its eleven seam rings tip 30° with it. The close row of the picture shows them level at the start and tipped in the hold.
- **The ball does not slip on the wall.** Its turn is its travel divided by its radius at every sample. Against the back it is within 0.6 of rolling without slipping.

![One loop played at normal speed in a 1366 by 768 desktop window, paused for each still](stability-ball-hover-squat-rolling-desktop.jpg)

![One loop played at normal speed in a 390 by 844 phone window, paused for each still](stability-ball-hover-squat-rolling-phone.jpg)

Both sheets are the viewer app in headless Chromium with software rendering. The clip was played at 1× from the right side and paused for each still, so each label is the viewer's own clock. A second, uninterrupted loop drew 126 frames on the desktop size and 134 on the phone size, and the clip clock never advanced more than 0.05 s between two frames. Software rendering ran slower than real time (24 s and 17 s for the 6 s loop), so this shows the order and the framing of what is drawn. It does not show how smooth it looks on a real device.

**What this does not model.** The ball stays a rigid sphere, so it does not squash where the back presses 8 to 9 into it. The nearest skin to the ball jumps from the low back to the ribs late in the lowering, because the ball spans the hollow of the low back. The half-as-far rule assumes the back is upright where it touches the ball.

To look for yourself, open the viewer at `?motion=stability-ball-hover-squat&t=0&view=side_right`, `?motion=stability-ball-hover-squat&t=1&view=side_right`, `?motion=stability-ball-hover-squat&t=3&view=side_right` and `?motion=stability-ball-hover-squat&t=3&view=three_quarter`.

## lunge-lateral-hip-distraction

![Before and after from the left side, an oblique view and the front](lunge-lateral-hip-distraction-before-after.jpg)

Before, the figure stood in a short split stance with the rear heel lifted and dipped into a half lunge with both arms held up in front. The rear knee stayed 246 or more above the floor. The band was right: a cuff high on the front thigh, pulled outward from an anchor beside that leg.

### What the sources show

| Source | What it describes | What this clip takes from it |
| --- | --- | --- |
| [Squat University, Fixing Hip Impingement](https://squatuniversity.com/2017/10/21/fixing-hip-impingement/) | A kneeling lunge with the working hip forward and the band as high on the thigh as it goes. The hand pulls the forward knee across the body and back, slowly, with no pinch at the front of the hip. | The position, the banded leg, the hand on the knee and the knee moving in and back. |
| [Rehab Hero, Distracted Hip Internal Rotation](https://rehabhero.ca/exercise/distracted-hip-internal-rotation) | The front leg of a kneeling split stance, a band around the upper thigh anchored beside the body, and the hand guiding the knee toward the midline while the hip relaxes. | The anchor beside the banded leg and a passive move inward. |
| [Movement Redefined, Lateral Distraction](https://movementredefinedaz.com/exercises-library/lateral-distraction/) | Half kneeling with the knee nearest the anchor up and the band close to the hip joint. Step away to take up slack, press the knee inward with the hand, then drive it back out with the hip muscles. | The active move back out, and the hip muscles highlighted only then. |
| [Physitrack, Lateral hip self mobilisation](https://us.physitrack.com/home-exercise-video/lateral-hip-self-mobilisation) | Half kneeling with the band on the front hip and an outward pull, rocking forward and back. | Nothing new. The [half-kneeling clip](../../../motions/half-kneeling-lateral-hip-distraction.json) already shows this version. |
| [Reiman and Matheson, 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3811738/) | A sideways pull kept up while lunging or squatting, with the leg nearest the anchor banded. It gives no detail for the lunge and notes there is no direct evidence that self-mobilization works. | The pull direction. The text makes no claim about results. |

The videos on these pages could not be played, so the reading rests on their text and still images.

### Where they disagree

- **Position.** Every detailed description has the back knee on the floor. A standing lunge under the band is mentioned only in passing, so the clip now kneels.
- **Movement.** About half the sources rock forward and back and half move the knee in and out with the hand. Neither is clearly more common. The half-kneeling clip already rocks, so this one moves the knee.
- **Anchor height.** The sources range from the floor to hip height. The anchor is level with the cuff, as in the other lateral clips.
- **Banded leg.** One source bands the rear leg for a hip flexor stretch. That is a different drill.

### What changed

- **Position.** The right knee, shin and the top of the right foot rest on the floor. The left foot is flat, 503 ahead of the right knee. The left knee bends 106° with the shin 11° forward, and the right thigh slopes 18° back. The trunk is upright.
- **Hands.** The left hand rests on the outside of the left thigh just above the knee. The right arm hangs.
- **Movement.** From over the foot, the knee moves 72 toward the midline in 2 s, pauses for 1 s, opens 110 to finish 38 outside its start, pauses, and returns. The pelvis and the left foot stay still.
- **Band.** The anchor is level with the cuff and square to the body. The band is 793 to 827 long and is longest with the knee in.

| | Before | After |
| --- | ---: | ---: |
| Rear knee above the floor | 246 or more | 0 |
| Rear foot | on its toes, heel 35 up | on its top, 2 to 4 up |
| Front heel and toes above the floor | 1 | 1 |
| Front foot moves | 0 | 2 |
| Front knee, sideways of the ankle | 51 to 32 inside | 60 inside to 50 outside |
| Pelvis moves | 187 down, 103 forward, 40 sideways | 0 |
| Band slope | 3° down to 7° up | level |

A pinned foot keeps the knee over it, so the left foot is posed and not pinned. Each key's hip, knee and ankle angles are solved to hold the foot in place.

## Checks

- `make validate` passes with no cue warnings on either clip.
- The main scan (`node scripts/audit/run.mjs` with both IDs) raises no flags.
- `node scripts/audit/arm-depth.mjs --distal-trunk` reads 0 for the squat and 4 for the lunge, where the upper arm meets the ribs.
- [`balls-domes-straps.test.mjs`](../../../scripts/audit/balls-domes-straps.test.mjs) now checks the back on the ball, the ball on the wall and both feet. Since the ball rolls, it reads where the viewer draws the ball at every key, frame and half frame, and also checks that the ball comes down half as far as the hips and turns without slipping on the wall. [`half-kneeling-stretches.test.mjs`](../../../scripts/audit/half-kneeling-stretches.test.mjs) checks the lead foot and the knee's travel. `kneeling-feet.test.mjs` covers the rear shin and foot.
- Each clip was played once at normal speed in the viewer and read frame by frame.
- Not run: a rebuild of the whole library. Only these two clips and the other clips in the ball tests were compiled, so the audit tests for the rest of the library did not run here.

![The squat played once at normal speed from the right side, ten stills a second](stability-ball-hover-squat-playback.jpg)

![The lunge played once at normal speed from the front, seven or eight stills a second](lunge-lateral-hip-distraction-playback.jpg)

## Picks for the maintainer

1. **Lunge position and movement.** Applied: kneeling, knee in and out. The other options are the forward rock, which repeats the half-kneeling clip, or the old standing lunge with a fuller stance and depth.
2. **Lunge library position.** Its entry in the catalog moves from Standing to Half kneeling.
3. **Squat ball.** First applied: a fixed ball that is right at the start. Picked since: a ball that travels, [now built](#the-ball-rolls).
4. **Squat depth and hold.** Applied: knees to 90° and a 2 s hold.
