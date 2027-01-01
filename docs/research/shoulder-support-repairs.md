# Shoulder support and load paths

[Contact audit #221](https://github.com/dixmcmillan/anatomy-rig/issues/221) · [Original questions](cue-timing-shoulders.md#pose-follow-up) · [Compiled checks](../../scripts/audit/shoulder-support.test.mjs)

Seven local repairs and four prone controls. Left is [v0.5.0](https://github.com/dixmcmillan/anatomy-rig/commit/c7e8840e94f74f0bd8878f006a6d6432b0d52efe), right is the repaired export. Both use the indicated time, identical cameras and equipment on. Distances are in millimetres. Negative distances mean penetration.

![Matched front views of the two curls at the seam, the arm bar from the feet and side views of the two presses at full reach](shoulder-support-repairs.jpg)

## Both hands and both thighs

| Replay with the local viewer | Before, each side | After, each side |
| --- | --- | --- |
| Seated [seam](http://localhost:5173/?motion=seated-external-rotation-curl&t=0&view=-0.19_0.695_0.981_-0.21_0.555_0.154) and [tightest frame](http://localhost:5173/?motion=seated-external-rotation-curl&t=0.133333&view=-0.19_0.695_0.981_-0.21_0.555_0.154) | 55/397 crossings at 6.267–6.6 and 0–0.55 s. Worst −26.05 | 0/397. About +11 at the seam, minimum +6.24 at 0.133 s |
| Standing [lower](http://localhost:5173/?motion=zero-curl-external-rotation&t=5.6&view=front) and [seam](http://localhost:5173/?motion=zero-curl-external-rotation&t=6.6&view=-0.213_0.968_0.979_-0.18_0.889_0.06) | 80/397 crossings at 5.533–6.6 and 0–0.233 s. Worst −8.43 | 0/397. Minimum +12.44 at the seam |

Opening the upper arms to 11° seated and 8.5° standing clears the legs without turning in early. Both curl to 1.2 s and open to 54° at 2.7. The seated arms lower immediately. The standing arms hold until 4. Both retain 51° at 5.6 before turning back. Feet stay down. The nearest seat skin is +3.57 over the bench, with at least 49 between weight and pad bounds.

The four loaded repairs keep their original grip settings. Local little-finger adduction clears the inside collar and head while the fingers still wrap the handle. On the curls the nearest grip vertices move from −6.82 to +0.95 at the collar and −1.82 to +5.95 at the head. No sampled triangle crosses a weight except the holding hand on its own handle. **Separate finding** for the other [grips in the library](cue-timing-shoulders.md#pose-follow-up) remains open. These examples do not establish one finger fit for all grips.

## Left roll and vertical reach

[The original source](https://github.com/dixmcmillan/anatomy-rig/blob/6de8d02/motions/dumbbell-arm-bar-roll.json) specifies a left roll, right knuckles reaching up and a rib unwind. Compare [start](http://localhost:5173/?motion=dumbbell-arm-bar-roll&t=0&view=0_0.55_1.7_0_0.29_-0.32), [reach](http://localhost:5173/?motion=dumbbell-arm-bar-roll&t=1.4&view=0_0.55_1.7_0_0.29_-0.32) and [return](http://localhost:5173/?motion=dumbbell-arm-bar-roll&t=2.9&view=top).

- The left shoulder previously rose 67 while the right fell 27. With 17° left rotation and 14° right scapular protraction the left drops 23 and the right rises 95. The handle rises 95, pauses at 1.4–2 s, then returns at 3.8. The right elbow stays at 10.9°.
- Peak horizontal handle distance from the right shoulder falls from 288.6 to 6.64. Over the whole rep, handle travel spans 7.4 across and 4.9 fore and aft. Wrist distance from the shoulder line is 13.5–17.3. The handle and wrist have different centers.
- The right foot previously rose 178. With the bent-knee base reset, both soles stay within 1.2, head and trunk within 0.8 and seat within 3.2. The extended left hand approaches to +3.57. This is a small rib roll with both feet down. A larger roll with a leg crossing would need a separate choice of variant.

## Long elbows and support

[The block press](https://github.com/dixmcmillan/anatomy-rig/blob/6de8d02/motions/one-arm-kneeling-scapular-push-up.json) calls for protraction over a long arm, as does the [two-hand control](https://github.com/dixmcmillan/anatomy-rig/blob/0ffa7a2/motions/quadruped-scapular-push-up.json). Fit the kneeling position and block to the reach, keep both shins planted, and open the support hands locally. A fingertip near zero had hidden a palm gap of 16 in **both** clips.

| Replay | Solved elbow bend before → after | Nearest palm / thumb / finger skin after | Chest rise |
| --- | --- | --- | ---: |
| [Left hand on block at 1.4 s](http://localhost:5173/?motion=one-arm-kneeling-scapular-push-up&t=1.4&view=1.549455_0.424161_0.739918_0.16_0.38_0.53) | 83–104° → 8.7–12.3° for a 12° request | 0.45–0.48 / 0.32–0.36 / 0.11–0.15 | 82.6 |
| [Both hands at 2 s](http://localhost:5173/?motion=quadruped-scapular-push-up&t=2&view=-1.55_0.35_0.55_0_0.3_0.46) | 40–43° → 11.2–12.9° | 0.34–0.35 / 0.21–0.24 / 0–0.03 | 65.3 |

Wrist displacement stays below 1 and shin gaps below 0.7. All left hand vertices project inside the 170 × 230 block top at height 115. The free elbow stays folded at 128.5°. The elbow region previously had up to 63 vertices inside the trunk and now has zero by the [two-sided ray test](../../scripts/audit/geometry.mjs). Palm contact is at the little-finger edge. The central hand arches about 6 above the plane. These minima cannot establish pressure distribution.

- **[Supported rotation](http://localhost:5173/?motion=bench-external-rotation-eccentric&t=4.867&view=-1.06965_1.060879_0.249881_-0.35_1.037_0.006)**. Adjust the local elbow pin through the 4 s lower and 1.4 s reset. Elbow skin over the finite 976-high pad goes from +7.23–11.76 to +0.12–2.43, largest at 4.867 s. Elbow center travel stays below 6 with 89.5° bend. Weight bounds clear the pad by at least 14. The general screen marks the changing offset uncertain, so test the surface directly.
- **[Supine punch](http://localhost:5173/?motion=supine-serratus-punch&t=2&view=side_right)**. Seat +14.2 → +2.42 and trunk +10.4–12 → 0. Head +0.08 and feet +0.19. Both wrists still rise 59 with 6.6° elbow bend.
- **[Prone I](http://localhost:5173/?motion=prone-i-raise&t=1&view=side_right), [T](http://localhost:5173/?motion=prone-t-raise&t=1&view=side_right), [W](http://localhost:5173/?motion=prone-w-raise&t=1&view=side_right) and [Y](http://localhost:5173/?motion=prone-y-raise&t=1&view=side_right)**. Trunk +0.14 and head +12.81 throughout. No forehead rest specified in [the source](https://github.com/dixmcmillan/anatomy-rig/blob/0ffa7a2/motions/prone-y-raise.json). Retained active clearance. Confirm only if a supported-head variant is intended. Since replaced: the forehead now rests on a folded towel in the shared [face-down setup](../motion-audit/face-down-setup/README.md).

## Reproduction

Build each revision separately with the [same tools and sampling method](pushing-support-repairs.md#reproduction). Run the new test file by absolute path from each built root. All seven cases fail on the original exports and pass after the repairs.

```sh
npm --prefix viewer ci
make validate build viewer-lib viewer-build test test-parity viewer-test
node --test scripts/audit/shoulder-support.test.mjs
node scripts/audit/run.mjs
node scripts/audit/support-intent.mjs
npm --prefix viewer run dev
```

Use the [timeline](../../scripts/audit/scan.mjs) at keys, frames and half frames, including both endpoints. Measure bend between shoulder-to-elbow and elbow-to-wrist vectors. For each dumbbell intersect both heads, both collars and the handle with skinned triangles using [finite solids](../../scripts/audit/solids.mjs). For distance, take the smallest signed vertex-to-solid distance. For pads take the minimum skin height inside the footprint minus the top height. Bounds separation is a conservative lower bound. These checks cover sampled times only.

Both audits returned zero flags here. The movement scan covered 3,215 samples and 45 keys in 11 clips, with uncertain support in six before and seven after. Skin displacement per half frame peaked at 10.81 or less across the seven repairs and endpoint mismatch stayed below 0.001. Chromium played each clip through the seam on both builds with equipment on. Per build, 79 seeks and 68 frame steps covered key and midpoint text and colors. Checked 33 phase loops and 33 Learn steps after repair, including the chest path and planted wrist in the two-arm control. No comparison anchors changed.
