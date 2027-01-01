# Support options for three clips on the back

**Prototypes for a maintainer pick. The library clips, the rig schema and the compiler are unchanged.** This covers fix batch 2 of the [library audit](../library-coverage.md#suggested-fix-batches).

| Clip | Recommended | Sheet |
| --- | --- | --- |
| [`reverse-crunch`](../../../motions/reverse-crunch.json) | **A** | [Current, A, B, C](reverse-crunch.jpg) |
| [`pelvic-roll-up-fly`](../../../motions/pelvic-roll-up-fly.json) | **A**, carried over | [Current, A](pelvic-roll-up-fly.jpg) |
| [`supine-lumbar-rolls`](../../../motions/supine-lumbar-rolls.json) | **A** | [Current, A, B](supine-lumbar-rolls.jpg) |

## Cause

None of the three declares a pin. Each uses `"ground_contact": "floor"`, which puts the single lowest skin point on the floor.

- **Reverse crunch.** The low back arches 15° where the cue asks for a curl, and the pelvis tips 10° the wrong way (-90° to -80°). That slopes the chest 7° down toward the head. The head becomes the lowest point and lifts everything else, including arms that should stay down.
- **Roll-up fly.** The low back arches 13° and the upper back 5°, which slopes the chest 23° down toward the head. The neck also starts at 9°, so the head hovers 66 mm up before the lift.
- **Rocking rolls.** In the tuck the heels are 49 mm lower than the seat, so only the heels touch.
- **Why the curl was never there.** The schema stops `pelvis_anterior_tilt` at -95°, and lying flat is already -90°. Only 5° of curl is available with the chest flat.

`dead-bug` rests correctly because its chest stays level: head, low back and seat within 5 mm of the floor, upper back 11, never off balance.

## Options

Lengths are mm above the floor, as the lowest to highest reading over every half frame. "Off balance" is the worst reading at any half frame. Neck is `neck_flexion` at the start and at the top or rocked-back key. Nothing goes more than 0.02 under the floor in any clip, and no hand or forearm enters the body.

### Reverse crunch

| | Current | A. Medium curl | B. Rounded, bigger curl | C. Small tilt |
| --- | ---: | ---: | ---: | ---: |
| Head | 0 | 0 | 0 | 0 |
| Upper back | 6 to 20 | 2 to 3 | 2 | 2 |
| Ribs | 5 to 21 | 1 to 2 | 1 to 2 | 1 to 2 |
| Seat | 4 to 28 | 3 to 67 | 3 to 144 | 3 to 13 |
| Hands | 0 to 99 | 1 | 1 | 1 |
| Heels | 466 to 469 | 464 to 653 | 464 to 712 | 464 to 508 |
| Touching at the top | Head | Head, upper back, ribs, hands | Same as A | Same as A, plus elbows |
| Neck | -11° to -5° | -8.5° to -9.5° | -8.5° to -7.7° | -8.5° to -8.8° |
| Off balance | 502 | 0 | 0 | 0 |
| `drift.mjs` | balance 502, rest seat 28, rest ribs 20 | rest seat 67 | none | rest seat 13 |
| Pelvis at the top | -80° | -118° | -130° | -95° |
| Needs a schema change | | Yes | Yes | No |

The `rest` leads are the held lift. None of the clips has a `gap` lead, because none declares a contact.

### Roll-up fly

| | Current | A carried over |
| --- | ---: | ---: |
| Head | 0 to 66 | 0 |
| Upper back | 0 to 29 | 1 to 3 |
| Ribs | 0 to 41 | 0 to 1 |
| Seat | 3 to 148 | 4 to 60 |
| Hands | 253 to 586 | 212 to 569 |
| Heels | 576 to 712 | 576 to 664 |
| Touching at the top | Head | Head, upper back, ribs |
| Neck | 9° to 20° | -6.4° to -11.5° |
| Off balance | 470 | 70 |
| `drift.mjs` | balance 470, skate head 28, skate trunk 26 | balance 70, rest seat 58 |

The remaining 70 is at 0.57 and 2.48 s, as the hips pass through the lift with no arms on the floor to help. The reading ignores the dumbbells. Adding two 5 kg weights to a 70 kg body brings it to 55. The hips lift less than half as high as now. The current height comes from tipping onto the head.

### Rocking rolls

| At 0 and 4.3 s | Current | A. Lean back 8° | B. Feet further out |
| --- | ---: | ---: | ---: |
| Seat | 49 | 0 | 0 |
| Heels | 0 | 0 | 1 |
| Head | 621 | 606 | 577 |
| Upper back | 506 | 482 | 462 |
| Ribs | 355 | 322 | 311 |
| Hands | 146 | 167 | 101 |
| Touching | Heels | Seat, heels | Seat, heels |
| Neck, tuck to rocked back | 17° to 30° | 17° to 30° | 17° to 30° |
| Off balance | 163 | 0 | 0 |
| `drift.mjs`, whole clip | balance 163, skate seat 120, skate trunk 51 | skate seat 123, skate trunk 51 | skate seat 137, skate trunk 51 |

Only the first and last keys change. B opens the knees from 127° to 101°, which weakens "Keep your knees close". A seat pin was not prototyped: declaring any pin turns off the lowest-skin grounding for the whole clip, so the roll onto the back would need its height authored by hand.

**Left alone:** the body turns in place while rolling, so the seat slides about 120 on the floor. Rocked back at 2.1 s, it reads 162 off balance as it reverses. Both are in the current clip too.

## Applying A

1. Lower `min_deg` of `pelvis_anterior_tilt` in [`rig-schema.json`](../../../schemas/rig-schema.json) from -95 to about -120 (-130 for B). No compiler change was needed. This sets how far the body can pitch in space, not a joint limit. It also widens the Studio slider, and by [publishing.md](../../publishing.md#which-release-a-change-needs) a schema change needs an npm release as well as the assets.
2. Copy the keys from [`prototypes/`](prototypes). Phases, cues, timing and muscles are untouched. `pelvis_offset_m` slides the hips up to 31 mm toward the head, so the shoulders stay put.

The reverse crunch and fly A and B prototypes fail `make validate` against today's schema for that one limit. With it lowered to -130, all six pass. C and both rocking rolls pass today.

## What depends on these poses

- **Tests:** [`dumbbell-grip`](../../../scripts/audit/dumbbell-grip.test.mjs) covers the fly and [`self-contact`](../../../scripts/audit/self-contact.test.mjs) covers the rocking rolls. The prototypes pass both. No test pins the reverse crunch.
- **Comparisons:** [`relationships.ts`](../../../viewer/src/relationships.ts) pairs the reverse crunch with `prone-chest-lift` ("Compare trunk flexion with a prone lift"), and lists the three under "Trunk flexion" and "Pelvic control". A and B make that first claim true. No text needs to change.
- **Teaching text:** all three are drafts. "Keep the movement small" fits A and C better than B. "Regain your balance with both heels down" fits both rolls.
- **Docs to update on merge:** the [library audit](../library-coverage.md) and its leads CSV, the low back note in [`cue-timing.md`](../../research/cue-timing.md), and the contact notes in [`cue-timing-core.md`](../../research/cue-timing-core.md) and [`cue-timing-spine.md`](../../research/cue-timing-spine.md).
- **Not affected:** no figure-build list, guide or catalog entry depends on the pose.
- **Same limit, not checked here:** `lumbar-roll-up` also stops at -95°, and a [spine test](../../../viewer/test/viewer_framing.test.mjs) pins its angles.

Judged from stills and measurements on the Original figure, not live playback.
