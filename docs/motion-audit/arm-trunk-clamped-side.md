# Arms clamped to the side

The three clips in [batch 2 of the arm and trunk triage](arm-trunk-triage.md#batch-2-arm-clamped-to-the-side). Each held the left upper arm 15 to 18° toward the midline, which pressed it into the ribs past mid-arm.

Depth is the scanner's largest reading at **every half frame** of the baked clip, with `distalTrunk` and `midArm` set so the upper arm from mid-arm down counts too.

| Movement | Before (mm) | After (mm) | Change |
| --- | ---: | ---: | --- |
| [Standing stick opener](arm-trunk-clamped-side-standing-stick.jpg) | 26.6 | 0 | The free arm hangs beside the body with a soft elbow. It keeps hanging from the shoulder as the trunk hinges and turns. |
| [Eccentric pronation](arm-trunk-clamped-side-eccentric-pronation.jpg) | 22.8 | 0 | The free arm hangs at the side. Its hand no longer hovers at the face. |
| [Diagonal arm sweep](arm-trunk-clamped-side-diagonal-sweep.jpg) | 19.6 | 0 | The left upper arm starts and ends beside the ribs with space at the armpit. The elbow bends 17° more, so the hand still crosses the waist. The open position is unchanged. |

Phases, labels, cues, timing and teaching text are unchanged, and so are the trunk, legs and right arm. No keys were added. The plain scan, which covers the hands and forearms against the rest of the body, reads 0 for all three clips.

## Choices

- **Eccentric pronation: arm at the side, not a hand on the working elbow.** The description says forearm rotation controls the club "without moving the elbow", and the cue is "Elbow still." Both ask the learner to keep the elbow still unaided. Neither mentions the other hand, so a hand on the elbow would show a step the text does not teach.
- **Diagonal sweep: the hand stays across the waist.** The description, setup and return cue all place it there. Only the upper arm relaxes.
- **Standing stick: arm hanging, not hand on the hip.** The text does not mention the free arm, so it takes the simplest resting position.

## Images

Columns are the normal view before and after, then the left armpit from behind before and after. The first row is the deepest frame. These are still frames from software rendering. Playback was not assessed.

![Standing stick opener before and after: the free arm hangs beside the body](arm-trunk-clamped-side-standing-stick.jpg)

![Eccentric pronation before and after: the free arm hangs at the side](arm-trunk-clamped-side-eccentric-pronation.jpg)

![Diagonal arm sweep before and after: the upper arm starts beside the ribs with the hand across the waist](arm-trunk-clamped-side-diagonal-sweep.jpg)

The [tests](../../scripts/audit/arm-trunk-clamped-side.test.mjs) scan all three clips at every half frame with a 5 mm limit. They also check that both free arms keep hanging from the shoulder, and that the sweep starts and ends with the upper arm down and the hand across the waist.
