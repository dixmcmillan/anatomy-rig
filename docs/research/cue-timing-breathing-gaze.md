# Breathing and gaze cue timing

All four loops in family 25 of [#222](https://github.com/dixmcmillan/anatomy-rig/issues/222) already cue the correct intervals. Each clip starts still, changes from 1–2 s, pauses from 2–3 s and returns from 3–4 s. Pausing at 4 s shows the opening label and cue again. The primary and secondary highlight lists stay empty.

## What moves under each caption

Open a clip in the [local viewer](cue-timing-635.md#check-the-viewer) at 1.5 s, then seek to 3.5 s. The surface, dot or head is halfway through its travel at both times. The direction and caption reverse.

| Clip and view | 0–1 s | 1–2 s | 2–3 s | 3–4 s |
| --- | --- | --- | --- | --- |
| [Abdominal excursion, Right Side](http://localhost:5173/?motion=abdominal-excursion&t=1.5&view=side_right) | Still profile | Forward | Abdominal point stays 10 mm forward | Return |
| [Lateral rib expansion, Front](http://localhost:5173/?motion=lateral-rib-expansion&t=1.5&view=front) | Still outline | Widen | Each side stays 8 mm out | Return |
| [Moving target, Front](http://localhost:5173/?motion=follow-a-moving-target&t=1.5&view=front) | Centered | Follow left | Dot stays 70 mm to the figure’s left | Follow back |
| [Fixed target, Front](http://localhost:5173/?motion=keep-looking-at-a-fixed-target&t=1.5&view=front) | Centered | Turn left | Head stays 12° left | Return |

**Breathing.** Each GLB’s active shape weight is 0 through 1 s, 0.5 at 1.5 s, 1 from 2 through 3 s, 0.5 at 3.5 s and 0 at 4 s. The [torso landmarks](../../viewer/test/torso_shapes.test.mjs) give the distances above. The other region and spine stay still.

Open **Motion guides** and scrub backward from 4 s. The [guide captions](../../viewer/src/motion-guides.ts) use the phase label to select rest, expansion, pause or return. The guide follows a vertex on the figure’s right half. It travels 9.02 mm on the abdomen and 8 mm at the ribs. The 10 mm abdominal reference point lies just left of center.

**Gaze.** The [viewer](../../viewer/src/gaze.ts) combines the head pose from the GLB with the target track from the manifest to draw the eyes and dot. The moving-target GLB alone looks still. In Front, compare each pupil to its outline. Switch to 3/4 View to see the dot in front of the face.

- During **Follow left**, the dot passes 35 mm at 1.5 s. The head stays centered. At the pause, the figure’s right and left eyes aim 16.25° and 6.20° left relative to the head.
- During **Turn left**, the head passes 6° at 1.5 s. At the pause each neck segment contributes 6°. The right and left eyes aim 11.30° and 21.23° right relative to the head. The dot stays fixed at glTF coordinates (0, 1.6416, 0.4898) m.

## Verification

The [timing screen](../../scripts/audit_cue_timing.py) returned zero warnings for all four clips before and after. In temporary copies, swapping the change and pause instructions still produced zero warnings for both shapes and the moving dot. The [focused test](../../scripts/tests/test_cue_timing_breathing_gaze.py) caught all three swaps by matching phase labels to the tracks. The fixed-target swap already triggered a moving hold warning.

All 635 GLBs matched the SHA-256 hashes of the exports for `22b056d`. Fresh Blender exports of these four clips also matched byte for byte, including their runtime manifest entries.

A temporary headless Playwright check played each compiled clip at 1× through a wrap and looped all 16 playable phases. It compared captions, selected markers and automatic highlights with the source, stepped one frame both ways at each key, sought forward and backward and paused at both ends. Software rendering took longer than the four-second timeline.

Sampling at 48 Hz gave 193 observations per clip including both endpoints. For each pupil, reconstruct the sight line from the [20 mm projection](../../viewer/test/gaze.test.mjs), rotate it with the head and compare it with the vector from that eye to the marker. Each sight line stayed within 0.001° of the target across both clips.

**Phase loop observation.** In [Follow a Moving Target, Front](http://localhost:5173/?motion=follow-a-moving-target&t=2&view=front), one pass through the Pause loop showed *Follow back* for one frame just before wrapping to 2 s. The playhead was a fraction of a millisecond short of 3 s and the dot was still 70 mm left. The [viewer](../../viewer/src/viewer.ts) selects the next phase within 0.0001 s of its start and wraps the range at its end. The flash depended on frame timing. Starting at 2 s and advancing the baked loop in 50 ms steps reproduced it on step 20. The return cue belongs at 3 s in continuous playback.
