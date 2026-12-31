# Cue timing in 635 movements

> This is the [#251](https://github.com/dixmcmillan/anatomy-rig/pull/251) baseline at `9358e74`. See [Bridges and hip strength](cue-timing-bridges.md) for the second batch, support decisions and current queue.

**13 corrections in squats, lunges and steps.** Nine clips had late labels or cues across 31 intervals. Three of those also had late muscle highlights. Four more clips needed shorter cues or setup instructions moved off the loop endpoint. The family now has 54 warnings in 14 clips, down from 119 in 27. Three remaining clips name a supporting foot that the figure lifts.

[Original 620-motion review](cue-timing.md) · [First batch](#first-batch) · [Remaining work by family](#remaining-work-by-family) · [Repeat the audit](#repeat-the-audit) · [Issue #222](https://github.com/dixmcmillan/anatomy-rig/issues/222)

## What the scan measures

Each cell gives **warnings / distinct clips**. One clip can trigger several kinds of warning. The last row counts each affected ID once. The same [validator](../../scripts/validate.py) ran on all three trees.

| Screen | Original `5def111` | Before `20042e2` | After this batch |
| --- | ---: | ---: | ---: |
| Moving hold | 93 / 90 | 80 / 77 | 73 / 70 |
| Moving setup | 155 / 154 | 141 / 140 | 133 / 132 |
| Text unique to the loop endpoint | 483 / 483 | 452 / 452 | 440 / 440 |
| More than four cue words per second | 2,406 / 588 | 2,293 / 557 | 2,255 / 544 |
| **Any** | **3,137 / 596** | **2,966 / 565** | **2,901 / 552** |

- The [timing rule](../authoring-motions.md#cue-timing) assigns text and highlights to the interval **starting** at each key. Reading time joins consecutive identical label and cue pairs. View and Learn group consecutive identical labels, even across cue changes.
- Before the edits, 395 loops lost both label and cue, 44 lost only a label and 13 only a cue. Afterward the split is 383, 44 and 13. Compare each final string separately with its earlier occurrences. Of the 440 flagged loops, 432 also have a long cue. Eight only trigger the endpoint warning. One of those eight is `floor-get-up`, which still has a label problem. A paused end can show a key that gets no sustained time during looping. Keep real finish text on non-looping demonstrations.
- Reading speed was the only warning in 107 clips before the edits and 106 after. This batch removes 38 long cues, 12 lost endpoints, eight moving setups and seven moving holds. None of the 13 edited clips still triggers a timing warning.
- Moving setups and holds account for 221 warnings in 153 clips before, 206 in 145 after. The screen uses 10° of joint or heading travel. A shift in pressure, pelvis travel or a change of direction can escape it. Conversely a person can hold one joint steady while moving another. A warning count cannot establish lateness.

## Which old findings still apply

All 620 IDs survive. No removals or renames. At [the starting revision](https://github.com/dixmcmillan/anatomy-rig/tree/20042e235adb8f65e8eba774a246e7712d075a06), 520 documents were unchanged, 56 changed without changing their phases and 44 changed phase data. The audit CSV identifies each ID in each group. All 15 additions are listed below.

The original review flagged **175 late and 74 partly late** clips (876 starts), including 87 with late highlights. It classified 370 as fine during playback and one as unclear, based on source inspection. Of those 370, 242 had lost final text at the time, 240 still did before this batch and 237 do now.

| Reconciliation of the 249 | Before | After |
| --- | ---: | ---: |
| Same phases as the old report, late / partly late | 145 / 66 | 136 / 66 |
| Old starts in those clips | 733 | 702 |
| Of those clips, old highlight concerns | 72 | 69 |
| Revised phase data, still needs correction on a fresh source reading | 8 | 8 |
| Revised phase data, needs judgment | 2 | 2 |
| Superseded findings, including this batch after correction | 28 | 37 |

That leaves **210 timing candidates** (202 carried forward plus eight reread), including **73 highlight checks** (69 plus four). Of the 202, 46 have changed poses or support data. Recheck those against the new export before editing. Six of the 202 explicitly have cue-only findings in the original notes. A late cue can leave the right label in place. For example, in `wise-owl-looks-back` at 2–2.875 and 7–7.875 s the shoulders already hold 51° of external rotation. Keep the look labels and cue the palms staying open.

### Revised phases

Of the 44 phase revisions already on main, six had previously been fine. Of the 38 previously flagged, 28 have replacement instructions that fit the source intervals. For example, [kettlebell goblet squat](http://localhost:5173/?motion=kettlebell-goblet-squat&t=1.65&view=side_right) now lowers at 0, holds at 1.65 and stands at 2.3 s. Its calf highlights drop during the hold and return for the rise. Both suspension squats already have Lower / Hold / Rise at 0 / 1.4 / 2.2 s. `suspension-lunge-fly` now opens at 0, pauses at 2 and closes at 2.6 s. Leave these four alone. `slider-mountain-climbers` also has the right directions at 0 / 0.75 / 1.5 / 2.25 s, although the first and third cues are long and Reset is skipped.

These eight revised clips still need attention. Times below refer to the **current** source. An asterisk marks a highlight check.

| Family | ID and interval in seconds | Reason to reopen |
| --- | --- | --- |
| 2 | `sumo-wall-sit-hip-thrust` 0–1.8, 4.3–6.2 | Slide starts under Set. Cue the wall rise before the final Reset. |
| 5 | `seated-scapular-depression` 0–1.4, 2–3.8 | Setup covers depression, Hold covers release. |
| 11 | `seated-shin-grab-stretch` 1.2–2.6, 2.6–2.91 * | The chest turns from 12° to 42° during the grab label and reverses as Twist appears. Check the obliques and new hand transfers. |
| 12 | `half-kneeling-dowel-paddle` 0–1.4, 2–3.8 | The paddle stroke starts under Setup. The return runs under Hold. |
| 13 | `worlds-greatest-stretch` 3.05–3.8, 4.8–6.4 * | The elbow opens from 140° to 6° before Rotation Open. The arm lowers under Peak Sky Reach Hold. |
| 16 | `floor-get-up` 2.6–4.2, 4.2–5.2 | Sit now cues the sweep correctly, then Sweep cues rising. Review the destination-style labels separately from the improved cues and colors. Preserve the [contact landmarks](../authoring-motions.md#checking-floor-support). |
| 19 | `modified-90-90-liftoff-rollover` 1.6–2.1, 6.2–6.5 * | Both Lift-Off labels start as the shin lowers. The previous 7.1 s key is gone. |
| 21 | `footwork-toe-articulation` 3.65–4.4, 4.4–4.92 * | Heel roll rises 0° to 48° under Settle Toes. Heel Rise and calf emphasis appear on the way down. |

**Judgment calls.** `prone-ball-shoulder-car` repeats the first sweep instruction during a still 22.667–23.367 s lead-in. Decide whether to preview the next sweep or name the rest. `suspension-lunge-shoulder-stretch` now holds one pose for 0–6 s. Check whether “turn” means a sustained effort. The old movement through several positions is gone. The original unclear `suitcase-carry` still names gait events. At 0.5–1 s the right leg is partway through its swing. Decide whether the caption names the event or coaches the rest of the step.

### Moving on purpose

These **12 warnings in 12 clips** have an instruction that accounts for the movement. Keep that intent when shortening text. Other intervals in the same clip can still be late.

| Warning | IDs and intervals in seconds | What moves |
| --- | --- | --- |
| Hold, 2 | `seated-external-rotation-curl` and `zero-curl-external-rotation` 4–5.6 | Shoulder rotation stays near 54°–51° as the elbows extend 34° and 78° respectively. |
| Setup, 2 | `banded-horizontal-abduction-rails` and `standing-banded-shoulder-distraction` 0–1.7 | Turning takes up the slack. Recheck the next two intervals separately. |
| Setup, 4 | `standing-hip-extension-anterior-pull`, `supine-hip-distraction-external-rotation`, `supine-hip-distraction-internal-rotation` and `supine-knee-to-chest-inferior-pull` 0–1.5 | The instructions explicitly position the thigh or take tension on the band. |
| Setup, 1 | `neutral-cervical-rotation-isometric` 0–1.5 | Bring the palm to the face before the effort. |
| Setup, 3 | `seated-good-morning` 3.125–5.5, `pilates-spine-stretch-forward` 4.75–6, `standing-hamstring-sweep` 1.7083–3.75 | Sit tall or Stand tall describes the action of coming upright. |

The remaining 194 moving warnings are leads. In particular, `seated-shin-grab-stretch` 5.2–6.4 s mixes release, grip and a rise under Upright Release Hold. Inspect the hand contacts before deciding which action to name.

### Additions

None of these 15 triggered a warning. These are source checks except for the hip-led comparison below. The assessment events and non-looping finishes are intentional.

| Family | Added IDs | Timing to preserve (s) |
| --- | --- | --- |
| 1 | `hip-led-squat`, `hip-hinge-reverse-lunge` | Bottom 2.6–3.5, toe tap 1.8–2.4 respectively. |
| 3 | `kickstand-dumbbell-hinge`, `wall-reach-hip-hinge` | Pause 2.667–3.367, wall tap 2.5–3.5. |
| 4 | `half-kneeling-landmine-press` | Press 0–2, hold 2–4, lower 4–6. |
| 15 | `a-skip`, `forward-sled-drag` | Settle from 1.7333, release the line from 4.68. Both stop. |
| 23 | `lateral-bound-to-single-leg-stick` | Land at 1.88, hold from 2.48 to the stop at 4.68. |
| 24 | `30-second-chair-stand`, `timed-up-and-go`, `four-stage-balance-test` | Preserve the examiner labels. Chair timing runs 7–37, walking test 5–20, the four holds start at 14.5, 40.5, 66.5 and 92.5. |
| 25 | `abdominal-excursion`, `lateral-rib-expansion`, `follow-a-moving-target`, `keep-looking-at-a-fixed-target` | Change 1–2, pause 2–3, return 3–4. Shape and gaze tracks can move with still joints. |

## First batch

[Open the viewer locally](#repeat-the-audit) for the links below. Each link pauses at a review moment. Times are source seconds. The joint angles are authored values, before any constraint solving. Left and right belong to the figure.

![The same poses before and after. At 3.50 seconds Hold becomes Stand as the goblet squat rises. At 0.85 seconds Split Stance Setup becomes Lower and the left glute is highlighted during descent.](cue-timing-squats.jpg)

### Late instructions confirmed in the viewer

| Review moment | Intervals and correction |
| --- | --- |
| [Goblet box squat, 3.5](http://localhost:5173/?motion=goblet-box-squat&t=3.5&view=side_right) | 0–2.1 Sit back, 2.1–2.7 Pause, 2.7–4.3 Stand. Hips flex 4° to 109°, stay there, then straighten under the old Hold. The return instruction used to appear only at Reset. |
| [Padded bar box squat, 2.4](http://localhost:5173/?motion=padded-bar-box-squat&t=2.4&view=side_right) | Same hip sequence. The 11-word Sit back cue occupied the 0.6 s pause. “Stay braced” fits there. Bar position belongs in setup. |
| [Bulgarian split squat, 0.85](http://localhost:5173/?motion=bulgarian-split-squat&t=0.85&view=three_quarter) | 0–1.7 Lower, 1.7–2.4 Pause, 2.4–4.4 Rise. Left knee 18° → 104° → 104° → 18°. Show the left glute with the quadriceps from descent. Cue pressure through the left foot on the rise. |
| [Slant-board squat, 3](http://localhost:5173/?motion=slant-board-squat&t=3&view=side_right) | 0–1.7 Lower, 1.7–2.4 Pause, 2.4–4.4 Rise. Both knees go from 20° to 126° and back. Show the hip and shin highlights on descent and emphasize the quadriceps on return. The knees finish bent. |
| [Lateral kickstand squat, 2.6](http://localhost:5173/?motion=lateral-kickstand-squat&t=2.6&view=front) | 0–1.4 Sit right, 1.4–2 Pause, 2–3.8 Rise. The right knee opens from 99° to 22° under the old Hold. The left leg is the kickstand. |
| [Stability ball hover squat, 1.7](http://localhost:5173/?motion=stability-ball-hover-squat&t=1.7&view=side_right) | 0–1.4 Lower, 1.4–2 Hover, 2–3.8 Stand. Knee angle stays at 98° above the ball during the old Lower. |
| [Loaded eccentric step-down, 3.9](http://localhost:5173/?motion=loaded-eccentric-step-down&t=3.9&view=three_quarter) | 0–3.7 Lower slowly, 3.7–4.1 Pause, 4.1–5.4 Rise. Left knee 7° → 73° → 73° → 7°. Keep the weight in the left hand and the pole in the right. “Balance” replaces 13 words in 0.4 s. |
| [Cossack squat flow, 3.55](http://localhost:5173/?motion=cossack-squat-flow&t=3.55&view=front) | 0–1.6 Sink left, 1.6–2.9 Shift to center, 2.9–4.2 Shift right, 4.2–5.8 Stand. The deeper knee changes from left (112°) through both (90°) to right (112°). Highlight left, both, right, then the right push back up. No setup or hold warning caught the delay. |
| [Side step squat, 2.55](http://localhost:5173/?motion=side-step-squat&t=2.55&view=front) | Step right 0–0.85, squat to 2.05, rise and bring the left foot in to 3.05. Step left to 3.95, squat to 5.1, rise and bring the right foot in to 6.1. Both knees open from 104° to 15° during each old Load. |

**Contact limits.** At both box bottoms, the lowest seat vertex over the box footprint was about 28 mm above its top. The free heel was about 6 mm above the floor at the step-down pause. The captions and box descriptions avoid promising contact. These are samples of the [compiled skin](../../scripts/audit/geometry.mjs), with the box top at 0.369 m and the floor at zero. No pose or prop was adjusted.

### Readability and loop endpoints

| Review moment | What was kept and what changed |
| --- | --- |
| [Barbell back squat, 2.2](http://localhost:5173/?motion=barbell-back-squat&t=2.2&view=three_quarter) | Retain the real top intervals 0–0.5 and 4.033333–4.533333 as High bar. Shorten the two descent cues starting at 0.5 and 1.3 and the rise cues at 2.433333 and 3.5. At 2.1–2.433333 the knees hold 122°. One word, “Pause”, replaces 14. |
| [Slow dumbbell split squat, 5](http://localhost:5173/?motion=dumbbell-split-squat-slow-lowering&t=5&view=side_right) | Keep the four-second descent. The right knee opens from 86° to 10° at 4–6. Shorten Rise and put the right-foot-forward stance in setup. |
| [Offset dumbbell front squat, 3](http://localhost:5173/?motion=offset-dumbbell-front-squat&t=3&view=front) | Squat 0–2, hold 2–4 at 63°, stand 4–6. Shorten the breathing cue. Put the right-hand load in setup. |
| [Mini squat, 2](http://localhost:5173/?motion=mini-squat&t=2&view=side_right&compare=1) | Shorten Bend at 0–2. Both knees reverse from 32° immediately into Rise at 2–4. Keep this [comparison anchor](../../viewer/src/travel-limits.ts) and put the flat-foot stance in setup. |

All 13 retain the original cameras. The opening label, cue and effective highlights repeat at the endpoint. Setup and a finish check are available in Learn as **drafts**. The three highlight changes use existing phase groups. The other ten clips retain their colors.

### Needs a movement decision

**Follow-up** · [All three supports repaired and rechecked in playback](support-intent.md#standing-turns-and-transfers). The observations below describe the earlier build.

The two twists and the dip still have late instructions. Moving the old words earlier would tell the learner to load a foot that is off the ground. Using the same skin reader, take the lowest vertex of each foot at the indicated time.

- [Adductor twist squat](http://localhost:5173/?motion=adductor-twist-squat&t=1.7&view=front) and [banded twist squat](http://localhost:5173/?motion=banded-twist-squat&t=4.8&view=front) turn right at 0–1.7 and left at 3.1–4.8. The named foot clears the floor by about 309 mm at each turn. Both return intervals still show the turn.
- [Balancing hip dip](http://localhost:5173/?motion=balancing-hip-dip&t=1.2&view=front) dips at 0–1.2 and 2.3–3.5. At 1.2 the right foot is about 69 mm up. At 3.5 the left is up by the same amount. Confirm the intended support before naming the side.

### Other squat family warnings

**Follow-up** · [All 11 checked in playback and corrected](cue-timing.md#addendum-638-motions). The text below describes the earlier build.

The other 11 clips have the same phases the original readers rated fine. Nine have both long cues and text lost at the loop boundary. These are `forward-step-down`, `hand-supported-mini-squat`, `lateral-step-down`, `lateral-step-up`, `mid-range-squat-isometric`, `reverse-step-up`, `single-leg-mini-squat`, `slow-eccentric-squat` and `wall-squat`. Only reading time triggered warnings for `front-foot-elevated-deep-split-squat` and `spanish-squat`. Verify these in playback before rewriting.

## Remaining work by family

**Start with bridges.** In [banded glute bridge](http://localhost:5173/?motion=banded-glute-bridge&t=0.75&view=side_right) the hips extend under Supine Setup (0–1.5), stay still under the lift cue (1.5–2.4), then lower under Isometric Band Squeeze (2.4–4). Inspect the glute highlights and lumbar arch together. In [barbell Romanian deadlift](http://localhost:5173/?motion=barbell-romanian-deadlift&t=2.9&view=side_right), hip flexion falls from 78° to 24° under Isometric Bottom Pause (2.45–3.55). Check bar clearance before reusing the shin cue. In `90-90-hip-pails-rails` protect the efforts at 3 and 4.4 while reviewing the entry at 0–1.6 and return at 5.4–7.

**Old** counts late or partly late clips with unchanged phases. **Reread** adds the eight revised cases above. **Color** counts highlight concerns within those two columns. **Moving** counts setup and hold warnings. **Lost**, **Long** and **Any** count distinct clips with those warnings. The final column counts all individual warnings. Columns overlap.

| Family | Clips | Old | Reread | Color | Moving | Lost | Long | Any | Warnings |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1. Squats, lunges and steps | 39 | 3 | 0 | 0 | 3 | 12 | 14 | 14 | 54 |
| 2. Bridges and hip strength | 37 | 21 | 1 | 5 | 31 | 29 | 31 | 32 | 156 |
| 3. Hinges and deadlifts | 18 | 6 | 0 | 3 | 9 | 8 | 13 | 13 | 69 |
| 4. Pushing and pulling | 32 | 15 | 0 | 3 | 11 | 21 | 20 | 22 | 99 |
| 5. Shoulder strength | 37 | 13 | 1 | 2 | 21 | 27 | 27 | 27 | 105 |
| 6. Core | 50 | 13 | 0 | 0 | 16 | 45 | 45 | 47 | 192 |
| 7. Balance and weight shift | 27 | 1 | 0 | 1 | 2 | 25 | 26 | 26 | 121 |
| 8. Calf, ankle and foot | 35 | 9 | 0 | 5 | 6 | 25 | 33 | 34 | 126 |
| 9. Knee and thigh isolation | 20 | 3 | 0 | 1 | 4 | 14 | 17 | 18 | 69 |
| 10. Neck | 17 | 0 | 0 | 0 | 1 | 15 | 15 | 15 | 38 |
| 11. Spine mobility | 23 | 10 | 1 | 5 | 13 | 17 | 22 | 22 | 136 |
| 12. Shoulder mobility | 29 | 18 | 1 | 6 | 16 | 23 | 27 | 27 | 133 |
| 13. Hip mobility | 24 | 11 | 1 | 5 | 10 | 14 | 21 | 21 | 101 |
| 14. Hand, wrist and elbow | 27 | 2 | 0 | 1 | 2 | 25 | 27 | 27 | 103 |
| 15. Walking, gait and carries | 40 | 7 | 0 | 3 | 3 | 25 | 38 | 38 | 365 |
| 16. Floor transitions and crawling | 23 | 3 | 1 | 1 | 0 | 9 | 22 | 23 | 161 |
| 17. Nerve glides | 16 | 0 | 0 | 0 | 0 | 16 | 16 | 16 | 44 |
| 18. Joint circles (CARs) | 24 | 19 | 0 | 14 | 7 | 19 | 22 | 22 | 165 |
| 19. PAILs/RAILs and lift-offs | 41 | 40 | 1 | 15 | 45 | 41 | 41 | 41 | 248 |
| 20. Band and self traction | 27 | 2 | 0 | 0 | 5 | 21 | 27 | 27 | 147 |
| 21. Pilates, yoga and ballet | 23 | 2 | 1 | 1 | 1 | 5 | 23 | 23 | 138 |
| 22. Tai chi and qigong | 8 | 1 | 0 | 0 | 0 | 4 | 8 | 8 | 88 |
| 23. Boxing and jumping | 11 | 3 | 0 | 2 | 0 | 0 | 9 | 9 | 43 |
| 24. Assessments | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 25. Breathing and gaze | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| **Total** | **635** | **202** | **8** | **73** | **206** | **440** | **544** | **552** | **2,901** |

## Repeat the audit

Use a clone with both historical commits available. From the root, run the following on the revision under review. The CSV commands use the current validator's warning function for every tree and print totals to stderr. No Blender installation is needed for this part.

```sh
mkdir -p dist
python3 scripts/validate.py --warnings
python3 scripts/audit_cue_timing.py --ref 5def111 > dist/cue-original.csv
python3 scripts/audit_cue_timing.py --ref 20042e2 > dist/cue-before.csv
python3 scripts/audit_cue_timing.py --ref 9358e74 > dist/cue-after.csv
python3 scripts/audit_cue_timing.py --ref 9358e74 --families > dist/cue-families.csv
```

The [script](../../scripts/audit_cue_timing.py) checks that the historical table covers the original IDs exactly once and that each old start matches an original key. The `old_*` columns always refer to that table. Keep only rows with an old start and a change of `same` or `other` when carrying findings forward.

- `same` means identical parsed source. `other` means the document changed but its playback phases match. `phases` means a change to duration, frame rate, looping, key times, labels, cues, effective muscle groups or per-key view. A key without a muscle override inherits the clip's groups.
- `added` and `removed` are ID differences. Future additions without a family assignment go in group 0. After this batch the counts are 508 same, 55 other, 57 phases, 15 added and zero removed.
- In the family CSV, add the eight [revised cases](#revised-phases) to the old timing column and the four marked cases to the old highlight column to reproduce the queue. These are editorial judgments. The moving counts include the 12 intentional examples.

### Check the motion data

The following comparison covers all 6,836 keys. It permits only descriptions, teaching material, labels, cues and highlights to differ. Both hip anatomy pilots also match in full.

```sh
python3 - <<'PY'
from scripts.audit_cue_timing import sources

before, after = sources("20042e2"), sources("9358e74")
assert before.keys() == after.keys()
assert sum(len(m["keyframes"]) for m in after.values()) == 6836
for slug in ("hip-car", "bodyweight-squat"):
    assert before[slug] == after[slug]
for slug in before:
    for motion in (before[slug], after[slug]):
        motion.pop("description", None)
        motion.pop("teaching", None)
        for key in motion["keyframes"]:
            for field in ("label", "cue", "active_muscles"):
                key.pop(field, None)
    assert before[slug] == after[slug], slug
PY
```

### Check the viewer

With the [build prerequisites](../../README.md) installed, build the assets and start the local viewer. Use port 5173 for the review links.

```sh
npm --prefix viewer ci
make validate build test test-parity viewer-build viewer-test
npm --prefix viewer run dev
```

**Playback scope.** The automated scan covered 635 clips. The browser review covered **23**. Headless Playwright scrubbed the original phase markers and endpoints, then replayed the original exports at 1× for the 13 edits, the three support conflicts, the four already corrected squats and lunges listed above, `barbell-front-squat`, `bodyweight-squat` and `hip-led-squat`. Fresh Blender exports of all 23 matched the starting GLBs byte for byte. Their updated manifest entries matched the full build.

Three distinctions were visible in playback.

- The original goblet box squat could flash Reset at 4.3 s, but gave the cue no reading interval. In contrast, the barbell front squat already had a real rack interval at 0–0.5 and 4.033333–4.533333 s.
- A label can stay the same while highlights change. At [3.5 s in the bodyweight squat](http://localhost:5173/?motion=bodyweight-squat&t=3.5&view=side_right), Stand continues while the hamstrings replace the spinal erectors in the secondary list. Check highlights on every key.
- A rendered frame can land just past the source time. Use the phase marker or scrubber to inspect an exact transition.

The following checks used a temporary Playwright run in Chromium with software WebGL. The 1× setting checks the viewer timeline. Rendering on that machine can take longer than the clip duration.

1. On each corrected clip, play through a full wrap at 1×. Check the displayed phase, cue and primary and secondary muscle lists against the source as it plays. Pause at both ends. Check the linked moment in the indicated camera.
2. Loop each phase across its boundary. Seek back through the markers, step one frame back and forward with comma and period and scrub back to the previous midpoint. Verify the previous cue reappears. The 13 clips have 45 playable phases in total.
3. In Learn, check the draft setup, play all 45 steps to their stops and inspect each finish check. Learn keeps the instruction for the completed step at the stop. Ordinary paused playback at that same time shows the new interval.
4. In the mini squat, compare at 2 s. The hypothetical view replaces the normal cue with its depth explanation. Scrub back to Bend at 1 s. In the [paired squat comparison](../../viewer/src/comparisons.ts), jump to both bottoms in each direction (1.85 and 2.6 s), then check both rises (2.3 and 3.5 s). With the [kettlebell guide](../../viewer/src/motion-guides.ts) open, seek from Bottom hold at 1.65 to Stand at 2.3 and back. The 13 edits have no dedicated motion guide.
