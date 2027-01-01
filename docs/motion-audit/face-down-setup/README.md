# Face-down setup

Fourteen face-down clips held the hips and legs off the floor. They now share one start position. It should look like a person a coach has just positioned. Clean contact numbers come second.

**Before and after, by group:** [arms and blocks](arms-and-blocks.jpg) · [weighted hover and swimmers](hover-and-swimmers.jpg) · [Y, T, W and I raises](raises.jpg) · [trunk, neck and leg](trunk-neck-leg.jpg)

[![The four raises before and after](raises.jpg)](raises.jpg)

## The setup

The maintainer picked **option B with the tops of the feet down** from the [options below](#the-options-considered).

- **Head** on a folded towel, 30 mm thick, with the neck within 2° of neutral. The nose clears the floor by about 23 mm.
- **Hips, thighs and the tops of the feet** on the floor. The pelvis tips 4°, the hips bend 4° and the knees 9°.
- **Towel** authored as a `yoga_block` named `head_towel` with `"look": "towel"`, so the viewer [draws it as cloth](#the-drawn-towel). It is in the setup text but not in `equipment`, like the [side-lying head support](../side-lying-floor.md).

Phases, cues and timing are the same.

## Result

Height of the lowest skin in mm, before to after, as the range over every half frame. The front of the hips counts as pelvis. Nothing goes below the floor.

| Clip | Pelvis | Thighs | Feet | What else was refitted |
| --- | --- | --- | --- | --- |
| `prone-abduction-hover` | 23.8 to **3.9** | 44.0 to **0** | 100.9 to **4.0** | Nothing |
| `prone-triceps-pulse-extension` | 23.8 to **3.9** | 44.0 to **0** | 100.9 to **4.0** | Nothing |
| `prone-block-swimmer` | 23.8 to **3.9** | 44.0 to **0** | 100.9 to **4.0** | Right arm 1.3 to 2.8° lower, so the hand clears the blocks by 21.5 and 17.0 (20.8 and 17.9 before). The resting left hand comes down from 30 to 4.5 |
| `prone-shoulder-abduction-pails` | 23.8 to **3.9** | 44.0 to **0** | 100.9 to **4.0** | Right arm 2° lower and the pad 72 mm high instead of 65, for the same contact. The free left arm rests on the floor instead of hanging 168 up |
| `weighted-prone-shoulder-hover` | 29.6 to **3.9** | 49.7 to **0** | 106.6 to **4.0** | Both arms about 2° lower, neck −4.25 to −1.5°. Both block contacts stay within 1 mm of before |
| `prone-shoulder-er-lift-off` | 17.8 to **4.1** | 25.3 to **0** | 15.1 to **5.0** | Arms 2° lower and turned 2.4° toward the floor, so the hands start 2.4 up (2.0 before). Block 131 mm high instead of 119. The 32° turn is the same |
| `prone-bilateral-swimmer` | 17.8 to **4.1** | 25.3 to **0** | 15.1 to **5.0** | Arms 2° lower, and 3.2° at the overhead end, where the hands start 20.1 up (17.7 before) |
| `prone-y-raise` | 17.9 to **3.9** | 31.2 to **0** | 0 to **4.0** | Arms 3.6° lower. Hands 4.5 to 171.6, as before |
| `prone-t-raise` | 17.9 to **3.9** | 31.2 to **0** | 0 to **4.0** | Arms 2° lower. Hands travel the same 67, about 13 higher |
| `prone-w-raise` | 17.9 to **3.9** | 31.2 to **0** | 0 to **4.0** | As the T. Hands travel the same 29 |
| `prone-i-raise` | 17.9 to **3.9** | 31.2 to **0** | 0 to **4.0** | Arms 0.6° lower. Hands 3.9 to 163.6, as before |
| `prone-chest-lift` | 16.8–17.9 to **3.3–3.9** | 31.2 to **0** | 0 to **4.0** | Head angle at the top |
| `prone-neck-extension-to-neutral` | 17.9 to **3.9** | 31.2 to **0** | 0 to **4.0** | Start and end of the neck lift |
| `prone-femoral-nerve-glide` | 17.7–17.9 to **3.9–4.9** | 31.1–31.2 to **0–1.0** | 0–0.4 to **4.0–5.0** | Head, and the knee at the top |

The chest now tips up 2° with the pelvis. Taking 2° off shoulder flexion gives an arm exactly its old angle to the floor. Five clips keep their old arm angles to the trunk instead: the abduction hover, the triceps pulse, the chest lift, the neck extension and the nerve glide.

The foot row for the nerve glide is the left foot, and the right one before it lifts.

## The drawn towel

Every clip with a towel first drew it as a plain 30 mm block. Three looks of the same size were compared on `prone-i-raise`.

[![The block and three towel looks, from the side, from both corners and at normal distance](../../research/apparatus-next/towel-looks.jpg)](../../research/apparatus-next/towel-looks.jpg)

| | A. Flat, three layers | **B. Soft, folded twice** | C. Rolled edge |
| --- | --- | --- | --- |
| Forehead to towel, straight down | −1.0 mm | **−2.1 mm, as the block** | −2.1 mm, as the block |
| At normal distance | Two stacked boards | **One folded towel** | A folded towel |
| Against | A thick fold sits under the brow and moves the contact by 1.1 mm | Nothing found | A roll looks like a neck support, and it is a second shape to explain |

**Applied: B.** The thick fold faces away from the body, where the camera usually is, and the thin edges sit under the brow. The top is flat where the forehead rests and dips up to 2 mm toward the two ends.

[![All 13 clips before and after](../../research/apparatus-next/towel-before-after.jpg)](../../research/apparatus-next/towel-before-after.jpg)

Distance from the head to the drawn part in mm, at every key, frame and half frame. Negative is inside. The clip files are byte for byte the same as before.

| Clip | Samples | Block, head resting | Towel, head resting | Largest change, any time |
| --- | ---: | ---: | ---: | ---: |
| `prone-abduction-hover` | 229 | −2.1 | −2.1 | 0.0 |
| `prone-bilateral-swimmer` | 769 | −1.8 | −1.8 | 0.0 |
| `prone-block-swimmer` | 415 | −2.1 | −2.1 | 0.0 |
| `prone-chest-lift` | 289 | −2.1 to 0.7 | −2.1 to 0.7 | 0.4 |
| `prone-femoral-nerve-glide` | 193 | −2.1 to −1.1 | −2.1 to −1.1 | 0.0 |
| `prone-i-raise` | 289 | −2.1 | −2.1 | 0.0 |
| `prone-press-up` | 253 | −2.2 to −0.1 | −2.2 to −0.1 | 0.4 |
| `prone-shoulder-abduction-pails` | 349 | −2.1 | −2.1 | 0.0 |
| `prone-shoulder-er-lift-off` | 241 | −1.8 | −1.8 | 0.0 |
| `prone-t-raise` | 289 | −2.1 | −2.1 | 0.0 |
| `prone-triceps-pulse-extension` | 253 | −2.1 | −2.1 | 0.0 |
| `prone-w-raise` | 289 | −2.1 | −2.1 | 0.0 |
| `prone-y-raise` | 289 | −2.1 | −2.1 | 0.0 |

In the chest lift and the press-up the head leaves the towel. The 0.4 mm change is there, while the head is in the air, and comes from the softer edge. `node docs/motion-audit/face-down-setup/towel-contact.mjs` repeats the table.

Packages up to 0.8.0 ignore the new field and keep drawing the block. The towel needs a newer viewer package.

## Special cases

- **Neck extension to neutral** has no towel. The neck lift is the exercise, so it starts with the forehead on the floor and the neck bent 17°, and ends at neutral (−1°). The forehead rises from 0.7 to 30.8 mm. It used to start near neutral and end 13° past it, which did not match the name.
- **Femoral nerve glide** uses the towel, face down. Its text never asks for a turned head, and the old head was turned 54° with nothing under it. The knee bends to 89° instead of 84°, which points the shin the same way now that the thigh slopes down.
- **Weighted hover** keeps the forehead on the hand, as its text says. Palm and forehead meet within 0.1 mm.
- **Chest lift** leaves the towel and returns to it. At the top the neck and head bend 9° so the gaze stays down. The chest rises about as far as before.

## Still visible

- The kneecaps stay about 25 mm up. The skin does not squash, so the thigh touches first.
- The arms in the T and W raises start above the floor, as they did before: hands about 74 and 141 mm up. Their cues start from a lifted arm, so this was left alone.
- `drift.mjs` still lists three clips, all on purpose: the lifted ribs in the chest lift, the lifted head in the neck extension, and the head resting on a hand in the weighted hover.

## Why they floated

- **The trunk is held exactly level.** All 14 set `pelvis_anterior_tilt` to 90 with a straight spine. The chest is deeper than the hips, so a level trunk rests on the chest and leaves the front of the hips 18 to 30 mm up.
- **The thighs are level too.** Hip flexion is 0 to 5°. A thigh narrows toward the knee, so the front of the thigh is 25 to 50 mm up and the kneecap 64 to 109 mm.
- **The compiler hid it.** It puts the lowest skin of the whole body on the floor. One point is enough.

| Clips | Start pose | Lowest point |
| --- | --- | --- |
| `prone-abduction-hover`, `prone-triceps-pulse-extension`, `prone-block-swimmer`, `prone-shoulder-abduction-pails` | Neck 4, hip 0, knee 5 | **Tip of the nose.** Feet 101 mm up |
| `weighted-prone-shoulder-hover` | The same legs, neck −4.25 | The hand under the forehead. Feet 107 mm up |
| `prone-shoulder-er-lift-off`, `prone-bilateral-swimmer` | Neck −6, hip 5, knee 4 | Chest. Feet 15 mm up |
| The Y, T, W and I raises, `prone-chest-lift`, `prone-neck-extension-to-neutral`, `prone-femoral-nerve-glide` | Hip 3, knee 1 | Chest and toes. The head hangs 2 to 13 mm up |

No face goes below the floor. In the first group the nose carries the head, which is the pressed face a coach would correct.

`prone-press-up` and `prone-arch-hold` start with the hips 0 to 2 mm up. They tip the pelvis or arch the low back slightly, which is the same correction used here.

## The options considered

Measured on prototypes of two clips, since removed. The rest of this section is as it was when the pick was made.

[![Earlier pose and options A, B and C for both clips](face-down-setup.jpg)](face-down-setup.jpg)

All three share one body position. The pelvis tips 4° so the chest, belly, hips and thighs lie along the floor. The hips bend 4° and the knees 9° so the tops of the toes reach it. Only the head differs.

| | A. Forehead on the floor | B. Forehead on a folded towel | C. Head turned |
| --- | --- | --- | --- |
| Neck and head, flexion | 17° | **−1°** | 23° |
| Neck and head, turn | 0 | 0 | 64° |
| Nose above the floor | 5.3 mm | **22.6 mm** | 25.1 mm |
| For | Nothing to fetch | Neck neutral, room to breathe | Nothing to fetch, face clear |
| Against | Chin tucked and little room for the nose | A prop in every clip | Neck bent and turned under a two-arm lift, and uneven |

The towel is the `yoga_block` prop at 30 mm, as the [side-lying setup](../side-lying-floor.md) already does for a pillow. It would not be listed as equipment.

**Feet are a separate choice.** Tops down is drawn in A, B and C. Toes tucked also fits any of them, but bends the knees to 24° and lifts the shins.

**Recommended: B, with the tops of the feet down.** It is the only one with a neutral neck and a free nose. A is the choice if no prop should appear.

### Option measurements

Height of the lowest skin in mm, over every half frame. The readings match in both clips and do not change during the movement. Regions are split by standing height, so the front of the hips counts as pelvis.

| | Hover before | Y raise before | A | B | C | A, toes tucked |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chest | 6.1 | 0.1 | 7.0 | 7.0 | 7.0 | 7.0 |
| Belly | 17.7 | 11.7 | 3.4 | 3.4 | 3.4 | 3.4 |
| Pelvis | 23.8 | 17.9 | **3.9** | **3.9** | **3.9** | **3.9** |
| Thighs | 44.0 | 31.2 | **0.0** | **0.0** | **0.0** | **0.0** |
| Kneecaps | 103.7 | 78.2 | 24.7 | 24.7 | 24.7 | 22.1 |
| Feet | 100.9 | 0.0 | 4.0 | 4.0 | 4.0 | 0.0 |
| Forehead | 2.6 | 24.1 | 0.7 | 30.8 | 6.6 | 0.7 |
| Nose | 0.0 | 12.8 | 5.3 | 22.6 | 25.1 | 5.3 |
| Lowest skin of the head | 0.0 | 12.8 | 0.7 | on the towel, 2.1 deep | 2.1 | 0.7 |
| Neck and head flexion | 4° | −6° | 17° | −1° | 23°, turned 64° | 17° |
| Lumbar | 0° | 0° | 0° | 0° | 0° | 0° |
| Thoracic flexion | 0° | 0° | 2° | 2° | 2° | 2° |
| `drift.mjs` rest | pelvis 40.7 | pelvis 33.7, head 12.8 | none | none | none | none |
| `drift.mjs` balance | 238.3 | none | none | none | none | none |

- Nothing goes below the floor. `scan.mjs` raises nothing.
- `gap` never applies, because none of these clips names a floor contact.
- The kneecaps stay about 25 mm up because the skin does not squash. The thigh touches first.
- The arm angles are unchanged in the hover. The hands go from 140–205 to 143–199 mm.
- In the Y raise both arms start 3.6° lower, because the chest now tips up slightly. The hands go from 4.4–172.3 to 4.5–171.6 mm.

## Reproduce

```sh
make build viewer-lib
node --test scripts/audit/face-down-floor.test.mjs
node docs/motion-audit/face-down-setup/measure.mjs prone-y-raise prone-chest-lift
```

The [floor test](../../../scripts/audit/face-down-floor.test.mjs) reads each part by itself at every half frame, because the compiler puts the lowest skin of the whole body on the floor and the nose alone can hide floating hips. All 28 of its cases fail on the old clips.

The [sheet script](sheets.mjs) needs both builds in one `dist/`, with each old clip copied in as `old-<id>` in the files and the manifest.

These numbers cover the Original figure only. The looks were judged from stills.
