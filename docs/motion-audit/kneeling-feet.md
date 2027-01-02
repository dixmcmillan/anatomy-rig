# Kneeling clips whose feet hung in the air

**23 kneeling and hands-and-knees clips now rest the pinned shins and toes on the floor, and four more were refitted.** The toes used to hang 29 to 47 mm up. The cause was in the solver, and 14 motion files also changed.

**Since then, [the foot lies down too](#the-foot-itself) in all 23**, and two clips left out here are fixed: the [kneeling forearm plank](#kneeling-forearm-plank) and the [half-kneeling paddle](#half-kneeling-paddle). The [four half-kneeling clips](#half-kneeling) followed.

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
- The foot about 14 mm up, and `half-kneeling-dowel-paddle`, are [covered below](#the-foot-itself).

## The foot itself

With the toes down, the foot still arched about 14 mm over the floor. Bending the midfoot closes that arch. Three amounts were compared:

![Cat-cow, bird dog and rock-back with the midfoot at 0, 9 and 18 degrees, whole figure and lower leg](kneeling-feet-midfoot-options.jpg)

| Midfoot bend | Toes up | Foot up | How it looks |
| --- | ---: | ---: | --- |
| 0°, as it was | -0.4 to 0.1 | 14.5 to 15.5 | Resting on the toe tips, with daylight under the foot |
| About 9° | -0.2 to 0.1 | 11.3 to 12.3 | The same, slightly softer |
| **18°, applied** | 0.1 to 0.3 | 1.1 to 3.2 | A relaxed foot lying on its top |

**18° is applied because it is the only one where the foot lies down, and it does not look forced.** The toes stay long and in line with the foot, neither clawed nor folded. It is the same foot as in the [four refitted clips](#four-clips-refitted): ankle 46° pointed, sole turned out 6°, midfoot bent 18° and forefoot lifted 5°. The 9° column has half of each bend with the ankle at 47°. To choose another amount, change those four angles on the kneeling side at every key.

![All 25 changed clips before and after, whole figure, lower leg and foot from behind](kneeling-feet-midfoot.jpg)

Lowest skin above the floor on the pinned side, and the furthest any joint moved, in mm, at every key, frame and half frame. "Trunk" includes the pelvis, neck and head.

| Clip | Foot before | Foot after | Toes before | Toes after | Shin after | Trunk moved | Knee joint moved | Kneecap moved | Hands moved | Elbows moved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `bench-prayer-stretch` | 14.2 to 14.3 | 0.6 to 2.5 | 0.0 | 0.0 | 0.1 to 0.5 | 0.2 | 0.2 | 1.7 | 0.4 | 0.2 |
| `bird-dog` | 14.6 | 3.1 | -0.4 to 0.0 | 0.2 to 0.3 | 0.3 | 0.1 | 0.1 | 1.6 | 0.1 | 0.2 |
| `cat-cow` | 14.5 to 15.0 | 1.1 to 3.0 | -0.2 to 0.0 | 0.1 | 0.4 to 0.6 | 0.2 | 0.2 | 1.6 | 0.0 | 0.3 |
| `kneeling-overhead-lift-off` | 15.1 to 15.2 | 1.5 to 3.3 | -0.3 | 0.3 | 0.1 | 0.2 | 0.2 | 1.6 | 0.1 | 0.1 |
| `loaded-bird-dog` | 15.5 | 3.1 | -0.1 to 0.3 | 0.0 | 0.0 | 0.2 | 0.2 | 1.6 | 0.2 | 0.2 |
| `lumbar-cat-stretch` | 14.7 to 15.0 | 1.1 to 3.0 | -0.1 to 0.0 | 0.1 | 0.4 to 0.6 | 0.2 | 0.2 | 1.6 | 0.0 | 0.2 |
| `lumbar-locked-thoracic-segmentation` | 15.9 | 1.5 to 3.4 | 0.1 | 0.0 | 0.0 | 1.4 | 1.4 | 2.8 | 0.0 | 4.5 |
| `one-arm-kneeling-scapular-push-up` | 14.5 to 14.6 | 1.2 to 3.1 | -0.3 to -0.2 | 0.3 | 0.3 | 0.2 | 0.2 | 1.6 | 0.1 | 0.2 |
| `quadruped-arm-reach` | 14.5 to 14.6 | 1.2 to 3.1 | -0.2 | 0.3 | 0.3 | 0.2 | 0.2 | 1.6 | 0.1 | 0.2 |
| `quadruped-bench-shoulder-stretch` | 14.4 to 15.1 | 1.1 to 3.1 | -0.4 to -0.2 | 0.1 to 0.2 | -0.2 to 0.1 | 0.2 | 0.2 | 1.6 | 0.0 | 0.2 |
| `quadruped-cervical-retraction` | 14.5 to 14.6 | 1.2 to 3.1 | -0.2 | 0.3 | 0.3 | 0.2 | 0.2 | 1.6 | 0.0 | 0.2 |
| `quadruped-dumbbell-shoulder-extension` | 15.0 to 15.1 | 1.2 to 3.1 | -0.2 | 0.1 to 0.2 | 0.1 | 0.2 | 0.2 | 1.6 | 0.1 | 0.2 |
| `quadruped-hip-capsular-cars` | 14.4 | 1.3 | -0.2 | 0.2 | 0.3 | 0.1 | 0.1 | 1.5 | 0.0 | 0.1 |
| `quadruped-hip-cars` | 14.4 | 1.3 | -0.6 to -0.2 | 0.2 | 0.3 | 0.1 | 0.1 | 1.5 | 0.0 | 0.1 |
| `quadruped-hip-sweep` | 13.2 | 0.9 | -0.6 to -0.2 | 0.2 to 0.3 | 0.5 | 0.1 | 0.1 | 1.6 | 0.0 | 0.1 |
| `quadruped-knee-to-elbow` | 14.4 | 3.1 | -0.3 to -0.2 | 0.2 | 0.3 | 0.1 | 0.1 | 1.5 | 0.1 | 0.2 |
| `quadruped-leg-extension` | 14.6 | 3.1 | -0.4 to 0.0 | 0.2 to 0.3 | 0.3 | 0.1 | 0.1 | 1.6 | 0.0 | 0.2 |
| `quadruped-rock-back` | 14.5 to 15.5 | 1.2 to 3.2 | -0.2 to 0.1 | 0.1 to 0.3 | 0.3 to 1.4 | 0.2 | 0.2 | 1.6 | 0.0 | 0.2 |
| `quadruped-scapular-cars` | 14.5 to 14.6 | 1.2 to 3.1 | -0.2 | 0.3 | 0.3 | 0.2 | 0.2 | 1.6 | 0.0 | 0.3 |
| `quadruped-scapular-push-up` | 14.5 to 14.8 | 1.4 to 3.2 | -0.5 to -0.4 | 0.0 to 0.2 | 0.1 | 0.1 | 0.2 | 1.6 | 0.0 | 0.6 |
| `quadruped-wrist-extension-pails-rails` | 15.0 to 15.8 | 1.3 to 3.3 | -0.2 to 0.1 | 0.0 to 0.4 | -0.7 to 0.1 | 1.0 | 1.4 | 2.8 | 0.0 | 1.0 |
| `scapular-protraction-pails-rails` | 14.5 to 14.6 | 1.2 to 3.1 | -0.2 | 0.3 | 0.3 | 0.2 | 0.2 | 1.6 | 0.0 | 0.2 |
| `supported-shoulder-er-pails-rails` | 12.5 to 12.9 | 0.6 to 2.5 | -0.6 to -0.5 | 0.0 to 0.1 | 0.0 to 0.2 | 0.2 | 0.2 | 1.7 | 0.1 | 0.1 |

The shin also lies flatter, because the ankle no longer has to clear the foot. In `lumbar-locked-thoracic-segmentation` that lowers the hips 1.4 mm, and the elbows move 4.5 mm to keep the hands in place.

In `loaded-bird-dog` the free left foot takes the same shape where it rests, at 0 and 6.3 s, and that knee bends 2.8° less so both feet match. The left foot is then 2.1 mm up, from 16.2. Its knee, shin and toes stay within 1 mm of the floor there.

## Kneeling forearm plank

`kneeling-forearm-plank` has no shin pin, so the solver fix did not reach it. Its toes hung 46 to 50 mm up. **The toes are now tucked, with the toe pads and the balls of the feet on the floor.**

A later pass [lifted the balls of the feet](floor-prop-review/README.md#kneeling-forearm-plank) so the toe pads carry them. The numbers below describe the pose before that pass.

![The plank before, a first try on the toe tips, and the applied pose, each at the start and in the hold](kneeling-feet-plank.jpg)

The text asks for "both forearms and knees" and does not mention the feet. The toes are tucked because this is the easier step before the [full plank](../../motions/forearm-plank.json), which starts with "the toes tucked". A first try bent the toes 70° and left the foot standing on the toe tips. The toes now bend back 75° at the knuckles, which is the limit in the [schema](../../schemas/rig-schema.json), and the ankle bends up 38°. The knees bend 9.8° more than before the change so that the feet reach the floor. The whole body tips forward 0.1° to keep the forearms down. The hips and arms keep their angles.

Lowest skin above the floor in mm, over both sides, at every key, frame and half frame:

| Part | Before | First try | Applied |
| --- | ---: | ---: | ---: |
| Toes | 46.5 to 50.3 | 0.0 to 0.2 | 0.0 to 0.5 |
| Ball of the foot | 70.2 to 72.6 | 12.2 to 12.8 | 1.5 to 1.7 |
| Heel | 69.1 to 69.3 | 103.7 to 104.3 | 90.5 to 91.1 |
| Knee and shin | 0.0 to 1.8 | 0.0 to 1.8 | 0.0 to 1.8 |
| Forearm | 0.9 to 1.5 | 0.9 to 1.4 | 0.9 to 1.5 |

"Ball of the foot" is the sole up to 30 mm behind the big toe knuckle. Only its front edge presses down. The sole stands about 75° to the toes, so it rises steeply behind that edge. The fourth and little toes stay 4 to 7 mm up. Lifting the forefoot as well was tried, but it raised the toe pads.

## Half-kneeling paddle

The right knee of `half-kneeling-dowel-paddle` is on a 19 mm pad, and the solver leaves padded knees alone. **The foot now reaches down to the floor behind the pad.** The midfoot bends 22°, the forefoot lifts 7° and the sole turns out 12°. That is more than in the other clips because the knee is higher. The knee stays on the pad, and the shin behind it passes 15 mm above the floor.

![The paddle stretch before and after, whole figure and lower leg](kneeling-feet-paddle.jpg)

| Clip | Foot before | Foot after | Toes before | Toes after | Shin after | Trunk moved | Knee joint moved | Kneecap moved | Hands moved | Elbows moved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `half-kneeling-dowel-paddle` | 37.6 | 0.7 | 26.1 | 3.4 | 15.0 | 0.0 | 0.0 | 3.3 | 0.0 | 0.0 |
| `kneeling-forearm-plank` | 61.6 to 64.5 | 15.7 to 15.9 | 46.5 to 50.3 | 0.0 to 0.5 | 0.0 to 1.8 | 1.7 | 2.1 | 5.5 | 0.6 | 0.6 |

- **The kneecap moves more than 3 mm in both** because it slides as the knee bends. The knee joint does not.
- **The hips of the plank sit up to 1.7 mm higher**, because the bent knee is a little thicker underneath.
- **In the plank, "foot" is the middle of the sole**, which is raised when the toes are tucked. The ball of the foot is [measured above](#kneeling-forearm-plank).

## Half kneeling

Four half-kneeling clips rested the toes of the kneeling leg but held the foot 11 to 14 mm up. **They now use the same foot as the other kneeling clips**: ankle pointed 46°, sole turned out 6°, midfoot bent 18° and forefoot lifted 5°, at every key. Before, the ankle was pointed 48° or 50° with a straight midfoot. Nothing else in the files changed.

![Each clip before and after, whole figure and the kneeling foot from floor level](kneeling-feet-half-kneeling.jpg)

Lowest skin above the floor on the kneeling side, and the furthest any joint moved, in mm, at every key, frame and half frame. "Foot" is the skin of the midfoot and forefoot. "Body" is the pelvis, upper back, head, both hands and the front foot.

| Clip | Foot before | Foot after | Toes before | Toes after | Heel before | Heel after | Shin after | Body moved | Kneeling knee joint moved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `half-kneeling-ankle-rock` | 13.1 to 13.4 | 2.5 | 1.1 to 1.5 | 0.5 to 0.6 | 27.5 to 27.6 | 4.2 to 4.4 | -0.8 to -0.2 | 0.1 | 0.1 |
| `half-kneeling-hip-extension-pails-rails` | 13.0 to 13.2 | 2.2 | 1.1 to 1.2 | 0.2 to 0.3 | 27.2 | 4.1 | -1.0 to -0.2 | 0.3 | 0.5 |
| `half-kneeling-ankle-dorsiflexion-pails-rails` | 11.5 to 11.8 | 0.1 | 0.6 to 1.0 | -0.2 | 23.1 to 23.2 | 2.0 to 2.1 | -1.0 to -0.1 | 0.8 | 1.6 |
| `half-kneeling-pole-shoulder-opener` | 13.7 | 2.9 | 1.8 | 1.3 | 28.0 | 4.7 | -0.4 | 0.1 | 0.1 |

The front foot stays flat within 0.1 mm of the floor in all four. The ankle of the kneeling leg comes down 16 to 21 mm, which is the change.

## Left as they are

**The free left knee at the start and end of `bird-dog` and `quadruped-leg-extension` is meant to hover.** Its shin is 8 mm up and its toes 54 mm while the right leg rests. Both clips ask for it: "Lift your right hand and left knee just off the floor" and "Plant both palms and float the left knee". This was listed as open before the text was read against it.

## Checks

- [kneeling-feet.test.mjs](../../scripts/audit/kneeling-feet.test.mjs) finds every clip that kneels on a bare floor and holds the shin and toes within 3 mm of it and the foot within 5 mm, at every key, frame and half frame. New clips are picked up automatically. The foot limit was 25 mm. The four half-kneeling clips had their own 17 mm limit until [their foot was laid down](#half-kneeling).
- The same file checks that the plank bears on its knees, its toes and the balls of its feet, and that the paddle's foot is down. All 25 clips changed for the foot fail on their old versions.
- The solver check, run before recompiling, listed only clips that pin a shin in kneeling or on hands and knees.

These are stills and measurements. Playback was not watched in real time.
