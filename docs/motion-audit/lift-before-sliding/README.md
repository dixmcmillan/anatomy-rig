# Lift before sliding: two feet and two hands that skimmed the floor, and one foot that jumped

Part of the [library audit](../library-coverage.md). The second pass marked 16 leads as "a brief skim at lift-off or landing" from still renders, which cannot show a slide. Measured at every key, frame and half frame, four of them are real: the foot or hand travels along the floor while it is still touching, for 25 to 57 mm, and does the same again as it lands. Three are repaired. The fourth, `seated-hip-ir-liftoff`, also jumped its toes 25 mm in a single frame. The jump is repaired and its slide is [left](#left-as-they-are).

Sizes are in mm. Left and right are the figure's. "Slide" is how far the touching skin travels along the floor in one contact, using the same reading as the library scan (skin within 6 mm of the floor counts as touching).

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [`balancing-hip-dip`](../../../motions/balancing-hip-dip.json) | Right foot slide, leaving at 2.0 s | 52.7 | **5.7** |
| | Left foot slide, leaving at 4.3 s | 42.5 | **5.0** |
| | Either foot, landing | 13.3 | **4.9** |
| [`soft-knee-march`](../../../motions/soft-knee-march.json) | Each foot slide, leaving and landing | 24.7 | **5.4** |
| [`high-plank-shoulder-taps`](../../../motions/high-plank-shoulder-taps.json) | Each hand slide, leaving and landing | 35.1 | **5.5** |
| [`seated-hip-ir-liftoff`](../../../motions/seated-hip-ir-liftoff.json) | Largest change in the toes' step from one frame to the next | 25.0 | **0.7** |
| | Right foot slide, leaving and landing | 57.2 | 54.4, left |

The 5 mm that is left is the sole or palm peeling off the floor: the last skin to leave shifts that much as the foot or hand tips up.

Every start, end and held pose is unchanged. Only the path in and out of the lift changed, so no exercise is performed differently. The balance reading of `soft-knee-march` (54 to 55 beside the standing foot, with a pole in each hand) is the same as before and was judged harmless in the second pass.

## Up first, then away

![Each lifting foot or hand at three moments, before and after](lifts.jpg)

The camera and the dashed line do not move within a row, so a foot or hand that leaves the line while it is still on the floor is sliding.

- **Hip dip.** The free foot went back 53 mm before it was 5 mm up. It now rises 17 mm over its own place in the first 0.18 s, and on the way down it stops above its place and lowers in the last 0.18 s.
- **Soft-knee march.** The foot went forward 18 mm in the first 0.1 s, while it was 4 mm up. It now rises 25 mm on the spot in 0.2 s, then the knee comes forward.
- **Shoulder taps.** The hand went forward 26 mm while it was 4 mm up. It now rises 23 mm over its place before it reaches for the shoulder.

Each repair is one extra key 0.18 to 0.22 s after the lift starts and one the same time before the landing. No existing key changed its time or its pose: at every original key the two builds match to 0.0 mm.

## The one-frame jump

![Right foot at the last frame of the lift and the next frame, before and after](seated-foot-jump.jpg)

In `seated-hip-ir-liftoff` the toes jumped 25 mm between 1.600 and 1.633 s (21 inward, 12 down), and back again at 3.8 s. The compiler turns a free, bent shin 8° inward and a planted one not at all. The foot's pin let go exactly at the top of the lift, so the turn arrived in one frame. The clip now names the shin's turn at every key: none on the floor, 8° in the held lift. Nothing else in the clip changed. The held pose from 1.7 to 3.7 s is the same to 0.0 mm, and the shin turns gradually on the way up and down.

A search of every clip for the same pattern (a foot pin released at a key with the knee bent and no shin turn named) found no other case.

## Left as they are

**Since fixed.** `seated-hip-ir-liftoff`, `crawl-in-place`, `unloaded-step-and-hold` and `forward-step-up` are repaired in the [fifth pass](../fifth-pass/README.md). The table is as it was found.

The other leads with the same verdict were traced the same way:

| Clip | Reading | Why it stays |
| --- | ---: | --- |
| `seated-hip-ir-liftoff` | foot 54 | A real slide: the shin swings out while the foot is still within 6 mm of the floor. Lifting the knee first was tried. It tips the block held between the knees, which then sits 0.3 mm inside the right thigh. Moving the knee out to clear it leaves the block 4 to 6 mm off the left knee. The rig check fails on the first and the [knee block test](../knee-blocks.md) on the second. It needs the block fit reworked, not one extra key. |
| `crawl-in-place` | knee 40, hand 24 | A real drag. The knee needs the hip to rise to clear the floor, as in the [bird dog repair](../lift-before-travel/README.md). That changes the trunk, so it needs a pick. |
| `unloaded-step-and-hold` | foot 29 | A real skim, and the step peaks in a point. The step needs a new path, not one extra key. |
| `forward-step-up` | foot 24 to 27 | The rear toes hover 4 to 6 mm and drift forward as the body rises. The toes need to stay down and push off, which changes the rear leg. |
| `alternating-wall-march`, `bear-sit-through` | foot 77, 95 | Fast drills. The foot sweeps low by design. |
| `walk-in-place`, `walk-in-place-long-step` | foot 35, 25 | A walking foot rolls off its toes. Not judged in stills. |
| `boxing-step-and-drag` | foot 29 | The drag is the movement. |
| `suspension-leg-swing` | 61 | The swinging foot passes 13 mm above the floor. It is not a contact. |
| `dumbbell-suitcase-march`, `kneeling-downdog-roll-up`, `seated-shin-grab-stretch` | | Already repaired or shelved. |

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/lift-before-sliding.test.mjs
node scripts/audit/drift.mjs balancing-hip-dip soft-knee-march high-plank-shoulder-taps seated-hip-ir-liftoff
```

All four tests fail on the old clips. The scan now reports no slide in the three repaired clips. It still lists the march's balance reading and, in the seated clip, its slide and the stacked upper hand on the dowel. These are stills and measurements. Playback was not watched in real time.
