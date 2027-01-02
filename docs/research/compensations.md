# Which compensations are worth showing side by side?

This study for [#218](https://github.com/dixmcmillan/anatomy-rig/issues/218) proposes movements where figure A does the movement as intended and figure B does the same movement with **one named compensation**. The lesson is that these changes can happen without the person noticing. [Thirty pairs are built as drafts](#built). The maintainer has reviewed pairs 4 to 10 and kept all seven, two of them with changes. Pairs 11 to 22 are a [second batch](#second-batch-pairs-11-to-22) and pairs 23 to 30 a [third batch](#third-batch-pairs-23-to-30). Neither has been reviewed.

**Start with the [first batch of ten](#first-batch).** Four points shape it:

- Many of these changes are ordinary. The low back bends in every squat and deadlift that the studies below measured. An example can show a difference from a stated goal. It cannot call either figure wrong.
- Small changes are hard to see, even for professionals watching video. B has to be larger than life, and the page has to say so.
- Weight moving to the heels barely changes the pose. [Its prototype](#weight-drifts-to-the-heels-is-not-kept) was too quiet on a phone, so a reserve took its place.
- No study found here tested whether people notice these changes in themselves. The "why it can go unnoticed" notes are observations about what can be seen or felt, not findings.

## How to read this

- **Compensation** here means a visible change that moves away from the goal of that exercise. It carries no cause.
- **Confidence** is this review's judgement of two things: how *common* the change is, and how *visible* it would be on the figure. No source gives a usable rate for most of them.
- **Rig** names the controls in [`rig-schema.json`](../../schemas/rig-schema.json). "Direct" means existing joints should be enough. "Contact work" means hands or feet must be re-solved and checked. Ranges were read from the schema. Poses were not tested.
- Sources are numbered in [Sources](#sources). **Lore** marks a common coaching cue for which no suitable source was found.
- Controls ending in `_L/R` exist on each side.

## Where sources disagree

| Question | One reading | Another reading | What the examples should do |
| --- | --- | --- | --- |
| Should the low back stay still in squats and hinges? | Technique guides ask for a flat or neutral back [30, 34, 35] | Measured lifters' backs changed shape in every lift studied, and one group questioned the cue itself [1, 2, 3, 4]. A review found no link between more low back bend in lifting and back pain, from low-quality studies [26] | Name the rounding. State the goal as "keep one back shape for this drill". Say nothing about harm |
| Should weight go to the heels in a squat? | A squat assessment and ACE both cue weight toward the heels [30, 34] | This library's goal is the middle of the foot. Shifting pressure along the foot changes which muscles work, which can be a deliberate choice [10, 11] | Say "this drill keeps weight over mid-foot". Never call heel weight a fault |
| May the back foot push in a step-up? | The NSCA technique manual says not to push off with it [31] | ACE describes pushing off with it as part of the exercise [37] | Leave it out of the first batch |
| Is leaning forward in a lunge a drift? | Staying upright is a common cue (lore) | A forward lean is a studied variation that asks more of the hips [15]. ACE warns about sideways sway and has the exerciser bend at the hips [36]. This library's split squat leans on purpose | Show a *sideways* lean or a lifting heel, not a forward lean |
| Is arching during an overhead reach a drift? | Press and raise guides say not to arch the low back [38, 44] | Healthy people's spines straighten and bend back when the arms rise [18, 19] | Show *extra* lean in B. Keep some natural movement in A |
| Does a dropped hip on one leg mean anything? | It is a scored item in single-leg tests [21], and it changes side-to-side loading in standing [16] | In healthy adults it did not track hip strength, and examiners agreed poorly with measurements [17]. A review found the evidence for such visual tests weak [28] | Name the tilt only |
| Is uneven shoulder blade motion a fault? | Trained raters can identify it [20], and a meta-analysis linked it with later symptoms [29] | It appeared in nearly half of people without symptoms [27] | Leave blade motion out. Show only a whole shoulder rising |
| Is swinging in a pull-up a drift? | ACE and NASM say to avoid it [43, 48] | Kipping is a recognised variation with its own purpose [22] | Call it a different goal |
| Is turning during a press or pull a drift? | Anti-rotation drills ask the hips and shoulders to stay square to each other and not to turn toward the resistance [56, 57] | The same ACE article says the body is built to rotate and that these drills do not replace training that turns [56] | State the goal as "stay square for this drill". Never call a turn a fault |

## Candidates by movement family

### Squat

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Low back rounds at the bottom** | Keep one back shape as you lower | Low back, right side | It is behind you, and it can feel like extra depth | `bodyweight-squat`, `slow-eccentric-squat`, `kettlebell-goblet-squat` | Direct: `lumbar_flexion`, with `pelvis_anterior_tilt` reduced. Arms or load follow the trunk and need re-aiming | [1, 4, 30, 34, 45, 46]. Common: high. Visible: medium, since small tucks are missed even on video [5] |
| **Weight drifts to the heels** | Keep weight over the middle of your foot | Heel, right side | The feet stay put, so nothing seems to move | `bodyweight-squat`, `hip-led-squat`, `mini-squat` | Contact work: less `ankle_dorsiflexion_L/R`, more `hip_flexion_L/R`. Pressure cannot be drawn. Only body position over the foot can | Studied as an instruction, not as a habit [10]. Common: medium, lore. Visible: low to medium |
| **Heels lift** | Keep your whole foot down | Heel, right side | The lift is small, and eyes are usually forward | `bodyweight-squat`, `kettlebell-goblet-squat` | Direct: `foot_roll_L/R` above 0. Recheck toe contact and balance | [30, 34, 46, 49]. Common: high. Visible: high close up |
| **Hips shift to one side** | Lower straight down between both feet | Pelvis, from behind | It can feel centred, and a side mirror will not show it | `bodyweight-squat`, `goblet-box-squat` | Contact work: unequal `hip_abduction_L/R` and a sideways `pelvis_offset_m`, feet pinned | Uneven loading is measured in healthy people [7, 8, 9]. A visible shift is less studied. Common: medium. Visible: medium |

### Hip hinge and deadlift

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Low back rounds** | Move from your hips while your back keeps its shape | Low back, right side | It is behind you, and the hands still get lower, so it feels like more range | `dumbbell-stiff-leg-deadlift`, `tall-kneeling-hip-hinge`, `suitcase-hip-hinge`, `barbell-romanian-deadlift` | Direct: `lumbar_flexion`, some `thoracic_flexion`, less pelvic tilt and hip bend. Arms must still hang straight down | [2, 3, 6, 35]. Common: high. Visible: high if enlarged |
| **Knees keep bending** | Send the hips back with quiet knees | Knee, right side | The chest still lowers, so the movement feels complete | `dumbbell-stiff-leg-deadlift`, `wall-reach-hip-hinge` | Direct: `knee_flexion_L/R`, `ankle_dorsiflexion_L/R`, `hip_flexion_L/R` | Lore, and this library's own "turns into a squat" note. Common: high. Visible: high |
| **Body leans back at the top** | Finish tall with ribs over hips | Low back, right side | It feels like finishing the lift strongly | `barbell-romanian-deadlift`, `conventional-barbell-deadlift` | Direct: negative `lumbar_flexion` and `thoracic_flexion`. Bar and hands must be rechecked | Lore. Common: medium. Visible: high |
| **Hips rise first** | Bring the hips and the chest up together | Hips, right side | The weight still leaves the floor, and the hips are behind you | `two-handed-floor-to-waist-kettlebell-lift`, `conventional-barbell-deadlift` | Contact work: less `knee_flexion_L/R`, more `pelvis_anterior_tilt`, arms re-aimed so the weight stays put. Bar plates hide the hips from the side, so a kettlebell clip shows it better | Lore as a cue. Competition lifters' deadlifts were described as sequential where their squats were simultaneous [50]. Common: medium. Visible: high from the side |
| **Head tips up** | Keep the neck in line with the back | Base of the neck, right side | Looking ahead feels natural | `dumbbell-stiff-leg-deadlift`, `kickstand-hip-hinge` | Direct: negative `neck_flexion`, `head_flexion`. Some clips already extend the neck 20° or more, so A needs a check first | A squat assessment scores head position [30]. Hinge use is lore. Common: medium. Visible: high |

### Lunge and split squat

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Front heel lifts** | Keep the front foot flat and push through all of it | Front heel, left side | The front of the foot still feels planted | `reverse-lunge`, `bulgarian-split-squat` | Contact work: `foot_roll_L`. The left foot is the support | ACE asks for a firm front foot [36]. Common: medium, lore. Visible: high |
| **Front knee drifts inward** | Point the front knee the same way as the toes | Front knee, front | From above, the thigh hides part of the line | `reverse-lunge`, `split-squat` | Contact work: `hip_abduction_L` below 0, inward `hip_external_rotation_L`, and `ankle_inversion_L` to keep the sole flat. The rig has no sideways knee hinge | Measured mostly in squats and one-leg tests [21, 30]. Common: medium. Visible: high from the front |
| **Body leans to one side** | Stay upright between both feet | Upper chest, front | A lean can steady you, so it may feel like good balance | `reverse-lunge`, `dumbbell-split-squat-slow-lowering` | Direct: `spine_lateral_flexion_left`. Recheck dumbbells against the legs | ACE warns against sideways tilt [36]. Common: medium. Visible: high |
| **Body leans over the bending leg** | Sit into one hip while the shoulders stay level | Upper chest, front | The weight is moving that way already, so a lean feels like part of the step | `lateral-kickstand-squat`, `cossack-squat-flow` | Direct: `lumbar_lateral_flexion_left`, `thoracic_lateral_flexion_left`. Arms re-aimed so held weights still hang under the shoulders | Lore. ACE's side lunge asks for the hips to go back and the knee to stay over the foot, and does not mention the trunk [53]. Common: medium. Visible: high from the front |

### Step-up and step-down

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Standing knee drifts inward** | Keep the knee pointing the same way as the toes | Standing knee, front | Attention goes to the foot reaching for the floor | `lateral-step-down`, `forward-step-down`, `forward-step-up` | Contact work: same controls as the lunge knee. Left foot stays on the box | [21, 37]. Common: medium to high. Visible: high from the front |
| **Free-side hip drops** | Lower with the hips level | Front of the pelvis, front | The tilt is small and under clothing. The foot also gets closer to the floor | `lateral-step-down`, `forward-step-down` | Contact work: `pelvis_lateral_tilt`, `hip_abduction_L`, and a counter bend in the trunk | [16, 21]. Common: medium. Visible: medium. Raters agreed less on the pelvis than on the trunk [21] |
| **Chest tips forward** | Stay tall as you rise | Upper chest, right side | It helps you get moving, so it feels like effort | `forward-step-up`, `lateral-step-up` | Direct: more `pelvis_anterior_tilt` and `hip_flexion_L`. Keep the left foot on the box | NSCA and ACE ask for an upright trunk, and ACE allows slight forward travel [31, 37]. Common: high. Visible: high |

### Overhead reach and press

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Low back arches and ribs tip up** | Lift the arms while the ribs stay over the hips | Low ribs or low back, right side | The hands still reach the top, so it feels like more shoulder range | `staggered-stance-arm-raise`, `half-kneeling-single-arm-dumbbell-press`, `wall-slide`, `overhead-press` | Direct: negative `lumbar_flexion` and `thoracic_flexion`, less `shoulder_flexion_L/R`. The viewer already does this on two clips | [18, 19, 38, 44]. Common: high. Visible: high |
| **Shoulders rise toward the ears** | Raise the arms with a long neck | Top of the shoulder, front | You cannot see your own shoulders well, and some lift is normal | `dumbbell-lateral-raise`, `band-pull-apart`, `wall-slide` | Direct: `clavicle_elevation_L/R` above the automatic value. Wall clips also need hand checks | ACE and OrthoInfo cue against it [33, 38]. Common: high. Visible: high from the front |
| **Body leans away from the working arm** | Press straight up without side bend | Side of the ribs, front | The weight still goes up | `half-kneeling-single-arm-dumbbell-press`, `standing-overhead-shelf-reach` | Direct: `spine_lateral_flexion_left`. Re-aim the arm so the weight stays above the shoulder | Small side bends occur in normal one-arm raises [19]. As a cue it is lore. Common: medium. Visible: high |

### Push-up and plank

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Low back sags** | Keep head, hips and heels in one long line | Low back, right side | The eyes face the floor, and holding still feels the same | `forearm-plank`, `kneeling-forearm-plank`, `push-up`, `incline-push-up` | Contact work: negative `lumbar_flexion`, pelvis lower. `pelvis_anterior_tilt` stops at 105° and the forearm plank already uses 85°, so the tilt has about 20° left | [32, 39, 40]. Common: high. Visible: high |
| **Hips ride high** | Keep one long line | Pelvis, right side | The hold feels easier, and the hips are out of sight | `forearm-plank`, `push-up`, `high-plank-shoulder-taps` | Contact work: more `hip_flexion_L/R`, pelvis higher, toes and arms re-solved | [39, 40]. Common: high. Visible: high |
| **Head drops toward the floor** | Keep the neck in line with the back | Back of the head, right side | Looking at the floor or feet feels restful | `push-up`, `wall-push-up`, `forearm-plank` | Direct: `neck_flexion`, `head_flexion`. Check the face clears the floor | ACE asks for head in line [40]. Common: medium. Visible: high |
| **Hips roll when one hand lifts** | Keep hips facing the floor | Back of the pelvis, front or top | It lasts only a moment and is behind you | `high-plank-shoulder-taps`, `bird-dog` | Contact work: `pelvis_lateral_tilt`, `pelvis_rotation_left`, pinned limbs re-solved | [42]. Common: high. Visible: medium. Needs a raised camera |

### Row and pull

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Chest twists open** | Pull with the arm while the chest stays nearly still | Breastbone, three-quarter | The weight goes higher, so it feels like a better pull | `single-arm-dumbbell-row`, `bench-supported-kettlebell-row` | Contact work: `thoracic_rotation_left`. The support hand must stay on the bench. A already turns 6° on purpose | Lore, and this library's own note. A one-arm cable row is measured to demand twist control [23]. Common: high. Visible: high |
| **Shoulder rises toward the ear** | Draw the shoulder back and keep the neck long | Top of the shoulder, three-quarter | It is beside your head, outside your view | `single-arm-dumbbell-row`, `band-pull-apart` | Direct: `clavicle_elevation_R` | OrthoInfo cue for the same blade motion [33]. Common: high. Visible: medium in a bent-over pose |
| **Hips sag and then push forward** | Keep the body in one straight line | Pelvis, right side | The chest still reaches the handles | `trx-suspension-row` | Contact work: `hip_flexion_L/R`, `lumbar_flexion`, `foot_roll_L/R`. Grip and strap checks | Lore, and this library's `off_goal`. Common: medium. Visible: high, but it needs motion |
| **Legs swing** | Pull up from a quiet hang | Feet or knees, right side | They are below and behind you | `pull-up` | Contact work: `hip_flexion_L/R`, `knee_flexion_L/R`, body angle from the bar | [22, 43, 48]. Common: medium. Visible: high in motion, weak in a still |
| **Shoulders stay near the ears** | Draw the shoulders down as the elbows bend | Space between shoulder and ear, from behind | The bar and the arms fill the view, and the chin still gets close to the bar | `pull-up`, `scapular-pull-up` | Direct: `clavicle_elevation_L/R`. The clip must name the collarbone at every key, or the lift jumps at the loop seam. The body hangs lower from the same grip | ACE and NASM both start the pull by drawing the shoulder blades down [43, 48]. Common: high. Visible: medium, high in a close view from behind |
| **Chest lifts as the weights come up** | Hold the hinge while the arms pull | Upper chest, right side | The weights end higher, so it feels like a bigger pull | `dumbbell-bent-over-row` | Direct: less `pelvis_anterior_tilt` and `hip_flexion_L/R` by the same amount, so the legs stay | ACE asks for a flat back held through the pull and says nothing about the chest rising [54]. As a cue it is lore. Standing rows are measured to load the trunk as well as the arms [23]. Common: high. Visible: high |

### Rotation and anti-rotation

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Hips turn toward the band** | Press straight ahead while the hips and chest stay square | Front of the pelvis, three-quarter or from above | The hands still reach full length, and the turn is small next to the size of the press | `standing-single-arm-anti-rotation-press`, `tall-kneeling-band-anti-rotation-press` | Contact work: `pelvis_rotation_left` with some `lumbar_rotation_left` and `thoracic_rotation_left`, feet pinned. `neck_rotation_left` keeps the face forward | ACE sets the cable parallel with the chest [55]. An ACE article and NASM cue against turning toward the resistance [56, 57]. Standing cable pushes are measured as tasks for the whole trunk [51]. No rate found. Common: high, lore. Visible: medium from the front, high from above |
| **Chest turns with the pulling arm** | Pull with the arm while the chest and hips stay square | Breastbone, three-quarter | The handle travels farther, so it feels like a fuller pull | `half-kneeling-anti-rotation-row`, `half-kneeling-anti-rotation-cable-row` | Contact work: `thoracic_rotation_left`. The kneeling clips use `floor` contact, so the knee and foot need a solve per key | ACE cues against turning in either direction while pressing and pulling [56]. A one-arm cable row is measured to demand twist control [23]. Common: high. Visible: high |
| **Hips turn with the shoulders** | Turn the chest over quiet hips | Front of the pelvis, front | Turning everything together reaches farther and feels smoother | `half-kneeling-diagonal-chop`, `pelvis-and-trunk-counter-rotation` | Contact work: `pelvis_rotation_left` added while the knee and foot stay down. In a drill that turns on purpose, B is the whole body turning as one block | Lore. ACE describes anti-rotation as keeping hips and shoulders parallel and treats turning drills as a separate goal [56]. Common: medium. Visible: medium |

A turn is only a drift in a drill whose goal is to stay square. The same movement is the goal of a chop or a throw, so every rotation note has to name the drill's goal first.

### Jump and landing

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Knees move inward on landing** | Land with each knee pointing the same way as the toes | Knees, front | It lasts a fraction of a second, and the eyes are on the floor ahead | `squat-jump-to-stick`, `low-two-foot-jump-to-stick` | Contact work: `kneeIn`, the same turn about the line from hip to ankle as the step-down pair. It acts on planted feet only, so clips that use `floor` contact need another route | A landing screen scored from front and side video agreed well between raters in 2,691 people [52]. The abstract read does not list its items, so the knee item is lore here. Common: medium to high. Visible: high from the front |

### Bridge

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Low back arches to lift higher** | Lift from the hips and stop before the low back arches | Low back, right side | You are facing the ceiling, and it feels like a higher lift | `glute-bridge`, `hip-thrust`, `banded-glute-bridge` | Contact work: negative `lumbar_flexion`, pelvis less tucked, more hip bend. Shoulders and heels stay down | [41, 47]. Tilt is controllable and changes the exercise [24]. Common: high. Visible: medium to high |
| **One hip drops when a foot lifts** | Keep both hips level | Front of the pelvis, front | The view along your own body hides it | `bridge-march`, `single-leg-heel-dig-bridge` | Contact work: `pelvis_lateral_tilt`, `pelvis_rotation_left`, left leg re-solved | Loss of pelvic level was corrected in a one-leg bridge study [25]. Common: medium. Visible: medium, low camera needed |
| **Knees drift apart** | Keep knees as far apart as the feet | Knees, front | Attention is on the hips | `glute-bridge`, `hip-thrust` | Contact work: `hip_abduction_L/R`, `hip_external_rotation_L/R`, `ankle_inversion_L/R` | Lore. Common: medium. Visible: high from the front |

### Single-leg balance

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Free-side hip drops** | Stand on one leg with the hips level | Front of the pelvis, front | The tilt is small, and you may still feel steady | `single-leg-balance`, `standing-hip-abduction-hold`, `high-knee-march` | Contact work: `pelvis_lateral_tilt`, `hip_abduction_R`, counter bend in the trunk. Right foot stays fixed | [16, 17, 21]. Common: medium. Visible: medium, clearer with a pelvis line |
| **Body leans over the standing leg** | Stay tall over the standing foot | Upper chest, front | The lean keeps you balanced, so it can feel upright | `single-leg-balance`, `standing-hip-abduction-hold` | Direct: `spine_lateral_flexion_left` or `pelvis_lateral_tilt`. Recheck balance | A scored item, with better rater agreement than the pelvis [21]. Common: high. Visible: high |
| **Free foot drifts to touch the standing leg** | Balance on one leg without extra support | Free foot, front | It is a light touch | `single-leg-balance` | Contact work: `hip_abduction_L`, `knee_flexion_L`. Skin contact must look real | Lore. Common: medium. Visible: medium |

### Gait and carry

| What you see | Goal it drifts from | Where to look | Why it can go unnoticed | Clips | Rig | Sources and confidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Body leans to one side with a weight** | Stay upright while one side is loaded | Upper chest, front | The lean balances the load, so it can feel upright | `suitcase-carry`, `dumbbell-suitcase-march` | Direct: `spine_lateral_flexion_left` on every key. The loaded arm must hang straight down and clear the leg | Measured, toward or away from the weight, and larger with more weight [12]. Common: high. Visible: high |
| **Loaded shoulder rises** | Let the arm hang with level shoulders | Top of the loaded shoulder, front | It is beside your head | `suitcase-carry`, `farmers-walk` | Direct: `clavicle_elevation_L/R` | Measured with one-strap bags, not hand weights [13]. Common: medium. Visible: medium |
| **Body leans back with weight in front** | Stay tall with ribs over hips | Low back, right side | It balances the weight, so it feels stable | `dumbbell-front-rack-carry` | Direct: negative `lumbar_flexion`, `thoracic_flexion`. Recheck grip and elbows | Lore. Common: medium. Visible: high |

Some side-to-side motion of the trunk and pelvis belongs in ordinary walking, and it changes with speed [14]. A walking example should show a lean that persists through both steps, not one frame of sway.

## What not to show

| Left out | Why |
| --- | --- |
| "Weak" or "tight" anything, and muscles that "switch off" | These are causes. A pose cannot show them |
| Named conditions, gait patterns or posture syndromes | They label a person. The visible part, such as a hip dropping, can be named on its own |
| Joint stress, strain or injury stories | The figure has no forces. Several sources here discuss them. The examples should not repeat that |
| Arch collapse or foot rolling inward | The foot joints exist (`midfoot_arch_flexion_L/R`, `ankle_inversion_L/R`), but soft tissue and pressure do not. The change would be tiny and easy to misread |
| Shoulder blades winging or moving unevenly | Small, subject to rater judgement, and common in people without symptoms [20, 27]. Skin glide would not be honest here |
| Pushing off the back foot in a step-up | Its main content is force, the pose change is small, and two respected guides give opposite instructions [31, 37] |
| Weight shifting between feet with no visible movement | A force claim. Show a hip shift only if the hips really move |
| Breath holding, bracing, gripping or jaw tension | Not visible, or not on this figure |
| Knees passing the toes | Normal in many squats, and the old cue is contested. It would teach the wrong lesson |
| Speed changes such as dropping or bouncing | A still cannot show them, and A and B must share timing |
| Two or more changes at once | The viewer could not tell which one the label means |

## First batch

Ten pairs, in suggested build order. The early ones are easiest to see and need the least contact work. Angles are **starting guesses read against the schema limits**, not measured human values and not tested poses.

| # | Clip and moment | Label for B | A | B | Marker | View |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `dumbbell-stiff-leg-deadlift`, 2.3 s | Low back rounds | Hips far back, back long, weights hanging under the shoulders | Hips go back less. The low back curves, so the weights reach a similar height. Try 30° more `lumbar_flexion` with 20° less pelvic tilt and hip bend | Low back, `spine_lumbar_upper` | Right side |
| 2 | `staggered-stance-arm-raise`, 2 s | Low back arches | Arms up, ribs over hips | Hands finish at a similar height. The trunk tips back and the front ribs lift. Start from the existing 10° + 10° variation and enlarge if needed | Low front ribs, `spine_thoracic_lower` | Right side |
| 3 | `dumbbell-lateral-raise`, 1.3 s | Shoulders rise toward the ears | Arms out, clear space between shoulders and ears | Same arm height, shorter neck line. Try 15 to 20° more `clavicle_elevation_L/R` | Top of one shoulder, `clavicle_R` | Front |
| 4 | `forearm-plank`, 1.7 s | Low back sags | Head, hips and heels in one line | Forearms and toes stay. The belly and pelvis hang lower and the low back curves in. Try 15 to 18° of extension | Low back, `spine_lumbar_lower` | Right side |
| 5 | `glute-bridge`, 2 s | Low back arches | Shoulders, hips and knees in a line | Heels and upper back stay. The belly lifts and the low back curves. The hips stay more bent. Try 20° of extension | Low back, `spine_lumbar_lower` | Right side |
| 6 | `single-arm-dumbbell-row`, 1.35 s | Chest twists open | Chest turns slightly, hips still | The elbow goes higher because the chest turns toward the weight. Support hand and hips stay. Try 20 to 25° more thoracic turn | Breastbone, `spine_thoracic_upper` | Three-quarter |
| 7 | `suitcase-carry`, 1.73 s | Body leans to one side | Trunk upright, weight hanging beside the thigh | Same steps. The whole trunk tips left, toward the weight, throughout, and the arm still hangs straight down. Try 12 to 15° | Upper chest, `spine_thoracic_upper` | Front |
| 8 | `lateral-step-down`, 2 s | Standing knee drifts inward | Left knee over the left foot | Same depth and heel tap. The left knee sits toward the midline. Foot stays flat on the box | Left kneecap, `patella_L` | Front |
| 9 | `single-leg-balance`, 2 s | Free-side hip drops | Both sides of the pelvis level | The left side of the pelvis sits lower. The chest stays upright and the right foot stays flat. Try 8 to 10° | Left front of the pelvis, `pelvis` with an offset | Front |
| 10 | `bodyweight-squat`, 1.85 s | Weight drifts to the heels | Hips and chest balanced over mid-foot | Same depth. Shins more upright, hips farther back, feet flat. Try 5 to 10° less ankle bend with matching hip bend | Heel, `hindfoot_R` | Right side |

**Spread.** Low back in four different positions, then shoulder, chest, whole trunk, knee, pelvis and foot.

**Number 10 is a prototype, not a promise.** In one study, lifters moved their pressure point along the foot during deadlifts with no significant change in knee or hip angles [11]. The change on the figure may be too quiet to teach. Before keeping it, estimate the center of mass with `massReader` in [`drift.mjs`](../../scripts/audit/drift.mjs). It should move back in B and stay over the foot. The caption must say that the figure shows body position, not measured pressure.

**Reserves.** `bodyweight-squat` with the hips shifting to one side, seen from behind, and `reverse-lunge` with the front heel lifting. Use either if number 10 fails.

### Checks before any pair ships

1. Show the maintainer stills of A and B and get a pick. The [completion criteria](../../AGENTS.md#completion-criteria) require this for posture changes.
2. Only the named part should draw the eye. List any other joint that moved to keep the contacts.
3. Setup, contacts, equipment, camera and event times match A.
4. Feet stay flat where A's are flat: `pelvis_anterior_tilt − hip_flexion + knee_flexion − ankle_dorsiflexion ≈ 0`.
5. Someone who has not seen the label can point to the difference in a phone-sized still.
6. The change eases in from a matching setup and out again, in both scrub directions.

Check 5 matters because physical therapists watching video needed about 34° of backward pelvic tilt in a squat before they reliably reported it [5]. Those were competitive lifters, so the number is a warning about small changes and not a target angle.

## How it fits the viewer

This is the approach all built pairs follow. See [Built](#built) for what shipped.

### What exists

- [`comparisons.ts`](../../viewer/src/comparisons.ts) holds each pair's labels, cue, moment, lines and camera focus. [`comparison-controls.ts`](../../viewer/src/comparison-controls.ts) opens the second pane.
- `compareWith` in [`viewer.ts`](../../viewer/src/viewer.ts) accepts a clip ID **or** a motion document that the live solver poses. Both panes share a camera and a playhead.
- `trunkVariation` already copies a clip and adds trunk extension near the top of the reach on `shoulder-car` and `staggered-stance-arm-raise`. That is a compensation example in all but name.
- Teaching text already holds related words: `off_goal`, `watch_for` and `mistakes`.

### Ways to author B

| Option | For | Against |
| --- | --- | --- |
| **Overlay on the source clip (recommended)** | Timing, setup and equipment match by construction. Later fixes to A carry over. No new clip or schema change | Needs the source JSON, which the standalone viewer ships and the package does not. The live solve must be checked for each pair |
| Variant clip in `motions/` | Baked and easy to audit | Appears as a normal exercise in search and in older viewers, with no draft label. Drifts when A is fixed |
| New field in the motion JSON | Travels with the clip | The validator accepts an unknown top-level field today without checking it. It would need schema, validator and manifest work to be safe |

### Smallest reusable piece

One list of examples and one function that generalises `trunkVariation`:

- **Example:** clip ID, label, goal line, moment, joint changes in degrees, marker bone and offset, view, and `draft` status.
- **Function:** copy the source and add the joint changes to chosen keys, with a weight of 0 at setup and 1 at the named moment.
- **Marker:** one small ring that follows a bone, drawn in both panes at the same landmark. Existing lines join two bones, so a single-point marker is new work. Never rely on color alone.

Joint changes alone may not be enough for pairs 4, 5, 6, 8, 9 and 10, where the contacts must be kept. Start with pairs 1 to 3 to prove the mechanism.

### Details to settle in that build

- **Slots.** A movement can offer one default example and one alternate. `bodyweight-squat` uses both, so pair 10 needs a third. Compensations have their own slot and button, so it kept both comparisons. `staggered-stance-arm-raise` already opens its reach variation, so pair 2 should replace or rename it.
- **Button.** "What if?" means an earlier stop today. Use a separate name, such as **See a compensation**, and leave the three shorter-range examples and the slider alone.
- **Draft label.** Put the word **Draft** beside B's label whenever the example is open, as Learn does for draft teaching, and keep it in shared links and captures. A hover note is not enough.
- **Muscle highlights.** They follow A in both panes. Turn them off so nobody reads B's effort from them.
- **Review status.** Keep the draft status on the example. The teaching review hash does not cover it, so a reviewed clip must not make its example look reviewed.
- **Older viewers.** An overlay lives in viewer code, so older published viewers are unaffected. They reject unknown prop or apparatus types, so an example must not add one. They ignore extra fields on known parts, so a label stored only in such a field would silently vanish there.

## Wording rules

1. **Name what is visible.** Body part, then verb: "Low back rounds". No joint jargon.
2. **Name the goal of this exercise** and say B drifts from it. Do not write "correct", "wrong", "bad form", "fault" or "should".
3. **Give no cause.** Avoid "because", "weak", "tight", "compensating for" and "due to".
4. **Give no consequence.** No pain, injury, risk, damage or safety wording, and no promise that changing it helps.
5. **Name no condition and no person.** Write "B", not "someone with".
6. **One change per label.** If something else had to move, say so in the notes.
7. **Close with variation.** Say that people move differently and that this is an illustration. Say when B is enlarged.
8. **Show "Draft"** on every example.

### Worked examples

> **Draft · Low back rounds**
> Look at the low back. In B it curves as the weights lower, and the hips travel back less.
> The goal here is to move from the hips while the back keeps its shape. B drifts from that.
> People move differently. This is an enlarged illustration, not a picture of right and wrong.

> **Draft · Shoulders rise toward the ears**
> Look at the space between the shoulder and the ear. In B it gets smaller as the arms lift.
> The goal here is to raise the arms with a long neck. B drifts from that.
> Shoulders normally lift a little, and people differ. This is an enlarged illustration.

> **Draft · Weight drifts to the heels**
> Look at where the hips sit over the feet. In B they are farther back, closer to over the heels.
> The goal here is to stay over the middle of the foot. B drifts from that.
> Some squats use more heel weight on purpose. This illustration shows body position, not measured pressure.

## Built

All 30 pairs open from **See a compensation** in View. The maintainer has decided pairs 4 to 10. Pairs 11 to 22 are a second batch and pairs 23 to 30 a third. Both are undecided. Every example still carries its Draft label. The list and the overlay function are in [`compensations.ts`](../../viewer/src/compensations.ts).

Each sheet shows the desktop close-up, then the phone view on opening, then the phone close-up from **See the change**.

![Low back rounds, 2.3 s](compensations/low-back-rounds.jpg)
![Low back arches, 2 s](compensations/low-back-arches.jpg)
![Shoulders rise toward the ears, 1.3 s](compensations/shoulders-rise.jpg)

Degrees are added to A at the named moment. They were tuned by eye so the change reads in a phone-sized still. They are not measured human values.

| Pair | Starting guess | Built | Other joints that moved |
| --- | --- | --- | --- |
| Low back rounds | `lumbar_flexion` +30, pelvic tilt and hip bend -20 | `lumbar_flexion` +55, `pelvis_anterior_tilt` -40, `hip_flexion_L/R` -44 | `thoracic_flexion` +5. `ankle_dorsiflexion_L/R` +4 brings the hips forward with the feet flat. `shoulder_flexion_L/R` +20 keeps the arms hanging. `neck_flexion` -12 limits the head tip |
| Low back arches | `lumbar_flexion` -10, `thoracic_flexion` -10 | `lumbar_flexion` -28, no thoracic change | `pelvis_anterior_tilt` +8 and `hip_flexion_L/R` +8 cancel at the legs. `shoulder_flexion_L/R` -20 keeps the arm direction. `neck_flexion` +15 limits the head tip |
| Shoulders rise | `clavicle_elevation_L/R` +15 to 20 | `clavicle_elevation_L/R` +24 | `shoulder_flexion_L/R` -16 and `shoulder_axial_rotation_L/R` +13 keep the hands at the same height |

The guess of 30° for the first pair left the hips where A has them, because the ankles and knees place the pelvis. It also read as a flatter back at phone size. In the second pair, bending only the low back shows an arch where the earlier even split showed a whole trunk leaning back.

The [tests](../../viewer/test/compensations.test.mjs) check joint limits, contacts through the whole clip, a matching setup and the named change at the moment.

### Pairs 4 to 10

Each review sheet shows the usual form beside B, whole figure and close view, then the text from the viewer, then B alone at 10 frames per second around the named moment. The phone sheets show the same pair at 390 px. Sheets 5 and 10 also keep a small row with the version before the maintainer's changes.

**Pair 4**

![Low back sags, 1.7 s](compensations/04-low-back-sags.jpg)

Verdict: Decided by the maintainer: keep as shown. The dip reads at once and the forearms and toes hold. [Phone sheet](compensations/low-back-sags.jpg).

**Pair 5**

![Low back arches, 2 s](compensations/05-low-back-arches-bridge.jpg)

Verdict: Decided by the maintainer: keep the pose, with a closer side view. Both the opening view and **See the change** now frame the ribs, low back and pelvis. The bend is unchanged, because the low back has only 3° left. [Phone sheet](compensations/low-back-arches-bridge.jpg).

**Pair 6**

![Chest twists open, 1.35 s](compensations/06-chest-twists-open.jpg)

Verdict: Decided by the maintainer: keep as shown. The chest and elbow both show it while the hand and hips stay still. [Phone sheet](compensations/chest-twists-open.jpg).

**Pair 7**

![Body leans to one side, 1.73 s](compensations/07-body-leans.jpg)

Verdict: Decided by the maintainer: keep as shown. The lean is plain and lasts through both steps. [Phone sheet](compensations/body-leans.jpg).

**Pair 8**

![Standing knee drifts inward, 2 s](compensations/08-standing-knee-drifts.jpg)

Verdict: Decided by the maintainer: keep as shown. The clearest of the seven, with the foot and hips exactly where A has them. [Phone sheet](compensations/standing-knee-drifts.jpg).

**Pair 9**

![Free-side hip drops, 2 s](compensations/09-free-side-hip-drops.jpg)

Verdict: Decided by the maintainer: keep as shown. It needed 14° to read, more than the guess, and is clearer in the close view than in the whole figure. [Phone sheet](compensations/free-side-hip-drops.jpg).

**Pair 10**

![Hips shift to one side, 1.85 s](compensations/10-hips-shift.jpg)

Verdict: Decided by the maintainer: keep, with a larger shift. The pelvis now moves 113 mm to the side instead of 74 mm, while the upper chest moves 34 mm and the head 27 mm instead of 74 mm each. The knees stay within 20 mm of the ankles from side to side, and the depth matches. [Phone sheet](compensations/hips-shift.jpg).

| Pair | Starting guess | Built | Other joints that moved | Least room to a limit |
| --- | --- | --- | --- | --- |
| 4. Low back sags | `lumbar_flexion` -15 to -18 | `lumbar_flexion` -18. The pelvis hangs 103 mm lower | `pelvis_anterior_tilt` +2.6, `hip_flexion_L/R` -4.4, `ankle_dorsiflexion_L/R` +7.9, `shoulder_flexion_L/R` -11, `shoulder_external_rotation_L/R` +1, `elbow_flexion_L/R` -4.4, `neck_flexion` +12 | `lumbar_flexion`, 12° |
| 5. Low back arches | `lumbar_flexion` -20 | `lumbar_flexion` -25, `pelvis_anterior_tilt` +19.9, `hip_flexion_L/R` +19.9. The low back rises 32 mm and the hips 6 mm | `knee_flexion_L/R` -0.7, `ankle_dorsiflexion_L/R` -0.7, `neck_flexion` +8.4, `shoulder_flexion_L/R` -5.1 | `lumbar_flexion`, 3° |
| 6. Chest twists open | `thoracic_rotation_left` -20 to -25 | `thoracic_rotation_left` -24. The elbow rises 77 mm | `neck_rotation_left` +20 keeps the face where it was. The pinned left arm bends to stay on the bench | `thoracic_rotation_left`, 15° |
| 7. Body leans to one side | 12 to 15° of lean | `lumbar_lateral_flexion_left` +9 and `thoracic_lateral_flexion_left` +7, held from 1.73 to 4 s | `shoulder_abduction_L` +16 and `_R` -15 keep the arms hanging. `neck_lateral_flexion_left` -8 limits the head tip | `thoracic_lateral_flexion_left`, 18° |
| 8. Standing knee drifts inward | None given | The left knee joint moves 61 mm toward the midline, an 18° turn about the line from hip to ankle | Equal to `hip_abduction_L` -6.7, `hip_external_rotation_L` -13.5, `tibial_external_rotation_L` +18.6, `ankle_inversion_L` +5.8 and under 2° at the hip and ankle in the other plane | `hip_abduction_L`, 15° |
| 9. Free-side hip drops | 8 to 10° | `pelvis_lateral_tilt` -14. The left hip joint sits 57 mm lower | `hip_abduction_R` -14.6 follows from the tilt. `lumbar_lateral_flexion_left` -14 keeps the chest upright. `hip_abduction_L` +4.4 and `hip_external_rotation_L` -13.5 keep the lifted leg hanging | `hip_abduction_R`, 9° |
| 10. Hips shift to one side, a reserve | None given | `hip_external_rotation_L` +18 and `_R` -18 swing the pelvis over the planted feet. It moves 113 mm to the left at the same depth | `lumbar_lateral_flexion_left` -18 and `thoracic_lateral_flexion_left` +15 keep the trunk near the midline and the shoulders within 3° of level. `neck_lateral_flexion_left` +3. The knees turn 11° inward on the left and 15° outward on the right to stay over the feet | `thoracic_lateral_flexion_left`, 10° |

**How contacts are kept.** Two small additions to the overlay did it. A joint change can be a list with one value per source key, for the plank and bridge, where holding a contact is not proportional to the change. The step-down and squat need `kneeIn`, because the live solver always points a planted knee along the foot. It turns the knee about the line from hip to ankle, so the hip and foot cannot move. It exists only in the live viewer, and no motion file or schema uses it.

Largest distance from A at any point in the clip, over 91 samples:

| Pair | Contact | Distance |
| --- | --- | --- |
| 4 | Forearms, hands and toes | 1.6 mm |
| 5 | Heels, toes | 0.3 mm |
| 5 | Base of the neck, head | 1.9 mm. The skin of the upper back sits 2.3 mm higher at the top |
| 6 | Support hand, both feet, pelvis | 0 mm |
| 7 | Both feet, pelvis | 0 mm |
| 8 | Both feet, pelvis | 0 mm |
| 9 | Standing foot | 0 mm |
| 10 | Both feet | 0.1 mm |

### Second batch, pairs 11 to 22

Twelve more pairs, chosen from the [candidates](#candidates-by-movement-family) for changes a person is unlikely to feel and a viewer can see in one still. They add feet, a knee, the head and a standing hip to the first batch, and they cover the squat, hinge, lunge, step-up, press, push-up, bridge, single-leg and carry families. None has been reviewed. Each sheet shows the desktop close-up, then the phone view on opening, then the phone close-up from **See the change**.

**Pair 11.** `kettlebell-goblet-squat`

![Heels lift, 1.65 s](compensations/heels-lift.jpg)

**Pair 12.** `conventional-barbell-deadlift`

![Body leans back at the top, 2.5 s](compensations/body-leans-back-deadlift.jpg)

**Pair 13.** `half-kneeling-single-arm-dumbbell-press`

![Front ribs lift, 2 s](compensations/front-ribs-lift.jpg)

**Pair 14.** `reverse-lunge`

![Front heel lifts, 2.4 s](compensations/front-heel-lifts.jpg)

**Pair 15.** `split-squat`

![Front knee drifts inward, 1.95 s](compensations/front-knee-drifts.jpg)

**Pair 16.** `forward-step-up`

![Chest stays tipped forward, 1.98 s](compensations/chest-stays-tipped.jpg)

**Pair 17.** `standing-hip-abduction-hold`

![Body leans over the standing leg, 2 s](compensations/body-leans-over-standing-leg.jpg)

**Pair 18.** `push-up`

![Head drops toward the floor, 0.85 s](compensations/head-drops.jpg)

**Pair 19.** `bridge-march`

![Lifted-side hip drops, 2 s](compensations/lifted-side-hip-drops.jpg)

**Pair 20.** `dumbbell-front-rack-carry`

![Body leans back, 0.6 s](compensations/body-leans-back-carry.jpg)

**Pair 21.** `single-leg-romanian-deadlift`

![Hips turn open, 3.98 s](compensations/hips-turn-open.jpg)

**Pair 22.** `farmers-walk`

![Shoulders rise toward the ears, 0.6 s](compensations/shoulders-rise-carry.jpg)

Degrees are added to A at the named moment and were tuned by eye, as before. Where a list is given, the entry holds one value per source key and the table shows the largest.

| Pair | Built | Other joints that moved | Least room to a limit |
| --- | --- | --- | --- |
| 11. Heels lift | `foot_roll_L/R` +22, held from 1.65 to 2.3 s. The heels and the whole body ride 42 mm higher | None | `foot_roll_L/R`, 25° |
| 12. Body leans back at the top | `lumbar_flexion` -16, `thoracic_flexion` -4, `pelvis_anterior_tilt` -6 and `hip_flexion_L/R` -6, held from 2.5 to 2.83 s. The upper chest moves 147 mm back | `shoulder_flexion_L/R` up to -7.1 keeps the bar as far forward as A has it, and the hands ride 47 mm higher. `neck_flexion` +16 limits the head tip | `lumbar_flexion`, 14° |
| 13. Front ribs lift | `lumbar_flexion` -26 and `pelvis_anterior_tilt` +12, held from 2 to 4 s. The head moves 103 mm back | `hip_flexion_L` +11.9 and `_R` +12.7, with under 1° at the knees and ankles, keep the knee and both feet down. `shoulder_flexion_R` -14 keeps the arm near vertical. `neck_flexion` +10 limits the head tip | `lumbar_flexion`, 4° |
| 14. Front heel lifts | `foot_roll_L` +22 at 2.4 s. The front heel and the body ride 42 mm higher | `knee_flexion_R` up to -6.2, `ankle_dorsiflexion_R` up to -9.2 and `hip_flexion_R` up to -1.2 keep the rear toes where A has them | `knee_flexion_R`, 3° |
| 15. Front knee drifts inward | `kneeIn` 18° on the left, held from 1.95 to 2.4 s. The knee joint moves 84 mm toward the midline | None. The same turn about the line from hip to ankle as pair 8 | No joint change is named, and the solver reports no clamp |
| 16. Chest stays tipped forward | `pelvis_anterior_tilt` +24 with `hip_flexion_L/R` +24 at the top key, 2 s, so both legs stay where A has them. The upper chest sits 187 mm farther forward | `neck_flexion` -10 keeps the face forward | `hip_flexion_R`, 27° |
| 17. Body leans over the standing leg | `pelvis_lateral_tilt` +12 with `hip_abduction_R` +12, held from 2 to 5 s, so the standing leg stays. `hip_abduction_L` -12 takes the same amount from the lifted hip. The upper chest moves 97 mm toward the standing side | `neck_lateral_flexion_left` +8 limits the head tip. The lifted foot ends 49 mm higher than in A | `hip_abduction_R`, 25° |
| 18. Head drops toward the floor | `neck_flexion` +36 and `head_flexion` +14 on the way down and up, and a quarter of that at the bottom, held from 0.85 to 3.05 s. The head sits 49 mm lower at 0.85 s | None | `neck_flexion`, 12° |
| 19. Lifted-side hip drops | `pelvis_rotation_left` -18, held from 2 to 3 s. The right hip joint sits 67 mm lower | `hip_external_rotation_L` +18.1 and `hip_flexion_L` +2.2 keep the planted leg. `lumbar_rotation_left` +9, `thoracic_rotation_left` +9, `thoracic_flexion` -6, `pelvis_anterior_tilt` +4 and `lumbar_flexion` +2.5 keep the shoulders and head down. Five more joints move under 1° | `pelvis_anterior_tilt`, 9° |
| 20. Body leans back | `lumbar_flexion` -16 and `thoracic_flexion` -4, held from 0.6 to 3.64 s. The upper chest sits 101 mm farther back | `neck_flexion` +8 limits the head tip. The weights travel back with the chest | `lumbar_flexion`, 14° |
| 21. Hips turn open | `pelvis_rotation_left` +22 at the bottom key, 4 s. The hip joint of the lifted leg sits 76 mm higher | `hip_abduction_R` +21, `hip_external_rotation_R` +6.5 and `hip_flexion_R` -0.8 keep the standing leg. `shoulder_abduction_L` -43.4 and `_R` +22.5 keep the hands as high as A has them | `hip_abduction_R`, 26° |
| 22. Shoulders rise toward the ears | `clavicle_elevation_L/R` +22, held from 0.6 to 3.64 s. The shoulders and the weights ride 56 mm higher | None | `clavicle_elevation_L/R`, 10° |

Largest distance from A at any point in the clip, over 91 samples:

| Pair | Contact | Distance |
| --- | --- | --- |
| 11 | Toe joints | 7.6 mm. A lifting heel rolls over the ball of the foot, which carries the toe joints forward. The ball of the foot sits 0.8 mm into the floor |
| 12 | Both feet | 0 mm. The pelvis moves 2.6 mm |
| 13 | Both feet, the knee on the floor | 0.9 mm |
| 14 | Front toe joints | 7.6 mm, as in pair 11 |
| 14 | Rear toes | 2.1 mm |
| 15 | Both feet, pelvis | 0 mm |
| 16 | Both feet | 0 mm |
| 17 | Standing foot | 0 mm |
| 18 | Hands, feet, pelvis | 0 mm. The head stays above the floor through the bottom |
| 19 | Planted heel and toes | 0.5 mm |
| 19 | Shoulders, head | 2.4 mm |
| 20 | Both feet, pelvis | 0 mm |
| 21 | Standing foot | 0 mm |
| 22 | Both feet, pelvis, head | 0 mm |

The tests now also compare the lowest point of the skin in A and B through each clip, for all 22 pairs. A lowered head had passed the floor check while dipping below the floor at the bottom of the push-up, which is why pair 18 uses a smaller drop there.

**What the clips could not show.**

- **Pair 16 has one moment.** The step-up has three keys, so the tip can only be added at the top. The example shows a finish that stays tipped, and it cannot show the chest dropping on the way up.
- **Pair 21 sways between keys.** The clip has three keys. At the named moment the standing leg matches A. On the way down and up, the standing hip strays up to 66 mm to the side and the knee up to 31 mm before returning. Removing that needs keys inside the lowering phase.
- **Pair 13 is the quietest.** The low back has 4° left, so the lift cannot grow.
- **A change at the loop seam cannot be shown.** The overlay is zero at the first and last key. `barbell-romanian-deadlift` stands tall at its seam, so leaning back at the top moved to `conventional-barbell-deadlift`, where the top is mid-clip.

**Proposed and not built.**

| Proposal | Why not |
| --- | --- |
| `band-pull-apart`, shoulders rise toward the ears | The arms start raised, and the clip does not name the collarbone at each key. An added lift would jump at the loop seam. The same holds for every row clip checked, so the pull family has no pair in this batch. The carry in pair 22 shows the same change with the arms down. Separately, the band in this clip passes through the chest at the end of the pull in A |
| `high-plank-shoulder-taps`, hips roll | At 20° it was hard to see in a phone-sized still from any preset view. At 30° the feet slid up to 10 mm between keys, because the clip has no key inside the weight shift |

### Third batch, pairs 23 to 30

Eight more pairs. They add the first pull, rotation and landing examples, a lift where the hips rise first, a lateral squat and a plank that moves. None has been reviewed. Each sheet shows the desktop close-up, then the phone view on opening, then the phone close-up from **See the change**. Each pair was also played at 1x in a headless browser. Its playback sheet shows A beside B about every 0.45 s through one loop.

**Pair 23.** `two-handed-floor-to-waist-kettlebell-lift`

![Hips rise first, 0.88 s](compensations/hips-rise-first.jpg)

[Playback sheet](compensations/hips-rise-first-playback.jpg)

**Pair 24.** `lateral-kickstand-squat`

![Body leans over the bending leg, 1.4 s](compensations/body-leans-over-bending-leg.jpg)

[Playback sheet](compensations/body-leans-over-bending-leg-playback.jpg)

**Pair 25.** `standing-single-arm-anti-rotation-press`

![Hips turn toward the band, 2 s](compensations/hips-turn-toward-band.jpg)

[Playback sheet](compensations/hips-turn-toward-band-playback.jpg)

**Pair 26.** `high-plank-shoulder-taps`

![Hips ride high, 1.5 s](compensations/hips-ride-high.jpg)

[Playback sheet](compensations/hips-ride-high-playback.jpg)

**Pair 27.** `squat-jump-to-stick`

![Knees move inward on landing, 2.6 s](compensations/knees-move-inward-landing.jpg)

[Playback sheet](compensations/knees-move-inward-landing-playback.jpg)

**Pair 28.** `pull-up`

![Shoulders stay near the ears, 1.8 s](compensations/shoulders-stay-near-ears.jpg)

[Playback sheet](compensations/shoulders-stay-near-ears-playback.jpg)

**Pair 29.** `dumbbell-bent-over-row`

![Chest lifts as the weights come up, 1.38 s](compensations/chest-lifts-row.jpg)

[Playback sheet](compensations/chest-lifts-row-playback.jpg)

**Pair 30.** `wall-reach-hip-hinge`

![Knees keep bending, 2.5 s](compensations/knees-keep-bending.jpg)

[Playback sheet](compensations/knees-keep-bending-playback.jpg)

Degrees are added to A at the named moment and were tuned by eye, as before. Where a list is given, the entry holds one value per source key and the table shows the largest.

| Pair | Built | Other joints that moved | Least room to a limit |
| --- | --- | --- | --- |
| 23. Hips rise first | A list over the keys from 0.5 to 2 s: `knee_flexion_L/R` up to -28, `pelvis_anterior_tilt` up to +15.4 and `ankle_dorsiflexion_L/R` up to -13.8. At 0.88 s the hips sit 87 mm higher over the same spot, and the upper chest is at A's height and 65 mm farther forward | `shoulder_flexion_L/R` up to +7.9 and `hip_flexion_L/R` up to +1.8 keep the bell where A has it. The head ends 49 mm lower. Each knee sits 20 mm nearer the midline as the legs straighten | No joint ends nearer a limit than in A |
| 24. Body leans over the bending leg | `lumbar_lateral_flexion_left` -12 and `thoracic_lateral_flexion_left` -12, held from 1.4 to 2 s. The upper chest moves 93 mm toward the bending side and the head 169 mm | `shoulder_abduction_L` -19.9 and `_R` +18.3 with `shoulder_flexion_L` -2.9 and `_R` +9.1 keep both weights hanging under the shoulders. `neck_lateral_flexion_left` +10 limits the head tip | `thoracic_lateral_flexion_left`, 13° |
| 25. Hips turn toward the band | `pelvis_rotation_left` -18, `lumbar_rotation_left` -5 and `thoracic_rotation_left` -8, held from 2 to 4 s. The chest ends 31° from square and the pressing hand 213 mm nearer the anchor | `neck_rotation_left` +24 keeps the face within 7° of forward | `lumbar_rotation_left`, 15° |
| 26. Hips ride high | A list: `hip_flexion_L/R` +24 and `pelvis_anterior_tilt` +15.7 from 1.5 to 4.5 s, and about 60% of that at 0.5 and 5 s. The pelvis sits 131 mm higher | `ankle_dorsiflexion_L/R` -25.3 lets the heels rise 25 mm over toes that stay. `shoulder_flexion_L/R` up to +15.6, `elbow_flexion_L/R` up to +9.1 and under 1° at `shoulder_abduction_L/R` and `hip_abduction_L/R` keep the hands and toes. The head ends 46 mm lower | `pelvis_anterior_tilt`, 22° |
| 27. Knees move inward on landing | `kneeIn` 13° on both sides, held from 2.6 to 4.2 s. Each knee joint moves 52 mm toward the midline, and the knees stay more than 100 mm apart | None. The same turn about the line from hip to ankle as pairs 8 and 15 | No joint change is named, and the solver reports no clamp |
| 28. Shoulders stay near the ears | `clavicle_elevation_L/R` +22, held from 1.8 to 2.5 s. A draws the collarbones from 26° at the hang to -4° at the top. B reaches 18° there, so the whole body hangs 55 mm lower from the same grip | None | `clavicle_elevation_L/R`, 9°, at A's own hang |
| 29. Chest lifts as the weights come up | `pelvis_anterior_tilt` -18 with `hip_flexion_L/R` -18 at 1.38 s, so both legs stay where A has them. The upper chest sits 116 mm higher and 84 mm farther back, and the weights 71 mm higher | `neck_flexion` +8 limits the head tip | No joint ends nearer a limit than in A |
| 30. Knees keep bending | `knee_flexion_L/R` +36 with `hip_flexion_L/R` +18 and `ankle_dorsiflexion_L/R` +18, held from 2.5 to 3.5 s. The knees travel 121 mm forward. The pelvis, trunk and head sink 89 mm together at A's trunk angle and A's distance from the wall | None | `ankle_dorsiflexion_L/R`, 21° |

Largest distance from A at any point in the clip, over 91 samples:

| Pair | Contact | Distance |
| --- | --- | --- |
| 23 | Both feet | 0 mm |
| 23 | Hands on the bell | 1.7 mm at the named moment. 8.8 mm at 1.75 s, between keys, while the bell is in the air |
| 24 | Both feet, pelvis | 0 mm |
| 25 | Both feet | 2.1 mm. The right foot rides that far above the floor and the left 0.6 mm |
| 26 | Toes | 1.2 mm |
| 26 | Hands | 1.8 mm while a hand is down. A tapping hand strays up to 11 mm while it is off the floor |
| 27 | Both feet | 0.4 mm. The pelvis does not move |
| 28 | Both hands on the bar | 0 mm |
| 29 | Both feet | 0 mm. The pelvis moves 7.9 mm |
| 30 | Both feet | 0.3 mm |

Two test allowances are new, and both are in the [tests](../../viewer/test/compensations.test.mjs), not in the viewer. A tapping hand counts as a contact only while it is down. A body that hangs from a bar is checked for staying clear of the floor, in place of the lowest-skin comparison, because in pair 28 the feet hang lower by design.

**What playback showed.** The question for each pair was whether B shows a second change that the label does not name.

| Pair | At 1x | Second change |
| --- | --- | --- |
| 23 | B's hips are higher from about 0.2 to 1.1 s. B matches A from 1.55 s on, through the draw and the whole way down | None seen |
| 24 | The lean grows with the sit, peaks from 1.1 to 2 s and is gone by 2.9 s. The hips and legs match throughout | None seen |
| 25 | B is turned from about 0.6 to 4.5 s, with the feet where A has them | None seen. The hand goes with the turn, which the note says |
| 26 | The hips are high from the first tap to the last. Hands lift and return as in A | None seen. The hips come up in the first half second and settle in the last second of each loop, because the change must be zero at the loop seam |
| 27 | The knees are in on landing and stay in through the stick | Yes, a small one. The knees also come in about a third as far at the bottom of the take-off squat. See below |
| 28 | The head and chest stop lower at the top, and the hang matches at both ends | None seen |
| 29 | The chest is up from about 0.65 to 1.55 s and matches A again by 2.45 s | None seen |
| 30 | The knees bend and the hips sink as the chest lowers, then return by 5 s | None seen. An earlier draft also held the trunk 20° more upright. That was removed |

**What the clips could not show.**

- **Pair 27 starts early.** `kneeIn` takes one number and follows the ramp from the start of the clip to the named moment. At the bottom of the take-off squat, 1.1 s, the ramp is at 0.38, so the knees are already about 20 mm in. A landing-only change needs `kneeIn` to accept one value per key, as joint changes do. That is viewer logic and was out of scope here.
- **Pair 25 is clearest from above.** The turn is about a vertical line, so the front view hides most of it. The three-quarter view is used because no other example opens from above. The close view from **See the change** shows it better than the whole figure.
- **Pair 28 is quiet in the whole figure.** The rig frame fills the phone view. The example opens in its close view for that reason.
- **Pair 26 is a pike, not a sag.** Pair 4 already shows a sag in `forearm-plank`, so this plank shows the opposite change.
- **Pair 30 keeps A's trunk.** The knee and hip numbers carry the change. In a probe, moving the ankle value from 18 to 0 left the feet and the trunk angle where they were and moved the pelvis 6 mm.

**Proposed and not built.**

| Proposal | Why not |
| --- | --- |
| `slow-eccentric-squat`, low back rounds at the bottom | Built and dropped. At `lumbar_flexion` +50, 10° from the limit, with the pelvis tucked 46°, the curve showed in the desktop close-up and stayed quiet at 390 px. The clip has four keys, so the rounding also grew through the whole 4 s descent instead of arriving at the bottom |
| `barbell-romanian-deadlift`, head tips up | Built and dropped. Every hinge clip checked already holds the neck about 20° back at the bottom, so A is not in line to begin with and 25° remain. At `neck_flexion` -22 and `head_flexion` -24 the head moved 24 mm, and the plates drew the eye at phone size |
| `barbell-back-squat` and `barbell-front-squat`, hips rise first | From the side the plates and the rack cover the hips and trunk. The kettlebell lift in pair 23 shows the same change in the open |
| `side-plank`, hips sink | The clip places the pelvis with an offset at each key. The overlay changes joint angles only, so it cannot lower the hips here. It would need a pelvis offset in the overlay |
| `kneeling-forearm-plank`, hips ride high | `floor` contact fixes the pelvis from front to back, so the knees slid 45 mm when the hips rose |
| `incline-push-up`, hips ride high | The per-key solve for hands and toes did not settle, and the hands stayed up to 32 mm off the bench |
| `two-leg-snap-down-to-stick`, knees move inward | `kneeIn` acts on planted feet. This clip uses `floor` contact, so it had no effect. Pair 27 uses `squat-jump-to-stick` |

### Weight drifts to the heels is not kept

![A squat with the centre of mass near the heels, hard to tell from the original](compensations/weight-to-heels-not-kept.jpg)

The prototype added 6° of hip bend and took 6° from the knees at the same depth with the feet flat. Hips and head moved 84 mm back. `massReader` put the centre of mass 77 mm farther back, still over the foot and 21 mm in front of its rear edge. Much more would tip the figure. Even there the two stills look nearly alike on a phone, and the ring on the heel marks a spot that does not move. The hips shifting to one side took its place.

## For the maintainer to decide

1. **Whether pairs 1 to 3 and 11 to 30 stay as built.** Pairs 4 to 10 are decided above.
2. **How large B may be.** Recommended: large enough to see on a phone, with "enlarged" in the caption.
3. **Whether heel weight stays out.** Its prototype was hard to see, so a reserve is built instead. Recommended: leave it out.
4. **Which way the carry leans.** Studies saw both directions. Toward the weight is drafted because the bell stays clearer of the leg.
5. **Marker in both panes or B only.** Recommended: both, so the eye can compare the same spot.
6. **What happens to the existing reach variation.** Recommended: turn it into pair 2 with the new wording.
7. **Whether the pull family keeps two pairs.** Pairs 28 and 29 show different changes on different clips. Recommended: keep both.
8. **Which view opens the rotation pair.** Three-quarter is drafted. From above shows the turn best and would be the only example that opens that way.
9. **Whether `kneeIn` should take one value per key.** It would let pair 27 show the knees on landing only.

## Sources

Sources 1 to 49 were checked on 2026-12-31 and sources 50 to 57 on 2027-01-02. **Read** says what was actually read: an abstract, selected passages of the full text, or the page. Claims above stay within that. Where only an abstract was read, check the paper before using more detail.

### Measured in a study

| # | Reference | Read | Used for |
| --- | --- | --- | --- |
| 1 | McKean MR, Dunn PK, Burkett BJ (2010). The lumbar and sacrum movement pattern during the back squat exercise. *J Strength Cond Res* 24(10):2731-2741. [doi](https://doi.org/10.1519/JSC.0b013e3181e2e166) | Abstract | Low back bends during loaded squats |
| 2 | Aasa U, Bengtsson V, Berglund L, Öhberg F (2022). Variability of lumbar spinal alignment among power- and weightlifters during the deadlift and barbell back squat. *Sports Biomech* 21(6):701-717. [doi](https://doi.org/10.1080/14763141.2019.1675751) | Abstract | All lifters' spines changed shape in both lifts |
| 3 | Bengtsson V, Aasa U, Öhberg F, Berglund L (2022). Thoracolumbar and lumbopelvic spinal alignment during the deadlift exercise. *Int J Sports Phys Ther* 17(6):1063-1074. [doi](https://doi.org/10.26603/001c.37859) | Abstract | Same, in the deadlift |
| 4 | Bengtsson V, Berglund L, Öhberg F, Aasa U (2023). Thoracolumbar and lumbopelvic spinal alignment during the barbell back squat. *Int J Sports Phys Ther* 18(4):820-830. [doi](https://doi.org/10.26603/001c.83942) | Abstract | Same, in the squat |
| 5 | Falk J, Aasa U, Berglund L (2021). How accurate are visual assessments by physical therapists of lumbo-pelvic movements during the squat and deadlift? *Phys Ther Sport* 50:195-200. [doi](https://doi.org/10.1016/j.ptsp.2021.05.011) | Abstract | Small changes are missed by observers |
| 6 | Wilson SE, Granata KP (2003). Reposition sense of lumbar curvature with flexed and asymmetric lifting postures. *Spine* 28(5):513-518. [doi](https://doi.org/10.1097/01.BRS.0000048674.75474.C4) | Abstract | Eleven people reproduced a back shape less accurately when bent forward. The nearest evidence found on not noticing |
| 7 | Flanagan SP, Salem GJ (2007). Bilateral differences in the net joint torques during the squat exercise. *J Strength Cond Res* 21(4):1220-1226. [doi](https://doi.org/10.1519/R-21156.1) | Abstract | Uneven sides are usual in squats |
| 8 | Sato K, Heise GD (2012). Influence of weight distribution asymmetry on the biomechanics of a barbell back squat. *J Strength Cond Res* 26(2):342-349. [doi](https://doi.org/10.1519/JSC.0b013e318220e0a3) | Abstract | Uneven standing carries into the squat |
| 9 | McGough R and others (2012). Improving lower limb weight distribution asymmetry during the squat using Nintendo Wii Balance Boards and real-time feedback. *J Strength Cond Res* 26(1):47-52. [doi](https://doi.org/10.1519/JSC.0b013e318220b515) | Abstract | Healthy untrained adults load unevenly, less so with live feedback |
| 10 | Kitamura T and others (2019). Muscle activity pattern with a shifted center of pressure during the squat exercise. *J Sports Sci Med* 18(2):248-252. [PubMed](https://pubmed.ncbi.nlm.nih.gov/31191094/) | Abstract | Forward pressure shift as a deliberate change |
| 11 | Kwon M, An S, Lee J (2026). Effects of anterior-posterior center of pressure position on knee and hip joint biomechanics during the conventional deadlift. *BMC Sports Sci Med Rehabil* 18(1):695. [doi](https://doi.org/10.1186/s13102-026-02119-4) | Abstract | Pressure can move without a clear pose change |
| 12 | Zhang XA, Ye M, Wang CT (2010). Effect of unilateral load carriage on postures and gait symmetry in ground reaction force during walking. *Comput Methods Biomech Biomed Engin* 13(3):339-344. [doi](https://doi.org/10.1080/10255840903213445) | Abstract | Trunk bends toward or away from a hand weight |
| 13 | Pascoe DD and others (1997). Influence of carrying book bags on gait cycle and posture of youths. *Ergonomics* 40(6):631-641. [doi](https://doi.org/10.1080/001401397187928) | Abstract | One-strap bags raise the shoulder and bend the trunk sideways |
| 14 | Swinnen E and others (2013). Walking more slowly than with normal velocity. *Clin Biomech* 28(7):800-806. [doi](https://doi.org/10.1016/j.clinbiomech.2013.06.013) | Abstract | Trunk and pelvis sway is part of healthy walking |
| 15 | Farrokhi S and others (2008). Trunk position influences the kinematics, kinetics, and muscle activity of the lead lower extremity during the forward lunge exercise. *J Orthop Sports Phys Ther* 38(7):403-409. [doi](https://doi.org/10.2519/jospt.2008.2634) | Abstract | Forward lean as a lunge variation |
| 16 | Takacs J, Hunt MA (2012). The effect of contralateral pelvic drop and trunk lean on frontal plane knee biomechanics during single limb standing. *J Biomech* 45(16):2791-2796. [doi](https://doi.org/10.1016/j.jbiomech.2012.08.041) | Abstract | Healthy people can produce the drop and lean on request |
| 17 | McCarney L and others (2020). Determining Trendelenburg test validity and reliability using 3-dimensional motion analysis and muscle dynamometry. *Chiropr Man Therap* 28(1):53. [doi](https://doi.org/10.1186/s12998-020-00344-3) | Abstract | Hip drop did not track strength in healthy adults |
| 18 | Edmondston SJ and others (2012). Clinical and radiological investigation of thoracic spine extension motion during bilateral arm elevation. *J Orthop Sports Phys Ther* 42(10):861-869. [doi](https://doi.org/10.2519/jospt.2012.4164) | Abstract | The upper back normally straightens when arms rise |
| 19 | Rören A and others (2024). Arm elevation involves changes in the whole spine. *BMC Musculoskelet Disord* 25(1):993. [doi](https://doi.org/10.1186/s12891-024-08093-7) | Abstract | Whole spine moves in a one-arm raise |
| 20 | McClure P and others (2009). A clinical method for identifying scapular dyskinesis, part 1: reliability. *J Athl Train* 44(2):160-164. [doi](https://doi.org/10.4085/1062-6050-44.2.160) | Abstract | Trained raters reach moderate agreement |
| 21 | Ressman J, Grooten WJA, Rasmussen-Barr E (2021). Visual assessment of movement quality: a multi-segmental single leg squat test. *BMC Sports Sci Med Rehabil* 13(1):66. [doi](https://doi.org/10.1186/s13102-021-00289-x) | Full text, criteria and agreement | Scored knee, pelvis and trunk deviations |
| 22 | Dinunzio C and others (2019). Alterations in kinematics and muscle activation patterns with the addition of a kipping action during a pull-up activity. *Sports Biomech* 18(6):622-635. [doi](https://doi.org/10.1080/14763141.2018.1452971) | Abstract | Swinging as a variation |
| 23 | Fenwick CM, Brown SH, McGill SM (2009). Comparison of different rowing exercises. *J Strength Cond Res* 23(2):350-358. [doi](https://doi.org/10.1519/JSC.0b013e3181942019) | Abstract | One-arm cable row demands twist control |
| 24 | Jang TJ, Jeon IC (2024). Effects of pelvic tilt control using visual biofeedback during three different bridge exercises. *Physiother Theory Pract* 40(12):2795-2804. [doi](https://doi.org/10.1080/09593985.2023.2297001) | Abstract | Pelvic tilt in a bridge can be varied on purpose |
| 25 | Worst H, Henderson N (2026). Establishing normative values and clinician assessment accuracy for the single leg bridge endurance test. *Int J Sports Phys Ther* 21(1):34-40. [doi](https://doi.org/10.26603/001c.154592) | Full text, method | Level pelvis used as a form criterion |
| 50 | Hales ME, Johnson BF, Johnson JT (2009). Kinematic analysis of the powerlifting style squat and the conventional deadlift during competition. *J Strength Cond Res* 23(9):2574-2580. [doi](https://doi.org/10.1519/JSC.0b013e3181bc1d2a) | Abstract | In 25 competition lifters the squat looked simultaneous and the deadlift sequential. It does not measure hips rising first as a habit |
| 51 | McGill SM, Karpowicz A, Fenwick CM, Brown SH (2009). Exercises for the torso performed in a standing posture: spine and hip motion and motor patterns and spine load. *J Strength Cond Res* 23(2):455-464. [doi](https://doi.org/10.1519/JSC.0b013e3181a0227e) | Abstract | Standing cable pushes and walkouts measured in eight men as tasks for the whole trunk. It gives no rate for turning |
| 52 | Padua DA and others (2009). The Landing Error Scoring System (LESS) is a valid and reliable clinical assessment tool of jump-landing biomechanics. *Am J Sports Med* 37(10):1996-2002. [doi](https://doi.org/10.1177/0363546509343200) | Abstract | Landings scored from front and side video in 2,691 people, with good to excellent rater agreement. The abstract does not list the scored items |

### Reviews

| # | Reference | Read | Used for |
| --- | --- | --- | --- |
| 26 | Saraceni N and others (2020). To flex or not to flex? *J Orthop Sports Phys Ther* 50(3):121-130. [doi](https://doi.org/10.2519/jospt.2020.9218) | Abstract | No link found between low back bend in lifting and back pain. Evidence rated low quality |
| 27 | Salamh PA and others (2023). Is it time to normalize scapular dyskinesis? *Int J Sports Phys Ther* 18(3):558-576. [doi](https://doi.org/10.26603/001c.74388) | Abstract | Found in 48% of people without symptoms |
| 28 | Gomes DA and others (2023). Are visual assessments of the single-leg squat valid to be used in clinical practice? *Phys Ther Sport* 63:118-125. [doi](https://doi.org/10.1016/j.ptsp.2023.07.009) | Abstract | Advises caution with visual scores |
| 29 | Hickey D and others (2018). Scapular dyskinesis and future shoulder pain in asymptomatic athletes: systematic review and meta-analysis. *Br J Sports Med* 52(2):102-110. [doi](https://doi.org/10.1136/bjsports-2017-097559) | Abstract | The opposing reading to [27] |

### Expert consensus and textbook

| # | Reference | Read | Used for |
| --- | --- | --- | --- |
| 30 | Myer GD and others (2014). The back squat: a proposed assessment of functional deficits and technical factors that limit performance. *Strength Cond J* 36(6):4-27. [doi](https://doi.org/10.1519/SSC.0000000000000103) | Full text, criteria | Scored squat positions. Expert proposal, not a measured rate |
| 31 | NSCA. *Exercise Technique Manual for Resistance Training*, 3rd ed., Human Kinetics. Step-up excerpt, [Coaches Association of Ontario](https://www.coachesontario.ca/articles/resistance-training-step-up) | Excerpt | Upright trunk, no push from the back foot |

### Guidance from coaching and clinical bodies

These are instructions written by professional bodies. They show what coaches look for. They are not evidence of how often it happens or whether it matters.

| # | Page | Used for |
| --- | --- | --- |
| 32 | AAOS OrthoInfo, [Spine Conditioning Program](https://www.orthoinfo.org/en/recovery/spine-conditioning-program/) | Plank pelvis, flat back in bird dog |
| 33 | AAOS OrthoInfo, [Rotator Cuff and Shoulder Conditioning Program](https://www.orthoinfo.org/en/recovery/rotator-cuff-and-shoulder-conditioning-program/) | No shrugging during blade squeezes |
| 34 | ACE, [Bodyweight Squat](https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/) | Heels, back shape, weight to the heels |
| 35 | ACE, [Deadlift](https://www.acefitness.org/resources/everyone/exercise-library/6/deadlift/) | Flat back |
| 36 | ACE, [Forward Lunge](https://www.acefitness.org/resources/everyone/exercise-library/94/forward-lunge/) | Firm front foot, no sideways sway |
| 37 | ACE, [Step-Up](https://www.acefitness.org/resources/everyone/exercise-library/28/step-up/) | Knee line, trunk, push from the back leg |
| 38 | ACE, [Lateral Raise](https://www.acefitness.org/resources/everyone/exercise-library/26/lateral-raise/) | Shoulders down, no low back arch |
| 39 | ACE, [Front Plank](https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/) | No sag, no hip hike |
| 40 | ACE, [Push-Up](https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/) | No sag, no hip hike, head in line |
| 41 | ACE, [Glute Bridge](https://www.acefitness.org/resources/everyone/exercise-library/49/glute-bridge/) | Lifting too high arches the low back |
| 42 | ACE, [Bird Dog](https://www.acefitness.org/resources/everyone/exercise-library/14/bird-dog/) | Level hips, low back may sag |
| 43 | ACE, [Chin-Ups](https://www.acefitness.org/resources/everyone/exercise-library/190/chin-ups/) | No swinging |
| 44 | ACE, [Seated Overhead Press](https://www.acefitness.org/resources/everyone/exercise-library/45/seated-overhead-press/) | No low back arch |
| 45 | NASM, [Overhead Squat Assessment](https://www.nasm.org/resource-center/blog/training/how-to-perform-an-overhead-squat-assessment-osa) | List of visible squat changes |
| 46 | NASM, [Biomechanics of the Squat](https://www.nasm.org/resource-center/blog/training/biomechanics-of-the-squat) | Heels rising, pelvis tucking |
| 47 | NASM, [Floor Bridge](https://www.nasm.org/resource-center/exercise-library/floor-bridge) | Arching or sagging |
| 48 | NASM, [Pull-Up](https://www.nasm.org/resource-center/exercise-library/pull-up) | No kipping |
| 49 | World Rugby, [Scoring the Screen](https://passport.world.rugby/conditioning-for-rugby/introduction-to-conditioning-youth/functional-screening/test-implementation/scoring-the-screen/) | Heels and trunk in an overhead squat |
| 53 | ACE, [Side Lunge](https://www.acefitness.org/resources/everyone/exercise-library/50/side-lunge/) | Hips back, weight over the stepping foot, knee over the foot. No trunk cue |
| 54 | ACE, [Bent-Over Row](https://www.acefitness.org/resources/everyone/exercise-library/12/bent-over-row/) | Forward bend from the hips with a flat back held through the pull |
| 55 | ACE, [Standing Anti-Rotation Press](https://www.acefitness.org/resources/everyone/exercise-library/332/standing-anti-rotation-press/) | Cable parallel with the chest, back tall while pressing |
| 56 | ACE, [The Buzz About Anti-rotation Core Training](https://www.acefitness.org/continuing-education/certified/special-dec-2018-issue/7142/the-buzz-about-anti-rotation-core-training/) | Hips and shoulders stay parallel, no turn toward the anchor, and turning drills keep their place |
| 57 | NASM, [Best Abs Exercises](https://www.nasm.org/resource-center/blog/training/best-abs-exercises) | Ribs over pelvis, no turn toward the resistance |

Several NASM and ACE pages also explain *why* a change happens by naming tight or weak muscles. Those explanations are not used here.

### What is missing

- No study was found that compared what people thought they were doing with what they did in these exercises.
- No source was found that gives a reliable rate for most of these changes in ordinary exercisers.
- The single-arm row twist, loaded lean-back, knees bending in a hinge, and knees drifting apart in a bridge rest on coaching lore. So do hips rising first, a sideways lean in a lateral squat and the chest lifting in a bent-over row.
- No study was found that measured how often the hips turn in an anti-rotation press. The family rests on coaching guidance.
- NSCA website articles, Mayo Clinic, ExRx and StatPearls pages could not be opened, so they are not cited. Only one textbook excerpt was available to read.
