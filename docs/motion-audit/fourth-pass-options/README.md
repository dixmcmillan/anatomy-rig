# Fourth pass: three picks about where the body rests

**All three picks are made and applied.** The Bulgarian split squat is [in the shipped clips](../equipment-balance/picks/README.md). The long sitting hands and the shin rotation hand are in [the applied picks](../pose-picks/README.md). Each section shows the clip as it was beside two options, because the fix changes stance or where a limb rests, and that is a coaching choice.

These came out of rebuilding the [library audit](../library-coverage.md) findings against today's 652 clips. The mechanical faults from the same pass (kneeling feet that stopped short of the floor, feet and hands that slid before lifting) are fixed in their own pull requests.

The five new candidate files are in [`candidates/`](candidates/). They are tagged `prototype`, are not in `motions/`, and are not built or shipped. Each is the shipped clip with only the listed angles changed. Phases, cues, times and muscle highlights are the same. Sizes are in mm, read at every key, frame and half frame. Left and right are the figure's.

| Clip | What is wrong now | A | B |
| --- | --- | --- | --- |
| [`bulgarian-split-squat`](#bulgarian-split-squat) and its two dumbbell siblings | At the top the weight is 66 beside the front foot | Already offered elsewhere: front foot moves 85 in | New: feet stay, hips move 65 over the front foot |
| [`long-sitting-block-hover`](#long-sitting-block-hover) | Both hands hang 56 to 59 above the floor | Fingertips on the floor beside the hips | Hands on the thighs |
| [`tibial-external-rotation-pails-rails`](#tibial-external-rotation-pails-rails) and `tibial-internal-rotation-pails-rails` | The free left hand hangs 35 above the floor | Fingertips on the floor | Hand on the left thigh |

## bulgarian-split-squat

**Picked: the new option, feet stay and hips over.** It is [applied to all three clips](../equipment-balance/picks/README.md#bulgarian-split-squat-and-its-two-dumbbell-clips). The rest of this section is the record of the choice.

This pick is already open as [pick 2 of the balance scan with equipment](../equipment-balance/fixes/README.md#pick-2-bulgarian-split-squat), which offers one option. This section adds a second, so there is a real choice. At the top of the rep nearly all the weight is on the front leg, but the hips stand midway between the feet and the front foot is 57 outside its own hip joint. The estimated centre of mass is 66 to the inside of the front foot. At the bottom it is fine, because the rear foot carries more.

![Current clip, the option already offered and the new one, at the top and the bottom](bulgarian-split-squat.jpg)

| | Current | Already offered: front foot in | New: feet stay, hips over |
| --- | ---: | ---: | ---: |
| Most off balance (library scan) | 66 | **0** | **0** |
| Front ankle outside its hip joint at the top | 57 | -28 | -8 |
| Front foot moved in, measured on the floor | 0 | 85 | 0 |
| Hips moved toward the front foot, measured on the floor | 0 | 0 | 65 |
| Width between the ankles | 287 | 202 | 287 |
| Hips sway sideways, top to bottom | 33 toward the front foot | 17 away from it | 5 |
| Front hip angle | 4° out | 2° in | 0.6° in |
| Hip height, top and bottom | 919, 539 | 920, 539 | 921, 539 |
| Rear foot on the bench | same | same | same |

- **Already offered** ([`bulgarian-split-squat-hips-over-front-foot.json`](../equipment-balance/candidates/bulgarian-split-squat-hips-over-front-foot.json)): the hips and the bench stay where they are and the front foot comes 85 in, so the stance is narrower. Its own write-up describes the same pose as the hips moving toward the foot.
- **New** ([`bulgarian-split-squat-hips-over-foot.json`](candidates/bulgarian-split-squat-hips-over-foot.json)): both feet stay where they are and the body stands 65 further over the front leg. The stance keeps its width, and the rear leg angles out 65 more to reach the same spot on the bench.
- Depth, trunk angle, timing and the arms are the same in all three.
- **If either is picked**, the same change goes into `bulgarian-split-squat-one-dumbbell` and `bulgarian-split-squat-two-dumbbells`, which a test holds to the same squat within 1. Both were reviewed on 2027-01-01 with the current stance, so "leave it" is a fair answer. It looks steady in playback.

## long-sitting-block-hover

**Picked: A, fingertips on the floor.** It is [applied](../pose-picks/README.md#long-sitting-block-hover). The rest of this section is the record of the choice.

The figure sits tall with both legs straight and carries the right leg over a low block. Both arms reach back and out with the hands in the air, 56 to 59 above the floor, for the whole clip. The text does not say where the hands go.

![Current clip and two options at four moments](long-sitting-block-hover.jpg)

| | Current | A. Fingertips on the floor | B. Hands on the thighs |
| --- | ---: | ---: | ---: |
| Lowest skin of each hand above the floor | 56 to 59 | **-2 to 1** | on the thighs |
| Upper arm | 27° back, 20° out | 13° back, 13° out | 12° forward, 8° out |
| Elbow bend | 8° | 2° | about 40° |
| Trunk, seat, legs | same | same | same |

- **A** lets the arms hang and touches the fingertips down beside the hips, the way a coach would say "fingertips down for balance". The hands move 2 as the seat settles.
- **B** rests a palm on each thigh above the knee. The right hand rides up and down with the moving leg.
- B is a first placement. Its fingers were not checked for sinking into the thigh.
- Either one needs a line in the setup text, for example "Rest your fingertips on the floor beside your hips."

Candidates: [`long-sitting-block-hover-fingertips-down.json`](candidates/long-sitting-block-hover-fingertips-down.json), [`long-sitting-block-hover-hands-on-thighs.json`](candidates/long-sitting-block-hover-hands-on-thighs.json).

## tibial-external-rotation-pails-rails

**Picked: B, hand on the left thigh.** It is [applied to both clips](../pose-picks/README.md#tibial-external-rotation-pails-rails-and-tibial-internal-rotation-pails-rails), with the arm fitted again because the candidate's fingers sank into the thigh. The rest of this section is the record of the choice.

The right hand guides the right shin. The left arm has no job, and its hand stops 35 above the floor beside the left thigh. `tibial-internal-rotation-pails-rails` holds the same pose with the same gap, so one pick covers both.

![Current clip and two options from three views](tibial-external-rotation-pails-rails.jpg)

| | Current | A. Fingertips on the floor | B. Hand on the left thigh |
| --- | ---: | ---: | ---: |
| Lowest skin of the left hand above the floor | 35 | **-1** | on the thigh, 69 |
| Left upper arm out to the side | 24° | 23° | 14° |
| Left elbow bend | 44° | 22° | about 30° |
| Right hand, trunk, seat, legs | same | same | same |

- **A** straightens the elbow until the fingertips touch down where the hand already hangs.
- **B** rests the palm on the left thigh above the knee.
- B is a first placement. Its fingers were not checked for sinking into the thigh.

Candidates: [`tibial-external-rotation-pails-rails-fingertips-down.json`](candidates/tibial-external-rotation-pails-rails-fingertips-down.json), [`tibial-external-rotation-pails-rails-hand-on-thigh.json`](candidates/tibial-external-rotation-pails-rails-hand-on-thigh.json).

## Checks on the candidates

All five pass the motion schema check (`python3 scripts/validate.py --stdin < file`). Compiled on their own, the library scan (`scripts/audit/drift.mjs`) reports nothing for the split squat and long-sitting candidates. For the two shin rotation candidates it reports only the 10.8 heel roll that the shipped clip has and the second pass judged harmless.

These are stills and measurements. Playback was not watched in real time.

## Seen and not drawn up

- **`seated-shoulder-extension-pails-rails`.** The figure sits cross-legged with its hands on a low bench behind. Both crossed feet stay 36 (right) and 48 (left) above the floor. Resting them means re-posing both legs, which was not tried.
- **Five supine clips** hold the heel of the long leg 9 to 10 above the floor: `bent-knee-curl-up`, `supine-quad-set`, `supine-heel-slide`, `short-arc-knee-extension` and `supine-straight-knee-hip-flexion-pails-rails`. It is hard to see in a still. [Since fixed.](../fifth-pass/README.md#lying-on-the-back-not-on-the-head)
