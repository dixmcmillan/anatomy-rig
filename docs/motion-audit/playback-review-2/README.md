# Second playback review: what changed since the first

**66 of the 72 clips look right in motion. Two need a fix and four have a minor hitch.** This review plays every clip whose motion changed after the [first one](../playback-review/README.md), every clip that kneels on a pinned shin, every clip with a thigh band, and two with the new towel.

| Verdict | Clips |
| --- | ---: |
| Needs a fix | 2 |
| Minor | 4 |
| Looks right | 66 |

- **Needs a fix:** [`kettlebell-goblet-squat`](#kettlebell-goblet-squat) and [`modified-90-90-liftoff-rollover`](#modified-90-90-liftoff-rollover). Each has a small timing fix that was tried on a scratch copy.
- **Minor:** [`floor-get-up`](#floor-get-up), [`loaded-bird-dog`](#loaded-bird-dog), [`banded-farmer-side-steps`](#banded-farmer-side-steps) and [`banded-v-steps`](#banded-v-steps).
- **The recent changes caused none of these.** All six hitches were already there at `17f128a`, where the first review ended.
- **Pinned shins and feet hold.** None pops between keys, in the compiled clips or in the Studio solver.
- **The band and the towel hold.** The band never flickers or cuts into a thigh, and the towel stays under the forehead.

No motion file changed in the review itself. The [follow-up](#follow-up-fixes) lists the fixes made since. Left and right are the figure's.

## Needs a fix

### kettlebell-goblet-squat

**The squat stops dead at the bottom.** The body speeds up for most of the way down. It is still dropping at about 0.6 m/s one frame before the bottom at 1.65 s, and one frame later nothing moves.

![Eight frames in a row from the left side. The head falls by the same amount each frame, then is still against a fixed line](kettlebell-goblet-squat-bottom.jpg)

- **Cause.** The key at 1.65 s uses `ease_in`, which arrives at top speed.
- **Fix.** Use `smooth` on that key. The largest change in speed falls from 300 to 65 mm/s and the top speed stays at 0.63 m/s. Poses and times are the same.

### modified-90-90-liftoff-rollover

**The first turn snaps the legs round.** Both legs go from folded to nearly upright between 2.3 and 2.6 s. The right foot reaches 2.4 m/s, and the hips drop 31 mm and bounce back 15 mm. The other three turns make the same move at up to 1.7 m/s.

![Every frame from 2.23 to 2.67 s, from the front](modified-90-90-liftoff-rollover-turn.jpg)

- **Cause.** The first turn has 1.1 s, from 2.1 to 3.2 s. The other three have 1.6 s each, and the last of them was given that in #413.
- **Fix.** Give it 1.6 s too: move every key from 3.2 s on by 0.5 s and set the length to 10.2 s. The largest change in speed falls from 1,258 to 512 mm/s and the top speed from 2.35 to 1.72 m/s. The hips still dip, but no faster than in the other turns.

## Minor

### floor-get-up

**The way down rushes.** From half kneeling, the figure plants the left hand, sweeps the leg through and sits in 1.6 s. The same moves take 2.6 s on the way up. The right hand and left foot reach 3.0 to 3.3 m/s against 1.8, in four bursts with near stops between them.

![A frame every 0.1 s from 8.1 to 9.6 s](floor-get-up-return.jpg)

**Fix.** Stretch the keys from 8.1 to 9.7 s by 1.6 times and move the later ones by 0.96 s. In a trial the top speed fell from 3.2 to 2.0 m/s, and the largest change in speed on the way down from 1,166 to 675 mm/s.

### loaded-bird-dog

**The lifted knee drops back to the floor before it reaches.** It rises 64 mm by 1.0 s, sinks to 2 mm at 1.53 s, then goes up and back. The return does the same at 4.9 s. From the default side the planted leg hides most of it.

![The left knee from the left side. It is clear of the floor at 1.0 s and almost on it at 1.5 s](loaded-bird-dog-knee.jpg)

**Fix.** Copy the small hip shift that [`bird-dog`](../../../motions/bird-dog.json) already has: `pelvis_rotation_left` 5.7, `lumbar_rotation_left` -5.7 and `hip_abduction_R` 8.7 on the keys from 1.0 to 5.3 s. In a trial the knee never came closer than 35 mm on the way out. The hand and shin contacts need a check after the edit.

### banded-farmer-side-steps

**The planted knee snaps back.** As the right foot leaves the floor, the left knee moves back 33 mm in 0.13 s and stops at 0.30 s, then creeps forward again. The right knee does the same at 3.37 s. It shows from the side and hardly at all from the default front view.

![The left knee from the side, every frame from 0.20 to 0.43 s, against a fixed line](banded-farmer-side-steps-knee.jpg)

**Fix.** The planted leg is almost straight at the step keys. Bend that knee 10° more at 0.3, 2.7, 3.37 and 5.75 s, with 5° more at the hip and ankle. In a trial the knee moved back 8 mm instead of 33, and the largest change in speed fell from 772 to 524 mm/s.

### banded-v-steps

**The stepping foot moves in straight lines with hard corners.** It is the same pattern as the side steps, with every key after the first `linear`. The foot rises, slides at one height and drops, and the corners at 0.30 and 2.70 s change its speed by more than 0.5 m/s in a frame. The planted knee moves back only 18 mm here.

No small edit clears it. Bending the planted knee 5° more takes the corner at 0.30 s from 541 to 421 mm/s but leaves the one at 2.70 s. `smooth` on every key takes the worst to 409 but raises the top speed from 0.74 to 0.94 m/s. A curved foot path, as in [speed changes](../speed-changes.md), would suit both step clips.

## Pinned shins and feet

**All 43 clips that pin a shin hold at every key, frame and half frame.** The compiled clips and the live solver were both measured.

![Shins and feet close up in six clips, eight moments each. They stay flat and in place](kneeling-feet.jpg)

- **No pops.** In the kneeling and hands-and-knees clips, no shin or foot changes speed by more than 9 mm/s in a half frame.
- **Nothing cuts in.** Kneeling shins on the floor stay between 1.1 mm under and 2.6 mm above the floor, and refitted toes within 0.6 mm of it. In seated 90/90 clips the trailing foot sits a steady 2 to 5 mm under, which does not show. `bench-shoulder-flexion-pails-rails` and `half-kneeling-dowel-paddle` rest on a mat or pad about 20 mm up, as before.
- **Some skin rolls.** The shin contact moves 21 mm in `quadruped-rock-back`, 17 in `quadruped-wrist-extension-pails-rails` and 13 in `half-kneeling-ankle-dorsiflexion-pails-rails`. The knee skin rolls as the thigh leans. It moves and returns smoothly.
- **Two clips swap legs.** In `modified-90-90-liftoff-rollover` and `shin-box-switch` the shins lift and land on purpose, and the seat slides about 110 mm as the pelvis rolls across.
- **The Studio matches.** The live pose is within 1 mm of the compiled clip in 39 of the 43. The largest gap is 5.5 mm, in the upper arm of the rollover at 9.32 s, mid turn. No shin or planted foot is involved.

## Thigh band

**The band follows both thighs in all twelve clips.** Its outline moves at most 3.4 mm a frame against the thigh it lies on, in the side steps. No more than 0.3 mm of skin passes through it, and it stays within 7.3 mm of the outer thigh.

![The goblet squat close up on Original and Fuller. The band lies flat on both thighs](thigh-band.jpg)

- **Second build.** `kettlebell-goblet-squat` is the only one of the twelve that offers another build in the viewer. On Fuller the band behaves the same, moving at most 2.9 mm a frame.
- **The mesh slides, the band does not.** Points of the band mesh run up to 33 mm along the surface in one frame. The strip has one plain colour, so this cannot be seen.

## Towel

**The towel stays under the forehead for the whole rep** in `prone-w-raise` and `prone-block-swimmer`. In `prone-press-up` the head leaves it and comes back down on it.

![The towel under the forehead at eight moments in each clip](towel.jpg)

## Every clip

"Why" gives the reason a clip is here: its motion file changed, it pins a shin, or it has the band or the towel. Speed is the fastest point on the skin. "Largest change" is how much one point's speed changes across a single baked frame, with its time. Contact height and slide cover every declared contact in the clip except a hand closed round a pole. A dash means it declares none that the scan can measure. Heights of 19 to 21 mm are shins on a mat or pad.

| Clip | Why | Verdict | In motion | Top speed (m/s) | Largest change (m/s, at s) | Contact height (mm) | Most slide (mm) |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| [`kettlebell-goblet-squat`](../../../motions/kettlebell-goblet-squat.json) | band | **Needs a fix** | The whole body is still dropping at about 0.6 m/s when it reaches the bottom at 1.65 s, then stops dead. [Strip](#kettlebell-goblet-squat) | 0.63 | 0.30 at 1.65 | -0.1 to 0.0 | 0.5 |
| [`modified-90-90-liftoff-rollover`](../../../motions/modified-90-90-liftoff-rollover.json) | motion, shin | **Needs a fix** | The first turn snaps the legs round from 2.3 to 2.6 s. The other three turns are slower. [Strip](#modified-90-90-liftoff-rollover) | 2.37 | 1.25 at 2.38 | -3.1 to 13.9 | 107.0 |
| [`banded-farmer-side-steps`](../../../motions/banded-farmer-side-steps.json) | band | **Minor** | The planted knee snaps back 33 mm by 0.30 s, then creeps forward. Same on the other leg at 3.37 s. [Strip](#banded-farmer-side-steps) | 0.81 | 0.77 at 0.32 | -0.2 to 0.1 | 0.5 |
| [`banded-v-steps`](../../../motions/banded-v-steps.json) | band | **Minor** | The stepping foot rises, slides and lands in straight lines with hard corners, clearest at 0.30 and 2.70 s. [Notes](#banded-v-steps) | 0.74 | 0.54 at 0.32 | -0.1 to 0.1 | 0.5 |
| [`floor-get-up`](../../../motions/floor-get-up.json) | motion | **Minor** | The way down rushes from 8.1 to 9.7 s, at up to 3.3 m/s against 1.8 on the way up. [Strip](#floor-get-up) | 3.29 | 1.08 at 8.42 | - | - |
| [`loaded-bird-dog`](../../../motions/loaded-bird-dog.json) | motion, shin | **Minor** | The lifted knee drops back to 2 mm above the floor at 1.53 s, and again on the return. [Strip](#loaded-bird-dog) | 1.08 | 0.10 at 5.28 | 0.0 to 0.0 | 0.0 |
| [`90-90-front-hip-er-lift-off`](../../../motions/90-90-front-hip-er-lift-off.json) | shin | Looks right | A small even lift. The trailing shin stays put. | 0.13 | 0.01 at 1.48 | -2.4 to 0.0 | 6.5 |
| [`90-90-hip-pails-rails`](../../../motions/90-90-hip-pails-rails.json) | shin | Looks right | The lean goes in and out evenly. The seat rolls with it. | 0.42 | 0.04 at 4.45 | -5.1 to 0.5 | 21.0 |
| [`90-90-rear-hip-ir-lift-off`](../../../motions/90-90-rear-hip-ir-lift-off.json) | shin | Looks right | A small even lift of the back foot. | 0.10 | 0.01 at 0.06 | 0.0 to 0.6 | 11.7 |
| [`90-90-rear-hip-ir-pails-rails`](../../../motions/90-90-rear-hip-ir-pails-rails.json) | shin | Looks right | The trunk turns in and back evenly, both shins stay down. | 0.21 | 0.02 at 0.06 | -4.3 to 0.5 | 0.1 |
| [`alternating-loaded-seated-calf-raise`](../../../motions/alternating-loaded-seated-calf-raise.json) | band | Looks right | Heels rise and lower in turn. The band follows the thighs. | 0.18 | 0.02 at 1.02 | -2.4 to 0.7 | 6.2 |
| [`balance-dome-myotatic-crunch`](../../../motions/balance-dome-myotatic-crunch.json) | motion | Looks right | The head now rests back on the dome between reps and lifts in one arc. | 1.11 | 0.08 at 0.05 | 0.0 to 0.0 | 0.0 |
| [`balance-platform-band-bridge`](../../../motions/balance-platform-band-bridge.json) | band | Looks right | Even lift and lower. The band stays flat. | 0.31 | 0.09 at 0.95 | - | - |
| [`banded-ankle-plantarflexion`](../../../motions/banded-ankle-plantarflexion.json) | motion | Looks right | The foot points and returns evenly. The roller stays under the calf. | 0.11 | 0.01 at 0.06 | - | - |
| [`banded-glute-bridge`](../../../motions/banded-glute-bridge.json) | band | Looks right | Even lift and lower. The band stays flat. | 0.21 | 0.05 at 2.95 | 0.0 to 0.0 | 0.1 |
| [`banded-hip-abduction-bridge`](../../../motions/banded-hip-abduction-bridge.json) | band | Looks right | Lift, open, close and lower join smoothly. The band widens with the knees. | 0.17 | 0.05 at 1.02 | 0.0 to 0.0 | 0.1 |
| [`banded-seated-hip-abduction-hold`](../../../motions/banded-seated-hip-abduction-hold.json) | band | Looks right | A slow even opening. The band widens with the knees. | 0.07 | 0.01 at 0.06 | 0.0 to 0.0 | 3.3 |
| [`banded-single-leg-carry-hip-thrust`](../../../motions/banded-single-leg-carry-hip-thrust.json) | band | Looks right | An even hinge on one leg. The band bridges the gap between the thighs. | 0.32 | 0.03 at 0.05 | 0.0 to 0.0 | 0.2 |
| [`banded-twist-squat`](../../../motions/banded-twist-squat.json) | band | Looks right | Squat and turn flow to both sides. The band tilts with the thighs. | 0.63 | 0.09 at 3.12 | -0.1 to 0.0 | 0.6 |
| [`bench-prayer-stretch`](../../../motions/bench-prayer-stretch.json) | motion, shin | Looks right | The hands fold back evenly. The elbow skin rolls on the bench but does not lift. | 0.69 | 0.27 at 1.62 | -1.0 to 1.4 | 20.8 |
| [`bench-shoulder-flexion-pails-rails`](../../../motions/bench-shoulder-flexion-pails-rails.json) | shin | Looks right | Slow and even. The shins rest still on the mat. | 0.14 | 0.01 at 0.06 | -0.1 to 20.7 | 0.3 |
| [`bird-dog`](../../../motions/bird-dog.json) | shin | Looks right | The knee lifts, clears the floor and reaches in one path. | 0.72 | 0.07 at 0.48 | 0.0 to 0.3 | 0.2 |
| [`cat-cow`](../../../motions/cat-cow.json) | motion, shin | Looks right | The back rounds and arches evenly, hands and shins still. | 0.31 | 0.04 at 1.55 | 0.0 to 0.6 | 4.0 |
| [`dumbbell-suitcase-march`](../../../motions/dumbbell-suitcase-march.json) | motion | Looks right | The feet lift and lower in one curve now. The brief stop at the top is gone. | 1.28 | 0.44 at 1.27 | -0.1 to 0.0 | 0.2 |
| [`frog-hip-ir-pails-rails`](../../../motions/frog-hip-ir-pails-rails.json) | motion, shin | Looks right | Slow and even, all four contacts stay down. | 0.09 | 0.01 at 0.06 | -1.1 to 0.0 | 0.4 |
| [`half-kneeling-ankle-dorsiflexion-pails-rails`](../../../motions/half-kneeling-ankle-dorsiflexion-pails-rails.json) | shin | Looks right | The body glides forward and back. The kneeling shin rolls on its knee. | 0.20 | 0.02 at 1.98 | -1.0 to 0.0 | 13.3 |
| [`half-kneeling-ankle-rock`](../../../motions/half-kneeling-ankle-rock.json) | shin | Looks right | An even rock. The kneeling shin stays flat. | 0.09 | 0.01 at 0.06 | -0.8 to 0.0 | 6.3 |
| [`half-kneeling-dowel-paddle`](../../../motions/half-kneeling-dowel-paddle.json) | shin | Looks right | The pole sweeps down and up evenly. The knee is on a pad, so the toes hang. | 0.75 | 0.08 at 1.38 | 0.0 to 18.9 | 0.0 |
| [`half-kneeling-hip-extension-pails-rails`](../../../motions/half-kneeling-hip-extension-pails-rails.json) | shin | Looks right | A slow even shift, shin and foot flat. | 0.08 | 0.01 at 0.06 | -1.1 to 0.0 | 10.7 |
| [`half-kneeling-pole-shoulder-opener`](../../../motions/half-kneeling-pole-shoulder-opener.json) | shin | Looks right | The trunk turns away and back. Hand, foot and shin hold. | 0.21 | 0.02 at 1.38 | -0.4 to 0.0 | 0.0 |
| [`hip-flexion-twist-bridge`](../../../motions/hip-flexion-twist-bridge.json) | motion | Looks right | The foot jump is gone and the roll is one path. | 1.00 | 0.11 at 1.18 | 0.0 to 0.1 | 1.2 |
| [`hip-hinge-reverse-lunge`](../../../motions/hip-hinge-reverse-lunge.json) | motion | Looks right | The step back and the return are smooth now. | 0.89 | 0.26 at 0.27 | 0.0 to 0.2 | 0.5 |
| [`incline-dumbbell-bench-press`](../../../motions/incline-dumbbell-bench-press.json) | motion | Looks right | The weights lower and press evenly. Small steps in speed at the keys do not show. | 0.45 | 0.24 at 0.62 | 0.0 to 0.0 | 0.1 |
| [`kickstand-hip-hinge`](../../../motions/kickstand-hip-hinge.json) | motion | Looks right | Standing up now eases out of the pause. | 0.65 | 0.06 at 1.48 | 0.0 to 0.1 | 0.1 |
| [`kneeling-ball-thoracic-cars`](../../../motions/kneeling-ball-thoracic-cars.json) | shin | Looks right | The ball circles evenly with both palms on it. Shins and feet stay flat. | 0.49 | 0.04 at 4.85 | - | - |
| [`kneeling-downdog-roll-up`](../../../motions/kneeling-downdog-roll-up.json) | shin | Looks right | The roll up and down is brisk but even. Shins and feet stay flat. | 1.38 | 0.52 at 1.62 | - | - |
| [`kneeling-overhead-lift-off`](../../../motions/kneeling-overhead-lift-off.json) | motion, shin | Looks right | A small even lift. Shins, feet and the other hand hold. | 0.15 | 0.01 at 0.05 | 0.0 to 0.1 | 0.0 |
| [`kneeling-suspension-triceps-extension`](../../../motions/kneeling-suspension-triceps-extension.json) | motion, shin | Looks right | The body leans out and back in one line, shins flat. | 0.29 | 0.03 at 0.05 | 0.0 to 0.2 | 2.0 |
| [`knees-up-cross-crunch`](../../../motions/knees-up-cross-crunch.json) | motion | Looks right | Lift, reach and lower flow to both sides. The head comes down gently. | 1.15 | 0.13 at 1.25 | - | - |
| [`lumbar-cat-stretch`](../../../motions/lumbar-cat-stretch.json) | motion, shin | Looks right | A small slow curl, hands and shins still. | 0.08 | 0.01 at 1.38 | 0.0 to 0.6 | 4.0 |
| [`lumbar-locked-thoracic-segmentation`](../../../motions/lumbar-locked-thoracic-segmentation.json) | shin | Looks right | The upper back curls and lifts in turn without a hitch. | 0.24 | 0.05 at 5.98 | 0.0 to 0.1 | 0.1 |
| [`one-arm-kneeling-scapular-push-up`](../../../motions/one-arm-kneeling-scapular-push-up.json) | shin | Looks right | A small even press on the block. | 0.13 | 0.01 at 0.05 | 0.1 to 0.3 | 0.1 |
| [`prone-ball-hip-car`](../../../motions/prone-ball-hip-car.json) | motion, shin | Looks right | The leg circles in one path. The kneeling shin and foot hold. | 1.06 | 0.08 at 4.55 | 0.0 to 0.0 | 0.0 |
| [`prone-ball-shoulder-car`](../../../motions/prone-ball-shoulder-car.json) | motion, shin | Looks right | A long slow arm circle both ways. Both shins stay flat. | 0.63 | 0.36 at 18.77 | 0.1 to 0.1 | 0.0 |
| [`prone-block-swimmer`](../../../motions/prone-block-swimmer.json) | towel | Looks right | The arms sweep evenly. The towel stays under the forehead. | 0.98 | 0.09 at 1.38 | - | - |
| [`prone-press-up`](../../../motions/prone-press-up.json) | motion, towel | Looks right | The chest rises and lowers evenly now. The towel stays on the floor as the head leaves it. | 0.38 | 0.08 at 3.40 | 0.0 to 0.0 | 0.1 |
| [`prone-w-raise`](../../../motions/prone-w-raise.json) | towel | Looks right | A small even lift. The towel stays under the forehead. | 0.09 | 0.01 at 0.06 | - | - |
| [`quadruped-arm-reach`](../../../motions/quadruped-arm-reach.json) | shin | Looks right | The arm reaches and returns evenly. Shins and hand hold. | 0.30 | 0.03 at 1.98 | 0.0 to 0.3 | 0.0 |
| [`quadruped-bench-shoulder-stretch`](../../../motions/quadruped-bench-shoulder-stretch.json) | motion, shin | Looks right | The chest sinks and rises evenly. | 0.09 | 0.01 at 0.05 | -0.2 to 0.1 | 7.7 |
| [`quadruped-cervical-retraction`](../../../motions/quadruped-cervical-retraction.json) | shin | Looks right | A very small glide of the head. Everything else is still. | 0.05 | 0.00 at 0.06 | 0.0 to 0.3 | 0.0 |
| [`quadruped-dumbbell-shoulder-extension`](../../../motions/quadruped-dumbbell-shoulder-extension.json) | motion, shin | Looks right | The arm lifts and lowers evenly. | 0.49 | 0.07 at 0.05 | 0.0 to 0.1 | 0.0 |
| [`quadruped-hip-capsular-cars`](../../../motions/quadruped-hip-capsular-cars.json) | shin | Looks right | The shin swings out and across in one path. | 0.91 | 0.15 at 2.02 | 0.0 to 0.3 | 0.0 |
| [`quadruped-hip-cars`](../../../motions/quadruped-hip-cars.json) | shin | Looks right | The leg circles both ways without a hitch. | 0.96 | 0.10 at 7.52 | 0.0 to 0.3 | 0.0 |
| [`quadruped-hip-sweep`](../../../motions/quadruped-hip-sweep.json) | motion, shin | Looks right | The leg lifts and sweeps evenly each way. | 0.40 | 0.03 at 2.58 | 0.0 to 0.5 | 0.0 |
| [`quadruped-knee-to-elbow`](../../../motions/quadruped-knee-to-elbow.json) | shin | Looks right | The knee folds, draws in and clears the floor. | 0.81 | 0.18 at 1.31 | 0.0 to 0.3 | 0.2 |
| [`quadruped-leg-extension`](../../../motions/quadruped-leg-extension.json) | shin | Looks right | The knee lifts, clears the floor and reaches in one path. | 0.72 | 0.07 at 0.48 | 0.0 to 0.3 | 0.2 |
| [`quadruped-overhead-band-row`](../../../motions/quadruped-overhead-band-row.json) | motion, shin | Looks right | The pull arcs up and back evenly. | 1.25 | 0.11 at 0.78 | 0.0 to 0.2 | 0.0 |
| [`quadruped-rock-back`](../../../motions/quadruped-rock-back.json) | shin | Looks right | An even rock. The shins roll 21 mm on the knee skin and the feet stay flat. | 0.16 | 0.01 at 0.06 | 0.0 to 2.6 | 21.4 |
| [`quadruped-scapular-cars`](../../../motions/quadruped-scapular-cars.json) | shin | Looks right | The shoulder blades circle slowly. Hands and shins hold. | 0.11 | 0.02 at 2.02 | 0.0 to 0.3 | 0.1 |
| [`quadruped-scapular-push-up`](../../../motions/quadruped-scapular-push-up.json) | shin | Looks right | A small even press. | 0.05 | 0.01 at 0.06 | 0.0 to 0.1 | 0.1 |
| [`quadruped-wrist-extension-pails-rails`](../../../motions/quadruped-wrist-extension-pails-rails.json) | shin | Looks right | The lean goes in and out evenly. The shins roll 17 mm on the knee skin. | 0.11 | 0.01 at 1.98 | -1.1 to 0.3 | 17.0 |
| [`scapular-protraction-pails-rails`](../../../motions/scapular-protraction-pails-rails.json) | shin | Looks right | Almost still, as meant. Nothing drifts. | 0.04 | 0.00 at 0.06 | 0.0 to 0.3 | 0.1 |
| [`seated-banded-calf-raise`](../../../motions/seated-banded-calf-raise.json) | band | Looks right | Both heels rise and lower evenly. The band stays flat. | 0.13 | 0.01 at 0.05 | -2.4 to 3.3 | 7.3 |
| [`seated-shin-grab-stretch`](../../../motions/seated-shin-grab-stretch.json) | motion, shin | Looks right | The hands move from grip to grip at an easy pace now. | 1.16 | 0.22 at 5.02 | -3.5 to 6.4 | 18.0 |
| [`shin-box-switch`](../../../motions/shin-box-switch.json) | shin | Looks right | Brisk but even turns, a clean rise and sit. The feet sweep the floor as the legs swap. | 1.91 | 0.59 at 2.22 | -3.2 to 9.7 | 114.1 |
| [`short-arc-knee-extension`](../../../motions/short-arc-knee-extension.json) | motion | Looks right | The shin straightens and lowers evenly over the roller. | 0.24 | 0.03 at 0.10 | - | - |
| [`stability-ball-hover-squat`](../../../motions/stability-ball-hover-squat.json) | motion | Looks right | Even down and up. The seat stops just above the ball. | 0.72 | 0.09 at 1.38 | -0.1 to 0.0 | 0.3 |
| [`supine-lumbar-rolls`](../../../motions/supine-lumbar-rolls.json) | motion | Looks right | The body now rocks back along the floor and returns in one roll. | 0.84 | 0.10 at 2.15 | - | - |
| [`supported-shoulder-er-pails-rails`](../../../motions/supported-shoulder-er-pails-rails.json) | motion, shin | Looks right | Slow and even. Hand and shins hold. | 0.06 | 0.01 at 0.05 | 0.0 to 0.2 | 3.0 |
| [`thoracic-twist-crunch`](../../../motions/thoracic-twist-crunch.json) | motion | Looks right | Turn and reach flow to both sides. The head comes down gently. | 1.00 | 0.12 at 2.28 | - | - |
| [`tripod-get-up`](../../../motions/tripod-get-up.json) | motion | Looks right | The lean, lift and draw back join up. The rise is even. | 1.31 | 0.62 at 1.85 | - | - |
| [`wall-sit-hinge-fly`](../../../motions/wall-sit-hinge-fly.json) | band | Looks right | The arms open and close in one arc. The band stays flat. | 1.06 | 0.12 at 0.05 | 0.0 to 0.0 | 0.0 |

![Speed of the fastest body point over one rep, one small chart per clip](speed.jpg)

![Height and slide of every declared contact over one rep, one small chart per clip](contacts.jpg)

## Leads that did not hold up

`node scripts/audit/drift.mjs` read 25,866 poses in the 72 clips, and 16 clips have a lead. `loaded-bird-dog` is the only one of its leads that became a finding. These clips stood out in the scan or the speed readings and look right in playback.

| Clip | Lead | In motion |
| --- | --- | --- |
| `tripod-get-up` | The right shin changes speed by 0.62 m/s at 1.85 s | The foot reaches the top of its lift and turns. No jerk shows, frame by frame |
| `shin-box-switch` | Turns at 1.9 m/s, seat up to 10 mm off the floor | Brisk but even. All four turns match |
| `kneeling-downdog-roll-up` | The hands change speed by 0.52 m/s at 1.62 s | The arms unfold as the trunk rises. Nothing catches |
| `incline-dumbbell-bench-press` | Speed steps of 0.24 m/s at the keys | Not visible from either view |
| `floor-get-up`, `shin-box-switch` | Free parts slide up to 240 mm | The body rolls over them, or the feet sweep on purpose |
| `balance-platform-band-bridge`, `banded-hip-abduction-bridge` | Head slides 20 to 22 mm | Not noticeable as the hips lift |
| `wall-sit-hinge-fly` | 104 mm off balance | The back is on the wall, which the scan does not count |

The moving dumbbells were also checked against the legs, trunk and head in eight clips, and the yoga block in `knees-up-cross-crunch`. No dumbbell touches the skin there, and the block presses in 1 mm.

## Fix batches

1. **Two timing edits.** `kettlebell-goblet-squat`: `smooth` at 1.65 s. `modified-90-90-liftoff-rollover`: 0.5 s more for the first turn.
2. **More time on the way down.** `floor-get-up`: stretch 8.1 to 9.7 s.
3. **Clear the floor.** `loaded-bird-dog`: the hip shift from `bird-dog`.
4. **Redraw the steps.** `banded-farmer-side-steps` and `banded-v-steps`: a softer planted knee and a curved foot path.

The edits in batches 1 to 3, and the knee bend in batch 4, were tried on scratch copies with the live solver. They were measured, not played. All of them have [since been made](#follow-up-fixes).

## How it was checked

- **Playback.** All 72 clips ran in the real viewer page with its own play button and loop, in headless Chromium, over a full rep and 0.8 s into the next. Frames were kept from the default view and one view chosen for the changed part: the feet, the band, the towel or a second preset. The gap between frames was 0.1 to 0.13 s for quick clips, 0.2 s for long ones and 0.3 s for very slow ones.
- **The clock was stepped, not live.** Software rendering manages about one frame a second here, so the page's clock was advanced by exactly 1/30 s per frame. Timing, easing and the loop are the viewer's own at normal speed. No clip was watched live on a screen.
- **Judged at every frame.** The suspect moments in eight clips were captured again at every frame: the squat, the rollover, both step clips, `tripod-get-up`, `shin-box-switch`, `kneeling-downdog-roll-up` and `incline-dumbbell-bench-press`.
- **Judged from the kept frames.** `floor-get-up` and `loaded-bird-dog` were read at every 0.1 s, and `prone-ball-shoulder-car` at every 0.2 s. The other 61 were read from up to 24 frames spread over the rep, with the speed and contact readings to point at anything between them.
- **Measurements.** `timeline` from `scripts/audit/scan.mjs`, at every frame and half frame. The gap between the last and first frame is 0 mm in every clip that loops. `tripod-get-up` does not loop.
- **Current builds.** All clips that changed or pin a shin were recompiled on `66a9c7a`, after #411 changed the compiler. The solver check passes on all 642 motions, so the other compiled clips match the current solver too. #425 and #426 merged later and change no motion. #425 redraws the incline bench, so `incline-dumbbell-bench-press` was played on the earlier drawing.

## What could not be judged

- **The feel of live playback**, for the reason above.
- **Other body shapes**, apart from Fuller in the goblet squat.
- **The Studio by eye.** Its solver was compared with the compiled clips in numbers for the 43 shin clips. The Studio page itself was not opened.
- **Balance on soft or round supports.** The scan does not judge it in eight of the clips.
- **Contacts nobody declared.** Some clips declare none that the scan can measure, such as both get-ups and the crunches. Their contacts were judged by eye and by lowest skin height.
- **The other ten towel clips.** Their compiled files have not changed, and they share the same towel.

## Follow-up: fixes

**All six clips above are changed, and each fault is gone.** Labels, cues and teaching text are unchanged, and so are the supports in every phase.

![Before and after for each clip. The sudden stops, the snap, the second knee dip to the floor and the square foot path are gone from the blue lines](fixes.jpg)

"Change" is the largest change in speed of any point on the body between two baked frames, over the whole clip. "Peak" is the top speed. Both are in mm/s, and both are read from the compiled clips.

| Clip | Change before | After | Peak before | After | What changed |
| --- | ---: | ---: | ---: | ---: | --- |
| `kettlebell-goblet-squat` | 300 | **65** | 632 | 634 | `smooth` on the key at 1.65 s |
| `modified-90-90-liftoff-rollover` | 1,257 | **512** | 2,348 | 1,719 | 0.5 s more for the first turn |
| `floor-get-up`, 8.1 s to the seat | 1,166 | **665** | 3,187 | 1,936 | 1 s more from half kneeling to the seat |
| `loaded-bird-dog` | 106 | 106 | 1,076 | 1,057 | Hip shift at 1.0 and 5.3 s |
| `banded-farmer-side-steps` | 772 | **524** | 810 | 810 | Standing knee bent 10° more at four keys |
| `banded-v-steps` | 541 | **275** | 740 | 645 | Curved path for the stepping foot |

- **Bird dog.** The lifted knee dips to 28 mm above the floor instead of 2. The shift is on the keys at 1.0 and 5.3 s only, as in `bird-dog`. Putting it on the hold as well would give 35 mm but leave the hips turned 5.7° under the cue "Keep your hips level". The palm does not move and the planted knee stays within 1.3 mm, as before.
- **Get-up.** The hand now lands at 9.167 s and the seat at 10.7 s, both on a baked frame. Reaching takes 1.6 times as long and the sweep 1.64 times. The largest change left in the clip is 1,059 at 4.23 s, on the way up, which did not show in playback.
- **Side steps.** The standing knee moves back 8 mm instead of 33 as the other foot leaves. The 524 left is the stepping foot, which still moves in straight lines.
- **V-steps.** The foot rises, crosses and lands along one arc of the same height, and the knees and pelvis follow smooth curves through the old key poses. 34 waypoints replace eight keys inside the four steps and repeat the label and cue already showing. Every foot plant, and every pose outside the steps, is the same. The same method would suit the side steps.

### Phase times

Only two clips have new times. No cue shows for less time than before.

| `modified-90-90-liftoff-rollover` | Old start (s) | New start (s) | Old length (s) | New length (s) |
| --- | ---: | ---: | ---: | ---: |
| Lift right leg | 0 | 0 | 1.6 | 1.6 |
| Lower right shin | 1.6 | 1.6 | 0.5 | 0.5 |
| Open both knees | 2.1 | 2.1 | 1.1 | **1.6** |
| Fold right shin forward | 3.2 | **3.7** | 1.6 | 1.6 |
| Lift left leg | 4.8 | **5.3** | 1.4 | 1.4 |
| Lower left shin | 6.2 | **6.7** | 0.3 | 0.3 |
| Open both knees | 6.5 | **7** | 1.6 | 1.6 |
| Fold left shin forward | 8.1 | **8.6** | 1.6 | 1.6 |
| End of the loop | 9.7 | **10.2** | | |

| `floor-get-up` | Old start (s) | New start (s) | Old length (s) | New length (s) |
| --- | ---: | ---: | ---: | ---: |
| Roll, to Step back | 0 to 6.6 | 0 to 6.6 | | |
| Plant the left hand | 8.1 | 8.1 | 0.67 | **1.07** |
| Sweep through | 8.767 | **9.167** | 0.93 | **1.53** |
| Lower to forearm | 9.7 | **10.7** | 1.1 | 1.1 |
| Roll back | 10.8 | **11.8** | 1.5 | 1.5 |
| End of the loop | 12.3 | **13.3** | | |

### Checks

Each fault has one test that fails on the old clip: four in [speed-changes.test.mjs](../../../scripts/audit/speed-changes.test.mjs), one in [gait-contacts.test.mjs](../../../scripts/audit/gait-contacts.test.mjs) for the standing knee and one in [kneeling.test.mjs](../../../scripts/audit/kneeling.test.mjs) for the lifted knee. Tests that read a moved pose now read the same pose at its new time, with the same limits.

`node scripts/audit/drift.mjs` on the six clips finds nothing new. The sliding knee it listed in the bird dog is gone.

Each changed part was played again in the viewer on the same stepped clock and read from a frame every 0.1 to 0.13 s. Nothing new stands out. It has not been watched live on a screen.
