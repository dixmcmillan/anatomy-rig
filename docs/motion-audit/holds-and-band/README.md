# Readable holds and a band that stays in front of the chest

Three clips, one fault each. Two showed a one-word cue for a third of a second. One drew its band through the chest. Poses changed only in the pull-apart.

A [follow-up](#follow-up-settled-holds-a-readable-hinge-and-level-hands) eased the get-up into and out of its holds, gave the sweep's hinge more time and levelled the hands in the pull-apart. The times in the first three sections are from before it.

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

## Follow-up: settled holds, a readable hinge and level hands

Watching the three clips at 1× left three things that did not look coached. The get-up stopped dead at each held position. The sweep showed "Hinge" for half a second. The hands in the pull-apart sank below the shoulders halfway out.

### How a clip moves between keys

The compiler and the viewer's solver blend each pair of neighbouring keys the same way. The later key names the easing for the whole segment: `smooth` (the default) starts and ends at rest, `linear` holds one speed, `ease_in` starts at rest and arrives at the segment's average speed, and `ease_out` leaves at twice the average and ends at rest. Every joint in the segment follows that one curve. Nothing starts at rest and ends at full speed, so a gradual start that meets a `linear` segment has to be written as extra waypoints.

### Turkish get-up: each move ramps up and ramps down

[`turkish-get-up`](../../../motions/turkish-get-up.json) is sampled at `linear` waypoints a few frames apart. Each move ran at the speed of its first segment from the first frame, and at the speed of its last segment until the frame it stopped.

Each of the 12 moves now has its speed multiplied by a ramp that rises from zero over its first 0.25 s and falls to zero over its last 0.25 s. The middle of the move plays exactly as before. A ramp covers what used to take 0.125 s, so each move is 0.25 s longer and the clip runs 36.08 s instead of 33.08 s.

A ramp is one waypoint per frame, each a straight blend of the two original keys around it. That adds 140 keys to the 186. No original key changed its pose, text or highlights, and every held position still lasts 1 s. At each original key that falls on a baked frame, the skin is within 0.001 mm of the old clip. The way down still mirrors the way up: mirrored frames differ by at most 0.7 mm, as they did before.

![Speed around each held position on the way up, before in grey and after in blue. The grey line steps straight to zero and the blue line ramps](turkish-get-up-easing.jpg)

Speed of the fastest point on the body in the last frame before a position is reached, and in the first frame after it is left, in mm/s:

| Position | Starts at, before (s) | Starts at, after (s) | Arriving, before | Arriving, after | Leaving, before | Leaving, after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bell over right shoulder | 0 | 0 | | | 108 | 9 |
| Left forearm | 2.67 | 2.92 | 114 | 10 | 371 | 31 |
| Tall sit | 4.83 | 5.33 | 227 | 19 | 200 | 17 |
| Top of the hip lift (0.21 s) | 6.83 | 7.58 | 87 | 7 | 163 | 14 |
| Three points | 9.5 | 10.5 | 160 | 13 | 226 | 19 |
| Half kneel | 12.83 | 14.08 | 213 | 17 | 244 | 20 |
| Stand tall | 16.04 | 17.54 | 303 | 25 | 303 | 25 |
| Half kneel | 19.25 | 21 | 244 | 20 | 213 | 17 |
| Three points | 22.58 | 24.58 | 226 | 19 | 160 | 13 |
| Top of the hip lift (0.21 s) | 26.04 | 28.29 | 163 | 14 | 87 | 7 |
| Tall sit | 27.25 | 29.75 | 200 | 17 | 227 | 19 |
| Left forearm | 29.42 | 32.17 | 371 | 31 | 114 | 10 |
| Finish | 32.08 | 35.08 | 108 | 9 | | |

The hand under the bell arrived at the top at 203 mm/s and now arrives at 17. The hips left the half kneel at 226 mm/s and now leave at 19.

**What the ramps do not fix.** The steps in speed between the original waypoints are still there once a ramp ends. The largest within half a second of a hold is 385 mm/s, and the largest in the clip is 530, both as before. Seven frames after the half kneel the hips go from 226 to 502 mm/s in one frame. Smoothing those means moving the waypoints inside each move, which this change leaves alone.

The three tests that look up moments by time or frame ([seat and heel](../../../scripts/audit/resting-parts.test.mjs), [cue timing](../../../scripts/tests/test_cue_timing_floor_transitions.py), [kettlebell](../../../viewer/test/kettlebell_mesh.test.mjs)) had their numbers moved to the same poses. No limit changed.

The main scan still flags nothing. `node scripts/audit/drift.mjs turkish-get-up` prints the same two balance leads and 11 slide leads where it printed 10. The free left hand's slide reads 21.3 to 22.7 mm where it read 20.6 and 20.9 mm, against a limit of 20. The hand follows the same path as before. The ramps put more samples on it, so the scan adds up slightly more of its length.

### Standing hamstring sweep: the hinge takes 0.75 s

"Hinge: Hips back." showed for 0.5 s, the shortest a cue is allowed and too short to read in practice. In [`standing-hamstring-sweep`](../../../motions/standing-hamstring-sweep.json) the hinge now takes 0.75 s and the loop runs 4.42 s instead of 4.17 s.

The extra time goes to the start of the hinge. It used to jump to speed, ease off, then jump again into the sweep. It now leaves the stance from rest and speeds up steadily until it meets the sweep, which is what a quarter second more allows at the sweep's own speed. Six waypoints on the old path carry the ramp. The three original keys keep their poses.

![Speed of the head through the hinge, before and after. The caption band is half as long again and the line climbs in even steps](standing-hamstring-sweep-hinge.jpg)

| Cue | Before (s) | After (s) |
| --- | ---: | ---: |
| Heel forward: Steady. | 0.75 | 0.75 |
| Hinge: Hips back. | 0.5 | 0.75 |
| Sweep: Scoop forward. | 0.71 | 0.71 |
| Rise: Swing both arms up. | 1.08 | 1.08 |
| Lower: Lower both arms. | 1.13 | 1.13 |

The largest step in head speed during the hinge was 332 mm/s and is now 175. The largest change in the whole loop is 433 mm/s, as before, in the rise.

### Band pull-apart: the hands stay at shoulder height

[`band-pull-apart`](../../../motions/band-pull-apart.json) blended straight from the start pose to the end pose. Both are level, but the rig's shoulder angles do not trace a level arc between them, so the hands sank 57 mm below the shoulder joints halfway out and again on the way back.

![Front and right side at 1 s and the end of the pull, before above and after below](band-pull-apart-level.jpg)

Three waypoints each way now keep the hand on a level arc. Shoulder flexion stays above 78° for three quarters of the arc and drops to 60° only at the end.

| Waypoint, share of the arc | Shoulder abduction | Shoulder flexion | Scapular protraction | Pull (s) | Return (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Start | 7° | 85° | 0° | 0 | 5 |
| Half | 39.4° | 82.4° | −4.5° | 0.83 | 3.34 |
| Three quarters | 55.8° | 78.3° | −6.8° | 1.24 | 2.84 |
| Nine tenths | 65.9° | 71.7° | −8.1° | 1.53 | 2.42 |
| End | 73° | 60° | −9° | 2 | 2 |

![Height of the hand against the shoulder joint through the loop, before and after](band-pull-apart-height.jpg)

| | Before | After |
| --- | ---: | ---: |
| Lowest the centre of the hand sits against its shoulder joint | 57.0 mm below | 1.3 mm above |
| Highest | 10.4 mm above | 10.4 mm above |
| Lowest the wrist sits against its shoulder joint | 57.0 mm below | 7.2 mm below |
| Closest the band's surface comes to the chest | 5.9 mm in front | 5.9 mm in front |
| Distance between the hands at the end | 1,418 mm | 1,418 mm |
| Elbow bend | 9° | 9° |
| Fastest point on the body | 524 mm/s | 541 mm/s |
| Largest change in speed between two frames | 44 mm/s | 88 mm/s |

The start and end poses are unchanged, so the band still stops 5.9 mm in front of the chest. The 71 mm in the earlier pull-apart table was read a different way. Measured as here, that clip is the "before" column.

With waypoints in the way, one `smooth` blend no longer covers the pull. Each direction now starts with `ease_in`, runs `linear` between waypoints and ends with `ease_out`, with the times chosen so the speeds nearly meet at each waypoint. The largest step left is the 88 mm/s in the table. The pull builds speed over 0.8 s and slows over its last half second. The return builds speed over 0.4 s and slows over its last 1.7 s.

The [band test](../../../scripts/audit/band-chest.test.mjs) now also checks that each hand stays within 20 mm of its shoulder joint. It fails on the old clip at 0.5 s.

### How the follow-up was watched

Each clip played at 1× in the viewer app in headless Chromium: the whole clip once, then every phase looped twice. Software rendering cannot keep up with real time here, so the page clock was stepped 30 times for each second of clip. The clip clock moved 0.030 to 0.035 s a step, and the caption on screen matched the source at every step. That shows each frame in order and how long each caption stays up. It is not a person watching at full speed.
