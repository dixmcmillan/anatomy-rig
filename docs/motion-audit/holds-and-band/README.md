# Readable holds and a band that stays in front of the chest

Three clips, one fault each. Two showed a one-word cue for a third of a second. One drew its band through the chest. Poses changed only in the pull-apart.

## Turkish get-up: each position holds for a second

The get-up is taught as a series of positions, each one owned before the next move. [`turkish-get-up`](../../../motions/turkish-get-up.json) paused at each for 0.33 to 0.38 s, so "Pause." and "Balance." flashed by. The [cue timing review](../../research/cue-timing.md#still-under-half-a-second) counted nine cues under half a second here and could not fix them with text, because a [test](../../../scripts/tests/test_cue_timing_floor_transitions.py) keeps each position's text the same on the way up and the way down.

Every position now holds for 1 s, the same as the forearm hold in [`kettlebell-get-up-to-elbow`](../../../motions/kettlebell-get-up-to-elbow.json). Only key times moved. No pose, contact, label, cue or highlight changed, and the order is the same. The clip runs 33.08 s instead of 26.25 s.

![The ten held positions with their captions, in order](turkish-get-up-holds.jpg)

| Position | Cue | Starts at, before (s) | Hold, before (s) | Starts at, after (s) | Hold, after (s) |
| --- | --- | ---: | ---: | ---: | ---: |
| Bell over right shoulder | Steady. | 0 | 0.33 | 0 | 1 |
| Left forearm | Pause. | 2 | 0.33 | 2.67 | 1 |
| Tall sit | Pause. | 3.5 | 0.33 | 4.83 | 1 |
| Three points | Balance. | 7.5 | 0.33 | 9.5 | 1 |
| Half kneel | Balance. | 10.17 | 0.38 | 12.83 | 1 |
| Stand tall | Keep reaching up. | 12.75 | 0.75 | 16.04 | 1 |
| Half kneel | Balance. | 15.71 | 0.38 | 19.25 | 1 |
| Three points | Balance. | 18.42 | 0.33 | 22.58 | 1 |
| Tall sit | Pause. | 22.42 | 0.33 | 27.25 | 1 |
| Left forearm | Pause. | 23.92 | 0.33 | 29.42 | 1 |
| Finish | Rest the back on the floor… | 25.92 | 0.33 | 32.08 | 1 |

Standing and the final rest were not among the nine. They hold for a second too, so the top is not the shortest stop and the way down still mirrors the way up to the frame. The [seat and heel test](../../../scripts/audit/resting-parts.test.mjs) and the [kettlebell test](../../../viewer/test/kettlebell_mesh.test.mjs) rely on that mirror. Both look up moments by time or frame, so their numbers moved with the keys. The two 0.21 s stops at the top of the hip lift keep the cue they share with the lift.

Every movement still arrives at a hold at full speed and leaves it the same way, as before. A longer hold makes that stop easier to see.

### Balance and drift

`node scripts/audit/drift.mjs turkish-get-up` prints the same ten slide leads with the same distances, and two balance leads it did not print before: 97.5 mm during Pivot left shin and 48.2 mm during Sweep through. Neither is new. Reading the balance at every half frame gives the same 32 stretches over the 40 mm limit before and after, with the same lengths and peaks, and none falls inside a held position. The scan drops a lead shorter than 0.25 s, and it splits a lead at any key whose time is not an exact half frame. The shift moved two keys onto exact half frames, so two stretches of 0.33 and 0.35 s are no longer split in two.

## Standing hamstring sweep: the opening stance holds

"Steady." opened each loop of [`standing-hamstring-sweep`](../../../motions/standing-hamstring-sweep.json) for 0.33 s. The stance now holds for 0.75 s and the loop runs 4.17 s instead of 3.75 s. Only key times moved.

The other choice was to drop the word and share a cue with the hinge that follows. That leaves 0.83 s for the first cue, which is three words at the reading limit of four a second, and the stance that the Learn text asks for ("Finish with both arms at your sides and the right toes still up") would still pass in a third of a second. With the hold, each rep starts from a position a learner can see.

## Band pull-apart: the band stops at the chest

The band is drawn straight from hand to hand. [`band-pull-apart`](../../../motions/band-pull-apart.json) ended with the hands almost level with the shoulder joints, so the band ran through the chest from 1.5 to 2.75 s, up to 30 mm deep.

The end of the pull changed by two angles on each side: shoulder abduction from 76° to 73° and shoulder flexion from 25° to 60°. That moves each hand 32 mm forward and 28 mm up. The band now comes to rest 6 mm in front of the chest. The elbows keep their 9° bend.

![From the side, from above and halfway through the pull, before at left and after at right](band-pull-apart.jpg)

| | Before | After |
| --- | ---: | ---: |
| Closest the band's surface comes to the chest | 29.8 mm inside | 5.9 mm in front |
| Samples with the band inside the chest, of 241 | 61 | 0 |
| Wrist against the shoulder joint at the end of the pull | 18 mm below | 1 mm above |
| Lowest the hands dip on the way out | 177 mm | 71 mm |
| Thumb at the end of the pull | 59° from upright | 24° from upright |
| Distance between the hands at the end | 1,422 mm | 1,418 mm |

The same two angles fixed more than the band. The hands used to sink well below the shoulders halfway out and the fists rolled palm down. They now stay near shoulder height with the thumbs up, as the setup text says.

Clearance is from the surface of the 24 mm band to the nearest skin of the trunk, at every baked frame and half frame.

| Time (s) | 0 | 0.5 | 1 | 1.25 | 1.5 | 1.75 | 2 | 2.25 | 2.5 | 2.75 | 3 | 3.5 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before (mm) | 414 | 358 | 184 | 75 | −3 | −29 | −30 | −30 | −23 | −3 | 43 | 184 | 312 | 414 |
| After (mm) | 414 | 373 | 235 | 145 | 65 | 18 | 6 | 11 | 29 | 65 | 115 | 235 | 338 | 414 |

The [band test](../../../scripts/audit/band-chest.test.mjs) repeats the measurement. It fails on the old clip at 1.5 s.

## How these were watched

Each clip played at 1× in the viewer in headless Chromium with drawing on: the whole clip once, then every phase looped twice. The caption on screen matched the source at every step and the clip clock never advanced more than 0.05 s between frames. Software rendering ran five to ten times slower than real time, so this shows what appears and for how long on the clip clock. It cannot show whether a person reads a caption comfortably at full speed.
