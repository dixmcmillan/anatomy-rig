# R1. Moving foam roller

**Keep the supporting foot planted for the first calf roll.** With poses fitted to a 60 mm roll under a 120 mm hip shift, the right calf stayed within 1.3 mm of the cylinder. Holding the roller still produced 12.9 mm of overlap. The [roller tests](https://github.com/dixmcmillan/anatomy-rig/issues/102) used temporary clips and a viewer override on [`02b3a22`](https://github.com/dixmcmillan/anatomy-rig/tree/02b3a22bf186bf891f28e158f29cf3eb48c96225). They measure geometry only.

| Pattern | Decision |
| --- | --- |
| [Calf](https://www.hss.edu/health-library/move-better/foam-roller-exercises) | Prototype the planted variation first. Retest before adding foot rotation or a longer stroke. |
| [Quadriceps](https://sportsrehab.ucsf.edu/sites/g/files/tkssra10961/files/doc/Foam_Rolling_Protocol_Nov2025.pdf#page=2) | Try the same track next with forearm and opposite leg support. Check the front of the thigh and stop short of the knee. |
| [Gluteal](https://sportsrehab.ucsf.edu/sites/g/files/tkssra10961/files/doc/Foam_Rolling_Protocol_Nov2025.pdf#page=1) | Defer until a one-sided lean keeps the contact inside the barrel with the hand and opposite foot planted. Check lateral sliding. |
| [Upper back](https://www.hss.edu/health-library/move-better/foam-roller-exercises) | Test a separate transverse roll under the ribcage with feet planted and hips raised. Check both shoulders and head clearance. The [ACE parallel setup](https://www.acefitness.org/resources/everyone/blog/5624/foam-rolling-101/) has a different axle direction. |

## Contact through the turn

Distances in millimetres, negative for overlap. Both strokes and both playback paths gave the same ranges rounded as shown.

| Body support | Fixed cylinder | Traveling cylinder |
| --- | ---: | ---: |
| [J5 thigh control](../../motions/foam-roller-banded-hip-traction.json) | −0.90 to +1.39 | Untested |
| Right calf, both palms and left sole planted | −12.89 to −0.95 | −0.95 to +1.24 |
| Same calf, left foot released at the turn | −0.95 to +47.17 | −0.95 to +68.16 |

The [J5 control](https://github.com/dixmcmillan/anatomy-rig/pull/82) reproduced the original contact with the center at (−214, −315, 60) mm and heel 187–203 mm above the floor. In the planted calf test, the palms and sole stayed within 0.01 mm of the floor. With travel, the nearest point on the calf moved from 171 to 114 mm below the knee and back.

Releasing the left foot made the hands determine [pelvis position](../../viewer/src/solver.ts#L2377-L2452). The hip advanced only 29 mm before reversing and rose 31 mm. Changing support requires refitting the poses.

Headless Playwright ran all five cases at 1× from the side and an oblique angle in both the live draft and Blender GLB viewer. The calf slid over the fixed roller and clipped its top at reversal. A temporary stripe showed the traveling roller turning out and back under the calf. Both paths showed daylight on foot release. The [64-sided mesh](../../viewer/src/viewer.ts#L1191-L1203) touched the floor when fixed and stayed within 0.073 mm while rolling.

## Repeat the comparison

Use [Blender coordinates](../rig-architecture.md#coordinate--axis-contract), 24 fps, `ground_contact: "none"`, floor pins `hand_L`, `hand_R`, `foot_L` and smooth keys at 0, 1.5 and 3 seconds. Repeat the first pose at 3 seconds. For release, omit the foot from the middle key's pin list.

| Angle in degrees | Start | Turn |
| --- | ---: | ---: |
| Left hip flexion | 83.6673 | 88.7126 |
| Left knee flexion | 110.521 | 129.3776 |
| Left ankle dorsiflexion | −23.1463 | −9.335 |
| Right hip flexion | 46.92 | 48.77 |

Hold pelvic anterior tilt −50°, neck flexion 22°, both shoulders at −44° flexion and 5° abduction, right ankle dorsiflexion −6°. Explicitly set `thigh_twist_external_L` and `tibial_external_rotation_L` to zero. Leave other angles unspecified.

Use the [default roller](../authoring-motions.md#long-axis-hip-traction) at zero yaw. Set its center to (−214, −670 − s, 60) mm and its spin about +X to `s / 60` radians. Keep `s = 0` or ease it 0 → 60 → 0 mm with the body keys. Spin reaches +57.30° and returns to zero. For [rolling without slip at the floor](https://openstax.org/books/university-physics-volume-1/pages/11-1-rolling-motion), the top moves twice as fast as the center.

Sample both paths at 48 Hz including endpoints and the midpoints between baked frames. Live and baked gaps differed by less than 0.052 mm at any sample. Project skinned triangle edges around `shin_R` or the right thigh onto YZ. Take the shortest distance to the axis within the straight barrel and subtract the full 60 mm radius. The [collision check](../../scripts/verify_rig.py#L1892-L1897) uses a 4 mm inset.

Estimate sliding by following each nearest edge point across adjacent samples. Subtract the roller surface motion along the tangent and sum absolute differences per stroke. With planted support, relative travel fell from 122 mm when fixed to 3.8 mm live and 4.6 mm baked when rolling.

## Smallest reusable change

The [schema](../../schemas/motion-schema.json#L6-L45) fixes each roller in place. [Blender](../../scripts/compile_motion.py#L1129-L1186) and [TypeScript](../../viewer/src/solver.ts#L1648-L1716) treat the top as a plane. Keep J5 fixed. Add an optional track of time, signed travel and easing to the roller. [Draft entries](../../viewer/src/viewer.ts#L838-L866) and the [slim manifest](../../scripts/manifest_utils.py#L13-L48) already carry apparatus data. A standalone GLB contains only the figure.

In [updateProps](../../viewer/src/viewer.ts#L1941-L1957), sample absolute playback time, move along local −Y and spin the marked cylinder about its axle. Require equal diameters, check collisions at the moving center and reject pins on moving rollers until both solvers support curved contact.
