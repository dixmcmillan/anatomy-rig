# Heel raises: weight over the forefoot

Six clips lifted the heel while the body stayed behind the toes, where a real person would fall backward ([finding 6](../library-coverage.md#top-findings)). Once the heel is up, only the forefoot is left to stand on, so the weight has to be there first.

Sizes are in mm. "Off balance" is the distance from the estimated centre of mass to the edge of the skin touching the floor, at the worst key, frame or half frame. 0 means the mass is over the support.

| Clip | Off balance before | Off balance now | Pelvis further forward | Pelvis closer to the standing foot, sideways |
| --- | ---: | ---: | ---: | ---: |
| [`bent-knee-single-leg-heel-lowering`](../../../motions/bent-knee-single-leg-heel-lowering.json) | 137.3 | **0** | 137 to 176 | 52 |
| [`bent-knee-soleus-raise`](../../../motions/bent-knee-soleus-raise.json) | 109.8 | **0** | 133 to 166 | both feet |
| [`single-leg-calf-isometric`](../../../motions/single-leg-calf-isometric.json) | 72.1 | **0** | 71 to 104 | 49 |
| [`dumbbell-calf-raise`](../../../motions/dumbbell-calf-raise.json) | 76.4 | **0** | 82 to 114 | both feet |
| [`supported-kettlebell-calf-raise`](../../../motions/supported-kettlebell-calf-raise.json) | 107.4 | **0** | 53 to 94 | 93 |
| [`footwork-toe-articulation`](../../../motions/footwork-toe-articulation.json) | 102.5 | **0** | moves, see below | both feet |

## Decision

The maintainer picked **C, stay over the forefoot**, from the options below. The weight starts over the front of the foot with the heel down, then moves 33 to 41 further forward as the heel rises. The trunk stays upright. Timing, phases, cues and teaching text are unchanged in all six clips.

- **Kettlebell raise.** The step moved 50 in and 80 forward with the body, and the left foot still rests on it. The reading counts only the right foot. It ignores the weight of the bell, so the body sits 35 to the left of the right ankle to leave room for the load on the right.
- **Footwork.** This clip needs the weight in three places. It is over the middle of the foot for the toe drills, over the forefoot for the heel lift at 4.4 s, and over the heels when the forefeet lift at 5.4 s. The weight starts forward at 3.2 s as the toes settle. It crosses back in one smooth second from 4.4 to 5.4 s. The extra keys between 4.4 and 6.4 s repeat the phase they sit in, so the eight steps keep their times.
- At the top, the tip of the big toe bends a few degrees in the footwork, dumbbell and kettlebell clips so its pad does not press into the floor. The heel in the footwork clip rises 69 instead of 75.

## Before and after

![Bent Knee Single Leg Heel Lowering before and after](bent-knee-single-leg-heel-lowering.jpg)

![Bent Knee Soleus Raise before and after](bent-knee-soleus-raise.jpg)

![Single Leg Calf Isometric before and after](single-leg-calf-isometric.jpg)

![Dumbbell Calf Raise before and after](dumbbell-calf-raise.jpg)

![Supported Single-Leg Kettlebell Calf Raise before and after](supported-kettlebell-calf-raise.jpg)

![Footwork and Toe Articulation before and after](footwork-toe-articulation.jpg)

## The options

Prototypes for `bent-knee-single-leg-heel-lowering`.

![Current and three options from the right side at 0, 0.7 and 1.5 seconds](heel-lowering-options.jpg)

| | Before | A. Shift forward, then rise | B. Lean from the ankle | C. Stay over the forefoot |
| --- | ---: | ---: | ---: | ---: |
| Most off balance | 137.3 | **0** | **0** | **0** |
| Pelvis further forward at the top | 0 | 176 | 155 | 176 |
| Pelvis travel during the clip | 0 | 98 | 77 | 39 |
| Trunk lean forward | 0° | 0° | 8° | 0° |

A and B move the weight for 0.45 s before the heel lifts, which shortens the rise to 1.05 s. `standing-calf-raise` already worked like C.

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/heel-raise-balance.test.mjs scripts/audit/calf-support.test.mjs scripts/audit/contacts.test.mjs
```

The centre of mass uses standard segment masses and ignores held weights, as in the [library scan](../library-coverage.md#how-the-new-scan-works).
