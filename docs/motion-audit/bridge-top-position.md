# Bridge top position

**Decision: option A, the straight line.** Six bridges now finish the lift at the hips. The lower back keeps the angle it starts with, where it used to arch to 24° of extension. `pelvis_anterior_tilt` may now go to -120°.

[`glute-bridge`](#glute-bridge) · [`banded-hip-abduction-bridge`](#banded-hip-abduction-bridge) · [`bridge-march`](#bridge-march) · [`long-lever-heel-bridge`](#long-lever-heel-bridge) · [`hamstring-bridge-walkout`](#hamstring-bridge-walkout) · [`eccentric-slider-hamstring-curl`](#eccentric-slider-hamstring-curl)

## Why the lower back arched

`pelvis_anterior_tilt` stopped at -95° in the [rig schema](../../schemas/rig-schema.json), 5° past lying flat. A straight bridge needs the pelvis to tip about 21° past flat. The clips made up the difference with lumbar extension, so the pelvis stayed nearly level while the ribs sloped up. The new minimum is -120°. Nothing else in the schema changed.

## Options

![The old clip and three options, side view at the start, mid-lift and top, then a three-quarter view of the top](bridge-top-position.jpg)

Option B tucked the pelvis past the line, with the lower back at 8° of flexion. Option C also kept the lower back still, but stopped the lift 70 mm lower with 19° of hip bend left.

The prototype for A had a fault the sheet did not show. Its knees fell in to 37 mm from the midline during the lift, against 160 mm at the start, because a `foot` floor pin points the knee along the foot. The finished clips pin the heels instead and fit the leg angles, so the knees stay over the feet.

## Before and after

Angles are degrees at the top. Distances are millimetres over every half frame. Heel travel is how far the ankle joint moves while that heel is planted.

| Clip | Lumbar | Hip flexion | Heel travel | Hip joint height |
| --- | --- | --- | --- | --- |
| `glute-bridge` | -24 to -2 | 19.5 to 0.4 | 9 to 0 | 274 to 274 |
| `banded-hip-abduction-bridge` | -24 to -2 | 18.0 to 0.4 | 10 to 0 | 281 to 271 |
| `bridge-march`, standing leg | -24 to -2 | 19.5 to 0.4 | 0 to 0 | 274 to 274 |
| `long-lever-heel-bridge` | -24 to -2 | 1.9 to 0.2 | 20 to 0 | 277 to 184 |
| `hamstring-bridge-walkout`, heels in | -24 to -2 | 21.6 to 0.5 | 0 to 0 | 271 to 293 |
| `hamstring-bridge-walkout`, heels out | -24 to -2 | 1.4 to 0.3 | 0 to 0 | 271 to 224 |
| `eccentric-slider-hamstring-curl`, top | -24 to -2 | 17.8 to 0.4 | 0 to 0 | 274 to 277 |
| `eccentric-slider-hamstring-curl`, heels out | -13 to -2 | 3.5 to 0.2 | 0 to 0 | 201 to 173 |

The walkout still steps each heel out 249 mm and the sliders still travel 221 mm.

[`bridge-top.test.mjs`](../../scripts/audit/bridge-top.test.mjs) checks every half frame: the lower back, the straight line at the top, planted heels, knees over feet, upper back and head on the floor, and shoulders that stay in place. All six old clips fail it.

### glute-bridge

One added key halfway through the lift, and one through the lowering, keep the shoulders and head from sliding as the hips move. The shoulder joints move 18 mm along the floor, where they used to move 39 mm. The [drift check](../../scripts/audit/drift.mjs) reads 20.9 mm at the head, just over its 20 mm review mark.

![glute-bridge before and after](bridge-top-glute-bridge.jpg)

### banded-hip-abduction-bridge

This clip has the same two added keys, and the drift check reads 20.4 mm. The feet stay flat as the knees press out. They used to roll 12° onto their outer edges, which the clip's own teaching text warns against.

![banded-hip-abduction-bridge before and after](bridge-top-banded-hip-abduction-bridge.jpg)

### bridge-march

Only the standing heel is pinned. The raised thigh reaches the same angle in space, so its hip flexion reads 66° where it used to read 82°.

![bridge-march before and after](bridge-top-bridge-march.jpg)

### long-lever-heel-bridge

With the heels this far out, a straight line from shoulders to knees is a low line. The knees go from 42° to 33° as the hips rise, because the heels no longer slide.

![long-lever-heel-bridge before and after](bridge-top-long-lever-heel-bridge.jpg)

### hamstring-bridge-walkout

The line stays straight at every stop, so the hips come down 69 mm as the heels walk out. One hip bends up to 8° in the middle of a step. The pin passes to the landing heel one frame after it lands.

![hamstring-bridge-walkout before and after](bridge-top-hamstring-bridge-walkout.jpg)

### eccentric-slider-hamstring-curl

The heels ride 12 mm up on the discs, so this clip keeps `floor` grounding and has no heel pins.

![eccentric-slider-hamstring-curl before and after](bridge-top-eccentric-slider-hamstring-curl.jpg)

## Teaching text to review

The cues and teaching text have not changed. Two clips now differ from theirs.

- **`long-lever-heel-bridge`** says "Your knees keep the same slight bend as your hips rise and fall." The bend now changes by 9°.
- **`hamstring-bridge-walkout`** says "Keep hips high" at the far end and "Your hips stay level as you step." The hips stay level side to side but sit 69 mm lower with the heels out.
