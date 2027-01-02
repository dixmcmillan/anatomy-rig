import json
import unittest

from scripts.audit_cue_timing import change
from scripts.manifest_utils import build_runtime_manifest_entry
from scripts.validate import MOTIONS_DIR, timing_warnings


class CueTimingTests(unittest.TestCase):
    def test_instep_release_precedes_left_arm_opening_and_return(self):
        motion = json.loads((MOTIONS_DIR / "worlds-greatest-stretch.json").read_text())
        drop, lift, fold, pause, clear, turn, reach, lower, settle, end = motion["keyframes"]
        # The palm lift, the fold and the lowering arm are waypoints inside their phases.
        for first, rest in ((drop, (lift, fold)), (lower, (settle,))):
            for key in rest:
                self.assertEqual((key["label"], key["cue"]), (first["label"], first["cue"]))
        self.assertEqual(pause["dofs"], clear["dofs"])
        self.assertEqual(clear["self_pins"][0]["effector"], "elbow_L")
        self.assertFalse(turn["self_pins"])
        self.assertGreater(turn["dofs"]["elbow_flexion_L"], reach["dofs"]["elbow_flexion_L"])
        self.assertEqual([k["label"] for k in (pause, clear, turn, reach, lower)],
                         ["Pause", "Lift elbow", "Open left", "Reach up", "Return"])
        self.assertNotIn("deltoid_L", clear["active_muscles"]["primary"])
        self.assertIn("deltoid_L", turn["active_muscles"]["primary"])
        self.assertIn("Lower", lower["cue"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(drop[field], end[field])

    def test_fold_and_pole_turn_highlight_the_action_before_the_pause(self):
        for slug, action, muscle, returning in (
            ("double-yoga-block-pike-fold", "Fold", "hamstrings_R", "gluteus_maximus_R"),
            ("two-pole-single-leg-hip-opener", "Open right", "gluteus_maximus_L", "gluteus_medius_L"),
        ):
            with self.subTest(slug=slug):
                keys = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]
                # A pin can need its own key. Take the first key of each phase.
                keys = [k for i, k in enumerate(keys) if not i or k["label"] != keys[i - 1]["label"]]
                start, pause, reverse, end = keys
                self.assertEqual(pause["dofs"], reverse["dofs"])
                self.assertEqual([k["label"] for k in keys], [action, "Hold", "Return", action])
                self.assertIn(muscle, start["active_muscles"]["primary"])
                self.assertIn(returning, reverse["active_muscles"]["primary"])
                self.assertEqual(start["active_muscles"], end["active_muscles"])

    def test_block_crossing_has_two_lifts_and_a_separate_final_lower(self):
        motion = json.loads((MOTIONS_DIR / "long-sitting-block-hover.json").read_text())
        keys = motion["keyframes"]
        for index in (0, 3):
            lift, sweep = keys[index:index + 2]
            self.assertLess(lift["dofs"]["hip_flexion_R"], sweep["dofs"]["hip_flexion_R"])
            self.assertIn("Lift", lift["label"])
            self.assertIn("quadriceps_R", lift["active_muscles"]["primary"])
        self.assertIn("gluteus_medius_R", keys[1]["active_muscles"]["primary"])
        self.assertEqual(keys[6]["dofs"]["hip_abduction_R"], keys[7]["dofs"]["hip_abduction_R"])
        self.assertEqual(keys[6]["label"], "Lower")

    def test_suspension_lunge_breath_follows_rib_shape_during_static_stretch(self):
        motion = json.loads((MOTIONS_DIR / "suspension-lunge-shoulder-stretch.json").read_text())
        inhale, exhale, end = motion["keyframes"]
        self.assertEqual(inhale["dofs"], exhale["dofs"])
        self.assertEqual([k["shape_weights"]["lateral_rib_expansion"] for k in motion["keyframes"]],
                         [0, 0.5, 0])
        self.assertEqual([inhale["label"], exhale["label"]], ["Breathe in", "Breathe out"])
        self.assertEqual(inhale["cue"], end["cue"])

    def test_hamstring_effort_ends_before_the_knee_bends(self):
        motion = json.loads((MOTIONS_DIR / "self-resisted-hamstring-hold-relax.json").read_text())
        press, release, bend, straighten = motion["keyframes"][2:6]
        self.assertEqual(press["dofs"], release["dofs"])
        self.assertEqual(release["dofs"], bend["dofs"])
        self.assertGreater(straighten["dofs"]["knee_flexion_R"], bend["dofs"]["knee_flexion_R"])
        self.assertIn("hamstrings_R", press["active_muscles"]["primary"])
        self.assertEqual(release["active_muscles"]["primary"], [])
        self.assertIn("Stop pressing", release["cue"])
        self.assertFalse(timing_warnings(motion))

    def test_dowel_paddle_pauses_between_the_stroke_and_left_hand_return(self):
        motion = json.loads((MOTIONS_DIR / "half-kneeling-dowel-paddle.json").read_text())
        stroke, pause, lift, end = motion["keyframes"]
        self.assertGreater(stroke["dofs"]["shoulder_flexion_L"], pause["dofs"]["shoulder_flexion_L"])
        self.assertEqual(pause["dofs"], lift["dofs"])
        self.assertEqual([k["label"] for k in motion["keyframes"]], ["Paddle", "Pause", "Return", "Paddle"])
        self.assertIn("right hip", stroke["cue"])
        self.assertIn("left hand", lift["cue"])
        self.assertEqual(stroke["cue"], end["cue"])
        self.assertIn("pad", motion["teaching"]["setup"])

    def test_bench_rotation_reverses_while_passive_rotation_settles(self):
        for slug, label in (("bench-fly-stretch-rotations", "Rotate in"),
                            ("bench-passive-external-rotation", "Settle")):
            with self.subTest(slug=slug):
                keys = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]
                start, turn, returning, end = [k["dofs"]["shoulder_external_rotation_R"] for k in keys]
                self.assertGreater(turn, start)
                self.assertEqual(returning < turn, label == "Rotate in")
                self.assertEqual(start, end)
                self.assertEqual([k["label"] for k in keys], ["Rotate out", label, "Return", "Rotate out"])

    def test_swimmer_highlights_switch_as_the_elbows_unfold(self):
        motion = json.loads((MOTIONS_DIR / "prone-bilateral-swimmer.json").read_text())
        fold, unfold, spread = motion["keyframes"][4:7]
        self.assertLess(fold["dofs"]["elbow_flexion_R"], unfold["dofs"]["elbow_flexion_R"])
        self.assertLess(spread["dofs"]["elbow_flexion_R"], unfold["dofs"]["elbow_flexion_R"])
        self.assertEqual([fold["label"], unfold["label"]], ["Fold", "Unfold"])
        for side in ("L", "R"):
            self.assertIn(f"biceps_{side}", fold["active_muscles"]["secondary"])
            self.assertIn(f"triceps_{side}", unfold["active_muscles"]["primary"])
            self.assertIn(f"deltoid_{side}", spread["active_muscles"]["primary"])

    def test_wall_slide_lift_off_returns_to_contact_before_lowering(self):
        motion = json.loads((MOTIONS_DIR / "wall-slide-with-lift-off.json").read_text())
        keys = {k["t"]: k for k in motion["keyframes"]}
        self.assertEqual(keys[3.5]["dofs"], keys[4.5]["dofs"])
        self.assertEqual(keys[2.5]["dofs"], keys[5.5]["dofs"])
        self.assertEqual(keys[5.5]["dofs"], keys[6]["dofs"])
        self.assertEqual([keys[t]["label"] for t in (2.5, 3.5, 4.5, 5.5, 6)],
                         ["Lift off", "Hold", "Replace", "Pause", "Lower"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(keys[0][field], keys[8.5][field])

    def test_cat_cow_highlights_follow_the_wave_through_tabletop(self):
        motion = json.loads((MOTIONS_DIR / "cat-cow.json").read_text())
        start, cat, middle, cow, end = motion["keyframes"]
        self.assertEqual(start["dofs"], middle["dofs"])
        self.assertGreater(cat["dofs"]["thoracic_flexion"], middle["dofs"]["thoracic_flexion"])
        self.assertLess(cow["dofs"]["thoracic_flexion"], middle["dofs"]["thoracic_flexion"])
        self.assertEqual([k["label"] for k in (start, cat, middle, cow)],
                         ["Cat", "Return to tabletop", "Cow", "Return to tabletop"])
        self.assertIn("pectoralis_R", start["active_muscles"]["secondary"])
        self.assertIn("erector_spinae", cat["active_muscles"]["primary"])
        self.assertIn("trapezius_upper_R", middle["active_muscles"]["primary"])
        self.assertIn("abdominals", cow["active_muscles"]["primary"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(start[field], end[field])

    def test_bench_cat_holds_the_curve_before_cow(self):
        motion = json.loads((MOTIONS_DIR / "bench-braced-cat-cow.json").read_text())
        start, hold, release, end = motion["keyframes"]
        self.assertEqual(hold["dofs"], release["dofs"])
        self.assertGreater(hold["dofs"]["lumbar_flexion"], 0)
        self.assertLess(end["dofs"]["lumbar_flexion"], 0)
        self.assertEqual([k["label"] for k in (start, hold, release, end)], ["Cat", "Hold", "Cow", "Cat"])

    def test_shin_grab_turn_precedes_the_hand_transfer(self):
        motion = json.loads((MOTIONS_DIR / "seated-shin-grab-stretch.json").read_text())
        keys = motion["keyframes"]
        peak = max(range(len(keys)), key=lambda i: keys[i]["dofs"].get("thoracic_rotation_left", 0))
        turn, unwind = keys[peak - 1:peak + 1]
        self.assertEqual(turn["label"], "Turn left")
        self.assertIn("obliques_L", turn["active_muscles"]["primary"])
        self.assertEqual(unwind["label"], "Unwind")
        self.assertLess(keys[peak + 1]["dofs"]["thoracic_rotation_left"], unwind["dofs"]["thoracic_rotation_left"])
        foot = next(k for k in keys if any(p["target"] == "foot_L" for p in k["self_pins"]))
        self.assertEqual(foot["label"], "Lift hands")
        self.assertIn("right hand", keys[-2]["cue"].lower())

    def test_pelvic_clock_finishes_the_left_arc_before_restarting_on_the_right(self):
        motion = json.loads((MOTIONS_DIR / "supine-pelvic-clock.json").read_text())
        keys = motion["keyframes"]
        start, returning, end = keys[0], keys[-2], keys[-1]
        self.assertEqual(start["dofs"], end["dofs"])
        self.assertEqual(returning["label"], "9 to 12")
        self.assertIn("obliques_L", returning["active_muscles"]["primary"])
        self.assertIn("obliques_R", start["active_muscles"]["primary"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(end[field], start[field])

    def test_neck_isometrics_separate_the_right_hand_approach_from_still_effort(self):
        for slug, approach, effort_start, direction in (
            ("neutral-cervical-rotation-isometric", "Set up", 1.5, "turn right"),
            ("seated-cervical-extension-isometric", "Reach", 2, "back"),
            ("seated-cervical-flexion-isometric", "Reach", 2, "forward"),
            ("seated-cervical-side-bend-isometric", "Reach", 2, "sideways"),
        ):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                phases = build_runtime_manifest_entry(motion)["phases"]
                start, resist, release, end = phases
                initial, contact, held, final = [key["dofs"] for key in motion["keyframes"]]
                self.assertNotEqual(initial["elbow_flexion_R"], contact["elbow_flexion_R"])
                self.assertEqual(contact, held)
                self.assertEqual(initial, final)
                self.assertEqual([p["label"] for p in phases], [approach, "Resist", "Release", approach])
                self.assertEqual((resist["t"], release["t"]), (effort_start, effort_start + 3))
                self.assertIn(direction, resist["cue"].lower())
                for phase in phases:
                    active = phase["active_muscles"]
                    zones = active["primary"] + active["secondary"]
                    self.assertIn("deltoid_R", zones)
                    self.assertEqual("erector_spinae" in zones, phase is resist)
                self.assertEqual(end["cue"], start["cue"])
                self.assertFalse(any(kind == "long_cue" for kind, _ in timing_warnings(motion)))

    def test_wall_tuck_and_scalene_stretch_restart_with_the_moving_highlights(self):
        for slug in ("standing-wall-chin-tuck", "scalene-stretch"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = build_runtime_manifest_entry(motion)["phases"]
                # A waypoint repeats its phase's label, so take the first key of each phase.
                start, hold, release, end = [k for i, k in enumerate(keys) if not i or k["label"] != keys[i - 1]["label"]]
                for phase in (start, release, end):
                    self.assertIn("trapezius_upper_L", phase["active_muscles"]["secondary"])
                self.assertNotIn("trapezius_upper_L", hold["active_muscles"]["secondary"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(end[field], start[field])

    def test_hamstring_curls_pause_at_the_deepest_bend_then_lower(self):
        for slug in ("half-kneeling-hamstring-curl", "supported-standing-hamstring-curl"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                start, hold, lower, end = motion["keyframes"]
                self.assertEqual(hold["dofs"], lower["dofs"])
                self.assertGreater(hold["dofs"]["knee_flexion_R"], start["dofs"]["knee_flexion_R"])
                self.assertEqual(end["dofs"], start["dofs"])
                self.assertEqual([k["label"] for k in (start, hold, lower, end)], ["Curl", "Hold", "Lower", "Curl"])
                self.assertEqual(end["cue"], start["cue"])
                self.assertEqual(timing_warnings(motion), [])

    def test_standing_shin_turns_change_effort_at_each_reversal(self):
        motion = json.loads((MOTIONS_DIR / "knee-tibial-rotation.json").read_text())
        phases = build_runtime_manifest_entry(motion)["phases"]
        extend, bend, outward, inward, recenter, end = motion["keyframes"]
        self.assertGreater(extend["dofs"]["knee_flexion_R"], bend["dofs"]["knee_flexion_R"])
        for key in (outward, inward, recenter, end):
            self.assertEqual(key["dofs"]["knee_flexion_R"], 90)
        self.assertGreater(inward["dofs"]["tibial_external_rotation_R"], 0)
        self.assertLess(recenter["dofs"]["tibial_external_rotation_R"], 0)
        self.assertEqual([p["label"] for p in phases[:-1]], ["Extend", "Bend", "Turn out", "Turn in", "Recenter"])
        for phase, effort in zip(phases[:-1], [
            {"quadriceps_R"}, {"hamstrings_R"}, {"hamstrings_R"},
            {"hamstrings_R", "tibialis_anterior_R"}, {"hamstrings_R"},
        ], strict=True):
            self.assertEqual(set(phase["active_muscles"]["primary"]), effort | {"gluteus_medius_L"}, phase["t"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(phases[-1][field], phases[0][field])

    def test_slider_hamstrings_wait_for_the_return_after_rest(self):
        motion = json.loads((MOTIONS_DIR / "eccentric-slider-hamstring-curl.json").read_text())
        phases = build_runtime_manifest_entry(motion)["phases"]
        rest = next(i for i, phase in enumerate(phases) if phase["label"] == "Rest")
        self.assertEqual(phases[rest]["active_muscles"]["primary"], [])
        self.assertEqual(phases[rest + 1]["active_muscles"]["primary"], ["hamstrings_L", "hamstrings_R"])
        self.assertEqual(timing_warnings(motion), [])

    def test_isometric_effort_ends_before_release(self):
        for slug, muscle in (("seated-heel-drag-hold", "hamstrings_R"), ("supine-quad-set", "quadriceps_R")):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = build_runtime_manifest_entry(motion)["phases"]
                # A waypoint repeats its phase's label, so take the first key of each phase.
                start, hold, release, end = [k for i, k in enumerate(keys) if not i or k["label"] != keys[i - 1]["label"]]
                for phase in (start, hold, end):
                    self.assertIn(muscle, phase["active_muscles"]["primary"])
                self.assertNotIn(muscle, release["active_muscles"]["primary"])

    def test_alternating_calf_colors_follow_the_heel_on_the_way_up_and_down(self):
        motion = json.loads((MOTIONS_DIR / "alternating-loaded-seated-calf-raise.json").read_text())
        phases = build_runtime_manifest_entry(motion)["phases"]
        for phase, side, action in zip(phases[:-1], "RRLL", ["Lift", "Lower"] * 2, strict=True):
            name = "right" if side == "R" else "left"
            self.assertIn(name, phase["label"].lower())
            self.assertIn(f"{action} your {name} heel", phase["cue"])
            self.assertEqual(phase["active_muscles"]["primary"], ["calves_" + side])
            feet = [m for m in phase["active_muscles"]["secondary"] if m.startswith("foot_intrinsics_")]
            self.assertEqual(feet, ["foot_intrinsics_" + side])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(phases[-1][field], phases[0][field])

    def test_floor_toe_press_keeps_the_effort_on_the_still_interval(self):
        motion = json.loads((MOTIONS_DIR / "isometric-hallux-press.json").read_text())
        lower, press, release, end = motion["keyframes"]
        self.assertEqual(press["dofs"], release["dofs"])
        self.assertGreater(lower["dofs"]["toe_1_01_extension_R"], press["dofs"].get("toe_1_01_extension_R", 0))
        self.assertEqual(lower["dofs"], end["dofs"])
        self.assertEqual([k["label"] for k in motion["keyframes"]], ["Lower", "Press", "Release", "Lower"])
        for key in (lower, press, end):
            self.assertEqual(key["active_muscles"]["primary"], ["foot_intrinsics_R"])
        self.assertEqual(release["active_muscles"]["primary"], ["tibialis_anterior_R"])

    def test_seated_raises_light_both_calves_before_the_pause(self):
        for slug in ("seated-banded-calf-raise", "seated-block-calf-raise"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                lift, hold, lower, end = motion["keyframes"]
                self.assertEqual(hold["dofs"], lower["dofs"])
                self.assertEqual([k["label"] for k in (lift, hold, lower)], ["Raise both heels", "Hold", "Lower"])
                for key in (lift, hold, lower, end):
                    self.assertEqual(key["active_muscles"]["primary"], ["calves_L", "calves_R"])
                self.assertEqual(timing_warnings(motion), [])

    def test_rear_foot_press_releases_when_the_front_knee_straightens(self):
        motion = json.loads((MOTIONS_DIR / "rear-foot-plantarflexion-press.json").read_text())
        bend, press, rise, end = motion["keyframes"]
        self.assertEqual(press["dofs"], rise["dofs"])
        self.assertLess(end["dofs"]["knee_flexion_L"], rise["dofs"]["knee_flexion_L"])
        self.assertEqual([k["label"] for k in (bend, press, rise)], ["Bend", "Press", "Rise"])
        self.assertNotIn("calves_R", press["active_muscles"]["secondary"])
        self.assertIn("calves_R", rise["active_muscles"]["secondary"])

    def test_suitcase_march_highlights_the_lift_before_the_still_balance(self):
        motion = json.loads((MOTIONS_DIR / "suitcase-step-and-balance.json").read_text())
        # Waypoints repeat their phase's label, so keep the first key of each.
        keys = motion["keyframes"]
        lift, hold, lower, reach, end = [
            k for i, k in enumerate(keys) if not i or k["label"] != keys[i - 1]["label"]
        ]
        self.assertEqual([k["label"] for k in (lift, hold, lower, reach, end)], [
            "Lift", "Hold", "Lower", "Reach back", "Lift",
        ])
        self.assertIn("right knee", lift["cue"])
        self.assertEqual(hold["dofs"], lower["dofs"])
        self.assertGreater(lower["dofs"]["hip_flexion_R"], reach["dofs"]["hip_flexion_R"])
        for key in (lift, hold, lower, reach):
            muscles = key["active_muscles"]
            self.assertIn("gluteus_medius_L", muscles["primary"])
            self.assertEqual("quadriceps_R" in muscles["primary"], key is lift)
        self.assertIn("quadriceps_R", hold["active_muscles"]["secondary"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(end[field], lift[field])
        self.assertEqual(timing_warnings(motion), [])

    def test_short_foot_lesson_shows_the_knee_drive_between_arch_closeups(self):
        motion = json.loads((MOTIONS_DIR / "single-leg-short-foot-with-knee-drive.json").read_text())
        arch, drive, hold, lower, release, _ = motion["keyframes"]
        detail = motion["recommended_views"][0]
        for key in (arch, release):
            self.assertEqual(key.get("best_view", detail), detail)
        for key in (drive, hold, lower):
            self.assertNotEqual(key.get("best_view", detail), detail)
            self.assertIn("foot_intrinsics_R", key["active_muscles"]["primary"])
        self.assertIn("teaching", motion)
        self.assertIn("left knee", drive["cue"])
        self.assertEqual(hold["dofs"], lower["dofs"])
        self.assertIn("foot_intrinsics_R", release["active_muscles"]["secondary"])

    def test_weight_shifts_restore_the_first_direction_when_parked_at_the_end(self):
        for slug in ("lateral-weight-shift", "diagonal-weight-shift", "forward-and-backward-weight-shift"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                first, center, opposite, recenter, end = build_runtime_manifest_entry(motion)["phases"]
                self.assertNotEqual(first["active_muscles"], opposite["active_muscles"])
                self.assertEqual(center["active_muscles"], recenter["active_muscles"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(first[field], end[field])

    def test_alternating_lifts_highlight_the_leg_in_motion_through_the_lower(self):
        motion = json.loads((MOTIONS_DIR / "alternating-leg-lifts.json").read_text())
        keys = motion["keyframes"]
        for start, end in zip(keys, keys[1:]):
            for side in "LR":
                hip = f"hip_flexion_{side}"
                moving = start["dofs"][hip] != end["dofs"][hip]
                self.assertEqual(f"quadriceps_{side}" in start["active_muscles"]["primary"], moving)
                if moving:
                    self.assertIn("left" if side == "L" else "right", start["cue"])
        self.assertEqual(keys[-1]["active_muscles"], keys[0]["active_muscles"])

    def test_loaded_bird_dog_tucks_on_both_sides_of_the_reach(self):
        motion = json.loads((MOTIONS_DIR / "loaded-bird-dog.json").read_text())
        keys = motion["keyframes"]
        self.assertEqual([k["label"] for k in keys], ["Tuck", "Reach", "Hold", "Tuck", "Return", "Tuck"])
        self.assertEqual(keys[2]["dofs"], keys[3]["dofs"])
        for i in (0, 3):
            self.assertGreater(keys[i+1]["dofs"]["knee_flexion_L"], keys[i]["dofs"]["knee_flexion_L"])
        self.assertGreater(keys[2]["dofs"]["shoulder_flexion_R"], keys[1]["dofs"]["shoulder_flexion_R"])
        self.assertEqual(timing_warnings(motion), [])

    def test_slider_climbers_group_intermediate_keys_and_wrap_to_the_right_drive(self):
        motion = json.loads((MOTIONS_DIR / "slider-mountain-climbers.json").read_text())
        keys = motion["keyframes"]
        for start, end in zip(keys, keys[1:]):
            side, = (s for s in "LR" if start["dofs"][f"knee_flexion_{s}"] != end["dofs"][f"knee_flexion_{s}"])
            knee = f"knee_flexion_{side}"
            direction = "knee in" if start["dofs"][knee] < end["dofs"][knee] else "leg back"
            self.assertEqual(start["label"], ("Left " if side == "L" else "Right ") + direction)
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(keys[-1][field], keys[0][field])
        self.assertEqual(timing_warnings(motion), [])

    def test_rotation_curls_keep_the_outward_turn_during_the_lower(self):
        for slug, seated in (("seated-external-rotation-curl", True), ("zero-curl-external-rotation", False)):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                curl, turn, open_arms, lower, reset, end = motion["keyframes"]
                self.assertEqual([k["label"] for k in motion["keyframes"]], [
                    "Curl", "Open", "Lower slowly" if seated else "Hold outward",
                    "Lower slowly", "Turn back", "Curl",
                ])
                for side in "LR":
                    elbow = f"elbow_flexion_{side}"
                    rotation = f"shoulder_external_rotation_{side}"
                    initial_drop = open_arms["dofs"][elbow] - lower["dofs"][elbow]
                    if seated:
                        self.assertGreater(initial_drop, 20)
                    else:
                        self.assertLess(abs(initial_drop), 5)
                    self.assertGreater(lower["dofs"][elbow] - reset["dofs"][elbow], 30)
                    self.assertGreaterEqual(reset["dofs"][rotation], 50)
                    self.assertEqual(end["dofs"].get(rotation, 0), 0)
                    for key in (curl, turn, open_arms, lower):
                        primary = key["active_muscles"]["primary"]
                        self.assertEqual(f"biceps_{side}" in primary, key["label"] in ("Curl", "Lower slowly"))
                        self.assertEqual(f"deltoid_{side}" in primary, key is not curl)
                self.assertIn("turned out", lower["cue"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(end[field], curl[field])
                self.assertEqual(timing_warnings(motion), [])

    def test_shoulder_pause_is_between_the_effort_and_release(self):
        for slug, labels, muscle in (
            ("seated-scapular-depression", ["Depress", "Hold", "Release"], "latissimus_L"),
            ("one-arm-kneeling-scapular-push-up", ["Press", "Hold", "Release"], "serratus_L"),
            ("quadruped-overhead-band-row", ["Row", "Pause", "Reach"], "latissimus_R"),
        ):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = motion["keyframes"]
                self.assertEqual(keys[1]["dofs"], keys[2]["dofs"])
                self.assertEqual([k["label"] for k in keys], labels + labels[:1])
                self.assertEqual(keys[0]["active_muscles"]["primary"], [muscle])
                self.assertEqual(timing_warnings(motion), [])

    def test_prone_pulse_precedes_extension_and_the_straight_arm_hold(self):
        motion = json.loads((MOTIONS_DIR / "prone-triceps-pulse-extension.json").read_text())
        keys = motion["keyframes"]
        self.assertEqual(keys[0]["dofs"], keys[2]["dofs"])
        self.assertEqual(keys[3]["dofs"], keys[4]["dofs"])
        self.assertLess(keys[3]["dofs"]["elbow_flexion_R"], keys[2]["dofs"]["elbow_flexion_R"])
        self.assertEqual([k["label"] for k in keys],
                         ["Pulse up", "Pulse down", "Extend", "Hold", "Bend", "Pulse up"])
        self.assertEqual(timing_warnings(motion), [])

    def test_push_and_pull_highlights_begin_on_the_first_moving_frame(self):
        for slug, starts, primary, secondary in (
            ("double-push-up",
             [(0, "First descent"), (0.9, "First press"), (1.6, "Second descent"), (2.5, "Second press")],
             ("pectoralis", "triceps"), "serratus"),
            ("dumbbell-bench-press", [(0, "Lower"), (1.8, "Press"), (2.6, "Finish")],
             ("pectoralis", "triceps"), "deltoid"),
            ("dumbbell-bent-over-row", [(0, "Pull"), (1.4, "Lower")],
             ("latissimus", "biceps"), "forearm_flexors"),
        ):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                phases = build_runtime_manifest_entry(motion)["phases"]
                muscles = phases[0]["active_muscles"]
                for side in ("L", "R"):
                    for name in primary:
                        self.assertIn(f"{name}_{side}", muscles["primary"])
                    self.assertIn(f"{secondary}_{side}", muscles["secondary"])
                steps = [
                    (p["t"], p["label"]) for i, p in enumerate(phases[:-1])
                    if not i or phases[i - 1]["label"] != p["label"]
                ]
                self.assertEqual(steps, starts)
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(phases[-1][field], phases[0][field])
                self.assertEqual(timing_warnings(motion), [])

    def test_pike_keeps_the_top_hold_but_wraps_to_descent_highlights(self):
        motion = json.loads((MOTIONS_DIR / "pike-push-up.json").read_text())
        first, hover, press, top, end = build_runtime_manifest_entry(motion)["phases"]
        self.assertEqual([hover["label"], press["label"], top["label"]], ["Hover", "Press", "Pike"])
        self.assertIn("serratus_R", top["active_muscles"]["primary"])
        self.assertIn("triceps_R", first["active_muscles"]["primary"])
        for field in ("label", "cue", "active_muscles"):
            self.assertEqual(end[field], first[field])

    def test_curl_releases_the_left_hand_before_the_right_elbow_opens(self):
        motion = json.loads((MOTIONS_DIR / "eccentric-dumbbell-curl.json").read_text())
        start, lower, reach, assist, end = motion["keyframes"]
        self.assertEqual(start["dofs"]["elbow_flexion_R"], lower["dofs"]["elbow_flexion_R"])
        self.assertLess(lower["dofs"]["elbow_flexion_L"], start["dofs"]["elbow_flexion_L"])
        self.assertLess(reach["dofs"]["elbow_flexion_R"], lower["dofs"]["elbow_flexion_R"])
        self.assertGreater(assist["dofs"]["elbow_flexion_L"], reach["dofs"]["elbow_flexion_L"])
        self.assertEqual([k["label"] for k in (start, lower, reach, assist, end)],
                         ["Release left hand", "Lower slowly", "Left hand returns", "Assist", "Release left hand"])
        self.assertEqual(timing_warnings(motion), [])

    def test_split_rows_reverse_the_turn_before_reaching_forward(self):
        for slug, turn in (("split-stance-horizontal-band-row", "Turn right"),
                           ("split-stance-row-to-high-abduction", "Lift and turn")):
            with self.subTest(slug=slug):
                keys = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())["keyframes"]
                self.assertEqual(keys[1]["dofs"], keys[3]["dofs"])
                self.assertLess(keys[2]["dofs"]["spine_rotation_left"], 0)
                self.assertEqual([k["label"] for k in keys], ["Row", turn, "Recenter", "Reach", "Row"])

    def test_hinge_cues_and_highlights_start_with_the_effort(self):
        for slug in ("barbell-romanian-deadlift", "kickstand-hip-hinge", "kickstand-kettlebell-deadlift"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = motion["keyframes"]
                sides = "LR" if slug.startswith("barbell") else "L"
                for start, end in zip(keys, keys[1:]):
                    bend = end["dofs"]["hip_flexion_L"] - start["dofs"]["hip_flexion_L"]
                    expected = "Hinge" if bend > 0 else "Stand" if bend < 0 else "Pause"
                    self.assertEqual(start["label"], expected, start["t"])
                    muscle = "hamstrings" if bend > 0 else "gluteus_maximus"
                    for side in sides:
                        self.assertIn(f"{muscle}_{side}", start["active_muscles"]["primary"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(keys[-1][field], keys[0][field])
                self.assertEqual(timing_warnings(motion), [])

    def test_one_arm_swing_starts_forward_and_hinges_after_the_float(self):
        motion = json.loads((MOTIONS_DIR / "one-arm-kettlebell-swing.json").read_text())
        keys = motion["keyframes"]
        self.assertLess(keys[1]["dofs"]["hip_flexion_R"], keys[0]["dofs"]["hip_flexion_R"])
        self.assertEqual(keys[0]["label"], "Drive")
        peak = max(keys, key=lambda k: k["dofs"]["shoulder_flexion_R"])
        self.assertEqual(peak["label"], "Float and drop")
        self.assertIn("abdominals", peak["active_muscles"]["primary"])
        hinge = next(k for k in keys if k["t"] == 1.2)
        self.assertEqual(hinge["label"], "Hinge")
        self.assertIn("gluteus_maximus_R", hinge["active_muscles"]["primary"])
        self.assertEqual(timing_warnings(motion), [])

    def test_reusing_an_old_interval_requires_the_same_phase_and_highlights(self):
        key = {"t": 0, "label": "Lower", "cue": "Sit back."}
        doc = {"id": "bend", "name": "Bend", "fps": 30, "duration_s": 1, "keyframes": [key, dict(key, t=1)]}
        for field, value in (("t", 0.8), ("label", "Pause"), ("cue", "Rise."), ("best_view", "front"),
                             ("active_muscles", {"primary": ["quadriceps_R"]})):
            other = {**doc, "keyframes": [key, {**key, field: value}]}
            self.assertEqual(change(doc, other), "phases", field)
        pose = dict(key, dofs={"knee_flexion_R": 10})
        self.assertEqual(change(doc, {**doc, "keyframes": [pose, dict(key, t=1)]}), "other")
        self.assertEqual(change(doc, {**doc, "muscles": {"primary": ["quadriceps_R"]}}), "phases")

    def test_box_squat_instructions_follow_the_bend_pause_and_return(self):
        for slug in ("goblet-box-squat", "padded-bar-box-squat"):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = motion["keyframes"]
                for start, end in zip(keys, keys[1:]):
                    bend = end["dofs"]["knee_flexion_L"] - start["dofs"]["knee_flexion_L"]
                    expected = "Sit back" if bend > 0 else "Stand" if bend < 0 else "Pause"
                    self.assertEqual(start["label"], expected, start["t"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(keys[-1][field], keys[0][field])
                self.assertTrue(motion["teaching"]["setup"])
                self.assertEqual(timing_warnings(motion), [])

    def test_cossack_highlights_lead_each_shift(self):
        motion = json.loads((MOTIONS_DIR / "cossack-squat-flow.json").read_text())
        keys = motion["keyframes"]
        # Sink left, shift through center to the right, then push off the right leg.
        for start, working in zip(keys[:-1], ({"L"}, {"L", "R"}, {"R"}, {"R"}), strict=True):
            for muscle in ("quadriceps_", "gluteus_maximus_"):
                lit = {m[-1] for m in start["active_muscles"]["primary"] if m.startswith(muscle)}
                self.assertEqual(lit, working, start["t"])

    def test_bridge_effort_starts_with_the_lift(self):
        for slug, muscle in (("banded-glute-bridge", "gluteus_maximus"),
                             ("supine-hamstring-activation", "hamstrings")):
            with self.subTest(slug=slug):
                motion = json.loads((MOTIONS_DIR / f"{slug}.json").read_text())
                keys = motion["keyframes"]
                for start, end in zip(keys, keys[1:]):
                    bend = end["dofs"]["hip_flexion_L"] - start["dofs"]["hip_flexion_L"]
                    expected = "Lift" if bend < 0 else "Lower" if bend > 0 else "Hold"
                    self.assertEqual(start["label"], expected, start["t"])
                for side in ("L", "R"):
                    self.assertIn(f"{muscle}_{side}", keys[0]["active_muscles"]["primary"])
                for field in ("label", "cue", "active_muscles"):
                    self.assertEqual(keys[-1][field], keys[0][field])
                self.assertEqual(timing_warnings(motion), [])

    def test_hip_thrust_changes_direction_without_a_top_hold(self):
        motion = json.loads((MOTIONS_DIR / "hip-thrust.json").read_text())
        keys = motion["keyframes"]
        for start, end in zip(keys, keys[1:]):
            start_angle = start["dofs"].get("hip_flexion_R", 0)
            end_angle = end["dofs"].get("hip_flexion_R", 0)
            extending = start_angle > end_angle
            self.assertEqual(start["label"], "Lift" if extending else "Lower", start["t"])
            primary = start.get("active_muscles", motion["muscles"])["primary"]
            self.assertEqual("abdominals" in primary, end_angle == 0, start["t"])

    def test_wall_thrust_returns_to_the_sit_before_rising(self):
        motion = json.loads((MOTIONS_DIR / "sumo-wall-sit-hip-thrust.json").read_text())
        keys = motion["keyframes"]
        self.assertEqual([k["label"] for k in keys], ["Slide down", "Thrust", "Sit back", "Slide up", "Slide down"])
        self.assertEqual(keys[1]["dofs"], keys[3]["dofs"])
        self.assertLess(keys[2]["dofs"]["hip_flexion_L"], keys[1]["dofs"]["hip_flexion_L"])
        self.assertLess(keys[4]["dofs"]["knee_flexion_L"], keys[3]["dofs"]["knee_flexion_L"])
