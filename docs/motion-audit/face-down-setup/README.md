# Face-down setup options

Fourteen face-down clips hold the hips and legs off the floor. These are three ways to lie down for them, tried on two clips. **Nothing in `motions/` has changed.** One option needs to be picked first.

[![Current pose and options A, B and C for both clips](face-down-setup.jpg)](face-down-setup.jpg)

## Why they float

- **The trunk is held exactly level.** All 14 set `pelvis_anterior_tilt` to 90 with a straight spine. The chest is deeper than the hips, so a level trunk rests on the chest and leaves the front of the hips 18 to 30 mm up.
- **The thighs are level too.** Hip flexion is 0 to 5°. A thigh narrows toward the knee, so the front of the thigh is 25 to 50 mm up and the kneecap 64 to 109 mm.
- **The compiler hides it.** It puts the lowest skin of the whole body on the floor. One point is enough.

| Clips | Start pose | Lowest point |
| --- | --- | --- |
| `prone-abduction-hover`, `prone-triceps-pulse-extension`, `prone-block-swimmer`, `prone-shoulder-abduction-pails` | Neck 4, hip 0, knee 5 | **Tip of the nose.** Feet 101 mm up |
| `weighted-prone-shoulder-hover` | The same legs, neck −4.25 | The hand under the forehead. Feet 107 mm up |
| `prone-shoulder-er-lift-off`, `prone-bilateral-swimmer` | Neck −6, hip 5, knee 4 | Chest. Feet 15 mm up |
| The Y, T, W and I raises, `prone-chest-lift`, `prone-neck-extension-to-neutral`, `prone-femoral-nerve-glide` | Hip 3, knee 1 | Chest and toes. The head hangs 2 to 13 mm up |

No face goes below the floor. In the first group the nose carries the head, which is the pressed face a coach would correct.

`prone-press-up` and `prone-arch-hold` start with the hips 0 to 2 mm up. They tip the pelvis or arch the low back slightly, which is the same correction used here.

## The options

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

## Measurements

Height of the lowest skin in mm, over every half frame. The readings match in both clips and do not change during the movement. Regions are split by standing height, so the front of the hips counts as pelvis.

| | Hover now | Y raise now | A | B | C | A, toes tucked |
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

## The other twelve

I tried the body position on all twelve, with head A except in the weighted hover and the nerve glide, which kept their own. The hips were 3.3 to 5.6 mm up and the thighs 0 to 1.7 in every one. B and C were not tried on them.

| Clip | What else it needs |
| --- | --- |
| `prone-triceps-pulse-extension` | Nothing found |
| `prone-block-swimmer` | The hand rides 18 mm higher. Lower the arm or raise the blocks |
| `prone-shoulder-abduction-pails` | The hand leaves its pad by about 19 mm. Raise the pad or lower the arm |
| `weighted-prone-shoulder-hover` | Keep the forehead on the hand, with no towel. Refit that arm (9 mm up), and the loaded hand, which sinks 15 mm into the rear block |
| `prone-shoulder-er-lift-off` | The hand starts 27 mm up instead of 2. Refit the arm and check the block |
| `prone-bilateral-swimmer` | Hands start 33 mm up instead of 18. Lower the arms about 2° |
| `prone-t-raise`, `prone-w-raise` | Hands 17 to 19 mm higher. Lower the arms to match, as in the Y |
| `prone-i-raise` | The hands touch the floor and lift the body 1.7 mm. Raise the arms about 1° |
| `prone-chest-lift` | The head lifts off the support and returns. Refit the head angle at the top so the gaze stays down |
| `prone-neck-extension-to-neutral` | The head lift is the exercise. From B it starts at neutral, so the lift needs a new end angle or this clip should start from A |
| `prone-femoral-nerve-glide` | Its head is already turned 54° and hangs 29 mm up in the trial. Use B face down, or C. The hips rise 1.7 mm as the knee bends |

## What depends on these poses

- **Tests:** [ball-hand-contacts](../../../scripts/audit/ball-hand-contacts.test.mjs) (the pad press and the block swimmer), [self-contact](../../../scripts/audit/self-contact.test.mjs) (forehead on the hand) and [dumbbell-grip](../../../scripts/audit/dumbbell-grip.test.mjs) (the two dumbbell clips). The cue timing tests read times only.
- **New test:** hips, thighs, feet and head measured separately, like the [side-lying test](../../../scripts/audit/side-lying-floor.test.mjs).
- **Figure builds:** none of the 14 is listed, so nothing to recheck.
- **Setup text:** the ten clips with a `setup` line say only "Lie face down". B needs "Rest your forehead on a folded towel" there. Four clips have no teaching text: `prone-shoulder-abduction-pails`, `weighted-prone-shoulder-hover`, `prone-shoulder-er-lift-off` and `prone-femoral-nerve-glide`.
- **Docs:** the [authoring guide](../../authoring-motions.md) needs a face-down entry beside the side-lying one. [Finding 8 and batch 3](../library-coverage.md), the [prone raise note](../../research/shoulder-support-repairs.md) and the [nerve glide note](../../research/nerve-glide-support.md) quote the old heights.
- **Release:** the baked clips change, so the hosted assets need publishing.

## Repeat it

The prototypes carry temporary IDs and compile outside the library. From the repo root, with `dist/` built and `make viewer-lib` run:

```sh
R=$PWD; S=$(mktemp -d); mkdir -p $S/motions $S/dist/motions $S/dist/audit
cp docs/motion-audit/face-down-setup/prototypes/*.json motions/prone-{abduction-hover,y-raise}.json $S/motions/
cp dist/muscle-mask.png $S/dist/
cd $S && blender --background --python-exit-code 1 --python $R/scripts/compile_motion.py -- \
  --rig $R/dist/base-figure.blend --schema $R/schemas/rig-schema.json --motions-dir motions --out-dir dist/motions
IDS=$(basename -s .json motions/*.json)
node $R/docs/motion-audit/face-down-setup/measure.mjs $IDS
node $R/scripts/audit/drift.mjs $IDS
node $R/docs/motion-audit/face-down-setup/sheet.mjs $R face-down-setup.jpg
```

Original figure only, judged from stills.
