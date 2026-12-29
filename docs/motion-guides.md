# Motion guides

In the library, select **Motion guides** under **All builds & tools**. Open **Pull-Up (Overhand Bar Grip)** and pause at **Hold** (1.8 s). Switch **Relative to chest** to **In room**. The dot stays on the lower tip of the right shoulder blade. Its path changes because the chest rises during the pull.

![The same pull-up at 1.8 seconds relative to the chest and in the room, then the right elbow and supporting left hand during a row](landmark-tracking.jpg)

## Reading the guides

- **Track** selects one point where a movement offers a choice. Change points at the same instant or loop a phase and compare successive passes.
- **Path** shows the full route. The solid cyan dot follows the live pose. The bright section leads into it. A hollow cyan ring marks the start on the pulling and breathing examples. Seeking backward reconstructs the trail at that time.
- **Relative to chest** carries the whole path, including the starting ring, with the upper chest as it turns and travels. **In room** keeps the route fixed. The three pulls offer both views. All other examples use the room.
- The **gold ring** stays where the reference started in the room. The gold dot follows the actual hand, ankle or other named reference. Watch for separation. The hand marker follows the base of the middle finger, above the contact surface.
- **Start pose** adds a translucent blue copy of the figure at time zero in the room. Equipment stays with the moving figure. **Fade** softens the surface away from the tracked point while Path is on. Both work with muscle highlights off.
- The **magnifier** fits the path and visible reference. Hide the reference for a closer look. Tap the magnifier again to return or pick a camera preset. On the three pulls, opening guides from a preset starts focused. The row switches from its default three-quarter view to Right Side to expose the working arm. Manual orbits stay put on entry.
- **×** restores the camera from before opening guides and removes the overlays. Playback keeps its current time and play state. Close guides to open **Shoulder anatomy** or compare two figures. Loading a different movement clears the guide. Choosing another result with the Motion guides filter active opens that movement’s own guide.

## Points and phases to compare

| Movement | Track | Gold reference | Try this |
| --- | --- | --- | --- |
| [Scapular Pull-Up](../motions/scapular-pull-up.json) | Right blade tip or elbow | Right hand on bar | Back, 0.5 to 1.83 s. How far does the blade slide against the chest with the arms long? Compare with the return from 2.67 s. |
| [Pull-Up](../motions/pull-up.json) | Right blade tip or elbow | Right hand on bar | Back, loop Draw down (0 to 0.6 s), then Pull (0.6 to 1.8 s). When do the elbows bend? Check the return from 2.5 s. |
| [Single-Arm Dumbbell Row](../motions/single-arm-dumbbell-row.json) | Right blade tip, elbow or wrist | Left hand on bench | Right Side, pull to 1.35 s and lower from 2 s. How much does the elbow move relative to the turning chest? |
| [Bench Sit to Stand](../motions/bench-sit-to-stand.json) | Upper chest or pelvis | Right ankle | Right Side, Lean forward (0 to 1.5 s), then Stand (to 3.5 s). Which point travels forward first? |
| [Half-Kneel to Stand](../motions/half-kneel-to-stand.json) | Right knee or base of right big toe | Left ankle | Right Side, follow Rise (0.625 s) into Step in (2 s). Compare the knee lift with the step. Both feet are pinned at Stand (3.5 s). The right pin releases by 5.5 s during Step back. |
| [Single Leg Romanian Deadlift](../motions/single-leg-romanian-deadlift.json) | Left ankle or upper chest | Right ankle | Right Side, hinge to 4 s and stand by 6 s. Which way does the free ankle travel as the chest tips forward? |
| Bodyweight, hip-led and kettlebell goblet squats | Pelvis or right knee | Right ankle | Right Side, compare knee travel with hip depth at 1.85, 2.6 and 1.65 s respectively. Try the supported [figure builds](figure-builds.md). |
| Wall-Reach Hip Hinge | Pelvis or right knee | Right ankle | Right Side at Tap (2.5 s). How far does the knee move while the hips reach back? |

### Where the markers come from

The **right blade tip** is the inferior angle of the illustrative [shoulder cutaway](shoulder-cutaway.md). The guide uses the first lowest vertex of the right scapula in the fitted atlas at rest (index 1080), transformed by the same moving plate as the cutaway. The short rig segment alone ends near the socket. The visible blade loads from the same atlas chunk. See the [mesh attribution and license](shoulder-cutaway.md#mesh-source-and-regeneration).

For **Relative to chest**, each sample is converted from world space into the local coordinates of `spine_thoracic_upper` at that sample’s time. The live upper-chest transform places the route back in the scene. The marker comes directly from the current pose, including between samples. The elbow point shows joint travel. Inspect the arm segments to see whether the elbow bends.

The other skeletal markers follow bone origins. The elbow uses `forearm_R`, the wrist uses `hand_R`, and the bar and bench hands use `middle_01_R` and `middle_01_L`. The upper chest uses `spine_thoracic_upper`. The pelvis, knee, ankle and big toe use `pelvis`, `shin`, `hindfoot` and `toe_1_01` with the indicated side where applicable. Both bar clips include the bar and authored grips. The full pull-up pins both grips, and the row pins the left palm to the bench. The half-kneel uses keyframe floor pins. The seated rise uses both feet and the single-leg hinge uses the right foot as its ground anchor.

## Other demonstrations

![Three demonstrations showing a wrist arc, a hand turning around a steady elbow, and the chest moving above a planted wrist](motion-guides.png)

| Demonstration | Moving landmark | Steady reference | Try this view |
| --- | --- | --- | --- |
| Shoulder CAR | Right wrist | Rib cage | Right Side at 5.6 s, then orbit to see the sweep |
| Standing Overhead Press | Right wrist | Rib cage | Front at 1.8 s with Start pose |
| Wall Slide | Right wrist | Rib cage | Right Side at 3 s with the wall visible |
| Overhead Shoulder Axial Rotation | Base of right middle finger | Right elbow | Focus from the three-quarter view. Scrub from 1 to 2 s and back. |
| Quadruped Scapular Push-Up | Upper chest | Right wrist | Right Side at 2 s with Start pose |
| Knee-to-wall, banded and elevated-foot ankle rocks | Right knee | Right ankle | Keep heel and wall or pole in view |
| Both heel drops off a step | Right ankle | Base of right big toe | Right Side at 4.5 s, check the forefoot on the step |
| Seated ankle circles | Base of right big toe | Right knee | Three-quarter view, watch the reversal |
| Abdominal Excursion | Abdominal surface | Lower spine | Right Side, focus at 1.5 s |
| Lateral Rib Expansion | Right rib outline | Mid-spine | Front, focus at 1.5 s |

The rib cage reference uses `spine_thoracic_mid`. Each breathing example follows the right-side vertex with the greatest displacement in its named shape target, `abdominal_excursion` or `lateral_rib_expansion`. Compare it against `spine_lumbar_upper` or `spine_thoracic_lower` respectively. The illustrative breath cues follow expansion (1 to 2 s), pause (2 to 3 s) and return (3 to 4 s). They illustrate one rhythm and do not measure breathing.

The goblet squat’s bell and thigh loop and the two banded rocks’ ankle-to-pole attachments supply the resistance illustrations. In the rocks, compare Rock forward (1 to 2.75 s) and Rock back (4.25 to 6 s). The arrow shows the line toward the tie. Its length does not indicate tension. Hiding equipment leaves the authored movement unchanged.

Guides remain visible through the figure. Orbit to check depth. A short projected path can hide motion toward the camera. These examples do not measure forces, contact pressure or muscle activity, diagnose conditions or score form.

## Embedding and extending

Load a motion first. The controls use the same methods for exported clips and live Studio drafts.

```ts
import { motionGuideFor } from "anatomy-rig-viewer";

const motion = viewer.getCurrentMotion();
const guide = motion && motionGuideFor(motion.id);
if (guide) {
  const previous = viewer.getCameraView();
  viewer.setMotionGuides({
    path: true, steady: true, start: false, fade: true,
    landmark: guide.moving, frame: guide.chestFrame ? "chest" : "room",
  });
  viewer.frameMotionGuides();

  // When closing the guides
  viewer.setMotionGuides(null);
  viewer.restoreCameraView(previous);
}
```

Use `guide.alternatives` for additional choices. Pass a choice’s `moving` value as `landmark`. An omitted or unsupported landmark uses the default point. The API defaults to room coordinates and an unfaded figure. Guide settings stay local to the viewer.

The [guide map](../viewer/src/motion-guides.ts) also supplies the library filter, questions and illustrative phase cues. Check the full motion and return in two views before choosing a reference. Paths use up to 180 intervals per clip. Studio edits and build changes rebuild the path and setup mesh.

Run `make viewer-build viewer-test` with the generated clips available. Check that backward seeks reproduce the trail, changing a shoulder angle in Studio redraws it and closing the guides leaves the playhead alone.
