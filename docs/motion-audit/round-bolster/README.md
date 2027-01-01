# A foam roller in place of a block

**The leg now rests on a foam roller through the whole rep in two clips.** It stands in for a round bolster. In `short-arc-knee-extension` the old block left up to 35 mm of air under the knee during the hold and its edge cut into the skin as the leg moved. The `foam_roller` part is one every published viewer already draws, and the text now names it. Poses, labels, cues and timing are the same. This is option A from the [apparatus study](../../research/apparatus-next.md).

Distances are mm from the skin of the right leg to the support, measured over every key, frame and half frame. Nothing cuts into either roller.

| Clip | Support | Start | Hold | Return | Least | Most |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `short-arc-knee-extension` | Block | 3.1 | 34.5 | 3.1 | 1.6 | 35.0 |
| | **Foam roller, 130 mm round** | **2.3** | **0.1** | **2.3** | **0.1** | **2.3** |
| `banded-ankle-plantarflexion` | Block | 0.4 | 0.4 | 0.4 | 0.4 | 0.4 |
| | **Foam roller, 88 mm round** | **0.6** | **0.7** | **0.6** | **0.6** | **0.7** |

The block also cut through skin in 14 of 289 poses in `short-arc-knee-extension`. Measuring between skin points misses this, so the roller figures use whole skin triangles.

## short-arc-knee-extension

![Before and after at the start, mid lift and hold](short-arc-knee-extension.jpg)

The roller sits just above the knee crease, under the lower thigh. That part of the leg stays still, so it stays supported as the shin lifts. Centered on the crease, the gap would open to about 9 mm in mid rep.

## banded-ankle-plantarflexion

![Before and after at the start and the end of the press](banded-ankle-plantarflexion.jpg)

The block already touched the calf here. The roller is the same height and sits 39 mm closer to the knee, clear of the moving heel cord.

## Left as they are

| Clip | Why |
| --- | --- |
| `seated-long-axis-hip-traction-with-ankle-pumps` | The viewer picks a different close camera for an ankle clip that has a roller, so the swap would change the view too |
| `side-lying-open-book` | The block is held between the knees, off the floor. Its text calls it one of three matching blocks |
| `foam-roller-banded-hip-traction` | Already a round support, and its text says foam roller |

## Check and redraw

```sh
node --test scripts/audit/round-bolster.test.mjs
node docs/motion-audit/round-bolster/sheets.mjs
```

The sheets need the two old motion files compiled into `dist/mock`.
