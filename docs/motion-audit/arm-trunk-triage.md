# Upper arm against the trunk: posture or armpit skin?

`arm-depth.mjs --distal-trunk` reports 28 clips with an upper arm more than 10 mm inside the trunk, apart from the nine being repaired in [#355](https://github.com/dixmcmillan/anatomy-rig/pull/355). This triage decides which of them need a pose change.

**9 are posture problems, 15 are armpit skin and 4 are unsure.** No motion changed here.

The useful sign is where on the arm the overlap sits, not how deep it is. Every arm folds into the chest near the armpit. `single-leg-cross-body-reach` reads 34 mm there and looks right. `single-leg-diagonal-arm-sweep` reads only 20 mm, but the overlap runs most of the way to the elbow.

## How each clip was judged

- **Scan.** All 28 depths match the reported list at [db55bdb](https://github.com/dixmcmillan/anatomy-rig/commit/db55bdb). Two times differ because the same depth recurs: the boxing pivot at 1.2 s instead of 1.9, and the supported hinge at 1.71 s instead of 1.52.
- **Depth past 60%.** The deepest overlap beyond 60% of the way from shoulder to elbow, clear of the armpit. It uses the scan's 21 poses per clip. The 28 clips split cleanly: 13 read 13 mm or more, and 15 read under 8 mm.
- **Renders.** One normal view, one view of the contact and a cross-section at 65% of the upper arm. Red is the part of the arm inside the body.
- **Coaching.** The 13 deeper clips were then judged on how the arm looks and how the movement is taught. The measurement alone does not separate posture from unsure.

These are still frames from software rendering, drawn with a temporary script in the same viewer as [evidence.mjs](../../scripts/audit/evidence.mjs). Playback was not assessed. What a coach would expect is a judgment from the clip's own text and common teaching, and needs a coach's check before a fix.

## Results

Depth and time are the scan's peak. L and R are the figure's arm.

| Clip | Depth (mm) | Time (s) | Past 60% (mm) | Class | Reason | Batch |
| --- | ---: | ---: | ---: | --- | --- | --- |
| `side-lying-shoulder-clock` L | 48.2 | 6.75 | 41.0 | posture | Half the arm is inside the chest as the shoulder blade draws back. | 1 |
| `shoulder-car` R | 47.8 | 2.7 | 32.4 | posture | The long arm cuts through the side of the chest on its way across. | 1 |
| `pilates-single-straight-leg-stretch` L | 42.7 | 0 | 15.5 | posture | The elbows pinch in and press into the chest. | 3 |
| `single-leg-cross-body-reach` L | 34.4 | 2 | 0 | armpit skin | The arm reaches in front of the chest. The scan catches the fold at the front of the armpit. | |
| `brush-knee` R | 33.9 | 7.56 | 28.7 | posture | The bent arm sinks into the chest as it gathers across. | 1 |
| `bench-thoracic-rotation-pails-rails` L | 32.7 | 4.41 | 17.7 | unsure | The free arm presses on the ribs all clip, with its hand in the air. | |
| `quadruped-knee-to-elbow` R | 32.5 | 2 | 18.8 | unsure | A tight elbow tuck is the movement. The contact is brief and under the body. | |
| `single-hip-step-bridge` R | 30.9 | 0 | 23.8 | posture | The lower crossed arm sits inside the chest for the whole clip. | 3 |
| `supported-hinge-rotation-reach` L | 29.0 | 1.71 | 26.3 | posture | The elbow folds back under the ribs as the trunk turns over it. | 3 |
| `boxing-jab` R | 26.6 | 0.74 | 18.6 | unsure | A tucked rear elbow is correct, but it goes further in than the same guard elsewhere. | |
| `standing-stick-thoracic-opener` L | 26.6 | 3.8 | 26.6 | posture | The free arm is clamped into the ribs down to the elbow, all clip. | 2 |
| `club-eccentric-pronation` L | 22.8 | 0 | 17.4 | posture | The free arm is folded into the ribs with its hand at the face, all clip. | 2 |
| `neutral-cervical-rotation-isometric` R | 21.5 | 1.63 | 0 | armpit skin | The arm is raised in front with the hand at the cheek. The scan catches the fold under the shoulder. | |
| `part-the-wild-horses-mane` L | 21.3 | 1.08 | 13.1 | unsure | A shallow press for about 0.2 s while the arms gather. | |
| `supine-cross-body-reach` R | 20.0 | 2 | 0 | armpit skin | The arm is lifted clear of the chest. The scan catches skin next to the shoulder. | |
| `single-leg-diagonal-arm-sweep` L | 19.6 | 5 | 16.9 | posture | The arm starts and ends squeezed into the side. | 2 |
| `boxing-lead-foot-pivot` R | 17.1 | 1.2 | 7.4 | armpit skin | Normal guard with the elbow by the ribs. The peak is in the armpit fold. | |
| `boxing-step-and-drag` R | 17.1 | 2.04 | 7.4 | armpit skin | Same guard as the pivot. | |
| `boxing-rear-cross` R | 17.1 | 0 | 7.4 | armpit skin | Same guard as the pivot. | |
| `single-indian-club-mill` R | 16.5 | 3.6 | 1.9 | armpit skin | The arm swings in front of the body and only touches past the armpit. | |
| `wrist-extension-passive-range-hold` L | 16.1 | 2.8 | 7.7 | armpit skin | The helping arm rests lightly at the side. The peak is in the armpit fold. | |
| `knees-up-cross-crunch` L | 14.1 | 1.15 | 0 | armpit skin | The arm presses up, clear of the chest. The scan catches skin next to the shoulder. | |
| `prone-ball-shoulder-car` R | 12.2 | 11.68 | 0 | armpit skin | The arm is back by the hip with a clear gap. The scan catches skin behind the armpit. | |
| `adductor-twist-squat` R | 11.7 | 4.65 | <5 | armpit skin | The elbow hangs beside the ribs. Only the armpit fold is deep. | |
| `banded-twist-squat` R | 11.7 | 4.65 | <5 | armpit skin | Same arm pose as the squat above. | |
| `side-lying-hip-ir-isometric` L | 11.2 | 0 | 0 | armpit skin | The arm rests along the side with the hand on the hip. | |
| `side-lying-adduction-extension` L | 10.7 | 0 | 0 | armpit skin | Same resting arm as the clip above. | |
| `cross-body-shoulder-adduction-pails-rails` L | 10.6 | 10 | 0 | armpit skin | The helping arm is held out in front. The scan catches the front armpit fold. | |

## Fix batches

In suggested order, most visible first. The windows below are where the overlap past 60% exceeds 10 mm, measured at every half frame on both arms.

### Batch 1: arm crossing the chest

![Three clips with the arm passing through the chest](arm-trunk-across-chest.jpg)

**Fixed**, see [the changes](self-contact.md#arms-clear-of-the-chest). `part-the-wild-horses-mane` was fixed with them.

The upper arm angles inward across the body while the shoulder stays in place or moves back. A real arm crosses in front of the ribs because the shoulder blade slides forward and the elbow lifts away.

| Clip | When | What looks wrong | What a coach would expect |
| --- | --- | --- | --- |
| `side-lying-shoulder-clock` | 4.75 to 8.42 s | The shoulder blade draws back 13°, but the arm stays angled across the chest. | The arm rides along with the shoulder and rests on top of the ribs. |
| `shoulder-car` | 1.98 to 2.90 s and 24.90 to 25.75 s, peak 36.5 on the return | The arm turns 26° inward while still low, with almost no forward shoulder glide. | The long arm passes in front of the body, with the shoulder reaching forward. |
| `brush-knee` | L 0.94 to 2.56 s, R 6.36 to 8.94 s | Both arms take turns folding into the chest. | A rounded arm with space under the armpit. |

### Batch 2: arm clamped to the side

![Three clips with the bent arm pressed into the ribs](arm-trunk-tucked-arm.jpg)

**Fixed**, see [the changes](arm-trunk-clamped-side.md).

The upper arm is angled 15 to 18° toward the midline, which pushes it into the ribs. Two of these are idle arms, so they can move without affecting the exercise.

| Clip | When | What looks wrong | What a coach would expect |
| --- | --- | --- | --- |
| `standing-stick-thoracic-opener` | Whole clip | The free arm is pressed into the ribs and waist, down to the elbow. | The free arm relaxed beside the body, or the hand on the hip. |
| `club-eccentric-pronation` | Whole clip | The free hand hovers at the face with no role in the exercise. | The free arm relaxed at the side, or the hand steadying the working elbow. |
| `single-leg-diagonal-arm-sweep` | First and last 0.19 s | The upper arm is squeezed into the side to bring the hand to the waist. | The elbow slightly forward of the ribs as the hand crosses. |

### Batch 3: hands fixed, elbows drawn in

**Fixed**, see [the changes](arm-trunk-elbows-in.md).

![Three clips where fixed hands draw the elbows into the trunk](arm-trunk-fixed-hands.jpg)

The hands are placed first and the elbows fall inside the body. Moving the elbows must keep the hand contact, so this batch needs the most care.

| Clip | When | What looks wrong | What a coach would expect |
| --- | --- | --- | --- |
| `supported-hinge-rotation-reach` | 0.92 to 2.63 s | The left elbow bends back under the ribs as that shoulder drops. | A long, softly bent arm in front of the chest. |
| `single-hip-step-bridge` | Whole clip | The chest bulges over the right upper arm. | Crossed arms resting on the chest. Keep the [earlier arm-to-arm repair](self-contact.md#one-arm-through-the-other). |
| `pilates-single-straight-leg-stretch` | L 4.08 to 0.38 s across the loop, R 1.83 to 2.63 s | The elbows are 255 mm apart, inside the shoulders at 355 mm. | Elbows wide while the hands hold the calf. |

## Unsure

The bench rotation, jab and knee to elbow were later judged worth fixing. See [Three borderline arms, fixed](arm-trunk-borderline.md).

![Four borderline clips](arm-trunk-unsure.jpg)

| Clip | What would settle it |
| --- | --- |
| `boxing-jab` | Should the rear guard stay still during the jab? The upper arm goes about 7° further inward than in the rear cross guard, from 0.47 to 1.04 s. If it should, reuse that guard. This is the likeliest of the four to need a fix. |
| `bench-thoracic-rotation-pails-rails` | Where should the free left hand go? The right hand does the bracing. If the left should rest on the right thigh, fix it with batch 2. |
| `part-the-wild-horses-mane` | Does it show in playback? It exceeds 10 mm for 0.2 s on the left and 0.36 s on the right. Check it alongside `brush-knee`, since the same rounded arm would clear both. |
| `quadruped-knee-to-elbow` | How far should the elbow travel? It stays under the right ribs instead of moving toward the left knee. A longer reach would need the shoulder to come forward too. The overlap lasts 0.4 s. |

## Armpit skin

![Fifteen clips where the arm is clear of the trunk past the armpit](arm-trunk-armpit-skin.jpg)

At 65% of the upper arm, at most 3% of its cross-section is inside the trunk in any of these clips. The arm needs no change.

Some show a small, sharp skin crease behind the armpit, clearest in the boxing guard. It comes from how the skin bends at the shoulder. It would need a rig fix, not a pose fix.

## Scan change

**Implemented** in [arm-depth.mjs](../../scripts/audit/arm-depth.mjs). With `--distal-trunk`, the scan used to skip only skin attached to the first upper-arm bone. The second bone starts at mid-arm, and its skin still includes the armpit fold.

The scan now skips upper-arm skin less than 60% of the way from shoulder to elbow, measured once in the rest pose. The 10 mm limit and the scan without the flag are unchanged. Skipped mid-arm skin more than 30 mm inside the trunk is listed under a separate `look` field, so deep contact there is not lost.

Over all 639 clips at [2e34716](https://github.com/dixmcmillan/anatomy-rig/commit/2e34716), which includes the nine repairs from #355:

| | Clips over 10 mm | Which |
| --- | ---: | --- |
| Before | 28 | Every clip in the results table. |
| After | 13 | The 9 posture and 4 unsure clips. |

All 15 armpit clips dropped out. The highest of them now reads 7.7 mm, and the lowest clip kept reads 13.1 mm.

**`look` lists eight clips.** Seven are already over 10 mm: `side-lying-shoulder-clock`, `shoulder-car`, `pilates-single-straight-leg-stretch`, `brush-knee`, `bench-thoracic-rotation-pails-rails`, `quadruped-knee-to-elbow` and `single-hip-step-bridge`. The eighth is `single-leg-cross-body-reach` at 34.4 mm, judged armpit skin above.

A trial before #355 compared other cutoffs. Its counts include four clips that #355 has since repaired.

| Skip the first | Clips over 10 mm | Of these 28 | Effect |
| ---: | ---: | ---: | --- |
| 50% | 22 | 18 | Boxing guards and other armpit folds return. |
| 55% | 18 | 14 | Only `single-leg-cross-body-reach` returns, at 10.7. |
| **60%** | **17** | **13** | Drops all 15 armpit clips and keeps every posture and unsure clip. |
| 65% | 12 | 8 | Misses two posture clips, `club-eccentric-pronation` and `pilates-single-straight-leg-stretch`, and three unsure ones. |

**What it can miss:** an arm 10 to 30 mm into the chest at mid-arm only. The scan prints nothing for that. The 60% line was also chosen from these same clips, so recheck it after a rig or skin change.

The nine repaired clips in #355 are held to a stricter standard. Their [tests](../../scripts/audit/self-contact.test.mjs) pass `midArm: true`, which counts the mid-arm skin as before. When each arm was turned toward the chest as a check, the new rule alone let the one-arm swing reach 29 mm at mid-arm, and the lunge 39 mm, before it failed.

The scan reports one peak per clip. A deeper hand or forearm contact can still hide an upper-arm one.
