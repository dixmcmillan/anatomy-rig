# Incline dumbbell press at 30°

**`incline-dumbbell-bench-press` is in the library.** The library had no dumbbell press on an incline. This one stayed out of the library and search behind the `prototype` tag until a coach approved the pose. The tag is now removed, and the clip is linked to the flat dumbbell press, the incline barbell press and the seated shoulder press. Its teaching text is still a draft.

![Start, halfway, bottom and top from the side, front, three-quarter and close views](poses.jpg)

It is the [flat dumbbell press](../../../motions/dumbbell-bench-press.json) with the trunk raised by 30° and the hips and shoulders bent 30° further. The thighs and arms keep their direction in the room, so the feet stay flat and the forearms stay vertical. The bench is the same `seat` and `backrest` pair as the incline barbell press, set to 30°. The viewer draws the pair as a [hinged bench](../../research/apparatus-next.md#the-hinged-look-built). The hands use the fitted dumbbell grip.

## What the pose review was asked

The pose was approved as built, so none of these changed.

1. **Depth.** At the bottom the elbows are 98 mm below the shoulders, bent 113°, and the nearest weight is 96 mm from the chest. Is that deep enough?
2. **Elbow angle.** From above, the upper arms point about 49° out from the trunk at the bottom. Should they be closer to the ribs?
3. **Path.** The weights travel about 130 mm out and 115 mm toward the feet on the way down, and finish over the shoulders. Does that read as an incline press?
4. **Low back.** There is a small arch where the seat meets the backrest. Is it natural, or should the hips sit further back?
5. **Timing.** 1.8 s down and 1.6 s up, copied from the flat press, with no pause.
6. **Teaching text.** The description, cues and setup are drafts.

## Measurements

Every key, frame and half frame, 205 poses, against the drawn bench and weights. Distances are mm.

| Measure | Least | Most |
| --- | ---: | ---: |
| Hips to seat | 1.0 | 1.1 |
| Upper back to backrest | 1.6 | 4.3 |
| Head to backrest | 1.1 | 1.2 |
| Soles to floor | 0.0 | 0.0 |
| Wrist to the side of the elbow | 0.0 | 6.9 |
| Wrist ahead of or behind the elbow | 0.0 | 4.2 |
| Arms to bench | 32.9 | 67.1 |
| Weights to chest and trunk | 95.7 | 401.6 |
| Weights to upper arms and shoulders | 129.1 | 246.7 |
| Weights to head and neck | 198.2 | 328.3 |
| Between the weights | 60.0 | 343.0 |
| Center of mass outside the feet and bench base | 0.0 | 0.0 |

No skin crosses the bench or a weight. Balance counts the body only, not the weights.

## Check and redraw

```sh
node --test scripts/audit/incline-dumbbell-press.test.mjs scripts/audit/dumbbell-grip.test.mjs
node docs/motion-audit/incline-dumbbell-press/sheets.mjs
```

These are stills and measurements. Playback was not watched.
