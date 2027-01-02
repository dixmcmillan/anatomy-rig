# Cue timing across the motion library

> This is the original 620-motion snapshot. See the [635-motion follow-up](cue-timing-635.md) for the revised counts, playback evidence and remaining work. The [638-motion addendum](#addendum-638-motions) has the last squat and step corrections. The [641-motion addendum](#addendum-641-motions) corrects the thigh cuff pauses. The [short caption addendum](#addendum-short-captions-and-lunge-ends) merges the very short movement cues. The [652-motion addendum](#addendum-652-motions) has the current status.

**Correct 249 of the 620 motions, starting with squats, bridges and hinges.** In 175 the text is late whenever the body moves. In 74 it is late for part of the clip. 370 are fine and 1 is unclear. The highlights are late too in 87 of the 249.

Another 242 motions are fine while they play but keep text on the final keyframe, where a loop never shows it. They need a simpler fix: repeat the first keyframe's label and cue there, or move the lost text into `teaching.setup`.

This report covers `main` at [`5def111`](https://github.com/dixmcmillan/anatomy-rig/tree/5def111), which includes the 20 motions corrected in [#164](https://github.com/dixmcmillan/anatomy-rig/pull/164). It changes no motions.

## What late text looks like

A keyframe's `label`, `cue` and `active_muscles` stay on screen until the next keyframe, so they must describe the movement that [starts there](../authoring-motions.md#cue-timing). Most late clips name the pose just reached instead. "Setup" shows over the lift, "Lift" over the still top and "Hold" over the lowering. The usual fix is to move each text one step earlier. Some steps already fit, so check every step against the joint angles instead of shifting the whole clip.

Two patterns cover many of the partly late clips:

- **PAILs and RAILs.** In 24 clips "Set up" shows over the move into the stretch, and "Settle" describes that move once it is over. The isometric efforts and the release are right, so do not shift the whole clip.
- **Finished movement over a still pose.** A few clips only need their cue reworded, such as "as the arms turn out" after the arms have stopped. The notes in the table say so.

## Correction order

Families a beginner is most likely to use come first. Joint circles have the most late steps per clip, but fewer beginners start there.

| Order | Family | Motions | Late | Partly late | Unclear | Fine | Fine, final text lost |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | [Squats, lunges and steps](#1-squats-lunges-and-steps) | 37 | 16 | 0 | 0 | 21 | 12 |
| 2 | [Bridges and hip strength](#2-bridges-and-hip-strength) | 37 | 22 | 3 | 0 | 12 | 8 |
| 3 | [Hinges and deadlifts](#3-hinges-and-deadlifts) | 16 | 4 | 3 | 0 | 9 | 3 |
| 4 | [Pushing and pulling](#4-pushing-and-pulling) | 31 | 15 | 5 | 0 | 11 | 6 |
| 5 | [Shoulder strength](#5-shoulder-strength) | 37 | 17 | 5 | 0 | 15 | 14 |
| 6 | [Core](#6-core) | 50 | 15 | 0 | 0 | 35 | 31 |
| 7 | [Balance and weight shift](#7-balance-and-weight-shift) | 27 | 0 | 1 | 0 | 26 | 24 |
| 8 | [Calf, ankle and foot](#8-calf-ankle-and-foot) | 35 | 8 | 1 | 0 | 26 | 17 |
| 9 | [Knee and thigh isolation](#9-knee-and-thigh-isolation) | 20 | 3 | 0 | 0 | 17 | 11 |
| 10 | [Neck](#10-neck) | 17 | 0 | 0 | 0 | 17 | 15 |
| 11 | [Spine mobility](#11-spine-mobility) | 23 | 7 | 4 | 0 | 12 | 6 |
| 12 | [Shoulder mobility](#12-shoulder-mobility) | 29 | 15 | 5 | 0 | 9 | 4 |
| 13 | [Hip mobility](#13-hip-mobility) | 24 | 13 | 1 | 0 | 10 | 2 |
| 14 | [Hand, wrist and elbow](#14-hand-wrist-and-elbow) | 27 | 2 | 0 | 0 | 25 | 23 |
| 15 | [Walking, gait and carries](#15-walking-gait-and-carries) | 38 | 4 | 3 | 1 | 30 | 20 |
| 16 | [Floor transitions and crawling](#16-floor-transitions-and-crawling) | 23 | 3 | 1 | 0 | 19 | 5 |
| 17 | [Nerve glides](#17-nerve-glides) | 16 | 0 | 0 | 0 | 16 | 16 |
| 18 | [Joint circles (CARs)](#18-joint-circles-cars) | 24 | 14 | 8 | 0 | 2 | 0 |
| 19 | [PAILs/RAILs and lift-offs](#19-pailsrails-and-lift-offs) | 41 | 15 | 26 | 0 | 0 | 0 |
| 20 | [Band and self traction](#20-band-and-self-traction) | 27 | 0 | 2 | 0 | 25 | 19 |
| 21 | [Pilates, yoga and ballet](#21-pilates-yoga-and-ballet) | 23 | 1 | 2 | 0 | 20 | 3 |
| 22 | [Tai chi and qigong](#22-tai-chi-and-qigong) | 8 | 0 | 1 | 0 | 7 | 3 |
| 23 | [Boxing and jumping](#23-boxing-and-jumping) | 10 | 1 | 3 | 0 | 6 | 0 |
| | **Total** | **620** | **175** | **74** | **1** | **370** | **242** |

## Method

I read every motion, step by step, and compared its text with what the joints, pelvis, heading and contacts do until the next step. A helper script outside the repository joined keyframes with the same text and printed the largest changes. It did not decide any verdict. The [validator warnings](../authoring-motions.md#cue-timing) were a starting point: `main` has 483 motions with lost final text.

| Verdict | Meaning |
| --- | --- |
| Fine | Each step's text fits what happens while it shows. |
| Late | Every step in which the body really moves shows text for the pose just reached or the movement just finished. A still press or hold in between may be right. |
| Partly late | Some moving steps are right and at least one step is late. |
| Unclear | The rule does not settle it. |

- A hold or an isometric effort over a still pose is fine. So is setup text over a pose that moves less than about 10° and does not visibly rise, drop or travel.
- Text over a still pose is fine if you can keep doing it there, such as "reach" or "press". It is late if it asks for a change that has already finished, such as "turn the palms out".
- A step fits if everything its text asks for happens while it shows and no larger movement goes unnamed.
- Late highlights means the primary or secondary muscles change between steps and trail the movement along with the text. When every step lights the same muscles, the column says No.
- Near 90° of shoulder abduction the rotation angle alone does not show how the upper arm turns. For [`shoulder-car`](../../motions/shoulder-car.json) I added the turn that comes from shoulder flexion. The arm keeps turning outward through "Peel open" and "Rise wide", so the text is right.

These are readings of joint angles and contacts. I did not watch the clips.

## Sample check

An independent reviewer, GPT-6.2 Sol at high effort in Codex, judged two random samples from the motion files. The reviewer was not shown my verdicts. Each sample held 50 motions, spread across verdicts and families, and the second shared none with the first. The 20 motions from #164 were left out of both, and so were three foam roller motions that joined `main` later. I read those as fine.

| | Sample 1 | Sample 2 |
| --- | ---: | ---: |
| Verdicts that differed | 7 of 50 (14%) | 5 of 50 (10%) |
| Motions I had marked fine and the reviewer had not | 3 of 26 (12%) | 1 of 34 (3%) |
| Verdicts I changed after rereading | 6 | 3 |
| Fine verdicts that proved wrong | 2 of 26 (8%) | 0 of 34 |

Sample 1 put the fine group over the 5% limit set for this review. The two misses were `boxing-rear-cross`, where the fist returns under the "Reach" text, and `wise-owl-looks-back`, where a cue describes a turn that has finished. I then went back through the fine group and reread every step over a still pose and every step in which a joint reverses. That moved five more motions to partly late. I also reread the late clips with less regular steps, because three clips I had called late throughout had steps that fit.

Sample 2 tested the revised verdicts. The three changes were between late and partly late. I kept two verdicts against the reviewer:

- `one-arm-kettlebell-swing` stays fine. "Float" covers the bell rising, hanging and starting to fall.
- `single-indian-club-mill` stays partly late. Its last cue does mention folding back up.

I also kept `shoulder-car` as fine after sample 1, for the reason under Method. The two reviews agreed more on whether a clip needs work than on which keyframes are late.

The same reviewer then checked this document with my verdicts in view, including 36 rows picked at random. It disputed three verdicts, all late to partly late, and details of three other rows. I accepted `seated-knee-cars` and the three details. I kept two clips as late: `band-cross-body-to-overhead`, where a large side bend goes unnamed, and `worlds-greatest-stretch`, where the turn is nearly over before its text appears. I then reread every late joint circle and PAILs or lift-off clip, and every other late clip with four or more late keyframes. That moved `standing-thoracic-cars` to partly late. Most of the simpler late clips had one reading, so check each step when correcting.

## Where the rule needs judgment

The rule was clear for the common lifts, holds and stretches. Two smaller cases needed a convention:

- **Cues over a still pose.** The rule does not say whether "open the arms" can stay up once the arms are open. I used the test under Method.
- **Names for gait events.** [`suitcase-carry`](../../motions/suitcase-carry.json) names each step by the event at its first instant, such as "Left Heel Strike". That fits the start of the step, but "Right Swing" appears when the right leg is already halfway through its swing. It is the one unclear motion.

## Code that depends on steps

Moving text between existing keyframes leaves keyframe times, poses and GLB animation alone. It can still change two things in any motion:

- **Phase buttons.** The viewer [joins neighboring keyframes with the same label](../../viewer/src/main.ts#L911) into one button and one loop, even if their cues differ. A changed label can split or join them.
- **Reviewed teaching text.** Editing a label or cue makes a `reviewed` teaching block [fail validation](../../scripts/tests/test_teaching.py#L136) until it is reviewed again. No motion has that status today.

Labels, highlights and keyframe positions also matter to the code and tests below.

| Code | What it reads | Motions |
| --- | --- | --- |
| [`updateToePressArrow`](../../viewer/src/training-props.ts#L57) | The first steps with `foot_intrinsics_R` as a primary and as a secondary muscle. They start the arrow and fade it out. A [test](../../viewer/test/viewer_framing.test.mjs#L435) also reads its keyframes by position. | `standing-hallux-press` (fine). Leave its highlights and keyframes alone. |
| [`updateWristArrow`](../../viewer/src/traction-props.ts#L107) | Keyframe positions: third, fourth, third from last and second from last. A [test](../../viewer/test/shoulder_wrist_traction.test.mjs) fixes the visible window at 2 to 5 s. | `manual-wrist-self-distraction` (partly late). Correct the text without adding or removing keyframes. |
| [`verify_rig.py`](../../scripts/verify_rig.py#L767) | The labels High turn, To your side, Press down and Peel open. | `shoulder-car` (fine) |
| [`jumps.test.mjs`](../../viewer/test/jumps.test.mjs) | The labels Pause, Push off, Flight, Land and Stick. | `low-two-foot-jump-to-stick`, `squat-jump-to-stick` (fine) |
| [`jumps.test.mjs`](../../viewer/test/jumps.test.mjs#L107) | The whole first and last keyframes, which must match, text and highlights included. | `low-pogo-hops` (fine) |
| [`pnf.test.mjs`](../../viewer/test/pnf.test.mjs) | Which step lights the working muscle. | `calf-hold-relax-at-a-wall`, `self-resisted-hamstring-hold-relax` (fine) |
| [`nordic.test.mjs`](../../viewer/test/nordic.test.mjs) | Exact keyframe times, and primary muscles equal to the motion's. | `partial-nordic-hamstring-curl` (fine) |
| [`viewer_framing.test.mjs`](../../viewer/test/viewer_framing.test.mjs#L203) | The time of the second keyframe, and of the fourth in the plank tilt. | `slider-mountain-climbers`, `seated-hallux-adduction`, `seated-ball-adduction`, `balance-platform-plank-tilt`, `suspension-lunge-fly`, `suspension-single-arm-lat-pull`, `trx-suspension-row` (late or partly late) |
| [`viewer_framing.test.mjs`](../../viewer/test/viewer_framing.test.mjs#L283) | The times of the second and third keyframes. | `banded-seated-knee-extension`, `banded-ankle-plantarflexion`, `seated-banded-ankle-eversion` (fine, or late only in the last cue) |
| [`ankle_equipment.test.mjs`](../../viewer/test/ankle_equipment.test.mjs#L225) | The time of the second keyframe. | `seated-banded-ankle-dorsiflexion`, `seated-banded-ankle-inversion`, `knee-to-wall-ankle-rock`, `bent-knee-wall-calf-stretch` (fine) |
| [`directional_hip_mobilization.test.mjs`](../../viewer/test/directional_hip_mobilization.test.mjs#L71) | The time of the second to last keyframe. | The six directional hip pulls listed in the test (fine) |
| [`viewer_playback.test.mjs`](../../viewer/test/viewer_playback.test.mjs#L47) | Text and muscle names from the motion file, but fixed highlight strengths at 0 and 7 s. | `90-90-hip-pails-rails` (late). New text passes. Changing the highlights on the first or last keyframe may need a test update. |

`verify_rig.py` also samples many other clips at fixed times. Other tests read the first and last poses of the boxing, crawling and carry clips. These check poses, so a text-only correction does not affect them.

## Poses that may contradict good advice

I found these in the joint angles while reading. I solved the skeleton for the hinge distances. I have not looked at any of them in the viewer, and this report does not fix them.

- **Low back arches as the hips lift.** [Fixed](../motion-audit/bridge-top-position.md) in [`glute-bridge`](../../motions/glute-bridge.json), `banded-hip-abduction-bridge`, `long-lever-heel-bridge` and `eccentric-slider-hamstring-curl`, where the lumbar angle went from about 2° to 24° of extension, and in `bridge-march` and `hamstring-bridge-walkout`, which held 24° throughout. Also fixed in `banded-glute-bridge`, `wall-bridge`, `balance-platform-band-bridge` and `hip-flexion-twist-bridge`, which reached 14° to 17°. All ten now stay at 2°. [`hip-thrust`](../../motions/hip-thrust.json) keeps it at zero.
- **Low back is extended where the text asks for a curl.** [Fixed](../motion-audit/low-back-curl/README.md) in `supine-hamstring-activation`, which went from 11° of extension to 24° of flexion, `single-leg-heel-dig-bridge`, from 8° to 24°, and `lumbar-roll-up`, from 8° to 3° of flexion in an [earlier repair](../spine-cutaway.md#does-the-roll-up-stay-curled) and now 11°. [Fixed](../motion-audit/supine-curl-support/README.md) in `reverse-crunch`, which went from 15° of extension to 24° of flexion, and `pelvic-roll-up-fly`, from 13° to 25°.
- **Weights hang well in front of the legs.** At the bottom of the hinge the wrists are ahead of the knees by about 46 cm in `dumbbell-stiff-leg-deadlift`, 38 cm in `barbell-romanian-deadlift` and 36 cm in `suitcase-hip-hinge`. The arms hang almost straight down from the shoulders. The Romanian deadlift's cue says the bar travels along the shins, so check it first.

## Every motion

Late keyframes are the times, in seconds, whose text is late. "Read twice" marks motions I reread in full after a sample check. The others had one full reading, and for the fine ones a second look at still and reversing steps. No verdict was settled by a script or a rule of thumb.

### 1. Squats, lunges and steps

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [adductor-twist-squat](../../motions/adductor-twist-squat.json) | Late | 0, 1.7, 3.1, 4.8 | No | Yes | Read twice |  |
| [balancing-hip-dip](../../motions/balancing-hip-dip.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [banded-twist-squat](../../motions/banded-twist-squat.json) | Late | 0, 1.7, 3.1, 4.8 | No | Yes | Read twice |  |
| [bulgarian-split-squat](../../motions/bulgarian-split-squat.json) | Late | 0, 1.7, 2.4 | Yes | Yes | Read |  |
| [cossack-squat-flow](../../motions/cossack-squat-flow.json) | Late | 0, 1.6, 2.9, 4.2 | Yes | Yes | Read twice |  |
| [goblet-box-squat](../../motions/goblet-box-squat.json) | Late | 0, 2.1, 2.7 | No | Yes | Read |  |
| [kettlebell-goblet-squat](../../motions/kettlebell-goblet-squat.json) | Late | 0, 1.65, 2.3 | Yes | Yes | Read |  |
| [lateral-kickstand-squat](../../motions/lateral-kickstand-squat.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [loaded-eccentric-step-down](../../motions/loaded-eccentric-step-down.json) | Late | 0, 3.7, 4.1 | No | Yes | Read |  |
| [padded-bar-box-squat](../../motions/padded-bar-box-squat.json) | Late | 0, 2.1, 2.7 | No | Yes | Read |  |
| [side-step-squat](../../motions/side-step-squat.json) | Late | 0, 0.85, 2.05, 3.05, 3.95, 5.1 | No | Yes | Read twice |  |
| [slant-board-squat](../../motions/slant-board-squat.json) | Late | 0, 1.7, 2.4 | Yes | Yes | Read |  |
| [stability-ball-hover-squat](../../motions/stability-ball-hover-squat.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [suspension-horse-squat](../../motions/suspension-horse-squat.json) | Late | 0, 1.4, 2.2 | No | Yes | Read |  |
| [suspension-hover-squat](../../motions/suspension-hover-squat.json) | Late | 0, 1.4, 2.2 | No | Yes | Read |  |
| [suspension-lunge-fly](../../motions/suspension-lunge-fly.json) | Late | 0, 1.8, 2.8, 4.3, 6.1 | No | Yes | Read twice | Test seeks by keyframe position. |
| [barbell-back-squat](../../motions/barbell-back-squat.json) | Fine |  |  |  | Read |  |
| [barbell-front-squat](../../motions/barbell-front-squat.json) | Fine |  |  |  | Read |  |
| [bench-sit-to-stand](../../motions/bench-sit-to-stand.json) | Fine |  |  |  | Read | Corrected in #164. |
| [bodyweight-squat](../../motions/bodyweight-squat.json) | Fine |  |  |  | Read | Corrected in #164. |
| [dumbbell-split-squat-slow-lowering](../../motions/dumbbell-split-squat-slow-lowering.json) | Fine |  |  | Yes | Read |  |
| [forward-step-down](../../motions/forward-step-down.json) | Fine |  |  | Yes | Read |  |
| [forward-step-up](../../motions/forward-step-up.json) | Fine |  |  |  | Read | Corrected in #164. |
| [front-foot-elevated-deep-split-squat](../../motions/front-foot-elevated-deep-split-squat.json) | Fine |  |  |  | Read |  |
| [hand-supported-mini-squat](../../motions/hand-supported-mini-squat.json) | Fine |  |  | Yes | Read |  |
| [lateral-step-down](../../motions/lateral-step-down.json) | Fine |  |  | Yes | Read |  |
| [lateral-step-up](../../motions/lateral-step-up.json) | Fine |  |  | Yes | Read |  |
| [mid-range-squat-isometric](../../motions/mid-range-squat-isometric.json) | Fine |  |  | Yes | Read |  |
| [mini-squat](../../motions/mini-squat.json) | Fine |  |  | Yes | Read |  |
| [offset-dumbbell-front-squat](../../motions/offset-dumbbell-front-squat.json) | Fine |  |  | Yes | Read |  |
| [reverse-lunge](../../motions/reverse-lunge.json) | Fine |  |  |  | Read | Corrected in #164. |
| [reverse-step-up](../../motions/reverse-step-up.json) | Fine |  |  | Yes | Read |  |
| [single-leg-mini-squat](../../motions/single-leg-mini-squat.json) | Fine |  |  | Yes | Read |  |
| [slow-eccentric-squat](../../motions/slow-eccentric-squat.json) | Fine |  |  | Yes | Read |  |
| [spanish-squat](../../motions/spanish-squat.json) | Fine |  |  |  | Read |  |
| [split-squat](../../motions/split-squat.json) | Fine |  |  |  | Read | Corrected in #164. |
| [wall-squat](../../motions/wall-squat.json) | Fine |  |  | Yes | Read |  |

### 2. Bridges and hip strength

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [balance-platform-band-bridge](../../motions/balance-platform-band-bridge.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [banded-glute-bridge](../../motions/banded-glute-bridge.json) | Late | 0, 1.5, 2.4 | Yes | Yes | Read |  |
| [banded-single-leg-carry-hip-thrust](../../motions/banded-single-leg-carry-hip-thrust.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [bench-bridge-march](../../motions/bench-bridge-march.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [braced-slider-lunge-head-turn](../../motions/braced-slider-lunge-head-turn.json) | Late | 0, 1.8, 3.1 | No | Yes | Read twice |  |
| [elevated-bridge-march](../../motions/elevated-bridge-march.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [hip-flexion-twist-bridge](../../motions/hip-flexion-twist-bridge.json) | Late | 0, 1.2, 2.6, 4, 5.2 | Yes | Yes | Read twice |  |
| [quadruped-hip-sweep](../../motions/quadruped-hip-sweep.json) | Late | 0, 1.3, 2.5, 4.2, 5.2 | No | Yes | Read twice |  |
| [seated-loaded-hip-flexion](../../motions/seated-loaded-hip-flexion.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [side-lying-bent-knee-abduction](../../motions/side-lying-bent-knee-abduction.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [side-lying-hip-ir-isometric](../../motions/side-lying-hip-ir-isometric.json) | Late | 0, 1.4, 3.8 | No | Yes | Read |  |
| [side-lying-lateral-leg-raise](../../motions/side-lying-lateral-leg-raise.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [side-supported-hip-extension-adduction](../../motions/side-supported-hip-extension-adduction.json) | Late | 1.2, 2.6, 3.8 | No | Yes | Read twice |  |
| [side-supported-hip-flexion](../../motions/side-supported-hip-flexion.json) | Late | 1.2, 2.6, 3.8 | No | Yes | Read twice |  |
| [single-hip-step-bridge](../../motions/single-hip-step-bridge.json) | Late | 0, 1.6, 2.8 | Yes | Yes | Read twice |  |
| [single-leg-heel-dig-bridge](../../motions/single-leg-heel-dig-bridge.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [standing-block-hip-abduction](../../motions/standing-block-hip-abduction.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [standing-slider-adduction](../../motions/standing-slider-adduction.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [sumo-wall-sit-hip-thrust](../../motions/sumo-wall-sit-hip-thrust.json) | Late | 0, 1.8, 3.1, 4.3 | No | Yes | Read twice |  |
| [supine-hamstring-activation](../../motions/supine-hamstring-activation.json) | Late | 0, 1.4, 3.4 | Yes | Yes | Read |  |
| [wall-bridge](../../motions/wall-bridge.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [wall-sit-hamstring-tuck](../../motions/wall-sit-hamstring-tuck.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [hip-thrust](../../motions/hip-thrust.json) | Partly late | 0, 1.8 | Yes |  | Read twice | Set up shows as the lift begins, and Top shows while the hips start down. |
| [seated-ball-adduction](../../motions/seated-ball-adduction.json) | Partly late | 4.2 | No | Yes | Read twice | Hold shows while the squeeze releases. Test seeks by keyframe position. |
| [wall-slider-hamstring-lunge](../../motions/wall-slider-hamstring-lunge.json) | Partly late | 0, 1.8 | No | Yes | Read twice | The pull at 3.1 s matches the rise. |
| [banded-hip-abduction-bridge](../../motions/banded-hip-abduction-bridge.json) | Fine |  |  | Yes | Read |  |
| [banded-seated-hip-abduction-hold](../../motions/banded-seated-hip-abduction-hold.json) | Fine |  |  | Yes | Read |  |
| [bridge-march](../../motions/bridge-march.json) | Fine |  |  | Yes | Read |  |
| [glute-bridge](../../motions/glute-bridge.json) | Fine |  |  |  | Read | Corrected in #164. |
| [hamstring-bridge-walkout](../../motions/hamstring-bridge-walkout.json) | Fine |  |  | Yes | Read |  |
| [heel-dig-with-block](../../motions/heel-dig-with-block.json) | Fine |  |  |  | Read |  |
| [long-lever-heel-bridge](../../motions/long-lever-heel-bridge.json) | Fine |  |  | Yes | Read |  |
| [side-lying-clamshell](../../motions/side-lying-clamshell.json) | Fine |  |  |  | Read | Corrected in #164. |
| [standing-hip-abduction-hold](../../motions/standing-hip-abduction-hold.json) | Fine |  |  | Yes | Read |  |
| [standing-hip-hitch](../../motions/standing-hip-hitch.json) | Fine |  |  | Yes | Read |  |
| [wall-hamstring-activation](../../motions/wall-hamstring-activation.json) | Fine |  |  |  | Read |  |
| [wall-hip-abduction-press](../../motions/wall-hip-abduction-press.json) | Fine |  |  | Yes | Read |  |

### 3. Hinges and deadlifts

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [alternating-loaded-hip-hinges](../../motions/alternating-loaded-hip-hinges.json) | Late | 0, 1.7, 3, 4.7 | No | Yes | Read twice |  |
| [kickstand-hip-hinge](../../motions/kickstand-hip-hinge.json) | Late | 0, 1.5, 2.2 | Yes | Yes | Read |  |
| [supported-hinge-rotation-reach](../../motions/supported-hinge-rotation-reach.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [supported-single-leg-dumbbell-rdl](../../motions/supported-single-leg-dumbbell-rdl.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [barbell-romanian-deadlift](../../motions/barbell-romanian-deadlift.json) | Partly late | 0, 2.45 | Yes | Yes | Read twice | Setup shows over most of the hinge, and the bottom pause shows over most of the rise. |
| [kettlebell-swing](../../motions/kettlebell-swing.json) | Partly late | 0, 0.9 | Yes | Yes | Read twice | The clip opens with the hips extending under a backswing label. The drop at 1.3 s is right. |
| [kickstand-kettlebell-deadlift](../../motions/kickstand-kettlebell-deadlift.json) | Partly late | 0, 1.6 | Yes | Yes | Read twice | The hinge and the first half of the rise are late. |
| [conventional-barbell-deadlift](../../motions/conventional-barbell-deadlift.json) | Fine |  |  |  | Read |  |
| [dumbbell-stiff-leg-deadlift](../../motions/dumbbell-stiff-leg-deadlift.json) | Fine |  |  |  | Read | Corrected in #164. |
| [kettlebell-windmill](../../motions/kettlebell-windmill.json) | Fine |  |  |  | Read |  |
| [one-arm-kettlebell-swing](../../motions/one-arm-kettlebell-swing.json) | Fine |  |  |  | Read twice |  |
| [seated-good-morning](../../motions/seated-good-morning.json) | Fine |  |  |  | Read |  |
| [single-leg-romanian-deadlift](../../motions/single-leg-romanian-deadlift.json) | Fine |  |  | Yes | Read |  |
| [suitcase-hip-hinge](../../motions/suitcase-hip-hinge.json) | Fine |  |  | Yes | Read |  |
| [tall-kneeling-hip-hinge](../../motions/tall-kneeling-hip-hinge.json) | Fine |  |  | Yes | Read |  |
| [two-handed-floor-to-waist-kettlebell-lift](../../motions/two-handed-floor-to-waist-kettlebell-lift.json) | Fine |  |  |  | Read |  |

### 4. Pushing and pulling

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [balance-platform-push-up-hold](../../motions/balance-platform-push-up-hold.json) | Late | 0, 1.4, 3.9 | No | Yes | Read |  |
| [bench-supported-kettlebell-row](../../motions/bench-supported-kettlebell-row.json) | Late | 0, 1.4 | No | Yes | Read twice |  |
| [double-push-up](../../motions/double-push-up.json) | Late | 0, 0.9, 1.6, 2.5 | Yes | Yes | Read twice |  |
| [floor-half-angel-fly](../../motions/floor-half-angel-fly.json) | Late | 0, 1.8, 3.2, 4.6 | No | Yes | Read twice |  |
| [floor-press-hover](../../motions/floor-press-hover.json) | Late | 0, 1.4, 3.2 | No | Yes | Read |  |
| [floor-press-hover-abduction](../../motions/floor-press-hover-abduction.json) | Late | 0, 1, 2.5, 4 | No | Yes | Read twice |  |
| [heel-supported-dumbbell-pullover](../../motions/heel-supported-dumbbell-pullover.json) | Late | 0, 2 | No | Yes | Read twice |  |
| [kneeling-suspension-triceps-extension](../../motions/kneeling-suspension-triceps-extension.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [pull-up](../../motions/pull-up.json) | Late | 0, 0.6, 1.8, 2.5 | Yes | Yes | Read twice |  |
| [seated-dumbbell-triceps-extension](../../motions/seated-dumbbell-triceps-extension.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [single-arm-floor-fly](../../motions/single-arm-floor-fly.json) | Late | 0, 1.4 | No | Yes | Read twice |  |
| [split-stance-lateral-band-row](../../motions/split-stance-lateral-band-row.json) | Late | 0, 1.4 | No | Yes | Read twice |  |
| [suspension-overhead-push-up](../../motions/suspension-overhead-push-up.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [trx-suspension-row](../../motions/trx-suspension-row.json) | Late | 0, 1.45, 2 | Yes | Yes | Read | Test seeks by keyframe position. |
| [wide-to-supinated-floor-press](../../motions/wide-to-supinated-floor-press.json) | Late | 0, 1.2, 2.6, 3.8 | No | Yes | Read twice |  |
| [dumbbell-bench-press](../../motions/dumbbell-bench-press.json) | Partly late | 0 | Yes | Yes | Read twice | Only the first 0.6 s is late. The start text shows as the weights begin to lower. |
| [dumbbell-bent-over-row](../../motions/dumbbell-bent-over-row.json) | Partly late | 0, 1.4 | Yes | Yes | Read twice | Hang covers the first half of the pull, and Top covers the first half of the lowering. |
| [eccentric-dumbbell-curl](../../motions/eccentric-dumbbell-curl.json) | Partly late | 0, 0.7, 4.3 | No | Yes | Read twice | Release shows over the slow lowering, and Eccentric lower shows as the other hand comes back. |
| [split-stance-horizontal-band-row](../../motions/split-stance-horizontal-band-row.json) | Partly late | 0, 2.3, 3.3 | No | Yes | Read twice | The row at 1.2 s is right. |
| [split-stance-row-to-high-abduction](../../motions/split-stance-row-to-high-abduction.json) | Partly late | 0, 2.3, 3.3 | No | Yes | Read twice | The row at 1.2 s is right. |
| [band-resisted-elbow-flexion](../../motions/band-resisted-elbow-flexion.json) | Fine |  |  | Yes | Read |  |
| [barbell-bench-press](../../motions/barbell-bench-press.json) | Fine |  |  |  | Read |  |
| [dumbbell-hammer-curl](../../motions/dumbbell-hammer-curl.json) | Fine |  |  |  | Read | Corrected in #164. |
| [hammer-curl-midpoint-hold](../../motions/hammer-curl-midpoint-hold.json) | Fine |  |  | Yes | Read |  |
| [incline-push-up](../../motions/incline-push-up.json) | Fine |  |  | Yes | Read |  |
| [pike-push-up](../../motions/pike-push-up.json) | Fine |  |  | Yes | Read |  |
| [push-up](../../motions/push-up.json) | Fine |  |  |  | Read | Corrected in #164. |
| [scapular-pull-up](../../motions/scapular-pull-up.json) | Fine |  |  | Yes | Read |  |
| [single-arm-dumbbell-row](../../motions/single-arm-dumbbell-row.json) | Fine |  |  |  | Read | Corrected in #164. |
| [slow-dumbbell-triceps-kickback](../../motions/slow-dumbbell-triceps-kickback.json) | Fine |  |  | Yes | Read |  |
| [wall-push-up](../../motions/wall-push-up.json) | Fine |  |  |  | Read | Corrected in #164. |

### 5. Shoulder strength

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [bench-external-rotation-eccentric](../../motions/bench-external-rotation-eccentric.json) | Late | 0, 4 | No | Yes | Read twice |  |
| [club-external-rotation-lift](../../motions/club-external-rotation-lift.json) | Late | 0, 1.3, 2.8, 4.2 | No | Yes | Read twice |  |
| [dumbbell-arm-bar-roll](../../motions/dumbbell-arm-bar-roll.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [dumbbell-lateral-raise](../../motions/dumbbell-lateral-raise.json) | Late | 0, 1.3, 1.85 | Yes | Yes | Read twice |  |
| [kneeling-overhead-lift-off](../../motions/kneeling-overhead-lift-off.json) | Late | 0, 1.4, 3.4 | No | Yes | Read |  |
| [one-arm-kneeling-scapular-push-up](../../motions/one-arm-kneeling-scapular-push-up.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [quadruped-dumbbell-shoulder-extension](../../motions/quadruped-dumbbell-shoulder-extension.json) | Late | 0, 0.9 | No | Yes | Read twice |  |
| [quadruped-overhead-band-row](../../motions/quadruped-overhead-band-row.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [seated-dowel-front-raise](../../motions/seated-dowel-front-raise.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [seated-rotation-with-shrug](../../motions/seated-rotation-with-shrug.json) | Late | 0, 1.5, 3.5, 4.5 | Yes | Yes | Read twice |  |
| [seated-scapular-depression](../../motions/seated-scapular-depression.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [standing-half-angel-lift](../../motions/standing-half-angel-lift.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [suspension-alligator](../../motions/suspension-alligator.json) | Late | 0, 1.5, 3.2, 4.7 | No | Yes | Read twice |  |
| [suspension-iron-angels](../../motions/suspension-iron-angels.json) | Late | 0, 1.5, 3, 4.5 | No | Yes | Read twice |  |
| [suspension-lat-pull](../../motions/suspension-lat-pull.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [suspension-single-arm-lat-pull](../../motions/suspension-single-arm-lat-pull.json) | Late | 0, 1.4, 2 | No | Yes | Read | Test seeks by keyframe position. |
| [wall-sit-hinge-fly](../../motions/wall-sit-hinge-fly.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [overhead-press](../../motions/overhead-press.json) | Partly late | 0, 2.15 | Yes | Yes | Read twice | Rack text covers the first half of the press, and Lockout Hold covers the whole lowering. |
| [prone-triceps-pulse-extension](../../motions/prone-triceps-pulse-extension.json) | Partly late | 0.65, 1.3, 2.3, 3 | No | Yes | Read twice |  |
| [seated-external-rotation-curl](../../motions/seated-external-rotation-curl.json) | Partly late | 0, 1.2, 2.7, 5.6 | Yes | Yes | Read twice | The step at 4 s matches the elbows opening. |
| [weighted-prone-shoulder-hover](../../motions/weighted-prone-shoulder-hover.json) | Partly late | 0, 1.4, 3, 3.7 | No | Yes | Read twice | The outward turn at 5.3 s is right. |
| [zero-curl-external-rotation](../../motions/zero-curl-external-rotation.json) | Partly late | 0, 1.2, 2.7, 5.6 | Yes | Yes | Read twice | The step at 4 s matches the elbows opening. |
| [band-pull-apart](../../motions/band-pull-apart.json) | Fine |  |  |  | Read | Corrected in #164. |
| [band-shoulder-extension](../../motions/band-shoulder-extension.json) | Fine |  |  | Yes | Read |  |
| [band-shoulder-external-rotation-at-shoulder-height](../../motions/band-shoulder-external-rotation-at-shoulder-height.json) | Fine |  |  | Yes | Read |  |
| [banded-external-rotation-hold](../../motions/banded-external-rotation-hold.json) | Fine |  |  | Yes | Read |  |
| [dumbbell-scaption-hold](../../motions/dumbbell-scaption-hold.json) | Fine |  |  | Yes | Read |  |
| [prone-i-raise](../../motions/prone-i-raise.json) | Fine |  |  | Yes | Read |  |
| [prone-t-raise](../../motions/prone-t-raise.json) | Fine |  |  | Yes | Read |  |
| [prone-w-raise](../../motions/prone-w-raise.json) | Fine |  |  | Yes | Read |  |
| [prone-y-raise](../../motions/prone-y-raise.json) | Fine |  |  | Yes | Read |  |
| [quadruped-scapular-push-up](../../motions/quadruped-scapular-push-up.json) | Fine |  |  | Yes | Read |  |
| [side-lying-external-rotation](../../motions/side-lying-external-rotation.json) | Fine |  |  | Yes | Read |  |
| [standing-band-external-rotation](../../motions/standing-band-external-rotation.json) | Fine |  |  | Yes | Read |  |
| [standing-band-internal-rotation](../../motions/standing-band-internal-rotation.json) | Fine |  |  | Yes | Read |  |
| [standing-low-scapular-set](../../motions/standing-low-scapular-set.json) | Fine |  |  | Yes | Read |  |
| [supine-serratus-punch](../../motions/supine-serratus-punch.json) | Fine |  |  | Yes | Read |  |

### 6. Core

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [alternating-leg-lifts](../../motions/alternating-leg-lifts.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [balance-dome-myotatic-crunch](../../motions/balance-dome-myotatic-crunch.json) | Late | 0, 1.9, 2.7 | No | Yes | Read twice |  |
| [balance-platform-plank-tilt](../../motions/balance-platform-plank-tilt.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice | Test seeks by keyframe position. |
| [half-kneeling-ball-twist-press](../../motions/half-kneeling-ball-twist-press.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [half-kneeling-side-bend](../../motions/half-kneeling-side-bend.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [hollow-ankle-taps](../../motions/hollow-ankle-taps.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [incline-roman-chair-side-bend](../../motions/incline-roman-chair-side-bend.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [kneeling-forearm-plank](../../motions/kneeling-forearm-plank.json) | Late | 0, 1.4, 4.4 | No | Yes | Read |  |
| [knees-up-cross-crunch](../../motions/knees-up-cross-crunch.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [loaded-bird-dog](../../motions/loaded-bird-dog.json) | Late | 0, 1, 2.6, 3.9, 5.3 | No | Yes | Read twice |  |
| [mini-wipers](../../motions/mini-wipers.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [pelvic-roll-up-fly](../../motions/pelvic-roll-up-fly.json) | Late | 0, 1.4 | No | Yes | Read twice |  |
| [slider-mountain-climbers](../../motions/slider-mountain-climbers.json) | Late | 0, 0.75, 1.5, 2.25 | No | Yes | Read twice | Test seeks by keyframe position. |
| [stability-ball-dead-bug](../../motions/stability-ball-dead-bug.json) | Late | 0, 1.8, 3.4, 5.2 | No | Yes | Read twice |  |
| [thoracic-twist-crunch](../../motions/thoracic-twist-crunch.json) | Late | 0, 1.2, 2.3, 3.5 | No | Yes | Read twice |  |
| [bent-knee-curl-up](../../motions/bent-knee-curl-up.json) | Fine |  |  | Yes | Read |  |
| [bent-knee-fallout](../../motions/bent-knee-fallout.json) | Fine |  |  | Yes | Read |  |
| [bent-knee-hollow-hold](../../motions/bent-knee-hollow-hold.json) | Fine |  |  | Yes | Read |  |
| [bird-dog](../../motions/bird-dog.json) | Fine |  |  |  | Read | Corrected in #164. |
| [dead-bug](../../motions/dead-bug.json) | Fine |  |  |  | Read | Corrected in #164. |
| [dead-bug-arm-lowering](../../motions/dead-bug-arm-lowering.json) | Fine |  |  | Yes | Read |  |
| [double-knee-fold](../../motions/double-knee-fold.json) | Fine |  |  | Yes | Read |  |
| [forearm-plank](../../motions/forearm-plank.json) | Fine |  |  | Yes | Read |  |
| [half-kneeling-anti-rotation-row](../../motions/half-kneeling-anti-rotation-row.json) | Fine |  |  | Yes | Read |  |
| [half-kneeling-band-press-hold](../../motions/half-kneeling-band-press-hold.json) | Fine |  |  | Yes | Read |  |
| [half-kneeling-single-arm-dumbbell-press](../../motions/half-kneeling-single-arm-dumbbell-press.json) | Fine |  |  | Yes | Read |  |
| [hanging-knee-raise](../../motions/hanging-knee-raise.json) | Fine |  |  | Yes | Read |  |
| [high-plank-shoulder-taps](../../motions/high-plank-shoulder-taps.json) | Fine |  |  |  | Read |  |
| [hollow-rock](../../motions/hollow-rock.json) | Fine |  |  | Yes | Read |  |
| [kneeling-side-bridge](../../motions/kneeling-side-bridge.json) | Fine |  |  | Yes | Read |  |
| [modified-curl-up](../../motions/modified-curl-up.json) | Fine |  |  | Yes | Read |  |
| [offset-dead-bug-leg-reach](../../motions/offset-dead-bug-leg-reach.json) | Fine |  |  | Yes | Read |  |
| [prone-chest-lift](../../motions/prone-chest-lift.json) | Fine |  |  | Yes | Read |  |
| [quadruped-arm-reach](../../motions/quadruped-arm-reach.json) | Fine |  |  | Yes | Read |  |
| [quadruped-knee-hover](../../motions/quadruped-knee-hover.json) | Fine |  |  | Yes | Read |  |
| [quadruped-knee-to-elbow](../../motions/quadruped-knee-to-elbow.json) | Fine |  |  | Yes | Read |  |
| [quadruped-leg-extension](../../motions/quadruped-leg-extension.json) | Fine |  |  | Yes | Read |  |
| [reverse-crunch](../../motions/reverse-crunch.json) | Fine |  |  | Yes | Read |  |
| [side-plank](../../motions/side-plank.json) | Fine |  |  | Yes | Read |  |
| [single-arm-floor-press](../../motions/single-arm-floor-press.json) | Fine |  |  | Yes | Read |  |
| [single-arm-pullover-hold](../../motions/single-arm-pullover-hold.json) | Fine |  |  | Yes | Read |  |
| [standing-single-arm-anti-rotation-press](../../motions/standing-single-arm-anti-rotation-press.json) | Fine |  |  | Yes | Read |  |
| [straight-leg-l-sit](../../motions/straight-leg-l-sit.json) | Fine |  |  | Yes | Read |  |
| [supine-cross-body-reach](../../motions/supine-cross-body-reach.json) | Fine |  |  | Yes | Read |  |
| [supine-march](../../motions/supine-march.json) | Fine |  |  | Yes | Read |  |
| [supine-single-leg-stretch](../../motions/supine-single-leg-stretch.json) | Fine |  |  | Yes | Read |  |
| [tabletop-heel-tap](../../motions/tabletop-heel-tap.json) | Fine |  |  | Yes | Read |  |
| [tall-kneeling-band-anti-rotation-press](../../motions/tall-kneeling-band-anti-rotation-press.json) | Fine |  |  |  | Read |  |
| [tall-kneeling-dumbbell-overhead-raise](../../motions/tall-kneeling-dumbbell-overhead-raise.json) | Fine |  |  | Yes | Read |  |
| [tuck-l-sit](../../motions/tuck-l-sit.json) | Fine |  |  | Yes | Read |  |

### 7. Balance and weight shift

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [suitcase-step-and-balance](../../motions/suitcase-step-and-balance.json) | Partly late | 0, 1.6, 2.8 | Yes | Yes | Read twice | The step back at 3.9 s is right. |
| [diagonal-weight-shift](../../motions/diagonal-weight-shift.json) | Fine |  |  | Yes | Read |  |
| [eight-direction-star-excursion](../../motions/eight-direction-star-excursion.json) | Fine |  |  | Yes | Read |  |
| [forward-and-backward-weight-shift](../../motions/forward-and-backward-weight-shift.json) | Fine |  |  | Yes | Read |  |
| [lateral-weight-shift](../../motions/lateral-weight-shift.json) | Fine |  |  | Yes | Read |  |
| [narrow-stance-head-turns](../../motions/narrow-stance-head-turns.json) | Fine |  |  | Yes | Read |  |
| [quiet-tandem-stance](../../motions/quiet-tandem-stance.json) | Fine |  |  | Yes | Read |  |
| [semi-tandem-stance](../../motions/semi-tandem-stance.json) | Fine |  |  | Yes | Read |  |
| [single-arm-overhead-balance](../../motions/single-arm-overhead-balance.json) | Fine |  |  | Yes | Read |  |
| [single-leg-balance](../../motions/single-leg-balance.json) | Fine |  |  |  | Read | Corrected in #164. |
| [single-leg-balance-with-arm-sweep](../../motions/single-leg-balance-with-arm-sweep.json) | Fine |  |  | Yes | Read |  |
| [single-leg-balance-with-head-turns](../../motions/single-leg-balance-with-head-turns.json) | Fine |  |  | Yes | Read |  |
| [single-leg-cross-body-reach](../../motions/single-leg-cross-body-reach.json) | Fine |  |  | Yes | Read |  |
| [single-leg-diagonal-arm-sweep](../../motions/single-leg-diagonal-arm-sweep.json) | Fine |  |  | Yes | Read |  |
| [single-leg-forward-reach](../../motions/single-leg-forward-reach.json) | Fine |  |  | Yes | Read |  |
| [single-leg-hand-reaches-around-a-clock](../../motions/single-leg-hand-reaches-around-a-clock.json) | Fine |  |  | Yes | Read |  |
| [single-leg-hip-airplane](../../motions/single-leg-hip-airplane.json) | Fine |  |  | Yes | Read |  |
| [single-leg-hip-opening-balance](../../motions/single-leg-hip-opening-balance.json) | Fine |  |  | Yes | Read |  |
| [single-leg-knee-extension-balance](../../motions/single-leg-knee-extension-balance.json) | Fine |  |  | Yes | Read |  |
| [single-leg-overhead-ball-lift](../../motions/single-leg-overhead-ball-lift.json) | Fine |  |  | Yes | Read |  |
| [single-leg-short-foot-with-knee-drive](../../motions/single-leg-short-foot-with-knee-drive.json) | Fine |  |  |  | Read |  |
| [single-leg-side-bend-and-reach](../../motions/single-leg-side-bend-and-reach.json) | Fine |  |  | Yes | Read |  |
| [staggered-stance-arm-raise](../../motions/staggered-stance-arm-raise.json) | Fine |  |  | Yes | Read |  |
| [staggered-stance-trunk-turns](../../motions/staggered-stance-trunk-turns.json) | Fine |  |  | Yes | Read |  |
| [tandem-stance-head-nod](../../motions/tandem-stance-head-nod.json) | Fine |  |  | Yes | Read |  |
| [three-direction-toe-reach](../../motions/three-direction-toe-reach.json) | Fine |  |  | Yes | Read |  |
| [y-pattern-toe-reaches](../../motions/y-pattern-toe-reaches.json) | Fine |  |  | Yes | Read |  |

### 8. Calf, ankle and foot

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [alternating-loaded-seated-calf-raise](../../motions/alternating-loaded-seated-calf-raise.json) | Late | 0, 1, 2, 3 | Yes | Yes | Read twice |  |
| [isometric-hallux-press](../../motions/isometric-hallux-press.json) | Late | 0, 3.2 | Yes | Yes | Read twice | The still press at 1.2 s is right. |
| [rear-foot-plantarflexion-press](../../motions/rear-foot-plantarflexion-press.json) | Late | 0, 1.6, 3.4 | Yes | Yes | Read twice |  |
| [seated-banded-calf-raise](../../motions/seated-banded-calf-raise.json) | Late | 0, 1.4, 2.2 | Yes | Yes | Read |  |
| [seated-block-calf-raise](../../motions/seated-block-calf-raise.json) | Late | 0, 1.4, 2.2 | Yes | Yes | Read |  |
| [seated-hallux-adduction](../../motions/seated-hallux-adduction.json) | Late | 0, 1.6, 3.2 | No | Yes | Read twice | Test seeks by keyframe position. |
| [standing-ankle-inversion-eversion](../../motions/standing-ankle-inversion-eversion.json) | Late | 0, 1.4, 3.8 | No | Yes | Read twice |  |
| [supported-kettlebell-calf-raise](../../motions/supported-kettlebell-calf-raise.json) | Late | 0, 1.3, 2 | No | Yes | Read |  |
| [seated-banded-ankle-eversion](../../motions/seated-banded-ankle-eversion.json) | Partly late | 5 | No |  | Read twice | Only the cue is late. It asks to bring the feet parallel after they have arrived. Test seeks by keyframe position. |
| [active-toe-curl-and-release](../../motions/active-toe-curl-and-release.json) | Fine |  |  | Yes | Read |  |
| [ankle-pump](../../motions/ankle-pump.json) | Fine |  |  | Yes | Read |  |
| [banded-ankle-plantarflexion](../../motions/banded-ankle-plantarflexion.json) | Fine |  |  |  | Read | Test seeks by keyframe position. |
| [bent-knee-heel-drop-off-a-step](../../motions/bent-knee-heel-drop-off-a-step.json) | Fine |  |  | Yes | Read |  |
| [bent-knee-single-leg-heel-lowering](../../motions/bent-knee-single-leg-heel-lowering.json) | Fine |  |  | Yes | Read |  |
| [bent-knee-soleus-raise](../../motions/bent-knee-soleus-raise.json) | Fine |  |  | Yes | Read |  |
| [bent-knee-wall-calf-stretch](../../motions/bent-knee-wall-calf-stretch.json) | Fine |  |  |  | Read |  |
| [big-toe-side-glide](../../motions/big-toe-side-glide.json) | Fine |  |  | Yes | Read |  |
| [calf-foam-roll](../../motions/calf-foam-roll.json) | Fine |  |  |  | Read |  |
| [calf-hold-relax-at-a-wall](../../motions/calf-hold-relax-at-a-wall.json) | Fine |  |  |  | Read | `pnf.test.mjs` reads the highlights. |
| [dumbbell-calf-raise](../../motions/dumbbell-calf-raise.json) | Fine |  |  | Yes | Read |  |
| [elevated-foot-banded-ankle-rock](../../motions/elevated-foot-banded-ankle-rock.json) | Fine |  |  | Yes | Read |  |
| [half-kneeling-ankle-rock](../../motions/half-kneeling-ankle-rock.json) | Fine |  |  | Yes | Read |  |
| [knee-to-wall-ankle-rock](../../motions/knee-to-wall-ankle-rock.json) | Fine |  |  |  | Read |  |
| [seated-banded-ankle-dorsiflexion](../../motions/seated-banded-ankle-dorsiflexion.json) | Fine |  |  |  | Read |  |
| [seated-banded-ankle-inversion](../../motions/seated-banded-ankle-inversion.json) | Fine |  |  |  | Read |  |
| [seated-heel-and-toe-rock](../../motions/seated-heel-and-toe-rock.json) | Fine |  |  | Yes | Read |  |
| [seated-short-foot](../../motions/seated-short-foot.json) | Fine |  |  | Yes | Read |  |
| [seated-tibialis-raise](../../motions/seated-tibialis-raise.json) | Fine |  |  | Yes | Read |  |
| [seated-toe-fan](../../motions/seated-toe-fan.json) | Fine |  |  | Yes | Read |  |
| [seated-toe-yoga](../../motions/seated-toe-yoga.json) | Fine |  |  | Yes | Read |  |
| [single-leg-calf-isometric](../../motions/single-leg-calf-isometric.json) | Fine |  |  | Yes | Read |  |
| [standing-calf-raise](../../motions/standing-calf-raise.json) | Fine |  |  |  | Read | Corrected in #164. |
| [standing-hallux-press](../../motions/standing-hallux-press.json) | Fine |  |  |  | Read | Toe arrow reads the highlights. |
| [standing-tibialis-raise](../../motions/standing-tibialis-raise.json) | Fine |  |  | Yes | Read |  |
| [straight-knee-heel-drop-off-a-step](../../motions/straight-knee-heel-drop-off-a-step.json) | Fine |  |  | Yes | Read |  |

### 9. Knee and thigh isolation

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [half-kneeling-hamstring-curl](../../motions/half-kneeling-hamstring-curl.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [knee-tibial-rotation](../../motions/knee-tibial-rotation.json) | Late | 0, 1.4, 2.6, 3.8, 5.1 | Yes | Yes | Read twice |  |
| [supported-standing-hamstring-curl](../../motions/supported-standing-hamstring-curl.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [banded-seated-knee-extension](../../motions/banded-seated-knee-extension.json) | Fine |  |  |  | Read | Test seeks by keyframe position. |
| [eccentric-slider-hamstring-curl](../../motions/eccentric-slider-hamstring-curl.json) | Fine |  |  |  | Read |  |
| [floor-seated-tibial-rotation](../../motions/floor-seated-tibial-rotation.json) | Fine |  |  |  | Read |  |
| [long-arc-knee-extension](../../motions/long-arc-knee-extension.json) | Fine |  |  | Yes | Read |  |
| [partial-nordic-hamstring-curl](../../motions/partial-nordic-hamstring-curl.json) | Fine |  |  |  | Read | `nordic.test.mjs` checks times and highlights. |
| [quadriceps-foam-roll](../../motions/quadriceps-foam-roll.json) | Fine |  |  |  | Read |  |
| [seated-heel-drag-hold](../../motions/seated-heel-drag-hold.json) | Fine |  |  | Yes | Read |  |
| [seated-knee-flexion-slide](../../motions/seated-knee-flexion-slide.json) | Fine |  |  | Yes | Read |  |
| [seated-mid-range-knee-extension-hold](../../motions/seated-mid-range-knee-extension-hold.json) | Fine |  |  | Yes | Read |  |
| [seated-tibial-rotation](../../motions/seated-tibial-rotation.json) | Fine |  |  |  | Read |  |
| [short-arc-knee-extension](../../motions/short-arc-knee-extension.json) | Fine |  |  | Yes | Read |  |
| [standing-bent-knee-hamstring-hold](../../motions/standing-bent-knee-hamstring-hold.json) | Fine |  |  | Yes | Read |  |
| [standing-terminal-knee-extension](../../motions/standing-terminal-knee-extension.json) | Fine |  |  | Yes | Read |  |
| [supine-heel-slide](../../motions/supine-heel-slide.json) | Fine |  |  | Yes | Read |  |
| [supine-quad-set](../../motions/supine-quad-set.json) | Fine |  |  | Yes | Read |  |
| [supine-straight-leg-raise](../../motions/supine-straight-leg-raise.json) | Fine |  |  | Yes | Read |  |
| [tall-kneeling-reverse-nordic](../../motions/tall-kneeling-reverse-nordic.json) | Fine |  |  | Yes | Read |  |

### 10. Neck

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [cervical-retraction-into-extension](../../motions/cervical-retraction-into-extension.json) | Fine |  |  | Yes | Read |  |
| [chin-tuck-with-head-lift](../../motions/chin-tuck-with-head-lift.json) | Fine |  |  | Yes | Read |  |
| [levator-scapulae-stretch](../../motions/levator-scapulae-stretch.json) | Fine |  |  | Yes | Read |  |
| [neutral-cervical-rotation-isometric](../../motions/neutral-cervical-rotation-isometric.json) | Fine |  |  | Yes | Read |  |
| [prone-neck-extension-to-neutral](../../motions/prone-neck-extension-to-neutral.json) | Fine |  |  | Yes | Read |  |
| [quadruped-cervical-retraction](../../motions/quadruped-cervical-retraction.json) | Fine |  |  | Yes | Read |  |
| [scalene-stretch](../../motions/scalene-stretch.json) | Fine |  |  | Yes | Read |  |
| [seated-cervical-extension-isometric](../../motions/seated-cervical-extension-isometric.json) | Fine |  |  | Yes | Read |  |
| [seated-cervical-flexion-isometric](../../motions/seated-cervical-flexion-isometric.json) | Fine |  |  | Yes | Read |  |
| [seated-cervical-rotation](../../motions/seated-cervical-rotation.json) | Fine |  |  |  | Read | Corrected in #164. |
| [seated-cervical-side-bend-isometric](../../motions/seated-cervical-side-bend-isometric.json) | Fine |  |  | Yes | Read |  |
| [seated-chin-tuck](../../motions/seated-chin-tuck.json) | Fine |  |  |  | Read | Corrected in #164. |
| [seated-neck-extension](../../motions/seated-neck-extension.json) | Fine |  |  | Yes | Read |  |
| [seated-neck-flexion](../../motions/seated-neck-flexion.json) | Fine |  |  | Yes | Read |  |
| [standing-wall-chin-tuck](../../motions/standing-wall-chin-tuck.json) | Fine |  |  | Yes | Read |  |
| [supine-chin-nod](../../motions/supine-chin-nod.json) | Fine |  |  | Yes | Read |  |
| [upper-trapezius-stretch](../../motions/upper-trapezius-stretch.json) | Fine |  |  | Yes | Read |  |

### 11. Spine mobility

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [bench-braced-cat-cow](../../motions/bench-braced-cat-cow.json) | Late | 0, 1.4, 2 | No | Yes | Read twice |  |
| [bench-braced-side-bend](../../motions/bench-braced-side-bend.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [cat-cow](../../motions/cat-cow.json) | Late | 0, 1.5, 2.8, 4.2 | Yes | Yes | Read twice |  |
| [lumbar-cat-stretch](../../motions/lumbar-cat-stretch.json) | Late | 0, 1.4, 3 | No | Yes | Read |  |
| [lumbar-locked-thoracic-segmentation](../../motions/lumbar-locked-thoracic-segmentation.json) | Late | 0, 1, 2, 3, 4, 5, 6 | Yes | Yes | Read twice |  |
| [lumbar-roll-up](../../motions/lumbar-roll-up.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [thoracic-spine-mobility](../../motions/thoracic-spine-mobility.json) | Late | 0, 1.2, 2.4, 3.7, 5.1 | Yes | Yes | Read twice |  |
| [kneeling-downdog-roll-up](../../motions/kneeling-downdog-roll-up.json) | Partly late | 0, 1.3, 2.7, 3.4 | No | Yes | Read twice | The final curl at 4.9 s is right. |
| [seated-shin-grab-stretch](../../motions/seated-shin-grab-stretch.json) | Partly late | 0, 1.2, 2.6, 4 | Yes | Yes | Read twice | The return upright at 5.2 s is right, though it names the left hand and the right hand lets go. |
| [segmental-spinal-roll-down](../../motions/segmental-spinal-roll-down.json) | Partly late | 0, 1, 2, 3, 5, 7.5, 10 | Yes | Yes | Read twice | The steps at 4, 6.25 and 8.75 s fit part of what starts there. |
| [supine-lumbar-rolls](../../motions/supine-lumbar-rolls.json) | Partly late | 0, 2.1 | No | Yes | Read twice | Both rocking steps are right. Tuck and Balance each show over the next rock. |
| [half-kneeling-diagonal-chop](../../motions/half-kneeling-diagonal-chop.json) | Fine |  |  |  | Read |  |
| [half-kneeling-diagonal-lift](../../motions/half-kneeling-diagonal-lift.json) | Fine |  |  |  | Read |  |
| [lower-trunk-rotations](../../motions/lower-trunk-rotations.json) | Fine |  |  | Yes | Read |  |
| [prone-arch-hold](../../motions/prone-arch-hold.json) | Fine |  |  | Yes | Read |  |
| [prone-press-up](../../motions/prone-press-up.json) | Fine |  |  | Yes | Read |  |
| [quadruped-rock-back](../../motions/quadruped-rock-back.json) | Fine |  |  | Yes | Read |  |
| [quadruped-thread-the-needle](../../motions/quadruped-thread-the-needle.json) | Fine |  |  |  | Read |  |
| [side-lying-open-book](../../motions/side-lying-open-book.json) | Fine |  |  |  | Read |  |
| [standing-lumbar-extension](../../motions/standing-lumbar-extension.json) | Fine |  |  | Yes | Read |  |
| [supine-pelvic-clock](../../motions/supine-pelvic-clock.json) | Fine |  |  |  | Read |  |
| [supine-pelvic-tilt](../../motions/supine-pelvic-tilt.json) | Fine |  |  | Yes | Read |  |
| [upper-back-foam-roll](../../motions/upper-back-foam-roll.json) | Fine |  |  |  | Read |  |

### 12. Shoulder mobility

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [band-cross-body-to-overhead](../../motions/band-cross-body-to-overhead.json) | Late | 0, 1.6, 3.3, 4.6 | No | Yes | Read twice |  |
| [bench-fly-stretch-rotations](../../motions/bench-fly-stretch-rotations.json) | Late | 0, 1.6, 3.2 | No | Yes | Read twice |  |
| [bench-passive-external-rotation](../../motions/bench-passive-external-rotation.json) | Late | 0, 1.6, 3.2 | No | Yes | Read twice |  |
| [bench-prayer-stretch](../../motions/bench-prayer-stretch.json) | Late | 0, 1.7, 3.2, 4.6 | No | Yes | Read twice |  |
| [dowel-shoulder-passthrough](../../motions/dowel-shoulder-passthrough.json) | Late | 0, 1.1, 2.4, 3.8 | Yes | Yes | Read twice |  |
| [half-kneeling-dowel-paddle](../../motions/half-kneeling-dowel-paddle.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [half-kneeling-pole-shoulder-opener](../../motions/half-kneeling-pole-shoulder-opener.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [head-tilt-shoulder-roll](../../motions/head-tilt-shoulder-roll.json) | Late | 0, 1, 2, 3, 4 | No | Yes | Read twice |  |
| [prone-abduction-hover](../../motions/prone-abduction-hover.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [quadruped-bench-shoulder-stretch](../../motions/quadruped-bench-shoulder-stretch.json) | Late | 0, 1.4, 3.4 | No | Yes | Read |  |
| [seated-dowel-extension](../../motions/seated-dowel-extension.json) | Late | 0, 1.1, 2.7, 3.7 | No | Yes | Read twice |  |
| [seated-upright-shoulder-rotation](../../motions/seated-upright-shoulder-rotation.json) | Late | 0, 1.5, 3.5, 4.5 | Yes | Yes | Read twice |  |
| [standing-assisted-dowel-flexion](../../motions/standing-assisted-dowel-flexion.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [standing-stick-thoracic-opener](../../motions/standing-stick-thoracic-opener.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [wall-angels](../../motions/wall-angels.json) | Late | 0, 1.4, 2.6, 3.4 | Yes | Yes | Read twice |  |
| [indian-club-shoulder-circles](../../motions/indian-club-shoulder-circles.json) | Partly late | 0, 1.1, 2.3 | Yes | Yes | Read twice | The catch at 3.5 s is right. |
| [prone-bilateral-swimmer](../../motions/prone-bilateral-swimmer.json) | Partly late | 0, 1.5, 5, 6.5, 8, 11, 13 | Yes | Yes | Read twice | The steps at 3, 9.5 and 14.5 s describe the arm movement that starts there. |
| [prone-block-swimmer](../../motions/prone-block-swimmer.json) | Partly late | 0, 1.4, 3, 3.7 | No | Yes | Read twice | The outward turn at 5.3 s is right. |
| [single-indian-club-mill](../../motions/single-indian-club-mill.json) | Partly late | 0, 1.1, 2.3 | Yes | Yes | Read twice | The front sweep at 3.6 s covers the fold back up. |
| [suspension-snow-angels](../../motions/suspension-snow-angels.json) | Partly late | 0, 1.5, 3.1 | No | Yes | Read twice | The sweep down at 4.7 s is right. |
| [forearm-wall-slide](../../motions/forearm-wall-slide.json) | Fine |  |  | Yes | Read |  |
| [pnf-arm-d1](../../motions/pnf-arm-d1.json) | Fine |  |  |  | Read |  |
| [pnf-arm-d2](../../motions/pnf-arm-d2.json) | Fine |  |  |  | Read |  |
| [shoulder-internal-rotation-at-90-abduction](../../motions/shoulder-internal-rotation-at-90-abduction.json) | Fine |  |  | Yes | Read |  |
| [shoulder-pendulum-swing](../../motions/shoulder-pendulum-swing.json) | Fine |  |  | Yes | Read |  |
| [side-lying-shoulder-clock](../../motions/side-lying-shoulder-clock.json) | Fine |  |  |  | Read |  |
| [standing-overhead-shelf-reach](../../motions/standing-overhead-shelf-reach.json) | Fine |  |  |  | Read |  |
| [wall-slide](../../motions/wall-slide.json) | Fine |  |  |  | Read | Corrected in #164. |
| [wall-slide-with-lift-off](../../motions/wall-slide-with-lift-off.json) | Fine |  |  | Yes | Read |  |

### 13. Hip mobility

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [double-yoga-block-pike-fold](../../motions/double-yoga-block-pike-fold.json) | Late | 0, 2, 3.2 | Yes | Yes | Read twice |  |
| [half-kneeling-adductor-stretch](../../motions/half-kneeling-adductor-stretch.json) | Late | 0, 1.4, 3.4 | No | Yes | Read |  |
| [half-kneeling-ball-hip-flexor-stretch](../../motions/half-kneeling-ball-hip-flexor-stretch.json) | Late | 0, 1.4, 3.4 | No | Yes | Read |  |
| [long-sitting-hip-rotations](../../motions/long-sitting-hip-rotations.json) | Late | 0, 1.5, 2.9, 4.4 | No | Yes | Read twice |  |
| [seated-hip-adduction-abduction](../../motions/seated-hip-adduction-abduction.json) | Late | 0, 1.6, 4.3 | No | Yes | Read twice |  |
| [seated-hip-ir-er](../../motions/seated-hip-ir-er.json) | Late | 0, 1.6, 4.3 | No | Yes | Read twice |  |
| [side-lying-adduction-extension](../../motions/side-lying-adduction-extension.json) | Late | 0, 1.6, 2.6 | Yes | Yes | Read |  |
| [side-lying-hip-internal-rotation](../../motions/side-lying-hip-internal-rotation.json) | Late | 0, 1.4, 2 | No | Yes | Read |  |
| [suspension-leg-swing](../../motions/suspension-leg-swing.json) | Late | 0, 1, 2.6, 4.2 | No | Yes | Read twice |  |
| [suspension-lunge-shoulder-stretch](../../motions/suspension-lunge-shoulder-stretch.json) | Late | 0, 1.8, 2.8, 4.3, 6.1 | No | Yes | Read twice |  |
| [two-pole-single-leg-hip-opener](../../motions/two-pole-single-leg-hip-opener.json) | Late | 0, 2, 3 | Yes | Yes | Read |  |
| [worlds-greatest-stretch](../../motions/worlds-greatest-stretch.json) | Late | 0, 1.4, 2.4, 3.8, 4.8 | Yes | Yes | Read twice |  |
| [yoga-block-lunge-reach](../../motions/yoga-block-lunge-reach.json) | Late | 0, 1.8, 3 | Yes | Yes | Read twice |  |
| [long-sitting-block-hover](../../motions/long-sitting-block-hover.json) | Partly late | 0, 1, 2, 3, 4, 6 | Yes | Yes | Read twice | The inward sweep at 5 s is right. |
| [assisted-double-knee-to-chest](../../motions/assisted-double-knee-to-chest.json) | Fine |  |  | Yes | Read |  |
| [gluteal-foam-roll](../../motions/gluteal-foam-roll.json) | Fine |  |  |  | Read |  |
| [pnf-leg-d1](../../motions/pnf-leg-d1.json) | Fine |  |  |  | Read |  |
| [pnf-leg-d2](../../motions/pnf-leg-d2.json) | Fine |  |  |  | Read |  |
| [self-resisted-hamstring-hold-relax](../../motions/self-resisted-hamstring-hold-relax.json) | Fine |  |  |  | Read | `pnf.test.mjs` reads the highlights. |
| [single-knee-to-chest](../../motions/single-knee-to-chest.json) | Fine |  |  | Yes | Read |  |
| [standing-hamstring-sweep](../../motions/standing-hamstring-sweep.json) | Fine |  |  |  | Read |  |
| [straight-leg-adductor-rock-back](../../motions/straight-leg-adductor-rock-back.json) | Fine |  |  |  | Read |  |
| [supine-figure-four-stretch](../../motions/supine-figure-four-stretch.json) | Fine |  |  |  | Read |  |
| [wall-supported-side-to-side-leg-swing](../../motions/wall-supported-side-to-side-leg-swing.json) | Fine |  |  |  | Read |  |

### 14. Hand, wrist and elbow

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [club-eccentric-pronation](../../motions/club-eccentric-pronation.json) | Late | 0, 3.3, 4 | No | Yes | Read twice |  |
| [hand-grip-articulation](../../motions/hand-grip-articulation.json) | Late | 0, 1.1, 2.2, 3.3, 4.4, 5.4 | Yes | Yes | Read twice |  |
| [active-wrist-flexion-and-extension](../../motions/active-wrist-flexion-and-extension.json) | Fine |  |  | Yes | Read |  |
| [club-concentric-pronation](../../motions/club-concentric-pronation.json) | Fine |  |  | Yes | Read |  |
| [eccentric-dumbbell-radial-deviation](../../motions/eccentric-dumbbell-radial-deviation.json) | Fine |  |  | Yes | Read |  |
| [eccentric-dumbbell-wrist-extension](../../motions/eccentric-dumbbell-wrist-extension.json) | Fine |  |  | Yes | Read |  |
| [eccentric-dumbbell-wrist-flexion](../../motions/eccentric-dumbbell-wrist-flexion.json) | Fine |  |  | Yes | Read |  |
| [even-tempo-dumbbell-wrist-extension](../../motions/even-tempo-dumbbell-wrist-extension.json) | Fine |  |  | Yes | Read |  |
| [finger-knuckle-extension](../../motions/finger-knuckle-extension.json) | Fine |  |  | Yes | Read |  |
| [finger-spread-and-close](../../motions/finger-spread-and-close.json) | Fine |  |  | Yes | Read |  |
| [finger-tendon-gliding-sequence](../../motions/finger-tendon-gliding-sequence.json) | Fine |  |  | Yes | Read |  |
| [index-finger-middle-joint-curl](../../motions/index-finger-middle-joint-curl.json) | Fine |  |  | Yes | Read |  |
| [index-finger-side-glide](../../motions/index-finger-side-glide.json) | Fine |  |  | Yes | Read |  |
| [index-finger-tip-curl](../../motions/index-finger-tip-curl.json) | Fine |  |  | Yes | Read |  |
| [individual-finger-lifts](../../motions/individual-finger-lifts.json) | Fine |  |  |  | Read |  |
| [resisted-wrist-extension-isometric](../../motions/resisted-wrist-extension-isometric.json) | Fine |  |  | Yes | Read |  |
| [seated-elbow-bend-and-straighten](../../motions/seated-elbow-bend-and-straighten.json) | Fine |  |  | Yes | Read |  |
| [seated-forearm-turn](../../motions/seated-forearm-turn.json) | Fine |  |  | Yes | Read |  |
| [sequential-finger-curls](../../motions/sequential-finger-curls.json) | Fine |  |  | Yes | Read |  |
| [thumb-abduction](../../motions/thumb-abduction.json) | Fine |  |  | Yes | Read |  |
| [thumb-and-index-pinch-release](../../motions/thumb-and-index-pinch-release.json) | Fine |  |  | Yes | Read |  |
| [thumb-knuckle-flexion](../../motions/thumb-knuckle-flexion.json) | Fine |  |  | Yes | Read |  |
| [thumb-sweep-across-palm](../../motions/thumb-sweep-across-palm.json) | Fine |  |  | Yes | Read |  |
| [thumb-tip-flexion](../../motions/thumb-tip-flexion.json) | Fine |  |  | Yes | Read |  |
| [thumb-to-each-finger-opposition](../../motions/thumb-to-each-finger-opposition.json) | Fine |  |  |  | Read |  |
| [wrist-side-to-side-deviation](../../motions/wrist-side-to-side-deviation.json) | Fine |  |  | Yes | Read |  |
| [wrist-tenodesis-motion](../../motions/wrist-tenodesis-motion.json) | Fine |  |  | Yes | Read |  |

### 15. Walking, gait and carries

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [banded-farmer-side-steps](../../motions/banded-farmer-side-steps.json) | Late | 0, 0.85, 2.05, 3.05, 3.95, 5.1 | No | Yes | Read twice |  |
| [banded-v-steps](../../motions/banded-v-steps.json) | Late | 0, 0.85, 2.05, 3.05, 3.95, 5.1 | No | Yes | Read twice |  |
| [dumbbell-suitcase-march](../../motions/dumbbell-suitcase-march.json) | Late | 0, 0.8, 1.6, 2.4 | Yes | Yes | Read twice |  |
| [soft-knee-march](../../motions/soft-knee-march.json) | Late | 0, 0.7, 1.4, 2.1 | Yes | Yes | Read twice |  |
| [90-degree-step-turn](../../motions/90-degree-step-turn.json) | Partly late | 0 | No |  | Read twice | The look ahead cue shows as the head turns left in the first 0.28 s. |
| [walk-in-place](../../motions/walk-in-place.json) | Partly late | 3.1, 4.9 | No |  | Read twice | Only the cues are late. The soft landing cue shows after the foot has landed, and the hips back cue stays on as the left foot lifts. |
| [walk-in-place-long-step](../../motions/walk-in-place-long-step.json) | Partly late | 0, 0.6, 1, 3.1, 4.9 | Yes |  | Read twice | Only the cues are late. The even-weight cue stays on while the left heel rises, the soft landing cue shows after the foot has landed, and the hips back cue stays on as the left foot lifts. |
| [suitcase-carry](../../motions/suitcase-carry.json) | Unclear |  |  | Yes | Read | The labels name gait events. Heel strike and push-off fit the swing that starts there, but Right Swing appears when that swing is half done. |
| [alternating-wall-march](../../motions/alternating-wall-march.json) | Fine |  |  |  | Read |  |
| [ankling-drill](../../motions/ankling-drill.json) | Fine |  |  |  | Read |  |
| [controlled-foot-rollover](../../motions/controlled-foot-rollover.json) | Fine |  |  | Yes | Read |  |
| [crossover-step](../../motions/crossover-step.json) | Fine |  |  | Yes | Read |  |
| [dumbbell-front-rack-carry](../../motions/dumbbell-front-rack-carry.json) | Fine |  |  |  | Read |  |
| [exaggerated-heel-strike](../../motions/exaggerated-heel-strike.json) | Fine |  |  | Yes | Read |  |
| [farmers-walk](../../motions/farmers-walk.json) | Fine |  |  |  | Read |  |
| [figure-eight-walking](../../motions/figure-eight-walking.json) | Fine |  |  |  | Read |  |
| [forward-obstacle-step-over](../../motions/forward-obstacle-step-over.json) | Fine |  |  | Yes | Read |  |
| [heel-walking](../../motions/heel-walking.json) | Fine |  |  | Yes | Read |  |
| [high-knee-march](../../motions/high-knee-march.json) | Fine |  |  | Yes | Read |  |
| [lateral-obstacle-step-over](../../motions/lateral-obstacle-step-over.json) | Fine |  |  | Yes | Read |  |
| [march-with-opposite-arm-swing](../../motions/march-with-opposite-arm-swing.json) | Fine |  |  | Yes | Read |  |
| [mixed-overhead-and-suitcase-carry](../../motions/mixed-overhead-and-suitcase-carry.json) | Fine |  |  |  | Read |  |
| [pelvis-and-trunk-counter-rotation](../../motions/pelvis-and-trunk-counter-rotation.json) | Fine |  |  | Yes | Read |  |
| [single-arm-overhead-walk](../../motions/single-arm-overhead-walk.json) | Fine |  |  |  | Read |  |
| [stair-ascent](../../motions/stair-ascent.json) | Fine |  |  | Yes | Read |  |
| [stair-descent](../../motions/stair-descent.json) | Fine |  |  | Yes | Read |  |
| [standing-reciprocal-arm-swing](../../motions/standing-reciprocal-arm-swing.json) | Fine |  |  | Yes | Read |  |
| [straight-leg-march](../../motions/straight-leg-march.json) | Fine |  |  |  | Read |  |
| [swing-phase-knee-drive](../../motions/swing-phase-knee-drive.json) | Fine |  |  | Yes | Read |  |
| [tandem-walking](../../motions/tandem-walking.json) | Fine |  |  | Yes | Read |  |
| [terminal-stance-heel-rise](../../motions/terminal-stance-heel-rise.json) | Fine |  |  | Yes | Read |  |
| [toe-off-drill](../../motions/toe-off-drill.json) | Fine |  |  | Yes | Read |  |
| [toe-walking](../../motions/toe-walking.json) | Fine |  |  | Yes | Read |  |
| [unloaded-lateral-walking](../../motions/unloaded-lateral-walking.json) | Fine |  |  | Yes | Read |  |
| [unloaded-step-and-hold](../../motions/unloaded-step-and-hold.json) | Fine |  |  | Yes | Read |  |
| [walk-180-turn-and-walk-back](../../motions/walk-180-turn-and-walk-back.json) | Fine |  |  |  | Read |  |
| [walking-backward](../../motions/walking-backward.json) | Fine |  |  | Yes | Read |  |
| [wall-dorsiflexion-steps](../../motions/wall-dorsiflexion-steps.json) | Fine |  |  |  | Read |  |

### 16. Floor transitions and crawling

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [crawl-in-place](../../motions/crawl-in-place.json) | Late | 0, 0.8, 1.6, 2.4 | No | Yes | Read twice |  |
| [seated-pick-up-to-stand](../../motions/seated-pick-up-to-stand.json) | Late | 0, 1.6, 3.3, 5.1, 6.7 | No | Yes | Read twice |  |
| [shin-box-switch](../../motions/shin-box-switch.json) | Late | 0, 1.3, 2.4, 3.4, 4.4, 5.5 | Yes | Yes | Read twice |  |
| [floor-get-up](../../motions/floor-get-up.json) | Partly late | 0, 1.4, 2.6, 5.2, 6.6, 8.1, 9.7 | Yes | Yes | Read twice | The last roll back at 10.8 s (now 11.8, after the [slower way down](../motion-audit/playback-review-2/README.md#follow-up-fixes)) is right. The sweep at 4.2 s mostly fits: the leg has already folded, but the body comes onto the knee there. |
| [backward-crab-walk](../../motions/backward-crab-walk.json) | Fine |  |  |  | Read |  |
| [bear-sit-through](../../motions/bear-sit-through.json) | Fine |  |  |  | Read |  |
| [beast-to-loaded-beast](../../motions/beast-to-loaded-beast.json) | Fine |  |  | Yes | Read |  |
| [chair-assisted-floor-rise](../../motions/chair-assisted-floor-rise.json) | Fine |  |  |  | Read |  |
| [crab-reach](../../motions/crab-reach.json) | Fine |  |  | Yes | Read |  |
| [forward-bear-crawl](../../motions/forward-bear-crawl.json) | Fine |  |  |  | Read |  |
| [half-kneel-to-stand](../../motions/half-kneel-to-stand.json) | Fine |  |  |  | Read |  |
| [head-and-knee-counter-rotation](../../motions/head-and-knee-counter-rotation.json) | Fine |  |  | Yes | Read |  |
| [kettlebell-get-up-to-elbow](../../motions/kettlebell-get-up-to-elbow.json) | Fine |  |  |  | Read |  |
| [lateral-ape-step](../../motions/lateral-ape-step.json) | Fine |  |  |  | Read |  |
| [leg-led-segmental-roll](../../motions/leg-led-segmental-roll.json) | Fine |  |  | Yes | Read |  |
| [low-to-high-oblique-sit](../../motions/low-to-high-oblique-sit.json) | Fine |  |  |  | Read |  |
| [oblique-sit-with-reach](../../motions/oblique-sit-with-reach.json) | Fine |  |  | Yes | Read |  |
| [side-lying-to-sitting-at-bed-edge](../../motions/side-lying-to-sitting-at-bed-edge.json) | Fine |  |  |  | Read |  |
| [side-sit-to-all-fours](../../motions/side-sit-to-all-fours.json) | Fine |  |  |  | Read |  |
| [supine-to-prone-segmental-roll](../../motions/supine-to-prone-segmental-roll.json) | Fine |  |  |  | Read |  |
| [tripod-get-up](../../motions/tripod-get-up.json) | Fine |  |  |  | Read |  |
| [tripod-weight-transfer](../../motions/tripod-weight-transfer.json) | Fine |  |  |  | Read |  |
| [turkish-get-up](../../motions/turkish-get-up.json) | Fine |  |  |  | Read |  |

### 17. Nerve glides

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [dart-thrower-arm-glide](../../motions/dart-thrower-arm-glide.json) | Fine |  |  | Yes | Read |  |
| [median-nerve-elbow-and-wrist-slider](../../motions/median-nerve-elbow-and-wrist-slider.json) | Fine |  |  | Yes | Read |  |
| [median-nerve-slider-with-head-tilt](../../motions/median-nerve-slider-with-head-tilt.json) | Fine |  |  | Yes | Read |  |
| [prone-femoral-nerve-glide](../../motions/prone-femoral-nerve-glide.json) | Fine |  |  | Yes | Read |  |
| [radial-nerve-behind-the-hip-glide](../../motions/radial-nerve-behind-the-hip-glide.json) | Fine |  |  | Yes | Read |  |
| [radial-nerve-rotation-slider](../../motions/radial-nerve-rotation-slider.json) | Fine |  |  | Yes | Read |  |
| [seated-sciatic-head-and-knee-slider](../../motions/seated-sciatic-head-and-knee-slider.json) | Fine |  |  | Yes | Read |  |
| [seated-sciatic-slider-with-toe-point](../../motions/seated-sciatic-slider-with-toe-point.json) | Fine |  |  | Yes | Read |  |
| [seated-sciatic-slump-slider-with-dorsiflexion](../../motions/seated-sciatic-slump-slider-with-dorsiflexion.json) | Fine |  |  | Yes | Read |  |
| [seated-ulnar-nerve-wrist-pump](../../motions/seated-ulnar-nerve-wrist-pump.json) | Fine |  |  | Yes | Read |  |
| [side-lying-sciatic-knee-glide](../../motions/side-lying-sciatic-knee-glide.json) | Fine |  |  | Yes | Read |  |
| [sowing-the-seeds-arm-glide](../../motions/sowing-the-seeds-arm-glide.json) | Fine |  |  | Yes | Read |  |
| [supine-sciatic-knee-glide](../../motions/supine-sciatic-knee-glide.json) | Fine |  |  | Yes | Read |  |
| [tray-to-mirror-arm-glide](../../motions/tray-to-mirror-arm-glide.json) | Fine |  |  | Yes | Read |  |
| [ulnar-nerve-elbow-and-wrist-slider](../../motions/ulnar-nerve-elbow-and-wrist-slider.json) | Fine |  |  | Yes | Read |  |
| [ulnar-nerve-glide-with-head-tilt](../../motions/ulnar-nerve-glide-with-head-tilt.json) | Fine |  |  | Yes | Read |  |

### 18. Joint circles (CARs)

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [elbow-cars](../../motions/elbow-cars.json) | Late | 0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5 | Yes | Yes | Read twice |  |
| [hip-car](../../motions/hip-car.json) | Late | 0, 1, 1.9, 2.8, 3.7, 4.9 | Yes | Yes | Read twice |  |
| [kneeling-ball-thoracic-cars](../../motions/kneeling-ball-thoracic-cars.json) | Late | 0, 1.6, 3, 4.8, 6.4, 7.8 | No | Yes | Read twice |  |
| [overhead-shoulder-axial-rotation](../../motions/overhead-shoulder-axial-rotation.json) | Late | 0, 1, 2, 3 | Yes | Yes | Read twice |  |
| [quadruped-hip-capsular-cars](../../motions/quadruped-hip-capsular-cars.json) | Late | 0, 1, 2, 3 | Yes | Yes | Read twice |  |
| [quadruped-hip-cars](../../motions/quadruped-hip-cars.json) | Late | 0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12, 13.5 | Yes | Yes | Read twice |  |
| [quadruped-scapular-cars](../../motions/quadruped-scapular-cars.json) | Late | 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 | Yes | Yes | Read twice |  |
| [seated-ankle-cars](../../motions/seated-ankle-cars.json) | Late | 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 | Yes | Yes | Read twice |  |
| [shoulder-axial-rotation-in-extension](../../motions/shoulder-axial-rotation-in-extension.json) | Late | 0, 1, 2, 3 | Yes | Yes | Read twice |  |
| [side-lying-hip-capsular-car](../../motions/side-lying-hip-capsular-car.json) | Late | 0, 1.7, 4.7 | Yes | Yes | Read twice |  |
| [standing-ball-scapular-cars](../../motions/standing-ball-scapular-cars.json) | Late | 0, 1.3, 2.7, 4 | No | Yes | Read twice |  |
| [standing-scapular-cars](../../motions/standing-scapular-cars.json) | Late | 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 | Yes | Yes | Read twice |  |
| [supine-hip-capsular-car](../../motions/supine-hip-capsular-car.json) | Late | 0, 1.7, 4.7 | Yes | Yes | Read twice |  |
| [wrist-cars](../../motions/wrist-cars.json) | Late | 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 | Yes | Yes | Read twice |  |
| [bent-arm-shoulder-car](../../motions/bent-arm-shoulder-car.json) | Partly late | 0, 2.6, 4, 5.4, 6.6 | No | Yes | Read twice | The forward lift at 1.3 s is right. |
| [bilateral-shoulder-cars](../../motions/bilateral-shoulder-cars.json) | Partly late | 0, 3, 4.6, 6.2, 7.8, 9.4 | No | Yes | Read twice | The forward reach at 1.6 s is right. |
| [cervical-car](../../motions/cervical-car.json) | Partly late | 0, 1, 2.2, 3.4, 4.6 | Yes | Yes | Read twice | The return at 5.8 s is right. |
| [prone-ball-hip-car](../../motions/prone-ball-hip-car.json) | Partly late | 0, 2.8, 4.5 | No | Yes | Read twice | The heel lift at 1.3 s and the last draw forward at 6.1 s are right. |
| [prone-ball-shoulder-car](../../motions/prone-ball-shoulder-car.json) | Partly late | 0, 3.1, 4.6, 5.9 | No | Yes | Read twice | The forward sweep at 1.6 s is right. |
| [seated-knee-cars](../../motions/seated-knee-cars.json) | Partly late | 0, 1, 2, 4, 5, 6, 7 | Yes | Yes | Read twice | The knee bends and the shin turns out at 3 s, as the text says. |
| [standing-thoracic-cars](../../motions/standing-thoracic-cars.json) | Partly late | 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13 | Yes | Yes | Read twice | The trunk does travel down the left side at 11 s. |
| [wall-shoulder-cars](../../motions/wall-shoulder-cars.json) | Partly late | 0, 3, 7.5, 9, 10.5, 12, 15 | Yes | Yes | Read twice | The steps at 1.5, 4.5, 6, 13.5 and 16.5 s are right. |
| [seated-ankle-figure-eights](../../motions/seated-ankle-figure-eights.json) | Fine |  |  |  | Read twice |  |
| [shoulder-car](../../motions/shoulder-car.json) | Fine |  |  |  | Read twice | `verify_rig.py` looks up four labels. |

### 19. PAILs/RAILs and lift-offs

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [90-90-front-hip-er-lift-off](../../motions/90-90-front-hip-er-lift-off.json) | Late | 0, 1.5, 3 | Yes | Yes | Read twice |  |
| [90-90-hip-pails-rails](../../motions/90-90-hip-pails-rails.json) | Late | 0, 1.6, 5.4 | Yes | Yes | Read twice | The PAILs and RAILs efforts at 3 and 4.4 s are right. `viewer_playback.test.mjs` fixture. It reads the text from this file. |
| [90-90-rear-hip-ir-lift-off](../../motions/90-90-rear-hip-ir-lift-off.json) | Late | 0, 1.5, 3 | Yes | Yes | Read twice |  |
| [ankle-dorsiflexion-lift-off](../../motions/ankle-dorsiflexion-lift-off.json) | Late | 0, 1.5, 3 | Yes | Yes | Read twice |  |
| [behind-back-shoulder-ir-lift-off](../../motions/behind-back-shoulder-ir-lift-off.json) | Late | 0, 1.5, 3 | Yes | Yes | Read twice |  |
| [bench-thoracic-rotation-pails-rails](../../motions/bench-thoracic-rotation-pails-rails.json) | Late | 0, 2, 4.5 | No | Yes | Read twice |  |
| [hallux-extension-pails-rails](../../motions/hallux-extension-pails-rails.json) | Late | 0, 1.6, 3.8, 5.1 | Yes | Yes | Read twice |  |
| [modified-90-90-liftoff-rollover](../../motions/modified-90-90-liftoff-rollover.json) | Late | 0, 1.6, 3.2, 4.8, 6.2, 7.1 | Yes | Yes | Read twice |  |
| [prone-shoulder-er-lift-off](../../motions/prone-shoulder-er-lift-off.json) | Late | 0, 1.5, 3 | Yes | Yes | Read twice |  |
| [seated-hip-ir-liftoff](../../motions/seated-hip-ir-liftoff.json) | Late | 0, 1.6, 3.8 | Yes | Yes | Read twice |  |
| [seated-shoulder-extension-pails-rails](../../motions/seated-shoulder-extension-pails-rails.json) | Late | 0, 1.5, 3.5 | Yes | Yes | Read twice |  |
| [standing-elevated-hip-flexion-lift-off](../../motions/standing-elevated-hip-flexion-lift-off.json) | Late | 0, 1.5, 3 | Yes | Yes | Read twice |  |
| [supported-shoulder-er-pails-rails](../../motions/supported-shoulder-er-pails-rails.json) | Late | 0, 1.4, 3.4, 5.4 | Yes | Yes | Read twice |  |
| [wrist-deviation-lift-offs](../../motions/wrist-deviation-lift-offs.json) | Late | 0, 1, 2, 3.5, 4.5, 5.5 | Yes | Yes | Read twice |  |
| [wrist-extension-passive-range-hold](../../motions/wrist-extension-passive-range-hold.json) | Late | 0, 1.5, 2.5, 4.5, 6 | Yes | Yes | Read twice |  |
| [90-90-rear-hip-ir-pails-rails](../../motions/90-90-rear-hip-ir-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [banded-horizontal-abduction-rails](../../motions/banded-horizontal-abduction-rails.json) | Partly late | 1.7, 3.7 | No | Yes | Read twice | The first turn does take up the slack. |
| [bear-sit-hip-abduction-pails-rails](../../motions/bear-sit-hip-abduction-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [bench-shoulder-flexion-pails-rails](../../motions/bench-shoulder-flexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [cross-body-shoulder-adduction-pails-rails](../../motions/cross-body-shoulder-adduction-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [forearm-pronation-pails-rails](../../motions/forearm-pronation-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [forearm-supination-pails-rails](../../motions/forearm-supination-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [frog-hip-ir-pails-rails](../../motions/frog-hip-ir-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [half-kneeling-ankle-dorsiflexion-pails-rails](../../motions/half-kneeling-ankle-dorsiflexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [half-kneeling-hip-extension-pails-rails](../../motions/half-kneeling-hip-extension-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [kneeling-ankle-plantarflexion-pails-rails](../../motions/kneeling-ankle-plantarflexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [kneeling-knee-flexion-pails-rails](../../motions/kneeling-knee-flexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [prone-shoulder-abduction-pails](../../motions/prone-shoulder-abduction-pails.json) | Partly late | 4 | Yes | Yes | Read twice | Sustain shows while the press fades. |
| [quadruped-wrist-extension-pails-rails](../../motions/quadruped-wrist-extension-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [scapular-protraction-pails-rails](../../motions/scapular-protraction-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [scapular-retraction-pails-rails](../../motions/scapular-retraction-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [seated-cervical-lateral-flexion-pails-rails](../../motions/seated-cervical-lateral-flexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [seated-cervical-rotation-pails-rails](../../motions/seated-cervical-rotation-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [seated-knee-extension-pails-rails](../../motions/seated-knee-extension-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [sleeper-shoulder-ir-pails-rails](../../motions/sleeper-shoulder-ir-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [straight-knee-ankle-dorsiflexion-pails-rails](../../motions/straight-knee-ankle-dorsiflexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [supine-bent-knee-hip-flexion-pails-rails](../../motions/supine-bent-knee-hip-flexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [supine-straight-knee-hip-flexion-pails-rails](../../motions/supine-straight-knee-hip-flexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [tibial-external-rotation-pails-rails](../../motions/tibial-external-rotation-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [tibial-internal-rotation-pails-rails](../../motions/tibial-internal-rotation-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |
| [wrist-flexion-pails-rails](../../motions/wrist-flexion-pails-rails.json) | Partly late | 0, 2 | No | Yes | Read | Set up and Settle are late. The efforts and release are right. |

### 20. Band and self traction

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [manual-wrist-self-distraction](../../motions/manual-wrist-self-distraction.json) | Partly late | 0, 1.4 | No | Yes | Read twice | The hand wraps the fist during Support and is already still during Cup the hand. Wrist arrow reads keyframe positions. |
| [standing-banded-shoulder-distraction](../../motions/standing-banded-shoulder-distraction.json) | Partly late | 1.7, 3.7 | No | Yes | Read twice | The first turn does take up the slack. Test needs a label and cue on every keyframe and no highlights. |
| [banded-ankle-dorsiflexion-mobilization](../../motions/banded-ankle-dorsiflexion-mobilization.json) | Fine |  |  | Yes | Read |  |
| [elevated-foot-hip-flexion-posterior-pull](../../motions/elevated-foot-hip-flexion-posterior-pull.json) | Fine |  |  |  | Read |  |
| [elevated-foot-lateral-hip-distraction](../../motions/elevated-foot-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [foam-roller-banded-hip-traction](../../motions/foam-roller-banded-hip-traction.json) | Fine |  |  | Yes | Read |  |
| [half-kneeling-hip-flexor-anterior-pull](../../motions/half-kneeling-hip-flexor-anterior-pull.json) | Fine |  |  |  | Read |  |
| [half-kneeling-lateral-hip-distraction](../../motions/half-kneeling-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [inferior-shoulder-self-mobilization](../../motions/inferior-shoulder-self-mobilization.json) | Fine |  |  | Yes | Read |  |
| [kneeling-active-rotation-lateral-hip-distraction](../../motions/kneeling-active-rotation-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [lunge-lateral-hip-distraction](../../motions/lunge-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [overhead-banded-shoulder-distraction](../../motions/overhead-banded-shoulder-distraction.json) | Fine |  |  | Yes | Read |  |
| [posterior-hip-capsule-stretch-lateral-pull](../../motions/posterior-hip-capsule-stretch-lateral-pull.json) | Fine |  |  |  | Read |  |
| [quadruped-internal-rotation-bias-lateral-hip-distraction](../../motions/quadruped-internal-rotation-bias-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [quadruped-rock-back-inferior-posterior-pull](../../motions/quadruped-rock-back-inferior-posterior-pull.json) | Fine |  |  |  | Read |  |
| [quadruped-rock-back-lateral-hip-distraction](../../motions/quadruped-rock-back-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [seated-knee-traction](../../motions/seated-knee-traction.json) | Fine |  |  | Yes | Read |  |
| [squat-lateral-hip-distraction](../../motions/squat-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [standing-hip-extension-anterior-pull](../../motions/standing-hip-extension-anterior-pull.json) | Fine |  |  |  | Read |  |
| [supine-banded-long-axis-hip-distraction](../../motions/supine-banded-long-axis-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [supine-hip-distraction-external-rotation](../../motions/supine-hip-distraction-external-rotation.json) | Fine |  |  | Yes | Read |  |
| [supine-hip-distraction-internal-rotation](../../motions/supine-hip-distraction-internal-rotation.json) | Fine |  |  | Yes | Read |  |
| [supine-hip-distraction-slight-abduction](../../motions/supine-hip-distraction-slight-abduction.json) | Fine |  |  | Yes | Read |  |
| [supine-knee-to-chest-inferior-pull](../../motions/supine-knee-to-chest-inferior-pull.json) | Fine |  |  |  | Read |  |
| [supported-standing-hip-traction](../../motions/supported-standing-hip-traction.json) | Fine |  |  | Yes | Read |  |
| [supported-supine-hip-distraction](../../motions/supported-supine-hip-distraction.json) | Fine |  |  | Yes | Read |  |
| [supported-weight-shift-lateral-hip-distraction](../../motions/supported-weight-shift-lateral-hip-distraction.json) | Fine |  |  | Yes | Read |  |

### 21. Pilates, yoga and ballet

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [footwork-toe-articulation](../../motions/footwork-toe-articulation.json) | Late | 0, 1, 2.1, 3.2, 4.4, 5.4 | Yes | Yes | Read twice |  |
| [releve](../../motions/releve.json) | Partly late | 0, 0.8 | No | Yes | Read twice | The bend starts under the stand tall text, and the knees start to straighten under the bend cue. |
| [warrior-ii-to-reverse-warrior](../../motions/warrior-ii-to-reverse-warrior.json) | Partly late | 3.1667 | No |  | Read twice | Only the cue is late. It says the left hand lowers after it has stopped. |
| [battement-tendu](../../motions/battement-tendu.json) | Fine |  |  | Yes | Read |  |
| [chair-pose-to-forward-fold](../../motions/chair-pose-to-forward-fold.json) | Fine |  |  |  | Read |  |
| [childs-pose-to-cobra](../../motions/childs-pose-to-cobra.json) | Fine |  |  |  | Read |  |
| [demi-plie](../../motions/demi-plie.json) | Fine |  |  | Yes | Read |  |
| [downward-dog-to-plank](../../motions/downward-dog-to-plank.json) | Fine |  |  |  | Read |  |
| [low-lunge-to-half-split](../../motions/low-lunge-to-half-split.json) | Fine |  |  |  | Read |  |
| [low-lunge-to-twist](../../motions/low-lunge-to-twist.json) | Fine |  |  |  | Read |  |
| [pilates-double-leg-stretch](../../motions/pilates-double-leg-stretch.json) | Fine |  |  |  | Read |  |
| [pilates-hundred](../../motions/pilates-hundred.json) | Fine |  |  |  | Read |  |
| [pilates-mermaid-side-bend](../../motions/pilates-mermaid-side-bend.json) | Fine |  |  |  | Read |  |
| [pilates-roll-up](../../motions/pilates-roll-up.json) | Fine |  |  |  | Read |  |
| [pilates-saw](../../motions/pilates-saw.json) | Fine |  |  |  | Read |  |
| [pilates-side-kick-front-and-back](../../motions/pilates-side-kick-front-and-back.json) | Fine |  |  |  | Read |  |
| [pilates-single-leg-circle](../../motions/pilates-single-leg-circle.json) | Fine |  |  |  | Read |  |
| [pilates-single-straight-leg-stretch](../../motions/pilates-single-straight-leg-stretch.json) | Fine |  |  |  | Read |  |
| [pilates-spine-stretch-forward](../../motions/pilates-spine-stretch-forward.json) | Fine |  |  |  | Read |  |
| [pilates-swimming](../../motions/pilates-swimming.json) | Fine |  |  |  | Read |  |
| [rond-de-jambe-a-terre](../../motions/rond-de-jambe-a-terre.json) | Fine |  |  | Yes | Read |  |
| [triangle-pose](../../motions/triangle-pose.json) | Fine |  |  |  | Read |  |
| [warrior-i-to-warrior-iii](../../motions/warrior-i-to-warrior-iii.json) | Fine |  |  |  | Read |  |

### 22. Tai chi and qigong

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [wise-owl-looks-back](../../motions/wise-owl-looks-back.json) | Partly late | 2, 7 | No | Yes | Read twice | Only the cue is late. It says the arms turn out after they have stopped. |
| [brush-knee](../../motions/brush-knee.json) | Fine |  |  |  | Read |  |
| [cloud-hands](../../motions/cloud-hands.json) | Fine |  |  |  | Read |  |
| [draw-the-bow](../../motions/draw-the-bow.json) | Fine |  |  | Yes | Read |  |
| [lift-the-sky](../../motions/lift-the-sky.json) | Fine |  |  | Yes | Read |  |
| [part-the-wild-horses-mane](../../motions/part-the-wild-horses-mane.json) | Fine |  |  |  | Read |  |
| [repulse-monkey](../../motions/repulse-monkey.json) | Fine |  |  |  | Read |  |
| [separate-heaven-and-earth](../../motions/separate-heaven-and-earth.json) | Fine |  |  | Yes | Read |  |

### 23. Boxing and jumping

| Motion | Verdict | Late keyframes (s) | Highlights late | Final text lost | Judged | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| [skater-lunge](../../motions/skater-lunge.json) | Late | 0, 0.85, 1.65, 2.5 | No | Yes | Read twice |  |
| [boxing-jab](../../motions/boxing-jab.json) | Partly late | 0.76 | Yes |  | Read twice | The fist draws halfway back under the Reach text. |
| [boxing-rear-cross](../../motions/boxing-rear-cross.json) | Partly late | 0.92, 1.44 | Yes |  | Read twice | The fist draws halfway back under the Reach text. The Guard cue asks for a reset that has finished. |
| [boxing-step-and-drag](../../motions/boxing-step-and-drag.json) | Partly late | 1.4 | No |  | Read twice | Only the cue is late. It asks to restore the spacing after the feet have stopped. |
| [boxing-lead-foot-pivot](../../motions/boxing-lead-foot-pivot.json) | Fine |  |  |  | Read |  |
| [lateral-step-to-single-leg-stick](../../motions/lateral-step-to-single-leg-stick.json) | Fine |  |  |  | Read |  |
| [low-pogo-hops](../../motions/low-pogo-hops.json) | Fine |  |  |  | Read |  |
| [low-two-foot-jump-to-stick](../../motions/low-two-foot-jump-to-stick.json) | Fine |  |  |  | Read | `jumps.test.mjs` looks up labels. |
| [squat-jump-to-stick](../../motions/squat-jump-to-stick.json) | Fine |  |  |  | Read | `jumps.test.mjs` looks up labels. |
| [two-leg-snap-down-to-stick](../../motions/two-leg-snap-down-to-stick.json) | Fine |  |  |  | Read |  |

## Addendum: 638 motions

**All 249 late findings above have been superseded. The last 11 clips with unreviewed warnings, all squats and steps, are corrected here.** The library now has 19 timing warnings in 18 clips. A person needs to read those, and they are unedited. This addendum compares the tables above with `main` at [`30f2f5d`](https://github.com/dixmcmillan/anatomy-rig/tree/30f2f5d) for [#222](https://github.com/dixmcmillan/anatomy-rig/issues/222).

### Reconciled counts

All 620 original IDs survive, and 18 motions were added. Each cell gives warnings / distinct clips. One clip can have several kinds, so the last row counts each clip once.

| Group | Original 620 | Before this batch | After | What is left |
| --- | ---: | ---: | ---: | --- |
| Moving hold | 93 / 90 | 0 / 0 | 0 / 0 | None |
| Moving setup | 155 / 154 | 4 / 4 | 4 / 4 | Intentional, listed below |
| Final text skipped by a loop | 483 / 483 | 9 / 9 | 0 / 0 | None |
| Cue too long to read | 2,406 / 588 | 42 / 25 | 15 / 14 | Needs a human reading |
| **Any** | **3,137 / 596** | **55 / 29** | **19 / 18** | |

**Late instructions** have no reliable warning, so they need a separate check.

- None of the 249 clips marked late or partly late still has the phases described in the table. Each family report covers its replacements in playback.
- After their family review, 125 clips had keyframes edited, mostly for contact and grip repairs. I compared the main movement and any stillness in each step with the reviewed version. Nine also had new text, which I read against the movement. No step had become late.
- The three clips added in [#327](https://github.com/dixmcmillan/anatomy-rig/pull/327) name the movement that starts at each key. They are now in the [audit script](../../scripts/audit_cue_timing.py) under families 3 and 12.
- One late clause turned up in this batch, in `reverse-step-up`.

### Confirmed problems by interval

Squats, lunges and steps went first because these 11 clips held 36 of the 55 warnings and were the only ones without a playback review. The [first batch](cue-timing-635.md#other-squat-family-warnings) set them aside for that reason. Every label already named the movement that starts at its key, so the labels, order and highlights stay. Times are source seconds. The limit is four words a second.

| Clip | Interval | Problem | Now reads |
| --- | --- | --- | --- |
| `forward-step-down` | 0 to 3 | 13 words in 3 s. | Bend your left knee. Reach your right heel forward. |
| | 5 | The starting stance shows only at the loop end. | Opening text. Stance moved to setup. |
| `front-foot-elevated-deep-split-squat` | 0 to 1.25 | 13 words in 1.25 s. | Keep your left foot flat. |
| | 1.25 to 2.625 | 13 words in 1.375 s. | Hips toward your left heel. |
| | 2.625 to 3.375 | 12 words over a 0.75 s pause. | Left heel down. |
| | 6 to 6.5 | 12 words in 0.5 s. | Hold steady. |
| `hand-supported-mini-squat` | 0 to 1.625 | 11 words in 1.625 s. | Bend both knees a little. |
| | 1.625 to 2.375 | 10 words over a 0.75 s pause. | Both heels down. |
| | 2.375 to 3.75 | 9 words in 1.375 s. | Straighten both legs. |
| | 3.75 to 4.25 | 10 words in 0.5 s. | Stand tall. |
| | 4.25 | The grip and foot position show only at the loop end. | Opening text. Both moved to setup. |
| `lateral-step-down` | 0 to 2 | 12 words in 2 s. | Bend your left knee. Lower your right heel. |
| | 2 to 2.375 | 11 words during a 0.375 s tap. | Touch. |
| | 2.375 to 3.875 | 13 words in 1.5 s. | Straighten your left leg. |
| | 3.875 to 4.5 | 9 words in 0.625 s. | Stay steady. |
| | 4.5 | The free foot position shows only at the loop end. | Opening text. Foot position moved to setup. |
| `lateral-step-up` | 0 to 2 | 10 words in 2 s. | Stand up and lift your right knee. |
| | 5 | The foot placement shows only at the loop end. | Opening text. Placement moved to setup. |
| `mid-range-squat-isometric` | 0 to 2 | 10 words in 2 s. | Sit partway down and reach forward. |
| | 9 | The stance width shows only at the loop end. | Opening text. Width moved to setup. |
| `reverse-step-up` | 0 to 1.25 | 10 words in 1.25 s. | Press through your right foot. |
| | 1.25 to 3.25 | **Late clause.** "Lift the left heel clear" appears when the foot is already about 95 mm up. Also 13 words in 2 s. | Bring your left foot back onto the step. |
| | 3.25 to 4 | 8 words in 0.75 s. | Stay tall. |
| | 4 to 6 | 13 words in 2 s. The pelvis does shift right here, so that part stays. | Shift right. Reach your left foot forward. |
| | 6 to 7.25 | 12 words in 1.25 s. | Bend your right knee. |
| | 7.25 | The right foot position shows only at the loop end. | Opening text. Foot position moved to setup. |
| `single-leg-mini-squat` | 0 to 2 | 11 words in 2 s. | Bend your right knee a little. Hips back. |
| | 5 | The balance position shows only at the loop end. | Opening text. Position moved to setup. |
| `slow-eccentric-squat` | 4 to 5.5 | 12 words in 1.5 s. | Stand with both heels down. |
| | 5.5 to 6 | 7 words in 0.5 s. | Pause tall. |
| | 6 | The foot and arm position shows only at the loop end. | Opening text. Position moved to setup. |
| `spanish-squat` | 0 to 2.5 | 11 words in 2.5 s. | Lean into the strap. Sit back, heels down. |
| | 4.5 to 6.5 | 9 words in 2 s. | Press through both feet against the strap. |
| | 6.5 to 7 | 9 words in 0.5 s. | Knees soft. |
| `wall-squat` | 3.25 to 4.75 | 11 words in 1.5 s. | Keep your back on the wall. |
| | 7.375 | The knee position shows only at the loop end. | Opening text. Knee position moved to setup. |

**What moved to Learn.** Each clip gains a setup and one or two finish checks, which hold the longer form points. All 11 are **drafts** and need a coach's review. No motion in the library is marked reviewed.

**What was checked before editing**

- **Highlights.** They match each interval and are unchanged.
- **Cameras.** The first recommended view shows the movement in every clip. None changed.
- **Guides and comparisons.** None of the 11 has a motion guide. `lateral-step-up` has a [side-by-side comparison](../motion-comparisons.md) with the forward step-up, whose test looks up the labels Step up and Lower. Both labels stay.
- **End poses.** `front-foot-elevated-deep-split-squat` keeps Reset on its last key because the pose is held from 6 s. The text is not lost.

### Remaining work by family

Nothing here has been edited. A person should watch each at normal speed before changing it.

| Family | Clips and intervals (s) | What to decide |
| --- | --- | --- |
| 1. Squats, lunges and steps | The cues of half a second or less above: `lateral-step-down` 2, `front-foot-elevated-deep-split-squat` 6, `hand-supported-mini-squat` 3.75, `slow-eccentric-squat` 5.5, `spanish-squat` 6.5 | Whether one or two words with a label can be read in time. |
| 3. Hinges and deadlifts | `seated-good-morning` 3.125 to 5.5 | Intentional. Sit tall names the rise. Confirm it does not read as a setup. |
| 4. Pushing and pulling | `pull-up`, `single-arm-dumbbell-row` | The [highlight choices](cue-timing-pushing-pulling.md) still need a coach. Timing is fine. |
| 10. Neck | `neutral-cervical-rotation-isometric` 0 to 1.5 | Intentional. Set up covers the hand reaching the face. |
| 11. Spine mobility | `seated-shin-grab-stretch` 5.2 to 6.4 (now 6.8 to 8, after the [longer regrips](../motion-audit/playback-review/README.md#follow-up-slower-hands-in-the-shin-grab)) | Intentional. Sit tall covers the rise and the hand release. |
| 20. Band and self traction | 3.5 to 4.5 in `elevated-foot-hip-flexion-posterior-pull`, `elevated-foot-lateral-hip-distraction`, `half-kneeling-hip-flexor-anterior-pull`, `half-kneeling-lateral-hip-distraction`, `posterior-hip-capsule-stretch-lateral-pull`, `quadruped-internal-rotation-bias-lateral-hip-distraction`, `quadruped-rock-back-inferior-posterior-pull`, `quadruped-rock-back-lateral-hip-distraction`, `squat-lateral-hip-distraction`, `standing-hip-extension-anterior-pull`, `supine-knee-to-chest-inferior-pull` | Five to nine words in one second. They carry [safety wording](cue-timing-band-traction.md), so choose between shorter text and a longer pause. |
| 21. Pilates, yoga and ballet | `pilates-spine-stretch-forward` 4.75 to 6 | Intentional. Sit tall names the last of the rise. |
| 23. Boxing and jumping | `boxing-jab` 0.32 to 0.76 and 0.76 to 1.2, `boxing-lead-foot-pivot` 0.36 to 0.68, `two-leg-snap-down-to-stick` 1 to 1.375 | Two words each in under half a second. Each [names a direction](cue-timing-boxing-jumping.md) the label can miss. |

Two groups have no warning but still need eyes:

- **Very short cues.** Across the library, 107 captions in 49 clips last under half a second. Most are in walking and carries (36 in 13 clips), floor transitions (22 in 7) and boxing and jumping (20 in 8). The screen counts only cue words, so it can pass a cue that flashes by with its label.
- **Loop ends that repeat the last action.** `split-squat`, `hip-hinge-reverse-lunge`, `suspension-lunge-fly`, `wall-slider-hamstring-lunge` and `braced-slider-lunge-head-turn` keep the return text on the final key instead of the opening text. No text is lost. Decide whether a paused end should show the finish or the next start.

The other families have no timing warnings and no open late findings. Contact and pose questions from the family reports are tracked separately.

### Verification

- **Poses.** All 11 clips were exported with Blender 5.3.1 before and after the edits, and the files match byte for byte. The sources of all 638 clips differ from `30f2f5d` only in labels, cues and `teaching` on these 11. The live solver matches the exports on all 638, with a maximum difference of 0.189 mm and 0.166 degrees.
- **Contacts named in the text.** The [support text check](../../scripts/audit/support-intent.mjs) flags none of its 53 checks. It skips contacts on equipment, so those were measured separately. In `reverse-step-up` the left foot never drops below the step top while over the step. In `wall-squat` the back stays within 0.6 mm of the wall. In `lateral-step-down` the heel reaches the floor with the toes about 43 mm up.
- **Playback.** Headless Chromium checked the label and cue against the source during one full loop at 1x, at both paused ends, at every key and midpoint forward and in reverse, for single-frame steps across each change, and while looping each of the 37 phases across its boundary. It also played each step in Learn to its stop and read the setup and finish checks. The step-up comparison shows matching labels from either side.
- **Limits.** Rendering used software WebGL at reduced resolution. It confirms which text shows and when, but cannot say whether a person can read it in time.

## Addendum: 641 motions

**Eleven thigh cuff clips now show pause cues that fit their one-second pause.** The library is down from 19 timing warnings in 18 clips to 8 in 7. This addendum covers `main` at [`c1ca322`](https://github.com/dixmcmillan/anatomy-rig/tree/c1ca322) for [#222](https://github.com/dixmcmillan/anatomy-rig/issues/222). It replaces the remaining work list above. Its own list is updated below to match the [last addendum](#addendum-short-captions-and-lunge-ends).

### Status at 641

All 638 earlier IDs survive, and three were added. Each cell gives warnings / distinct clips.

| Group | Before | After | What is left |
| --- | ---: | ---: | --- |
| Late instructions (read by hand) | 5 / 5 | 0 / 0 | None confirmed |
| Final text skipped by a loop | 0 / 0 | 0 / 0 | None |
| Cue too long to read | 15 / 14 | 4 / 3 | Two-word boxing and jumping cues |
| Intentional moving setup | 4 / 4 | 4 / 4 | Four clips, listed under remaining work |
| Moving hold | 0 / 0 | 0 / 0 | None |
| **Any warning** | **19 / 18** | **8 / 7** | |

**Clips changed since the last review.** I compared the joint angles in all 49 clips whose poses changed after `30f2f5d` with the reviewed version. The changes reposition a supporting arm or hand, or the trunk at a contact. Every main movement still goes the same way under the same label and cue. `worlds-greatest-stretch` gained three in-between keys that repeat the text around them.

**New clips.** `incline-barbell-bench-press` and `seated-long-axis-hip-traction-with-ankle-pumps` name the movement that starts at each key and have no warning. `cane-assisted-walking` was left for its own branch. All three are now in the [audit script](../../scripts/audit_cue_timing.py), under families 4, 20 and 15.

### Corrected: one-second pauses in thigh cuff clips

These clips share one pattern: take up the band, move for two seconds, pause from 3.5 to 4.5 s, return, release. Nothing moves during the pause. Four words fit in that second, and the old cues ran from five to nine.

Five of them were also **late**. They said when to stop a movement that had already stopped. Where the earlier step had room, the limit moved there. Otherwise the pause now says what to do if it pinches, using the return that comes next.

| Clip | Phase | Interval (s) | Problem | Old cue | New cue | Why |
| --- | --- | --- | --- | --- | --- | --- |
| `elevated-foot-hip-flexion-posterior-pull` | Pause | 3.5 to 4.5 | Too long, late | Stop before the hip pinches. | Hip pinching? Come up. | The fold is over. Rise is next. |
| `elevated-foot-lateral-hip-distraction` | Pause | 3.5 to 4.5 | Too long | Come up if the hip pinches. | Hip pinching? Come up. | Same advice in four words. |
| `half-kneeling-hip-flexor-anterior-pull` | Pause | 3.5 to 4.5 | Too long | Stop for pinching or discomfort. | Pinching or discomfort? Stop. | Keeps both signs and the stop. |
| `half-kneeling-lateral-hip-distraction` | Pause | 3.5 to 4.5 | Too long | Back off if the groin pinches. | Groin pinching? Back off. | Same advice in four words. |
| `posterior-hip-capsule-stretch-lateral-pull` | Move across | 1.5 to 3.5 | Takes the pelvis limit | Guide the knee toward your left shoulder. | Knee toward left shoulder. Keep your pelvis still. | The pelvis can only roll while the knee crosses. |
| | Pause | 3.5 to 4.5 | Too long, late | Stop before the pelvis rolls or the groin pinches. | Groin pinching? Back off. | The groin limit stays. Return is next. |
| `quadruped-internal-rotation-bias-lateral-hip-distraction` | Pause | 3.5 to 4.5 | Too long | Ease forward if the groin pinches. | Groin pinching? Ease forward. | Same advice in four words. |
| `quadruped-rock-back-inferior-posterior-pull` | Pause | 3.5 to 4.5 | Too long | Stay short of any pinching. | Stay short of pinching. | One word over. It still makes sense as advice for holding the depth. |
| `quadruped-rock-back-lateral-hip-distraction` | Pause | 3.5 to 4.5 | Too long | Ease forward if the groin pinches. | Groin pinching? Ease forward. | Same advice in four words. |
| `squat-lateral-hip-distraction` | Squat | 1.5 to 3.5 | Takes the depth limit | Sit back with both heels down. | Sit back, heels down, to a comfortable depth. | Depth is chosen on the way down. |
| | Pause | 3.5 to 4.5 | Too long, late | Pause at a comfortable depth, before any groin pinch. | Groin pinching? Come up. | The groin limit stays. Rise is next. |
| `standing-hip-extension-anterior-pull` | Pause | 3.5 to 4.5 | Too long, late | Stop before your back arches. | Don't arch your back. | The thigh is held back here, so the back can still arch. |
| `supine-knee-to-chest-inferior-pull` | Draw toward chest | 1.5 to 3.5 | Takes the pinch limit | The band pulls toward your feet. | Stop if the front of your hip pinches. | The limit applies as the knee comes in. The description and arrow still give the band direction. |
| | Pause | 3.5 to 4.5 | Too long, late | Stop if the front of the hip pinches. | Pinching? Ease back. | Return is next. |

**What was checked before editing.** All phase names, highlights, camera choices, key times and loop text stay. None of the 11 has teaching steps, a motion guide or a comparison anchor. Nothing in the viewer or tests looks up the old wording.

### Remaining work by family at 641

| Family | Clips and intervals (s) | What to decide |
| --- | --- | --- |
| 1. Squats, lunges and steps | `lateral-step-down` 2, `front-foot-elevated-deep-split-squat` 6, `hand-supported-mini-squat` 3.75, `slow-eccentric-squat` 5.5, `spanish-squat` 6.5 | Whether one or two words with a label can be read in half a second or less. |
| 3. Hinges and deadlifts | `seated-good-morning` 3.125 to 5.5 | Intentional. Sit tall names the rise. Confirm it does not read as a setup. |
| 4. Pushing and pulling | `pull-up`, `single-arm-dumbbell-row` | The [highlight choices](cue-timing-pushing-pulling.md) need a coach. Timing is fine. |
| 10. Neck | `neutral-cervical-rotation-isometric` 0 to 1.5 | Intentional. Set up covers the hand reaching the face. |
| 11. Spine mobility | `seated-shin-grab-stretch` 5.2 to 6.4 (now 6.8 to 8, after the [longer regrips](../motion-audit/playback-review/README.md#follow-up-slower-hands-in-the-shin-grab)) | Intentional. Sit tall covers the rise and the hand release. |
| 20. Band and self traction | The 11 clips above | Read the new wording. Four pauses now name an action where the old cue gave a limit: `elevated-foot-hip-flexion-posterior-pull`, `posterior-hip-capsule-stretch-lateral-pull`, `squat-lateral-hip-distraction`, `supine-knee-to-chest-inferior-pull`. |
| 21. Pilates, yoga and ballet | `pilates-spine-stretch-forward` 4.75 to 6 | Intentional. Sit tall names the last of the rise. |
| 23. Boxing and jumping | `boxing-jab` 0.32 to 0.76 (Straight out.) and 0.76 to 1.2 (Straight back.) | Two words each in 0.44 s. One shared cue would describe the punch during the return. Choose between these cues and a slower demonstration. |

Two groups had no warning. Both are now [closed](#addendum-short-captions-and-lunge-ends):

- **Very short cues.** Every one that names a movement now stays up long enough to read, apart from the jab. Cues for still positions stay short.
- **Loop ends that repeat the last action.** The five lunges now end on their opening text.

The other families have no timing warnings and no open late findings.

### Verification at 641

- **Poses.** A script compared all 7,247 keys in the 641 clips with `c1ca322`. Only 14 cues in these 11 clips differ. Every key time, joint angle, label and highlight matches. All 11 clips were also exported with Blender before and after, and the files match byte for byte.
- **Playback.** Headless Chromium checked the label and cue against the source in `posterior-hip-capsule-stretch-lateral-pull`, `squat-lateral-hip-distraction` and `supine-knee-to-chest-inferior-pull`, where text changed in two phases. It covered a full loop at 1x, both paused ends, every key and midpoint forward and in reverse, single-frame steps across each change, and all five phase loops across their boundaries. The other eight have a one-line change in the same pause and were [played later](#playback-of-the-other-eight-thigh-cuff-clips).
- **Limits.** Rendering used software WebGL at reduced resolution and ran slower than real time. It confirms which text shows and when. It cannot say whether a person can read it in time.

## Addendum: short captions and lunge ends

**The items left open at 641 motions are done, apart from the boxing jab and the wording a coach still needs to read.** This closes the playback gap from [#366](https://github.com/dixmcmillan/anatomy-rig/pull/366), the five lunge endings, the two one-word cues and the very short captions. Only labels and cues changed, in 31 clips. Every key time, joint angle and highlight is the same.

| Measure (count / clips) | Before | After |
| --- | ---: | ---: |
| Cue on screen for under half a second | 127 / 52 | 52 / 32 |
| Cue too long to read | 4 / 3 | 2 / 1 |
| Intentional moving setup | 4 / 4 | 4 / 4 |
| Final text skipped by a loop | 0 / 0 | 0 / 0 |
| Moving hold | 0 / 0 | 0 / 0 |

The count was 116 in 51 clips at the last review. Later pose work added the rest.

### Playback of the other eight thigh cuff clips

| Clip | Loop at 1x | Paused ends | Phase by phase | Forward and reverse scrub | Phase loops | Pause cue matches the figure | Export before and after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `elevated-foot-hip-flexion-posterior-pull` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |
| `elevated-foot-lateral-hip-distraction` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |
| `half-kneeling-hip-flexor-anterior-pull` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |
| `half-kneeling-lateral-hip-distraction` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |
| `quadruped-internal-rotation-bias-lateral-hip-distraction` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |
| `quadruped-rock-back-inferior-posterior-pull` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |
| `quadruped-rock-back-lateral-hip-distraction` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |
| `standing-hip-extension-anterior-pull` | Pass, all 5 cues | Pass | 5 forward, 5 back | Pass | 5/5 | Yes, still from 3.5 to 4.5 s | Identical |

Each text change was also checked one frame either side.

### Five lunges

The final key kept the return text, so a paused end told a standing figure to stand up. It now repeats the opening text, like every other loop. The figure is back in its starting position there and that text names what it does next. A separate finish line would be lost, because a loop never plays its final key.

| Clip | Seconds | Before | After |
| --- | --- | --- | --- |
| `split-squat` | 4.2 (end) | **Stand**: Press through the whole left foot. | **Hinge**: Hips back. Keep the front shin upright. |
| `hip-hinge-reverse-lunge` | 4.2 (end) | **Stand**: Push through the left foot. Step in. | **Step back**: Tip forward. Reach the right leg back. |
| `suspension-lunge-fly` | 4.6 (end) | **Close**: Rise and bring the handles together. | **Open**: Lower into the lunge. Open both arms. |
| `wall-slider-hamstring-lunge` | 5 (end) | **Rise**: Press the left heel down. Slide in. | **Slide back**: Brace both palms. Slide right foot back. |
| `braced-slider-lunge-head-turn` | 5 (end) | **Rise**: Start up looking left, then face forward. | **Slide back**: Slide right foot back. Bend left knee. |

### Two one-word cues

Only one word fitted each interval. Each cue now covers the movement beside it too.

| Clip | Seconds | Before | After |
| --- | --- | --- | --- |
| `boxing-lead-foot-pivot` | 0.36 to 1.24 | **Lift left heel**: Shift left.<br>**Pivot right**: Sweep around. | **Pivot right**: Left heel up. |
|  | 1.24 to 2 | **Lower left heel**: Settle.<br>**Guard**: Keep the left foot forward. | **Guard**: Left heel down, left foot forward. |
| `two-leg-snap-down-to-stick` | 1 to 1.375 | **Snap down**: Hips back. | **Snap down**: Hips back, knees bent, heels down. |
|  | 1.375 to 3.375 | **Stick**: Keep both knees bent and heels down. | **Stick**: Hips back, knees bent, heels down. |

### Very short captions

A longer cue cannot be read in a third of a second, and the timing stays. So each short movement now shares one cue with its neighbor. Most pairs also share a label and become one phase. Where tests look up the phase names, both labels stay and only the cue is shared.

| Clip | Seconds | Before | After |
| --- | --- | --- | --- |
| `90-degree-step-turn` | 0 to 1.12 | **Shift right**: Balance.<br>**Open left**: Step out left. | **Open left**: Shift right, step left. |
| `backward-crab-walk` | 0 to 1.167 | **Left hand + right foot**: Step back.<br>**Transfer**: Shift. | **Left hand + right foot**: Step back, then shift. |
|  | 1.167 to 2.167 | **Right hand + left foot**: Step back.<br>**Transfer**: Shift. | **Right hand + left foot**: Step back, then shift. |
|  | 2.167 to 3.167 | **Left hand + right foot**: Step back.<br>**Transfer**: Shift. | **Left hand + right foot**: Step back, then shift. |
|  | 3.167 to 4.167 | **Right hand + left foot**: Step back.<br>**Transfer**: Shift. | **Right hand + left foot**: Step back, then shift. |
| `barbell-bench-press` | 2.433 to 4.033 | **Press**: Drive up and back.<br>**Finish**: Straighten. | **Press**: Drive up and back. Straighten elbows. |
| `bear-sit-through` | 4.29 to 6 | **Return**: Turn back onto both hands.<br>**Bear**: Hover. | **Return**: Turn back onto both hands. Hover. |
| `boxing-step-and-drag` | 0.36 to 1.4 | **Step forward**: Left first.<br>**Right follows**: Skim. | **Step forward**: Left first, right follows. |
| `cane-assisted-walking` | 0 to 0.88 | **Stand**: Upright.<br>**Shift to the right foot**: Shift. | **Shift to the right foot**: Stand tall, shift. |
|  | 0.88 to 1.68 | **Lift cane and left foot**: Lift.<br>**Swing cane and left foot**: Together.<br>**Plant cane and left foot**: Plant. | **Cane and left foot**: Move them together. |
|  | 1.68 to 2.48 | **Cane still, right foot steps**: Right steps.<br>**Unload the cane**: Unload. | **Right foot steps**: Keep cane still. |
|  | 2.48 to 3.28 | **Lift cane and left foot**: Lift.<br>**Swing cane and left foot**: Together.<br>**Plant cane and left foot**: Plant. | **Cane and left foot**: Move them together. |
|  | 3.28 to 4.08 | **Cane still, right foot steps**: Right steps.<br>**Unload the cane**: Unload. | **Right foot steps**: Keep cane still. |
|  | 4.08 to 4.6 | **Lift cane and left foot**: Lift.<br>**Swing cane and left foot**: Together. | **Cane and left foot**: Move together. |
| `chair-assisted-floor-rise` | 0 to 1 | **Half kneel**: Lean forward.<br>**Press on chair**: Push. | **Press on chair**: Lean forward, press down. |
|  | 1.625 to 3.5 | **Lift right hand**: Release.<br>**Step in**: Bring the right foot forward. | **Step in**: Release the chair. Bring right foot forward. |
| `conventional-barbell-deadlift` | 0.5 to 1.3 | **Lift off**: Push down.<br>**Clear the knees**: Lift. | **Lift off**: Push feet down. |
| `footwork-toe-articulation` | 2.1 to 3.2 | **Switch toes**: Lift the smaller toes. | **Switch toes**: Lift the smaller toes, then relax. |
|  | 3.2 to 3.65 | **Settle toes**: Relax. | **Settle toes**: Lift the smaller toes, then relax. |
|  | 4.92 to 5.4 | **Lift forefeet**: Balance. | **Lift forefeet**: Lift both forefeet, then lower. |
|  | 5.4 to 6.4 | **Lower forefeet**: Return to flat feet. | **Lower forefeet**: Lift both forefeet, then lower. |
| `forward-bear-crawl` | 0 to 1.167 | **Left hand + right foot**: Step forward.<br>**Transfer**: Shift. | **Left hand + right foot**: Step forward, then shift. |
|  | 1.167 to 2.167 | **Right hand + left foot**: Step forward.<br>**Transfer**: Shift. | **Right hand + left foot**: Step forward, then shift. |
|  | 2.167 to 3.167 | **Left hand + right foot**: Step forward.<br>**Transfer**: Shift. | **Left hand + right foot**: Step forward, then shift. |
|  | 3.167 to 4.167 | **Right hand + left foot**: Step forward.<br>**Transfer**: Shift. | **Right hand + left foot**: Step forward, then shift. |
| `heel-walking` | 0 to 1 | **Shift left**: Balance.<br>**Right step**: Toes up. | **Right step**: Shift left. Toes up. |
|  | 4.75 to 5.5 | **Left heel**: Land.<br>**Shift left**: Transfer weight. | **Left heel**: Land, shift left. |
|  | 5.5 to 7 | **Right return**: Toes up.<br>**Right heel**: Land.<br>**Center**: Balance. | **Right return**: Toes up. Land and stand tall. |
|  | 7 (end) | **Shift left**: Balance. | **Right step**: Shift left. Toes up. |
| `high-knee-march` | 0 to 1.375 | **Shift left**: Balance.<br>**Right knee**: Lift to hip height. | **Right knee**: Shift left. Lift right knee. |
|  | 1.875 to 3.25 | **Lower right**: Land softly.<br>**Center**: Steady. | **Lower right**: Land softly, then stand steady. |
|  | 3.25 to 4.625 | **Shift right**: Balance.<br>**Left knee**: Lift to hip height. | **Left knee**: Shift right. Lift left knee. |
|  | 5.125 to 6.5 | **Lower left**: Land softly.<br>**Center**: Steady. | **Lower left**: Land softly, then stand steady. |
|  | 6.5 (end) | **Shift left**: Balance. | **Right knee**: Shift left. Lift right knee. |
| `lateral-step-to-single-leg-stick` | 0 to 0.833 | **Load right**: Bend.<br>**Step left**: Reach. | **Load right**: Bend, step left. |
|  | 0.833 to 3.292 | **Slow down**: Sink.<br>**Stick**: Balance on the left. Right foot up. | **Stick**: Sink and balance on the left. Right foot up. |
|  | 6.5 (end) | **Load right**: Bend. | **Load right**: Bend, step left. |
| `low-to-high-oblique-sit` | 0 to 1.458 | **Press through right hand**: Push.<br>**Lift the elbow**: Raise right elbow. | **Press through right hand**: Push down, raise right elbow. |
|  | 6 (end) | **Press through right hand**: Push. | **Press through right hand**: Push down, raise right elbow. |
| `low-two-foot-jump-to-stick` | 0.625 to 1 | **Push off**: Spring. | **Push off**: Jump up. |
|  | 1 to 1.25 | **Flight**: Float. | **Flight**: Jump up. |
|  | 1.25 to 1.625 | **Land**: Soften. | **Land**: Bend both knees, heels down. |
|  | 1.625 to 3.625 | **Stick**: Stay bent with both heels down. | **Stick**: Bend both knees, heels down. |
| `march-with-opposite-arm-swing` | 0 to 1 | **Shift left**: Balance.<br>**Right knee up**: Left arm forward. | **Right knee up**: Shift. Left arm forward. |
|  | 1 to 2 | **Lower right**: Arms to sides.<br>**Center**: Steady. | **Lower right**: Arms to sides, steady. |
|  | 2 to 3 | **Shift right**: Balance.<br>**Left knee up**: Right arm forward. | **Left knee up**: Shift. Right arm forward. |
|  | 3 to 4 | **Lower left**: Arms to sides.<br>**Center**: Steady. | **Lower left**: Arms to sides, steady. |
|  | 4 (end) | **Shift left**: Balance. | **Right knee up**: Shift. Left arm forward. |
| `modified-90-90-liftoff-rollover` | 4.8 to 6.2 (now 5.3 to 6.7) | **Lift left leg**: Raise knee and foot together. | **Lift left leg**: Raise knee and foot. Ease down. |
|  | 6.2 to 6.5 | **Lower left shin**: Gently. | **Lower left shin**: Raise knee and foot. Ease down. |
| `seated-shin-grab-stretch` | 2.6 to 2.91 (now 3.2) | **Unwind**: Release. | **Unwind**: Release, reach toward your instep. |
|  | 2.91 to 4 | **Fold and reach**: Reach toward your instep. | **Fold and reach**: Release, reach toward your instep. |
| `squat-jump-to-stick` | 1.5 to 2 | **Push off**: Swing forward. | **Push off**: Swing arms, jump. |
|  | 2 to 2.25 | **Flight**: Float. | **Flight**: Swing arms, jump. |
|  | 2.25 to 2.625 | **Land**: Soften. | **Land**: Knees bent, heels down, arms forward. |
| `tandem-walking` | 0 to 1.625 | **Shift left**: Balance.<br>**Pass right**: Swing past the left ankle. | **Pass right**: Shift left. Swing past left ankle. |
|  | 4.125 to 5 | **Left heel**: Land ahead.<br>**Transfer left**: Shift. | **Left heel**: Land, shift forward. |
|  | 5 to 6.875 | **Shift right**: Balance.<br>**Left foot back**: Pass the right ankle. | **Left foot back**: Shift right. Pass the right ankle. |
|  | 6.875 to 7.875 | **Left toes**: Land.<br>**Load left**: Shift back. | **Left toes**: Land, then shift back. |
|  | 7.875 to 10 | **Right foot back**: Pass the left ankle.<br>**Right toes**: Land.<br>**Center**: Steady. | **Right foot back**: Pass the left ankle. Land and stand steady. |
|  | 10 (end) | **Shift left**: Balance. | **Pass right**: Shift left. Swing past left ankle. |
| `toe-walking` | 0 to 1 | **Shift left**: Balance.<br>**Right step**: Heels high. | **Right step**: Shift left, heels high. |
|  | 4.75 to 5.5 | **Left forefoot**: Land.<br>**Shift left**: Transfer weight. | **Left forefoot**: Land, shift left. |
|  | 5.5 to 7 | **Right return**: Heels high.<br>**Right forefoot**: Land.<br>**Center**: Balance. | **Right return**: Heels high. Land and stand tall. |
|  | 7 (end) | **Shift left**: Balance. | **Right step**: Shift left, heels high. |
| `unloaded-lateral-walking` | 0 to 1.375 | **Load right**: Shift.<br>**Step left**: Toes face forward. | **Step left**: Shift right. Toes face forward. |
|  | 5.375 to 6.75 | **Right follows**: Return to hip width.<br>**Center**: Steady. | **Right follows**: Return to hip width. Steady. |
|  | 6.75 to 8.125 | **Load left**: Shift.<br>**Step right**: Toes face forward. | **Step right**: Shift left. Toes face forward. |
|  | 12.125 to 13.5 | **Left follows**: Return to hip width.<br>**Center**: Steady. | **Left follows**: Return to hip width. Steady. |
|  | 13.5 (end) | **Load right**: Shift. | **Step left**: Shift right. Toes face forward. |
| `walk-180-turn-and-walk-back` | 0 to 1.56 | **Shift right**: Balance.<br>**Walk out**: Lead with the left foot. | **Walk out**: Shift right. Lead with left foot. |
| `walking-backward` | 0 to 1 | **Shift left**: Balance.<br>**Right step**: Reach back. | **Right step**: Shift left, reach back. |
|  | 4.75 to 5.5 | **Left foot**: Land.<br>**Shift left**: Transfer weight. | **Left foot**: Land, shift left. |
|  | 5.5 to 7 | **Right return**: Step forward.<br>**Right foot**: Land.<br>**Center**: Balance. | **Right return**: Step forward. Land and stand tall. |
|  | 7 (end) | **Shift left**: Balance. | **Right step**: Shift left, reach back. |

### Short cues left alone

- **Holds and rests (30).** Pause, Hold, Balance, Rest, Touch and Steady over a still figure. The label and the stillness say the same thing.
- **Opening positions (15).** Brace, Grip, Guard, Reach and Steady before the first movement, or back in guard. The figure is still and the label names the position.
- **Final text in one-shot clips (5).** It stays on screen after the clip stops.
- **The jab (2).** `boxing-jab` shows "Straight out." and "Straight back." for 0.44 s each. These are the two long cue warnings left. One shared cue would describe the punch while the fist comes back.

### The reading check

`long_cue` timed each label and cue pair. The viewer keeps the cue on screen when only the label above it changes, so the check now times the cue across those phases. On the library before these edits both versions give the same 4 warnings.

### Limits

Playback ran in headless Chromium with drawing turned off, so it proves which text shows and when. Still images of the eight thigh cuff clips and seven others were compared with their text by eye. Nobody has judged reading comfort at normal speed.

## Addendum: 652 motions

**Twenty short pause cues in 16 clips now share the cue before them. That leaves 28 cues in 15 clips on screen for under half a second, and each of those needs a longer hold or a person's reading.** This addendum covers `main` at [`68ecd1b`](https://github.com/dixmcmillan/anatomy-rig/tree/68ecd1b) for [#222](https://github.com/dixmcmillan/anatomy-rig/issues/222). Only cues changed. Every label, key time, joint angle and highlight is the same.

### Status at 652

All 641 earlier IDs survive, and 11 were added. Each cell gives count / distinct clips. The short cue row leaves out the final text of one-shot clips, which stays on screen when the clip stops. The [last addendum](#addendum-short-captions-and-lunge-ends) counted five of those, so its 52 in 32 clips is 47 in 30 here.

| Measure | After the last addendum | Today, before | After |
| --- | ---: | ---: | ---: |
| Cue on screen for under half a second | 47 / 30 | 48 / 31 | 28 / 15 |
| Cue too long to read | 2 / 1 | 2 / 1 | 2 / 1 |
| Intentional moving setup | 4 / 4 | 4 / 4 | 4 / 4 |
| Final text skipped by a loop | 0 / 0 | 0 / 0 | 0 / 0 |
| Moving hold | 0 / 0 | 0 / 0 | 0 / 0 |

**Earlier corrections still hold.** The five lunges end on their opening text. `boxing-lead-foot-pivot` and `two-leg-snap-down-to-stick` keep their shared cues. No cue merged in the last addendum has dropped back under half a second.

**Clips changed since the last addendum.** 79 clips changed. Eight have new text and 13 have new key times. None gained a timing warning or a short cue.

**New clips.** The 11 added clips name the movement that starts at each key. One has a short cue: `kettlebell-windmill-to-block` opens on "Brace." like the windmill it copies. All 11 are now in the [audit script](../../scripts/audit_cue_timing.py), under families 1, 3, 4, 5 and 17.

### Pauses that share the cue before them

The last addendum left one-word cues over a still figure alone. Twenty of them sit in a pause of 0.25 to 0.45 s in the middle of a repetition, so the cue line changed twice in under half a second. Each now shares one cue with the movement that leads into it, which says the pause is coming. Both labels stay, so the phase buttons, phase loops and tests that look up labels are unchanged. Where "then" would break the limit of four words a second, the cue uses two sentences.

| Clip | Seconds | Before | After |
| --- | --- | --- | --- |
| `barbell-back-squat` | 1.3 to 2.43 | **Lower the hips**: Keep heels down. (0.8 s)<br>**Bottom**: Pause. (0.33 s) | **Lower the hips** and **Bottom**: Heels down, then pause. (1.13 s) |
| `barbell-bench-press` | 1.4 to 2.43 | **Approach the chest**: Wrists steady. (0.7 s)<br>**Pause**: Hold. (0.33 s) | **Approach the chest** and **Pause**: Wrists steady, then hold. (1.03 s) |
| `barbell-front-squat` | 0.5 to 2.43 | **Lower**: Sit down between your feet. (1.6 s)<br>**Bottom hold**: Pause. (0.33 s) | **Lower** and **Bottom hold**: Sit down between your feet, then pause. (1.93 s) |
| `barbell-romanian-deadlift` | 1.4 to 2.45 | **Hinge**: Keep lowering. (0.6 s)<br>**Pause**: Pause. (0.45 s) | **Hinge** and **Pause**: Keep lowering, then pause. (1.05 s) |
| `bodyweight-squat` | 0 to 2.3 | **Lower**: Bend your knees and hips. (1.85 s)<br>**Bottom hold**: Pause. (0.45 s) | **Lower** and **Bottom hold**: Bend your knees and hips, then pause. (2.3 s) |
| `conventional-barbell-deadlift` | 1.3 to 2.83 | **Extend the hips**: Bring your hips forward. (1.1 s)<br>**Stand tall**: Steady. (0.43 s) | **Extend the hips** and **Stand tall**: Bring your hips forward. Stand steady. (1.53 s) |
| `eccentric-slider-hamstring-curl` | 6 to 7.25 | **Lower**: Lower your hips. (0.9 s)<br>**Rest**: Rest. (0.35 s) | **Lower** and **Rest**: Lower your hips, then rest. (1.25 s) |
| `incline-barbell-bench-press` | 0.5 to 2.43 | **Lower**: Lower toward the upper chest. (1.6 s)<br>**Pause**: Pause. (0.33 s) | **Lower** and **Pause**: Lower toward the upper chest, then pause. (1.93 s) |
| `incline-push-up` | 1.1 to 2.7 | **Stay aligned**: Lower in one piece. (1.2 s)<br>**Pause**: Hold. (0.4 s) | **Stay aligned** and **Pause**: Lower in one piece, then hold. (1.6 s) |
| `individual-finger-lifts` | 0.88 to 2 | **Lower**: Lower index finger. (0.88 s)<br>**Rest**: Rest. (0.25 s) | **Lower** and **Rest**: Lower index finger. Rest. (1.12 s) |
|  | 2.88 to 4 | **Lower**: Lower middle finger. (0.88 s)<br>**Rest**: Rest. (0.25 s) | **Lower** and **Rest**: Lower middle finger. Rest. (1.12 s) |
|  | 4.88 to 6 | **Lower**: Lower ring finger. (0.88 s)<br>**Rest**: Rest. (0.25 s) | **Lower** and **Rest**: Lower ring finger. Rest. (1.12 s) |
|  | 6.88 to 8 | **Lower**: Lower little finger. (0.88 s)<br>**Rest**: Rest. (0.25 s) | **Lower** and **Rest**: Lower little finger. Rest. (1.12 s) |
| `lateral-step-down` | 0 to 2.38 | **Lower**: Bend your left knee. Lower your right heel. (2 s)<br>**Heel tap**: Touch. (0.38 s) | **Lower** and **Heel tap**: Bend your left knee. Tap your right heel. (2.38 s) |
| `loaded-eccentric-step-down` | 0 to 4.1 | **Lower slowly**: Bend your left knee. Lower your right heel beside the step. (3.7 s)<br>**Pause**: Balance. (0.4 s) | **Lower slowly** and **Pause**: Bend your left knee. Lower your right heel beside the step, then balance. (4.1 s) |
| `overhead-press` | 0.8 to 2 | **Reach**: Straighten both elbows. (0.8 s)<br>**Lockout**: Hold. (0.4 s) | **Reach** and **Lockout**: Straighten both elbows. Hold. (1.2 s) |
| `pike-push-up` | 0 to 2.33 | **Lower**: Bend your elbows. Move forward and down. (1.92 s)<br>**Hover**: Pause. (0.41 s) | **Lower** and **Hover**: Bend your elbows. Move forward and down, then pause. (2.33 s) |
|  | 2.33 to 4.25 | **Press**: Push back up through both palms. (1.5 s)<br>**Pike**: Hold. (0.42 s) | **Press** and **Pike**: Push back up through both palms. Hold. (1.92 s) |
| `split-squat` | 0 to 2.4 | **Hinge**: Hips back. Keep the front shin upright. (1.95 s)<br>**Pause**: Balance. (0.45 s) | **Hinge** and **Pause**: Hips back. Keep the front shin upright, then balance. (2.4 s) |
| `wall-push-up` | 0 to 2.3 | **Lean in**: Bend your elbows to lean in. (1.9 s)<br>**Hold**: Pause. (0.4 s) | **Lean in** and **Hold**: Bend your elbows to lean in, then pause. (2.3 s) |

In six loops the final key repeats the opening cue, so it changed with it: `bodyweight-squat`, `lateral-step-down`, `loaded-eccentric-step-down`, `pike-push-up`, `split-squat` and `wall-push-up`.

`lateral-step-down` now says "Tap your right heel" where it said "Lower your right heel" and then "Touch." The longer form does not fit the 2.375 s.

Today's hinge clips, such as `kickstand-hip-hinge`, keep a separate "Pause here." because their pauses last half a second or more. A longer pause would allow the same in these 16 clips, but that changes key times.

### Still under half a second

None of these can be made longer with text alone.

| Clips | Cues | Why they stay |
| --- | ---: | --- |
| `turkish-get-up` | 9 | The opening "Steady." and the eight "Pause." or "Balance." cues on the named positions last 0.33 to 0.38 s. A [test](../../scripts/tests/test_cue_timing_floor_transitions.py) keeps each position's text the same on the way up and the way down, so it cannot share the cue of two different movements. Longer pauses would fix it. |
| `dumbbell-front-rack-carry`, `farmers-walk`, `mixed-overhead-and-suitcase-carry`, `single-arm-overhead-walk`, `suitcase-carry`, `kettlebell-windmill`, `kettlebell-windmill-to-block`, `kettlebell-get-up-to-elbow`, `boxing-lead-foot-pivot`, `boxing-step-and-drag` | 10 | Opening position of a one-shot clip: Brace, Grip, Reach, Steady or Guard. It shows while the clip waits at its start and for about a third of a second after Play. |
| `boxing-jab`, `boxing-rear-cross`, `pilates-single-straight-leg-stretch` | 6 | The same text ends the loop and starts it, so it stays up for 0.5 to 0.76 s across the restart. Only the first pass is short. |
| `standing-hamstring-sweep` | 1 | "Steady." opens each loop for 0.33 s. Sharing the cue before it would put "Lower both arms" on the opening position. |
| `boxing-jab` | 2 | "Straight out." and "Straight back." for 0.44 s each. The [rendered playback check](short-cue-playback.md) recommends keeping them apart until a first-time viewer has tried them. |

### Verification at 652

- **Poses.** The 16 clips were compiled with Blender from the sources before and after the edits. All 16 files match byte for byte. The two manifests differ only in the `cue` of 112 phases. A script confirmed that nothing but `cue` differs in the 16 source files.
- **Playback.** Headless Chromium played 24 clips in the viewer with drawing on and compared the label and cue on screen with the source: these 16 and the eight thigh cuff clips from [#366](https://github.com/dixmcmillan/anatomy-rig/pull/366). Each got one full pass at 1x (3,035 frames), both paused ends, every key and midpoint forward and in reverse plus 0.02 s either side of each text change (1,812 positions), the phase arrows forward and back (119 steps each way) and two laps of every phase loop (121 loops, 6,248 frames). All 24 pass. Stills of each pause show the shared cue under a still figure.
- **One viewer quirk, not from these edits.** In 11 of the 6,248 loop frames, across 8 clips, the last frame of a lap showed the next phase's text. The clock had landed within 0.1 ms of the loop end, where the phase lookup already names the next phase and the loop has not yet wrapped. Slow rendering made every step exactly 0.05 s, which makes that landing likely here and rare at a normal frame rate.
- **Limits.** Playback used software rendering and took 3 to 12 times as long as the clip. It shows which text appears and when. It cannot say whether a person can read it in time.
