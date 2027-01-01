# Glute bridge: options for the top position

**Status: waiting for a pick.** Nothing in `motions/` has changed. The three prototypes in [`bridge-top-position/`](bridge-top-position/) keep the phases, cues, timing and highlights of [`glute-bridge`](../../motions/glute-bridge.json).

![Current and three options, side view at the start, mid-lift and top, then a three-quarter view of the top](bridge-top-position.jpg)

## Why the lower back arches now

`pelvis_anterior_tilt` stops at -95° in the rig schema, 5° past lying flat. A straight bridge needs the pelvis to tip about 21° past flat. The clip makes up the difference with 24° of lumbar extension, so the pelvis stays nearly level while the ribs slope up at 34°.

All three options go past that limit, so `make validate` rejects them until the minimum is widened. -120° covers every option. The compiler does not clamp the value.

## Measurements

Angles are authored degrees at the top. Distances are millimetres over every half frame. Negative heights are below the floor.

| | Current | A: straight line | B: tucked finish | C: lower lift |
| --- | --- | --- | --- | --- |
| Lumbar flexion, start to top | -2 to -24 | -2 to -2 | -2 to +8 | -2 to -2 |
| Hip flexion at the top | 19.5 | 0.5 | -8 | 19.4 |
| Knee flexion at the top | 96 | 84.7 | 85 | 95 |
| Pelvis past flat | 5 | 20.7 | 29.2 | 12 |
| Shoulder to hip / hip to knee slope | 20.9 / 24.5 | 21.1 / 21.1 | 21.1 / 21.1 | 12.3 / 31.1 |
| Hip joint height, start to top | 118 to 274 | 109 to 274 | 109 to 275 | 109 to 204 |
| Sole height | 0.0 to 4.8 | 0.0 | 0.0 | 0.0 |
| Foot travel | 7.3 | 0.0 | 0.0 | 0.0 |
| Upper back height | 3.7 to 10.8 | -1.6 to 2.0 | -2.4 to 2.3 | 1.4 to 2.1 |
| Upper back skin travel, median | 38 | 19 | 13 | 12 |
| Head height | 0.0 to 0.9 | -3.4 to 2.6 | -2.9 to 4.2 | 0.9 to 2.4 |
| Head skin travel, median | 19 | 27 | 25 | 10 |
| Contact events, arm depth | none, 0 | none, 0 | none, 0 | none, 0 |

Each option pins both feet with `floor_pins`. The start also settles by about 9 mm so the back and hips rest on the floor, which they do not do now. The fuller, female and softer-torso builds pass `check_figure_builds.mjs` on all three.

## Compile a prototype

Copy an option to a scratch folder as `glute-bridge-option-a.json`, then:

```sh
blender --background --python-exit-code 1 --python scripts/compile_motion.py -- --rig dist/base-figure.blend --schema schemas/rig-schema.json --motions-dir <scratch> --out-dir dist/motions --only glute-bridge-option-a
```
