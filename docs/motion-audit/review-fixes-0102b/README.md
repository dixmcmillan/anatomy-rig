# A crawl that travels, a finishing turn in the pull-apart and a band row

Two clips changed and one is new. Each section says what the clip did, what it does now and what still falls short.

## Crawl in place: the trunk travels forward and back

In [`crawl-in-place`](../../../motions/crawl-in-place.json) a hand and the opposite knee lifted and came back down while the trunk stayed where it was. A crawl step is driven by the limbs that stay down. The planted hand and knee carry the trunk forward over them, the free hand reaches ahead and the free knee comes up behind the planted hand.

The trunk now travels 100 mm forward between 0.2 and 0.8 s and returns between 0.8 and 1.4 s. The second diagonal repeats this from 1.8 to 3.0 s. The free hand and knee keep the joint angles they had, so they travel further forward because the trunk carries them. They hover at the forward point and return to where they lifted from, so the clip still stays in place.

![Before above, after below, from the right side. The dashed lines mark where the hips and head start.](crawl-in-place.jpg)

![The forward point at 0.8 s, before at left and after at right, from three views](crawl-in-place-peak.jpg)

| | Before | After |
| --- | ---: | ---: |
| Forward travel of the pelvis | 0 mm | 100.0 mm |
| Forward travel of the head | 0 mm | 101.6 mm |
| Forward travel of the reaching hand | 173 mm | 264 mm |
| Forward travel of the reaching knee | 227 mm | 319 mm |
| Reaching knee behind the planted wrist at 0.8 s | 264 mm | 172 mm |
| Most the planted wrist or knee joint moves | 0.08 mm | 0.79 mm |
| Shoulder joint height | 479 to 481 mm | 465 to 481 mm |
| Largest change in trunk speed between frames | 0 mm | 1.8 mm |
| Keys | 33 | 81 |

The planted side was fitted at each travelling key so the hand and shin stay on their spots: hip 85.5° to 73.8°, knee 105.9° to 92.8°, shoulder flexion 89.7° to 73.8°. The planted elbow softens from 8° to 18° and the wrist extends from 81° to 88°, 2° inside its limit, because the shoulder passes over the hand. There is one key per frame while the trunk travels so its speed builds and fades gradually.

The rule that a hand or knee lifts before it travels still holds. [`lift-before-sliding.test.mjs`](../../../scripts/audit/lift-before-sliding.test.mjs) is unchanged and reads a shin slide of 4.8 mm and a hand slide of 4.3 mm while touching. [`crawl-and-stand.test.mjs`](../../../scripts/audit/crawl-and-stand.test.mjs) keeps its planted and clearance checks and now also requires the pelvis and head to travel 90 to 110 mm and return within 1 mm.

Still short of a coached crawl: the free hand and knee never take weight at the forward point, and the shoulders dip 16 mm as the planted elbow softens.

## Band pull-apart: a small outward turn at the end

[`band-pull-apart`](../../../motions/band-pull-apart.json) stopped at full width and came straight back. The finish now adds a small outward turn of each upper arm, holds it, then returns.

| Time | Phase | What moves |
| --- | --- | --- |
| 0 to 2 s | Pull apart | Unchanged |
| 2 to 2.625 s | Turn out | Each upper arm turns out 20° about its own length. The hands stay put. |
| 2.625 to 3.25 s | Turn out | Held |
| 3.25 to 6.25 s | Return | The turn unwinds over the first 0.42 s as the hands start back. The path is the one the clip had. |

![Full width before, full width after and the turned finish, from three views](band-pull-apart.jpg)

| | Before | After |
| --- | ---: | ---: |
| Outward turn of each upper arm at the finish | 0° | 19.8° |
| Wrist movement during the turn | none | 2.3 mm |
| Closest the band comes to the chest | 5.9 mm in front | 5.9 mm in front |
| Hands above the shoulder joints through the pull | 1.3 to 10.4 mm | 1.3 to 12.7 mm |
| Widest distance between the hands | 1,418 mm | 1,418 mm |
| Length | 5 s | 6.25 s |

At the turned key shoulder abduction eases from 73° to 71.2° and flexion from 60° to 59.8°, so the hand does not move while the arm turns. The band prop is untouched. No constant in [`band-chest.test.mjs`](../../../scripts/audit/band-chest.test.mjs) changed. It gained one test, which requires a turn of 10° to 30° with the wrists moving less than 15 mm.

Still short: the turn is small on purpose and is easiest to see on the thumbs and the elbow creases. From straight in front it is subtle.

## Split-stance band row: new, built from existing parts

The dumbbell clip [`split-stance-row-to-high-abduction`](../../../motions/split-stance-row-to-high-abduction.json) is unchanged. The band version is a new clip, [`split-stance-band-row`](../../../motions/split-stance-band-row.json), tagged `prototype` so it stays out of the library until it is reviewed.

It needed no new prop or apparatus type. A `resistance_band` attached to one hand runs to the top of the first `pole`. A short pole raised to chest height and set against a `wall` works as a wall anchor: its top is 1.21 m from the floor. The recipe is in [Authoring motions](../../authoring-motions.md).

![The band row from three views at the reach, halfway and the pause, with the dumbbell clip below](split-stance-band-row.jpg)

| | Value |
| --- | ---: |
| Anchor height | 1,210 mm |
| Hand travel | 419 mm |
| Most the hand strays from a straight line | 0.6 mm |
| Angle between the pull and the band | 0.2° |
| Hand below the shoulder at the pause | 218 mm |
| Elbow behind the shoulder at the pause | 133 mm |
| Stance, rear heel to front toes | 635 mm |
| Pelvis against the middle of the stance | 11 mm behind |
| Largest change in hand speed between frames | 2.9 mm |

The stance is short and upright, with the hips midway between the feet. A band anchored in front pulls the body forward, so the figure does not lean toward the anchor.

`node scripts/audit/drift.mjs split-stance-band-row` reads 252 poses with no lead, and balance is checked on the floor alone. The scan does not count the band's pull. It reports the clip under "band tied to a post, pull not counted", so the pass says the body's own weight is over the feet and nothing about the forward pull. `node scripts/audit/arm-depth.mjs split-stance-band-row` reads 0 mm.

Still short: the anchor is drawn as a short wooden peg, the band is a straight line with no handle and the free arm hangs still.

## Playback

All three clips were played at normal speed on a stepped clock and watched frame by frame.

![Frames from playback at normal speed](playback.jpg)

## Repeat the checks

```sh
make validate
make build
node --test scripts/audit/crawl-and-stand.test.mjs scripts/audit/lift-before-sliding.test.mjs \
  scripts/audit/band-chest.test.mjs scripts/audit/split-stance-band-row.test.mjs
node scripts/audit/drift.mjs crawl-in-place band-pull-apart split-stance-band-row
```
