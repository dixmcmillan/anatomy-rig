# Side-lying setup options

Three candidate setups for [Side-Lying Hip Internal Rotation Isometric](../../../motions/side-lying-hip-ir-isometric.json), for a pick. Nothing in `motions/` has changed.

The current clip clears the head and floor contacts, but it does not look like a position a coach would set up: the block tilts, the knees are staggered, the top arm hangs in front of the face, the bottom arm reaches overhead and the waist sags. See the [head support](../self-contact.md#head-support-in-side-lying) and [floor rest](../side-lying-floor.md) notes for how it got there.

## Compare

Each sheet shows the start (upper row) and the top of the rep (lower row). Original figure, default theme, 1000 px per view.

| Front | Above |
| --- | --- |
| [![Front view of the four setups](front.jpg)](front.jpg) | [![View from above of the four setups](above.jpg)](above.jpg) |
| **From the feet** | **Three-quarter** |
| [![View from the feet of the four setups](feet.jpg)](feet.jpg) | [![Three-quarter view of the four setups](three-quarter.jpg)](three-quarter.jpg) |

- **[A. Pillow arm](side-lying-hip-ir-pillow-arm.json).** The bottom arm folds under the head with the upper arm along the floor. The head rests on the forearm just past the elbow. The top hand is flat on the floor in front of the chest.
- **[B. Head on blocks](side-lying-hip-ir-head-pad.json).** The head rests on two stacked 76 mm yoga blocks. The bottom arm lies on the floor in front with the elbow bent. The top hand rests on the top hip.
- **[C. Head in hand](side-lying-hip-ir-hand-prop.json).** The bottom elbow is on the floor and the hand holds the side of the head. The top hand is flat on the floor in front of the chest. It is based on the side-lying mat Pilates setup, where the bottom hand goes behind the head and the top hand presses on the mat [in front of the breastbone](https://www.peakpilates.com/blogs/theteaser/exercise-spotlight-side-kick-series-setup).

## Measurements

Lowest and highest value over every half frame of the compiled clips. Heights are the lowest skin of that part above the floor.

| | Main now | A. Pillow arm | B. Head on blocks | C. Head in hand |
| --- | ---: | ---: | ---: | ---: |
| Neck side bend toward the floor | 22.5° | 17.9° | 9.7° | 6.0° |
| Trunk side bend | 13.4° lumbar, 15.9° back at the ribs | 0° | 0° | 0° |
| Whole-body slope, head end up | n/a | 3.8° | 5.5° | 6.1° |
| Chest turn toward the floor | 0° | 8° | 0° | 8° |
| Lower hip height (mm) | 0.3 to 2.3 | 6.7 to 9.5 | 5.6 to 8.3 | 6.7 to 9.7 |
| Lower shoulder height (mm) | 1.0 | 0.0 to 0.5 | 1.2 | 0.6 |
| Gap under the waist (mm) | 16 | 34 to 35 | 36 | 38 to 39 |
| Deepest arm or hand penetration (mm) | 0 | 0.9, forearm on head | 4.5, hand on hip | 0.4, hand on head |
| Same, with `--distal-trunk` (mm) | 41.5, top arm in chest | 0.9 | 18.8, top arm against ribs | 0.4 |
| Block tilt | 24.0 to 24.7° | 0.4 to 1.2° | 0.8 to 1.4° | 0.6 to 1.0° |
| Knees out of line, seen from above (mm) | 114 to 115 | 2 to 8 | 6 to 10 | 3 to 8 |
| Ankle rise (mm) | 217 | 221 | 221 | 221 |

No skin goes below the floor. Both knees stay within 2.5 mm of the block. The knee is not round, so both thighs settle as the top one turns. The top knee moves 4 to 6 mm, where main holds it exactly still.

## Hip on the floor or body level

The shoulders are wider than the pelvis. All three candidates slope the straight body a few degrees and draw the bottom shoulder slightly toward the ear, which leaves the hip less than 10 mm up. With the pelvis held level and everything else refitted, the best fits left the hip about 32 mm up and tilted the block 7 to 12°. The slope was the better choice for every candidate.

## Recommendation

**B.** The neck stays close to neutral with nothing for the arms to hold, so the only thing working is the top hip. The hand on the hip also tells the person when the pelvis starts to roll back, which is the usual fault here. The cost is two extra blocks.

C is the pick if the setup should need no extra equipment. It has the straightest neck, but the propping arm tires on long holds. A is the most familiar position and has the most neck bend.

## Limits

- In A the bottom hand rests in the air behind the head. The forearm carries the head.
- In B the hand sinks up to 4.5 mm into the hip as the thigh turns underneath it. The 18.8 mm reading is close to the armpit fold, which the [survey](../self-contact.md#sensitivity-to-the-armpit-exclusion) treats as lower confidence.
- Only the Original figure was checked. The other side-lying clips would need their own fits.

## Rebuild a candidate

```sh
blender --background --python-exit-code 1 --python scripts/compile_motion.py -- \
  --rig dist/base-figure.blend --schema schemas/rig-schema.json \
  --motions-dir docs/motion-audit/side-lying-options --out-dir dist/motions --only side-lying-hip-ir-head-pad
node scripts/audit/arm-depth.mjs side-lying-hip-ir-head-pad
```
