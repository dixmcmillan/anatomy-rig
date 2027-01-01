# Elbows, heels and shins that float

**Four clips now rest the pinned part on its surface, to within 1 mm at every half frame.** These were the last rest gaps under [smaller confirmed faults](library-coverage.md#top-findings). Only the four motion files changed. The compiler, the viewer's solver, the phases, cues, key times and teaching text are the same.

![Close view of each contact, before on the left and after on the right](resting-contacts.jpg)

Distance from the lowest skin to its surface, at every key, frame and half frame, in mm. Negative is inside the surface. The [half-kneeling fix](floating-knees-sudden-starts.md) did not change any of the "before" values.

| Clip | Part | Before | After |
| --- | --- | ---: | ---: |
| `bench-prayer-stretch` | Elbows on the bench | 1.9 to 16.3 | -0.5 to 1.0 |
| `bear-sit-hip-abduction-pails-rails` | Heels | 7.8 to 11.6 | 0.2 to 0.4 |
| | Seat | -8.0 to -4.9 | -0.5 to -0.1 |
| `frog-hip-ir-pails-rails` | Inner knees | 5.9 to 9.6 | -0.4 to 0.7 |
| | Feet | 26.5 to 34.1 | -0.4 to 0.3 |
| `bulgarian-split-squat` | Rear foot on the bench | 7.4 to 9.5 | -0.7 to 1.0 |

## Causes and fixes

- **Bench prayer stretch: the pin was out of reach.** An elbow pin aims the upper arm at a point. The shoulder was closer to that point than the arm is long, so the elbow overshot it and wandered 46 mm along the bench. The pin is now 50 mm further from the knees and the trunk angles keep the shoulder one arm length away. The elbow stays within 3 mm of one spot. The flesh under a level upper arm is also much thicker than at the elbow tip, so the pin height follows the contact as it rolls. That needs extra keys in the first and last moves. They repeat the label and cue, so the steps read the same.
- **Bear sit: the authored leg did not match the solved leg.** The heel height is measured on the authored pose. The pin then tilted the shin and foot, which lifted the heel and pressed the seat into the floor. The hip, knee and ankle angles now match the solved pose.
- **Frog: the toes propped up the shin.** The foot pointed down far enough to hold the ankle 108 mm up, which tipped the shin and lifted the knee. The ankle now points more in line with the shin, and the shin turns out so its inner side lies on the floor.
- **Split squat: a minimum ankle height.** The solver keeps the ankle joint of a pinned instep at least 35 mm above the pin, but the foot is thinner than that here. The pin is now 9.5 mm lower.

None of these needed a solver change. Most of the other clips that kneel on both shins already rest within 2 mm by the same rule.

## The rest of the pose

![Each whole figure, before and after, at two times](resting-contacts-body.jpg)

Largest distance any joint moved at the same moment, in mm.

| Clip | Hips | Knees | Ankles | Shoulders | Elbows | Head |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `bench-prayer-stretch` | 16 | 13 | 13 | 22 | 34 | 15 |
| `bear-sit-hip-abduction-pails-rails` | 8 | 14 | 15 | 9 | 18 | 10 |
| `frog-hip-ir-pails-rails` | 3 | 21 | 67 | 2 | 1 | 2 |
| `bulgarian-split-squat` | 0 | 8 | 10 | 0 | 0 | 0 |

**The frog's lower legs are the one visible change.** They now lie on the floor instead of sloping up to the ankle. The fit uses up to 20° of outward shin rotation and 45° of pointed ankle.

In the bench clip the largest change in speed between two frames rises from 63 to 264 mm/s, at a fingertip. The library's limit for a slow clip is 350.

## Still worth a look

- `bear-sit-hip-abduction-pails-rails`: the hands hover outside the knees instead of pressing on them, although the cues ask for pressure. They did before too.
- `bench-prayer-stretch`: at the bottom the back of the upper arm carries the weight and the elbow tip sits about 40 mm higher than at the start, as before.
- `bulgarian-split-squat`: the toes sit 5 mm above the bench, down from 15. The front of the ankle touches first.

## Checks

[resting-contacts.test.mjs](../../scripts/audit/resting-contacts.test.mjs) holds every part in the first table within 1.2 mm of its surface at every half frame, and each elbow within 4 mm of one spot. All four tests fail on the old clips. `node scripts/audit/drift.mjs` no longer reports a gap in these clips. It skips slip for a pin whose height changes, so the elbow limit in the test covers that.

These are stills and measurements. Playback was not watched in real time.
