# Fifth pass: heels that floated lying down, and four clips that slid before they lifted

Part of the [library audit](../library-coverage.md). The fourth pass fixed the mechanical contact faults and listed the real ones it left because the repair was more than mechanical. This pass works through that list. Nine clips are repaired here. A tenth, `seated-shoulder-extension-pails-rails`, needs its legs re-posed and is offered as [options](../fifth-pass-options/README.md) instead.

The standard is a coach watching the clip at normal speed, not a number under a limit: a foot or hand that is meant to be on the floor is on it, it lifts before it travels, and nothing skims or hovers. Every changed clip was played at 1x, whole and with each phase looped, as well as measured.

Sizes are in mm, read at every key, frame and half frame. Left and right are the figure's. "Slide" is how far the touching skin travels in one contact, using the same reading as the library scan (skin within 6 mm of the floor counts as touching). A clean lift reads about 5, which is the skin rising through those 6 mm.

| Clip | Measure | Before | After |
| --- | --- | ---: | ---: |
| [`bent-knee-curl-up`](../../../motions/bent-knee-curl-up.json) | Long leg's heel above the floor | 9.5 | **0.8** |
| [`supine-quad-set`](../../../motions/supine-quad-set.json) | Long leg's heel above the floor | 8.7 to 12.4 | **0.6** |
| [`supine-heel-slide`](../../../motions/supine-heel-slide.json) | Long leg's heel above the floor | 8.7 to 15.6 | **0.6 to 0.7** |
| | Whole body rises and falls during the slide | 6.9 | **0.1** |
| [`short-arc-knee-extension`](../../../motions/short-arc-knee-extension.json) | Long leg's heel above the floor | 8.7 to 10.5 | **0.4** |
| [`supine-straight-knee-hip-flexion-pails-rails`](../../../motions/supine-straight-knee-hip-flexion-pails-rails.json) | Long leg's heel above the floor | 8.7 to 9.6 | **0.6 to 1.5** |
| [`forward-step-up`](../../../motions/forward-step-up.json) | Rear toes above the floor while planted | 3.9 to 6 | **-0.4 to 0.7** |
| | Rear toes slide, rising and landing | 23.8, 27.0 | **2.7, 2.9** |
| [`unloaded-step-and-hold`](../../../motions/unloaded-step-and-hold.json) | Left foot slide, stepping out, landing and stepping back | 28.7, 17.9, 28.1 | **5.8, 5.8, 5.2** |
| | Right foot slide, leaving and landing | 12.9 | **6.2** |
| | Largest change in the left ankle's step from one frame to the next | 36.7 | **6.5** |
| [`crawl-in-place`](../../../motions/crawl-in-place.json) | Knee slide, left and right | 39.6, 34.0 | **4.8** |
| | Hand slide | 23.7 | **4.3** |
| [`seated-hip-ir-liftoff`](../../../motions/seated-hip-ir-liftoff.json) | Right foot slide, leaving and landing | 54.4, 50.9 | **5.7, 5.6** |
| | Right sole below the floor as the pin lets go | 1.5 | **0.0** |

## Lying on the back, not on the head

![The long leg's heel in the five clips before and after, and the sliding heel through the heel slide](supine.jpg)

One cause explains four of the five. A clip with `"ground_contact": "floor"` is set down on its lowest point, whatever that is. These four share one lying pose, and in it the lowest point was the back of the head, the hands or the working heel. The back floated 5 to 12 above that, the seat 7 to 14 and the long leg's heel 9 to 16. In the heel slide the working heel also dipped between keys, so the whole figure rose and fell 7 with it.

The pose now lies on the back. The neck extends 2.2° less, both arms come 0.7° forward and the long leg's hip bends 0.2° less, so the head, the heel and the hands that rest all lie within 0.8 of the floor. The seat sits 1.8 up, which is the hollow under it.

| Clip | Also changed | Why |
| --- | --- | --- |
| `bent-knee-curl-up` | Bent leg's hip 42.7° to 43.3°, ankle -32° to -32.4° | Keeps its sole flat, 0.7 and 1.2 at the toes and heel |
| `supine-quad-set` | Working hip 2.4° at rest. In the hold, hip 0.2° and knee 3.2° (were -1° and 2°). One new key each way at 1.2 and 6.2 s | The calf lands before the heel lifts. The heel still lifts 10.5, as before |
| `supine-heel-slide` | Knee 61.1° and 99.5° at the keys (were 62° and 101°), ankle -33.2° at the deepest bend. 41 keys, was 5 | The heel follows the floor, 0.1 to 1.0 above it for the whole slide. It is as fast as before at its fastest (286 mm/s against 290) |
| `short-arc-knee-extension` | Working hip 17° to 18.2°, resting knee 39° to 40.3° | The heel rests 0.5 up and the thigh stays 0.5 to 1.0 off the roller. The heel lifts 278, was 267 |
| `supine-straight-knee-hip-flexion-pails-rails` | Only the long leg's hip, 0° to -0.5° | Its back was already down. Nothing else moved |

The start, end and held poses differ only by those fractions of a degree. Other supine clips share the lying pose and were not on the list. They are [left for a survey](#left).

## The step up: toes down until they leave

![The rear foot before and after from beside it, and the whole figure](forward-step-up.jpg)

The rear leg was posed at three keys, so between them the toes hung 4 to 6 above the floor and crept 24 forward and sideways as the body started to rise. A floor pin cannot hold them: it sets the height of the pelvis from a flat ankle and drops the figure 63.

The rear leg is now fitted key by key. The toes stay on their spot, bent 23° to 40° as the heel rises from 54 to 74, until the body has risen 13 (0.375 s). Then the foot lifts off and travels to the same top pose as before. On the way down it arrives above the spot and is set on it at 4.5 s. The heel starts 54 up, was 58. The top pose at 2 s is unchanged. The clip has 41 keys, was 3.

![One frame in two of real-time playback laid over each other, rising and lowering](forward-step-up-playback.jpg)

## The step and hold: a step with a top

![The stepping foot before and after, and the right foot lifting into the hold](unloaded-step-and-hold.jpg)

Each foot's pin let go at one key in mid air. The foot left along the floor (29 out, 28 back) and the step peaked in a point, where the foot and the whole body changed speed in one frame.

Each swing now runs on waypoints every 0.125 s along one smooth path. The left foot rises 7 in place, travels at up to 60 above the floor (was a 68 peak) and comes down onto its spot. The right foot leaves heel first into the knee raise and lands toes first. The rest of the body follows one smooth curve through the old mid-air pose instead of stopping there, so the pelvis changes its step by 3.3 from one frame to the next, was 18.5. The stance, the loaded poses and the hold are unchanged. The clip has 47 keys, was 14.

![Real-time playback of each phase laid over itself](unloaded-step-and-hold-playback.jpg)

## The crawl: the hip lifts the knee

![The crawl before and after from the front, the side and three quarters](crawl-in-place.jpg)

The thigh hangs straight down from the hip, so a knee that swings forward starts by moving along the floor: about 40 forward for the first 6 of height. It cannot lift first unless the hip above it rises, as in the [bird dog repair](../lift-before-travel/README.md).

In the first 0.2 s of each lift the pelvis now turns 3° to raise the lifting side's hip 12, and the lower back turns 3° the other way so the chest stays square. That lifts the knee 12 straight up. The hand rises 14 by bending the elbow. Only then do they swing forward, and they come back above their places and are lowered in the last 0.2 s.

| | Before | After |
| --- | ---: | ---: |
| Lifting hip above its resting height | 0 | 12 |
| Middle of the pelvis above its resting height | 0 | 5.7 |
| Shoulders rise or fall | 0.8 | 2.0 |
| Head | 0 | 1.7 lower |
| Planted knee and wrist move | under 0.1 | under 0.1 |
| Knee and hand at the top | 95, 102 | 104, 100 |

It still reads as a low, level crawl: the bird dog's hip rises twice as far. The start pose is unchanged. The pose at the top differs by the 3° turn. The clip has 33 keys, was 5.

![Real-time playback of each phase laid over itself](crawl-in-place-playback.jpg)

## The seated lift: up, then out, with the block still held

![The seated lift before and after from the front and from floor level](seated-hip-ir-liftoff.jpg)

The shin swung out while the sole was still on the floor. An earlier try lifted the knee first and failed, because that tips the block held between the knees. The measurements show why: the block's lower edge swings toward the right shin, 0.6 for 8 of knee height, and the clip had 0.3 of room.

Three changes make room and keep the block honest.

- **The right foot starts 17 further out** (ankle 150 from the midline, was 133), which leans the shin 2° away from the block. At rest the block now sits 1.0 into the right knee and 0.5 off the left, was 1.7 and 1.2.
- **The foot lifts 7 in place in the first 0.3 s**, then swings out and up to the same hold as before.
- **The hip's sideways angle is fitted at every waypoint** so the knees stay on the block.

| | Limit | Before | After |
| --- | ---: | ---: | ---: |
| Block off the left knee, at most | 2 | 1.2 | 1.4 |
| Block off the right knee, at most | 2 | 1.6 | 1.6 |
| Block inside either knee, at most | 2 | 1.7 | 1.6 |
| Rig check's block clear of the skin, at least | 0 | 1.9 | 1.9 |
| Largest change in the toes' step from one frame to the next | 4 | 0.7 | 2.6 |

The hold from 1.6 to 3.8 s is unchanged. The start differs by the foot's place. The free start pose is also written into the planted keys, so the sole no longer sinks 1.5 as the pin lets go. The clip has 36 keys, was 4.

![Real-time playback of the lift, the hold and the lowering laid over themselves](seated-hip-ir-liftoff-playback.jpg)

## Watched at normal speed

Each changed clip was played at 1x in headless Chromium, once through and then with each phase looped twice, and filmed from beside the contact. The software renderer drew 15 to 24 frames a second. After a start-up lag of about 0.2 s the clip clock kept pace with the wall clock: in the step up, 4.76 s of clip played in 4.76 s. The playback sheets above lay every second filmed frame of a loop over the others, so a path shows as a trail and even spacing means even speed.

- **Five supine clips.** The long leg lies still on the floor in every phase. In the heel slide the ankle band draws one straight line along the floor out and back and the trunk does not move.

  ![The heel slide's four phases in real-time playback](supine-heel-slide-playback.jpg)
- **`forward-step-up`.** The toes stay on one spot while the heel rises, then the foot leaves in one curve. Coming down it reaches back and is set on its toes. No pause at the lift-off.
- **`unloaded-step-and-hold`.** Each step is a rounded arch with the foot level. The right foot peels off heel first. The hold is still.
- **`crawl-in-place`.** Knee and hand go up, forward and back down in one movement with no stop at the top of the small lift. The hip band barely moves and the chest does not turn.
- **`seated-hip-ir-liftoff`.** The foot comes off the floor and then swings out. The start is gentler than before, when the swing was fastest in its first frames.

## Left

- **Other supine clips that share the lying pose** were not on the list and are unchanged: `supine-sciatic-knee-glide`, `supine-bent-knee-hip-flexion-pails-rails`, `modified-curl-up`, `pilates-single-leg-circle` and the supine distraction clips among them. They should be measured for the same cause. [Since measured and fixed.](../supine-rest/README.md)
- **`bent-knee-curl-up`** holds its arms 153 above the floor at rest, by design.
- **Waypoints are 0.1 to 0.125 s apart and linear**, so a limb changes speed in small steps at each one. Nothing shows at 1x, but the largest change from one frame to the next is larger than in the old three-key curves: 5.2 against 2.4 in the heel slide, and 8.3 against 2.6 at the crawl's knee.

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/supine-rest.test.mjs scripts/audit/lift-before-sliding.test.mjs
node scripts/audit/drift.mjs bent-knee-curl-up supine-quad-set supine-heel-slide short-arc-knee-extension \
  supine-straight-knee-hip-flexion-pails-rails forward-step-up unloaded-step-and-hold crawl-in-place seated-hip-ir-liftoff
```

The six tests in `supine-rest.test.mjs` and the six added to `lift-before-sliding.test.mjs` fail on the old clips. Two cue timing tests found the crawl's and the quad set's keys by position and now find them by time and by phase.
