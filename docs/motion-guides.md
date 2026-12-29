# Motion guides

Open **Overhead Shoulder Axial Rotation** and pause at **1 second**. Choose **Motion guides**, turn on **Start pose** and tap the magnifier. Scrub to **2 seconds** and back. The hand swings through a short arc while the elbow stays near its starting point.

![Three demonstrations showing a wrist arc, a hand turning around a steady elbow, and the chest moving above a planted wrist](motion-guides.png)

## Reading the guides

- **Path** traces one landmark through the full demonstration. The cyan dot follows the current pose. The brighter section shows the path just traveled. Scrubbing backward reconstructs the same trail at the same time.
- **Steady** places a gold ring at the reference landmark’s starting position. The gold dot follows its actual position, so the two can separate. The label describes what to watch in this demonstration.
- **Start pose** shows the figure at the beginning of the clip in translucent blue. It stays at time zero even when looping a later phase. Equipment stays with the moving figure.
- **Focus** fits the path and reference in the current viewing direction. Tap the magnifier again to return to the previous camera. Choosing another camera preset replaces the focused view.

Toggle the layers independently during playback or while paused. Close the guides with **×** to return to the usual view or open **Shoulder anatomy**. A movement without guides clears the overlay.

| Demonstration | Moving landmark | Steady reference | Try this view |
| --- | --- | --- | --- |
| Shoulder CAR | Right wrist | Rib cage | Right side at 5.6 s, then orbit to see the sweep |
| Standing Overhead Press | Right wrist | Rib cage | Front at 1.8 s with Start pose |
| Wall Slide | Right wrist | Rib cage | Right side at 3 s with the wall visible |
| Overhead Shoulder Axial Rotation | Base of right middle finger | Right elbow | Focus from the three-quarter view |
| Quadruped Scapular Push-Up | Upper chest | Right wrist | Right side at 2 s with Start pose |
| Bodyweight, hip-led and kettlebell goblet squats | Pelvis | Right ankle | Right side, compare depth against setup |
| Wall Reach Hip Hinge | Pelvis | Right ankle | Right side as the hips approach the wall |
| Knee-to-wall, banded and elevated-foot ankle rocks | Right knee | Right ankle | Keep heel and wall or pole in view |
| Both heel drops off a step | Right ankle | Base of right big toe | Right side at 4.5 s, check the forefoot on the step |
| Seated ankle circles | Base of right big toe | Right knee | Three-quarter view, watch the reversal |
| Abdominal Excursion | Abdominal surface | Lower spine | Side, focus at 1.5 s |
| Lateral Rib Expansion | Right rib outline | Mid-spine | Front, focus at 1.5 s |

The two torso views track a point on the moving skin. A small cyan ring marks its starting position. Use Focus to see the dot move away from the ring. The breath example follows the authored phases. Scrub through expansion, pause and return to compare the outline against the spine. This is one possible rhythm. It does not measure breathing or tell you how to breathe.

In the goblet squat the bell's weight acts downward during both descent and ascent. The loop band pulls the thighs inward. In each banded rock the orange arrow follows the line from the ankle toward the tie. The knee moves over the planted foot while this line stays nearly still. Direction is illustrative. Arrow length does not indicate tension. Hiding equipment leaves the example unchanged.

Other points track landmarks on the animated skeleton. The thoracic spine stands in for the rib cage and upper chest. The guides remain visible through the figure, so orbit to check depth. A short projected path can hide movement toward the camera. The overlays do not measure muscle activity, force, contact pressure or movement quality.

## Embedding and extending

Load a motion first. The controls use the same methods for exported clips and live Studio drafts.

```ts
import { motionGuideFor } from "anatomy-rig-viewer";

const motion = viewer.getCurrentMotion();
if (motion && motionGuideFor(motion.id)) {
  const previous = viewer.getCameraView();
  viewer.setMotionGuides({ path: true, steady: true, start: true });
  viewer.frameMotionGuides();

  // When closing the guides
  viewer.setMotionGuides(null);
  viewer.restoreCameraView(previous);
}
```

The standalone viewer offers guides on the full figure. The settings are local to the viewer. The motion JSON, exported GLBs and shared links stay unchanged.

To add a demonstration, pair a moving bone and reference bone with short labels in [the guide map](../viewer/src/motion-guides.ts). For bone paths each point tracks the head of its bone. For a breathing illustration use the named surface shape. Optional example text comes from `motionGuideFor(motion.id)?.cue?.(state.phaseLabel)` inside `onFrame`. Check the full motion and the return in two views before choosing a reference. The path uses up to 180 intervals per clip. The dots use the live pose. Studio edits rebuild the path and setup mesh.

Run `make viewer-build viewer-test` with the generated clips available. Check that backward seeks reproduce the trail, that changing a shoulder angle in Studio redraws it, and that closing the guides leaves the playhead alone.
