# R3. Functional assessment demonstrations

**Prototype the 30-Second Chair Stand first.** The viewer already draws the chair. A seated pose fits and the examiner stays alongside. Timed Up and Go needs a new route and armchair. Four-Stage Balance needs an examiner who can hold and release an arm.

This [#104](https://github.com/dixmcmillan/anatomy-rig/issues/104) review follows the 2017 sheets linked by [CDC STEADI](https://www.cdc.gov/steadi/hcp/clinical-resources/index.html). Each demo would show the examiner’s stopwatch, cues and supervision without collecting or interpreting results.

## 30-Second Chair Stand

- **[Setup and illustration](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-30Sec-508.pdf).** The examiner stands beside the participant. Use a straight-backed, armless chair with a 17 in (431.8 mm) seat. Sit in the middle, feet flat, back straight, wrists crossed, hands on opposite shoulders and arms against the chest.
- **Trial.** Start timing on “Go.” The participant stands fully, sits down and repeats. Stop immediately if standing requires arm assistance.
- **End.** Stop at 30 seconds even mid-rise. CDC distinguishes being more than halfway up at expiry from being exactly halfway. Neither extends the trial.

[Bench Sit to Stand](../../motions/bench-sit-to-stand.json) supplies the hinge, rise and descent. The arms reach forward and the figure stands at 3.5 s of a 7 s loop. Raising only the 370 mm bench creates 61.36 mm of overlap at the start. [Chair-Assisted Floor Rise](../../motions/chair-assisted-floor-rise.json) uses a 500 mm seat beside a half-kneeling figure. Reuse its [chair rendering](../../viewer/src/viewer.ts#L104-L126) only.

**Seat check.** In the opening bench pose, set both hips to 81.33° flexion and knees to 83.33°. Use a [bench named `chair_seat`](../../viewer/src/viewer.ts#L1203-L1205) at [0, 0.403, 0] m with size [0.52, 0.347, 0.4318] m in Blender coordinates. In this still, both soles touched the floor. The nearest body vertices cleared the seat by 0.49 mm and the backrest pad by 23.5 mm.

Trying the initial shoulder and elbow angles from [Roman Chair Side Bend](../../motions/incline-roman-chair-side-bend.json) in the live pose left each wrist 54 mm short of the midline. [Self pins](../../schemas/motion-schema.json#L84-L117) offer a chest target but no shoulder target.

**Prototype.** Fit the crossed wrists and check opposite shoulder, seat and sole contacts through the rise and return. Separate setup, “Go,” 30 seconds of repetitions and untimed settling. Caption the early stop rule.

## Timed Up and Go

- **[Setup](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-TUG-508.pdf).** The participant sits back in a standard armchair wearing usual footwear. A walking aid is allowed if needed. Identify a floor line 3 m or 10 ft away. The examiner stays beside the participant throughout.
- **Trial.** Start on “Go” before the rise. Walk to the line, turn and return at the usual pace in both directions.
- **End.** Keep timing through the approach and turn to sit. Stop after the participant sits down again.

Reuse [planted steps](https://github.com/dixmcmillan/anatomy-rig/pull/57) and the [continuous heading](https://github.com/dixmcmillan/anatomy-rig/pull/72) introduced for [#69](https://github.com/dixmcmillan/anatomy-rig/issues/69). The [180° walk](../../motions/walk-180-turn-and-walk-back.json) from [#88](https://github.com/dixmcmillan/anatomy-rig/issues/88) starts standing. Peak forward travel from the starting pelvis was 1.505 m at the pelvis and 1.665 m at the leading foot. The figure finished standing 520 mm left of the start, facing 180°.

**Demo choices.** Add armrests, footwear and a moving examiner. Add a floor stripe 3 m from the front seat edge. CDC leaves the chair reference point unspecified. Show the unaided version and mention the aid option. The [apparatus list](../../schemas/motion-schema.json#L6-L45) lacks moving canes and walkers. Refit the bench rise into the first step, extend the straight sections, turn at the line and steer back to the same chair. Adapt [step turns](../../motions/90-degree-step-turn.json) to face out before sitting.

## Four-Stage Balance Test

- **[Before each stage](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-4Stage-508.pdf).** The examiner explains and demonstrates the stance, stands alongside and holds the participant’s arm during placement. Eyes stay open. No assistive device.
- **Trial.** Once the participant is steady, the examiner releases the arm and stays ready to assist. Start timing after “Ready, begin.” Arms and trunk may move while the feet stay fixed.
- **End.** Say “Stop” after 10 seconds unsupported, then prepare the next stance or finish after stage four. Foot movement or needing support sooner ends the entire test.

| [CDC footprints in order](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-4Stage-508.pdf#page=2) | Reusable pose and missing work |
| --- | --- |
| 1. Side by side | [Narrow Stance Head Turns](../../motions/narrow-stance-head-turns.json) starts centered, feet 13 mm apart. Hold that [opening pose](https://github.com/dixmcmillan/anatomy-rig/pull/58) without turning. |
| 2. Instep touching opposite big toe | [Semi-Tandem Stance](../../motions/semi-tandem-stance.json) starts staggered. At 1.5 s the left big toe is still 13.3 mm from the right foot. Add the assisted step and close the gap at the instep. |
| 3. Heel touching toe in line | [Quiet Tandem Stance](../../motions/quiet-tandem-stance.json) steps in and out but leaves a 10.5 mm gap at 2.625 s. Close it and extend the 2.5 s hold. |
| 4. One foot | [Single Leg Balance](../../motions/single-leg-balance.json) starts with the left foot already lifted. Add the assisted shift onto the right foot and extend the four-second hold. CDC specifies neither side nor knee height. |

## Playback and measurement

The [single-figure solver](../relational-constraints-spec.md#non-goals-phase-6) lacks examiner contact. An illustration can show supervision for Chair Stand. Show grasp and release between separately timed balance holds. Caption the eyes-open instruction for the [featureless head](../rig-architecture.md#cc0-mpfb2-neutral-mannequin-mesh--34-muscle-zones).

Start at 1× with `loop: false` and [range looping cleared](../../viewer/src/viewer.ts#L2384-L2424). Derive each illustrated interval from [playback time](../../viewer/src/viewer.ts#L2732-L2790) relative to its start cue. Seeking, speed changes and a 50 ms frame cap make the viewer unsuitable as a real stopwatch.

Seat, walk and stance checks on [`02b3a22`](https://github.com/dixmcmillan/anatomy-rig/tree/02b3a22bf186bf891f28e158f29cf3eb48c96225) agreed in live and baked poses to the precision shown. Sample the walk at 25 Hz including both ends, measuring world +Z forward and +X left from the first pelvis position. For each foot, select skinned triangles with any vertex weighted primarily to a foot or toe bone. Measure the shortest distance between these surfaces at the listed times. For stage two restrict the left selection to `toe_1_*`.
