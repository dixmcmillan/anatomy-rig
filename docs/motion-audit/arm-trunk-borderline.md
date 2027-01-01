# Three borderline arms, fixed

The [arm and trunk triage](arm-trunk-triage.md) left four clips as unsure. A coach has since decided that these three need a fix, and how each arm should look. The fourth, `part-the-wild-horses-mane`, was [fixed earlier](self-contact.md#arms-clear-of-the-chest).

Depth is the scanner's largest reading at **every half frame** of the baked clip, with `distalTrunk` and `midArm` set so the upper arm from mid-arm down counts. "Past the armpit" leaves out the first 60% of the upper arm, where every arm folds into the chest.

| Movement | Before (mm) | After (mm) | Past the armpit (mm) | Change |
| --- | ---: | ---: | --- | --- |
| [Bench thoracic rotation](#bench-thoracic-rotation) | 32.7 | 0 | 17.7 to 0 | The idle left hand rests on the right thigh, just above the knee. |
| [Boxing jab](#boxing-jab) | 26.7 | 17.2 | 18.7 to 7.5 | The rear guard keeps the same arm angles as the other three boxing clips. |
| [Quadruped knee to elbow](#quadruped-knee-to-elbow) | 32.5 | 0.6 | 18.8 to 0 | The right shoulder blade slides forward and the elbow passes under the chest to touch the left knee. |

Phases, labels, cues and timing are unchanged, and no keys were added.

## Bench thoracic rotation

![Before on the left, after on the right, at 4.5, 0 and 2.5 s](arm-trunk-borderline-bench-thoracic-rotation.jpg)

The left arm used to press into the ribs with its hand in the air. The left shoulder is already turned toward the right leg, so the right thigh is the nearest place to rest. The elbow stays softly bent.

A `touch` pin keeps the palm on the same spot, and the arm angles at each key match it. The hand moves less than 1 mm as the trunk turns. The heel of the hand and all four fingertips stay within 3 mm of the skin. The trunk, legs and bracing right arm did not change.

## Boxing jab

![Before on the left, after on the right, at 0.76, 0 and 0.96 s](arm-trunk-borderline-boxing-jab.jpg)

The rear elbow used to slide across the ribs as the jab went out. Now the rear arm holds the opening guard and turns with the shoulders. The jab, trunk and legs did not change.

**The remaining 17.2 mm is the armpit fold of the shared guard.** The [rear cross, lead-foot pivot and step and drag](arm-trunk-triage.md#results) all read 17.1 mm in the same pose, and the triage judged it armpit skin. Clearing it would mean changing the guard in all four clips.

At full reach the right fist sits about 2 cm further out to the side than before, because it turns with the shoulders. Its distance from the head stays at 19 cm.

## Quadruped knee to elbow

![Before on the left, after on the right, at 2, 1.7 and 2.5 s. The third view of each is from the left and shows the elbow and knee](arm-trunk-borderline-quadruped-knee-to-elbow.jpg)

The elbow used to stop under the right ribs, 17 cm from the knee. It now crosses under the body in front of the ribs and touches the knee at 2 s.

The elbow could not cover that distance alone, so the left leg helps. At the tuck the hip bends 11° more, the knee 6° more, and the thigh angles 12° further across. The trunk, head, left arm and right leg did not change. The right fingers pass 23 mm above the floor on the way, against 30 mm before.

## Checks

The [tests](../../scripts/audit/arm-trunk-borderline.test.mjs) scan all three clips at every half frame. They also check that the left hand stays on the thigh, that the jab's rear elbow and wrist stay within 5 mm of the other boxing guards, and that the elbow reaches the knee.

The images are still frames from software rendering. Playback was checked by measurement, not by eye.
