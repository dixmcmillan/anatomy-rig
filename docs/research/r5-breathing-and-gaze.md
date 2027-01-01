# R5. Breathing and gaze

**Prototype abdominal excursion first, then rib expansion with a torso mask.** Without the mask, rib expansion moved arm skin by 6.17 mm. Test tracking with the head still before adding head motion. Use close views for both. The [#106](https://github.com/dixmcmillan/anatomy-rig/issues/106) tests used temporary clips and viewer overrides on [`02b3a22`](https://github.com/dixmcmillan/anatomy-rig/tree/02b3a22bf186bf891f28e158f29cf3eb48c96225).

## What the existing clips show

- [Pilates Hundred](../../motions/pilates-hundred.json) keeps the [reviewed timing](https://github.com/dixmcmillan/anatomy-rig/pull/63) of five pumps in and [five out](../../motions/pilates-hundred.json#L426-L447). All 21 keys hold 20° lumbar and 30° thoracic flexion since the [seat curl repair](../motion-audit/seat-curl-support/README.md). They held 5° and 21° for the measurements here. Sampled at 48 Hz live and baked, the lower chest stayed 291.682 mm wide and the abdominal point moved less than 0.001 mm. The abdominal [highlight](../../viewer/src/viewer.ts#L2526-L2565) changes color. The rig has no breathing control. A standing control with [5° thoracic extension](../../schemas/rig-schema.json#L2723-L2740) moved the base of the neck 18.8 mm backward while chest width stayed constant.
- [Narrow Stance Head Turns](../../motions/narrow-stance-head-turns.json) turns 40° left, split evenly between [two neck bones](../../schemas/rig-schema.json#L2805-L2818). The [90-bone figure](../rig-architecture.md) has a featureless head and no eye joints. In a control, two sight lines fixed to the head initially met at the target. At full turn they missed by 49.9° and 54.6°.

## Four independent tests

Use a standing draft with both feet grounded, highlights off and unlisted angles zero. At 24 fps, go from rest to peak in one second and reverse over the next second. Headless Playwright ran each test at 1× on a live draft and a Blender export. Distances below are horizontal CSS pixels from rest to peak in the close view.

| Test | Action at peak | Phone | Desktop |
| --- | --- | ---: | ---: |
| Abdomen, right side view, both shoulders flexed 90° | Move the front surface 10 mm forward. Watch the profile. | 5 | 8 |
| Ribs, front view, both shoulders abducted 22° | Move each side 8 mm outward. Watch both edges. | 6–7 each | 9 each |
| Tracking, head still | Move the target 70 mm toward the figure’s left. Both pupils follow. | 3.6–3.8 | 5.1–5.4 |
| Fixed target | Set `neck_rotation_left` to 12°. Both pupils move right within the eyes. | 4.8–5.4 | 6.8–7.6 |

Measure the **silhouette** across the row through each landmark. The abdominal point itself projected 9.5 pixels forward on the phone, almost twice the visible movement. At 2 mm per side the rib outline moved just 2 pixels on the phone. Use a reference outline for subtle changes. Tracking moved each pupil under one pixel in the phone’s full-body view. Extend the [detail framing](../../viewer/src/viewer.ts#L2187-L2211) to the torso and face, keeping the camera still across the clip.

**Proposed acceptance.** Require at least 3 pixels of travel and a clean return in each test.

- For breathing, keep the spine fixed and drift below 1 mm at the inactive torso region, arms and pelvis.
- During tracking keep head rotation below 0.1°. During the turn keep the marker fixed in world space. Keep both sight lines within 1° of the target, both pupils inside their outlines and the marker clear of the eyes. The spine stayed still. Neck weights moved one shoulder vertex 1.00 mm during the turn.

## Breathing changes

Add two optional, independent 0–1 shape weights to the [keyframes](../../schemas/motion-schema.json#L246-L298), defaulting to zero. Define them separately from angles in the [rig schema](../../schemas/rig-schema.json), validate their ranges and expose them in Studio. Add two torso shapes alongside the [eight shoulder, hip and knee correctives](../../scripts/build_rig.py#L284-L299) and update the [shape count check](../../scripts/verify_rig.py#L175-L178). Interpolate weights in [Blender](../../scripts/compile_motion.py#L2976-L3028) and the [live solver](../../viewer/src/solver.ts#L3806-L3834) after reset and before floor contact. Check the baked weights by name and compare the surface between frames.

The same two shapes baked onto the existing five-second clips produced 16.00 mm extra width alone at 1 s, then 9.99–10.00 mm abdominal travel alone at 3 s. The mask reduced unintended arm displacement to less than 0.001 mm. With Blender 5.3.1 each GLB grew by 72,504 bytes even with both weights zero. Animating them added another 4,764 bytes. Omit unused shapes from unrelated clips.

## Gaze changes

For the viewer, attach two outlined eyes to the head. Add an optional track of time and world position in metres to the [motion schema](../../schemas/motion-schema.json), [draft](../../viewer/src/viewer.ts#L838-L875), [registry](../../viewer/src/registry.ts#L240-L263) and [slim manifest](../../scripts/manifest_utils.py#L13-L48). Validate times and coordinates. One point suffices for fixation. Sample at playback time and aim from each moving eye separately. At 12° left the two local directions reached 21.2° and 11.3° right. Negating neck rotation alone misses the near target.

The frontal overlay projects the marker onto the chest. Provide an oblique view to clarify depth and test occlusion before supporting other views. A standalone GLB would need visible eye geometry, animated eye rotations and a target node. The overlay needs no new bones or Blender animation.

<details>
<summary>Repeat the measurements</summary>

- Use [glTF axes](../rig-architecture.md#coordinate--axis-contract) in millimetres. Select the rest vertices nearest (±145.841, 1222.023, 27.241) and (18.615, 1075.292, 133.228). Only move vertices whose largest weight belongs to a spine bone. At distance `d` from each landmark use weight `(1 + cos(πd/95))/2` out to 95 mm, then zero. Use the same curve over time with a one-second radius around each peak. The live experiment shifted rest positions directly. The bake used temporary shape keys.
- Offset the initial head origin by (±32, 50, 123) and carry these points with the head. Place an 18-pixel dot 350 mm forward of their initial midpoint. Use smooth easing for the target or neck. Project a 26 × 16 mm outline at each eye and shift a pupil of radius 4.4 mm by `18 sin(local yaw)` mm along the head’s own X axis. Measure relative to the outline center. The live 15° trial left just 0.73 pixels of horizontal clearance on the phone. Reducing the turn to 12° left 1.98 pixels.
- Use [manual camera views](../../viewer/src/viewer.ts#L2248-L2270) with 40° vertical field of view. Aim from (0, 1185, 760) for ribs or (−720, 1185, 40) for abdomen at (0, 1150, 40). Aim from (0, 1815, 790) at (0, 1640, 140) for gaze. At 390 × 844 and 1440 × 960 the canvases measured 390 × 516 and 872 × 732. Sample at 48 Hz including endpoints. Live versus baked differences stayed below 0.018 mm for torso measurements and 0.021° for eye yaw using the same viewer overlay.

</details>

## Naming limits

The exaggerated surface shifts isolate directions. [A seated study](https://pubmed.ncbi.nlm.nih.gov/9375316/) observed upward, forward and lateral rib motion with predominantly forward abdominal motion. Have a respiratory clinician review the combined shape, scale and timing before naming a breathing technique. These tests cannot measure pressure or diaphragm motion.

Use “follow a moving target” and “keep looking at a fixed target” pending vestibular review. The animation cannot establish vestibular function. The [APTA guideline](https://pubmed.ncbi.nlm.nih.gov/34864777/) advises against prescribing isolated eye tracking for gaze stability in peripheral vestibular hypofunction.
