# Compare shoulder movements

In **View**, open **Shoulder CAR**, choose **Compare** below the figure, then **See reach**. Look at the line from the pelvis to the upper chest. The two upper arms point in nearly the same direction, even though the trunks are tilted differently. Scrub back to the start to see where the poses first diverge.

![Two shoulder circles paused overhead. Cyan and lilac lines show the positions of the trunk and upper arm.](motion-comparisons.png)

## What to look for

| Open in the library | Jump to | Compare |
| --- | --- | --- |
| Shoulder CAR | See reach, 5.6 s | The original high turn and an illustrated reach with more trunk extension |
| Staggered Stance Arm Raise | See reach, 2.5 s | The same shift in a two-arm reach with the feet staggered |
| Wall Slide | See top, 3 s | Elbow position with the palms or forearms against the wall |
| Forearm Wall Slide | See lift-off, 3 s | Forearms staying on the wall while the other figure lifts away |
| Wall Slide with Lift-Off | See lift-off, 4 s | The same pair with the lift-off setting the pace |

Drag or zoom either figure to move both cameras. **Lines** connects the same landmarks on each figure. For reaches, it shows the trunk and right upper arm. For wall slides, it joins the right elbow and wrist. The lines remain visible through the surface. Choose **Right Side** to return to the full figures after a close-up.

**A** is the selected movement. Play, speed, phase loops and the scrubber follow its timeline. The captions show each clip’s current phase when comparing two library movements. Try looping **Pause** on Forearm Wall Slide. Its one-second pause spans the other clip’s 3.5 seconds of lifting away, holding and returning. Both slides take 2.5 seconds up and 2.5 seconds down. The palm and forearm slides both take six seconds and retain their own timing through the top.

**Copy link** reopens the comparison paused at the current time and camera. **Close** keeps the playhead and returns to a single figure. Close the comparison before using Motion guides, Shoulder anatomy or Learn. Switching exercises or entering Studio ends the comparison.

## How to interpret the figures

The two reach examples ask what changes when the goal is to keep the trunk steady. Figure B is a temporary variation of the authored keyframes. At the peak it adds 10° of lumbar and 10° of thoracic extension and reduces shoulder flexion by 20° on both sides. That keeps the resting arm down during the circle. The effect fades during the wide sweep and disappears at setup. The hand can change position in space. These illustrative inputs are neither a measured angle on the screen nor a target for a person.

Muscle colors follow A’s phase or your manual selection on both figures. They help locate the same region. They do not estimate differences in effort or score either strategy. The lines join bone origins on the animated rig. Rotate the view to check depth.

## Embedding a pair

Give two equal-sized panes a common parent. Pass that parent as `orbitElement` when creating the viewer in the left pane. Load the manifest and first clip as usual, then show the right pane.

```ts
await viewer.loadMotion("forearm-wall-slide");
await viewer.compareWith(rightPane, "wall-slide-with-lift-off", seconds => {
  const pause = Math.max(0, Math.min(seconds - 2.5, 1));
  return seconds + 2.5 * pause;
});
viewer.setComparisonLines([["forearm_R", "hand_R"]]);

// Zoom to the wall at the current moment.
viewer.frameComparison("side_right", ["spine_thoracic_mid", "forearm_R", "middle_03_R"]);

// Release the second figure before hiding its pane.
viewer.clearComparison();
```

`compareWith` accepts a manifest clip ID or a `MotionDocument` evaluated by the live solver. The optional function maps a time in A to seconds in B. By default it uses the same time. The second figure uses a separate WebGL context driven by the first viewer’s frame loop. Read `state.comparison` in an `onFrame` callback for B’s time and phase. The standalone example definitions live in [comparisons.ts](../viewer/src/comparisons.ts). The illustrated reaches use the source JSON included in the standalone viewer build.
