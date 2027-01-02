# Authoring Movements (`motions/*.json`)

Use this guide whenever creating or editing a movement file against `schemas/rig-schema.json` (v2.0.0) and `schemas/motion-schema.json`.

## Workflow

1. Read `schemas/rig-schema.json` to check exact `dofs` (163 micro DOFs), `macro_dofs` (34 macro DOFs), `ik_dofs` (`foot_roll_L/R`), ROM limits, and valid `muscle_zones` IDs.
2. **Interactive Authoring (Motion Studio, recommended):** run `make viewer-dev`, switch to the topbar **Studio** tab to sculpt keyframes, cues, and muscles at 60 fps, then click **Save Draft** (`PUT /api/motions/:id` + `Cmd/Ctrl+S`) to validate & write `motions/<slug>.json`, or **Save & Bake** (`POST /api/motions/:id/bake`) to compile a single clip (`~1s`) into `dist/motions/` and `viewer/public/assets/motions/`.
3. **CLI Workflow:** create or edit `motions/<slug>.json` conforming to `schemas/motion-schema.json`:
   - `make validate` (or `python3 scripts/validate.py --stdin <label>` for single-document validation) confirms zero schema, ROM, or unknown-ID errors.
   - `make compile-motions` compiles all clips, or pass `--only <slug>` to `scripts/compile_motion.py` to bake a single clip and update `manifest.json` in place.

## Keyframe Authoring Rules

- **Omitted DOFs default to `0`°** (neutral standing pose: arms at sides, feet hip-width apart, facing forward). Repeat baseline stance or hand DOFs (such as `hip_abduction_*` or `hand_grip_*`) across intermediate keyframes when you want them held constant across phases.
- **Torso surface motion** uses optional [shape weights](#torso-surface-motion) alongside `dofs`. Each omitted weight is zero on that keyframe.
- **World heading** (`heading_deg` on a keyframe, outside `dofs`) turns the whole body around the vertical axis through the pelvis. Zero faces forward (Blender `-Y`, glTF `+Z`). Positive angles turn left about Blender `+Z`, negative angles turn right. An omitted heading is zero, so repeat it at each keyframe to hold a direction.
  - Enter signed degrees in **Pelvis & Stance / Ground → World heading (°)**. The destination keyframe's easing interpolates the numbers directly. Going from `170` to `370` turns left 200°, while `170` to `10` turns right 160°. Use `-720` from zero for two right turns. **Flip L↔R** negates the heading.
  - Use `pelvis_rotation_left` for local pelvic motion within ±90°. The solver applies world heading outside the pelvic rotations. `pelvis_offset_m`, the floor and apparatus stay in world coordinates. For walking, pin the support foot across consecutive keys, release the other foot during swing and pin it again at landing. See [Figure-Eight Walking](../motions/figure-eight-walking.json).
  - For a loop, match the initial heading plus any whole turns and return to the starting contacts. **Loop End = Start** chooses the equivalent heading nearest the existing end value. Check the seam in the overhead view.
- **Macro DOFs vs. Micro Segmental DOFs**:
  - **Macro DOFs** (`macro_dofs`) drive coordinated multi-bone chains from one angle using schema-calibrated ratios:
    - Spine & neck: `spine_flexion`, `spine_lateral_flexion_left`, `spine_rotation_left`; regional `lumbar_*`, `thoracic_*`, and `neck_*` (`*_flexion`, `*_lateral_flexion_left`, `*_rotation_left`).
    - Limb twist sharing: `shoulder_external_rotation_L/R`, `forearm_pronation_L/R`, `hip_external_rotation_L/R`.
    - Hands: `hand_grip_L/R`, `hand_fist_L/R`, `hand_pinch_L/R`, `hand_spread_L/R`.
    - Feet & toes: `foot_arch_dome_L/R`, `toe_extension_L/R`, `toe_curl_L/R`, `toe_splay_L/R`.
  - **Micro segmental DOFs** (`dofs`) target individual bones directly (e.g., `lumbar_lower_flexion`, `lumbar_upper_flexion`, `thoracic_lower_flexion`, `thoracic_mid_flexion`, `thoracic_upper_flexion`, individual finger joints, `midfoot_arch_flexion_*`, `forefoot_dorsiflexion_*`, and individual toes `toe_1_01_extension_*`–`toe_5_02_extension_*`).
  - **Override rule**: if a keyframe specifies both a macro DOF and one of its target micro DOFs, the explicit micro DOF overrides the macro contribution for that micro DOF while the remaining macro targets still receive their scaled ratios.
- **IK DOFs (`ik_dofs`)**:
  - Use `shoulder_axial_rotation_L/R` (−120° to +100°) to turn the upper arm around the line from shoulder to elbow. Positive values turn outward on either side. In Studio, use **Shoulders & Arms → Shoulder IR – ER (fixed elbow)**. Keep shoulder flexion, abduction and the shoulder girdle steady during an isolated turn. The control preserves the elbow position set by those angles. It does not pin the arm to the room.
  - The existing `shoulder_external_rotation_L/R` macro can also move the elbow because it rotates both segments around their vertical rest axes. Keep it for fitted poses such as the press. The axial control adds to the authored pose, so avoid keying the same turn twice. See [overhead rotation](../motions/overhead-shoulder-axial-rotation.json) and [rotation in extension](../motions/shoulder-axial-rotation-in-extension.json).
  - `foot_roll_L` / `foot_roll_R` (`-25°` to `+65°`):
    - **Positive (`> 0°`)**: heel rise over the ball of the foot (plantarflexion / calf raise), keeping the forefoot and toes on the floor.
    - **Negative (`< 0°`)**: heel rocker / forefoot lift (dorsiflexion rocking onto the calcaneus).
- **Knee Biomechanics**:
  - `tibial_external_rotation_L/R` (`-25°` to `+40°`) rotates the tibia axially beneath the femur (most visible when the knee is flexed, e.g. `90°`).
  - **Automatic screw-home mechanism**: when `knee_flexion_*` moves within `0°–30°` (`unlock_range_deg: 30°`) and `tibial_external_rotation_*` is omitted, the compiler automatically applies screw-home unlocking/locking (`open_chain_internal_deg: 8°` for open-chain tibial rotation; `closed_chain_femoral_deg: 6°` for closed-chain femoral rotation on a planted foot). Explicit `tibial_external_rotation_*` overrides automatic screw-home.
  - **Automatic patellar glide**: `patella_L/R` automatically tracks the femoral trochlea (`arc_ratio: 0.62`, `pitch_ratio: 0.68`, `lateral_track_m: 0.003`) from `knee_flexion_*`.
- **Coupled Scapulohumeral Rhythm**:
  - Above 30° of flexion or abduction, the solver applies the corresponding `coupled_rhythms` in the [rig schema](../schemas/rig-schema.json). The larger contribution wins for each target. An explicit value, including zero, overrides that target for the span. Keep overrides consistent across adjacent keys.
  - The [standing overhead press](../motions/overhead-press.json) and [wall slide](../motions/wall-slide.json) key clavicle elevation and posterior rotation together with scapular upward rotation and posterior tilt. The wall slide also keys protraction. If you change these angles, check both palms through the ascent and return. Moving the shoulder girdle shifts the arm's starting point.
- **Keep stance feet grounded in closed-chain movements**:
  - Set `"ground_contact"` to `"both_feet"`, `"left_foot"`, `"right_foot"`, `"floor"` (pins the lowest deformed mesh vertex to `Z = 0` every frame for 90/90s and floor transitions), `"hands_and_feet"` (closed-chain quadruped/plank mode pinning both forefeet/toes and flat palms to `Z = 0` via analytical 2-bone arm IK and forefoot anchoring), or `"none"`.
  - For flat-footed squats, deadlifts, and lunges, balance sagittal angles (`pelvis_anterior_tilt - hip_flexion + knee_flexion - ankle_dorsiflexion ≈ 0°`) so the soles stay horizontal while the compiler grounds the pelvis vertically; use `foot_roll_*` for deliberate heel rise or forefoot lift.
- **Selective Floor Pins (`floor_pins`) for seated flows & mixed floor transitions**:
  - Add optional `"floor_pins"` at the top level or per keyframe (overriding top-level) using any valid pin IDs: `"sit_bones"`, `"foot_L"`, `"foot_R"`, `"heel_L"`, `"heel_R"`, `"shin_L"`, `"shin_R"`, `"hand_L"`, `"hand_R"`.
  - A floor hand pin or `hands_and_feet` opens the supporting hand using `biomechanics.floor_palm` in the rig schema. The wrist angles account for the slope of the skin. Use `hand_spread_*` to fan the fingers. An explicit grip, fist, pinch, palm or non-thumb finger pose overrides the default on that side. Keep the same choice through a continuous plant because the wrist anchor is captured at touchdown.
  - Check the palm from floor level between keys. The fingers can touch while the palm floats. If a straight arm runs out of reach, adjust the shoulder or torso and recheck the other supports.
  - Choose at most one leg pin per side (`foot_L`/`heel_L`/`shin_L` on left; `foot_R`/`heel_R`/`shin_R` on right). Consecutive keyframes sharing a pin preserve its world anchor (e.g., `"sit_bones"` + `"shin_L"` + `"shin_R"` keeps 90/90 shins glued during torso hinges, and releasing `"sit_bones"` while keeping `"shin_L"` + `"shin_R"` raises the pelvis into kneeling). Transitions between different pins on the same side (e.g., `shin -> heel`) sweep smoothly above the floor.
  - For kneeling and hands-and-knees clips, pin the shins and set `ankle_dorsiflexion_*` to `-46`, `ankle_inversion_*` to `-6`, `midfoot_arch_flexion_*` to `18` and `forefoot_dorsiflexion_*` to `5` at every key. The solver rests the knee, shin and toes on the floor, and the foot lies on its top. A less pointed ankle or a straight midfoot leaves a gap under the foot. See [kneeling feet](motion-audit/kneeling-feet.md).
  - For half kneeling, pin one shin and the opposite foot. The solver rests the knee, shin and toes on the floor and lowers the pelvis to match. To kneel on a pad instead, place a `box` named `knee_pad` under the knee, as in [Half-Kneeling Paddle Stretch](../motions/half-kneeling-dowel-paddle.json). Its height should match the 18.85 mm clearance the solver keeps there.
  - In **Studio** mode, use the **Floor Pins (Keyframe)** chips (and **Apply to All**) under *Pelvis & Stance / Ground*, plus the **Pelvic Tuck Post – Ant (Isolated)** slider to rotate `pelvis_anterior_tilt` while counter-rotating lumbar flexion and unpinned hip flexion automatically.
- **Self-to-Self Relational Pins (`self_pins`) for body contacts & grabs**:
  - Add optional `"self_pins"` at the top level or per keyframe (`[{ "effector": ..., "target": ..., "mode": "grab"|"palm"|"touch", "offset_m": [dx, dy, dz], "weight": 0..1 }]`) so an upper-limb effector (`"hand_L"`, `"hand_R"`, `"elbow_L"`, `"elbow_R"`) stays anchored to an anatomical body landmark (see `schemas/motion-schema.json` `$defs.selfPin` for all 18 valid targets spanning chest/occiput, hips/thighs/knees/shins/ankles/feet, and forearms/hands).
  - `"palm"` holds the hand flat against the target's fixed outward plane. The hip flares below the pelvis, so a `hip_*` palm pin can bury the fingers. Use `"touch"` there and set the hand's angle with the arm and wrist DOFs, as in [Kickstand Hip Hinges](../motions/kickstand-hip-hinge.json). Check the skin between keys too.
  - Avoid duplicate effectors, same-arm closed loops (e.g., `hand_L`/`elbow_L` targeting `hand_L`/`forearm_L`), and pinning the same `hand_L`/`hand_R` in both `floor_pins` and `self_pins` on the same keyframe (use `hand_L` -> `hand_R` for mutual hand clasps). Pinning each hand to the other in `"touch"` mode holds them `offset_m` apart instead, and each hand moves half way. Setting `"self_pins": []` on a keyframe clears inherited top-level `self_pins` for that frame.
  - In **Studio** mode, configure effectors under the **Self Pins (Keyframe)** block (including **Apply to All** and **L/R Symmetry** mirroring) and monitor residual contact error via the **Self Pin** diagnostics pill.
- **Side-lying setup**: start from [Side-Lying Hip Internal Rotation](../motions/side-lying-hip-internal-rotation.json), so the figure looks like a person a coach has just positioned. See the [setup and measurements](motion-audit/side-lying-floor.md).
  - Rest the head on two stacked yoga blocks with the neck near neutral. Copy `head_block_1` and `head_block_2`. Do not list them in `equipment`, since a pillow or folded towel does the same job. Nothing requires a drawn support to be listed, and `equipment` alone drives the badges, the equipment filters and **No equipment**. List `yoga_block` only when the exercise itself uses one.
  - Keep the lumbar and thoracic side bend at 0. The whole body slopes about 5.5° from the shoulder to the hip. Do not bend the trunk to press the lower hip down. Within about 10 mm of the floor is fine.
  - Bend the bottom arm on the floor in front of the chest, never overhead or under the head. Put the top hand on the top hip, not across the face. An arm that does the exercise keeps its own path.
  - Stack the knees, and keep a block between them level.
  - Check the hip and shoulder separately. A grounded arm or foot can hide a floating hip. Prefer shallow skin contact over an unnatural arm, neck or trunk.
- **Face-down setup**: start from [Prone Y Raise](../motions/prone-y-raise.json). See the [setup and measurements](motion-audit/face-down-setup/README.md).
  - Rest the forehead on a folded towel with the neck near neutral. Copy `head_towel`, whose `"look": "towel"` draws the block as cloth, mention the towel in `setup` and leave it out of `equipment`, as for the side-lying head support.
  - Copy the trunk and leg angles. A `pelvis_anterior_tilt` of exactly 90 rests the body on the chest or nose and floats the hips. Keep the hips, thighs and tops of the feet down.
  - The chest tips up 2°. Take 2° off `shoulder_flexion_*` to keep an arm at the same angle to the floor, then check the hands against the floor and any blocks.
  - Measure the hips, thighs, feet and head separately. One low point can hide the rest.
- **Apparatus & Surface Pins (`apparatus` + `surface_pins`) for benches, bars, walls, wedges, blocks & poles**:
  - Add top-level `"apparatus"` entries in **Blender Canonical Space** (`+X` left, `-Y` anterior, `+Z` up): `{ "id": ..., "kind": "bench"|"box"|"wall"|"bar"|"slant_board"|"yoga_block"|"pole"|"stability_ball"|"balance_dome"|"balance_platform"|"foam_roller", "position_m": [x, y, z], "size_m": [w, d, h], "yaw_deg": -180..180, "slope_deg": 5..85 }` (`"slope_deg"` is for `"slant_board"`, and `"id"` matches `^[a-z0-9_-]+$` excluding reserved `"floor"`). Use `"pole"` for vertical floor-planted dowels or trekking poles (`contact: "grip"` for lateral grip or `"palm"` with top `offset_m` for stacked palms on top).
  - A **rack** is eight plain parts: boxes `rack_upright_1` to `rack_upright_4`, bars `rack_safety_left` and `rack_safety_right` with `"yaw_deg": 90`, and boxes `rack_hook_left` and `rack_hook_right`. The viewer draws them as one rack with one Props control. Copy them from [`barbell-back-squat`](../motions/barbell-back-squat.json), put the top of the safeties about 25 mm under the lowest bar, and run `node --test scripts/audit/rack.test.mjs`.
  - A **power tower** is fourteen plain parts on two sides of a pair of uprights. Side 1 holds the bar `pullup_bar`, the short bars `tower_neutral_left` and `tower_neutral_right` beside it, and the bars `tower_pushup_left` and `tower_pushup_right` at the floor. Side 2 holds the box `tower_back_pad`, the boxes `tower_arm_pad_left` and `tower_arm_pad_right`, the poles `tower_grip_left` and `tower_grip_right` at their front ends, and the bars `tower_dip_left` and `tower_dip_right` beyond them. The boxes `tower_skid_left` and `tower_skid_right` carry it. With all fourteen present the viewer draws one frame with one Props control, and older viewers draw the plain bars, boxes and poles. Copy the fourteen from [`parallel-bar-dip`](../motions/parallel-bar-dip.json) and keep their spacing, which is sized to this figure. The frame follows `tower_skid_left`. To turn the tower, add the same angle to every part's `yaw_deg` except `pullup_bar`, whose angle only sets the grip, and turn the positions about one point. Left and right are the tower's own sides. On side 1 the figure faces the uprights, so the Back view shows the whole back. A clip that lifts straight legs to the front turns its back to the uprights, as [`hanging-straight-leg-raise`](../motions/hanging-straight-leg-raise.json) does. List `pullup_bar` in `equipment` when the clip hangs from the top bar or the neutral handles, and `power_tower` when it uses the other handles or the pads. Add the clip to [`scripts/audit/tower.test.mjs`](../scripts/audit/tower.test.mjs) and run `node --test scripts/audit/tower.test.mjs`.
  - A `hand_*` pin with `"contact": "palm"` on a `bar` is a **support grip** for dip and push-up handles. The hand presses down with the wrist stacked over the bar and the fingers wrap over the bar's local `-Y` side, so turn the bar to turn the grip: `"yaw_deg": 90` on a left handle and `-90` on a right one put the thumbs inside. A `"grip"` pin hangs from the bar with the wrist on its local `+Y` side, so `"yaw_deg": 180` on the top bar gives the underhand grip in [`chin-up`](../motions/chin-up.json), and `-90` on a left handle with `90` on a right one turns the palms to face each other in [`neutral-grip-pull-up`](../motions/neutral-grip-pull-up.json). A `"grip"` pin on a `pole` closes a fist around an upright grip with the palm facing in, as in [`supported-knee-raise`](../motions/supported-knee-raise.json). Copy the pin offsets and finger angles from one of those clips or from [`pull-up`](../motions/pull-up.json), which close the hand around a 26 to 30 mm bar. Keep at least 17° of elbow bend at the straightest point of the rep. With a straighter arm the solver picks the elbow direction differently and the hand can turn for one frame.
  - A **hinged bench** is a level `bench` called `seat` and a `slant_board` called `backrest` of the same width that starts at the seat's rear edge and top. The viewer draws them as one bench with a hinge and a strut. Set the back with `"slope_deg"`: 20 to 45 for an incline, 75 to 85 for an upright back. Copy the parts from [`incline-dumbbell-bench-press`](../motions/incline-dumbbell-bench-press.json) or [`seated-dumbbell-shoulder-press`](../motions/seated-dumbbell-shoulder-press.json). Viewers up to 0.9.0 reject a whole manifest that holds a slope above 45, so [release the package first](publishing.md#which-release-a-change-needs).
  - A **wall cable unit** is a `wall`, a `pole` standing 0.15 to 0.3 m in front of it on the same floor, a `resistance_band` on `hand_L` or `hand_R`, and `"cable"` in `equipment`. The top of the pole is the pulley, so its height sets the line of pull. The viewer draws a rail on the wall with a carriage locked at that height, and a handle and line that follow the hand. Nothing on the wall moves during a rep except the pulley housing, which turns to face the hand. Copy the parts and the finger angles from [`half-kneeling-anti-rotation-cable-row`](../motions/half-kneeling-anti-rotation-cable-row.json), so the fist closes around the 27 mm grip. Older viewers draw the wall, the pole and a band. Run `node --test scripts/audit/cable-unit.test.mjs`.
  - A **band tied to a wall** and held in one hand is a `wall`, a short `pole` raised off the floor by its `position_m` height so that its side touches the face of the wall, and a `resistance_band` on `hand_L` or `hand_R`. Leave `"cable"` out of `equipment`. The band runs from the hand to the top of the pole, so that height is the anchor. Fit the arm so the hand travels along the line to the anchor. Copy the parts from [`split-stance-band-row`](../motions/split-stance-band-row.json) and run `node --test scripts/audit/split-stance-band-row.test.mjs`.
  - Add top-level or per-keyframe `"surface_pins"` entries: `{ "effector": ..., "surface": <apparatus id>, "contact": "sole"|"instep"|"heel"|"shin"|"palm"|"grip"|"elbow"|"sit", "offset_m": [dx, dy, dz], "weight": 0..1 }` for `"sit_bones"`, `"foot_L/R"`, `"heel_L/R"`, `"shin_L/R"`, `"hand_L/R"`, and `"elbow_L/R"`. Setting `"surface_pins": []` on a keyframe clears inherited top-level surface pins for that frame.
  - Omit `"offset_m"` for FK auto-projection / `wall` plane-glide sliding (allowing `hand_*` + `elbow_*` to slide smoothly along a wall); specify `"offset_m"` (even `[0, 0, 0]`) to point-lock the effector to a fixed local apparatus coordinate (e.g., pull-up bar grip width or rear bench station).
  - A pin starts pulling as soon as the move toward it begins. If the hand cannot reach yet, the arm locks straight and the elbow snaps when it can. Author the arm angles to arrive at the surface, then start the pin one key later, as in [Pike Fold](../motions/double-yoga-block-pike-fold.json).
  - Keep at most one leg pin (`foot_*`/`heel_*`/`shin_*`) per side across `floor_pins` and `surface_pins`, and avoid combining an arm `surface_pin` (`hand_*`/`elbow_*`) with a `floor_pin` (`hand_*`) or `self_pin` on the same side (simultaneous `hand_*` + `elbow_*` `surface_pins` on the same arm are valid).
  - In **Studio** mode, create/rename/resize/reposition equipment live under **Apparatus (Motion)** and attach limbs under **Surface Pins (Keyframe)** (with **Custom Offset (m)**, **Apply to All**, and **L/R Symmetry**), checking alignment via the **Surface Pin** diagnostics pill.
- **Built-in Accessories (`accessories`)**:
  - Add top-level `"accessories"` entries (`{ "kind": ..., "attach": ... }`) for procedural props that track the animated figure live without needing separate Blender geometry:
    - `"dumbbell"` (`"hand_L"`, `"hand_R"`, `"both_hands"` for single or double hex dumbbells)
      - For a closed grip on the 31 mm handle, pair the `dumbbell-grip` tag with the hand DOFs in the [suitcase march](../motions/dumbbell-suitcase-march.json) or [farmer side steps](../motions/banded-farmer-side-steps.json). Repeat the grip on every key. The tag shifts the handle 7 mm along the palm normal and 6 mm toward the fingers for every attached dumbbell. It does not curl the fingers. Check the thumb and little finger against both collars through the turn.
      - For one dumbbell shared by both hands, add `"hold": "ends"` to a `"both_hands"` entry: `{ "kind": "dumbbell", "attach": "both_hands", "hold": "ends" }`. The viewer draws a single dumbbell midway between the palms, along the line joining them, so it goes wherever the hands go and stays level while they do. It is 268 mm long between the outer faces of its heads and each head is 124 mm across. Face the palms toward each other that far apart, lay each one on the outer face of a head and wrap the fingers round the rim. The thumb is too short to reach the rim, so it rests on the face. Copy the arm and hand DOFs from [Alternating Loaded Hip Hinges](../motions/alternating-loaded-hip-hinges.json), which holds the dumbbell across the chest with the elbows down by the ribs, and repeat them on every key. Leave out the `dumbbell-grip` tag, which is for a hand round the handle. If the arms move during the clip, lock the spacing with two `touch` self pins as for a ball between the hands. Viewers up to 0.9.0 accept the entry and draw a dumbbell in each hand, so [release the package first](publishing.md#which-release-a-change-needs). In Studio choose **Both Hands (One, by the Ends)** beside the dumbbell. Run `node --test scripts/audit/dumbbell-end-hold.test.mjs` and see the [stills and measurements](motion-audit/dumbbell-end-hold/README.md).
    - `"kettlebell"` (`"hand_L"`, `"hand_R"`, `"both_hands"`)
      - For a continuous one-hand lockout, add the `kettlebell-overhead` tag. The handle opening is 44 mm longer so the hand can pass through it. The handle sits diagonally in the palm and the bell rests behind the wrist. The [get-up to elbow](../motions/kettlebell-get-up-to-elbow.json) uses 70° grip, 25° forearm pronation and 2° wrist flexion. Check the forearm from both sides if you change the grip.
      - For a [one-arm swing](../motions/one-arm-kettlebell-swing.json), tag the motion `swing` to keep the bell following the forearm through the float. Check that the handle and iron both pass between the legs. These tags select the grip for the whole clip. A change of grip within a lift would need a separate transition. Two-hand attachments ignore both tags.
    - `"yoga_block"` (`"hand_L"`, `"hand_R"`, `"both_hands"`, `"between_hands"`, `"between_knees"`) — for weight-bearing palm/foot support on blocks, author `"apparatus"` with `"kind": "yoga_block"` + `"surface_pins"`
    - `"indian_club"` (`"hand_L"`, `"hand_R"`, `"both_hands"` for single or double weighted clubs)
    - `"stability_ball"` (`"between_hands"` or `"between_knees"`) follows the midpoint of both grips or knees. Use a fixed `stability_ball` apparatus when one limb leaves the ball. Position its base at `position_m` and give the diameter on each axis of `size_m`. A fixed ball stays where it is put unless it has [`travel`](#traveling-stability-ball). In the [wall ball squat](../motions/stability-ball-hover-squat.json) it rolls down the wall as the hips lower. Between the hands, the ball is drawn to fit the gap, so **a changing hand spacing changes its size**. Lock the spacing with two `touch` self pins, `hand_L` to `hand_R` and `hand_R` to `hand_L`, with mirrored offsets. One pin alone also holds the size, but lets the ball drift sideways between keys. Cupped hands touch it with the fingertips and thumb. For open hands laid flat on it, as in the [scapular circle](../motions/standing-ball-scapular-cars.json), add the `flat-palms` tag to bring the ball up to the palms. For a squeeze between the knees, as in [seated adduction](../motions/seated-ball-adduction.json), the `soft-ball` tag makes the ball bulge as it narrows. It assumes a ball 414 mm across at rest.
    - `"slider"` (`"foot_L"`, `"foot_R"` or `"both_feet"`) tracks each forefoot along the floor. Use `"heel_L"`, `"heel_R"` or `"both_heels"` to center the discs under the heel pads instead. Author the slide explicitly. In the [eccentric curl](../motions/eccentric-slider-hamstring-curl.json) the heels stay 12 mm above the floor (disc thickness) while the knees open, then the hips lower before the heels slide back. A fixed heel pin would prevent travel.
    - `"resistance_band"` spans `"between_hands"`, `"between_toes"`, or a toe and the same-side hand (`"toe_R"` or `"toe_L"`). A single hand attachment (`"hand_L"` or `"hand_R"`) runs to the top of the first pole apparatus.
    - `"resistance_band"` with `"ankle_to_pole_R"` or `"ankle_to_pole_L"` requires a pole. The cuff follows the shin about 80 mm above the ankle. Place the first pole low beyond the foot, slightly outside the heel so the band clears it. The arrow points from the cuff toward the tie.
    - `"resistance_band"` with `"ankle_glide_to_pole_R"` or `"ankle_glide_to_pole_L"` wraps low across the front of a flat, planted ankle. Both tails run past the heel to the first pole behind the foot. The loop follows the foot as the shin advances.
    - `"ankle_weight"` attaches to `"ankle_R"` or `"ankle_L"`. Add one entry per ankle. The padded sleeve follows the shin while its arrow points down in world space.
    - The following `"resistance_band"` attachments follow the foot or leg. Each forefoot loop wraps the ball of the foot and moves independently of the toes.
      - `"forefoot_to_pole_R"` or `"forefoot_to_pole_L"` connects the outside of the loop to the first pole. Place the pole low, behind and slightly outside the working foot for [seated knee extension](../motions/banded-seated-knee-extension.json).
      - Add `forefoot-resistance` to show the pull along the tail and fit the loop to the relaxed forefoot. For [resisted inversion](../motions/seated-banded-ankle-inversion.json), put the tie outside the foot at loop height. For [resisted dorsiflexion](../motions/seated-banded-ankle-dorsiflexion.json), also tag `dorsiflexion` to move the exit to the sole and place the tie low beyond the foot. Both use one straight tail and keep the heel down. Use `right-foot-detail` with `front` first for inversion or `side_right` first for dorsiflexion to frame the foot and tie. The [planted ankle rock](../motions/banded-ankle-dorsiflexion-mobilization.json) uses a separate rear glide loop.
      - `"forefoot_to_hands_R"` or `"forefoot_to_hands_L"` runs one tail from each edge of the loop to the corresponding hand. In [plantarflexion](../motions/banded-ankle-plantarflexion.json) support the calf and keep both hands steady as the foot presses away.
      - `"between_forefeet"` joins the inner edges of two loops. Lift the forefeet clear of the floor and keep the heels down for [bilateral eversion](../motions/seated-banded-ankle-eversion.json). The calf highlights cover a broad region because the rig has no separate fibularis zones.
      - `"behind_shins"` wraps behind each shin 80 mm below the knee. For a [Spanish squat](../motions/spanish-squat.json) place the first pole in front at strap height and keep the shins upright.
      - `"proximal_thigh_to_pole_L"` or `"proximal_thigh_to_pole_R"` wraps one thigh 135 mm along the femur on this rig. The band exits toward the first pole. Its arrow shows the direction of pull even during a pause. For lateral distraction, place the pole outside the working leg at cuff height. Shift away to take up slack and back toward the pole to release. See the [quadruped rock-back](../motions/quadruped-rock-back-lateral-hip-distraction.json) and [half-kneeling rock](../motions/half-kneeling-lateral-hip-distraction.json). A pinned foot keeps its knee in line with the foot. To move the knee sideways over a planted foot, as in the [kneeling lunge](../motions/lunge-lateral-hip-distraction.json), leave that foot unpinned, fit the hip, knee and ankle angles at each key so it stays put, and check it between keys. See the [sources and measurements](motion-audit/wall-ball-distraction/README.md).
    - The ankle, forefoot, shin and thigh routes to a pole require a `"pole"` apparatus. The tie is 24 mm below its top. In Studio, use ↔ beside a sided attachment to switch sides for the entire motion. Move a lateral anchor separately. Flip Pose affects the selected keyframe only.
    - With the `lateral-hip-distraction` tag and a proximal cuff, recommend `three_quarter` first for the full setup. Put `front` or `back` second for the cuff and anchor. The back detail includes the working foot. Add `internal-rotation` for a rear three-quarter view when comparing a [held foot position](../motions/quadruped-internal-rotation-bias-lateral-hip-distraction.json) with an [active turn](../motions/kneeling-active-rotation-lateral-hip-distraction.json).
    - Accessories show contact and pull direction. They apply no forces or constraints. Scrub the full repetition from the side and an oblique angle. Check for clear band paths, increasing span during resisted movement, and continuous heel contact with the slider tops.
    - `"thigh_band"` (`"thighs"` — dynamic fabric loop stretched around the distal thighs)
    - `"dowel"` (`"both_hands"`, `"hand_L"`, `"hand_R"`)
    - `"sled"` (`"pelvis"`) tows a load from a waist belt on a [straight forward pass](#forward-sled-drag).
    - `"cane"` (`"hand_R"` or `"hand_L"`) is one rigid piece planted from a [timed tip track](#cane-with-a-planted-tip).
    - `"sandbag"` (`"hip_L"`, `"hip_R"`, `"pelvis"` — draped across the hip crease or anterior pelvis)
  - Fixed `balance_dome` supports have the curved side up. Use `balance_platform` for the flat side up. The optional `tilting-platform` tag rolls the platform with the hands. Author contact with the actual rounded surface in mind. The surface solver uses a planar approximation.
  - For `standing-hallux-press`, the `side_right` preset shows the inside of the right foot, `front` frames both feet and `three_quarter` shows the full stance. Use a fixed `yoga_block` named `toe_support` under the pad. The arrow moves down during the first phase with `foot_intrinsics_R` as primary, stays down during the hold and recedes when the muscle becomes secondary. Keep the toe and arch still.
  - For TRX, use `rear-anchor` to put the beam behind the figure, `head-height-anchor` to lower it from 2.40 m to 1.75 m and `right-strap-only` to hide the left strap and handle. Use `padded-bar` to add a sleeve to a dowel. With `foot-detail` the first recommended angle frames the feet and the other angles show the whole figure. For seated right tibial rotation, `right-knee-detail` places an orange marker near the tibial tuberosity and frames the knee in the front view. Use a three-quarter or side view for the full setup.
  - Use `right-hand-detail` or `right-foot-detail` to frame the moving right hand or foot across the full clip, including raised positions. The first recommended angle shows the close-up. Include a second angle for the full setup.
  - In **Studio** mode, configure accessories under **Accessories (Motion)** inside *Pelvis & Stance / Ground* and toggle scene props with the topbar **Props** button (`P`).
- **Library taxonomy & optional props**:
  - Tag each motion with `"category"` (`strength`, `cars`, `pails_rails`, `mobility`, `locomotion`, `articulation`), `"equipment"` (`bodyweight`, `barbell`, `trx`, `floor`, etc.), `"focus"` (`hip`, `shoulder`, `thoracic_spine`, `knee`, `ankle_foot`, `hand_wrist`, `core`, `posterior_chain`, `upper_push`, `upper_pull`, `full_body`), `"difficulty"` (`foundational`, `intermediate`, `advanced`), `"tags"`, and optional `"prop"` (`"none"`, `"barbell"`, `"trx"`, `"landmine"`).
  - The `prototype` tag keeps a clip out of the library, search and Related links while its file and its link (`?motion=<id>`) keep working. Use it for a clip awaiting review or one shelved for rework. A tagged clip has no entry in the [catalog](../viewer/src/catalog.ts) or [relationships](../viewer/src/relationships.ts), and a listed clip has both.
- **Loop cleanly**: when `"loop": true`, set the final keyframe's `dofs` identical to `t = 0` so playback has no jump. Repeat the first keyframe's label and cue there too (see [Cue timing](#cue-timing)).
- **Name a joint at every key or at none.** The solver fills in the shoulder blade, collarbone and shin turn that go with a raised arm or bent knee, until a neighbouring key names that joint. Naming it at only some keys makes it jump for one frame, often where the loop restarts.
- **Match speeds where two moves meet.** `ease_in` arrives at its average speed and `ease_out` leaves at twice its own, so the pair can jolt. Add a waypoint or two to spread the change. See [speed changes](motion-audit/speed-changes.md).
- **Muscle highlights**: list `primary` (high intensity) and `secondary` (moderate intensity) muscle-zone IDs on the movement (`muscles`) and per keyframe (`active_muscles`) so the viewer highlights prime movers dynamically.

## Torso surface motion

Search **Torso surface motion** in Articulation. In [Abdominal Excursion](../motions/abdominal-excursion.json), **Right Side** shows the front outline moving forward and back. In [Lateral Rib Expansion](../motions/lateral-rib-expansion.json), **Front** shows both sides widening and returning. The `torso-detail` tag keeps the first recommended view close. Choose **3/4 View** for the full stance.

In Studio, open **Spine & Neck** or filter joints by **torso**. The two sliders change the surface independently from 0 to 1. A value of 1 gives the [R5 illustration](research/r5-breathing-and-gaze.md#breathing-changes) its full excursion of 10 mm forward at the abdomen or 8 mm outward on each side at the lower ribs. These distances are for visibility. Both examples keep posture fixed and leave muscle highlights empty.

```json
{ "t": 2, "dofs": { "shoulder_flexion_L": 90, "shoulder_flexion_R": 90 }, "shape_weights": { "abdominal_excursion": 1 } }
```

Use `lateral_rib_expansion` for the second slider. Each weight follows the destination key's easing. Repeat the value at both ends of a pause. Clear the slider to return to zero. Rebuild the base rig before baking a clip with these controls. The base carries both shapes, and each GLB clip keeps only the shapes used in that motion, alongside all eight automatic joint correctives.

## Gaze targets

Search **Gaze** in Articulation. Start with [Follow a Moving Target](../motions/follow-a-moving-target.json). The head stays still as the dot travels 70 mm to the figure’s left and returns. In [Keep Looking at a Fixed Target](../motions/keep-looking-at-a-fixed-target.json), the head turns 12° left and back while both eyes stay on the same point. Use **Front** to compare the pupils with their outlines and **3/4 View** to see the dot in front of the face. From the front it projects onto the chest.

In Studio, filter joints by **gaze** or open **Spine & Neck**. Enable **Gaze target (world)** for a fixed dot 350 mm in front of the standing figure’s eyes. The motion’s top-level track uses seconds and Blender world metres (+X left, −Y forward, +Z up).

```json
"gaze_target": [{ "t": 0, "position_m": [0, -0.4898, 1.6416] }]
```

To move the dot, scrub to a new time, select **+ Key at playhead** and edit X, Y or Z. Start at zero and keep times increasing within `duration_s`. Each destination key sets the easing (`smooth` by default, `linear`, `ease_in` or `ease_out`). Repeat a position across a pause. The last point holds through the end. **Loop End = Start** also returns a moving target to its first position.

Both playback modes sample the target at the current playhead and aim each eye from its own position. Keep the dot in front of the face and check both close views after edits. At extreme angles the illustrated pupils stop inside the outlines. Omitting `gaze_target` hides the eyes and dot. The viewer reads them from the draft or manifest. A standalone GLB contains only the figure, so the tracking clip appears still and the second clip shows only the head turn.

## Checking floor support

A grounded toe can hide a floating seat. In [Floor Get-Up Practice](../motions/floor-get-up.json), the pelvis path is explicit. Check the compiled skin against the floor under each support, including the frames between steps. At Sit, the right foot, seat and left palm share support. The free heel leaves the floor before the leg sweeps underneath. The hand lifts after the knee lands.

![Before at left and after at right, showing Roll and Sit from a low side view, then Sweep and Sit through from an oblique view](floor-get-up.jpg)

The rows show Roll at 1.4 seconds, Sit at 2.6, Sweep at 4.2 and Sit through at 9.7. The [compiled contact test](../viewer/test/floor_get_up.test.mjs) checks the transitions in both directions without relying on shadows.

## Cue timing

A keyframe's `label`, `cue` and `active_muscles` describe the movement that **starts** at that keyframe. The viewer shows them from that keyframe until the next one. Do not describe the pose the keyframe has just reached.

A looping clip's final keyframe at `duration_s` gets no display time, so it must not hold text that appears nowhere else. Repeat the first keyframe's text there. With `"loop": false` the final text stays on screen when the clip ends, so it can describe the finish.

Take a curl with the arms down at 0 s, bent at 1.4 s, still bent at 2 s and down again at 3.8 s.

| Keyframe | Before: names the pose reached | What the viewer shows it over | After: names what starts here |
| --- | --- | --- | --- |
| 0 s | Setup | The arms bending | Curl: "Bend both elbows." |
| 1.4 s | Curl | The arms staying still | Hold: "Pause." |
| 2 s | Hold | The arms lowering | Lower: "Lower the weights slowly." |
| 3.8 s | Reset | Nothing, the loop has restarted | Curl: "Bend both elbows." |

To show setup text on a clip, keep the pose still from the setup keyframe to the next one, or put the setup in [`teaching`](#teaching-fields). Consecutive keyframes with the same label and cue read as one step. When a movement lasts under half a second, give it and its neighbor one cue that covers both, such as "Step back, then shift." A pause that short keeps its own label and shares the cue before it, such as "Lower in one piece, then hold."

`make validate` counts four kinds of timing warning. Warnings never fail validation. Run `python3 scripts/validate.py --warnings` to list them. `--stdin` returns them in `warnings`.

| Warning | Meaning |
| --- | --- |
| `moving_hold` | A Hold or Pause label shows while a joint or the heading moves 10° or more |
| `moving_setup` | A setup label shows while a joint or the heading moves 10° or more |
| `lost_final_text` | A loop's final keyframe at `duration_s` has a label or cue that appears nowhere else |
| `long_cue` | The cue needs more than 4 words a second, about 240 words a minute. Neighboring keyframes with the same cue share their time |

The warnings are a screening aid. They read labels and joint angles, so they cannot tell that "Rotate out" shows while the arm rotates in, and they flag some text that is fine. Compare each label with the joint angles on both sides of its interval before changing it. Some motions are late for only part of the clip, so do not shift text in bulk.

## Teaching fields

A motion with a `teaching` object gets a **Learn** button in the viewer. Learn shows the goal and the setup, plays each step once and stops, then shows what to check. Neighboring keyframes with the same label become one step that lists each different cue.

Start with `goal` and `why`. The rest of the text is right or wrong relative to that goal. A movement can be sound and still train something else, so say that in `off_goal` instead of calling it bad form. Keep the main text short and put background in `deeper`. The demo has to show the goal too. In the [Hip-Led Squat](../motions/hip-led-squat.json) the shins stay close to upright, the chest tips forward and the weight stays over the middle of the foot, because the text says so.

Every field here is optional, and older motions stay valid without them. Teaching text is public. Use everyday words, and leave out medical claims and set or rep prescriptions.

A keyframe can name the best camera view for the step that starts there. It takes the same values as `recommended_views`.

```json
{ "t": 0, "label": "Curl", "cue": "Bend both elbows.", "best_view": "side_right", "dofs": {} }
```

A motion can have one top-level `teaching` object. A draft needs only `status` inside it.

```json
"teaching": {
  "status": "draft",
  "goal": "Learn to bend your elbow without help from the rest of your body.",
  "why": "Your arm only does the work if everything else stays still.",
  "setup": "Stand tall with a weight in your right hand and the palm facing in.",
  "watch_for": ["Your elbow stays beside your ribs."],
  "off_goal": "If you swing your hips to lift a heavier weight, you are training a different lift.",
  "mistakes": [{ "mistake": "Your body swings to lift the weight.", "fix": "Use a lighter weight and stand still." }],
  "other_side": "Repeat with the left arm.",
  "next_step": "Use a slightly heavier weight.",
  "deeper": "The muscle on the front of your upper arm also turns your palm up.",
  "support": "Sit on a chair if standing is tiring.",
  "substitutes": ["A full water bottle"]
}
```

| Field | Content |
| --- | --- |
| `status` | `draft` or `reviewed` |
| `reviewed_hash` | Written by the review command. Required when `reviewed`, not allowed on a `draft` |
| `goal` | What the exercise is for, in one sentence |
| `why` | Why it is done this way to reach the goal, in two or three sentences |
| `setup` | How to get into the starting position |
| `watch_for` | List of things a learner can see or feel when the movement serves its goal. Shown as **You're on track when** |
| `off_goal` | A sound way to move that trains something else. Shown as **Different goal** |
| `mistakes` | List of common mistakes, each with its `fix` |
| `other_side` | How to repeat on the other side. Leave it out when the clip already works both sides |
| `next_step` | What to try once the goal is met. Shown as **What's next** |
| `deeper` | Background for learners who want more. Collapsed under **Go deeper** |
| `support` | A way to add support or steady the balance |
| `substitutes` | List of household items that can replace the equipment |

**Agents may only write `"status": "draft"`.** They must not run the review command or write `reviewed_hash`. A person reviews a motion that already has a `teaching` object with:

```bash
python3 scripts/validate.py --mark-reviewed <slug>
```

It prints the text, asks for confirmation, then sets `reviewed` and stores a short hash. The hash covers the `teaching` content, the `description`, and every keyframe's `label` and `cue`. Changing any of these makes validation fail until the motion is reviewed again or set back to `draft` with `reviewed_hash` removed. Poses, times, highlights and `best_view` are not covered. Studio sets the motion back to `draft` when you edit covered text, import a file whose text no longer matches its hash, or duplicate the motion. Published viewers check the format of the hash and rely on `make validate` for the match.

### 30-Second Chair Stand

Search **STEADI** for the [30-Second Chair Stand](../motions/30-second-chair-stand.json). The [CDC procedure](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-30Sec-508.pdf) uses a straight-backed chair without arms and a 17-inch seat. The examiner stands alongside. The participant sits upright in the middle, feet flat and wrists crossed, with each hand on the opposite shoulder. Stop if standing requires arm assistance.

Use **Front** to see the wrists cross and **3/4 View** to see the seat and both people. Keep the [R3 fit](research/r3-assessments.md#30-second-chair-stand) for the `chair_seat` bench. Check both heels and toes, opposite shoulder contacts, seat and backrest between keys as well as at each return. Simply raising the bench in [Bench Sit to Stand](../motions/bench-sit-to-stand.json) puts the figure through the seat.

For this non-looping example, the `examiner` tag adds the standing figure and illustrated stopwatch. The first **Go** key starts timing at 7 s. The first **Stop** key freezes the watch at 37 s during a partial rise. Keep the same label across intermediate poses within each cue. The participant returns to sitting after the cutoff. Both Studio and View use the playhead, so pause, seeking and speed changes affect the illustration. The demo provides no live timing or result. A standalone GLB contains only the participant.

### Timed Up and Go

Search **TUG** for [Timed Up and Go](../motions/timed-up-and-go.json). The [CDC STEADI procedure](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-TUG-508.pdf) starts seated back in a standard armchair with regular footwear. A walking aid is optional. This example shows the unaided walk at the participant’s usual pace, with the examiner alongside.

The sheet leaves the chair reference point open. Here the orange stripe runs across the path **3 m from the front seat edge to the centre of the stripe**. The `armchair` bench draws the seat, back, armrests and line together. Use **Right Side** for the entire trip and **Top** to check foot placements and both left turns. The right shoe reaches the stripe before the first turn. The second turn ends at 360° with both feet back in front of the seat.

Keep the `examiner` and `tug` tags and the first **Go**, **Walk out**, **Sit** and **Stop** keys. Go starts the watch at 5 s, before the rise. Between Walk out and Sit the examiner follows the solved steps in a parallel lane. Match the upright poses at those boundaries. Stop freezes the watch at 20 s, with the participant seated again. These times belong to the illustration. The viewer draws the equipment, footwear, examiner and watch in both modes. The standalone GLB contains the participant animation.

### Four-Stage Balance Test

Search **4-stage balance** or **4SBT** for the [Four-Stage Balance Test](../motions/four-stage-balance-test.json). The [CDC STEADI sheet and footprints](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-4Stage-508.pdf#page=2) show the four stances in order. Eyes stay open, with no assistive device. The participant can move the arms and trunk. Foot movement or a need for support during a hold ends the test.

Use **Front** for the examiner’s demonstration, grasp and release. **Top** looks down across the feet. In this example the left foot stays planted. The right foot steps alongside, places the instep against the left big toe, lines the heel up against the left toes, then lifts. Each stage returns to a wider stance with assistance. Keep the right elbow bent at 86° and shoulder abducted 14° for the fitted grasp. After edits, check both the assisted step and the return between keys using the [R3 surface checks](research/r3-assessments.md#playback-and-measurement).

Keep the `examiner` and `four-stage-balance` tags. Each numbered explanation previews that stage’s **Place** to **Steady** leg motion on the examiner. **Reach** closes the hand before **Place**. **Release** opens it before **Ready, begin**. **Hold** starts the illustrated watch at 14.5, 40.5, 66.5 and 92.5 s. **Stop** freezes it ten seconds later through **Assist**, **Return** and **Let go**. Each new numbered stage resets it. Both modes follow the playhead. The standalone GLB contains only the participant.

### Shoulder and wrist traction

Search **Shoulder distraction** in Mobility to compare three directions. The existing [horizontal distraction](../motions/standing-banded-shoulder-distraction.json) uses a hand grip (`hand_L`). Keep that route for a band held in the palm. For the two setups below, choose a `resistance_band` and tag the motion `shoulder-traction`. Use the first recommended view for the whole setup and the second for the contact.

- [Overhead distraction](../motions/overhead-banded-shoulder-distraction.json) follows the [Rehab Hero setup](https://www.rehabhero.ca/exercise/banded-shoulder-distraction). Use `wrist_to_pole_L` or `wrist_to_pole_R` and include a pole. The cuff sits 29 mm up the forearm from the wrist. Set the first pole high and slightly outside the open hand so the band clears the fingers. The tie sits 24 mm below the cap. Sit the hips back, then shift forward to release. The `wrist-cuff` tag angles the right side view past the head for this left-arm setup.
- [Inferior shoulder self-mobilization](../motions/inferior-shoulder-self-mobilization.json) follows [Physical Therapy First](https://www.youtube.com/watch?v=vKLyZ9CtA_A). Use `foot_over_shoulder_L` or `foot_over_shoulder_R` for an upright, forward-facing seat with flat feet. The suffix selects both the foot and the shoulder. The strap runs under that forefoot, outside the knee and over the shoulder to the opposite hand. Support the working forearm on the side bench as the free hand guides the strap down and back up. The shoulder contour is fitted to this seated posture.

In Studio, ↔ mirrors the attachment for the entire motion. Mirror the poses and reposition the pole or arm support separately. Inspect the whole band from another angle after moving either end.

Search **Wrist traction** for [manual wrist self-distraction](../motions/manual-wrist-self-distraction.json). Following [Peak Physio](https://www.peak-physio.com.au/exercise/wrist-distraction/), the left fingers cup a loose right fist. The pad ends just before the right wrist. The right forearm and wrist stay still while the left hand settles and releases. The `wrist-traction` tag frames both hands in the second view. Its arrow follows the right forearm from the third keyframe until the penultimate keyframe. Preserve that timing when editing the grasp.

The three new holds leave muscle highlights empty. The arrows indicate direction only. The contacts are fitted to the skinned figure, with no force calculation, joint separation or change to bone lengths. The viewer draws the equipment and arrows at runtime. A standalone GLB contains the figure animation.

### Long-axis hip traction

Search **Hip traction** in Mobility. Separate clips keep each setup searchable and let each leg position have its own anchor and camera framing. The first recommended view shows the full setup. The `ankle-detail` tag makes `side_right` frame both lower legs, the cuff and the low anchor or step across the loop.

- In [neutral](../motions/supine-banded-long-axis-hip-distraction.json), slide the body toward the head to lengthen the band, pause, then slide back. For [slight abduction](../motions/supine-hip-distraction-slight-abduction.json), line up the anchor with the angled leg.
- For [internal](../motions/supine-hip-distraction-internal-rotation.json) and [external rotation](../motions/supine-hip-distraction-external-rotation.json), turn the thigh before taking up slack. Keep the knee and toes turning together and return to neutral after releasing the pull.
- In the [bent-knee setup](../motions/supported-supine-hip-distraction.json), pin the opposite foot and open that knee to move the pelvis. In [standing](../motions/supported-standing-hip-traction.json), pin the stance foot to the step and both hands to the supports. Check the hanging foot clears the step edge and floor.
- In [foam roller banded hip traction](../motions/foam-roller-banded-hip-traction.json), the left foot stays planted while the right thigh rests across a `foam_roller` and the heel stays in the air. Place the first pole beyond the right foot. Raise the tie to follow the line of the leg and keep the band clear of the heel.
- In [seated traction with ankle pumps](../motions/seated-long-axis-hip-traction-with-ankle-pumps.json), the pull stays constant while the ankle moves. The cuff sits above the ankle, so the band leaves the foot free. A forefoot loop would resist the foot instead. Support the calf just below the knee on a block, clear of the cuff and heel, and keep the band 3 mm or more outside the heel at full plantarflexion. Highlight only the muscles moving the ankle. See the [side and oblique views at each step](research/seated-hip-traction.jpg).

The roller’s `position_m` marks the center of its footprint. Its local X axis runs along the cylinder. Set `size_m` to length, depth and height, using the same diameter for the last two values. The default is `[0.45, 0.12, 0.12]` in meters. The thigh contact is posed. When changing the roller or the slide distance, check the underside of the thigh through the full loop.

The arrows show direction only. Leave muscle highlights empty for the passive holds. Keep bone lengths and joint spacing unchanged.

The positions follow [Reiman and Matheson, Figure 15](https://pmc.ncbi.nlm.nih.gov/articles/PMC3811738/), the [PhysioPrint band setup](https://www.physioprint.org/en/exercise/supine-hip-self-traction-with-band) and [Physitrack standing setup](https://us.physitrack.com/home-exercise-video/hip-traction-in-standing).

### Traveling foam roller

Search **Calf Foam Roll** in Mobility. In the [planted roll](../motions/calf-foam-roll.json), both palms and the left sole stay on the floor as the hips move 120 mm toward the feet and back. Use **Right Side** to check the lifted heel and reversal, then **3/4 View** to see the stripe turn and the left foot stay planted. The [hip traction setup](../motions/foam-roller-banded-hip-traction.json) omits `travel` and keeps its roller fixed.

Fit each support pattern separately. These three rolls reverse at 1.5 s and return to the opening pose at 3 s.

| Roll | Travel to the turn | What to check when editing |
| --- | ---: | --- |
| [Quadriceps](../motions/quadriceps-foam-roll.json) | +38 mm | Both forearms and the left big toe are posed against the floor. Check them between keys. Use the top view to see where the roller stops on the right thigh. |
| [Gluteal](../motions/gluteal-foam-roll.json) | +42 mm | Keep the right hand and left foot pinned. Check the right hip stays inside the straight barrel and measure sliding along the axle. |
| [Upper back](../motions/upper-back-foam-roll.json) | −58 mm | Keep both feet pinned and the hips raised. Check both sides of the ribcage against the roller and keep the head clear through the turn. |

In Studio, open **Pelvis & Stance / Ground → Apparatus**, choose **Foam Roller** and enable **Roller travel**. Scrub to the turn, choose **+ Key at playhead** and enter signed travel in metres. The calf example adds this array to the roller at `position_m: [-0.214, -0.67, 0]` with default dimensions.

```json
"travel": [
  { "t": 0,   "distance_m": 0 },
  { "t": 1.5, "distance_m": 0.06, "easing": "smooth" },
  { "t": 3,   "distance_m": 0,    "easing": "smooth" }
]
```

- Use at least two keys. Start at zero seconds and increase time up to `duration_s`. The destination key sets the easing (`smooth` by default, `linear`, `ease_in` or `ease_out`). The last value holds until the clip ends. Match the first and last distances for a loop.
- Each distance is relative to the original footprint. Positive travel follows local −Y after yaw. Spin around local +X equals distance divided by radius in radians. Use the same diameter for depth and height.
- Fit the leg to the roller through the full stroke. Both solvers use fixed planes for surface pins, so remove all pins targeting the roller before enabling travel. Check the [full-radius gap and sliding](research/r1-foam-roller.md#repeat-the-comparison) after editing the pose, timing or supports. The viewer reads travel from the manifest. The standalone GLB contains only the figure.

### Traveling stability ball

A fixed `stability_ball` takes the same `travel` keys as a roller. Without `travel` it stays in place, as in the [dead bug](../motions/stability-ball-dead-bug.json).

- **Along the floor.** With no `travel_axis`, or `"forward"`, the ball rolls toward local −Y like the roller.
- **Up a wall.** With `"travel_axis": "up"`, positive travel is up and the ball rolls on a wall on its local +Y side, which is behind the figure at `"yaw_deg": 0`. Put the rear of the ball on the face of the wall.
- The ball turns by distance divided by radius, so it never slips on the surface it rolls on. Its seam rings show the turn. Give it three equal sizes, and remove any surface pins that target it.

A ball between a wall and a back rolls on both, so its centre moves half as far as the back does. In the [wall ball squat](../motions/stability-ball-hover-squat.json) the ball has one travel key for each pose key, each half the hip drop at that key, with `linear` easing to match the pose keys.

```json
{ "kind": "stability_ball", "id": "stability_ball", "position_m": [0, 0.68, 0.625], "size_m": [0.55, 0.55, 0.55],
  "travel_axis": "up",
  "travel": [{ "t": 0, "distance_m": 0 }, { "t": 2, "distance_m": -0.1445, "easing": "linear" }] }
```

In Studio, open **Pelvis & Stance / Ground → Apparatus**, choose **Stability Ball**, enable **Ball travel** and pick **Up a wall behind it**. Nothing moves the figure to the ball. Fit the pose to the ball at every key, then run `node --test scripts/audit/balls-domes-straps.test.mjs`, which checks the back, the wall and the half-as-far rule between keys too. See the [before and after](motion-audit/wall-ball-distraction/README.md#the-ball-rolls).

Viewers up to 0.9.0 reject a whole manifest that holds a ball with `travel`, so [release the package first](publishing.md#which-release-a-change-needs). An accessory ball between the hands or knees follows the body and takes no `travel`.

### Forward sled drag

Search **Sled pull** or open [Forward Sled Drag](../motions/forward-sled-drag.json). In Studio choose **Sled with Waist Belt** under **Accessories**. Use **Right Side** for the five steps and stop, then **3/4 View** to see the rear hitch. At 4.68 s both feet stay planted as the hips ease back and the line sags.

For a straight pass along Blender −Y, add `"accessories": [{ "kind": "sled", "attach": "pelvis" }]` and set `"loop": false`. Keep the pelvis near X = 0. The [R6 hitch](research/r6-equipment.md#forward-sled-drag) sits 102 mm behind and 60 mm above the pelvis. The two-metre line runs to the eye at X = 0 and Z = 100 mm. Allow another 600 mm behind the eye for the runners. This example moves the [farmer’s walk](../motions/farmers-walk.json) route 400 mm forward to keep the rear corners on the floor.

The viewer computes the furthest pull from the solved poses in Studio or the baked clip in View. The sled slides without rolling and stays parked when the belt moves back. Edit the walk to change its travel. Check both ends of the line and the runner corners after edits. The standalone GLB contains only the figure. The viewer draws the equipment from the manifest.

### Cane with a planted tip

Search **Cane** or **Walking stick** for [Cane-Assisted Walking](../motions/cane-assisted-walking.json), or open it with `?motion=cane-assisted-walking`. It stayed out of the library behind the `prototype` tag until the gait and timing below had been watched and approved. It shows one sequence and gives no advice on fitting or using a cane.

![Two gait cycles from the right side and the front, labeled with each phase](cane-assisted-walking.jpg)

Add `"accessories": [{ "kind": "cane", "attach": "hand_R", "tip_track": [...] }]`. Each key gives the lowest point of the rounded tip in Blender world metres, with the same timing and easing rules as a [gaze target](#gaze-targets).

```json
"tip_track": [
  { "t": 0, "position_m": [-0.3, 0.5, 0] },
  { "t": 1, "position_m": [-0.3, 0.5, 0] },
  { "t": 1.4, "position_m": [-0.3, 0.35, 0.035], "easing": "linear" },
  { "t": 1.8, "position_m": [-0.3, 0.2, 0], "easing": "linear" }
]
```

- Repeat a position to plant the tip. The last position holds to the end of the clip. Height is clearance above the floor.
- The cane never stretches and never follows the hand. The viewer stands it on the tip and points it at the grip, so an arm that misses shows a gap at the handle. No solver moves the arm to the cane. Fit shoulder, elbow, forearm and wrist keys until the grip stays 865.5 mm from the center of the cap, which is 18 mm above the contact point.
- Reuse the hand keys in the example. They close around the 28 mm handle with the palm on top. The hand sits 78 mm behind the shaft.
- Pin a foot only while its sole is flat. Key the heel strike and the toe-off in the joints, one key per frame, with the skin that touches the floor held still. The solver sets the hips from the flat ankle, so pinning or releasing a tilted foot makes them dip and pulls the hand off the handle.
- Land the tip with the left heel, level with the foot, and lift it with the left toes.
- In Studio, add a **Cane** under **Accessories** to stand one beside the foot, and use ↔ to mirror the hand and the track. Edit tip keys in the motion file.

![The tip before landing, at plant, at mid-support, at the end of support and after lifting, from a fixed camera](cane-tip.jpg)

A stride takes 1.6 s, or 75 steps a minute, at 0.41 m/s. That is slower than ordinary walking, and every labeled phase still lasts at least a quarter of a second. Each foot lands on the heel, comes flat within 0.14 s and leaves from the toes.

![One stride from the right side, before above and after below, at the same points of the gait cycle](cane-gait-side.jpg)

![The same stride from the front](cane-gait-front.jpg)

![The left foot from heel strike to flat, then from heel rise to lifting off the toes](cane-foot-roll.jpg)

Measured at every key and half frame. Where the live solver and the compiled clip differ, both are given as Studio / compiled. Sway is the largest distance of the hips from the line of travel.

| | Before | After |
| --- | ---: | ---: |
| Stride time | 2.0 s | 1.6 s |
| Stride length | 620 mm | 660 mm |
| Hip sway, steady steps | 54 mm | 26 mm |
| Hip sway, first step | 65 mm | 26 mm |
| Hand outside its shoulder, peak | 191 mm | 131 mm |
| Tip ahead of the left ankle, planted | 120 mm | 30 mm |
| Foot angle at heel strike | 0° | 16° toes up (14° first step) |
| Heel rise at toe-off | 0° | 34° (25° first and last step) |
| Grip error | 1.01 / 0.39 mm | 0.34 / 0.21 mm |
| Planted tip drift and change in cane length | 0 | 0 |
| Tip clearance in swing, peak | 35 mm | 35 mm |
| Planted sole drift, either foot | 0.23 / 0.25 mm | 0.12 / 0.13 mm |
| Contact creep through a whole heel or toe roll | no roll | 0.41 / 1.06 mm |
| Smallest gap, left to right lower leg | 21.6 mm | 13.1 mm |
| Smallest gap, cane to either leg | 123 mm | 109 mm |
| Largest shaft tilt in a plant | 8.4° | 12.7° |

The feet stand 44 mm closer together than before, which allows the smaller sway and narrows the gap between the legs. The closing left step only comes level with the right foot, so it lands flatter, at about 7°.

The [contact test](../scripts/audit/cane.test.mjs) checks the grip, tip, soles, heel strike, toe-off, sway and leg clearance in Studio and the baked clip.

### Seated knee traction and ankle mobilization

- [Seated knee traction](../motions/seated-knee-traction.json) uses the same right ankle weight as standing hip traction. The high bench supports the thigh just short of the knee. The left foot rests on a step. The right lower leg settles vertically with the foot clear of both the step and floor. The arrow points down even as the shin moves. See the [seated demonstration](https://library.theprehabguys.com/knee-surgery-prehab-exercises/).
- In the [floor rock](../motions/banded-ankle-dorsiflexion-mobilization.json) and [step rock](../motions/elevated-foot-banded-ankle-rock.json), the band draws the ankle backward as the knee moves forward. Pin the lead foot to the floor or the step. The heel stays down through the return. The step version needs room behind the heel for both tails to clear the rear edge. See [half kneeling](https://www.physioprint.org/en/exercise/banded-ankle-mobilization-in-half-kneeling) and [elevated dorsiflexion](https://www.rehabhero.ca/exercise/elevated-banded-ankle-dorsiflexion).

With `ankle-detail`, use `three_quarter` for the whole setup and `side_right` for a closer view of the contacts and pull. The second view also includes the relevant low supports. In Studio, switching the band side leaves the anchor, support and poses in place. Reposition them separately and check the path in both views.

### Directional hip mobilizations

Search **Directional hip mobilization** in Mobility. Each title names the movement and the intended pull separately. The arrow runs from the upper thigh cuff to the first pole. Use a secure anchor and place the cuff below the hip crease. Keep the movement comfortable and stop for pinching or worsening symptoms.

| Movement | Intended pull | What to check |
| --- | --- | --- |
| [Supine knee to chest](../motions/supine-knee-to-chest-inferior-pull.json) | Inferior, toward the feet | Anchor low beyond the feet. Lift the bent right knee while the left sole stays down. |
| [Quadruped rock-back](../motions/quadruped-rock-back-inferior-posterior-pull.json) | Inferior and posterior, toward the feet and up toward the back | Raise the tie behind the feet. Rock the pelvis back between fixed palms and knees without rounding the spine. |
| [Elevated-foot hip flexion](../motions/elevated-foot-hip-flexion-posterior-pull.json) | Posterior, toward the rear anchor | Keep the left foot flat on the box while folding forward. Offset the anchor slightly to the left to clear the seat. |
| [Half-kneeling hip flexor mobilization](../motions/half-kneeling-hip-flexor-anterior-pull.json) | Anterior, toward the front anchor | Cuff the trailing right thigh. Keep the back knee and front heel down as the pelvis advances. |
| [Supported standing hip extension](../motions/standing-hip-extension-anterior-pull.json) | Anterior, between the hand supports | Put the anchor first in the apparatus list. Reach the free thigh back with the trunk upright and toes off the floor. |
| [Posterior hip capsule stretch](../motions/posterior-hip-capsule-stretch-lateral-pull.json) | Lateral, toward the right side | Lie supine with the left leg long. Start with the bent right knee slightly open. Move it toward the opposite shoulder, then open it back toward the tie. |

The capsule stretch combines the outward pull and adduction in [Reiman and Matheson, Figure 13](https://pmc.ncbi.nlm.nih.gov/articles/PMC3811738/#F13) with a supported supine position. The floor makes pelvic rolling easy to spot. Leaving the foot free allows a small inward thigh turn without levering against a planted foot or pressing on the knee. This is an active adaptation. The name describes the stretch position and does not imply selective tissue loading.

The [supine setup](https://theprehabguys.com/vimeo-video/supine-inferior-hip-mobilization-band/) uses an active lift here so both arms can rest on the floor. The other setups draw on [banded hip mobilizations](https://thebarbellphysio.com/best-banded-hip-mobilizations/) and [Reiman and Matheson, Figures 1–4 and 14](https://pmc.ncbi.nlm.nih.gov/articles/PMC3811738/). The standing version uses a supported free leg to make extension visible. Only that clip highlights active hip extension and stance support. The rig has no separate hip flexor, adductor or capsule zones.

For `directional-hip-mobilization`, use `three_quarter` first and the cuff-side view second. For the cross-body stretch use `back` second to see the knee and foot together. To show release, shorten the span toward the tie. The viewer keeps the band straight throughout and shows direction only.

### Barbell grips and plates

For `"prop": "barbell"`, the viewer draws a 28 mm shaft between the two grip points. Use the `barbell-grip` tag for the closed grip in the [standing overhead press](../motions/overhead-press.json), [bench press](../motions/barbell-bench-press.json) and [high-bar squat](../motions/barbell-back-squat.json). Add `front-rack` for the [front squat](../motions/barbell-front-squat.json) to move the shaft toward the fingers of the open hand. The tags apply for the whole motion. Keep the grip width steady and check both shoulders through the turn at the bottom.

The default plates are 390 mm across. The [conventional deadlift](../motions/conventional-barbell-deadlift.json) uses `full-size-plates` for 450 mm plates. At rest the grip line must be level and 225 mm above the floor. Check the return as well as the initial pull. The viewer follows the hands without solving collisions or animating a rack or handoff.

### Half-kneeling landmine press

Choose **landmine** under **Motion Metadata → Prop** in Studio. The viewer aims a rigid arm from a fixed pivot at `[-0.377147, -1.975065, 0.1]` m in Blender coordinates toward the closed right hand. The 28 mm handle is centered 2 m from the pivot. A 390 × 34 mm plate sits 350 mm closer to the pivot. The manifest selects the prop in View. The GLB alone contains the figure animation.

In the [press](../motions/half-kneeling-landmine-press.json), `left_foot` grounds the stance. Keep the right knee over the 18.85 mm support, a `box` named `knee_pad`. Keep the [bench press](../motions/barbell-bench-press.json) finger angles and fit shoulder flexion, pronation and wrist deviation at 12 Hz with linear interpolation. Hold from 2 to 4 seconds and reverse the keys. The arm never stretches to reach an edited pose.

Use **Right Side** for the arc and **3/4 View** for the hand and plate. After `make build viewer-lib`, run `cd viewer && node --test test/landmine.test.mjs` to check the [R6 fit](research/r6-equipment.md#half-kneeling-landmine-press) at 48 Hz on both paths.

## Clinical Sign Reference

| Movement | Positive (+) | Negative (-) |
| :--- | :--- | :--- |
| `pelvis_anterior_tilt` | Forward lean / anterior tilt | Posterior tilt |
| `pelvis_lateral_tilt` | Left hip hikes / right hip drops | Right hip hikes / left hip drops |
| `pelvis_rotation_left` | Pelvis turns left | Pelvis turns right |
| `spine_flexion` / `lumbar_*_flexion` / `thoracic_*_flexion` / `neck_*_flexion` / `head_flexion` | Forward bend (flexion) | Extension (arch back) |
| `*_lateral_flexion_left` | Side-bend left | Side-bend right |
| `*_rotation_left` | Axial rotation left | Axial rotation right |
| `clavicle_elevation_*` | Shoulder shrug upward | Depression |
| `clavicle_protraction_*` / `scapula_protraction_*` | Protraction (forward) | Retraction (pinch back) |
| `scapula_upward_rotation_*` | Glenoid rotates upward | Downward rotation |
| `shoulder_flexion_*` | Arm lifts forward & overhead (`0`–`180°`) | Extension behind body |
| `shoulder_abduction_*` | Arm lifts out laterally (`0`–`180°`) | Adduction across body |
| `shoulder_external_rotation_*` | Forearm / anterior humerus rotates outward | Internal rotation |
| `shoulder_axial_rotation_*` | Outward turn about the shoulder-to-elbow line | Inward turn about the same line |
| `elbow_flexion_*` | Bending elbow (`0`–`145°`) | — |
| `forearm_pronation_*` | Palm rotates backward / downward | Supination |
| `wrist_flexion_*` | Palmar flexion | Wrist extension (dorsiflexion) |
| `wrist_radial_deviation_*` | Tilt toward thumb (radial) | Ulnar deviation |
| `hand_grip_*` | Fingers & thumb curl into grip | Finger extension / hyperextension |
| `hand_fist_*` | Tight clenched fist (`0°–100°`, fingertips tucked into palmar crease, thumb locked across index/middle) | — |
| `hand_pinch_*` | Thumb opposes to index pad-to-pad pinch (`0°–90°`) | — |
| `hand_spread_*` | Fingers & thumb fan apart | Fingers squeeze together |
| `hip_flexion_*` | Thigh lifts forward (`0`–`135°`) | Hip extension behind body |
| `hip_abduction_*` | Thigh moves out laterally | Adduction |
| `hip_external_rotation_*` | Thigh rotates outward | Internal rotation |
| `knee_flexion_*` | Shin bends backward (`0`–`145°`) | — |
| `tibial_external_rotation_*` | Tibia rotates laterally (`-25`–`40°`) | Tibial internal rotation |
| `ankle_dorsiflexion_*` | Forefoot lifts / shin leans forward | Plantarflexion |
| `ankle_inversion_*` | Sole turns medially | Eversion |
| `foot_arch_dome_*` | Short-foot medial arch elevation | Arch flattening / pronation |
| `midfoot_arch_flexion_*` / `midfoot_supination_*` | Arch elevation / supination | Arch collapse / pronation |
| `forefoot_dorsiflexion_*` | Forefoot lifts relative to midfoot | Forefoot plantarflexion |
| `toe_extension_*` / `toe_*_extension_*` | Toes lift upward (dorsiflexion) | Toe flexion / plantarflexion |
| `toe_curl_*` | Toes curl downward (MTP + IP flexion) | Toes extend upward |
| `toe_splay_*` | Hallux moves medially, lesser toes fan laterally | Toes pinch together |
| `foot_roll_*` (IK) | Heel rise over ball (`0`–`65°`) | Heel rocker / forefoot lift (`-25`–`0°`) |

## Muscle Zones (34 Grouped IDs)

| Group | IDs |
| :--- | :--- |
| **Shoulders & Arms** (8) | `deltoid_L`, `deltoid_R`, `biceps_L`, `biceps_R`, `triceps_L`, `triceps_R`, `forearm_flexors_L`, `forearm_flexors_R` |
| **Chest & Back** (8) | `trapezius_upper_L`, `trapezius_upper_R`, `pectoralis_L`, `pectoralis_R`, `latissimus_L`, `latissimus_R`, `serratus_L`, `serratus_R` |
| **Core & Spine** (4) | `abdominals`, `erector_spinae`, `obliques_L`, `obliques_R` |
| **Hips & Thighs** (8) | `gluteus_maximus_L`, `gluteus_maximus_R`, `gluteus_medius_L`, `gluteus_medius_R`, `quadriceps_L`, `quadriceps_R`, `hamstrings_L`, `hamstrings_R` |
| **Lower Leg & Foot** (6) | `calves_L`, `calves_R`, `tibialis_anterior_L`, `tibialis_anterior_R`, `foot_intrinsics_L`, `foot_intrinsics_R` |
