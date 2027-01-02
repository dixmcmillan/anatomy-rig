# Fifth pass: one pick about how the legs sit

**Since applied: A.** It is written up in [the applied picks](../pose-picks/README.md). The rest of this page is as it was offered, when nothing was applied and the shipped clip was unchanged. Resting the feet means re-posing both legs, and that changes how the exercise looks, so it is a coaching choice. Pick A, B or C, or say "leave it".

This came out of the [library audit](../library-coverage.md). The faults from the same pass that could be fixed without changing a pose (heels that floated when lying down, feet and hands that slid before they lifted) are fixed in their own pull request.

| Clip | What is wrong now | A (recommended) | B | C |
| --- | --- | --- | --- | --- |
| [`seated-shoulder-extension-pails-rails`](#seated-shoulder-extension-pails-rails) | Both crossed feet hang 36 and 48 above the floor for the whole clip | Legs stay crossed, feet come down | Legs long in front | Knees bent, heels down |

The three candidate files are in [`candidates/`](candidates/). They are tagged `prototype`, are not in `motions/`, and are not built or shipped. Each is the shipped clip with only the listed angles changed. Phases, cues, times and the arm movement are the same. Sizes are in mm, read at every key, frame and half frame. Left and right are the figure's.

## seated-shoulder-extension-pails-rails

**Since applied: A, crossed with the feet down.** See [the applied picks](../pose-picks/README.md#seated-shoulder-extension-pails-rails). This section is as it was offered.

The figure sits cross-legged on the floor with both hands on a low bench behind it, presses down, then lifts the arms. Only the seat is pinned to the floor. The thighs point 24° and 27° up from level, which carries both shins and both feet clear of the floor. Nothing about the exercise needs the feet up, and the legs never move.

![The current clip and the three options from the side, three quarter and front at the press, and from the side with the arms raised](seated-shoulder-extension-pails-rails.jpg)

| | Current | A: crossed, feet down | B: legs long | C: knees bent, heels down |
| --- | ---: | ---: | ---: | ---: |
| Left foot above the floor | 48.0 | **1.0** | **0.7** (heel) | **0.8** (heel) |
| Right foot above the floor | 35.8 | **1.0** | **0.7** (heel) | **0.8** (heel) |
| Left and right shin above the floor | 45, 50 | 18, 22 | 0.8, 0.8 | 57, 53 |
| Hip bend, left and right | 114°, 117° | 103.9°, 105.7° | 90.9° both | 127.8° both |
| Knee bend, left and right | 119°, 134° | same | 4° both | 80° both |
| Hip turned out and opened | 73°, 20° | same | 8°, 6° | 8°, 14° |
| Ankle | not named | same | 12° pointed | 38° pointed |
| Arms moved at the shoulder, every key | 0 | 1.2° | 6.8° | 2.5° |
| Pelvis above the floor | 84 | 93 | 133 | 103 |
| Hands above the floor, lowest and highest | 123, 202 | 123, 201 | 123, 196 | 123, 200 |

**A is the recommendation.** It is the same exercise to look at: the legs stay crossed and only the thighs come down 10° and 11°, which lays the outer edge of each foot on the floor. The shins stay 18 and 22 clear, as they do when a person sits cross-legged. It is also the smallest change, two angles plus a 1.2° shift at the shoulders.

B is the plainest seat to read and rests the heels and calves, but it asks for the hamstring length to sit tall with straight legs, and the figure sits 49 higher on the backs of its thighs. C suits someone who cannot sit cross-legged or long. Its toes stay 32 up, as relaxed feet do with the heels down.

The seat is the only pinned part, so the pelvis rides at a different height in each option. The arms are shifted at the shoulder by the amount in the table, the same at every key, so the hands stay exactly as far above the floor as they are now.

### Also seen in this clip

The bench top is 103 above the floor and the hands never come lower than 123, so they hover 20 above the bench through "Press downward". All three options keep that gap as it is, to change one thing at a time. Laying the palms on the bench is a small shoulder change and can go in with whichever option is picked.

## Checks on the candidates

All three pass the motion schema check (`python3 scripts/validate.py --stdin < file`). Compiled on their own, the library scan (`scripts/audit/drift.mjs`) reports no lead in any of their 903 poses.

These are stills and measurements. The legs do not move in this clip and the arm movement is the shipped one, so playback of the candidates was not watched in real time.
