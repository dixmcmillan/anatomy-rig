# anatomy-rig

An open-source, biomechanics-first 3D anatomical rig, semantic movement compiler, and interactive viewer designed for movement coaching and education.

## Architecture

This repository separates **anatomy**, **motion**, and **presentation** along strict JSON and glTF 2.0 (`.glb`) contracts so outputs work identically in web/Fable apps (via Three.js) and native apps (via Godot):

```
schemas/rig-schema.json     ──► scripts/build_rig.py (Blender)     ──► dist/base-figure.glb
motions/*.json (semantic)   ──► scripts/compile_motion.py (Blender) ──► dist/motions/*.glb + manifest.json
dist/motions/*              ──► viewer/ (Three.js / Fable interop) or Godot
```

### Why Semantic Anatomical DOFs?
Instead of authoring raw 3D quaternions, movements are expressed in clinical joint angles (`hip_flexion_L: 105`, `shoulder_flexion_R: 165`, `ankle_dorsiflexion_L: 24`) validated against physiological ROM limits in `schemas/rig-schema.json`. Coupled joint mechanics—like scapulohumeral rhythm during overhead arm elevation and automatic ground-contact pelvis positioning—are applied during compilation. This enables:
1. **Agent-authored animations** from natural-language movement descriptions.
2. **Clean mocap/LiDAR retargeting** onto the same canonical skeleton.
3. **Dynamic muscle-zone highlighting** at runtime without re-rendering videos.

## Quickstart

Requirements: **Blender** (`blender` on PATH), **Python 3.10+**, **Node 20+**.

```bash
make viewer-install
make build          # validate schemas -> build rig in Blender -> compile sample motions
make test           # run headless Blender biomechanical regression checks
make viewer-dev     # launch interactive 3D viewer at http://localhost:5173
make viewer-lib     # build embeddable ESM Three.js library + TypeScript declarations
```

## Host Integrations

- **Three.js / Browser / WebView Library**: [`viewer/src/index.ts`](viewer/src/index.ts) exports `MovementViewer`, `mountMovementViewer`, and `attachPostMessageBridge` (built to `viewer/dist-lib/` via `make viewer-lib`).
- **Fable 4**: [`integrations/fable/README.md`](integrations/fable/README.md) (`AnatomyRigViewer.fs` bindings).
- **Godot 4**: [`integrations/godot/README.md`](integrations/godot/README.md) (`GLTFDocument` loader + lossless `muscle_highlight.gdshader`).

## Licensing Note

Code, schemas, and generated procedural mannequin geometry in this repository are open-source. When upgrading the visual surface mesh in Phase 2:
- **MPFB2 / MakeHuman** base meshes are **CC0** (public domain).
- **Z-Anatomy / BodyParts3D** meshes are **CC BY-SA 4.0** (commercial use allowed; keep derivative 3D assets under CC BY-SA 4.0 with attribution).
- Avoid bundling **SMPL / SMPL-X** meshes directly in commercial-use open-source distributions (their default license is non-commercial research only); retarget joint rotations onto your own CC0/CC BY-SA rig instead.
