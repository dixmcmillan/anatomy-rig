# Elbows out of the chest while the hands stay put

Batch 3 of the [arm and trunk triage](arm-trunk-triage.md#batch-3-hands-fixed-elbows-drawn-in): three clips where the hands hold something and the elbows fell inside the ribs. Each elbow now sits where a real arm would put it, and the hands keep their contact.

Depth is the scanner's largest reading at **every half frame** of the baked clip, with `distalTrunk` and `midArm` set so the upper arm from mid-arm down counts too. Phases, labels, cues and timing are unchanged, and no keys were added. The trunk and legs are unchanged too, apart from a 0.3° pelvic tilt in the step bridge.

| Movement | Before (mm) | After (mm) | Change |
| --- | ---: | ---: | --- |
| [Supported hinge](#supported-hinge) | 29.0 | 0 | As the trunk turns, the left elbow opens out to the side instead of folding back under the ribs. |
| [Step bridge](#step-bridge) | 30.9 | 3.6 | The right shoulder reaches forward, as in a self-hug, so the lower arm lies on the chest. |
| [Straight-leg stretch](#straight-leg-stretch) | 42.7 | 0 | Both shoulders reach toward the leg, which lets the elbows bend softly and point outward. |

## Supported hinge

![Supported hinge before and after: the left elbow moves from under the ribs to the side](arm-trunk-elbows-in-hinge.jpg)

At the bottom of the turn the left elbow sits 7 cm further out, 3 cm lower and 3 cm further forward. The shoulder blade draws back slightly, which raises the shoulder 2 cm. The elbow starts 7 mm wider than before so it clears the ribs on the way down as well. The right arm is unchanged. Both palms stay within 0.2 mm of the bench top and do not slide.

**The left elbow is still bent about 94° during the hold** (100° before). The triage asked for a long, softly bent arm. The shoulder drops to about 32 cm from the wrist and the arm is 47 cm long, so it has to bend. A longer arm needs the hand further out on the bench or a shoulder that drops less. Both are choices for a coach.

The pin places the hand, and the `shoulder_abduction_L` angle sets how far the elbow opens. The pin is at full weight throughout, so no blend shows the other authored arm angles. They are unchanged.

## Step bridge

![Step bridge before and after: the lower crossed arm moves from inside the chest to on top of it](arm-trunk-elbows-in-step-bridge.jpg)

The right shoulder comes forward by 8 cm without rising toward the ear. The elbow moves 3 cm up off the chest and 3 cm toward the middle. The left arm shifts by up to 5 cm to keep its place on the right arm. The arms are still crossed left over right, with each hand on the same spot of the opposite upper arm.

The forward shoulder lifted the upper back 5 mm off the step while the hips were up. Tilting the pelvis 0.3° further there settles the back onto it again. It stays within 1.3 mm of the step through the whole clip.

What remains is light contact:

- **3.6 mm** is the right hand on the left upper arm. It was 3.1 before.
- **2.5 mm** is the right upper arm resting on the chest, past the armpit.

The right forearm sits 11 mm from the chest at its closest point. It was 3 mm before, with the upper arm sunk in. Poses that lifted both forearms clear also measured clean, but the arms looked held in the air, so the [test](../../scripts/audit/arm-trunk-elbows-in.test.mjs) limits that gap to 15 mm. Its depth limit is 5 mm because the arms are meant to rest here.

## Straight-leg stretch

![Straight-leg stretch before and after: the elbows move from inside the chest to wide of it](arm-trunk-elbows-in-leg-stretch.jpg)

The arms were almost straight, so the arm reaching across to the far leg had to cut through the chest. With the shoulders 2 to 4 cm further forward there is room to bend. The elbows bend 32 to 39° instead of 7 to 10°. They are 37 cm apart, just wider than the shoulders. They were 25 cm apart before.

Both hands stay on the calf through each pause, in the same place to within 5 mm. They follow the same path through the switch. The arms mirror each other from side to side.

## Checks

The [tests](../../scripts/audit/arm-trunk-elbows-in.test.mjs) scan each clip at every half frame and check the hand contact it depends on: both palms on the bench, each hand on the opposite upper arm, and both hands on the calf during each pause. The depth checks fail on the original clips and the contact checks pass on both.

The plain scan, which covers hands, forearms, the other arm and the legs, finds nothing in the hinge or the leg stretch. In the bridge it finds only the 3.6 mm hand contact above. The motion audit reports no events in any of the three.

The sheets are still frames from software rendering. Playback was not watched in real time.
