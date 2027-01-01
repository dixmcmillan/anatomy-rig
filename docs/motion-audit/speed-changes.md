# Sudden speed changes, settled

**All 18 clips the [second pass](library-coverage.md#what-stays-unclear) could not judge are settled.** 15 were fixed first and one was already fixed. The last two, `floor-get-up` and `modified-90-90-liftoff-rollover`, were [fixed later](#the-last-two-and-the-tripod-get-up), along with the order of the lift in `tripod-get-up`. The kickstand deadlift, [left over from an earlier batch](floating-knees-sudden-starts.md#follow-up-a-sudden-stop-and-an-elbow-twitch), is fixed too. Held poses, cues and teaching text are unchanged. So are the phases, apart from one leg switch that now takes longer.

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
| `floor-get-up` | 3.17 | Stop, fixed | 1,067 | 442 | 1,892 | 1,810 | [One-frame stop removed](#floor-get-up) |
| `modified-90-90-liftoff-rollover` | 7.13 | Abrupt, fixed | 1,552 | 512 | 3,427 | 1,719 | [Longer leg switch](#modified-90-90-liftoff-rollover) |
| `kickstand-kettlebell-deadlift` | 2.4 | Pause, fixed | 152 | 275 | 1,021 | 966 | `ease_in`, then `ease_out` |

The warrior is not charted. Its peak is within half a second of the lead. The floor get-up and the rollover have their own charts below. Their peaks are read once per frame, and the rollover row covers its whole second turn. The two leg stretches and the segmental roll are measured against main after other fixes changed their poses.

## Causes and fixes

- **A joint angle missing from one key.** The solver fills in some joints by itself, such as the shin turn that goes with a bent knee. It stops as soon as either neighbouring key names that joint. The first and last keys did not name it and the next ones did, so the joint jumped for one frame. Both clips now state the angle the first frame already showed, so the start pose is identical.
- **Easings that do not meet.** `ease_in` arrives at the average speed of its move and `ease_out` leaves at twice its own. Where they met, the body jumped from one to the other. Each fixed clip now follows one smooth curve through the same key poses at the same times. Added waypoints repeat the phase, cue and muscles already showing.
- **Key times rounded unevenly.** In the get-up, evenly spaced samples had been rounded to gaps of four frames, two and four, so the foot sped up for two frames. Evening out the gaps removed the burst. No pose changed, and the phases start when they did.
- **A stop in the middle of a lift.** The kickstand deadlift slowed to a near stop at 2.4 s. It now stands up in one move. Its change at 2.4 s is larger than before because it no longer stops there.

Apart from the get-up, the skin is within 2 mm of where it was at every original key. Between keys parts of the body run up to 145 mm earlier or later along their path.

## The last two, and the tripod get-up

These three were played in the viewer and read from filmstrips. The maintainer has not reviewed the choices yet.

### modified-90-90-liftoff-rollover

The turn from side to side is two phases: the knees open, then the legs fold the other way. Each took 0.75 s. The feet reached 3,400 mm/s and stopped twice, once in the middle and once at the end. Slowing only the opening left the same jolt in the fold, so each option slows both halves.

![Four speed curves on one chart, then a filmstrip of the turn for each timing. Option A has no spikes and ends at 3.2 s](speed-changes-rollover-options.jpg)

| Option | Open + fold (s) | Peak | Largest change | Note |
| --- | ---: | ---: | ---: | --- |
| Before | 0.75 + 0.75 | 3,427 | 1,552 | |
| **A, applied** | 1.6 + 1.6 | 1,719 | 512 | Even, and about as long as the fold in the first turn |
| B | 2 + 2 | 1,374 | 464 | A little smoother, but the turn takes longer than the lift and lower before it |
| C | 1.6 + 1.6 | 2,548 | 1,222 | Runs through the middle without slowing, so the heels land at speed |

**Option A looks most like a controlled rollover.** The heels settle before the legs fold, as the cue "Pivot on heels" asks. At 1 s each, the largest change was still 1,263.

| Phase | Old start (s) | New start (s) | Old length (s) | New length (s) |
| --- | ---: | ---: | ---: | ---: |
| Lift right leg | 0 | 0 | 1.6 | 1.6 |
| Lower right shin | 1.6 | 1.6 | 0.5 | 0.5 |
| Open both knees | 2.1 | 2.1 | 1.1 | 1.1 |
| Fold right shin forward | 3.2 | 3.2 | 1.6 | 1.6 |
| Lift left leg | 4.8 | 4.8 | 1.4 | 1.4 |
| Lower left shin | 6.2 | 6.2 | 0.3 | 0.3 |
| Open both knees | 6.5 | 6.5 | 0.75 | **1.6** |
| Fold left shin forward | 7.25 | **8.1** | 0.75 | **1.6** |
| End of the loop | 8 | **9.7** | | |

The first turn kept its timing here, with a change of 1,258 at 2.37 s. It [now takes 1.6 s as well](playback-review-2/README.md#follow-up-fixes), so everything from 3.2 s on is 0.5 s later than in this table.

### tripod-get-up

**This was a fault, not a style.** The seat left the floor within 0.1 s, while the estimated centre of mass was 142 mm outside the outline of the hand and feet. It did not come inside until 1.9 s. A person would fall back onto the seat.

![Weight outside the hand and feet, seat height, and a filmstrip before and after. After the change the weight is inside as the seat lifts](speed-changes-tripod-get-up.jpg)

Now the trunk leans forward first and the seat lifts at 0.8 s, with the weight 2 mm outside. By 0.83 s it is inside, and it stays there. Only the keys between 0 and 2.33 s changed. The start pose, every pose from 2.33 s, the phases and the text are the same. The hand and left foot stay planted. The lean is quicker than the old rise, with a peak of 1,307 instead of 976.

### floor-get-up

**Smoothed.** Two keys at 3.11 and 3.13 s held the same pose, so the whole body stopped for one frame in the middle of the rise. The foot then had to catch up. The repeated pose is gone and the angles between 2.9 and 3.43 s are evened out.

![Speed of the fastest point and a filmstrip before and after. The dip at 3.13 s is gone](speed-changes-floor-get-up.jpg)

The planted hand and foot move less than 1 mm from where they were. Other parts run up to 28 mm earlier or later. The drill is still brisk. Its way down was [slowed later](playback-review-2/README.md#follow-up-fixes).

## What remains

Some smaller steps remain elsewhere in the fixed clips: up to 578 in `repulse-monkey`, 533 in `lateral-ape-step`, 530 in `turkish-get-up` and about 440 in `cloud-hands` and `standing-hamstring-sweep`. In the two slow forms and the ape step, smoothing further would change when a foot or hand lifts.

## Checks

- [speed-changes.test.mjs](../../scripts/audit/speed-changes.test.mjs) checks every frame of the 18 clips fixed for speed, including across the loop. It also checks that the tripod get-up leans before it lifts. All of them fail on the old clips.
- `node scripts/audit/drift.mjs` reported a `pop` in 17 of the 19 clips above. It now reports none. The `balance` lead on `tripod-get-up` is gone too.
- The main scan flags nothing new.

The first 16 fixes were measured and not watched. The last three were played in the viewer and read frame by frame. Software rendering is too slow to judge them in real time.
