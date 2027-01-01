# Six curls balanced on the seat

**Waiting for a pick. No motion has changed yet.** This is batch P1 of the [second pass](../library-coverage.md#second-pass-every-lead-viewed). Two clips are rendered, because they differ most in kind. The other four follow from the same choice.

| Clip | Recommended | Why |
| --- | --- | --- |
| `hollow-ankle-taps` | **C** | Same curl as A, and the fingers still reach the ankle. One phrase of text changes. |
| `supine-straight-knee-hip-flexion-pails-rails` | **B** | No text asks for a lift, and its bent-knee partner already lies with the head and shoulders down. |
| `pilates-double-leg-stretch` | **A** | "Stay curled." |
| `pilates-single-straight-leg-stretch` | **A** | "Hold a chest curl" |
| `pilates-hundred` | **A** | "Keep the chest lifted." |
| `self-resisted-hamstring-hold-relax` | **A**, smaller | "with the shoulders slightly raised" |

- **A** is the medium curl from the [supine curl repair](../supine-curl-support/README.md). The pelvis tips back about as far as the low back rounds, so the low back and lower ribs rest while the head and shoulders stay up.
- **B** rests the head and shoulders on the floor.
- **C** is A with the heels drawn in. It applies to the ankle taps only.

Gaps are mm above the floor, over every half frame of the baked clip. "Gap under the ribs" is the lowest skin of the rib cage and shoulder blades. "Off balance" is how far the centre of mass is outside everything that touches.

## Hollow ankle taps

| | Current | A | B | C |
| --- | ---: | ---: | ---: | ---: |
| Gap under the ribs | 55 to 105 | 3 to 7 | 0 to 10 | 5 to 9 |
| Low back, rounded | 6° to 24° | 20° | 0° to 20° | 20° |
| Off balance | 32 to 100 | 0 | 0 | 0 |
| Neck (limits: 50° flexion, 45° extension) | 2° flexion | 6° flexion | 8.5° extension to 6° flexion | 6° flexion |
| Head height | 280 to 467 | 216 to 286 | 1 to 286 | 218 to 288 |
| Fingers to ankle in the reach | 2 | 93 | 93 | 2 |
| Knee bend | 92° | 92° | 92° | 109° |

![The current ankle taps and three options](hollow-ankle-taps.jpg)

The audit listed this clip at 64. The gap is really 105 during the reach. The scan ignores anything over 80.

The current pose reaches the ankle only by sitting up off the floor. With the ribs down, the shoulders are lower and a straight arm stops at mid-shin. C brings the thighs 10° and the knees 17° further in to make up the difference.

## Supine straight-knee hip flexion PAILs/RAILs

| | Current | A | B |
| --- | ---: | ---: | ---: |
| Gap under the ribs | 77 to 79 | 8 | 0 to 1 |
| Low back, rounded | 15° | 13° | 0° |
| Off balance | 82 to 97 | 0 | 0 |
| Neck (limits: 50° flexion, 45° extension) | 9° extension | 8° flexion | 8.5° extension |
| Head height | 250 to 252 | 179 | 1 to 2 |

![The current straight-knee hold and two options](supine-straight-knee-hip-flexion-pails-rails.jpg)

There is no third option here. A bigger curl would tip the pelvis further and arch the left hip more to keep that leg on the floor. A already needs 13° of hip extension on that side. The right leg keeps the same line in all three, and the free left arm now rests on the floor.

## What each clip's text asks for

"Untrue" lists every line in the clip that the option would contradict.

| Clip | Asks for | Untrue under A | Untrue under B |
| --- | --- | --- | --- |
| `hollow-ankle-taps` | A or C: "curl up from just below the ribs", "Stay lifted." | None. The name says "Taps", but the hand would not touch the ankle. | "Hand to thigh. Stay lifted." (2.6 and 7.4 s) |
| `supine-straight-knee-hip-flexion-pails-rails` | Neither. "Hold the outer thigh with a long knee" fits both. | None | None |
| `pilates-double-leg-stretch` | A: "Curl up with both hands on the shins", "Stay curled." | None | Both of those lines |
| `pilates-single-straight-leg-stretch` | A: "Hold a chest curl and cradle the raised calf" | None | That line |
| `pilates-hundred` | A: "Hold a curl with straight legs raised", "Keep the chest lifted." | None | Both of those lines |
| `self-resisted-hamstring-hold-relax` | A: "Lie on your back with the shoulders slightly raised" | None | That line, and "with your shoulders slightly raised" in the setup |

**Under C**, one line in `hollow-ankle-taps` becomes untrue: "Lie with both legs up at 90/90". Suggested: "Lie with both legs up, heels drawn in a little".

## The four clips not rendered

A quick trial of A on one or two key poses each, without baking:

| Clip | Gap under the ribs | Off balance | Low back | What else has to move |
| --- | ---: | ---: | ---: | --- |
| `pilates-double-leg-stretch` | 51 → 9 | 145 → 0 | 20° | Knees 6° closer in the gather, so the hands still meet the shins |
| `pilates-single-straight-leg-stretch` | 53 → 8 | 100 → 0 | 20° | Raised leg 4° closer, so both hands still hold the calf |
| `pilates-hundred` | 44 → 2 | 30 → 0 | 20° | Arms about 8° higher, so they still pump just above the mat |
| `self-resisted-hamstring-hold-relax` | 41 → 4 | 92 → 0 | 9° | Arms refitted to the same hold. The left leg stays down, so the curl is smaller. |

## When the pick is applied

- **A or B on the ankle taps** needs [hand-clearance.test.mjs](../../../scripts/audit/hand-clearance.test.mjs) changed, because it requires the fingers on the ankle. B would also fail its limit on ankle movement (4.9 against 4).
- **B on the ankle taps** also needs a pin on the thigh. The steadying hand drifts 21 away during the lift.
- **Research notes** quote some old angles: 5° low back in the [Hundred](../../research/r5-breathing-and-gaze.md), 65° hips in the [straight-leg stretch](../../research/cue-timing-pilates-yoga-ballet.md), and, under A only, 112° in the [PAILs clip](../../research/cue-timing-pails-rails.md).
- **The Hundred's timing test** expects exactly 12° at the shoulder on each pump, so it has to follow the arms.

Measured on the Original figure and judged from stills, not live playback.
