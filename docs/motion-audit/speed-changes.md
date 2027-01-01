# Sudden speed changes, settled

**15 of the 18 clips the [second pass](library-coverage.md#what-stays-unclear) could not judge are fixed here. One was already fixed, and two are left as they are.** The kickstand deadlift, [left over from an earlier batch](floating-knees-sudden-starts.md#follow-up-a-sudden-stop-and-an-elbow-twitch), is fixed too. Held poses, phases, cues and teaching text are unchanged.

![Speed over time for each fixed clip. The grey spikes and steps at the marked times are gone from the blue lines](speed-changes.jpg)

In the lateral ape step the grey line looks level at 3 s, but the head was reversing from down to up in one frame. It now slows to the bottom first.

## Every clip

"Change" is the largest change in speed of any point on the body between two baked frames, within one frame of the lead. "Peak" is the top speed in the part of the clip charted above. Both are in mm/s.

| Clip | Lead (s) | Verdict | Change before | After | Peak before | After | What changed |
| --- | ---: | --- | ---: | ---: | ---: | ---: | --- |
| `seated-knee-cars` | 0 | Twitch, fixed | 1,240 | 9 | 620 | 54 | Shin turn written at the first and last key |
| `quadruped-bench-shoulder-stretch` | 0 | Twitch, fixed | 1,109 | 8 | 555 | 77 | Collarbone lift written at the first and last key |
| `turkish-get-up` | 12.08 | Jolt, fixed | 1,354 | 480 | 2,007 | 1,339 | 12 keys moved by up to 0.04 s |
| `standing-overhead-shelf-reach` | 6 | Jolt, fixed | 1,187 | 304 | 2,276 | 1,572 | Waypoints, lift and lower |
| `repulse-monkey` | 4.2 | Jolt, fixed | 1,110 | 327 | 1,565 | 1,795 | Waypoints, whole form |
| `separate-heaven-and-earth` | 1.5 | Jolt, fixed | 1,057 | 230 | 809 | 894 | Waypoints, both sides |
| `standing-hamstring-sweep` | 0.83 | Jolt, fixed | 1,004 | 407 | 2,577 | 2,577 | Waypoints, hinge to lower |
| `pilates-saw` | 3.75 | Jolt, fixed | 987 | 262 | 1,837 | 1,399 | Waypoints, both sides |
| `supine-to-prone-segmental-roll` | 11.13 | Jolt, fixed | 955 | 307 | 1,307 | 905 | Waypoints, whole roll |
| `pilates-double-leg-stretch` | 3.5 | Jolt, fixed | 790 | 299 | 1,965 | 1,381 | Waypoints, reach and circle |
| `lateral-ape-step` | 3 | Jolt, fixed | 888 | 275 | 981 | 1,106 | Waypoints, 2.67 to 3.33 s |
| `eight-direction-star-excursion` | 6.75 | Jolt, fixed | 897 | 240 | 890 | 843 | Waypoints, first five directions |
| `cloud-hands` | 0.6 | Jolt, fixed | 856 | 345 | 1,106 | 1,239 | Waypoints, whole form |
| `pilates-single-straight-leg-stretch` | 0.5 | Jolt, fixed | 848 | 309 | 1,223 | 1,253 | Waypoints, both switches |
| `bench-sit-to-stand` | 2.29 | Jolt, fixed | 797 | 126 | 1,110 | 628 | Waypoints, stand and sit |
| `warrior-ii-to-reverse-warrior` | 6.17 | [Fixed earlier](floating-knees-sudden-starts.md#follow-up-a-sudden-stop-and-an-elbow-twitch) | 156 | 156 | 1,005 | 1,005 | Nothing here |
| `floor-get-up` | 3.17 | Quick, left | 1,067 | 1,067 | 1,963 | 1,963 | Nothing |
| `modified-90-90-liftoff-rollover` | 7.13 | Abrupt, left | 1,342 | 1,342 | 3,473 | 3,473 | Nothing |
| `kickstand-kettlebell-deadlift` | 2.4 | Pause, fixed | 152 | 275 | 1,021 | 966 | `ease_in`, then `ease_out` |

The warrior and the two clips left alone are not charted. Their peaks are within half a second of the lead. The two leg stretches and the segmental roll are measured against main after other fixes changed their poses.

## Causes and fixes

- **A joint angle missing from one key.** The solver fills in some joints by itself, such as the shin turn that goes with a bent knee. It stops as soon as either neighbouring key names that joint. The first and last keys did not name it and the next ones did, so the joint jumped for one frame. Both clips now state the angle the first frame already showed, so the start pose is identical.
- **Easings that do not meet.** `ease_in` arrives at the average speed of its move and `ease_out` leaves at twice its own. Where they met, the body jumped from one to the other. Each fixed clip now follows one smooth curve through the same key poses at the same times. Added waypoints repeat the phase, cue and muscles already showing.
- **Key times rounded unevenly.** In the get-up, evenly spaced samples had been rounded to gaps of four frames, two and four, so the foot sped up for two frames. Evening out the gaps removed the burst. No pose changed, and the phases start when they did.
- **A stop in the middle of a lift.** The kickstand deadlift slowed to a near stop at 2.4 s. It now stands up in one move. Its change at 2.4 s is larger than before because it no longer stops there.

Apart from the get-up, the skin is within 2 mm of where it was at every original key. Between keys parts of the body run up to 145 mm earlier or later along their path.

## Left alone

- **`floor-get-up`.** The foot finishes its lift and sweeps under, building speed over three frames. Removing the one-frame pause before it only lowered the change to about 970. The whole drill is this brisk, with a quarter of its frames over 350.
- **`modified-90-90-liftoff-rollover`.** The legs switch sides in 0.75 s and the foot goes from 2,800 mm/s to almost still in three frames. That is abrupt. The seven other easing pairs tried made it worse, because the speed comes from how the solver swaps a shin pin for a heel pin. It needs a longer switch or a solver change, not a timing edit.

Some smaller steps remain elsewhere in the fixed clips: up to 578 in `repulse-monkey`, 533 in `lateral-ape-step`, 530 in `turkish-get-up` and about 440 in `cloud-hands` and `standing-hamstring-sweep`. In the two slow forms and the ape step, smoothing further would change when a foot or hand lifts.

## Checks

- [speed-changes.test.mjs](../../scripts/audit/speed-changes.test.mjs) checks every frame of the 16 fixed clips, including across the loop. All of them fail on the old clips, either on speed change or, for the deadlift, on the pause.
- `node scripts/audit/drift.mjs` reported a `pop` in 17 of the 19 clips above. It now reports one only in the two left alone.
- The main scan flags nothing new.

These are measurements. Playback was not watched in real time.
