# Assessment cue timing

[Family 24](cue-timing-635.md#additions) · [#222](https://github.com/dixmcmillan/anatomy-rig/issues/222)

**All three clips passed playback review without cue edits.** This review covers the viewer timing only. Clinical validity was outside its scope. In each demonstration, **Stop** freezes the illustrated watch before playback ends. The times below are seconds on the viewer timeline. Open the links with the [local viewer](cue-timing-635.md#check-the-viewer) on port 5173.

| Demonstration | Before timing | Watch starts | Watch freezes | Last frame |
| --- | --- | --- | --- | --- |
| [30-Second Chair Stand](http://localhost:5173/?motion=30-second-chair-stand&t=4&view=three_quarter) | Setup, then the arm-assistance warning at 4 | Go at 7 | [Stop at 37](http://localhost:5173/?motion=30-second-chair-stand&t=37&view=three_quarter), mid-rise | Finish at 40, seated, 30.0 / 30 s |
| [Timed Up and Go](http://localhost:5173/?motion=timed-up-and-go&t=2.5&view=side_right) | Setup includes the walking aid option. Route starts at 2.5 | Go at 5, still seated | [Stop at 20](http://localhost:5173/?motion=timed-up-and-go&t=20&view=side_right), seated again | Stop at 21.5, 15.0 s |
| [Four-Stage Balance Test](http://localhost:5173/?motion=four-stage-balance-test&t=13.5&view=front) | Release, then one second of “Ready, begin” | Hold at 14.5, 40.5, 66.5 and 92.5 | Stop at 24.5, 50.5, 76.5 and 102.5 | Finish at 108, both feet down, 10.0 / 10 s |

## What changes on screen

- **Chair.** The examiner strip stays on Setup during the warning. Go spans the lean and rise. At [7.6](http://localhost:5173/?motion=30-second-chair-stand&t=7.6&view=three_quarter) the primary highlight moves from the abdominals to the quadriceps and gluteus maximus on both sides without restarting the watch. The first Return begins at 8.8. The last Rise at 36 says “Start to stand.” The watch stays at 30.0 through Untimed at 38, Settle at 39 and Finish. The highlights clear at Finish.
- **Walk.** Walk out at 6.6 starts the examiner’s travel. The examiner strip reads Timing through [Turn at 9.7](http://localhost:5173/?motion=timed-up-and-go&t=9.7&view=side_right), Walk back at 12.22, Face out at 15.22 and [Sit at 18.4](http://localhost:5173/?motion=timed-up-and-go&t=18.4&view=side_right). The examiner stops walking at Sit. The watch continues through the descent. Stop clears the highlights and stays visible to the end.
- **Balance.** Each numbered demonstration resets the watch at 4, 30, 56 or 82. The strip reads Support during Place and Return, and Timing during Hold. The hold captions keep the eyes-open and early-stop instructions. The [last hold](http://localhost:5173/?motion=four-stage-balance-test&t=92.5&view=front) emphasizes the left gluteus medius and calf. Each Stop keeps 10.0 on screen through Assist, Return and Let go.

Keep these phase labels intact when editing cues.

- The [chair and walk timers](../../viewer/src/examiner.ts) use the first **Go** and **Stop**. In the walk, **Walk out** also selects walking cues. The [examiner moves](../../viewer/src/viewer.ts) from **Walk out** until **Sit**.
- **Ready, begin** selects the [balance timer](../../viewer/src/balance.ts). Numbered labels separate stages. Each timer uses the first **Hold** and **Stop** in its stage.
- The balance demonstration and arm support require **Reach**, **Place**, **Steady**, **Release**, **Ready, begin**, **Assist**, **Return** and **Let go** in that order. If a label is missing or out of order, the viewer skips that demonstration. **Place** and **Return** also set the strip to **Support**.

## Verification

**Playback.** Temporary headless Playwright checks on `f398ca0` ran each clip from zero to its non-looping end in View at 1×, with automatic highlights on and phase looping off. Across 3,556 samples, the caption, active marker, examiner strip, watch display, both watch hands, muscle lists and 34 shader values matched the expected state. All 78 phase markers appeared, including repeated labels such as Rise. The checks also covered highlight changes within a phase. At reduced resolution with shadow rendering disabled, software WebGL took about 565 seconds for 169.5 seconds of clip time.

**Controls.** The scrubber checks covered all 360 keys and 5 ms on either side within the clip, forward and backward. The 2,148 seeks and 156 phase jumps restored the expected captions and highlights. Across 118 single-frame steps, comma and period moved by 25 ms for chair and balance and 10 ms for the walk. Stepping past either endpoint stayed there. Play from the end restarted each clip at zero.

| One frame before Stop | Caption and watch | At Stop |
| --- | --- | --- |
| Chair at 36.975 | Rise, 29.9 / 30 s | 30.0 / 30 s |
| Walk at 19.99 | Sit, 14.9 s | 15.0 s |
| Balance at 24.475, 50.475, 76.475 and 102.475 | Hold, 9.9 / 10 s | 10.0 / 10 s |

**Final playback check.** After the [phase loop change](https://github.com/dixmcmillan/anatomy-rig/pull/305), replaying the recorded time increments through the viewer on `c937689` reproduced all 3,556 samples. Each clip also played its last 0.75 s at 1× to a natural stop, stepped back and forward and restarted on Play.

**Exports.** Against `c937689`, all 635 GLBs matched by SHA-256. Fresh Blender 5.3.1 exports of these three clips matched the files played in the viewer byte for byte. Their manifest entries matched too. The other clips reused verified exports where the animation inputs were unchanged.

**Repeat the automated checks.** These commands cover the timing screen and regression tests. The browser sampling and seek checks above used temporary scripts. Run `python3 scripts/audit_cue_timing.py --families` and check row 24. All three clips had zero warnings across the four screens before and after the review. With the [assets and viewer library built](cue-timing-635.md#check-the-viewer), run the [chair](../../viewer/test/chair_stand.test.mjs), [walk](../../viewer/test/timed_up_and_go.test.mjs) and [balance](../../viewer/test/four_stage_balance.test.mjs) tests for examiner behavior and sampled contacts in View and Studio.

```sh
cd viewer
node --test test/chair_stand.test.mjs test/timed_up_and_go.test.mjs test/four_stage_balance.test.mjs
```
