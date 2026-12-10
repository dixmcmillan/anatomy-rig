# anatomy-rig — Agent & Orchestrator Contract

Standalone biomechanical 3D rig, semantic movement compiler, and embeddable viewer (glTF 2.0 `.glb` outputs consumable by Three.js/Fable and Godot).

## Single Sources of Truth

- `schemas/rig-schema.json` — canonical bones, anatomical DOFs, axis sign conventions, physiological ROM limits, coupled rhythms (e.g., scapulohumeral), and muscle-zone IDs.
- `schemas/motion-schema.json` — contract for every `motions/*.json` file.
- `Makefile` — reproducible build & validation entrypoints (`make validate`, `make build`, `make viewer-build`).

Treat these three files as the interface boundary across workstreams. Any change to bone names, DOF names, or muscle-zone IDs starts in `schemas/rig-schema.json` and must leave `make build` green.

## Context Pointers

- **Authoring or editing a movement (`motions/*.json`)**: read `docs/authoring-motions.md` before writing keyframes.
- **Modifying the Blender rig, mesh, muscle zones, or swapping in MPFB2/Z-Anatomy**: read `docs/rig-architecture.md` first.
- **Integrating with Fable or Godot**: consume `viewer/src/viewer.ts` (`MovementViewer` public API) or load `dist/motions/*.glb` directly.
- **Building or extending the real-time Motion Studio & TypeScript solver (`viewer/`)**: read `docs/motion-studio-spec.md` first.
- **Building or extending relational constraints (`self_pins`, `apparatus`, `surface_pins`)**: read `docs/relational-constraints-spec.md` first.

## Parallel Workstreams (Orchestrator Guidance)

Once `schemas/rig-schema.json` is fixed for a milestone, these tracks are independent and safe to delegate in parallel worktrees:
1. **Motion Authoring** (`motions/*.json`) — author anatomical keyframes + muscle activation cues; verified by `make validate` and `make compile-motions`.
2. **Rig / Mesh Upgrade** (`scripts/build_rig.py`, `rig/`) — refine geometry, skinning, corrective shape keys, or MPFB2/Z-Anatomy import while preserving bone names and muscle-zone material slots from `schemas/rig-schema.json`.
3. **Mocap Retargeting** (`scripts/retarget_*.py`) — convert BVH/OpenCap/LiDAR captures into `motions/*.json` or baked `.glb` clips matching the canonical skeleton.
4. **Viewer & Host Integration** (`viewer/`) — camera presets, scrubbing UI, shader highlights, and Fable/WebView bindings against `dist/motions/manifest.json`.

## Completion Criteria

- Schema or motion edits: `make validate` exits `0` with zero ROM or unknown-ID errors.
- Rig or compiler edits: `make build` regenerates `dist/base-figure.glb` and all `dist/motions/*.glb` cleanly via headless Blender.
- Viewer edits: `make viewer-build` passes TypeScript checking and Vite bundling with zero errors.
