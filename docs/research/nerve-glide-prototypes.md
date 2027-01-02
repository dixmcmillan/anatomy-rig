# Nerve glide prototypes for coach review

[#147](https://github.com/dixmcmillan/anatomy-rig/issues/147) to [#151](https://github.com/dixmcmillan/anatomy-rig/issues/151) each waited on a clinical reviewer. The coach these demonstrations are for now reviews them, and supplies a textbook picture where a named detail needs one. Five clips follow from the [R4 research](r4-nerve-glides.md). Each keeps the `prototype` tag, so none appears in the library or the search. Open one with its link, watch it at 1×, then approve or correct it.

| Issue | Clip | Status |
| --- | --- | --- |
| #147 | [Supported Supine Common Fibular Glide](../../motions/supported-supine-common-fibular-glide.json) | Ready to review |
| #148 | [Six-Position Median Nerve Glide](../../motions/six-position-median-nerve-glide.json) | Ready to review. The grip in position six is a guess |
| #149 | Supported Supine Ankle Pump with [Bent Knee](../../motions/supported-supine-ankle-pump-bent-knee.json) or [Straight Leg](../../motions/supported-supine-ankle-pump-straight-leg.json) | Pick one |
| #150 | [Side-Lying Ankle and Neck Slider](../../motions/side-lying-ankle-and-neck-slider.json) | Shows only what one active source supports. No foot turn or toe movement |
| #151 | [Seated Ulnar Nerve Wrist Pump](../../motions/seated-ulnar-nerve-wrist-pump.json) | No change. Recommend keeping the name |

The links below assume `npm --prefix viewer run dev -- --port 5173 --strictPort` after `make build`.

## What the numbers mean

Every gap is the smallest distance between two patches of skin, in millimetres, sampled at twice the frame rate across the whole loop, so every frame and every half frame is covered. A small positive gap reads as touching. A negative gap would mean one part is inside another. Studio (the live solver) and the compiled clip agree to 0.01 mm on every row, so each value is given once.

The measurements describe the shape of this figure only. They say nothing about pressure, nerve movement, how far anyone should move, or whether a position suits a person.

## #147 Supported supine common fibular glide

[Side at the start](http://localhost:5173/?motion=supported-supine-common-fibular-glide&t=0&view=side_right) · [Side at the turn](http://localhost:5173/?motion=supported-supine-common-fibular-glide&t=2&view=side_right) · [Foot end, for the hands and sole](http://localhost:5173/?motion=supported-supine-common-fibular-glide&t=2&view=front)

![Three rows. The whole figure from the side, both hands behind the thigh from the foot end, and the lower leg and foot from the side, each at the start, the middle and the turn.](nerve-glide-prototypes/fibular-glide.jpg)

The figure lies on its back with both knees bent, the left foot flat and both hands behind the right thigh just above the knee. The head stays down. Over two seconds the right knee straightens from 82° to 20° of bend while the foot goes from pointed and turned in to drawn up and turned out. The next two seconds reverse it. Knee and ankle start and finish together in both directions.

This is the paired movement in the [R4 trial](r4-nerve-glides.md#supine-common-fibular-peroneal-glide), with the arm refit from [M36](m36-supine-ankle-pump.md#geometry-only) that takes the left arm off the belly. The ankle travels a little further than the trial so the turn shows at normal size: 20° pointed to 8° drawn up, and 14° turned in to 9° turned out. The description names what moves and makes no claim about the nerve.

| Through the loop (193 samples) | mm |
| --- | ---: |
| Left hand to the thigh | 1.33 |
| Right hand to the thigh | 1.23 |
| Largest movement of any hand or finger point | 0.00 |
| Either hand inside the other hand, the thigh or the shin | 0.00 |
| Either arm or hand inside the rest of the body (`arm-depth.mjs --distal-trunk`) | 0.00 |
| Head above the floor | 0.04 |
| Left heel and forefoot above the floor | 0.35 and 1.05 |
| Right knee joint travel | 0.00 |

**Set by the figure, not by a source.** The thigh sits 15° past vertical, toward the chest. With the head and shoulders on the floor the arms cannot reach behind the knee at a lower angle. Refitting the same hold at 100° leaves the right hand 5 mm short, and at 95° both hands miss by 15 to 23 mm.

**Questions a book photo can answer**

1. At the start, are both knees bent with the other foot flat on the floor, and do the hands hold behind the thigh just above the knee?
2. At the end of the straightening, is the knee fully straight or still a little bent?
3. Does the foot only point and pull up, or does the sole also visibly turn in and then out?

**Not proven.** Whether the knee and ankle return together or one leads. A still picture cannot show that, so the clip assumes together. The name and the `common-fibular` and `peroneal` tags follow the two sources and only take effect once the `prototype` tag comes off.

## #148 Six-position median glide

[Close-up from the front](http://localhost:5173/?motion=six-position-median-nerve-glide&t=0&view=front) · [Position six](http://localhost:5173/?motion=six-position-median-nerve-glide&t=9.6&view=front) · [Whole figure](http://localhost:5173/?motion=six-position-median-nerve-glide&t=9.6&view=three_quarter)

![Four rows. The six positions close up from the front, the same six with the whole figure, and the helping hand arriving, holding and leaving from the side and from above.](nerve-glide-prototypes/median-six-positions.jpg)

The figure stands with the right elbow bent and the thumb up. The hand shows a fist, open fingers with the thumb alongside, the wrist bent back, the thumb moved out, then the palm turned up. Each position holds for at least 0.6 s. The left hand then comes up, touches the right thumb with the tip of its index finger and thumb, eases it 10° further out, holds, lets go and lowers before the right hand closes again. The order follows the [two handouts in R4](r4-nerve-glides.md#six-position-median-glide).

**The assisted step holds on this figure.** R4 and [M35](m35-assisted-thumb.md) pinned the helping hand to the palm. The index finger drifted 7.18 mm along the thumb until separate finger keys brought that under 1 mm. Here the helping hand is fitted to travel with the thumb itself, using plain joint angles at three keys and no pin, so the fingers keep one shape. No schema or solver change was needed.

| | mm |
| --- | ---: |
| Helping index finger to the thumb while holding (133 samples, 8.2 to 10.4 s) | 1.57 to 1.63 |
| Helping thumb to the thumb while holding | 1.53 to 1.56 |
| Slide of the index finger along the thumb, measured as in M35 | 0.07 |
| Slide of the helping thumb along the thumb | 0.08 |
| One hand inside the other, whole loop (865 samples) | 0.00 |
| Either arm or hand inside the rest of the body (`arm-depth.mjs --distal-trunk`) | 0.00 |

The left upper arm crossed the torso in every sample of the M35 trial. It no longer does.

**Questions a book photo can answer**

1. In position six, how does the helping hand hold the thumb: fingertips on the end of the thumb, or fingers wrapped around the whole thumb? Does it come from above the palm or from underneath?
2. In position six, which way is the thumb eased: straight back, away from the palm, or out to the side, away from the index finger?
3. Through positions one to four, is the forearm upright with the fingers toward the ceiling, or level in front of the body as here?

**Not proven.** The clip shows one plausible hold. The fingertips rest on the thumb and do not wrap it, and the thumb moves out to the side. Neither handout shows the contact surfaces or the direction in three dimensions. If the answer to question 1 or 2 differs, position six needs refitting and the other five stand.

## #149 Self-supported supine ankle pump

Bent knee: [side](http://localhost:5173/?motion=supported-supine-ankle-pump-bent-knee&t=0&view=side_right) · [foot end](http://localhost:5173/?motion=supported-supine-ankle-pump-bent-knee&t=1.5&view=front)

Straight leg: [side](http://localhost:5173/?motion=supported-supine-ankle-pump-straight-leg&t=0&view=side_right) · [foot end](http://localhost:5173/?motion=supported-supine-ankle-pump-straight-leg&t=1.5&view=front)

![Bent knee. The whole figure from the side, both hands from the foot end, the ankle close up and the resting heel, each at pointed, halfway and drawn up.](nerve-glide-prototypes/ankle-pump-bent-knee.jpg)

![Straight leg, in the same four rows.](nerve-glide-prototypes/ankle-pump-straight-leg.jpg)

Both clips use the same hold as #147, the same trunk, the same long left leg and the same ankle travel, from 25° pointed to 12° drawn up and back in three seconds. Only the right knee differs: bent to 90° or 10° short of straight. The thigh and knee stay still. The titles say ankle pump and leave out slider, nerve and any range.

| Through the loop (145 samples) | Bent knee, mm | Straight leg, mm |
| --- | ---: | ---: |
| Left hand to the thigh | 1.33 | 1.33 |
| Right hand to the thigh | 1.23 | 1.14 |
| Largest movement of any hand or finger point | 0.00 | 0.00 |
| Either hand inside the other hand, the thigh or the shin | 0.00 | 0.00 |
| Either arm or hand inside the rest of the body | 0.00 | 0.00 |
| Head above the floor | 0.00 | 0.00 |
| Resting left heel above the floor | 0.26 | 0.26 |
| Right knee joint travel | 0.00 | 0.00 |

The 10 mm heel gap that R4 first measured is gone. The left hip is at 1.35° as in [M36](m36-supine-ankle-pump.md#geometry-only).

**Recommendation: bent knee.** It is the version the [linked demonstration](m36-supine-ankle-pump.md#what-the-sources-show) shows, and it is the one a person can hold. The hands only reach with the thigh 15° past vertical (see #147). With the knee nearly straight that puts the whole leg past vertical, which needs more hamstring length than most people have. A straight-leg version would more likely hold lower on the thigh or use a strap, and neither is in the sources.

**Questions a book photo can answer**

1. Is the raised knee bent to about a right angle, or nearly straight?
2. Is the other leg lying long with the heel down, or bent with the foot flat?
3. Do the hands hold behind the thigh just above the knee, or lower, toward the middle of the thigh?

## #150 Side-lying ankle and neck slider

[From above](http://localhost:5173/?motion=side-lying-ankle-and-neck-slider&t=0&view=top) · [Front at the turn](http://localhost:5173/?motion=side-lying-ankle-and-neck-slider&t=2&view=front) · [Whole figure](http://localhost:5173/?motion=side-lying-ankle-and-neck-slider&t=2&view=three_quarter)

![Three rows. The figure from above, the feet and working leg from floor level, and the head on its blocks, each at foot pointed with chin tucked, halfway, and foot drawn up with head back.](nerve-glide-prototypes/side-lying-slider.jpg)

**The research supports one solo version, and it is not the tibial one.** In the [M37 review](m37-side-lying-tibial-slider.md#what-participants-move-themselves) one study shows people moving themselves: working side down, hip bent, knee straight, head on a pillow, the foot pointing as the neck bends forward and pulling up as the neck bends back. The prototype shows exactly that and nothing more.

The foot turn and toe movements in #150 come from two techniques a therapist guides. Nothing reviewed shows a person doing them alone, so they are left out, the two techniques are not joined into a loop, and the title does not say tibial.

The pose is the [shared side-lying setup](../motion-audit/side-lying-floor.md) with three changes. The lower knee is straight with the thigh 70° forward. The top foot rests on the floor behind the working leg, because with the lower shin gone from under it the top shin would hang in the air. The head nods on its blocks.

| Through the loop (193 samples) | mm |
| --- | ---: |
| Working shin above the floor | 0.93 |
| Working foot above the floor | 1.65 to 2.36 |
| Resting top foot above the floor | 0.99 |
| Top knee to the working leg | 0.79 |
| Top leg inside the working leg | 0.00 |
| Head relative to the top of the blocks | −1.80 to 0.60 |
| Lower shoulder and lower hip above the floor | 1.20 and 7.68 |
| Working knee and pelvis travel | 0.00 |
| Deepest arm or hand contact, where the top hand rests on the hip | 2.45 |

The shoulder and hip heights are those of the shared setup.

**What is missing.** The active source has the shin past the edge of a table, so the foot swings free. On the floor the outer edge of the foot would drag on the mat, and the clip holds it 2 mm clear. The source also supports the limbs with pillows and towels that are not described closely enough to draw.

**Questions a book photo can answer**

1. Where the person does this alone, does the foot only point and pull up, or does it also turn in and out, and do the toes curl and lift?
2. What is under the working shin and under the top leg: a table edge, a pillow, a bolster, or nothing?
3. Is the working knee fully straight, and is that thigh at a right angle to the trunk or less?

## #151 Seated ulnar wrist pump label

**Recommendation: keep the name, the `nerve-glide` tag and the range. No file changes.**

- The clip holds the elbow at 88° and the palm up and moves only the wrist. That is the position in which the studies in the [M38 review](m38-seated-ulnar-wrist-pump.md#what-the-studies-establish) saw the ulnar nerve move with the wrist, so the name tells a coach why the elbow and forearm are held that way. A plain "wrist pump" would lose that.
- No source reviewed shows this exact seated, unassisted, wrist-only exercise under an ulnar nerve heading. None contradicts it either. The issue asks to preserve the label while the evidence is inconclusive, and it still is.
- The description already says only what moves. It makes no claim about the nerve.
- A rename or retag would also change [`viewer/src/catalog.ts`](../../viewer/src/catalog.ts), where the clip is filed under Nerve glide, and the Ulnar nerve glide group in [`viewer/src/relationships.ts`](../../viewer/src/relationships.ts). That belongs in a viewer change once the coach decides.

If the coach reads the name as claiming too much, the alternative is **Seated Palm-Up Wrist Pump** under the same ID, with `ulnar` kept as a search tag and `nerve-glide` removed.

**Questions a book photo can answer**

1. Does the reference show a wrist-only exercise with the elbow held bent and the palm up under an ulnar nerve heading?
2. If it does, is the forearm resting on a table or held free as here?

## When a clip is approved

Remove the `prototype` tag, add the clip to the [catalog](../../viewer/src/catalog.ts) and [relationships](../../viewer/src/relationships.ts), and delete its ID from the first test in [`nerve-glide-prototypes.test.mjs`](../../scripts/audit/nerve-glide-prototypes.test.mjs). Delete the ankle pump that was not picked.

## Recheck

Run `make build viewer-lib`, then `node --test scripts/audit/nerve-glide-prototypes.test.mjs`. It checks the hand, floor and thumb contacts above on the compiled clips at every frame and half frame, runs the standard scan and the arm depth scan on each, and fails if a clip loses its `prototype` tag before the list is updated.

The sheets come from `node scripts/audit/evidence.mjs --plan <file>`. The hold behind the thigh, the helping hand and the side-lying legs are fitted joint angles with no pins, so a change to the hand or foot shape of the figure moves these gaps. Rerun the test after a rig change.
