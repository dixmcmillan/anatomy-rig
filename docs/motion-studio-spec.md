# Phase 4 Spec: Real-Time Browser Pose & Motion Studio (`anatomy-rig`)

**Status:** Implemented (Slices 1–3 Complete)  
**Target Branch:** `main`  
**Related Contracts:** [rig-schema.json](file:///Users/dixon/code/anatomy-rig/schemas/rig-schema.json), [motion-schema.json](file:///Users/dixon/code/anatomy-rig/schemas/motion-schema.json), [compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py), [viewer.ts](file:///Users/dixon/code/anatomy-rig/viewer/src/viewer.ts)

---

## 1. Overview, Goals & Non-Goals

### Problem Statement
Authoring and adapting exercises currently follows an offline loop: edit JSON in `motions/<slug>.json`, run headless Blender (`make compile-motions` / `make test`), and inspect the baked `.glb` in the viewer. While accurate for universal exports (Three.js/Fable and Godot), coaching iterations—dialing in pelvic tuck, stance width, elbow flare, neck neutrality, timing, and muscle highlights—need **60 fps interactive manipulation** with immediate visual feedback.

### Goals
1. **Real-Time Browser Authoring (60 fps):** Evaluate any keyframe or animated movement live in Three.js directly on `dist/base-figure.glb` using an in-browser TypeScript port of our kinematic & IK solver (`viewer/src/solver.ts`).
2. **Zero Solver Divergence:** Match [compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py) within strict numerical tolerances across all 15 compiled motions (`make test` + automated Blender parity check), guaranteeing that what coaches sculpt in the browser exports identically from Blender.
3. **Coaching-First Studio UI:** Provide a clean `View | Studio` toggle in the standalone viewer (`viewer/`) with grouped macro/micro sliders, **L/R Symmetry Lock**, phase cue & timing editing, one-click muscle zone painting, and variation cloning (`Duplicate`).
4. **Fast Local Round-Trip:** Persist edits cleanly to `motions/*.json` during `vite dev` with server-side `validate.py` checks and single-clip Blender compilation (`~1s` per clip) for final `.glb` distribution.
5. **Embeddable Runtime Capability:** Expose live solver evaluation through [MovementViewer](file:///Users/dixon/code/anatomy-rig/viewer/src/viewer.ts) so future Fable/web integrations can adjust movement ROM (regressions/progressions) dynamically.

### Non-Goals (Phase 4)
- 3D viewport gizmo/drag handles in canvas space (anatomy sliders + symmetry lock give cleaner, clinically constrained control without breaking ROM).
- Video/mocap retargeting UI (`scripts/retarget_*.py` remains a separate track).
- Mesh sculpting, weight painting, or skin/material editing (remains in [build_rig.py](file:///Users/dixon/code/anatomy-rig/scripts/build_rig.py)).

---

## 2. Architecture & Blender Parity Contract

### Canonical Coordinate Bridging
[compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py) solves every pose in **Blender Canonical Space** (`+X` left, `-Y` anterior, `+Z` up), whereas Three.js imports `base-figure.glb` (`export_yup=True`) in **glTF Y-up Space** (`+X` left, `+Y` up, `+Z` anterior).

To eliminate sign confusion across `viewer/src/solver.ts` and [compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py):
1. **Solve in Blender Canonical Space in TypeScript:** `viewer/src/solver.ts` implements all easing, macro/micro DOF expansion, coupled rhythms, world-axis compositions, `solveLegIK`, `solveArmIK`, `keepToesFlat`, `applyPatellarGlide`, `applyPoseSpaceCorrectives`, and floor contact pinning identically in Blender `(X, Y, Z)` coordinates.
2. **Extract Rest Geometry from `base-figure.glb` + `rig-schema.json`:**
   - Transform glTF Y-up world coordinates/vectors to Blender Z-up via the rigid rotation:
     ```ts
     // v_blender = C_yup_to_zup * v_gltf  =>  (x, -z, y)
     // v_gltf    = C_zup_to_yup * v_blender => (x, z, -y)
     ```
   - Capture each of the 90 bones' rest local `(restPos, restQuat)` and rest world matrix (`M_rest_bl` via `C_yup_to_zup`) once when `base-figure.glb` loads. Read bone `head`/`tail` lengths directly from `rig-schema.json` (`l1`, `l2`) so no rest numbers are hardcoded in TypeScript.
3. **Apply Solved Local Deltas Directly to Three.js `THREE.Bone`s:**
   - For rotation-only bones: `bone.quaternion = restQuat * q_pose_local`.
   - For translated bones (`pelvis`, `patella_L`, `patella_R`): `bone.position = restPos + (restQuat * loc_pose_local)`.
   - Write the 8 corrective blend weights (`psd_shoulder_flex_{L,R}`, `psd_shoulder_abd_{L,R}`, `psd_hip_flex_{L,R}`, `psd_knee_flex_{L,R}`) directly onto `SkinnedMesh.morphTargetInfluences` using `morphTargetDictionary`.

### Single Source of Truth Schema Sync
Update [Makefile](file:///Users/dixon/code/anatomy-rig/Makefile) (`sync-viewer-assets`) to copy `schemas/rig-schema.json` into `dist/rig-schema.json` and `viewer/public/assets/rig-schema.json` alongside `manifest.json` and `muscle-mask.png`. Both standalone `viewer/` and `RigSolver` load `rig-schema.json` dynamically for bone tables, DOF specs, ROM limits, `macro_dofs`, `ik_dofs`, `coupled_rhythms`, and `biomechanics`.

### Fast CPU Skinning Probe for `floor` and `hands_and_feet`
Both `ground_contact: "floor"` (frame-by-frame lowest mesh point) and `ground_contact: "hands_and_feet"` (initial `t = 0.0` calibration of `quad_lock` `forefoot_mid` and per-hand `wrist.z` flush to `Z = 0`) depend on deformed mesh vertices:
- When `base-figure.glb` loads, pre-extract vertex rest positions, 4-bone `skinIndex`/`skinWeight` attributes, and dominant bone-group buckets (`footVerts`, `handVerts_L`, `handVerts_R`, and a sampled/convex outer-hull subset or all 10,525 vertices).
- Evaluate linear-blend skinning (LBS) on the target vertex subset in pure Float32 math (`computeContactMinZ`) in Blender space without touching GPU readbacks (< 0.15 ms/frame on a modern laptop).
- Cache `stance_lock` (`both_feet`, `left_foot`, `right_foot`) and `quad_lock` (`hands_and_feet`) for the active motion draft; automatically recompute anchors whenever `ground_contact` changes or keyframe `t = 0.0` DOFs/offsets are edited.

---

## 3. Runtime Solver & Viewer Library API

### `viewer/src/solver.ts` (`RigSolver`)
```ts
export interface MotionKeyframe {
  t: number;
  label?: string;
  cue?: string;
  easing?: "smooth" | "linear" | "ease_in" | "ease_out";
  heading_deg?: number; // continuous world yaw, positive left, defaults to zero
  pelvis_offset_m?: [number, number, number];
  dofs: Record<string, number>;
  active_muscles?: MuscleActivation;
}

export interface MotionDocument {
  id: string;
  name: string;
  description?: string;
  fps: number;
  duration_s: number;
  loop?: boolean;
  ground_contact?: GroundContactMode;
  category?: MotionCategory;
  equipment?: string[];
  focus?: string[];
  difficulty?: MotionDifficulty;
  tags?: string[];
  prop?: MotionProp;
  recommended_views?: CameraPreset[];
  muscles?: MuscleActivation;
  keyframes: MotionKeyframe[];
}

export interface PoseDiagnostics {
  minFloorZ: number;
  handDriftM: number;
  footDriftM: number;
  forearmTiltDeg: { L: number; R: number };
  legStretch: { L: number; R: number };
  armStretch: { L: number; R: number };
  clampedDofs: string[];
}
```
Core methods on `RigSolver`:
- `captureAnchors(motion: MotionDocument): MotionAnchors` — builds `stance_lock` or `quad_lock` from keyframe `t = 0.0`.
- `sampleMotionAt(motion: MotionDocument, t: number): SampledPose` — interpolates keyframes, expands `macro_dofs`, applies `explicit_micro_union` override rules, and triggers `coupled_rhythms`.
- `applyMotionAt(motion: MotionDocument, anchors: MotionAnchors, t: number): PoseDiagnostics` — updates all Three.js `Bone`s, `morphTargetInfluences`, and returns live contact/drift telemetry.
- `applyPose(dofs, pelvisOffset, groundContact): PoseDiagnostics` — direct single-pose evaluation useful for both Studio scrubbing and runtime clinical widgets.

### `viewer/src/viewer.ts` (`MovementViewer`)
Add non-breaking authoring methods while keeping baked `.glb` playback (`loadMotion(id)`) as default in `View` mode:
- `loadMotionDraft(motion: MotionDocument): Promise<void>` — switches the scene from baked `AnimationMixer` to `base-figure.glb` + live `RigSolver`, captures anchors, renders `t = 0`, and updates props (`barbell` / `trx`) + muscle shader uniforms.
- `updateMotionDraft(motion: MotionDocument, options?: { preserveTime?: boolean; recomputeAnchors?: boolean }): void` — applies an edited `MotionDocument` immediately on slider input (zero asset reload), preserving camera orbit, scrub time, active muscles, and prop alignment.
- `exitDraftMode(): Promise<void>` — restores standard manifest `.glb` playback.
- Expose live `PoseDiagnostics` inside `onFrameState` / `getDiagnostics()` so Studio can display floor contact and forearm/stance warnings in real time.

---

## 4. Coaching-First Studio UX

Designed specifically around how a trainer refines client demonstrations (e.g., adjusting squeeze, tuck, elbow path, neck line, and cue copy cleanly without raw JSON):

### Layout & Mode Switch
- **Topbar Segmented Toggle (`View | Studio`):** Keeps client/embed playback clean in `View` mode; `Studio` swaps or unlocks authoring controls without hiding the 3D canvas or camera presets.
- **Left Library Sidebar (Enhanced in Studio):**
  - Existing search + category/equipment filters plus **Clone to Studio** button on every card and **`+ New Motion`** (starts from neutral standing, floor plank, or 90/90 preset).
  - Compact **Metadata Drawer** (`id` slug, `name`, `description`, `ground_contact`, `category`, `equipment`, `focus`, `difficulty`, `prop`, `tags`).

### Bottom Keyframe Timeline Bar
- Scrubber track (`0.00s .. duration_s`) showing diamond keyframe handles labeled by phase (`High Plank Setup`, `Mid-Descent`, etc.).
- Controls: **`+ Keyframe`** (samples current pose/muscles cleanly at playhead `t`), **`Duplicate`**, **`Delete`**, **`Loop End = Start`** (one-click copies `t = 0` DOFs/muscles to `t = duration_s` for seamless loops), editable **Duration (`s`)**, **Keyframe Time (`t`)**, **Easing**, **Phase Label**, and **Coaching Cue** text box.

### Right Inspector Panel (In Studio Mode)
1. **Symmetry & Live Diagnostics Header:**
   - **L/R Symmetry Lock** toggle (ON by default): adjusting any `*_L` slider automatically mirrors `*_R` cleanly; uncheck for unilateral exercises (`hip-car`, `split-squat`, `shoulder-car`).
   - Live status pills from `PoseDiagnostics`: e.g., `Floor Z: 0.0 mm`, `Hand Lock: 0.1 mm`, `L/R Forearm Tilt: 8°`, `Stretch OK` (turns amber if IK nears 0.995 stretch clamp).
2. **Macro-First Joint Controls (Grouped into 5 Anatomical Accordions):**
   - **Pelvis & Stance/Ground:** `ground_contact`, `heading_deg` (signed numeric input), `pelvis_offset_m` `[X, Y, Z]`, `pelvis_anterior_tilt`, `pelvis_lateral_tilt`, `pelvis_rotation_left`, `foot_roll_L/R`.
   - **Spine & Neck:** macro `spine_*`, `lumbar_*`, `thoracic_*`, `neck_*` (`+ Expand Micro Segments` reveals individual vertebral segments `thoracic_lower/mid/upper`, `head_*`).
   - **Shoulders & Arms:** `clavicle_*`, `scapula_*`, `shoulder_flexion/abduction/external_rotation`, `elbow_flexion`, `forearm_pronation`, `wrist_*`, plus macro hand shaping (`hand_grip`, `hand_fist`, `hand_pinch`, `hand_spread`, `+ Expand Fingers`).
   - **Hips & Knees:** `hip_flexion/abduction/external_rotation`, `knee_flexion`, `tibial_external_rotation`.
   - **Feet & Toes:** `ankle_dorsiflexion/inversion`, `foot_arch_dome`, `toe_extension`, `toe_curl`, `toe_splay` (`+ Expand Individual Toes`).
   - Each slider reads `[min_deg, max_deg]` from `rig-schema.json`, displays degree readout, supports double-click / `×` reset to `0°`, and distinguishes authored DOFs vs. defaulted/coupled values.
3. **Muscle Highlight Painter (`Primary` / `Secondary`):**
   - Visual grouped pill list (reusing `muscle_zones` groups); clicking cycles **Off → Primary (coral) → Secondary (amber) → Off** immediately on the shader at the active keyframe, with an **`Apply Muscles to Whole Motion`** shortcut.
4. **History & Export Bar:**
   - In-memory **Undo / Redo** stack (`Cmd/Ctrl+Z`, `Cmd/Ctrl+Shift+Z`) on the `MotionDocument`.
   - **`Reset`**, **`Save Draft`**, **`Save & Bake GLB`**, **`Import JSON`**, and **`Export JSON`**.

---

## 5. Local Dev Persistence & Single-Clip Compilation

### Single-Clip Compiler Support ([compile_motion.py](file:///Users/dixon/code/anatomy-rig/scripts/compile_motion.py))
Add optional CLI flag `--only <motion_id>`:
- Compiles only `motions/<motion_id>.json` -> `dist/motions/<motion_id>.glb` (`~0.8–1.2s`).
- Preserves existing entries in `dist/motions/manifest.json`, updating or inserting only `<motion_id>` sorted alphabetically by ID.
- Full `make compile-motions` continues to rebuild all clips from scratch.

### Dev-Only Vite Middleware (`viewer/vite.config.ts`)
Enabled strictly in `serve` mode (never bundled into `vite build` or `vite build:lib`):
- `GET /api/motions/:id` — validates slug (`^[a-z0-9-]+$`), reads `../motions/:id.json`, returns raw semantic keyframes cleanly (avoiding lossy manifest round-trips).
- `PUT /api/motions/:id` — validates slug and JSON payload via Python `validate_motion(...)` in memory before atomically writing `../motions/:id.json`; returns HTTP `400` with exact validation error list on any invalid DOF/ROM/muscle ID.
- `POST /api/motions/:id/bake` — spawns `blender --background --python-exit-code 1 --python ../scripts/compile_motion.py -- --rig ../dist/base-figure.blend --schema ../schemas/rig-schema.json --motions-dir ../motions --out-dir ../dist/motions --only :id`, copies the updated `.glb` + `manifest.json` into `viewer/public/assets/motions/`, and returns timing/log JSON.
- Guardrails: if Vite dev middleware is unavailable (e.g., static preview or embedded host), Studio disables server Save/Bake buttons cleanly and falls back to `Download JSON` / `Import JSON`.

---

## 6. Implementation Slices & Verification Gates

Deliver Phase 4 across three testable vertical slices:

### Slice 1 — Live TypeScript Kinematic Solver & Blender Parity Suite
- **Files:** `Makefile`, `viewer/src/solver.ts`, `viewer/src/viewer.ts`, `viewer/src/index.ts`, `scripts/verify_solver_parity.mjs`
- **Verification Gate:**
  - `make build` syncs `dist/rig-schema.json` into `viewer/public/assets/rig-schema.json`.
  - Automated Node script `scripts/verify_solver_parity.mjs` loads `dist/base-figure.glb`, `dist/rig-schema.json`, and every `motions/*.json` + compiled `dist/motions/*.glb`, sampling key timestamps across all 15 motions (covering `both_feet`, `left_foot`, `floor`, `hands_and_feet`, `none`, `foot_roll`, `tibial_external_rotation`, `patellar_glide`, `hand_fist/pinch/grip`, `thoracic`, and `psd_*` shape keys):
    - World bone head position delta `< 3.0 mm` across all 90 bones.
    - World bone orientation delta `< 1.0 deg` across all 90 bones.
    - Corrective morph weight delta `< 0.02` across all 8 `psd_*` shape keys.
  - `make viewer-build && make viewer-lib` exit `0`.

### Slice 2 — Coaching-First Studio Authoring UI
- **Files:** `viewer/src/studio.ts`, `viewer/index.html`, `viewer/src/main.ts`, `viewer/src/style.css`
- **Verification Gate:**
  - `make viewer-build && make viewer-lib` exit `0`.
  - Interactive browser check (when requested) confirming live slider responsiveness on `push-up` (thigh squeeze, posterior tuck, neck flexion, elbow flare), L/R symmetry lock, keyframe CRUD, cue editing, muscle zone toggling, Undo/Redo, and JSON export/import.

### Slice 3 — Local Save & Single-Clip Blender Bake Integration
- **Files:** `scripts/compile_motion.py`, `viewer/vite.config.ts`, `viewer/src/studio.ts`, `docs/authoring-motions.md`
- **Verification Gate:**
  - Save an edit via `PUT /api/motions/<slug>`, trigger `POST /api/motions/<slug>/bake`, confirm ~1s single-clip bake updates `dist/motions/<slug>.glb` + `manifest.json` + `viewer/public/assets/`, and confirm `make test` passes with all 15 motions green.
