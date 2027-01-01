# Playback review: 38 reworked clips in motion

**32 of the 38 look right in motion. Two need a fix and four have a minor hitch.** The earlier repairs were checked in stills and by measurement. This review plays each clip through and looks for what stills cannot show.

| Verdict | Clips |
| --- | ---: |
| Needs a fix | 2 |
| Minor | 4 |
| Looks right | 32 |

- **Needs a fix:** [`hip-flexion-twist-bridge`](#hip-flexion-twist-bridge) and [`kickstand-hip-hinge`](#kickstand-hip-hinge). Both faults were there before the recent repairs, and both have a small fix that was tried on a scratch copy.
- **Minor:** [`dumbbell-suitcase-march`](#dumbbell-suitcase-march), [`hip-hinge-reverse-lunge`](#hip-hinge-reverse-lunge), [`prone-press-up`](#prone-press-up) and [`seated-shin-grab-stretch`](#seated-shin-grab-stretch). The march got worse with its balance repair.
- **Nothing jumps where the loop restarts**, and no planted contact lifts or skids in view.

No motion file changes here. Left and right are the figure's.

## Needs a fix

### hip-flexion-twist-bridge

**The lifted right foot jumps sideways 26 mm in one frame**, as the roll starts at 1.20 s and again as it turns back at 2.60 s. The leg is nearly still at both moments, so the jump stands out.

![Right foot over four frames in a row. The foot jumps clear of a fixed line between 1.20 and 1.23 s](hip-flexion-twist-bridge-foot.jpg)

- **Cause.** The shin turn `tibial_external_rotation_R` is written at every key except 1.2 and 2.6 s. Between those two keys the solver uses its own shin turn, about 8° away from the written one.
- **Fix.** Write it at both keys. With the neighbouring value, 0.04, the largest speed change there drops from 793 to 106 mm/s. That also turns the foot about 8° through the roll. A trial at -8, near the solver's own turn, did as well (105).

![One rep from the right side, a frame every 0.1 s](hip-flexion-twist-bridge.jpg)

### kickstand-hip-hinge

**Standing up starts at full speed from a dead stop** at 2.20 s. The head goes from still to 0.89 m/s in one frame, its fastest speed in the clip, then slows all the way up. It reads as a jerk out of the pause.

![Six frames in a row against a fixed line. The head is still for three frames, then moves about 27 mm a frame](kickstand-hip-hinge-start.jpg)

- **Cause.** The last key, at 3.8 s, uses `ease_out`, which leaves the pause at top speed.
- **Fix.** Use `smooth`. The jolt drops from 886 to 54 mm/s and the top speed from 886 to 653. The poses and times stay the same.

![One rep from the left side, a frame every 0.1 s](kickstand-hip-hinge.jpg)

## Minor

### dumbbell-suitcase-march

**The lifted foot brakes almost to a stop near the top, then darts away.** The right toes drop from 1.0 to 0.3 m/s at 0.75 s, hang until 0.87 s, then jump back to 1.0. The left foot does the same from 2.35 to 2.47 s. On either side of the top the foot reaches 2.1 m/s.

The balance repair added to this. Before it, the top speed was 1.1 m/s and the largest speed change 173 mm/s. It is now 723. The keys are 0.08 s apart with straight lines between them, so each key shows as a step in speed.

![Right leg from the side, every frame from 0.50 to 1.00 s. The foot barely moves from 0.77 to 0.87 s](dumbbell-suitcase-march-foot.jpg)

![One rep from the default view, a frame every 0.1 s](dumbbell-suitcase-march.jpg)

### hip-hinge-reverse-lunge

**The returning foot brakes, then the knee snaps straight.** The foot slows from 0.85 to 0.38 m/s in one frame at 4.00 s. At 4.10 s the knee straightens in a burst of 1.0 m/s, just before the loop restarts.

![Both lower legs from the right, every frame from 3.90 s to the restart](hip-hinge-reverse-lunge-foot.jpg)

![One rep from the default view, a frame every 0.1 s](hip-hinge-reverse-lunge.jpg)

### prone-press-up

**The chest creeps, then surges.** The head rises at 0.16 m/s until 0.75 s, then jumps to 0.57 in one frame. The way down does the same at 3.75 s. The even keys follow steps in the bend of the back, not one curve.

![One rep from the default view, a frame every 0.1 s](prone-press-up.jpg)

### seated-shin-grab-stretch

**The hands flick from grip to grip in a slow stretch.** There are five quick moves between 2.6 and 5.2 s, each a third to two thirds of a second long and peaking at 1.7 to 2.3 m/s. The clearest is at 3.63 to 3.83 s, where the right forearm flips over the shin. Each move starts and stops smoothly, and the hands do not pass through the legs or belly on the way. The fault is only the pace.

![Right hand crossing the shin, every second frame from 3.50 to 4.10 s](seated-shin-grab-stretch-hand.jpg)

![One rep from the default view, a frame every 0.1 s](seated-shin-grab-stretch.jpg)

## Every clip

Speed is the fastest point on the skin. "Largest change" is how much one point's speed changes across a single baked frame, with its time. Contact height and slide cover every declared contact in the clip, and a dash means it declares none that the scan can measure.

| Clip | Verdict | In motion | Top speed (m/s) | Largest change (m/s, at s) | Contact height (mm) | Most slide (mm) |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| [`hip-flexion-twist-bridge`](../../../motions/hip-flexion-twist-bridge.json) | **Needs a fix** | The lifted right foot jumps 26 mm in one frame at 1.20 s and again at 2.60 s. [Crop](#hip-flexion-twist-bridge) | 1.00 | 0.79 at 1.22 | 0.0 to 0.0 | 0.5 |
| [`kickstand-hip-hinge`](../../../motions/kickstand-hip-hinge.json) | **Needs a fix** | Standing up starts at full speed from dead still at 2.20 s. [Crop](#kickstand-hip-hinge) | 0.89 | 0.89 at 2.22 | 0.0 to 0.1 | 0.1 |
| [`dumbbell-suitcase-march`](../../../motions/dumbbell-suitcase-march.json) | **Minor** | The lifted foot almost stops from 0.77 to 0.87 s, then darts away. Same on the left at 2.37 to 2.47 s. [Strip](#dumbbell-suitcase-march) | 2.12 | 0.72 at 0.75 | -0.1 to 0.0 | 0.2 |
| [`hip-hinge-reverse-lunge`](../../../motions/hip-hinge-reverse-lunge.json) | **Minor** | The returning foot brakes at 4.00 s, then the knee snaps straight at 4.10 s. [Strip](#hip-hinge-reverse-lunge) | 1.09 | 0.78 at 4.12 | -0.1 to 0.2 | 0.5 |
| [`prone-press-up`](../../../motions/prone-press-up.json) | **Minor** | The chest creeps up until 0.75 s, then surges. It drops the same way at 3.75 s. [Strip](#prone-press-up) | 0.69 | 0.48 at 0.77 | 0.0 to 0.0 | 0.1 |
| [`seated-shin-grab-stretch`](../../../motions/seated-shin-grab-stretch.json) | **Minor** | The hands flick between grips from 2.7 to 5.0 s, at up to 2.3 m/s in a slow stretch. [Strip](#seated-shin-grab-stretch) | 2.29 | 0.72 at 2.72 | -3.5 to 6.4 | 18.0 |
| [`balance-platform-band-bridge`](../../../motions/balance-platform-band-bridge.json) | Looks right | Even lift and lower. The arms now rest on the floor. | 0.31 | 0.09 at 0.95 | - | - |
| [`banded-glute-bridge`](../../../motions/banded-glute-bridge.json) | Looks right | Even lift and lower. The arms now rest on the floor. | 0.21 | 0.05 at 2.95 | 0.0 to 0.0 | 0.1 |
| [`bear-sit-hip-abduction-pails-rails`](../../../motions/bear-sit-hip-abduction-pails-rails.json) | Looks right | Slow and even. The hands hover just outside the knees in every frame, which is the pose and not the motion. | 0.10 | 0.01 at 0.06 | -0.4 to 0.4 | 4.6 |
| [`bench-prayer-stretch`](../../../motions/bench-prayer-stretch.json) | Looks right | The hands come together and fold back evenly. The elbow skin rolls on the bench but does not lift. | 0.69 | 0.27 at 1.62 | -0.7 to 3.8 | 22.4 |
| [`bird-dog`](../../../motions/bird-dog.json) | Looks right | The knee lifts, clears the floor and reaches in one path. | 0.72 | 0.07 at 0.48 | 0.0 to 0.7 | 0.2 |
| [`bulgarian-split-squat`](../../../motions/bulgarian-split-squat.json) | Looks right | Even down and up, both feet planted. | 0.46 | 0.04 at 1.68 | -0.7 to 1.0 | 0.4 |
| [`double-yoga-block-pike-fold`](../../../motions/double-yoga-block-pike-fold.json) | Looks right | The hands swing down in front of the blocks and land on them from above. | 1.95 | 0.13 at 1.98 | -0.9 to 1.0 | 1.0 |
| [`frog-hip-ir-pails-rails`](../../../motions/frog-hip-ir-pails-rails.json) | Looks right | Slow and even, all four contacts stay down. | 0.09 | 0.01 at 0.06 | -0.4 to 0.7 | 1.2 |
| [`half-kneeling-ball-hip-flexor-stretch`](../../../motions/half-kneeling-ball-hip-flexor-stretch.json) | Looks right | Slow and even, the palms stay on the ball. | 0.11 | 0.01 at 0.05 | 0.0 to 0.0 | 0.0 |
| [`half-kneeling-ball-twist-press`](../../../motions/half-kneeling-ball-twist-press.json) | Looks right | The turn and press flow. No overlap with the wall shows. | 0.41 | 0.05 at 1.25 | - | - |
| [`half-kneeling-hamstring-curl`](../../../motions/half-kneeling-hamstring-curl.json) | Looks right | The knee stays down while the shin curls in one arc. | 0.33 | 0.03 at 0.05 | 0.0 to 0.0 | 0.0 |
| [`hollow-ankle-taps`](../../../motions/hollow-ankle-taps.json) | Looks right | Side to side without a hitch. The raised seat does not show. | 0.31 | 0.03 at 4.18 | - | - |
| [`leg-led-segmental-roll`](../../../motions/leg-led-segmental-roll.json) | Looks right | A continuous roll that leads with the leg both ways. | 0.84 | 0.38 at 7.23 | - | - |
| [`lumbar-roll-up`](../../../motions/lumbar-roll-up.json) | Looks right | Knees and hips curl up and down in one sweep. Nothing tips. | 0.70 | 0.07 at 0.05 | - | - |
| [`mini-wipers`](../../../motions/mini-wipers.json) | Looks right | Knees swing evenly to both sides. | 0.36 | 0.04 at 1.25 | - | - |
| [`pilates-double-leg-stretch`](../../../motions/pilates-double-leg-stretch.json) | Looks right | Reach, circle and gather now join smoothly. | 1.38 | 0.32 at 0.52 | - | - |
| [`pilates-hundred`](../../../motions/pilates-hundred.json) | Looks right | Steady small arm pulses, legs still. | 0.46 | 0.28 at 0.27 | - | - |
| [`pilates-single-straight-leg-stretch`](../../../motions/pilates-single-straight-leg-stretch.json) | Looks right | The legs now pass each other without a sudden start or stop. | 1.25 | 0.31 at 0.52 | - | - |
| [`quadruped-knee-to-elbow`](../../../motions/quadruped-knee-to-elbow.json) | Looks right | The knee folds, draws in and clears the floor throughout. | 0.81 | 0.18 at 1.31 | 0.0 to 0.7 | 0.2 |
| [`quadruped-leg-extension`](../../../motions/quadruped-leg-extension.json) | Looks right | The knee lifts, clears the floor and reaches in one path. | 0.72 | 0.07 at 0.48 | 0.0 to 0.7 | 0.2 |
| [`seated-ball-adduction`](../../../motions/seated-ball-adduction.json) | Looks right | A small even squeeze. The ball stays put. | 0.04 | 0.00 at 0.05 | 0.0 to 0.0 | 1.4 |
| [`self-resisted-hamstring-hold-relax`](../../../motions/self-resisted-hamstring-hold-relax.json) | Looks right | Shin straightens and softens evenly, hands stay on the thigh. | 0.36 | 0.04 at 6.31 | - | - |
| [`single-leg-heel-dig-bridge`](../../../motions/single-leg-heel-dig-bridge.json) | Looks right | A small even lift. | 0.13 | 0.06 at 0.72 | - | - |
| [`single-leg-overhead-ball-lift`](../../../motions/single-leg-overhead-ball-lift.json) | Looks right | The ball rises and lowers in one arc with both palms on it. | 0.60 | 0.05 at 1.98 | 0.2 to 0.2 | 0.0 |
| [`standing-ball-scapular-cars`](../../../motions/standing-ball-scapular-cars.json) | Looks right | A slow shoulder circle. Feet and palms hold. | 0.11 | 0.01 at 0.05 | 0.0 to 0.0 | 0.0 |
| [`suitcase-step-and-balance`](../../../motions/suitcase-step-and-balance.json) | Looks right | The free leg passes through and back cleanly, the standing foot holds. | 1.16 | 0.13 at 4.57 | 0.0 to 0.0 | 0.0 |
| [`supine-hamstring-activation`](../../../motions/supine-hamstring-activation.json) | Looks right | A small even lift. | 0.13 | 0.06 at 0.72 | - | - |
| [`supine-straight-knee-hip-flexion-pails-rails`](../../../motions/supine-straight-knee-hip-flexion-pails-rails.json) | Looks right | The straight leg moves in and out evenly. | 0.17 | 0.01 at 0.06 | - | - |
| [`supine-to-prone-segmental-roll`](../../../motions/supine-to-prone-segmental-roll.json) | Looks right | A continuous roll. The head now lowers gently onto the floor at 5.1 s. | 0.91 | 0.33 at 5.15 | - | - |
| [`supported-hinge-rotation-reach`](../../../motions/supported-hinge-rotation-reach.json) | Looks right | The pelvis and back leg open and close together. | 0.36 | 0.03 at 0.05 | 0.0 to 0.0 | 0.0 |
| [`wall-bridge`](../../../motions/wall-bridge.json) | Looks right | Even lift and lower, feet on the wall. | 0.22 | 0.05 at 0.47 | 0.0 to 0.0 | 0.0 |
| [`warrior-ii-to-reverse-warrior`](../../../motions/warrior-ii-to-reverse-warrior.json) | Looks right | The palm turns up, then the arm sweeps. Slows into the hold. | 1.42 | 0.29 at 4.56 | - | - |

![Speed of the fastest body point over one rep, one small chart per clip](speed.jpg)

![Height and slide of every declared contact over one rep, one small chart per clip](contacts.jpg)

## What the repair notes left open

| Note | In motion |
| --- | --- |
| `lumbar-roll-up` is up to 42 mm off balance for a quarter second mid-lift | **Dismissed.** The lift is one even sweep and nothing tips. |
| The left hip rises 23 to 26 mm as the knee passes, in `bird-dog`, `quadruped-leg-extension` and `quadruped-knee-to-elbow` | **Dismissed.** From behind, the pelvis tilts a little and levels again. It looks like a normal weight shift. |
| `double-yoga-block-pike-fold` hands come down from in front of the blocks | **Confirmed, and it reads well.** They arrive from above and never cut through a block. |
| `half-kneeling-ball-twist-press` has the largest pose change, and the ball goes up to 9 mm into the wall | **Dismissed.** The overlap does not show from either view, and the turn flows. |
| `hollow-ankle-taps` seat is 12 to 14 mm up | **Dismissed.** The gap does not show, even close up at floor level. |
| `supine-straight-knee-hip-flexion-pails-rails` hand is 13 mm off the thigh | **Dismissed in motion.** The hand travels with the thigh and the gap holds steady. |
| `bear-sit-hip-abduction-pails-rails` hands hover outside the knees | **Confirmed.** It is the held pose, and it does not change as the clip plays. |
| The two leg stretches and `supine-to-prone-segmental-roll` change speed suddenly | **Confirmed on the old versions, gone now.** See below. |

## Six clips changed during the review

[#403](https://github.com/dixmcmillan/anatomy-rig/pull/403) and [#404](https://github.com/dixmcmillan/anatomy-rig/pull/404) merged while this was under way, so those six clips were captured and measured a second time. All verdicts are for main at `c7ccf6a`. #405 and #406 came after that. In these 38 clips they change only cue text, in `hip-hinge-reverse-lunge` and `seated-shin-grab-stretch`.

- **Five were marked minor in the first pass and look right now.** `banded-glute-bridge` and `balance-platform-band-bridge` had both arms hanging in the air. `pilates-double-leg-stretch`, `pilates-single-straight-leg-stretch` and `supine-to-prone-segmental-roll` had sudden changes in speed.
- **`hip-flexion-twist-bridge` still needs a fix.** Its arms now rest on the floor, but the foot jump is unchanged. It is the same kind of missing key that #403 fixed in two other clips.

## Drift scan

`node scripts/audit/drift.mjs` read 12,614 poses in the 38 clips on `c7ccf6a`, and 13 clips have a lead. None of the leads is a fault of its own.

| Clip | Lead | In motion |
| --- | --- | --- |
| `leg-led-segmental-roll`, `supine-to-prone-segmental-roll` | Free parts slide 20 to 135 mm | The body rolls over them |
| `hip-flexion-twist-bridge` | Seat slides 28 mm | The pelvis rolls to the side |
| `balance-platform-band-bridge` | Head slides 22 mm | Not noticeable as the hips lift |
| `prone-press-up` | Trunk slides 24 mm | The belly peels off the floor |
| `seated-shin-grab-stretch` | Seat slides 18 mm, right hand 34 mm | The seat rocks forward with the fold |
| `lumbar-roll-up`, `pilates-double-leg-stretch`, `hollow-ankle-taps`, `single-leg-heel-dig-bridge`, `supine-hamstring-activation` | Seat 12 to 70 mm up | Held up on purpose, or not visible |
| `bulgarian-split-squat`, `half-kneeling-hamstring-curl` | 66 and 63 mm off balance | Steady. The second one holds a pole, which the scan leaves out |

## Fix batches

1. **Two small fixes.** `hip-flexion-twist-bridge`: write the right shin turn at 1.2 and 2.6 s. `kickstand-hip-hinge`: `smooth` on the last key.
2. **Smooth the free foot.** `dumbbell-suitcase-march` and `hip-hinge-reverse-lunge`: one smooth curve through the same key poses, as in [speed changes](../speed-changes.md).
3. **Smooth the press.** `prone-press-up`: the same method, for the bend of the back.
4. **Slow the regrips.** `seated-shin-grab-stretch`: this needs more time in the clip, so its phase times would change.

The two edits in batch 1 were tried on scratch copies with the live solver. Batches 2 to 4 are untested.

## How it was checked

- **Playback.** Each clip ran in the real viewer page with its own play button and loop, in headless Chromium. A frame was kept every 0.1 s over a full rep and 0.8 s into the next, from the default view and one view chosen for the repaired part, with the phase showing at that moment. Suspect moments were captured again at every frame.
- **The clock was stepped, not live.** Software rendering manages about one frame a second here, so the page's clock was advanced by exactly 1/30 s per frame. Timing, easing and the loop are the viewer's own at normal speed. The feel of live playback on a screen was not judged.
- **Measurements.** `timeline` from `scripts/audit/scan.mjs`, at every frame and half frame. The gap between the last and first frame is 0 mm in all 38.
- **Current builds.** All 38 were recompiled from their motion files, and the files the viewer served matched them byte for byte. The solver check passes on all 641 motions.

## What could not be judged

- **Balance on the platform** in `balance-platform-band-bridge`. The scan does not judge balance on a board.
- **Contacts nobody declared.** 15 clips declare none that the scan can measure, so their floor and hand contacts were judged by eye and by lowest skin height.
- **Other body shapes.** Only the Original figure was played.

## Follow-up: fixes

**All six clips marked above have been changed. Five are fixed. `seated-shin-grab-stretch` is fixed for the right hand only.** Support, phases, labels and cues are unchanged. So are the poses at the start of each phase, apart from a small lift of the hips in the twist bridge.

![Before and after for each clip. The grey spikes and steps are gone from the blue lines, except for the left hand in the shin grab](fixes.jpg)

"Change" is the largest change in speed of any point on the body between two frames, over the whole clip. "Peak" is the top speed. Both are in mm/s.

| Clip | Change before | After | Peak before | After | What changed |
| --- | ---: | ---: | ---: | ---: | --- |
| `hip-flexion-twist-bridge` | 793 | **106** | 1,001 | 998 | Right shin turn written at 1.2 and 2.6 s |
| `kickstand-hip-hinge` | 886 | **61** | 886 | 653 | `smooth` on the last key |
| `dumbbell-suitcase-march` | 723 | **398** | 2,111 | 1,273 | Both lifts and both lowers re-timed |
| `hip-hinge-reverse-lunge` | 778 | **259** | 1,087 | 885 | Step back and stand re-timed |
| `prone-press-up` | 480 | **118** | 695 | 378 | Press and lower re-timed, same key times |
| `seated-shin-grab-stretch`, right hand, 3.46 to 4.55 s | 863 | **414** | 2,260 | 1,529 | `linear` on the keys at 4.0 and 4.55 s |

- **Twist bridge foot.** The shin turn is -8 at both keys, which is the angle the roll already showed. The roll looks the same and the jump is gone.
- **Twist bridge hips.** The [third pass](../third-pass.md#new-since-the-second-pass) found the seat 9 mm under the floor at 2.6 s. The trunk was pitched about a degree too flat. The two key poses now tip it by 0.2° and 1.0°, with the hips, left knee and shoulders following. The lowest hip skin goes from 9.0 mm under to level with the floor, at every key, frame and half frame. The left foot and both arms stay within 1.2 mm, the upper back and head within 4 mm, and the bridge itself is untouched.
- **Re-timed clips.** The body follows the same path of poses, and only its speed along that path changed: it builds up and slows down once in each phase. The path's sharpest corners are rounded a little, so the skin is never more than 13 mm from the old path. At a given moment in mid phase, a foot can be up to 220 mm earlier or later along it.
- **Hands.** The solver already eases a hand from one grip to the next. A `smooth` key eased it twice, which squeezed the travel into the middle of the move. `linear` keys remove the second easing. This works where the body is still.

### Left alone

**The left hand in `seated-shin-grab-stretch` still moves at up to 2.1 m/s**, at 2.75, 3.18 and 4.75 s. The trunk folds and rises during those moves, so `linear` keys would stop the head dead from about 0.4 m/s. The hand needs more time, which means moving the phase times from 2.6 to 5.2 s.

### Checks

- [speed-changes.test.mjs](../../../scripts/audit/speed-changes.test.mjs) has one new test per clip, and [bridge-top.test.mjs](../../../scripts/audit/bridge-top.test.mjs) has one for the hips. All seven fail on the old clips.
- `node scripts/audit/drift.mjs` on the six clips finds nothing new, and one lead fewer in the twist bridge.
- Each changed part was played again in the viewer, in the same stepped way as the review.

## Follow-up: slower hands in the shin grab

**Both hands in `seated-shin-grab-stretch` now stay under 1.2 m/s.** The left hand reached 2.1 m/s. The clip runs 8 s instead of 6.4, and all the extra time goes to the five hand moves between 2.6 and 5.2 s. Every pose, grip, label and cue is the same, and so is the easing of each key.

![Hand and head speed for the old timing and four options. Only C and D stay under 1.2 m/s with no sudden step](shin-grab-options.jpg)

Each option gives the five moves more time. "Peak" is the fastest point on the body and "change" is the largest change in its speed between two frames, both in mm/s over the whole clip.

| Option | Clip (s) | The five moves (s) | Left hand peak | Peak | Change | Note |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| Before | 6.4 | 0.31, 0.55, 0.54, 0.55, 0.65 | 2,073 | 2,073 | 729 | |
| A | 7.0 | 0.4, 0.8, 0.6, 0.6, 0.8 | 1,492 | 1,492 | 466 | Still nearly twice as fast as the next quickest move in the clip (812) |
| B | 7.8 | 0.6, 1, 0.7, 0.7, 1 | 1,152 | 1,186 | 408 | The shortest that meets 1.2 m/s, but the right hand leaves the shin with a start |
| **C, applied** | 8.0 | 0.6, 1, 0.8, 0.8, 1 | 1,152 | 1,152 | 296 | 0.2 s longer than B, and the start is gone |
| D | 8.9 | 0.7, 1.3, 0.9, 0.9, 1.3 | 885 | 923 | 198 | Smoothest, but 2.5 s longer than before |

The head still eases in and out of the fold and the rise. Its peak between 2.6 and 6.8 s is now 492 mm/s, down from 894.

| Phase | Old start (s) | New start (s) | Old length (s) | New length (s) |
| --- | ---: | ---: | ---: | ---: |
| Reach across | 0 | 0 | 1.2 | 1.2 |
| Turn left | 1.2 | 1.2 | 1.4 | 1.4 |
| Unwind | 2.6 | 2.6 | 0.31 | **0.6** |
| Fold and reach | 2.91 | **3.2** | 1.09 | **1.8** |
| Lift hands | 4 | **5** | 0.55 | **0.8** |
| Back to shin | 4.55 | **5.8** | 0.65 | **1** |
| Sit tall | 5.2 | **6.8** | 1.2 | 1.2 |
| End of the loop | 6.4 | **8** | | |

No cue has less time to read. "Release, reach toward your instep." spans Unwind and Fold and reach, and now shows for 2.4 s instead of 1.4.

The jolt and hand speed tests in [speed-changes.test.mjs](../../../scripts/audit/speed-changes.test.mjs) cover the whole clip and fail on the old timing. Times quoted above this section are the old ones.
