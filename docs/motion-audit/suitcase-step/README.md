# Suitcase step-and-balance: lift the free foot and stand over the other

**The right foot no longer slides along the floor, and the body now balances over the left foot for the whole clip.** This finishes [`suitcase-step-and-balance`](../../../motions/suitcase-step-and-balance.json), whose sudden start was [fixed earlier](../floating-knees-sudden-starts.md#sudden-starts).

Every key, frame and half frame was measured. Left and right are the figure's. Sizes are in mm.

| | Before | After |
| --- | ---: | ---: |
| Right foot slide near the floor, first lift | 168.8 | not reported, it lifts first |
| Right foot slide near the floor, reach back | 184.1 | not reported, it lands from above |
| Right toe slide while planted | never landed | **0.6** |
| Left foot slide | 1.3 | **under 0.1** |
| Off balance, body alone | 142.6 | **0** |
| Off balance, with a 16 kg bell in a 70 kg person's hand | 83.5 | **0** |
| Speed change at the start, mm/s | 85 | 34 |
| Largest speed change at any frame, mm/s | 136 | 137 |

The first two rows come from `drift.mjs`, which reports slides over 20. "Off balance" is the distance from the estimated centre of mass to the edge of the standing foot. Each speed row is the largest change for any point on the body between two baked frames.

## Before and after

![Right side view at seven times, before above and after below. Before, the toes skim 1 to 2 mm over the floor. After, they rest on it, lift clear, and land again behind.](side.jpg)

![Front view at the same times. Before, the centre of mass hangs between the feet. After, it stays over the left foot.](front.jpg)

## What changed

- **Balance.** The hips moved 131 to 162 closer to the left foot, sideways. The trunk stays upright and the shoulders stay level, so the figure does not lean away from the bell. The body sits 24 to the inside of the ankle. The bell pulls the total toward the outside, and both stay over the foot.
- **Counterbalance.** The hips drift about 45 back as the knee comes up, then return. The left knee keeps a soft 7° bend.
- **Right foot.** The toes rest on the floor behind, with the heel up, for the last 0.15 s and the first 0.1 s. They take no weight in the balance reading. The foot then rises almost straight up before it swings forward. On the way back it passes 38 above the floor and comes down onto the toes.
- **Reach.** The right hip extends 9° at the back instead of 4°, and the right knee bends 30° instead of 38°.

The right hip and knee angles in the hold, both arms, the bell, all four phases, their times, cues and muscle highlights are unchanged. Extra keys within **Lift** and **Reach back** repeat that phase's label and cue.

One line of teaching text changed, because the toes now touch down:

| | Setup |
| --- | --- |
| Before | Stand on your left foot with your right knee bent and right toes **near** the floor behind you. |
| After | Stand on your left foot with your right knee bent and right toes **resting lightly on** the floor behind you. |

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/suitcase-step.test.mjs
node scripts/audit/drift.mjs suitcase-step-and-balance
```

`drift.mjs` reports nothing. The foot and balance tests fail on the old clip. The bell and speed tests pass on both. They are there to keep the bell in the hand and the motion smooth.

These are stills and measurements. Playback was not watched in real time.
