# Prone shoulder circle on the ball

At [5.783 s](http://localhost:5173/?motion=prone-ball-shoulder-car&t=5.783&view=top) and [16.883 s](http://localhost:5173/?motion=prone-ball-shoulder-car&t=16.883&view=top), the fist should pass the head in both directions. On [a4e5639](https://github.com/dixmcmillan/anatomy-rig/tree/a4e56393522faac0891fb5cb8b76b0fd1619e585), Studio briefly threw the arm out to the side. The exported clip kept the fist overhead but the shoulder folded and snapped back. The general [audit](../../scripts/audit/README.md) only samples the export and the jump fell below its review limits.

![Matched before and after pairs. Studio at both overhead passes, baked upper arm on consecutive frames, shoulder cutaway and side view, then the two unchanged support cases.](prone-ball-shoulder.jpg)

## What changed

From 5.767 to 5.8 s, right flexion and abduction switched from (176°, 8°) to (−4°, 172°). Proximal and distal rotation switched from (70°, 2°) to (−70°, −38°). The return reversed that switch at 16.867–16.9 s. Studio interpolates the angles before solving the pose. The GLB interpolates the solved bone rotations. Similar wrist positions at adjacent baked frames hid a large local turn and the live detour between them.

The [new keys](../../motions/prone-ball-shoulder-car.json) use one continuous sweep. Flexion and abduction now go from (164.6°, 3.9°) to (165°, 5°) at the switch. The arm turns inward as it opens wide, then unwinds on the return. The wrist takes a wider, lower route on the way back. At [8.1 s from the side](http://localhost:5173/?motion=prone-ball-shoulder-car&t=8.1&view=side_right) it is 744 mm high instead of 1,002 mm and 613 mm from the midline instead of 447 mm. It rises to 908 mm by 9.233 s and rejoins the original reach at 9.767 s. Check the [top view](http://localhost:5173/?motion=prone-ball-shoulder-car&t=8.1&view=top) for the width.

At [3.067 s](http://localhost:5173/?motion=prone-ball-shoulder-car&t=3.067&view=top) and 19.6 s the transition between automatic rhythm and explicit shoulder angles also made the shoulder blade jump. An explicit angle at either end overrides automatic rhythm for the entire interval. The earlier keys now carry their coupled values for clavicle elevation, scapular upward rotation and tilt, mirrored on the return.

All 37 times, cues and highlights from [the timing review](../research/cue-timing-joint-circles.md) remain. The first pause stays active from 11.033 to 11.633 s. The second is unlit from 22.667 to 23.367 s. Reach restarts at the wrap.

## Measurements

Each column reports the maximum over the full loop at 60 Hz, including halfway between 30 fps baked frames. Local angles use normalized bone quaternions relative to the parent. Skin steps compare the same vertices by first skin influence. Velocity change compares successive displacement vectors divided by the sample interval.

| Measure | Before | After |
| --- | ---: | ---: |
| Wrist distance between Studio and GLB | 591.88 mm | 0.17 mm |
| Upper arm local step in Studio | 176.45° | 1.13° |
| Upper arm local step in GLB | 19.94° | 1.12° |
| Upper arm twist bone local step in GLB | 16.95° | 0.55° |
| Scapula local step in GLB | 8.82° | 0.26° |
| Clavicle local step in GLB | 5.84° | 0.29° |
| Right upper arm skin step | 30.48 mm | 2.38 mm |
| Right upper arm skin velocity change | 1,822 mm/s | 77 mm/s |
| Any skin step | 30.48 mm | 10.47 mm |
| Any skin velocity change | 1,822 mm/s | 357 mm/s |

Across each switch and the adjoining half steps, the baked upper arm skin moved less than 1.8 mm per step. Local upper arm rotation stayed below 0.77° per step in both Studio and the GLB. The baked distal arm rolled about 67° inward over 5.233–6.8 s and 66° outward over 15.867–17.433 s, measured around the moving shoulder-to-elbow axis. The fist cleared the floor by 9.4 mm or more.

## Supports reviewed for [#221](https://github.com/dixmcmillan/anatomy-rig/issues/221)

- [Shoulder circle](http://localhost:5173/?motion=prone-ball-shoulder-car&t=5.783&view=side_right). Chest and left hand overlap the shell by a steady 16.6 and 5.1 mm. Both shins stay within 2.1 mm of the floor. The sweeping hand clears the ball by at least 109.4 mm.
- [Hip circle at 0](http://localhost:5173/?motion=prone-ball-hip-car&t=0&view=side_right), [2.8](http://localhost:5173/?motion=prone-ball-hip-car&t=2.8&view=-1.2_0.092_0.62_-0.2_0.12_0.62) and [6.1 s](http://localhost:5173/?motion=prone-ball-hip-car&t=6.1&view=side_right). Both hands hang with fingers down, 15.6 mm above the floor throughout. The left and right hands clear the shell by 80.2 and 106.0 mm. Chest overlap stays at 15.4 mm and the pinned left shin is 4.1 mm above the floor. The description specifies chest support and gives no hand contact instruction. The hands look unweighted. Left unchanged here. Both palms [now rest on the floor](balls-domes-straps/README.md#u3-prone-ball-hip-car), because the pose could not balance without them.
- [Kneeling thoracic circle at 7.8 s](http://localhost:5173/?motion=kneeling-ball-thoracic-cars&t=7.8&view=side_right). The carried ball meets both hands throughout with 2.8 mm overlap. Chest overlap peaks at 10.1 mm here. The head stays at least 27.5 mm clear through the loop and both shins stay within 5.8 mm of the floor. Left unchanged.

These shallow overlaps are plausible soft contact. The sphere and skin do not simulate compression or load. The scan omits decorative seams, and sampled vertices can miss contact between frames or inside triangles. Hand intent in the hip circle remains an interpretation.

## Repeat

Run from the repository root with Blender and Node installed.

```sh
npm --prefix viewer ci
make build viewer-lib
node scripts/audit/run.mjs prone-ball-shoulder-car prone-ball-hip-car kneeling-ball-thoracic-cars
node --test scripts/audit/prone-ball-shoulder.test.mjs scripts/audit/ball-hand-contacts.test.mjs
python3 -m unittest scripts.tests.test_cue_timing_joint_circles
npm --prefix viewer run dev -- --port 5173 --strictPort
```

The scan covered 2,453 poses including authored times and loop endpoints. The [focused tests](../../scripts/audit/prone-ball-shoulder.test.mjs) failed on the original bake and source and passed after repair. The general scan reported zero flags in both runs.

Headless Playwright Chromium on a Mac with Metal ran the local viewer at 1× in a 360 × 400 viewport. All three baked loops averaged 60.0 animation callbacks/s through the wrap. The shoulder loop recorded 1,421 callbacks in 23.68 s, with a 95th percentile interval of 18.5 ms. Side, right shoulder cutaway and live Studio passes averaged 59.9–60.0 callbacks/s. Checked reverse seeks, cue text, muscle shader states and prop toggles. These timings measure callbacks on this machine. Display presentation and other devices may differ.
