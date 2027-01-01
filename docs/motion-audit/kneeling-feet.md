# Kneeling clips whose feet hung in the air

**23 kneeling and hands-and-knees clips now rest the pinned shins and toes on the floor, and four more were refitted.** The toes used to hang 29 to 47 mm up. The cause was in the solver, and 14 motion files also changed.

![Six clips before and after, whole figure on the left and the pinned leg on the right](kneeling-feet.jpg)

## Cause

To pin a shin, the solver laid it level, measured how far the pointed foot went below the floor, and raised the ankle by that amount. Raising the ankle tilts the shin, and the foot swings up with it. So the foot rose further than it needed to, and nothing measured it again.

In `cat-cow` the foot reached 66 mm below a level shin. The ankle joint went up by that much, from 50 to 117 mm, which tilted the shin 14.6° and left the toes 46 mm in the air. It only needed to go up about 9 mm, with the ankle pointed as it is now.

The ankle limit was not the reason. At 47° of the 50° limit the toes still hung 29 to 33 mm up.

## Fix

**Solver and compiler.** Half kneeling already measured the skin again as the shin tilted ([earlier fix](floating-knees-sudden-starts.md)). The same four passes now run for any shin pinned to the bare floor in kneeling or on hands and knees. One line also changed inside them: when the authored hip sits higher than the thigh can reach, the hip drop starts from the height the knee can reach. Seated clips, knees on a pad and half kneeling keep their old result.

**Ankle angle.** Nine clips pointed the ankle only 35° or 39°, which left a tent under the front of the foot. They now use 47°, like the rest of the hands-and-knees clips.

**Three small refits.** The knees of `bench-prayer-stretch` and `frog-hip-ir-pails-rails` came down 1 to 2 mm. The elbow pins in the bench clip moved up by 0.4 to 1.1 mm. The shin rotation in the frog hold changed by 0.7°. Both still pass their [contact checks](resting-contacts.md). In `loaded-bird-dog` the free left leg starts and ends on the floor, so it now matches the right one.

## Every clip that pins a shin to the floor

43 clips did this when the work began. 28 pin both shins at some point and 15 pin one.

| Group | Clips |
| --- | ---: |
| Feet hung, fixed here | 23 |
| Feet hung, [re-posed for the old solver](balls-domes-straps/README.md#u4-feet-in-kneeling), then refitted here | 4 |
| Feet hung, [fixed](equipment-drift.md#the-kneeling-circle) [separately](item-balance/README.md) with an authored pelvis height instead of pins: `kneeling-ball-thoracic-cars` (toes 38 mm up) and `kneeling-downdog-roll-up` (36 mm up) | 2 |
| Did not hang: seated clips (7), half kneeling (4), `frog-hip-ir-pails-rails` | 12 |
| On a pad or mat: `bench-shoulder-flexion-pails-rails`, `half-kneeling-dowel-paddle` | 2 |

Height of the lowest skin above the floor, on the pinned side, at every key, frame and half frame, in mm. Negative is below the floor. "Front of ankle" is the lowest skin within 70 mm of the ankle joint.

| Clip | Shins pinned | Toes before | Toes after | Foot before | Foot after | Front of ankle before | Front of ankle after | Shin after | Pelvis moved | Ankle re-authored |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `bench-prayer-stretch` | both | 41.6 to 41.7 | 0.0 | 59.1 to 59.4 | 14.2 to 14.3 | 79.3 to 80.7 | 27.5 to 27.7 | 0.1 to 1.4 | -2.0 | yes |
| `cat-cow` | both | 46.4 to 46.5 | -0.2 to 0.0 | 64.0 to 64.5 | 14.5 to 15.0 | 83.1 to 84.1 | 27.8 to 28.2 | 0.4 to 0.6 | 0.2 | yes |
| `kneeling-overhead-lift-off` | both | 41.9 | -0.3 | 60.7 | 15.1 to 15.2 | 80.0 to 80.8 | 27.7 to 28.0 | 0.1 | -0.4 | yes |
| `lumbar-cat-stretch` | both | 46.5 | -0.1 to 0.0 | 64.2 to 64.5 | 14.7 to 15.0 | 83.2 to 84.1 | 27.9 to 28.2 | 0.4 to 0.6 | 0.2 | yes |
| `lumbar-locked-thoracic-segmentation` | both | 29.4 | 0.1 | 42.8 to 42.9 | 15.9 | 49.1 to 49.2 | 27.4 to 27.6 | 0.0 | -3.6 | |
| `one-arm-kneeling-scapular-push-up` | both | 32.7 | -0.3 to -0.2 | 44.6 | 14.5 to 14.6 | 51.0 to 51.1 | 27.8 to 28.0 | 0.3 | -0.1 | |
| `quadruped-arm-reach` | both | 31.4 | -0.2 | 43.4 | 14.5 to 14.6 | 50.1 to 50.2 | 27.8 to 28.0 | 0.3 | -0.2 | |
| `quadruped-bench-shoulder-stretch` | both | 41.7 to 41.9 | -0.4 to -0.2 | 59.9 to 60.5 | 14.4 to 15.1 | 79.6 to 80.8 | 27.5 to 28.0 | -0.2 to 0.1 | -0.7 | yes |
| `quadruped-cervical-retraction` | both | 31.4 | -0.2 | 43.4 | 14.5 to 14.6 | 50.1 to 50.2 | 27.8 to 28.0 | 0.3 | -0.2 | |
| `quadruped-dumbbell-shoulder-extension` | both | 41.9 | -0.2 | 60.5 | 15.0 to 15.1 | 79.9 to 80.8 | 27.7 to 28.0 | 0.1 | -0.7 | yes |
| `quadruped-rock-back` | both | 31.4 to 31.7 | -0.2 to 0.1 | 43.4 to 44.3 | 14.5 to 15.5 | 50.1 to 50.4 | 27.8 to 28.3 | 0.3 to 2.6 | -0.2 | |
| `quadruped-scapular-cars` | both | 31.4 | -0.2 | 43.4 | 14.5 to 14.6 | 50.1 to 50.2 | 27.8 to 28.0 | 0.3 | -0.2 | |
| `quadruped-scapular-push-up` | both | 29.8 to 29.9 | -0.5 to -0.4 | 42.4 to 42.5 | 14.5 to 14.8 | 49.3 to 49.4 | 28.0 to 28.1 | 0.1 | -0.8 | |
| `quadruped-wrist-extension-pails-rails` | both | 29.6 to 29.9 | -0.2 to 0.1 | 42.4 to 43.1 | 15.0 to 15.8 | 49.1 to 49.5 | 27.5 to 27.9 | -1.1 to 0.3 | -2.4 | |
| `scapular-protraction-pails-rails` | both | 31.4 | -0.2 | 43.4 | 14.5 to 14.6 | 50.1 to 50.2 | 27.8 to 28.0 | 0.3 | -0.2 | |
| `supported-shoulder-er-pails-rails` | both | 43.2 to 43.3 | -0.6 to -0.5 | 57.1 to 57.3 | 12.5 to 12.9 | 73.4 to 74.0 | 27.0 to 27.4 | 0.0 to 0.2 | 0.1 | yes |
| `bird-dog` | one | 31.5 to 31.8 | -0.4 to 0.0 | 43.6 | 14.6 | 50.1 | 27.7 | 0.3 | -0.2 | |
| `loaded-bird-dog` | one | 41.9 to 42.3 | -0.1 to 0.3 | 60.9 | 15.5 | 80.9 | 27.8 | 0.0 | -0.8 | yes |
| `quadruped-hip-capsular-cars` | one | 31.0 | -0.2 | 42.9 | 14.4 | 49.7 | 27.8 | 0.3 | 0.1 | |
| `quadruped-hip-cars` | one | 30.6 to 31.0 | -0.6 to -0.2 | 42.9 | 14.4 | 49.7 | 27.8 | 0.3 | 0.1 | |
| `quadruped-hip-sweep` | one | 45.7 to 46.3 | -0.6 to -0.2 | 62.6 | 13.2 | 82.2 | 27.4 | 0.5 | 0.4 | yes |
| `quadruped-knee-to-elbow` | one | 31.7 to 31.8 | -0.3 to -0.2 | 43.6 | 14.4 | 50.1 | 27.5 | 0.3 | -0.2 | |
| `quadruped-leg-extension` | one | 31.5 to 31.8 | -0.4 to 0.0 | 43.6 | 14.6 | 50.1 | 27.7 | 0.3 | -0.2 | |
## Four clips refitted

These four were [re-posed](balls-domes-straps/README.md#u4-feet-in-kneeling) for the old solver while this fix was being made, with the instep down and the toes 12 to 15 mm up. With the new solver the toes still sat 7 to 11 mm up, so the midfoot now bends 18° instead of 24°. The ankle, the outward sole and everything else about the foot stay as picked.

![Each clip before and after, with a close view of the foot](kneeling-feet-refit.jpg)

Sizes in mm at every key, frame and half frame, on every pinned side. "New solver only" is the earlier pose before this refit.

| Clip | Part | Before | New solver only | After |
| --- | --- | ---: | ---: | ---: |
| `kneeling-suspension-triceps-extension` | Toes | 13.8 to 14.9 | 7.6 to 9.9 | 0.1 |
| | Foot | 3.7 to 4.8 | -0.1 | 0.8 to 2.7 |
| | Shin | -1.1 to -0.8 | 0.1 to 0.2 | 0.0 to 0.2 |
| `quadruped-overhead-band-row` | Toes | 12.4 to 14.7 | 7.4 to 9.6 | 0.1 to 0.2 |
| | Foot | 4.0 to 4.1 | -0.1 to 0.0 | 1.2 to 3.1 |
| | Shin | 0.4 to 0.7 | 0.2 | 0.2 |
| `prone-ball-shoulder-car` | Toes | 13.7 to 15.2 | 8.6 to 10.9 | 0.1 to 0.3 |
| | Foot | 3.7 to 4.4 | 0.0 | 0.0 to 1.8 |
| | Shin | 1.1 to 1.4 | 0.1 | 0.1 |
| | Chest to the ball | -16.5 | -17.4 | -17.4 |
| `prone-ball-hip-car` | Toes | 15.4 | 11.4 | 0.5 |
| | Foot | 3.7 | 0.0 | 0.0 |
| | Shin | 2.7 | 0.0 | 0.0 |
| | Chest to the ball | -15.7 | -18.0 | -15.7 |

In the hip circle the knee came down 2.7 mm and took the chest with it, so the left hip now bends 110.3° instead of 111°. Both palms stay on the floor and the body stays balanced. Apart from the kneeling leg, no measured joint moves more than 3 mm in any of the four.

## What looks different

- **The lower legs lie flatter.** The shin slopes up to the ankle by about 6° instead of 9 to 15°. In the nine re-authored clips the foot also points 8 to 12° more. The ankle joint drops by up to 58 mm.
- **The rest of the body stays within 5 mm, with two exceptions.** The knees in `quadruped-scapular-push-up` move up to 7 mm. In `lumbar-locked-thoracic-segmentation` the hips come down 3.6 mm because the knees were floating, and the elbows bend to match, moving 14 mm. The hands stay where they were.
- **The front of the ankle still sits about 28 mm up.** The ankle stops at 50°, so a small arch stays between the shin and the toes, as in the half-kneeling clips.

## Left for other work

- `kneeling-ball-thoracic-cars` and `kneeling-downdog-roll-up` keep their own repairs. Their toes sit within 1 mm of the floor and the foot 2 to 5 mm up, because they also bend the forefoot down 9 to 16°. Dropping the pins also meant keying the legs by hand. New clips do not need to.
- `half-kneeling-dowel-paddle` keeps its toes 26 mm above the floor. Its knee is on a pad, and the solver leaves padded knees alone.
- Bending the midfoot 18°, as the four refitted clips do, would bring the foot in the 23 clips down from about 14 mm to the floor.

## Checks

- [kneeling-feet.test.mjs](../../scripts/audit/kneeling-feet.test.mjs) finds every clip that kneels on a bare floor and holds the shin and toes within 3 mm of it and the foot within 25 mm, at every key, frame and half frame. All of the clips in the table fail it before the fix. New clips are picked up automatically.
- The solver check, run before recompiling, listed only clips that pin a shin in kneeling or on hands and knees.

These are stills and measurements. Playback was not watched in real time.
