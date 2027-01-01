# Short cues in rendered playback at 1×

**Keep the jab directions separate.** The lead fist changes direction as the text changes. A single instruction across both halves would lose that distinction. The [earlier timing check](cue-timing.md#short-cues-left-alone) flagged both 0.44 s windows. This run checks visual agreement and fit. Software rendering ran too slowly to settle first-read comfort.

## What appeared

Times are seconds on the motion clock. Consecutive identical cues count as one interval, even when the heading changes.

| Motion | Source intervals and visible action |
| --- | --- |
| `boxing-jab` | Guard 0–0.32, “Straight out.” 0.32–0.76 as the lead arm extends, “Straight back.” 0.76–1.20 as it folds back. Guard 1.20–1.64 continues across the loop. |
| `boxing-lead-foot-pivot` | Guard 0–0.36. “Left heel up.” 0.36–1.24 covers the turn as the rear foot sweeps around. The heel settles under “Left heel down, left foot forward.” from 1.24 to 2.00. The clip stops with that cue still visible. |
| `two-leg-snap-down-to-stick` | Arms rise and heels lift under Reach 0–1.00. “Hips back, knees bent, heels down.” stays through the drop and still crouch (1.00–3.375). Only the heading switches from Snap down to Stick at 1.375. Stand 3.375–4.50 covers the rise. |
| `bodyweight-squat` | Longer comparison. The knees and hips bend under Lower (0–1.85), the figure pauses under Bottom hold (1.85–2.30) and straightens under Stand (2.30–4.00). |

## Measured cue durations in wall seconds

| CSS viewport | Cue card | Jab out / back | Pivot heel up | Snap down + Stick | Squat Stand |
| --- | --- | ---: | ---: | ---: | ---: |
| Phone 390 × 844 | 390 × 56 | 4.41 / 3.28 | 7.99 | 10.34 | 6.62 |
| Desktop 1366 × 768 | 798 × 60 | 1.35 / 1.25 | 2.93 | 7.30 | 6.82 |

Both layouts showed one line for the heading and one for the cue, with no wrapping, clipping, ellipsis, scrolling or overlap with the figure or controls. The squat's extra buttons sat below the cue.

Wall times above run from the first animation callback with a cue to the first with different text. They include capture overhead. On both runs the jab changes first registered at 0.35, 0.80 and 1.20 s of clip time. The largest callback gaps during the full `boxing-jab` clip were 891.8 ms (phone) and 194.5 ms (desktop). The [viewer tick](https://github.com/dixmcmillan/anatomy-rig/blob/339b47d9f3895b45c4fa16004677521fdb0a0368/viewer/src/viewer.ts#L3823) advances at most 50 ms per frame at 1×. Missed frames stretched playback without skipping a direction. These measurements describe one software-rendered pass per clip and viewport. They cannot establish device performance or exact screen presentation times.

## Repeat locally

1. At [339b47d](https://github.com/dixmcmillan/anatomy-rig/tree/339b47d9f3895b45c4fa16004677521fdb0a0368), install viewer dependencies with `cd viewer && npm ci`. From the root run `make viewer-dev`. For the smaller build used here, run `make build-rig` (Blender 5.3.1), then the compile command in the Makefile with the compiler's `--motions-dir` limited to copies of the four JSON files above, then `make sync-viewer-assets` and Vite.
2. Open `/?motion=<id>&t=0` in a fresh page at each size, DPR 1. Keep the default camera and highlights. Press Play at 1× through one loop or the pivot's stop. I used Playwright with headless Chromium 153.0.8010.12, WebGL2 via ANGLE Vulkan SwiftShader (Subzero), drawing enabled.
3. Capture the running page with DevTools screencast and compare the limb movement with the text. On each `requestAnimationFrame`, log `performance.now()`, `#scrubber.value` (5 ms steps), `#cue-phase` and `#cue-text`. At changes count text lines with a DOM Range and check bounds and scroll overflow against `#cue-card`.

Keep the shared snap-down cue and current layout. Before changing the jab, have a first-time viewer follow it on hardware that sustains 1× and check whether they catch both directions while watching the fist. No human reading test was performed.
