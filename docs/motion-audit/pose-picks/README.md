# Three pose picks applied: fingertips down, a hand on the thigh, crossed feet on the floor

Part of the [library audit](../library-coverage.md). The [fourth](../fourth-pass-options/README.md) and [fifth](../fifth-pass-options/README.md) passes drew up options for clips where the repair changes where a limb rests. Three of those picks are made and applied here, in four clips.

| Clip | Pick | What to look at | Before | After |
| --- | --- | --- | ---: | ---: |
| [`long-sitting-block-hover`](../../../motions/long-sitting-block-hover.json) | A. Fingertips on the floor | Lowest skin of each hand above the floor | 56.3 to 58.6 | **-0.6 to 1.6** |
| [`tibial-external-rotation-pails-rails`](../../../motions/tibial-external-rotation-pails-rails.json) | B. Hand on the thigh | Heel of the left hand from the skin of the left thigh | 105 | **2.1** |
| [`tibial-internal-rotation-pails-rails`](../../../motions/tibial-internal-rotation-pails-rails.json) | B. Hand on the thigh | The same | 105 | **2.1** |
| [`seated-shoulder-extension-pails-rails`](../../../motions/seated-shoulder-extension-pails-rails.json) | A. Crossed, feet down | Left and right foot above the floor | 48.0, 35.8 | **0.4, 0.2** |

Sizes are in mm, read at every key, frame and half frame. Left and right are the figure's. Each pose was rendered and looked at before it was kept. In all four clips the changed limbs hold still, so phases, cues, times and the moving parts are as they were.

## long-sitting-block-hover

![Before and after from the front, the side, three quarter, close on the left hand and from behind](long-sitting-block-hover.jpg)

Both arms reached back and out with the hands in the air. They now hang beside the hips with the fingertips on the floor, the way a coach says "fingertips down for balance".

| | Before | After |
| --- | ---: | ---: |
| Lowest skin of each hand above the floor | 56.3 to 58.6 | -0.6 to 1.6 |
| Upper arm | 27° back, 20° out | 14.4° back, 13° out |
| Elbow bend | 8° | 4° |
| Trunk, seat, legs | | same |

- Only the last joints of the fingers reach the floor. The wrists stay 177 up.
- The hands rise and fall 2.2 with the seat, which settles that much as the right leg lifts. That was there before.
- The angles differ a little from the candidate file (12.7° back, elbow 2°), which pressed the fingertips 2 into the floor.
- The setup text gains one line: "Rest your fingertips on the floor beside your hips."

## tibial-external-rotation-pails-rails and tibial-internal-rotation-pails-rails

![The outward version before and after: whole figure and the left hand close up](tibial-external-rotation-pails-rails.jpg)

![The inward version before and after](tibial-internal-rotation-pails-rails.jpg)

The right hand guides the right shin. The left arm has no job, and its hand stopped 35 above the floor beside the thigh. It now rests palm down on top of the left thigh above the knee, with the elbow bent beside the ribs. Both clips hold the same trunk and left leg, so they take the same arm.

| | Before | After |
| --- | ---: | ---: |
| Heel of the left hand from the thigh's skin | 105 | 2.1 |
| Middle and ring fingertips from the thigh's skin | | 2.8, -0.2 |
| Deepest any part of the hand sits in the thigh | 0 | 0.2 |
| Left upper arm | 12° forward, 24° out | 13.4° back, 6.6° in |
| Left elbow bend | 44° | 81.4° |
| Left forearm and wrist | not named | turned palm down 78°, wrist bent back 46° |
| Fingers | straight | lightly curled |
| Right hand, trunk, seat, legs | | same |

**The candidate file was not used as drawn.** It pinned the palm to a point on the thigh and left the hand's angle alone, which put the fingers through the inner thigh (1,237 skin points of the hand inside the leg). The write-up had warned that its fingers were unchecked. The pick is the same, a hand on the left thigh, but the arm was fitted again without a pin: the palm lies along the top of the thigh with the heel of the hand and the fingertips on the skin.

## seated-shoulder-extension-pails-rails

![Before and after from the front, the side and three quarter, and the feet from floor level](seated-shoulder-extension-pails-rails.jpg)

The legs stay crossed. The thighs come down 10° and 11°, which lays the outer edge of each foot on the floor.

| | Before | After |
| --- | ---: | ---: |
| Left and right foot above the floor | 48.0, 35.8 | 0.4, 0.2 |
| Left and right shin above the floor | 45, 50 | 17, 22 |
| Hip bend, left and right | 114°, 117° | 103.8°, 105.5° |
| Pelvis above the floor | 84 | 93 |
| Arms moved at the shoulder, every key | | 1.2° |
| Hands above the floor, lowest and highest | 123.4, 202.2 | 123.5, 201.3 |

The seat is the only pinned part, so lowering the thighs lifts the pelvis 9. The arms shift 1.2° at the shoulder at every key so the hands keep their height. The hips are 0.1° and 0.2° lower than in the candidate file, which left the feet 1.0 up.

## Still less than coached

- **`seated-shoulder-extension-pails-rails`: the hands do not reach the bench.** The fingertips hang over its front edge, 20 above it, through "Press downward". The pick was about the legs, so the arms and the bench are as they were. Setting the hands down means moving the bench closer or re-posing the arms and wrists, which changes where a hand rests and so needs its own pick.

  ![The hands over the front edge of the bench at the start and in the press](seated-shoulder-extension-hands.jpg)
- **Shin rotation clips: the resting hand is cupped.** The heel of the hand and the fingertips touch, and the knuckles arch 20 above the thigh. The wrist is bent back 46° and the forearm is turned 78° of its 90°. It reads as a relaxed hand from every view tried, but a flatter palm would need the elbow further back than looks natural.
- **`long-sitting-block-hover`: the fingers are straight** and the hands ride up to 1.6 off the floor at the top of the leg lift, with the seat.

## Repeat the checks

After `make build viewer-lib`:

```sh
node --test scripts/audit/resting-hands-and-feet.test.mjs
node --test --test-name-pattern="rests the free left hand" scripts/audit/self-contact.test.mjs
node scripts/audit/drift.mjs long-sitting-block-hover tibial-external-rotation-pails-rails \
  tibial-internal-rotation-pails-rails seated-shoulder-extension-pails-rails
```

The four new tests fail on the old clips.
