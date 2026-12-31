# Floor rest in side lying

A figure lying on its side should rest on the lower shoulder, hip and leg. In seven clips the lower hip floated 35 to 75 mm above the floor. The compiler sets the lowest skin vertex of the whole body on the floor, so a grounded arm or foot hid the gap.

## Measurements

Smallest height of the skin above the floor on the Original figure, in millimetres, as the lowest and highest value over every half frame. The hip covers the pelvis and upper thigh. The thigh is the lower half of the bottom thigh. The shoulder covers the bottom shoulder blade and upper arm. All of these clips lie on the right side.

| Clip | Hip before | Hip after | Thigh before | Thigh after | Shoulder before | Shoulder after |
| --- | --- | --- | --- | --- | --- | --- |
| [Adduction into extension](floor-rest-adduction-extension.jpg) | 52.7 to 53.0 | 0.0 to 1.0 | 23.9 | 0.7 to 1.7 | 1.5 | 1.1 to 1.4 |
| [Bent-knee abduction](floor-rest-bent-knee-abduction.jpg) | 41.2 | 3.8 | 35.6 | 2.0 | 0.0 | 1.5 |
| [Lateral leg raise](floor-rest-lateral-leg-raise.jpg) | 42.2 | 1.0 | 23.9 | 1.7 | 1.4 | 2.0 |
| [Hip internal rotation isometric](floor-rest-hip-ir-isometric.jpg) | 34.9 to 38.3 | 0.3 to 2.3 | 29.9 to 35.8 | 0.9 to 3.1 | 1.5 | 1.0 |
| [Side-supported hip extension and adduction](floor-rest-side-supported-hip-extension-adduction.jpg) | 59.4 to 75.0 | 0.3 to 4.7 | 54.5 to 80.3 | 0.9 to 22.7 | 0.0 | 0.7 to 1.3 |
| [Side-supported adduction with hip flexion](floor-rest-side-supported-hip-flexion.jpg) | 59.4 to 75.0 | 0.3 to 4.8 | 54.5 to 80.5 | 0.9 to 23.0 | 0.0 | 0.7 to 1.3 |
| [Sleeper internal rotation](floor-rest-sleeper-shoulder-ir.jpg) | 36.2 | 0.1 to 1.9 | 31.0 | 1.0 to 2.8 | 9.7 to 12.3 | 3.4 to 6.1 |

No skin goes more than 0.1 mm below the floor. In the two side-supported clips the bottom leg is the one that works, so its thigh leaves the floor from 1.2 s until it returns.

These clips already rested the hip and were not changed:

| Clip | Hip | Thigh | Shoulder |
| --- | --- | --- | --- |
| Clamshell, external rotation | 0.0 | 0.1 | 15.0 |
| Hip capsular CAR | 1.0 | 1.7 | 18.3 |
| Hip internal rotation | 0.4 | 1.1 | 1.5 |
| Open book | 0.0 to 0.5 | 0.8 to 1.3 | 0.6 to 1.2 |
| Sciatic knee glide | 0.5 | 0.5 | 15.9 |
| Shoulder clock | 5.9 | 6.2 | 17.2 |
| Side kick front and back | 2.4 | 0.8 | 25.2 |

In the clips with a shoulder reading of 15 mm or more, the upper arm just above the elbow rests within 11 mm of the floor. The rib cage sits 29 to 81 mm up in every clip, before and after, because the shoulder is wider. Side planks and side bridges lift the hip on purpose. In the segmental rolls and in [side lying to sitting](../../motions/side-lying-to-sitting-at-bed-edge.json) the body leaves its side.

## What changed

- **Trunk.** The lumbar spine bends 13 to 17° to let the pelvis down and the thoracic spine bends 10 to 17° back, so the rib cage stays level. [Side-lying hip internal rotation](../../motions/side-lying-hip-internal-rotation.json) already used this shape.
- **Bottom leg.** It turns with the pelvis so that the thigh and shin lie flat.
- **Head and bottom arm.** The head still rests on the upper arm, within 1 mm, and the arm lies on the floor. The nearest forearm skin is at least 12 mm from the head. The two side-supported clips still had the older pose with the forearm 25 mm inside the head. They now use the same arm support. The [arm survey](self-contact.md#library-survey-of-arm-and-hand-penetration) scanner reports 0 mm for both, down from 24.5.
- **Steps.** The pelvis comes down about 70 mm in the three clips with the top ankle on a step. The steps come down with it, from 190 to 120 mm and from 193 to 123 mm. The top leg keeps its angles.
- **Isometric.** The top foot turns through the same 32°. The knees are now staggered by 14° of hip flexion, with the bottom knee further forward, so the block sits at an angle. Both knees stay within 2 mm of it. Level thighs left either the hip 6 to 11 mm up or a gap at the block.
- **Sleeper.** The head stays on its block and the legs stay stacked. The linked hands still overlap, by 18.5 mm instead of 21.3.

Phases, cues and timing are the same.

## Reproduce

```sh
node --test scripts/audit/side-lying-floor.test.mjs scripts/audit/self-contact.test.mjs
```

The [floor test](../../scripts/audit/side-lying-floor.test.mjs) reads each part by itself at every half frame. It fails on all seven original clips. The sheets show the same camera and times before and after. These numbers cover the Original figure only.
