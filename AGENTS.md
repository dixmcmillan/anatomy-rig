# anatomy-rig: Agent & Orchestrator Contract

Standalone biomechanical 3D rig, semantic movement compiler, and embeddable viewer (glTF 2.0 `.glb` outputs consumable by Three.js/Fable and Godot).

## Single Sources of Truth

- `schemas/rig-schema.json`: canonical bones, anatomical DOFs, axis sign conventions, physiological ROM limits, coupled rhythms (e.g., scapulohumeral), and muscle-zone IDs.
- `schemas/motion-schema.json`: contract for every `motions/*.json` file.
- `Makefile`: reproducible build & validation entrypoints (`make validate`, `make build`, `make viewer-build`).

Treat these three files as the interface boundary across workstreams. Any change to bone names, DOF names, or muscle-zone IDs starts in `schemas/rig-schema.json` and must leave `make build` green.

## Context Pointers

- **Authoring or editing a movement (`motions/*.json`)**: read `docs/authoring-motions.md` before writing keyframes.
- **Modifying the Blender rig, mesh, muscle zones, or swapping in MPFB2/Z-Anatomy**: read `docs/rig-architecture.md` first.
- **Integrating with Fable or Godot**: consume `viewer/src/viewer.ts` (`MovementViewer` public API) or load `dist/motions/*.glb` directly.
- **Building or extending the real-time Motion Studio & TypeScript solver (`viewer/`)**: read `docs/motion-studio-spec.md` first.
- **Building or extending relational constraints (`self_pins`, `apparatus`, `surface_pins`)**: read `docs/relational-constraints-spec.md` first.

## Movement reviews

When asked to work on review comments, run `python3 scripts/reviews.py list` in this clone. It uses the configured shared queue when enabled. If unreachable, report the connection error and keep the queue selection unchanged. Group open comments by motion, starting with high priority. Use the saved time, phase and camera for context. Keep private notes out of tracked files, commits and PRs. After verifying a fix, run `python3 scripts/reviews.py ready <comment-id> ...` for just the addressed comments. Leave resolution to the reviewer. See [Review movements](README.md#review-movements).

## Parallel Workstreams (Orchestrator Guidance)

Once `schemas/rig-schema.json` is fixed for a milestone, these tracks are independent and safe to delegate in parallel worktrees:
1. **Motion Authoring** (`motions/*.json`): author anatomical keyframes + muscle activation cues; verified by `make validate` and `make compile-motions`.
2. **Rig / Mesh Upgrade** (`scripts/build_rig.py`, `rig/`): refine geometry, skinning, corrective shape keys, or MPFB2/Z-Anatomy import while preserving bone names and muscle-zone material slots from `schemas/rig-schema.json`.
3. **Mocap Retargeting** (`scripts/retarget_*.py`): convert BVH/OpenCap/LiDAR captures into `motions/*.json` or baked `.glb` clips matching the canonical skeleton.
4. **Viewer & Host Integration** (`viewer/`): camera presets, scrubbing UI, shader highlights, and Fable/WebView bindings against `dist/motions/manifest.json`.

## Completion Criteria

- Schema or motion edits: `make validate` exits `0` with zero ROM or unknown-ID errors.
- Motion pose edits: the figure looks like a person a coach has just positioned. Natural setup comes first and clean contact numbers second, so prefer shallow contact over an unnatural arm, neck or trunk.
- Whole-body posture or support changes (head support, trunk shape, where limbs rest): show the maintainer rendered options and get a pick before applying the change across clips or merging it.
- Rig or compiler edits: `make build` regenerates `dist/base-figure.glb` and all `dist/motions/*.glb` cleanly via headless Blender.
- Viewer edits: `make viewer-build` passes TypeScript checking and Vite bundling with zero errors.

## Public OSS Hygiene & Privacy Airlock

This repository is public OSS. Treat every motion file (`motions/*.json`), description, coaching cue, PR, issue, and commit message as public:

- When a movement is motivated by a private coaching session or client case, generalize the exercise name, description, phase cues, and commit/PR text into neutral clinical biomechanics before writing anything here.
- Never include client names, personal emails, session transcript quotes, private domains, or references to private downstream repositories, issues, PRs, or internal coaching docs.

## Downstream Publishing Contract

See [`docs/publishing.md`](docs/publishing.md) for full release steps. `anatomy-rig` exposes two versioned artifacts consumed by downstream apps (such as Coach OS):

1. **R2 Static Asset Bundle (`dist/` -> `/v<version>/`)**: `base-figure.glb`, `muscle-mask.png`, `motions/*.glb`, and slim runtime `motions/manifest.json` published via `R2_BUCKET=anatomy-rig-assets make publish-assets`.
   - **Motion-only additions** (new or updated `motions/*.json` using existing schema DOFs, props, and viewer features) only need a bumped `viewer/package.json` version, `make build && make test && make test-parity`, an R2 asset upload, and an asset-base-URL bump downstream: no npm release or downstream viewer code change is required.
2. **npm Package (`anatomy-rig-viewer`)**: embeddable Three.js viewer + Three-free `anatomy-rig-viewer/registry` subpath (`viewer/dist-lib/`).
   - **Engine/schema/prop additions** (changes to `viewer/`, `anatomy-rig-viewer/registry`, shaders, camera presets, or new accessory/apparatus types) also require publishing a new `anatomy-rig-viewer` version to npm (`cd viewer && npm ci && npm run build:lib && npm test && npm publish --access public`) and bumping the dependency downstream.
