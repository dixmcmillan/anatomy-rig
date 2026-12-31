# Compare movements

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
| Straight or bent knee heel drop off a step | See low point, 4.5 s | Knee position over the step with both ankles at the same height |
| Hip-led squat or bodyweight squat | See bottom, 2.6 or 1.85 s | Shin and trunk angle at two different depths |
| Banded ankle dorsiflexion mobilization or elevated-foot banded ankle rock | See band, 2.75 s | Direction from the ankle strap toward the pole |

Drag or zoom either figure to move both cameras. **Lines** connects the same landmarks on each figure. For reaches, it shows the trunk and right upper arm. For wall slides, it joins the right elbow and wrist. The lines remain visible through the surface. Choose **Right Side** to return from a close-up. For the banded ankle pair this fits the working legs, steps and anchors. Use **3/4 View** for the full setup from behind. Return to **Right Side** to compare slopes.

**A** is the selected movement. Play, speed, phase loops and the scrubber follow its timeline. The captions show each clip’s current phase when comparing two library movements. Try looping **Pause** on Forearm Wall Slide. Its one-second pause spans the other clip’s 3.5 seconds of lifting away, holding and returning. Both slides take 2.5 seconds up and 2.5 seconds down. The palm and forearm slides both take six seconds and retain their own timing through the top.

**Copy link** reopens the comparison paused at the current time and camera. **Close** keeps the playhead and returns to a single figure. Close the comparison before using Motion guides, Shoulder anatomy or Learn. Switching exercises or entering Studio ends the comparison.

## How to interpret the figures

The two reach examples ask what changes when the goal is to keep the trunk steady. Figure B is a temporary variation of the authored keyframes. At the peak it adds 10° of lumbar and 10° of thoracic extension and reduces shoulder flexion by 20° on both sides. That keeps the resting arm down during the circle. The effect fades during the wide sweep and disappears at setup. The hand can change position in space. These illustrative inputs are neither a measured angle on the screen nor a target for a person.

Muscle colors follow A’s phase or your manual selection on both figures. They help locate the same region. They do not estimate differences in effort or score either strategy. The lines join bone origins on the animated rig. Rotate the view to check depth.

### Lower-body examples

Open either motion first. The [comparison study](research/comparison-candidates.md) records the phase events and why these pairs are useful.

- **Heel drops.** The lines connect each right hip, knee and ankle. Check the near heel in each pane with Lines off. The step and descent times match. Both knee positions are legitimate choices. Hip bend, pelvis position and trunk lean change too.
- **Squats.** The hip-led squat keeps the shins nearer vertical. That matters if vertical shins are the goal. The deeper squat also changes the arm reach and hip opening. The clips cannot isolate a single cause. Arrival, departure and finish match at 2.6, 3.5 and 6 seconds in the hip-led clip and 1.85, 2.3 and 4 in the bodyweight clip. Time between events scales separately.
- **Ankle rocks.** A shared profile keeps both poles visible. The floor strap runs nearly level. The other drops toward its pole. The step, tie height, rear support and forward lean differ. The arrows illustrate direction only. Orbit to check depth and use See band to return to profile.

**Props** merges matching items across the two panes. An item exclusive to one side carries its pane letter, such as **Box (B)**. The API lists these items through `getProps()` while comparing. Hidden supports still constrain the motion.

## What if the movement stops sooner?

Use a single figure to check whether a heel stays down. To see how an earlier stop changes the gap to a wall or the depth of a squat, try the [three hypothetical examples](illustrative-limits.md). Their [time mappings](../viewer/src/travel-limits.ts) reuse part of the same movement in both panes. The hinge poses B live so its knee limit can move.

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
