# CC0 MPFB2 Rig Source (`rig/mpfb_body_cc0.json.gz`)

This directory holds the prepared CC0 human body geometry, UVs, remapped 90-bone skin weights, and surface muscle-zone classifier consumed by [`scripts/build_rig.py`](../scripts/build_rig.py).

## Provenance & Licensing

- **Upstream source**: MakeHuman / **MPFB2** (`MakeHuman Plugin For Blender 2`) standard data files:
  - `3dobjs/base.obj` (19,158 total vertices including helper/joint-cube geometry; 13,380 raw `body` vertices / 13,378 quad faces before neutral mannequin head replacement)
  - `mesh_metadata/basemesh_vertex_groups.json`
  - `rigs/standard/rig.default.json` (163-bone standard rig definition)
  - `rigs/standard/weights.default.json` (163-bone vertex weights)
  - `targets/` (neutral flat-chested athletic young-adult blend):
    - `macrodetails/african-male-young.target.gz` (`1/3`)
    - `macrodetails/asian-male-young.target.gz` (`1/3`)
    - `macrodetails/caucasian-male-young.target.gz` (`1/3`)
    - `macrodetails/universal-male-young-averagemuscle-averageweight.target.gz` (`0.55`)
    - `macrodetails/universal-male-young-maxmuscle-averageweight.target.gz` (`0.25`)
    - `macrodetails/universal-male-young-averagemuscle-minweight.target.gz` (`0.20`)
    - `pelvis/bulge-decr.target.gz` (`1.0`)
    - `torso/measure-shoulder-dist-decr.target.gz` (`0.35`)
    - `arms/measure-upperarm-length-decr.target.gz` (`0.36`)
    - `arms/measure-lowerarm-length-decr.target.gz` (`0.74`)
    - `hands/l-hand-scale-decr.target.gz` / `hands/r-hand-scale-decr.target.gz` (`0.62`)
    - `hands/l-hand-fingers-distance-decr.target.gz` / `hands/r-hand-fingers-distance-decr.target.gz` (`0.45`)
    - `neck/measure-neck-height-decr.target.gz` (`0.40`)
- **License**: **CC0 1.0 Universal (Public Domain)** — safe for unrestricted commercial and open-source distribution.

## Neutral Standing Alignment & Sculpted Mannequin Head

[`scripts/prepare_mpfb_source.py`](../scripts/prepare_mpfb_source.py) converts MakeHuman's OBJ space `(X, Y_up, Z_fwd)` into Blender Z-up space `(X, -Z, Y - y_min)`, scales to `1.75 m`, builds the 163-bone MPFB rig, poses the A-pose into exact anatomical neutral standing matching [`schemas/rig-schema.json`](../schemas/rig-schema.json) v2.0.0, and swaps the detailed MPFB head above the 42-vertex anatomical mid-neck quad ring (`Z ≈ 1.503–1.558 m`) for a C1-tangent-matched SDF-raycast featureless ovoid mannequin head with defined chin/jawline:

- **Legs**: rotated straight down along `-Z`, feet kept flat on `Z = 0.0000 m` facing `-Y`.
- **Arms**: hanging naturally (`11°` lateral upper arm, `8°` lateral forearm), palms facing medially (`∓X`) with thumbs forward (`-Y`) and hand-to-thigh X clearance `> 0.025 m` (`0.0422 m`).
- **Topology & UVs**: watertight mannequin surface (`10,525` vertices, `10,544` quad/tri faces, `0` boundary edges) with non-overlapping body UVs (`U=[0.009, 0.763]`) and sculpted head UVs placed cleanly in `U=[0.785, 0.975]`.

## 163 -> 90 Bone Weight Mapping

All 163 MPFB weights are remapped onto the 90 canonical bones in [`schemas/rig-schema.json`](../schemas/rig-schema.json), truncated to **top-4 weights per vertex**, and normalized to sum to `1.0`:

| MPFB Source Bone(s) | Canonical Target Bone(s) | Rule / Partition |
|---|---|---|
| *(none)* | `root` | Always receives `0` weights |
| `pelvis.L`, `pelvis.R`, `root` | `pelvis` | Direct sum |
| `spine05`, `spine04` | `spine_lumbar_lower` | Direct sum |
| `spine03` | `spine_lumbar_upper` | Direct sum |
| `spine02`, `spine01`, `breast.L`, `breast.R` | `spine_thoracic_{lower,mid,upper}` | Smooth linear Z-partition across `[1.155, 1.262]`, `[1.262, 1.370]`, `[1.370, 1.478]` with `2.5 cm` cross-fade bands at `1.262` and `1.370` |
| `neck01` | `neck_lower` | Direct sum below 42-vert mid-neck ring (`Z ≈ 1.504–1.558 m`) + 3-pass join smoothing |
| `neck02`, `neck03` | `neck_upper` | Direct sum below mid-neck ring + ring-to-Z blend (`[1.502, 1.534]`) across join |
| *(sculpted ovoid head)* | `neck_lower`, `neck_upper`, `head` | Ring-blended from anatomical mid-neck ring (`[1.502, 1.534]` and `[1.525, 1.563]`) + 3-pass Laplacian smoothing across join onto `head` (`1.0` above `1.563 m`) |
| `clavicle.{S}` / `shoulder01.{S}` | `clavicle_{S}` / `scapula_{S}` | Bilateral (`L`, `R`) |
| `upperarm01.{S}` / `upperarm02.{S}` | `upper_arm_{S}` / `upper_arm_twist_{S}` | Bilateral |
| `lowerarm01.{S}` / `lowerarm02.{S}` | `forearm_{S}` / `forearm_twist_{S}` | Bilateral |
| `wrist.{S}`, `metacarpal1.{S}`, `metacarpal2.{S}`, `metacarpal3.{S}` | `hand_{S}` | Bilateral |
| `metacarpal4.{S}` | `palm_pinky_{S}` | Bilateral |
| `finger{1..5}-{1,2,3}.{S}` | `{thumb,index,middle,ring,pinky}_{01,02,03}_{S}` | Bilateral |
| `upperleg01.{S}` / `upperleg02.{S}` | `thigh_{S}` / `thigh_twist_{S}` | Bilateral |
| `lowerleg01.{S}`, `lowerleg02.{S}` | `shin_{S}` | Bilateral sum |
| *(anterior knee patch)* | `patella_{S}` | Smooth cosine blend (peak `0.85`) within ellipsoid `(0.030, 0.025, 0.032)` around `patella_{S}` head (`Y < -0.042`) |
| `foot.{S}` | `hindfoot_{S}`, `midfoot_{S}`, `forefoot_{S}` | Smooth linear Y-partition across Chopart (`Y = -0.068 ± 0.022`) and ball (`Y = -0.140 ± 0.018`) |
| `toe1-{1,2}.{S}` | `toe_1_{01,02}_{S}` | Bilateral |
| `toe{2..5}-1.{S}` / `toe{2..5}-{2,3}.{S}` | `toe_{2..5}_01_{S}` / `toe_{2..5}_02_{S}` | Bilateral |

## Regeneration

Run inside headless Blender (pointing `--mpfb-data` at a local MPFB2 `data/` directory):

```bash
blender --background --python-exit-code 1 --python scripts/prepare_mpfb_source.py -- \
  --mpfb-data "/Users/dixon/Library/Application Support/Blender/5.2/extensions/user_default/mpfb/data" \
  --schema schemas/rig-schema.json \
  --out rig/mpfb_body_cc0.json.gz

make build-rig
```
