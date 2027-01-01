# Support during banded steps and the suitcase carry

[Physical review](../research/cue-timing-gait-carries.md#physical-review) · [Issue #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Original clips](https://github.com/dixmcmillan/anatomy-rig/tree/045a05c8704bbf67c05914b09aec0e63b439e7f2/motions)

In the banded steps the stance foot should stay in the room while the other foot moves. In the two-second carry the figure walks in place. Backward travel under the body keeps that loop continuous. The problem was the trailing toes reversing direction and moving **forward** along the floor while the opposite heel was still in the air.

![Matched viewer frames before and after repair. The left foot holds as the right gathers in the V-step, the left foot lifts in the farmer step and the right toes release behind the body in the carry.](gait-contacts.jpg)

Each pair uses the same camera and times. Left and right belong to the figure. Replay links use the local viewer. Distances below are in millimetres on the compiled skin.

## Banded steps

Each opening now starts over the opposite leg. Both feet plant for the lowering phase. The lead foot then supports the gather. The stance narrows from 480 to 220 mm between ankle centres. Each foot travels 260 mm laterally. The V-step adds a 150 mm stagger so each lead reaches back and each gather brings the other foot forward. Each foot retraces its diagonal on the return.

| Replay and interval (s) | Before | After |
| --- | --- | --- |
| V-step, [right plant](http://localhost:5173/?motion=banded-v-steps&t=2.55&view=three_quarter) 2.05–3.05 and [left plant](http://localhost:5173/?motion=banded-v-steps&t=5.6&view=-0.91_0.48_1.28_-0.1_0.27_-0.06) 5.1–6.1 | Right slid 342, left 541. | Both under 0.1 over those intervals. The following feet clear 54 and 53 at peak. |
| Farmer step, [right lead](http://localhost:5173/?motion=banded-farmer-side-steps&t=0.45&view=front) 0–0.85 and [left lead](http://localhost:5173/?motion=banded-farmer-side-steps&t=3.5&view=front) 3.05–3.95 | Left stance slid 135, right 140. | Both under 0.1. The leads clear 51 and 52 at peak. |
| Farmer step, [left follows](http://localhost:5173/?motion=banded-farmer-side-steps&t=2.55&view=-0.18_0.23_1.45_-0.18_0.26_0) 2.05–3.05 and [right follows](http://localhost:5173/?motion=banded-farmer-side-steps&t=5.6&view=front) 5.1–6.1 | Left slid 315, right 316 without lifting. | Both clear 54 at peak. Neither has a continuous floor patch across the gather. |

For interval travel, take the least horizontal displacement between endpoints among the same vertices within 6 mm of the floor throughout. For the full plants the [scanner](../../scripts/audit/scan.mjs) found peaks below 0.5 mm on each side. Including release and landing even outside the pins, the largest low-patch excursion was 15.2 mm or less. The pelvis lowers about 42 mm in the V-step and 37 in the farmer step. At 0.4, 2.6, 3.5 and 5.6 s the pelvis is within 60 mm of the supporting ankle laterally.

## Suitcase carry

**Since replaced.** The carry now [walks forward over planted feet](sliding-feet.md). This section records the earlier walk on the spot.

Watch [right push-off](http://localhost:5173/?motion=suitcase-carry&t=0.167&view=-1.53_0.29_0.17_0_0.24_0.07), [right heel forward](http://localhost:5173/?motion=suitcase-carry&t=0.83&view=side_right) and [left push-off](http://localhost:5173/?motion=suitcase-carry&t=1.167&view=side_left). The left hand keeps the kettlebell. The free arm still swings. Shoulder height difference stayed below 0.1 mm and the ankle excursion between 0 and 1 s was 506 mm on each side.

- Originally the right rear patch travelled 341 mm forward at 0–0.35 s and the left repeated it at 1–1.35. The right heel was 64.6 mm up at 1 s and first settled near 1.367. The left repeated that delay across the wrap.
- Now the right heel enters the 6 mm band at 0.917 s and settles near 0.933. The left does so at 1.917 and 1.933. Both contacts precede the opposite push-off. The trailing toes stay low through 0.1 and 1.1, then clear about 26 mm by 0.167 and 1.167.
- For each vertex within 6 mm at both ends of a 1/60 s step, the largest forward movement went from 16.6 mm to none on both feet. During flat stance the ankle moves back 324 mm in 0.6 s. No stationary foot pin or heel-strike caption was added.

## Reproduce and interpret

After `make build viewer-lib`, run these commands from the repository root.

```sh
node --test scripts/audit/gait-contacts.test.mjs
python3 -m unittest scripts.tests.test_cue_timing_gait_carries
node scripts/audit/run.mjs banded-v-steps banded-farmer-side-steps suitcase-carry
npm --prefix viewer run dev -- --port 5173 --strictPort
```

The [three regressions](../../scripts/audit/gait-contacts.test.mjs) fail on the original exports. They follow the actual skin at 30 fps, halfway between frames, at authored keys and at both ends. The scan found no events across 867 samples. The largest loop mismatch was 0.020 mm. The carry still has no named support, so its direction check is separate. The thigh band attachment estimate stayed within 20.3 mm. The nearest sampled leg vertex was at least 64 mm from the dumbbell pieces and 45 mm from the kettlebell bounding box. The original finger fit was left alone.

The poses show clearance and weight shifts. They cannot establish force, balance, band tension or exact contact between samples. The 6 mm band includes near-contact. A turning foot can change which vertices touch. Shadow edges are only a visual aid.

## Playback

Headless Playwright on macOS played each clip at 1× in the front, three-quarter and right views with props, highlights and shadows on (600 × 660, Chromium with Metal). All nine runs crossed the seam. Animation callbacks averaged 60.00 Hz in each run, with a longest interval of 16.8 ms. This measures browser cadence on one machine. The animation is baked at 30 fps.

Across those runs 594 forward and reverse seeks covered keys, midpoints and paused ends. Checked the labels, cues and highlight states against the original phases and toggled props off and on. Extra poses repeat the current instruction. The built app kept seven markers per banded loop and five for the carry, including the repeated end markers. Learn was hidden for all three.
