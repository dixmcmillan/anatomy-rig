# Seated 90/90: the position, the hands, and the exercise list

Two seated 90/90 clips were shelved because the figure cannot put a flat palm on the floor, or a hand on the front shin, while it sits tall. This page settles the position before any exercise is rebuilt. It asks for three decisions. Nothing here is applied: no shipped clip, schema or rig file is changed, and every pose below is a candidate.

Sizes are in mm and angles in degrees, read from compiled clips. Left and right are the figure's. In every render the left leg is the front leg (hip turned out) and the right leg is the rear leg (hip turned in).

## The three decisions

### 1. Which base seat?

![Three base seats from five cameras](02-base-poses.jpg)

| Option | What it is | Result on this figure |
| --- | --- | --- |
| A. Square and level | Pelvis level, both thighs at a right angle to each other, trunk stacked straight up | Reads clean from the front. The front thigh hovers 18 above the floor and the rear inner thigh sinks 30 into it, so the seat is not honest from low angles |
| **B. Weighted to the front hip (recommended)** | The same legs, with the pelvis tipped 9° so the front sit bone carries the weight. The spine bends back the other way so the shoulders stay level and the trunk leans only 3° | Both sit bones within 5 of the floor, front thigh resting on it, rear thigh sinks 18. Every contact is within 18. This is also how a real person sits: the rear sit bone is light or slightly lifted |
| C. Narrow shin box | Knees about 57° apart instead of 90°, knees bent a little past 90° | Sits 16 higher and the front sit bone floats 34. A useful transit shape, not a base |

**Recommendation: B for everything that is held or loaded** (holds, lift-offs, end-range isometrics, hinges, rotations). Keep C only as the narrower shape used by the free-arm switch, where the legs pass through it anyway. Use A nowhere: it is B with a worse seat.

What B looks like with the trunk tall, hinged, and turned each way:

![Trunk versions on the recommended seat](03-trunk.jpg)

### 2. How are the hands supported?

The arm problem is real and measured (see [Arm length](#arm-length)). Until the arms are lengthened, the choice is which honest supports to use.

![Hand support on the floor and on blocks](04-hands-floor-and-blocks.jpg)

![Hands on the body, free, or on a prop](05-hands-on-body-and-props.jpg)

| Support | Does it pose cleanly, sitting tall on base B? | Suits |
| --- | --- | --- |
| **Hands resting on the thighs (recommended default)** | Yes. Natural elbows, no prop | Lift-offs, end-range isometrics, rotations, the switch. Nothing to lean on, so the trunk has to hold itself |
| **Palms on blocks, 15 cm (recommended when support is wanted)** | Yes. Elbows bent about 30 to 36°. The rear-side block goes behind the rear thigh, not beside the hip | Holds and breathing, regressions of any lift-off, anyone who tips over without help |
| Tall blocks in front, 23 cm | Yes, with the trunk hinged about 32° | The forward hinge: a place for the hands to arrive |
| Fingertips on the floor | Yes. Fingertips land with elbows bent 29 to 38° | Light balance only. Cannot be pressed into |
| Knuckles on the floor | Front side only (7 gap). Behind the rear thigh the fist hovers 42 to 66 | Not recommended |
| Flat palms on the floor | No. Palms hover 84 short | Not until the arms are lengthened |
| Hands on the knees | Borderline. Arms locked straight | Not recommended |
| Far hand to the front shin | No. The hand stops about 90 short and well above the shin | Not until the arms are lengthened |
| Arms crossed on the chest | Yes | A progression: removes all arm help |
| Pole held in front | Yes | Assisted lift-offs and switches |
| Wall behind or beside | Not rendered cleanly, see [Limits](#limits) | |
| Seat raised on a 9 cm block | Yes, but posed by hand, see [Limits](#limits) | Regression for stiff hips, combines with any hand option |

**Recommendation: two supports, picked by what the exercise is for.**

- Hands on the thighs when the exercise is about the hip doing the work.
- Hands on 15 cm blocks when the exercise is about settling into the seat or needs help.
- Never flat palms on the floor and never a hand to the front shin while tall, until the arms change.

A separate choice for the sculpt pass, not for tonight: lengthen the arms by roughly 7 to 10 cm each. That would make flat palms and the hand on the shin reachable, and the blocks would become a regression instead of a requirement.

### 3. Which exercises, in what order?

Recommended build order. Each step is useful on its own.

1. **Tall hold with breathing, hands on blocks.** New. It is the base seat as an exercise and proves the seat in the viewer. [Candidate 1](#candidate-1-tall-hold-with-blocks-and-breathing).
2. **Move the four existing lift-off and isometric clips onto base B with the hands on the thighs.** They exist but float (see [Inventory](#inventory)). Same exercises, honest seat.
3. **Forward hinge over the front shin, hands to tall blocks.** New. [Candidate 3](#candidate-3-forward-hinge-with-blocks).
4. **Trunk rotation toward the front leg.** Replaces the shelved shin-grab twist. [Candidate 2](#candidate-2-trunk-rotation-toward-the-front-leg).
5. **Rear foot lift-off, then switch.** Replaces the shelved lift-off rollover. [Candidate 4](#candidate-4-rear-foot-lift-off-and-switch).
6. Later, in any order: raised-seat regression, pole-assisted versions, arms-crossed progressions, loaded switch, rise to tall kneeling.

The full list with goals, regressions and progressions is in the [Exercise map](#exercise-map).

## Watch them

The four candidates and the base seat choice now play in the viewer as five clips in `motions/`. Each is tagged `prototype`, so it stays out of the library, search and finder and opens only by its link. They settle nothing above and change no listed clip. They were written after this page, so where they differ from the text or numbers below, the clip is the newer version. The files in `candidates/` are left as the record of the stills.

Add the query to the viewer address. The links below assume the local preview from `make viewer-build`, then `cd viewer && npm run preview -- --port 4173 --strictPort`. The camera numbers give the low view from behind, the side view and the three-quarter view used in the stills.

| Clip | Watch for | Query |
| --- | --- | --- |
| Base seats A, B and C, 22 s. Holds A at 0 to 3 s, B at 5.5 to 8.5 s, C at 11 to 14 s, then returns through B | Which seat reads as sitting on the floor from low behind. A and C keep the floating and sunk contacts measured above. During each shift the feet dip into the floor | [`?motion=seated-90-90-base-seats&t=0&view=-0.85_0.14_-1.7_0_0.25_0`](http://localhost:4173/?motion=seated-90-90-base-seats&t=0&view=-0.85_0.14_-1.7_0_0.25_0) ([stills](24-prototype-base-seats.jpg)) |
| Tall hold with breathing, palms on 15 cm blocks, 8 s | Whether the blocks read as support. The rear-side block sits just in front of the rear thigh, because a flat palm did not fit on a block behind it | [`?motion=seated-90-90-tall-hold&t=4.5&view=1.22_0.78_1.5_0_0.32_0.1`](http://localhost:4173/?motion=seated-90-90-tall-hold&t=4.5&view=1.22_0.78_1.5_0_0.32_0.1) ([stills](20-prototype-tall-hold.jpg)) |
| Forward hinge over the front shin, hands to 23 cm blocks, 9.1 s | The pelvis tipping with a long back, and the hands arriving on the blocks | [`?motion=seated-90-90-forward-hinge&t=3.9&view=-2.1_0.5_0.1_0_0.32_0.1`](http://localhost:4173/?motion=seated-90-90-forward-hinge&t=3.9&view=-2.1_0.5_0.1_0_0.32_0.1) ([stills](22-prototype-forward-hinge.jpg)) |
| Trunk rotation toward the front leg, 7 s | The ribs turning over hips that stay still, and the hand crossing to the front thigh | [`?motion=seated-90-90-trunk-rotation&t=3&view=1.22_0.78_1.5_0_0.32_0.1`](http://localhost:4173/?motion=seated-90-90-trunk-rotation&t=3&view=1.22_0.78_1.5_0_0.32_0.1) ([stills](21-prototype-trunk-rotation.jpg)) |
| Rear foot lift-off, 5.4 s. The switch is left out until it can be made to look right | The rear foot lifting while the knee, the seat and the trunk stay still | [`?motion=seated-90-90-liftoff&t=2.4&view=-0.85_0.14_-1.7_0_0.25_0`](http://localhost:4173/?motion=seated-90-90-liftoff&t=2.4&view=-0.85_0.14_-1.7_0_0.25_0) ([stills](23-prototype-liftoff.jpg)) |

## Inventory

Every clip that uses a seated 90/90 or a close relative, at its start pose.

![Existing clips from four cameras](01-inventory.jpg)

| Clip | Hip joint height | Pelvis | Trunk | Sit bone gap, front side / rear side | Legs | Hands |
| --- | --- | --- | --- | --- | --- | --- |
| `90-90-front-hip-er-lift-off` | 100 | Tipped 22° toward the front hip | Leans 16° toward the front hip, shoulders tipped 7° | 2 / 23 | Front thigh 7° off straight ahead, rear thigh 89° out | Hover 133 and 242 above the floor |
| `90-90-hip-pails-rails`, `90-90-rear-hip-ir-lift-off`, `90-90-rear-hip-ir-pails-rails` | 127 | Level, tipped 8° forward | Leans 7° forward | 59 / 23 | Front thigh 12° out, front shin 9 to 11° off square, rear thigh 90° out | Hang 136 to 181 above the floor, touching nothing |
| `shin-box-switch` | 135 | Level | Tall | 69 / 31 | Thighs 47° apart, knees 86 and 108 | Held out in front on purpose |
| `modified-90-90-liftoff-rollover` (shelved) | 137 | Level | Lies back 48° | 76 / 30 | Front thigh 17° across, front knee 74 | Flat palms on the floor behind |
| `seated-shin-grab-stretch` (shelved) | 136 | Level | Leans 11° forward | 61 / 31 | Front knee 103 | One holds the front shin after the trunk tips |
| `pilates-mermaid-side-bend` (relative) | 84 | Tipped 9° toward the front hip | Tall | 5 / 4 | Z-sit | Fingertips of one hand on the floor |

Also related, not in the sheet: `side-sit-to-all-fours` and `tripod-get-up` pass through a side sit, and `seated-hip-ir-er` and `seated-hip-ir-liftoff` train the same hip rotation on a bench.

Where they disagree:

- **There are four different seats.** Across the seven 90/90 clips hip height runs from 100 to 137. One clip tips the pelvis 22°, three sit level and floating, one uses a narrower leg shape, one lies back.
- **Six of the seven 90/90 clips float.** The front sit bone is 59 to 76 above the floor with nothing drawn under it. The figure is resting on its shins and the rear inner thigh.
- **The rear leg is set three different ways** for what should be the same shape.
- **No 90/90 clip has both an honest seat and an honest hand contact.** The only related clip that does is the side bend, and it uses nearly the same pelvis tip as base B.

One base is enough for the held and loaded exercises. The free-arm switch can keep its narrower shape because it never stops in the seat.

## How the position is coached

Public coaching and clinical sources agree on the shape and differ on small points. Quotes are from the pages listed under [Sources](#sources).

- **Legs.** Both knees near a right angle, front shin across the body, rear knee out to the side. "Bend your right knee at a 90-degree angle, so your calf is parallel to your torso" (Cleveland Clinic). "Your back knee should be in line with your hip" (Healthline). "Your thighs should be 90 degrees to each other, you can reposition the body to achieve this if needed" (Rehab Hero).
- **Trunk.** Tall, shoulders square. "Keep your shoulders back and down with a tall chest without shifting from side to side" (BarBend). "Keep your spine tall" (Peloton).
- **Pelvis.** The aim is both sit bones heavy, and the sources accept that most people cannot get there. "Think about sitting into both hips equally and easing the lifted hip straight down toward the ground" (Healthline). That is base B: the rear hip is the lifted one.
- **When the seat does not work.** Raise it or support it. "Sit on a yoga block or pillow" and "Put a support beneath your front knee" (Cleveland Clinic). A block "under the hip of your front leg" (Healthline).
- **Hands.** Sources treat the hands as optional help, and all of them offer a prop when the floor is too far. "Set up a yoga block in front of you so that your hands can rest there instead of on the ground" (BarBend). Leaning back onto the hands is offered only as a regression: "lean back slightly to brace yourself with your hands behind you" (BarBend).
- **Lift-offs.** Small, held, trunk still. "Lift the internally rotated leg's foot off of the ground and hold for up to 5 seconds" (Rehab Hero). "Keep your back upright, don't slouch forward as you try to lift your lower leg up" (The Prehab Guys).
- **Hinge.** From the hips, long back. Fold "as if taking a bow" (Cleveland Clinic). "Lead with your chest" (Peloton).
- **Switch.** Tall, heels stay down. "Keep your back straight, don't hunch forwards as you lean into each stretch" (The Prehab Guys).

Taken together: a tall trunk is the rule, a leaning trunk is a regression, and blocks are the standard answer when the hands do not reach. That matches the recommendations above.

## Arm length

**The figure's arms are short for its trunk, by roughly 7 to 10 cm each. The shortfall is in the upper arm and forearm. The hands are a normal size.** Sitting tall, the hanging wrist ends up about 12 cm further from the floor than on an average person.

![Standing with average wrist and fingertip heights marked, and sitting tall](06-arm-length.jpg)

Compared with the ANSUR II public body survey (4,082 men and 1,986 women):

| Measure | Figure, 1750 tall | Survey average at that height | How unusual |
| --- | --- | --- | --- |
| Wrist height, standing | 944 | 844 (men), 853 (women) | About 4.5 standard deviations high |
| Arm span | 1675, estimated | 1808 (men), 1784 (women) | About 2.8 standard deviations short (men) |
| Forearm | 236 | 267 (men) | About 2.9 standard deviations short |
| Hand length | 188 | 193 (men) | Normal |
| Upper arm, joint to joint | 238 | About 290. The survey measures 334 from the bony point of the shoulder, which sits roughly 40 above the joint | About 50 short, approximate |
| Sitting height | 946 | 915 (men) | A little tall, partly because the mesh does not compress when seated |

The clearest single number: sit tall with the arm hanging straight down, and measure how far the wrist is above the seat. In the survey the wrist sits 10 above the seat on average for men and 22 for women. On the figure it is about 137. No man in the survey and one woman out of 1,986 reach 134. Even if the figure's sitting height is shrunk to the survey average, the wrist still hangs about 109 above the seat, past the 99th percentile for both groups.

The shoulder is not the main cause. The skin above the shoulder joint stands 1482 high against a survey average of 1436 for the bony point of the shoulder. Those are not the same landmark, so the shoulder may sit up to about 45 high, and a long trunk adds a little more. The segment lengths and the span show the rest is arm.

The rig notes in `docs/rig-architecture.md` show the arms were shortened on purpose from the source mesh (upper arm and forearm length reduced, hands scaled down). The hands landed in a normal range. The arm segments went too far.

**For the sculpt pass:** lengthen each arm by about 8 cm, roughly 5 in the upper arm and 3 in the forearm, and leave the hands alone. The three checks do not agree exactly: the segment lengths say about 8, the span says about 6.5, and the standing wrist height says up to 10. After the change, re-measure the seated wrist. It should hang no more than about 6 cm above the seat, which is the upper end of normal. At that length a flat palm just reaches the floor beside the hip (it is 84 short today) and a hand reaches the front knee while sitting tall.

The survey measures arm segments between skin landmarks and the figure between joint centres, so the upper arm comparison is approximate. Wrist height and the seated measure do not depend on that and are the ones to trust.

## Exercise map

Goal first, form second. "Rig" says whether the current figure can pose it cleanly.

| Exercise | Goal | Seat and hands | Library | Easier / harder | Rig |
| --- | --- | --- | --- | --- | --- |
| **Holds and breathing** | | | | | |
| Tall hold with breathing | Get comfortable sitting tall with one hip turned out and the other turned in | B, palms on 15 cm blocks | Missing. Candidate 1 | Easier: raised seat. Harder: hands on thighs, then arms crossed | Yes |
| Raised-seat hold | Find the shape when the hips are too stiff for the floor | B on a 9 cm block, hands on thighs | Missing | Harder: lower the seat | Yes, posed by hand |
| **Lift-offs** | | | | | |
| Front foot lift-off | Strengthen the turned-out hip at its end range | B, hands on thighs | Close: `90-90-front-hip-er-lift-off` tips 22° and the hands hover | Easier: hands on blocks. Harder: arms crossed, longer hold | Yes |
| Rear foot lift-off | Strengthen the turned-in hip at its end range | B, hands on thighs | Close: `90-90-rear-hip-ir-lift-off` floats 59. Candidate 4 shows it on B | Easier: hands on blocks, lean toward the front hip. Harder: arms crossed, lift the knee as well | Yes |
| Rear leg hover | Lift the whole rear leg, knee and foot, without the trunk tipping away | B, hands on blocks | Missing | Easier: foot lift only. Harder: hands on thighs | Yes, built as a test |
| **End-range isometrics** | | | | | |
| Front hip press and lift | Gain turn-out range by pressing the front shin down, then trying to lift it | B with the trunk hinged, hands on tall blocks | Close: `90-90-hip-pails-rails` floats and the hands hang | Easier: tall trunk, lighter effort. Harder: deeper hinge | Yes |
| Rear hip press and lift | Gain turn-in range by pressing the rear shin down, then trying to lift it | B, hands on thighs | Close: `90-90-rear-hip-ir-pails-rails` floats and the hands hang | Easier: hands on blocks. Harder: longer holds | Yes |
| **Switches and transitions** | | | | | |
| Free-arm switch | Change sides using the hips alone | C, arms held out | Have: `shin-box-switch` | Easier: supported switch. Harder: add the rise to kneeling | Yes |
| Supported switch | Learn the switch with help from the hands | B, palms on 15 cm blocks behind the hips | Missing. The shelved rollover tried this with palms on the floor | Harder: hands on thighs | Yes with blocks. No with palms on the floor |
| Rear foot lift-off, then switch | Strengthen the turned-in hip, then change sides without losing the tall seat | B, hands on thighs | Missing. Candidate 4 replaces the shelved rollover | Easier: hands on blocks. Harder: arms crossed | Yes |
| Switch with rise to tall kneeling | Finish the switch by driving the hips forward over the front knee | C, arms free | Not tried | | Not tried |
| Side sit to all fours | Move from the seat to hands and knees | Side sit | Have: `side-sit-to-all-fours` | | Yes |
| **Hinges and rotations** | | | | | |
| Forward hinge over the front shin | Stretch the outside of the front hip by tipping the pelvis forward | B, hands to 23 cm blocks past the shin | Missing. Candidate 3 | Easier: taller blocks, smaller hinge. Harder: lower blocks, forearms down | Yes |
| Hinge toward the front knee or front foot | Move the same stretch around the hip | B, one block under the hands | Missing | | Not tried |
| Trunk rotation toward the front leg | Turn the ribs over hips that stay put | B, one hand on a block, the other on the front thigh | Missing. Candidate 2 replaces the shelved shin-grab twist | Easier: smaller turn. Harder: both hands free | Yes |
| Trunk rotation toward the rear leg | Turn the ribs the other way over the turned-in hip | B, hands on thighs | Missing | | Pose renders, see the trunk sheet. No exercise built |
| Side bend | Lengthen the side of the trunk over the seat | Z-sit, fingertips down | Have: `pilates-mermaid-side-bend` | | Yes |
| **Loaded or assisted** | | | | | |
| Pole-assisted lift-off or switch | Borrow balance from a pole so the hip can work harder | B, both hands on a pole in front | Missing | Harder: one hand, then none | Yes, static pose rendered |
| Wall-assisted hold | Keep the trunk tall by touching a wall | B, back or hand to a wall | Missing | | Not rendered cleanly |
| Loaded switch | Make the switch harder with a weight held at the chest | C, weight in both hands | Missing | | Not tried |

## Worked candidates

Four candidate motion files are in [`candidates/`](candidates/). They are tagged `prototype`, are not in `motions/`, and are not built or shipped. Times in the sheets are seconds into the clip.

### Candidate 1: tall hold with blocks and breathing

[`candidates/seated-90-90-tall-hold.json`](candidates/seated-90-90-tall-hold.json), 8 s loop. Base B with a palm on a 15 cm block at each side. The rear-side block sits behind the rear thigh. A slow breath in widens the ribs, a slow breath out settles the hips.

![Tall hold at six moments](10-candidate-tall-hold.jpg)

Measured: hip joint height 85 throughout, trunk lean 3 to 5°, both palms on the block tops at 150, sit bones within 5 of the floor.

### Candidate 2: trunk rotation toward the front leg

[`candidates/seated-90-90-trunk-rotation.json`](candidates/seated-90-90-trunk-rotation.json), 7 s loop. Replaces `seated-shin-grab-stretch`. The front-side hand stays on a block behind the hip. The other hand rests on the front thigh instead of reaching for the shin, and the chest turns about 50° toward the front leg.

![Trunk rotation at six moments](11-candidate-trunk-rotation.jpg)

Measured: hip joint height 85 and trunk lean 3° throughout, so the turn comes from the spine and not from tipping.

### Candidate 3: forward hinge with blocks

[`candidates/seated-90-90-forward-hinge.json`](candidates/seated-90-90-forward-hinge.json), 8 s loop. From the tall seat with hands on the thighs, the pelvis tips forward 32° over the front shin with a long back, and both hands land on two blocks standing on end just past the shin.

![Forward hinge at six moments](12-candidate-forward-hinge.jpg)

Measured: trunk lean goes from 3° to 32°, palms land on the block tops at 230, hip joint height stays within 2.

### Candidate 4: rear foot lift-off and switch

[`candidates/seated-90-90-liftoff-switch.json`](candidates/seated-90-90-liftoff-switch.json), 13.6 s loop. Replaces `modified-90-90-liftoff-rollover`. Hands rest on the thighs. The rear foot lifts about 95 while the rear knee stays down, holds, and lowers. Both knees come up, fall to the other side, and the same lift repeats there. The body turns to face each new front knee, so the front heel stays where it is.

![Lift-off and switch at eight moments](13-candidate-liftoff-switch.jpg)

Measured: trunk lean stays at about 3° or less the whole way. During the lift the rear knee stays at 80 and the ankle rises from 39 to 135. Known rough edges are under [Limits](#limits).

### The three base seats as numbers

For anyone rebuilding them. Spine and arm values not listed are zero. All three use shin pins on both legs. B adds the seat pin.

| | Pelvis and spine | Front hip: flexion, abduction, external rotation, knee | Rear hip: flexion, abduction, external rotation, knee |
| --- | --- | --- | --- |
| A | Level | 87, 0, 78, 90 | 4, 85, 15, 90 |
| B | Pelvis side tilt -9, lumbar side bend -6, thoracic side bend -3 | 87, 6, 78, 90 | 4, 85, 15, 90 |
| C | Pelvis side tilt -4, lumbar side bend -4 | 84, -12, 66, 95 | 40, 62, -18, 100 |

Base B uses rear hip abduction at its limit of 85 and front hip external rotation two degrees inside its limit of 80.

## Limits

What could not be rendered or proven.

- **Stills, not playback.** The sheets show fixed moments. Nobody has watched these candidates move in the viewer at speed.
- **Wall support was not rendered.** The test pose did not bring the hand to the wall and the wall panel reads poorly from these cameras. It is listed in the map as untested.
- **Knuckles only work on the front side.** Behind the rear thigh the fist stays 42 to 66 above the floor.
- **The seat still passes through the floor a little.** On base B the rear inner thigh sinks 18. The figure's skin does not flatten where it rests.
- **The raised seat is posed by hand.** The seat pin does not understand a block under the pelvis and lifts the figure well clear of it. The rendered version drops that pin and sets the thigh angles directly. That is close but not exact: parts of the seat are about 10 off the block top.
- **Candidate 4 changes height around the switch.** The hip joint is at 100 during the lift and 85 in the pinned seat either side of the switch, with a brief rise to 111 between them. During the lift the sit bones float 11 to 21. This comes from posing the rear leg directly so the foot can leave the floor. It needs smoothing before it becomes a real clip.
- **Candidate 4 slides the rear foot.** The strict 90/90 is wider than the knees-up seat, so the rear foot travels about 36 cm in and the new rear foot about 36 cm out. A person does the same shuffle, but nobody has judged how it looks in motion.
- **In the knees-up seat of candidate 4 one hand looks slightly off the knee** in the stills.
- **Rotation toward the rear leg has one source.** Only a related yoga seat describes turning that way. None of the 90/90 pages read for this review do.
- **Several pages could not be read** (two redirected elsewhere, one was missing). Nothing on this page relies on them.
- **How much of the short reach is arm and how much is a high shoulder or long trunk is not fully separated,** as explained under [Arm length](#arm-length). The seated wrist measure, which is what decides whether a hand reaches the floor, is solid.
- **Goals in the exercise map are written from the sources above and general coaching practice.** They are drafts for the coach to correct.

## Sources

- [90/90 Stretch](https://health.clevelandclinic.org/90-90-stretch/), Cleveland Clinic: leg angles, square trunk, raised seat, support under the front knee, forward fold.
- [90/90 Stretch](https://www.healthline.com/health/fitness/90-90-stretch), Healthline: rear knee in line with the hip, sitting into both hips, block under the front hip or under the hand.
- [90/90 Stretch](https://barbend.com/90-90-stretch/), BarBend: tall chest, block for the hands, leaning back on the hands as a regression, active switching.
- [90/90 Stretch](https://www.onepeloton.com/blog/90-90-stretch), Peloton: tall spine, forward lean from the hips.
- [90/90 Hip Switch Stretch](https://theprehabguys.com/vimeo-video/90-90-hip-switch-stretch/), The Prehab Guys: tall trunk and heels down in the switch.
- [90/90 Hip Lift Off](https://theprehabguys.com/vimeo-video/90-90-hip-lift-off/), The Prehab Guys: upright trunk, lower leg lifts, knee stays down.
- [90/90 Hip Stretch, Dynamic, Trunk Rotation](https://theprehabguys.com/vimeo-video/90-90-hip-stretch-dynamic-trunk-rotation/), The Prehab Guys: long torso, rotate toward the front leg.
- [90/90 Leg Lift](https://rehabhero.ca/exercise/9090-leg-lift), Rehab Hero: thighs at 90° to each other, foot lift with a hold of up to 5 seconds.
- [Deer Pose](https://yinyoga.com/yinsights/deer), Yin Yoga: a related seat whose twist goes toward the rear foot.
- [ANSUR II](https://www.openlab.psu.edu/ansur2/), public anthropometric survey of 4,082 men and 1,986 women, hosted by the Penn State Open Design Lab: wrist height, sitting height, stature, span, forearm and hand lengths.

## How this was made

- Checked out at the tip of `main`. The base figure came from `make build-rig` and the viewer package from `make viewer-lib`.
- Each pose was written as a motion file in a scratch folder outside the repository, checked with `python3 scripts/validate.py --stdin <id>`, and compiled with `scripts/compile_motion.py`. Single poses used two identical keyframes.
- Measurements were read by loading each compiled clip in Node, posing the mesh at the sample time, and taking joint positions and the lowest skin point of each body part.
- Sheets were captured in headless Chromium with the packaged viewer, props shown, light theme. Every camera is placed relative to the pelvis, so rows share one framing and one scale.
- Arm measurements were taken from the base figure standing at rest. Survey averages were computed from the published ANSUR II data files and scaled to the figure's height.
- The scratch scripts and test poses are not committed. The four candidates in `candidates/` are the only motion files added, and each validates with no errors and no warnings.
