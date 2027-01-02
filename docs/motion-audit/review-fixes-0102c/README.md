# A crawl that plants each step and a pull-apart that turns out from the start

Two clips changed. This follows [the earlier pass](../review-fixes-0102b/README.md), which gave the crawl its trunk travel and the pull-apart its finishing turn.

## Crawl in place: the stepping hand and knee land and take weight

In [`crawl-in-place`](../../../motions/crawl-in-place.json) the trunk travelled forward over the planted hand and knee, but the other hand and knee only hovered at the forward point and came back. A crawl step ends with the hand and knee on the floor, carrying weight. The clip also never went behind its start.

Each diagonal now has three steps:

| Time in the diagonal | Step | Trunk | Stepping hand and knee |
| --- | --- | --- | --- |
| 0 to 0.93 s | Step forward | 0 to 100 mm ahead | Lift, travel 200 mm forward, land |
| 0.93 to 1.33 s | Hold | 100 mm ahead | On the floor, 200 mm ahead of the start |
| 1.33 to 2.67 s | Step back | 100 mm ahead to 100 mm behind | Lift, travel 400 mm back past the start, land |
| 2.67 to 3.07 s | Hold | 100 mm behind | On the floor, 200 mm behind the start |
| 3.07 to 4 s | Return | 100 mm behind to the start | Lift, travel 200 mm forward, land |
| 4 to 4.33 s | Hold | At the start | On the floor where they began |

The other diagonal repeats it. The planted hand and knee never leave their spots, so they are what moves the trunk.

![Before above. After below from the right side, the front left and above. The dashed lines mark where the shoulders and hips start.](crawl-in-place.jpg)

With a 200 mm step and 100 mm of trunk travel, the two planted positions mirror each other. Ahead of the start, the stepping hand and knee sit 100 mm in front of the shoulder and hip, and the planted pair sits 100 mm behind. Behind the start it is the other way round.

| | Before | After |
| --- | ---: | ---: |
| Trunk travel ahead of the start | 100 mm | 100 mm |
| Trunk travel behind the start | 0 mm | 100 mm |
| Stepping hand and knee at the forward point | 80 and 95 mm above the floor | on the floor for 0.4 s |
| Stepping hand and knee behind the start | never | on the floor for 0.4 s, 200 mm back |
| Forward reach of the stepping hand | 264 mm, in the air | 200 mm, planted |
| Forward reach of the stepping knee | 319 mm, in the air | 200 mm, planted |
| Most a planted wrist or knee joint moves | 0.8 mm | 1.8 mm |
| Length | 3.2 s | 8.67 s |

The reach is shorter than the hover was. A knee 319 mm forward cannot reach the floor while the other knee stays planted and the hips stay near level. At 200 mm it lands with the pelvis rolled 5° toward it.

The knee clears the floor by a roll of the pelvis, as it did before, with the low back turning the other way so the chest stays square. The roll runs from 5° one way to 8° the other. The stepping knee rises 26 mm on the way forward and 16 mm on the other two steps. The hand rises 40 mm. Each lifts before it travels and stops travelling before it lands.

[`lift-before-sliding.test.mjs`](../../../scripts/audit/lift-before-sliding.test.mjs) is unchanged and passes: the shins slide 6.0 and 4.6 mm while touching and the hands 3.8 mm, against a limit of 8 mm. The crawl test in [`crawl-and-stand.test.mjs`](../../../scripts/audit/crawl-and-stand.test.mjs) keeps every check on the planted pair. Its check that the other pair stays clear of the floor at the forward point is replaced, because that pair now lands there. The test requires it to be down and still through both holds, 190 to 210 mm from its start, and clear of the floor in the middle of each step. It also requires the trunk to travel 90 to 110 mm each way.

Still short: the stepping knee clears the floor by 16 mm on the way back, which is low, and a taller lift would need a larger roll of the pelvis. The shoulders sit 15 mm lower at each planted position than at the start.

## Band pull-apart: the turn starts as the hands separate

[`band-pull-apart`](../../../motions/band-pull-apart.json) pulled to full width with the arms turned in and the shoulders lifted, then turned the arms out at the end. On the way out each fist rolled 18° thumb-forward. Turning out only at the end leaves the tops of the shoulders doing the pull.

The turn is now spread through the pull, and the shoulders are set lower from the start.

![Left shoulder, left hand and the back at 0.83, 1.53 and 2 s, before and after](band-pull-apart.jpg)

| | Before | After |
| --- | ---: | ---: |
| Thumb side of the fist against upright at the start | 7° forward | 7° forward |
| The same halfway through the pull, at 1.24 s | 8° forward | 1° back |
| The same at full width, before the old turn | 25° forward | 3° back |
| Share of the turn done when the hands are halfway apart | none | 4.3° of 10° |
| Neck base above the shoulder joint at the start | 56 mm | 64 mm |
| The same at full width | 51 mm | 72 mm |
| Closest the band comes to the chest | 5.9 mm in front | 5.8 mm in front |
| Hands above the shoulder joints through the pull | 1 to 13 mm | 6 to 15 mm |
| Length | 6.25 s | 5.63 s |

The collarbones are keyed 3° above level at the start and 2° below it from three quarters of the way out. Left alone, the rig lifts them 6° whenever the arms are raised this far, which is what read as a shrug. The hands keep their place against the shoulder joints, so the band still travels level and stops just in front of the chest. No constant in the first test of [`band-chest.test.mjs`](../../../scripts/audit/band-chest.test.mjs) changed. Its second test checked the turn at the end. It now requires each fist to turn out 5° to 20° without ever turning back in, with at least 40% of that done by the time the hands are halfway apart, and each shoulder to finish lower than it starts.

The separate turn at the end is gone, so the clip holds full width for 0.63 s and returns. The cue for the pull reads "Shoulders low. Turn your arms out as you pull." The Learn text now opens with the goal and the reason for the turn, and names shrugging as a different exercise instead of a mistake.

Highlights are unchanged. The figure has one trapezius zone, the upper part, and it was not lit before and is not lit now. There is no zone for the lower trapezius or for the muscles that turn the arm out, so the clip cannot light them. Adding those zones is a change to the figure's mesh and to every clip's build.

## Playback

Both clips were played at normal speed on a stepped clock and watched frame by frame.

![Frames from playback at normal speed](playback.jpg)

## Repeat the checks

```sh
make validate
make build
node --test scripts/audit/crawl-and-stand.test.mjs scripts/audit/lift-before-sliding.test.mjs scripts/audit/band-chest.test.mjs
python3 -m unittest scripts.tests.test_cue_timing_floor_transitions
```
