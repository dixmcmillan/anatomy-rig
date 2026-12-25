# M34. Supported supine knee and ankle motion

**Clinical review is pending.** Studio and baked View reproduced the [R4 trial](r4-nerve-glides.md#supine-common-fibular-peroneal-glide). The sole turned inward and outward. Both hands cleared the thigh, but the left arm crossed the torso. The library and its labels are unchanged.

## Source limits

- [Prehab's active description](https://theprehabguys.com/vimeo-video/supine-peroneal-nerve-glider/) starts with bent knees and both hands behind one thigh. As the knee straightens, the foot moves from down and in toward the body and out. The text omits the return, head position and exact rotation. The video required trial access and was not viewed.
- [NOI, page 4](https://www.noigroup.com/wp-content/uploads/2019/07/noi_neurodynamics_handbook_peroneal_nerve.pdf#page=4) pairs knee extension with plantarflexion and inversion changing to dorsiflexion and eversion. A therapist moves the foot.
- [NOI, page 5](https://www.noigroup.com/wp-content/uploads/2019/07/noi_neurodynamics_handbook_peroneal_nerve.pdf#page=5) shows self-support, the opposite leg straight and knee extension with the foot pointed down and in. Neck extension is optional. [Prehab's fixed-foot variant](https://theprehabguys.com/vimeo-video/supine-peroneal-biased-nerve-tensioner-2/) explicitly holds that ankle position.

## Rig measurements

The results matched on [`593314f`](https://github.com/dixmcmillan/anatomy-rig/tree/593314fac7791b33f0b51554009260156f604411) and [`4d55dc8`](https://github.com/dixmcmillan/anatomy-rig/tree/4d55dc8d23f636c9090b3c67a899f1c55277606d). Each playback path had 145 samples at 48 Hz across the three-second loop, including both endpoints and every midpoint between 24 fps frames.

| Right side during extension | Start | Turn |
| --- | ---: | ---: |
| Knee flexion | 82° | 20° |
| Ankle dorsiflexion | −18° | +5° |
| Ankle inversion | +12° | −6° |
| Sole tilt toward the midline | +10.4° | −7.6° |

The three joint angles, measured from relative bone rotations, changed together and agreed within 0.04° across paths. A plane fitted to 343 right foot vertices below 12 mm at rest tracked the sole independently. Its outward normal turned from medial to lateral relative to the shin. Tibial rotation stayed at zero.

**Grip and floor.** The [R4 surface checks](r4-nerve-glides.md#hand-contact-checks) measured hand gaps of 0.82 mm left and 1.23 mm right. Both tracked fingertips drifted under 0.01 mm. Neither hand crossed the other, right thigh or right shin. Floor gaps were 0.88 mm at the still head, 0.00 mm at the left midfoot and 1.69 mm at the heel. Four left second-toe vertices shared right toe weights and moved up to 1.05 mm.

**Crossings.** Edge–face tests found 239–244 intersecting triangle pairs per sample, excluding shared vertices. Crossings persisted at the left arm and torso, left shoulder, right hip and left knee. They appeared intermittently at the right knee and second toes. Refitting only the left arm cleared the arm–torso crossings and kept both hand gaps below 1.3 mm. Other crossings remained.

**Playback.** Headless Playwright ran both modes at 1× on desktop and phone viewports. The foot end showed the grip and initial sole. Following the shin kept the sole visible. The side view showed knee and ankle timing. Cues matched during replay and seeks across the turn and loop seam.

## Questions for clinical review

1. Does the active demonstration keep the other foot planted, head still and hands at this height behind the thigh?
2. Do the ankle and knee start and finish the return together, or does one lead?
3. Does “in and out” mean sole tilt alone, or do the toes and lower leg also turn?
4. What name distinguishes this version from the fixed-foot and assisted versions? Are both common fibular and peroneal appropriate search terms?
