# Bridge top position

**Decision: option A, the straight line.** Nine bridges now finish the lift at the hips. The lower back keeps the angle it starts with, where it used to arch to between 14° and 24° of extension. `pelvis_anterior_tilt` may now go to -120°.

[`glute-bridge`](#glute-bridge) · [`banded-hip-abduction-bridge`](#banded-hip-abduction-bridge) · [`bridge-march`](#bridge-march) · [`long-lever-heel-bridge`](#long-lever-heel-bridge) · [`hamstring-bridge-walkout`](#hamstring-bridge-walkout) · [`eccentric-slider-hamstring-curl`](#eccentric-slider-hamstring-curl) · [`banded-glute-bridge`](#banded-glute-bridge) · [`wall-bridge`](#wall-bridge) · [`hip-flexion-twist-bridge`](#hip-flexion-twist-bridge)

**Waiting for a pick:** [`balance-platform-band-bridge`](#balance-platform-band-bridge-options). Its feet are raised, so the straight line needs a different foot position.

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
| `banded-glute-bridge` | -14 to -2 | 21.2 to 0.4 | 6 to 0 | 242 to 272 |
| `wall-bridge` | -15 to -2 | 22.6 to 0.4 | 0 to 0 | 243 to 277 |
| `hip-flexion-twist-bridge` | -17 to -2 | 19.0 to 0.4 | 0 to 0 | 276 to 278 |

The walkout still steps each heel out 249 mm and the sliders still travel 221 mm.

[`bridge-top.test.mjs`](../../scripts/audit/bridge-top.test.mjs) checks every half frame: the lower back, the straight line at the top, planted heels, knees over feet, upper back and head on the floor, and shoulders that stay in place. It also adds up how far the upper back skin slides along the floor, with a limit of 20 mm. All nine old clips fail it.

| Clip | Upper back slide, before | After |
| --- | --- | --- |
| `banded-glute-bridge` | 55 | 19 |
| `wall-bridge` | 46 | 19 |
| `hip-flexion-twist-bridge` | 81 | 18 |

The first six clips slide 11 mm or less at the upper back.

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

### banded-glute-bridge

The knees still press out against the band, by 70 mm each, over flat feet. They start 37 mm closer to the midline than before and reach 240 mm at the top, where they used to reach 280 mm with the ankles rolled 21°. The ankles now roll 14°. The arms keep their direction in the room. They used to swing up with the trunk.

![banded-glute-bridge before and after](bridge-top-banded-glute-bridge.jpg)

### wall-bridge

Both feet are on the floor beside the wall, so the straight line works here as it does in `glute-bridge`. The hands stay on the floor.

![wall-bridge before and after](bridge-top-wall-bridge.jpg)

### hip-flexion-twist-bridge

The knee lift and roll keep their shape. The head and both feet now rest on the floor at the start, where the head used to sit 10 mm up. Only the left heel is pinned, because the right foot leaves the floor. The pelvis rolls on the floor during the twist, which the drift check still reads as 28 mm of seat travel. It read 23 mm before.

![hip-flexion-twist-bridge before and after](bridge-top-hip-flexion-twist-bridge.jpg)

## balance-platform-band-bridge options

**Status: waiting for a pick.** The clip in `motions/` has not changed. The platform raises the feet 223 mm. With the feet where they are now, a straight line would need the pelvis past its -120° limit. At the limit, the hips still have 11° of bend.

![The current clip and three options, side view at the start, mid-lift and top, then a three-quarter view of the top](bridge-top-platform-options.jpg)

| | Now | A: straight line | B: same feet | C: between |
| --- | --- | --- | --- | --- |
| Feet moved along the platform | | 120 mm | 0 | 80 mm |
| Lumbar at the top | -14 | -2 | -2 | -2 |
| Hip flexion at the top | 45 | 0.4 | 29 | 11 |
| Hip joint height at the top | 299 | 344 | 279 | 319 |
| Toes lifted at the start | 10° | 17° | 7° | 14° |
| Neck flexion at the top (limit 50) | 26 | 48 | 37 | 46 |
| Heel height from the platform | -22 to 3 | 0 to 2 | 0 to 1 | 0 to 1 |
| Upper back and head gap from the floor | 0 to 54 | 1 to 2 | 1 to 2 | 1 to 2 |
| Largest slide, upper back or head | 46 | 24 | under 20 | 21 |

A is the recommendation because it matches the other nine. It starts on the heels, since the ankle reaches its limit before the sole is flat, and the neck is close to its limit at the top. B is the gentlest on the neck but the hips stop well short. Each option is a complete clip in [`bridge-top-platform/`](bridge-top-platform/). The chosen file replaces `motions/balance-platform-band-bridge.json`.

If A or C is picked, the setup should say "both heels" instead of "both feet", because the toes start off the platform.

## Teaching text

Three clips were reworded to match their new poses. The text is still a draft.

- **`long-lever-heel-bridge`** now asks for a low, straight line from shoulders to knees. It used to say the knees keep the same bend, which changes by 9°.
- **`hamstring-bridge-walkout`** now asks for a straight line that lowers as the heels go out. It used to ask for high hips, which sit 69 mm lower at the far end.
- **`wall-bridge`** now says "Lower your hips slowly to the floor." It used to say "Set the spine down gradually", but the lower back no longer bends on the way down.
