# Bridge top position

**Decision: option A, the straight line.** Ten bridges now finish the lift at the hips. The lower back keeps the angle it starts with, where it used to arch to between 14° and 24° of extension. `pelvis_anterior_tilt` may now go to -120°.

[`glute-bridge`](#glute-bridge) · [`banded-hip-abduction-bridge`](#banded-hip-abduction-bridge) · [`bridge-march`](#bridge-march) · [`long-lever-heel-bridge`](#long-lever-heel-bridge) · [`hamstring-bridge-walkout`](#hamstring-bridge-walkout) · [`eccentric-slider-hamstring-curl`](#eccentric-slider-hamstring-curl) · [`banded-glute-bridge`](#banded-glute-bridge) · [`wall-bridge`](#wall-bridge) · [`hip-flexion-twist-bridge`](#hip-flexion-twist-bridge) · [`balance-platform-band-bridge`](#balance-platform-band-bridge)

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
| `balance-platform-band-bridge` | -14 to -2 | 45.0 to 0.4 | 40 to 19, rocking | 299 to 341 |

The walkout still steps each heel out 249 mm and the sliders still travel 221 mm.

[`bridge-top.test.mjs`](../../scripts/audit/bridge-top.test.mjs) checks every half frame: the lower back, the straight line at the top, planted heels, knees over feet, upper back and head on the floor, and shoulders that stay in place. It also adds up how far the upper back skin slides along the floor, with a limit of 20 mm. All ten old clips fail it.

| Clip | Upper back slide, before | After |
| --- | --- | --- |
| `banded-glute-bridge` | 55 | 19 |
| `wall-bridge` | 46 | 19 |
| `hip-flexion-twist-bridge` | 81 | 18 |
| `balance-platform-band-bridge` | 83 | 20 |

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

The knees still press out against the band, by 70 mm each, over flat feet. They start 37 mm closer to the midline than before and reach 240 mm at the top, where they used to reach 280 mm with the ankles rolled 21°. The ankles now roll 14°. The arms used to swing up with the trunk. They now [rest on the floor](#resting-arms).

![banded-glute-bridge before and after](bridge-top-banded-glute-bridge.jpg)

### wall-bridge

Both feet are on the floor beside the wall, so the straight line works here as it does in `glute-bridge`. The hands stay on the floor.

![wall-bridge before and after](bridge-top-wall-bridge.jpg)

### hip-flexion-twist-bridge

The knee lift and roll keep their shape. The head and both feet now rest on the floor at the start, where the head used to sit 10 mm up. Only the left heel is pinned, because the right foot leaves the floor. The pelvis rolls on the floor during the twist, which the drift check still reads as 28 mm of seat travel. It read 23 mm before.

![hip-flexion-twist-bridge before and after](bridge-top-hip-flexion-twist-bridge.jpg)

### balance-platform-band-bridge

**Decision: option A, the straight line, with the feet 120 mm further along the platform.** The platform raises the feet 223 mm. In the old position, a straight line would need the pelvis past its -120° limit.

![The old clip and three options, side view at the start, mid-lift and top, then a three-quarter view of the top](bridge-top-platform-options.jpg)

Option B kept the feet in place and stopped with 29° of hip bend. Option C moved them 80 mm and stopped with 11°.

![balance-platform-band-bridge before and after](bridge-top-balance-platform-band-bridge.jpg)

The finished clip differs from the option sheet in two ways:

- **Neck.** It bends 45° at the top, 5° inside its limit, where the prototype used 48°. The head tips 6° towards the chest during the lift and the upper back rounds by 3° to share the bend.
- **Heels.** The prototype slid its heels along the platform as the soles came down. They now rock in place, with 3 mm of slide. The toes start 14° off the platform, because the ankle reaches its limit before the sole is flat.

The pelvis reaches -119.7° at the top, just inside its limit. The trunk is steeper than in the other clips, so the shoulder joint rolls 24 mm over the upper back. The test allows 26 mm here and 20 mm elsewhere. The heels have no pin, because a pin would stop them rocking.

## Resting arms

In three of these bridges the arms still hung in the air for the whole clip, with the hands 13 to 23 cm up. They now rest on the floor with the palms down. The upper arm slopes down from the shoulder, the elbow and forearm take the weight, and the hands stay put as the hips lift.

Lowest skin of each part, in millimetres from the floor, over every key, frame and half frame. Both arms are included, and a negative number is inside the floor. Slide is how far the joint moves along the floor.

| Clip | Part | Before | After |
| --- | --- | ---: | ---: |
| `banded-glute-bridge` | Upper arm | 41.5 to 48.3 | 4.5 to 6.9 |
| | Forearm at the elbow | 105.7 to 118.0 | -3.8 to -2.8 |
| | Palm | 222.4 to 234.7 | -1.8 to -0.8 |
| | Wrist slide | 16.5 | 2.4 |
| `balance-platform-band-bridge` | Upper arm | 40.8 to 48.8 | 2.1 to 6.2 |
| | Forearm at the elbow | 94.4 to 117.2 | -4.0 to -2.5 |
| | Palm | 177.1 to 211.1 | -2.5 to -1.0 |
| | Wrist slide | 19.2 | 2.7 |
| `hip-flexion-twist-bridge` | Upper arm | 29.2 to 52.0 | 4.2 to 8.1 |
| | Forearm at the elbow | 64.7 to 93.1 | -4.1 to -2.8 |
| | Palm | 128.8 to 157.5 | -2.1 to -0.2 |
| | Wrist slide | 16.6 | 3.5 |

- **Two clips rest the arms beside the body**, about 25° out from the trunk. Their text does not mention the arms.
- **The twist bridge keeps its arms out to the sides**, about 78° from the trunk. Its setup says "your arms out to the sides", so only the height changed. The elbows slide up to 12 mm as the hips rise.
- **The shoulder blades take up the roll.** The shoulders move up to 2 cm over the upper back as the hips rise. The shoulder blades draw down by up to 5° in the banded bridge and 9° in the platform bridge, which keeps the hands still.
- **The platform bridge sits up to 3 mm further toward the head at the top.** Without that, the upper back slid 21 mm, over the 20 mm limit.

The text is unchanged. The sheets [above](#before-and-after) show these three clips before this change. The same [test file](../../scripts/audit/bridge-top.test.mjs) now checks the arms, and all three old clips fail.

![banded-glute-bridge before and after: the arms come down to the floor beside the body](bridge-arms-banded-glute-bridge.jpg)

![balance-platform-band-bridge before and after: the arms come down to the floor beside the body](bridge-arms-balance-platform-band-bridge.jpg)

![hip-flexion-twist-bridge before and after: the arms come down to the floor out to the sides](bridge-arms-hip-flexion-twist-bridge.jpg)

## Teaching text

Four clips were reworded to match their new poses. The text is still a draft.

- **`long-lever-heel-bridge`** now asks for a low, straight line from shoulders to knees. It used to say the knees keep the same bend, which changes by 9°.
- **`hamstring-bridge-walkout`** now asks for a straight line that lowers as the heels go out. It used to ask for high hips, which sit 69 mm lower at the far end.
- **`wall-bridge`** now says "Lower your hips slowly to the floor." It used to say "Set the spine down gradually", but the lower back no longer bends on the way down.
- **`balance-platform-band-bridge`** now asks for both heels on the platform in its setup. It used to ask for both feet, but the toes start off the surface.
