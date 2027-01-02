# Two balance fixes and three equipment options

**Two clips now carry their weight over their base, and two clips gain options that sit beside them in the library.** The fixes close [batch T6b and half of batch T4](../third-pass.md#still-open). Phases, cues, times and muscle highlights are unchanged in the two fixed clips.

Sizes are in mm over every key, frame and half frame. "Off balance" is the distance from the estimated centre of mass to the edge of the support.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [`half-kneeling-hamstring-curl`](#half-kneeling-hamstring-curl) | Most off balance, pole not counted | 63 | **0** |
| | Kneeling knee to its support | On the floor | **Within 1 of the block** |
| | Rear ankle over the rep | 48° pointed to 12° pulled up | **5° pulled up throughout** |
| [`suspension-leg-swing`](#suspension-leg-swing) | Weight beside the standing foot | 73 | **0** |
| | Lowest the free foot passes over the floor | 5 | **13** |
| [`kettlebell-windmill-to-block`](#kettlebell-windmill-to-block) | Fingertips to the block through the hold | new clip | **0.5** |
| [`bulgarian-split-squat-one-dumbbell`](#bulgarian-split-squat-with-dumbbells) | Dumbbell to the nearest skin | new clip | **67** |
| [`bulgarian-split-squat-two-dumbbells`](#bulgarian-split-squat-with-dumbbells) | Dumbbells to the nearest skin | new clip | **50** |

## How the options are offered

The motion schema has no field for a variant of a clip, and the viewer has no option switch. The library does have Related links (`viewer/src/relationships.ts`) and tags (`viewer/src/catalog.ts`). So each option is a sibling clip that copies the original and changes only what the option needs. The siblings link to the original and to each other as Progression, Regression and Alternative.

## Picks to review

These are posture and support choices. Each has one option applied so that it can be judged in playback.

### half-kneeling-hamstring-curl

![Before and after](half-kneeling-hamstring-curl-before-after.jpg)

- **The kneeling knee rests on a yoga block.** The block lies flat, 90 high, with its long side running front to back. The shin and toes hang clear of the floor, about 30 at the start, so the ankle can stay at a right angle instead of pointing to reach the floor.
- **The kneeling knee sits close to the midline.** The thigh angles in 11° and the front foot moves in line, which is what puts the weight over the line from knee to front foot without leaning on the pole. The other route is a wider base with more weight on the pole.
- The curl still runs from 98° to 140° of knee bend. The pelvis moves 6 at most over the rep. A later pass [stops it at 118°](../curl-top-and-dumbbell-side/README.md#half-kneeling-hamstring-curl), because past 120° the calf sinks into the thigh.

### suspension-leg-swing

![Before and after](suspension-leg-swing-before-after.jpg)

- **The figure stands over the standing foot.** The standing hip moves 8° toward the midline and the pelvis stays centred under the anchor, so both straps stay the same length and carry no more than a steadying pull.
- The swinging leg moves 4° out and bends 5° more at the knee so that it clears the standing leg and the floor.

### kettlebell-windmill-to-block

![The original beside the block option](kettlebell-windmill-block-option.jpg)

- **One yoga block stands on end, 230 high, just inside the front foot.** The fingertips come to rest on top of it and stay there through the hold. Choices that would change the look: two stacked blocks, a block on its side, or a flat palm.
- **The hinge goes slightly deeper than the original**, whose lower hand stops in the air above block height. The hand ends 62 lower. The extra depth comes from the hips shifting and the trunk side bending, and the arm under the bell stays within 0.3° of vertical.
- Both feet stay planted: the foot bones move 2.1 over the clip, against 1.8 in the original.

### Bulgarian split squat with dumbbells

![The original beside one and two dumbbells](bulgarian-split-squat-dumbbell-options.jpg)

- **The legs, trunk, bench and rear-foot contact are the original's**, to within 1 at every sample. Only the arms change: they hang straight down with the hands under the shoulders.
- **The single dumbbell is held on the back-leg side.** The free arm hangs relaxed. Holding it on the front-leg side or at the chest would be a different clip. A coach has since picked the front-leg side, and the clip [now holds it there](../curl-top-and-dumbbell-side/README.md#bulgarian-split-squat-one-dumbbell).
- **The siblings inherit the original's lead.** At the top of the rep the original reads 66 off balance, and the siblings read about 64 with the load ignored. The original is left as it is, so the other half of batch T4 stays open.

## Playback

One pass at normal speed through the viewer's playback loop, captured headless. The stills are spread evenly over each clip.

![The two fixed clips at normal speed](playback-fixes.jpg)

![The three new clips at normal speed](playback-options.jpg)

## How to repeat

```sh
make validate
blender --background --python-exit-code 1 --python scripts/compile_motion.py -- --rig dist/base-figure.blend --schema schemas/rig-schema.json --motions-dir motions --out-dir dist/motions --only half-kneeling-hamstring-curl
node --test scripts/audit/regressions-balance.test.mjs scripts/audit/lift-before-travel.test.mjs scripts/audit/resting-contacts.test.mjs
node scripts/audit/drift.mjs half-kneeling-hamstring-curl suspension-leg-swing kettlebell-windmill-to-block
(cd viewer && npm test)
```
