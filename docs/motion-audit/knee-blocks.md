# Knee block contact through the rep

In the six clips flagged by the [equipment review](equipment/README.md#blocks-between-the-knees) for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221), both knees now touch the block at every sampled pose. The block is still 88 mm across. The poses bring the thighs closer together, with the same phase times, easing and supports.

| Original at [52ebb29](https://github.com/dixmcmillan/anatomy-rig/commit/52ebb292eda1a78f6523ef57bba198ffebf6fa18) | Revised at the same times and angles |
| --- | --- |
| [![Original knee gaps](equipment/equipment-gaps.jpg)](equipment/equipment-gaps.jpg) | [![Revised knee contact](knee-blocks.jpg)](knee-blocks.jpg) |

Open either sheet at full size. Each row shows the full setup and three close views. **Peak** marks the original inspection time, including across the loop boundary. The last row is the unchanged heel-dig control.

The columns below give the largest signed gap on each side in millimetres, left then right. Negative values indicate shallow skin overlap. Depth is the largest overlap anywhere on the block during the revised rep.

| Clip | Original L / R | Revised L / R | Depth | Playback check |
| --- | ---: | ---: | ---: | --- |
| [Wall sit](../../motions/wall-sit-hamstring-tuck.json) | 40.26 / 40.44 | −0.82 / −0.76 | 0.82 | Both feet stay planted through the 11° tuck. Moving the wall back 5 mm keeps the back within 1.35 mm of it. |
| [Seated calf raise](../../motions/seated-block-calf-raise.json) | 35.94 / 36.09 | −0.91 / −0.84 | 1.04 | The heels rise 45 mm and the knees rise 51 mm. A 2.5 mm seat adjustment keeps the seat within 1.67 mm of the bench. |
| [Mini wipers](../../motions/mini-wipers.json) | 35.24 / 35.23 | −0.41 / −0.41 | 1.07 | A mirrored 2.3° shift at the hips keeps both sides in contact at 1.2 and 3.5 s. The pelvis still turns 15° each way. |
| [Single-leg bridge](../../motions/single-leg-heel-dig-bridge.json) | 34.35 / 32.16 | −1.03 / −0.94 | 1.06 | The knees stay level. The pelvis rises 58 mm and the free heel clears the pad by at least 118 mm. Since the [low back repair](low-back-curl/README.md) these are 59 and 111 mm. |
| [Supine hamstring activation](../../motions/supine-hamstring-activation.json) | 33.62 / 33.63 | −1.03 / −1.03 | 1.08 | Both heels stay on the bench through 87 mm of pelvic lift, now 59 mm since the [low back repair](low-back-curl/README.md). |
| [Cross crunch](../../motions/knees-up-cross-crunch.json) | 33.62 / 33.62 | −1.01 / −1.00 | 1.01 | The bent legs stay raised through both weighted reaches. |
| [Heel dig](../../motions/heel-dig-with-block.json) | 1.04 / 1.05 | 1.04 / 1.05 | 0 | Both heels stay on the pad. |

## Support and stance

The wall sit and seated calf raise now start with the ankles about 244 mm apart, down from 368 and 353 mm respectively. This puts the feet under the narrower knees. The calf raise retains the original 32° foot roll and about 6 mm of measured forefoot travel.

The two supine bench exercises originally left 15 to 30 mm under the supporting heels. Adjusting the starting lumbar angle by 2.4° and changing hip, knee and ankle flexion keep the lowest heel vertices within 0.83 mm of the 417 mm pad. In the single-leg bridge, matching the hip angles levels the knees. The right knee bends less than the left so the right heel stays raised.

[![Single-leg and two-leg heel support at setup and lift, original and revised](knee-block-heels.jpg)](knee-block-heels.jpg)

The side views use `view=1.16_0.425_0.33_0_0.387_0.42` at 0 and 1.4 s. The knee sheets use the [equipment capture plan](../../scripts/audit/triage.mjs).

## Coverage and limits

Both runs used Blender 5.3.1 and Node 24.24.0 with the same compiler, rig and viewer. Each sampled 3,802 poses across ten clips, including baked frames, half frames, authored keys and endpoints. The six repairs went from 14 attachment events to zero. Headless Playwright played all ten revised exports through the loop seam in full and close views with props on and highlights off.

The other three unchanged clips also match their original measurements. Wall hamstring activation peaks at 1.04 / 1.05 mm. Seated hip IR lift-off (23.15 / 27.71 mm) and side-lying hip IR isometric (24.97 / 10.78 mm) still have gaps below the 30 mm review threshold. The two hand-to-dowel flags in seated hip IR lift-off remain. The [audit](../../scripts/audit/README.md#equipment-contacts) uses the nearest skin vertex in each knee region. It cannot establish pressure, rule out contact between samples or test the full dumbbell surface.

To repeat with [fresh exports](../../scripts/audit/README.md#run), run the build, scan and capture on each version. Run the [regression test](../../scripts/audit/knee-blocks.test.mjs) on the revised version.

```sh
make build viewer-lib
node scripts/audit/run.mjs wall-sit-hamstring-tuck seated-block-calf-raise mini-wipers \
  single-leg-heel-dig-bridge supine-hamstring-activation knees-up-cross-crunch \
  heel-dig-with-block wall-hamstring-activation seated-hip-ir-liftoff side-lying-hip-ir-isometric
node scripts/audit/evidence.mjs --triage equipment-gaps
node --test scripts/audit/knee-blocks.test.mjs
```
