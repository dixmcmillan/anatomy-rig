# Figure sculpt: hands, feet, neck and pelvis

The figure's hands, feet, neck and pelvis were smooth enough that knuckles, the ankle, the collarbones and the front of the pelvis were hard to read. This pass adds relief to those four regions. It keeps the mesh, bones, skin weights, UVs and muscle zones as they were, so every clip, grip and optional build still applies.

Each sheet here shows the same frame twice with the same clip, time, camera, theme and build. The left half is `main` before the pass and the right half is this branch.

## What changed

| Region | What you can now see | Left as it was |
| --- | --- | --- |
| Hands | Valleys between the knuckles, a crease at each finger joint, the bump of the ulna at the wrist, rounder fingertips | Palms, finger pads, the index knuckle |
| Feet | A hollow behind and below the outer ankle bone, the Achilles tendon with a hollow on each side, a slightly higher inner arch, toe joints, softer toenails | Soles, the back of the heel, the instep, the inner ankle |
| Neck and collarbones | The two neck muscles that run from behind the ear to the throat notch, the notch itself, the groove down the nape, the bump at the base of the neck, collarbones with a hollow above and below | |
| Pelvis | The front point of each hip bone and the groin line | The seat, the small of the back, the lower belly, the outer hip, everything seen from behind |

The change is deliberately small. The deepest hollow is 3.9 mm. In the close-ups it is easy to see. At whole-figure and phone size the figure reads slightly more defined around the neck and ankles and is otherwise close to the earlier one.

## Where to look first

1. [neck.jpg](neck.jpg): the clearest change. Neck muscles, throat notch and collarbones from the front, three quarter, side and behind.
2. [hands.jpg](hands.jpg) and [feet.jpg](feet.jpg): knuckles, finger joints, the wrist, the ankle, the tendon and the toes.
3. [pelvis.jpg](pelvis.jpg): the front of the pelvis. This is the weakest result. See [what was left out](#left-out-and-why).
4. [contacts.jpg](contacts.jpg): barbell, kettlebell and dumbbell grips, palms on a wall and the floor, hands pinned to the body, feet on a step and the floor.
5. [poses.jpg](poses.jpg): 18 clip poses, including the fuller and female frame builds.
6. [figure.jpg](figure.jpg), [highlights.jpg](highlights.jpg) and [phone.jpg](phone.jpg): the whole figure from the front, side, back and three quarter in the light and dark themes, with muscle highlights off and on, and at phone width.
7. [folds.jpg](folds.jpg): the knee, hip, elbow and armpit at deep flexion. These are unchanged. The sheet is here to show that nothing got worse.
8. [newest.jpg](newest.jpg): four clips that joined the library while this pass was in review. Palms on blocks in `seated-hip-ir-liftoff`, grips on the power tower in `neutral-grip-pull-up` and `parallel-bar-dip`, and the palm on the pole in `half-kneeling-pole-shoulder-opener`.

## How the regions stay clear of contact

Contact in the library is tested to about 1 mm both ways. A bump under a hand or on the floor sinks in, and a hollow there opens a gap. An earlier version of this pass with raised landmarks failed three contact tests, and a second with hollows everywhere failed six. The version here follows three rules, written up in [the rig notes](../rig-architecture.md#surface-landmarks).

- **Take material away only.** A landmark is a hollow ring around skin that stays where it was. The build drops any part of an offset that points out of the surface.
- **Leave skin that rests on something.** The right-hand column of the table above lists the skin that a floor, bench, step or hand rests on somewhere in the library.
- **Stay wider than the mesh.** The mesh has one vertex every 3 to 4 mm on the fingers and every 14 to 25 mm on the heel, shin, trunk and thigh. Anything narrower shades as a facet.

## Measurements

All of these compare `main` at `1b55c63` with this branch when it sat on that commit, each built in full. The first seven sheets were rendered from the same two builds. The library had 652 clips then.

### Mesh

| | Before | After |
| --- | --- | --- |
| Vertices | 10,525 | 10,525 |
| Faces | 10,544 | 10,544 |
| Bones | 90 | 90 |
| Muscle zones | 34 | 34 |
| `dist/base-figure.glb` | 1,170,912 bytes | 1,172,316 bytes |

- 2,977 vertices moved more than 0.05 mm.
- No vertex moved outward along its old normal.
- Measured against the old surface, the farthest any vertex sits outside it is 0.2 mm, at the toe tips where the toenails were softened. 42 vertices are more than 0.05 mm outside.
- The deepest hollow in each region is 1.7 mm on the hands, 3.9 mm beside the Achilles tendon, 3.2 mm on the neck and 3.4 mm on the pelvis.
- The shoulder corrective shapes changed by up to 1.9 mm and the hip ones by up to 1.2 mm, because they are rebuilt on the new surface. The knee shapes did not change.

### Contact

`node scripts/audit/run.mjs` measures every contact in all 652 clips. [compare.py](compare.py) lines up two runs. Distances are in mm.

| Contact | Readings | Moved over 0.5 | Over 1 | Over 2 | Largest change |
| --- | --- | --- | --- | --- | --- |
| Feet and hands in straps, sliders and bands | 183 | 0 | 0 | 0 | 0.4 |
| Hand or limb against the body, counted in vertices inside | 9,128 | 3 | 3 | 1 | 3 fewer |
| Benches, boxes and steps | 105 | 1 | 1 | 0 | 1.2 |
| Floor, within 30 mm of it | 2,268 | 13 | 5 | 1 | 3.6 |
| Grips | 231 | 3 | 0 | 0 | 0.6 |
| Whole figure off the floor | 615 | 0 | 0 | 0 | 0.2 |
| Planted parts sliding | 803 | 0 | 0 | 0 | 0.2 |
| Planted parts lifting | 831 | 0 | 0 | 0 | 0.03 |
| Palms on walls and poles | 183 | 0 | 0 | 0 | 0.5 |
| Poles, bars and straps against the body | 39 | 3 | 3 | 2 | 2.0 |

Jump height readings moved by 0.4 mm at most. The speed check moved by 10 mm/s at most, on a reading of 4,758 mm/s. Nothing moved in the other kinds (dumbbell alignment, the ball, bar travel, the loop seam, strap length, equipment on the floor).

The run flags 23 clips, down from 24. No flag is new. One cleared: in `seated-cervical-flexion-isometric` the hand on the forehead had 9 vertices inside the head and now has 6, which is under the limit.

Every reading that moved more than 0.5 mm:

| Clip | Reading | Before | After | What it means |
| --- | --- | --- | --- | --- |
| `seated-banded-ankle-dorsiflexion` | Right shin above the floor | 11.5 | 15.1 | The low point was beside the tendon, which is now hollow. It was not touching. |
| `pilates-swimming`, `prone-arch-hold` | Front of the pelvis above the floor | 18.9, 15.3 | 20.1, 16.5 | It already hung clear of the floor when lying face down. |
| `prone-y-raise`, `prone-i-raise`, `prone-block-swimmer`, `prone-shoulder-er-lift-off`, `prone-ball-shoulder-car`, `seated-shin-grab-stretch` (left hand) | Hands above the floor | 2.4 to 12.6 | 3.0 to 13.3 | Rounder fingertips. These hands hover. |
| `seated-shin-grab-stretch` | Right hand below the floor | 2.8 | 2.1 | Shallower. |
| `seated-shin-grab-stretch`, `single-knee-to-chest` | Hand vertices inside the shin | 6, 51 | 4, 49 | Shallower. |
| `seated-hip-adduction-abduction` | Depth into the bench | 1.4 | 0.1 | Shallower. |
| `suitcase-carry`, `suitcase-step-and-balance`, `kickstand-kettlebell-deadlift` | Nearest hand vertex to the middle of the kettlebell handle | 0.7 | 0.1 | The handle runs through the closed fingers, as before. The check looks for a hand more than 12 mm from the handle. |
| `suspension-lunge-fly`, `overhead-press` | Strap or bar clear of the trunk | 213, 81 | 215, 83 | Further clear. |

Two more checks read the same builds:

- **Arm inside the body** (`node scripts/audit/arm-depth.mjs`): five clips changed by more than 0.1 mm, all shallower, by up to 0.6 mm. No clip is deeper.
- **Drift** (`node scripts/audit/drift.mjs`): 480 leads in 145 clips, from 483 in the same 145. The list changed in two clips. In `prone-arch-hold` two spells with the pelvis just off the floor joined into one, 0.9 mm higher. In `supine-to-prone-segmental-roll` three short spells of the left hand sliding along the floor joined into one spell from 5 to 7 s, which reads 49.7 mm of travel where the longest spell read 28.7. The hand moves as it did. What changed is how long it counts as on the floor. No clip gained a kind of lead it did not have.

### Checks

These ran on the branch after it was moved onto `main` at `e057dbf`, which has 665 clips, a rebuilt power tower and several new contact tests.

| Command | Result |
| --- | --- |
| `make validate` | Passes |
| `make build` | Passes. 665 clips compiled. |
| `make -o build test` | `ALL_RIG_VERIFICATIONS_PASSED`, then 673 audit tests: 670 pass, 3 skipped, 0 fail |
| `make -o build test-parity` | `ALL_SOLVER_PARITY_CHECKS_PASSED`, 0.189 mm and 0.166° at most |
| `cd viewer && npm run build:lib && npm test` | 446 tests, 446 pass |
| `python3 -m unittest discover -s scripts/tests` | 141 tests pass |
| `node scripts/check_figure_builds.mjs --coverage --check` | Passes. All 215 offered movement and build pairs pass. |

`make test` and `make test-parity` each start with a full rebuild. `-o build` runs the same targets against the build that `make build` had just finished.

No clip needed a change. The first run of the viewer tests had one failure, a 30 second timeout in the clip picker's interface test while other builds were loading the machine. It passes alone and the whole suite passes on a second run.

Each optional build is a stored difference at each vertex that the viewer adds to the figure's surface. The vertex count and UV layout are unchanged, so every build loads and applies as before. [poses.jpg](poses.jpg) shows the fuller and female frame builds. Their [coverage table](../figure-builds/coverage.md) is regenerated here because the new hand shape moved its hand distances by up to 3.4 mm. No pair changed between passing and failing, and no build is offered on more or fewer movements. The table also picks up `supine-pelvic-tilt` and `dead-bug`, which `main` changed to rest on the back and seat. Their builds now press up to 10 mm more of themselves flat against the floor, and one lifts 10 mm, all inside the check's limits.

The commit that moves the old landmarks into the new structure, before any region is added, builds a `base-figure.glb` identical byte for byte to the one from `main`.

## Left out and why

- **Armpit.** In the guard position a fin of skin stands out of the armpit, and overhead the fold is jagged. Blending the skin weights across the fold made the overhead fold more jagged, so that change was dropped. Both are as they were.
- **Elbow.** The inside of the elbow pinches past about 140°. Fixing it needs a corrective shape that the viewer and compiler would have to drive, which is outside this pass.
- **Front of the fully bent knee.** Smoothing the existing knee corrective added sharp edges and was dropped.
- **Hip crease and waist.** These fold cleanly in the squat and the knee to chest. Nothing was changed.
- **Pelvis from the side and behind.** The dimples over the back of the pelvis, the sacrum, the crest and the bump of the outer hip all sit where the figure rests on the floor, a bench or a hand. Hollows there lifted the seat up to 4 mm off the floor or bench, and the crest cannot be raised without sinking hands on hips into it. So pelvic tilt is not easier to read from the side than it was. It needs a raised landmark, and that means re-fitting the clips that touch it.
- **Inner ankle bone, the bone on the inner arch and the back of the heel.** The ankles rest on each other and on a step in side-lying clips. The instep rests on a bench in the split squats, where a hollow opened 1.2 mm. The heel rests on the floor when lying down, where a hollow opened 1.0 mm.
- **Index knuckle.** It rests on the floor and on the other hand in side-lying clips.
- **Anything raised.** Knuckles, ankle bones and collarbones stand out only by the hollow around them. A true bump would read more strongly. Every raised version tried sank into a prop, a hand or the floor somewhere.

## Not proven

- The sheets cover 23 clips in 98 frames. The audit measured all 652 clips the library had at the time, but no one has watched every clip play.
- The contact comparison above was not repeated for the 13 clips added since. They pass the contact tests, which allow about 1 mm.
- The audit measures distance. It does not judge whether a hollow looks right under a prop or hand at every frame.
- Whether this much relief is enough is a judgement for the maintainer. It is the most that fit without re-fitting contact.

## Reproduce

```sh
# Build main in a second checkout, then this branch, then:
cd viewer && npm run build:lib && cd ..
node docs/figure-sculpt/sheets.mjs --before ../main-checkout/dist

# Contact comparison. Run the audit in each checkout first.
node scripts/audit/run.mjs
python3 docs/figure-sculpt/compare.py ../main-checkout/dist/audit dist/audit
```

[views.json](views.json) lists every frame. Add a frame there to look at another clip.
