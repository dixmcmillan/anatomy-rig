# Phase 6 Spec: Relational Constraints — Self-to-Self & Apparatus Pins (`anatomy-rig`)

**Status:** Implemented (Slices 1–3 Complete)  
**Target Branch:** `main`  
**Related Contracts:** [rig-schema.json](file:///Users/dixon/code/anatomy-rig/schemas/rig-schema.json), [motion-schema.json](file:///Users/dixon/code/anatomy-rig/schemas/motion-schema.json), [compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py), [solver.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/solver.ts), [viewer.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/viewer.ts), [motion-studio-spec.md](file:///Users/dixon/code/anatomy-rig/docs/motion-studio-spec.md)

---

## 1. Overview, Goals & Non-Goals

### Problem Statement
Phase 5 (`floor_pins`) anchored body parts (`sit_bones`, `foot`, `heel`, `shin`, `hand`) to the `Z = 0` ground plane, eliminating seated bouncing (`shin-box-switch`) and allowing hinged floor holds (`90-90-hip-pails-rails`) without floating limbs. However, many mobility drills and strength exercises rely on *relational* contacts rather than flat floor contact alone:
- **Self-to-self contacts:** pinning a hand or elbow to another anatomical landmark on the same body (World's Greatest Stretch elbow-to-instep, seated shin-grab / pretzel twist, clasped-hands overhead reach, prisoner squat hands behind occiput).
- **Apparatus & elevated surface contacts:** planting or hanging limbs against world-fixed equipment or planes (Bulgarian split squat rear instep on a bench, pull-up grip locked to an overhead bar, wall angels sliding along a vertical plane, slant-board squats on an inclined wedge).

### Goals
1. **Self-to-Self Pins (`self_pins`):** Analytically solve `hand_L/R` or `elbow_L/R` onto named anatomical landmarks on the same rig with smooth `weight` blending (`0..1`), anatomical surface clearance offsets, and grip preservation.
2. **Parametric Apparatus & Surface Pins (`apparatus` + `surface_pins`):** Support 5 world-fixed coaching apparatuses (`bench`, `box`, `wall`, `bar`, `slant_board`) that both drive generalized leg/arm/hanging-root IK and render cleanly as procedural Three.js props in [viewer.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/viewer.ts).
3. **100% Backward Compatibility & Blender ↔ TypeScript Parity:** Preserve all 15 existing motions (`ground_contact` and `floor_pins`) unchanged; `make test` and `make test-parity` maintain `< 3.0 mm` world bone position delta, `< 1.0 deg` orientation delta, and `< 0.02` PSD morph delta across every clip including all new relational motions.
4. **Real-Time Studio Authoring:** Expose both `self_pins` and `apparatus`/`surface_pins` inside **Motion Studio** at 60 fps with live contact-error and stretch diagnostics.

### Non-Goals (Phase 6)
- Two-rig / partner interactions (deferred to a future multi-rig phase once single-rig relational pins are proven).
- Rigid-body physics simulation or soft-tissue collision deformation (contacts remain deterministic analytical IK + calibrated surface offsets).
- Interactive 3D viewport gizmos for dragging props (clean numeric/slider controls in Studio keep apparatus placement reproducible).

---

## 2. Motion Schema Extensions ([motion-schema.json](file:///Users/dixon/code/anatomy-rig/schemas/motion-schema.json) & [validate.py](file:///Users/dixon/code/anatomy-rig/scripts/validate.py))

Existing top-level `ground_contact` and `floor_pins` semantics remain unchanged. Phase 6 adds three optional schema properties:

### 1. Top-Level `apparatus`
Optional array of parametric world-fixed equipment/surfaces defined in **Blender Canonical Space** (`+X` left, `-Y` forward, `+Z` up):

```json
{
  "id": "rear_bench",
  "kind": "bench",
  "position_m": [0.0, 0.55, 0.0],
  "size_m": [0.32, 1.15, 0.45],
  "yaw_deg": 0.0
}
```

- `id`: string matching `^[a-z0-9_-]+$`, unique within the motion. `"floor"` is reserved for `Z = 0` and cannot be used as an apparatus `id`.
- `kind`: `"bench" | "box" | "wall" | "bar" | "slant_board" | "yoga_block" | "pole"`.
- `position_m`: optional `[x, y, z]` (`[0, 0, 0]` default for floor-resting props; bar center for `"bar"`). Represents footprint base center for `bench`, `box`, `wall`, `slant_board`, `yoga_block`, and `pole`, and bar axis center for `bar`.
- `size_m`: optional `[width_x, depth_y, height_z]` in meters, defaulting cleanly by `kind`:
  - `bench`: `[0.32, 1.15, 0.45]`
  - `box`: `[0.55, 0.55, 0.40]`
  - `wall`: `[1.80, 0.08, 2.30]`
  - `bar`: `[1.30, 0.032, 0.032]` (default `position_m`: `[0.0, -0.05, 2.18]`)
  - `slant_board`: `[0.46, 0.40, 0.16]`
  - `yoga_block`: `[0.23, 0.15, 0.09]`
  - `pole`: `[0.028, 0.028, 1.50]` (default `position_m`: `[0.0, -0.35, 0.0]`)
- `yaw_deg`: optional number in `[-180, 180]` (default `0.0`), rotation around canonical `+Z`.
- `slope_deg`: optional number in `[5, 45]` (default `20.0`), incline angle used by `slant_board` (high edge toward `+Y` heel, descending toward `-Y` toes before `yaw_deg`).

### 2. Top-Level & Per-Keyframe `surface_pins`
Optional array binding effectors onto declared `apparatus[]` entries. Uses the exact same inheritance rule as `floor_pins`: omitting `surface_pins` on a keyframe inherits top-level `surface_pins` (or `[]` if absent); setting `"surface_pins": []` on a keyframe explicitly clears surface pins for that keyframe.

```ts
export interface SurfacePinSpec {
  effector:
    | "sit_bones"
    | "foot_L" | "foot_R"
    | "heel_L" | "heel_R"
    | "shin_L" | "shin_R"
    | "hand_L" | "hand_R"
    | "elbow_L" | "elbow_R";
  surface: string; // must match an apparatus[*].id
  contact?: "sole" | "instep" | "heel" | "shin" | "palm" | "grip" | "elbow" | "sit";
  offset_m?: [number, number, number]; // local apparatus offset; auto-captured from FK projection if omitted
  weight?: number; // [0.0, 1.0], default 1.0
}
```

- Default `contact` by `(effector, apparatus.kind)`:
  - `hand_*` on `bar` → `"grip"`; on `wall` / `bench` / `box` → `"palm"`.
  - `elbow_*` → `"elbow"`.
  - `foot_*` on `bench` → `"instep"` if behind pelvis (`y > 0.15`), else `"sole"`; on `box` / `slant_board` → `"sole"`.
  - `heel_*` → `"heel"`; `shin_*` → `"shin"`; `sit_bones` → `"sit"`.
- If `offset_m` is omitted, the anchor point on the apparatus surface is auto-captured by projecting the first active pinned keyframe's FK effector onto the apparatus surface (matching `floor_pins` behavior).

### 3. Top-Level & Per-Keyframe `self_pins`
Optional array binding an upper-limb effector onto a landmark on the same rig (same inheritance rule as `floor_pins` / `surface_pins`):

```ts
export type SelfPinEffector = "hand_L" | "hand_R" | "elbow_L" | "elbow_R";

export type SelfPinTarget =
  | "hand_L" | "hand_R"
  | "forearm_L" | "forearm_R"
  | "foot_L" | "foot_R"
  | "ankle_L" | "ankle_R"
  | "shin_L" | "shin_R"
  | "knee_L" | "knee_R"
  | "thigh_L" | "thigh_R"
  | "hip_L" | "hip_R"
  | "chest" | "occiput";

export interface SelfPinSpec {
  effector: SelfPinEffector;
  target: SelfPinTarget;
  mode?: "grab" | "palm" | "touch"; // default "grab"
  offset_m?: [number, number, number]; // offset in target landmark frame, default [0, 0, 0]
  weight?: number; // [0.0, 1.0], default 1.0
}
```

- **`"grab"`:** Moves palm center onto the target landmark, aligns hand longitudinal axis along the target bone axis (cross-body wrist clasp or shin grab), and preserves authored `hand_grip` / `hand_fist` / finger curl (`flatten_thumb = false`).
- **`"palm"`:** Aligns palm center and palm normal flush against the target landmark outward surface normal (`flatten_thumb = true`, e.g., hand on chest/hip/thigh/opposite palm).
- **`"touch"`:** Moves the effector contact point (palm center for `hand_*`; `forearm_*.head` / olecranon for `elbow_*`) to the target landmark + `offset_m` while preserving authored distal orientation.

### Validation Rules ([validate.py](file:///Users/dixon/code/anatomy-rig/scripts/validate.py))
- Reject duplicate `apparatus[*].id`, reserved `"floor"` ID, unknown `kind`, invalid `size_m` (`<= 0`), or out-of-range `slope_deg` / `yaw_deg`.
- Reject any `surface_pins[*].surface` that does not match a declared `apparatus[*].id`.
- Reject duplicate `effector` entries within `surface_pins` or within `self_pins` on any keyframe.
- Reject cross-pin effector conflicts on the same keyframe:
  - An effector cannot appear in both `floor_pins` and `surface_pins`, or in `self_pins` while pinned in `floor_pins` / `surface_pins`.
  - Per-side lower-limb mutual exclusivity (`foot_{L,R}`, `heel_{L,R}`, `shin_{L,R}`) applies across the union of `floor_pins` and `surface_pins`.
- Reject self-targeting (`hand_L -> hand_L`, `hand_R -> hand_R`) and same-arm topological loops (`elbow_L -> forearm_L | hand_L`, `elbow_R -> forearm_R | hand_R`).
- Validate `weight` in `[0.0, 1.0]` and 3-element numeric `offset_m` / `position_m` / `size_m` arrays.

---

## 3. Landmark Geometry & Solver Math (Blender & TypeScript Parity)

### Canonical Landmark Table
Every `self_pins` target resolves directly from [rig-schema.json](file:///Users/dixon/code/anatomy-rig/schemas/rig-schema.json) bone head/tail world transforms in **Blender Canonical Space** (`+X` left, `-Y` forward, `+Z` up):

| Landmark | Anchor Reference Bone(s) | Nominal Position & Outward Normal |
| --- | --- | --- |
| `hand_{L,R}` | `hand_{side}.head`, `middle_01_{side}.head` | Palm grip center `0.6 * hand.head + 0.4 * middle_01.head` (matches `getPalmGripCenter` in [viewer.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/viewer.ts)); palmar normal `±Z` / grip axis |
| `forearm_{L,R}` | `forearm_{side}.head`, `forearm_twist_{side}.tail` | Segment midpoint + radial clearance `0.042 m` |
| `foot_{L,R}` | `midfoot_{side}.head`, `forefoot_{side}.head` | Dorsal instep midpoint + dorsal normal offset `0.032 m` |
| `ankle_{L,R}` | `hindfoot_{side}.head` | `hindfoot.head` + lateral/anterior malleolus clearance `0.042 m` |
| `shin_{L,R}` | `shin_{side}.head`, `shin_{side}.tail` | Segment midpoint + anterior/lateral tibial clearance `0.048 m` |
| `knee_{L,R}` | `patella_{side}.head` | `patella.head` + anterior patellar clearance `0.028 m` |
| `thigh_{L,R}` | `thigh_twist_{side}.head`, `thigh_twist_{side}.tail` | Distal-mid segment point + lateral/anterior clearance `0.072 m` |
| `hip_{L,R}` | `pelvis` world frame | Lateral iliac crest offset `[±0.145, 0.0, +0.040]` in `pelvis` space |
| `chest` | `spine_thoracic_mid` | Segment midpoint + anterior sternum offset `0.110 m` |
| `occiput` | `head` | Segment midpoint + posterior skull offset `0.095 m` |

### Generalized Analytical IK Primitives
1. **Generalized `solve_arm_ik`:** Extend existing `solve_arm_ik` in [compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py) and `solveArmIK` in [solver.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/solver.ts) (currently hardcoded to floor normal and thumb flattening) with:
   - `palm_normal: Vector` (default `(0, 0, 1)`), replacing hardcoded `col_x_h = (0, 0, -sx)` so palms orient naturally onto vertical walls, diagonal bars, or body surfaces;
   - `flatten_thumb: boolean` (default `true` for flat-floor/wall palms; `false` for `grab` / `bar` grip);
   - `target_is_palm_center: boolean` (shifts `wrist_target` by `-palm_offset` so palm center—not wrist joint—aligns cleanly onto bars, ankles, or opposite palms);
   - `weight: number` (`0..1`) SLERP blend between FK local arm rotations and solved IK rotations for smooth mid-clip transitions.
2. **Elbow-Target 1-Bone Upper-Arm IK (`solve_elbow_ik`):** For `elbow_L/R` effectors (`self_pins` or `wall` contact), rotate `upper_arm_{side}` + `upper_arm_twist_{side}` (preserving the 55/45 swing-twist split) so `forearm_{side}.head` tracks the target point along the shoulder arc, preserving authored forearm flexion and pronation (or aligning the forearm flush to a `wall` plane during wall angels).
3. **Tilted-Plane & Instep Leg IK (`solve_leg_ik` Generalization):** Parameterize `solve_leg_ik` / `keep_toes_flat` over an explicit contact plane `(origin, normal, forward)` instead of assuming `Z = 0` and world `+Z` up:
   - Supports `box` / `bench` top planes (elevated horizontal `Z = height_z`) and `slant_board` planes tilted by `slope_deg`;
   - Adds `"instep"` contact mode for rear-foot elevated exercises (`bulgarian-split-squat`), placing dorsal `midfoot` / `forefoot` onto the bench top surface while allowing rear knee flexion.
4. **Overhead Bar Hanging Root Solve:** When `hand_L/R` hold `"grip"` pins on an elevated `bar` apparatus without weight-bearing `foot_*` / `sit_bones` anchors, compute pelvis translation from the bar grip target minus the current FK shoulder-to-palm displacement vector. As elbow/shoulder flexion increases, the hands stay welded to the bar (`< 1 mm` drift) while the torso pulls upward toward the bar.
5. **Mutual Hand Clasp Ordering:** If `hand_L` targets `hand_R` (one-way), resolve `hand_R` first (FK or world pin), then lock `hand_L` onto `hand_R`'s palm center. If both target each other mutually, solve both hands to the midpoint of their FK palm centers with opposing palm normals.

### Deterministic 5-Stage Evaluation Pipeline
Both [compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py) and [solver.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/solver.ts) execute identical passes each frame:
1. **Interpolate:** Evaluate keyframe DOFs, `pelvis_offset_m`, and pin specs/weights (`floor_pins`, `surface_pins`, `self_pins`).
2. **Pre-Contact FK:** Clear non-Basis PSD shape keys, apply FK joint rotations/offsets (`macro_dofs`, `explicit_micro_union`, `coupled_rhythms`), and evaluate pre-contact PSD weights for accurate soft-tissue floor clearance.
3. **Pass 1 — World Anchors (`floor_pins` + `surface_pins`):** Resolve weight-bearing root shift (`sit_bones`, grounded legs, or hanging `bar` grip), then solve pinned legs and world/apparatus-pinned arms or elbows.
4. **Pass 2 — Self-to-Self Relational Contacts (`self_pins`):** Recompute posed world matrices so target landmarks reflect all grounded Pass-1 poses, then solve each active `self_pins` effector (`hand_L/R`, `elbow_L/R`) blended by `weight`.
5. **Pass 3 — Post-IK Finish:** Run plane-aware `keep_toes_flat`, `apply_patellar_glide`, and final `apply_pose_space_correctives` so all 8 `psd_*` morph targets match the final IK-solved joints.

### Manifest & Solver Diagnostics
- Export `apparatus`, `surface_pins`, and `self_pins` in `dist/motions/manifest.json` (`MotionEntry` / `MotionPhase`) for lossless Studio loading.
- Extend `PoseDiagnostics` in [solver.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/solver.ts) with `selfPinErrorM` and `surfacePinErrorM` (max residual contact distance across active pins) surfaced as live Studio status pills.

---

## 4. Procedural Apparatus Rendering & Studio UX

### Procedural Three.js Props ([viewer.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/viewer.ts))
Alongside existing `barbell` and `trx` props, `updateProps()` renders `motion.apparatus` entries inside `this.propGroup` (converted from Blender Canonical Space to glTF Y-up via `C_zup_to_yup`: `(x, z, -y)`), toggled cleanly by the **Show Props** setting:
- `bench`: matte charcoal padded top + dark powder-coated support frame.
- `box`: chamfered matte plyo box sized to `size_m`.
- `wall`: translucent frosted architectural plane with subtle grid ticks so orbiting behind the wall never obscures the figure.
- `bar`: brushed matte steel pull-up bar with minimal vertical posts outside the grip span.
- `slant_board`: extruded wedge geometry matching `slope_deg` and `size_m`.

### Motion Studio Controls ([studio.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/studio.ts))
- **Self Pins Block** (inside Pelvis & Contacts): quick rows for `L Hand`, `R Hand`, `L Elbow`, `R Elbow` with target selector, `Grab | Palm | Touch` mode toggle, `weight` slider (`0.00–1.00`), and `[X, Y, Z]` fine offset nudge. Respects **L/R Symmetry** automatically (e.g., pinning `hand_L -> ankle_R` mirrors `hand_R -> ankle_L`).
- **Apparatus & Surface Pins Blocks:** **Apparatus (Motion)** adds/renames/removes (`bench`, `box`, `wall`, `bar`, `slant_board`) props with live `Pos [X, Y, Z]`, `Size [W, D, H]`, `Yaw`, and `Slope` inputs (pruning orphaned `surface_pins` on removal); **Surface Pins (Keyframe)** pins effectors to any apparatus with optional `contact`, `weight` slider (`0.00–1.00`), optional `Custom Offset (m)` `[X, Y, Z]` toggle, **Apply to All**, **L/R Symmetry**, and bidirectional conflict cleanup against `floor_pins` / `self_pins`.

---

## 5. Implementation Slices & Verification Gates

Deliver Phase 6 across three vertical slices:

### Slice 1 — Self-to-Self Relational Pins (`self_pins`) + Generalized Arm/Elbow IK
- **Files:** `schemas/motion-schema.json`, `scripts/validate.py`, `scripts/compile_motion.py`, `viewer/src/solver.ts`, `viewer/src/viewer.ts`, `viewer/src/index.ts`, `viewer/src/studio.ts`, `viewer/src/style.css`, `scripts/verify_rig.py`, `docs/authoring-motions.md`, plus 2 new relational demo motions:
  - `motions/worlds-greatest-stretch.json` (deep lunge with opposite hand floored, working elbow reaching to instep via `elbow -> foot`, then thoracic rotation open).
  - `motions/seated-shin-grab-stretch.json` (seated/cross-body shin-grab twist keeping hand anchored to opposite shin/ankle while the torso rotates).
- **Verification Gate:**
  - `make test` (`ALL_RIG_VERIFICATIONS_PASSED`) asserting `< 15 mm` self-pin contact residuals on new demos.
  - `make viewer-build && make viewer-lib` exit `0`.
  - `make test-parity` passes across all motions (`< 3.0 mm` pos, `< 1.0 deg` rot, `< 0.02` PSD).

### Slice 2 — Parametric Apparatuses, Surface Pins (`apparatus` + `surface_pins`) & Procedural Props
- **Files:** `schemas/motion-schema.json`, `scripts/validate.py`, `scripts/compile_motion.py`, `viewer/src/solver.ts`, `viewer/src/viewer.ts`, `scripts/verify_rig.py`, plus 4 new apparatus demo motions:
  - `motions/bulgarian-split-squat.json` (rear instep pinned to `bench`, front foot pinned to `Z = 0`).
  - `motions/pull-up.json` (both hands gripped to overhead `bar` with hanging pelvis pull).
  - `motions/wall-angels.json` (elbows and wrists gliding along vertical `wall` plane).
  - `motions/slant-board-squat.json` (feet pinned to 20° `slant_board` wedge).
- **Verification Gate:**
  - `make test` asserting bench instep contact, pull-up bar grip drift `< 2 mm`, wall-angel plane clearance, and slant-board sole alignment.
  - `make viewer-build && make viewer-lib && make test-parity` all exit `0`.

### Slice 3 — Studio Apparatus & Surface Pin Authoring UI
- **Files:** `viewer/src/studio.ts`, `viewer/src/style.css`, `docs/authoring-motions.md`.
- **Verification Gate:**
  - Real-time 60 fps apparatus resizing/repositioning, surface pin editing, and `Save Draft` / `Save & Bake` round-trip verified; `make test`, `make viewer-build`, `make viewer-lib`, and `make test-parity` all exit `0`.
