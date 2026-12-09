"""Anatomical surface muscle-zone classification for the 13,378-face CC0 MPFB mesh.

Classifies each quad face of the posed neutral standing mesh into either `mat_body_shell`
or one of the 34 canonical `muscle_zones` defined in `schemas/rig-schema.json`, using:
  - face centroid (x, y, z) in Blender world meters (Z-up, -Y forward, +X Left, -X Right)
  - outward face normal (nx, ny, nz)
  - dominant vertex bone group (preventing arm <-> lateral torso bleed)
  - exact bilateral mirror symmetry across X=0 (x -> -x, nx -> -nx, _L <-> _R)
  - 1-pass neighbor pinhole cleanup
"""

from __future__ import annotations

from collections import Counter

from mathutils import Vector
from mathutils.kdtree import KDTree


_HAND_BONE_PREFIXES = (
    "hand_",
    "palm_pinky_",
    "thumb_",
    "index_",
    "middle_",
    "ring_",
    "pinky_",
)

_TRUNK_GIRDLE_BONES = {
    "pelvis",
    "spine_lumbar_lower",
    "spine_lumbar_upper",
    "spine_thoracic_lower",
    "spine_thoracic_mid",
    "spine_thoracic_upper",
    "clavicle_L",
    "scapula_L",
    "neck_lower",
}


def _to_canonical_left_bone(bone_name: str) -> str:
    return f"{bone_name[:-2]}_L" if bone_name.endswith("_R") else bone_name


def _swap_side(zone_id: str, to_right: bool) -> str:
    if not to_right:
        return zone_id
    if zone_id.endswith("_L"):
        return f"{zone_id[:-2]}_R"
    return zone_id


def _classify_canonical_left(
    x: float,
    y: float,
    z: float,
    nx: float,
    ny: float,
    nz: float,
    dom_bone_l: str,
) -> str:
    """Classify a face mirrored into the canonical Left (+X) half-space."""
    # Hand, fingers, toes, head, upper neck -> neutral body shell
    if dom_bone_l.startswith(_HAND_BONE_PREFIXES):
        return "mat_body_shell"
    if dom_bone_l in ("head", "neck_upper") or dom_bone_l.startswith("toe_"):
        return "mat_body_shell"

    # Forearm
    if dom_bone_l in ("forearm_L", "forearm_twist_L"):
        if 0.975 <= z <= 1.155 and (ny < 0.25 or nx < 0.30):
            return "forearm_flexors_L"
        return "mat_body_shell"

    # Upper arm & deltoid (kept separate from trunk/serratus/pectoralis via dominant bone + X boundary)
    if dom_bone_l in ("upper_arm_L", "upper_arm_twist_L"):
        if 1.335 <= z <= 1.465 and x >= 0.145:
            return "deltoid_L"
        if 1.195 <= z < 1.335 and x >= 0.165 and ny < -0.10:
            return "biceps_L"
        if 1.195 <= z < 1.335 and x >= 0.155 and ny > 0.15:
            return "triceps_L"
        return "mat_body_shell"

    # Foot intrinsics (dorsal arch & midfoot/hindfoot body, excluding toes and malleoli)
    if dom_bone_l in ("hindfoot_L", "midfoot_L", "forefoot_L"):
        if -0.165 <= y <= -0.025 and 0.004 <= z <= 0.095 and (nz > 0.15 or (z < 0.025 and y <= -0.04)):
            return "foot_intrinsics_L"
        return "mat_body_shell"

    # Lower leg (shin)
    if dom_bone_l == "shin_L":
        if 0.135 <= z <= 0.435:
            if ny > 0.15:
                return "calves_L"
            if ny < 0.10 and nx > -0.22 and x >= 0.100:
                return "tibialis_anterior_L"
        return "mat_body_shell"

    # Thigh & proximal gluteal transition (patella faces stay neutral shell)
    if dom_bone_l in ("thigh_L", "thigh_twist_L", "patella_L"):
        if dom_bone_l == "patella_L" or z < 0.515:
            return "mat_body_shell"
        if 0.810 <= z <= 0.990 and x >= 0.015 and ny > 0.28 and y > 0.005:
            return "gluteus_maximus_L"
        if 0.890 <= z <= 1.055 and x >= 0.105 and nx > 0.35 and -0.085 <= y <= 0.095 and ny <= 0.62:
            return "gluteus_medius_L"
        if 0.515 <= z <= 0.875 and ny < 0.12 and y < 0.015 and not (z > 0.76 and x < 0.055):
            return "quadriceps_L"
        if 0.515 <= z <= 0.810 and ny > 0.20 and y > -0.010 and not (z > 0.76 and x < 0.045):
            return "hamstrings_L"
        return "mat_body_shell"

    # Trunk, pelvis, and shoulder girdle
    if dom_bone_l in _TRUNK_GIRDLE_BONES:
        # Upper trapezius (neck-to-acromion slope)
        if 1.385 <= z <= 1.545 and 0.022 <= x <= 0.165 and (ny > 0.15 or nz > 0.35) and y > -0.065:
            return "trapezius_upper_L"
        # Serratus anterior (lateral ribcage; checked before pectoralis so lateral ribs don't split)
        if 1.175 <= z <= 1.325 and x >= 0.095 and nx > 0.45 and -0.130 <= y <= 0.025 and ny < 0.25:
            return "serratus_L"
        # Pectoralis major (anterior chest)
        if 1.255 <= z <= 1.445 and 0.012 <= x <= 0.155 and ny < -0.40 and y < -0.060 and not (z < 1.29 and nx > 0.72):
            return "pectoralis_L"
        # Latissimus dorsi (broad posterior/posterolateral back)
        if 1.145 <= z <= 1.385 and x >= 0.025 and ny > 0.25 and (z >= 1.245 or x >= 0.080):
            return "latissimus_L"
        # Gluteus maximus & medius
        if 0.810 <= z <= 0.990 and x >= 0.015 and ny > 0.28 and y > 0.005:
            return "gluteus_maximus_L"
        if 0.890 <= z <= 1.055 and x >= 0.105 and nx > 0.35 and -0.085 <= y <= 0.095 and ny <= 0.62:
            return "gluteus_medius_L"
        # Erector spinae (paired lumbar paraspinal columns flanking spinous groove)
        if 0.990 <= z <= 1.265 and 0.012 <= x <= 0.082 and ny > 0.45 and y > 0.005:
            return "erector_spinae"
        # Rectus abdominis (anterior midline core)
        if 0.955 <= z <= 1.255 and x <= 0.072 and ny < -0.50 and y < -0.060:
            return "abdominals"
        # External/internal obliques (anterolateral flank)
        if 0.985 <= z <= 1.185 and x > 0.072 and ny < 0.35 and (nx > 0.25 or ny < -0.25):
            return "obliques_L"

    return "mat_body_shell"


def _face_canonical_bone(face, vert_dominant_bone: list[str]) -> str:
    counts = Counter(_to_canonical_left_bone(vert_dominant_bone[v.index]) for v in face.verts)
    # Deterministic tie-break: highest count first, then alphabetical
    return min(counts.items(), key=lambda kv: (-kv[1], kv[0]))[0]


def assign_muscle_zones(
    bm,
    vert_dominant_bone: list[str],
    rig_schema: dict,
    mat_index: dict[str, int],
) -> dict[str, int]:
    """Assign each BMesh face to `mat_body_shell` or one of the 34 `mat_muscle_<id>` slots.

    Enforces bilateral mirror symmetry across X=0 and runs a 1-pass neighbor pinhole cleanup.
    Verifies every muscle zone defined in `rig_schema["muscle_zones"]` receives >= 20 faces.
    """
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    bm.normal_update()

    faces = list(bm.faces)
    n_faces = len(faces)
    centroids = [f.calc_center_median() for f in faces]

    # Step 1: Symmetric geometric + dominant-bone classification
    labels: list[str] = []
    for f, c in zip(faces, centroids):
        n = f.normal
        dom_b = _face_canonical_bone(f, vert_dominant_bone)
        is_right = c.x < 0.0
        mx = -c.x if is_right else c.x
        mnx = -n.x if is_right else n.x
        lbl = _classify_canonical_left(mx, c.y, c.z, mnx, n.y, n.z, dom_b)
        labels.append(_swap_side(lbl, is_right))

    # Build mirror bijection across X=0 so upstream micro-asymmetries cannot break L/R symmetry
    kd = KDTree(n_faces)
    for idx, c in enumerate(centroids):
        kd.insert(c, idx)
    kd.balance()

    mirror_pair: dict[int, int] = {}
    for idx, c in enumerate(centroids):
        if c.x >= 0.0:
            _, mir_idx, dist = kd.find(Vector((-c.x, c.y, c.z)))
            if mir_idx is not None and dist < 0.015 and centroids[mir_idx].x < 0.0:
                mirror_pair[idx] = mir_idx
                labels[mir_idx] = _swap_side(labels[idx], True)

    # Step 2: 1-pass neighbor smoothing / pinhole cleanup
    adj: list[list[int]] = [
        list({lf.index for e in f.edges for lf in e.link_faces if lf.index != f.index})
        for f in faces
    ]

    smoothed = list(labels)
    for fi in range(n_faces):
        nbr_counts = Counter(labels[ni] for ni in adj[fi])
        if not nbr_counts:
            continue
        top_lbl, top_n = min(nbr_counts.items(), key=lambda kv: (-kv[1], kv[0]))
        if top_lbl != labels[fi] and top_n >= 3:
            smoothed[fi] = top_lbl

    # Re-sync L->R mirror pairs after smoothing to guarantee exact bilateral symmetry
    for left_idx, right_idx in mirror_pair.items():
        smoothed[right_idx] = _swap_side(smoothed[left_idx], True)

    # Step 3: Apply material indices and validate coverage
    counts: Counter[str] = Counter()
    for f, lbl in zip(faces, smoothed):
        if lbl not in mat_index:
            raise KeyError(f"Assigned unknown material zone '{lbl}' missing from mat_index")
        f.material_index = mat_index[lbl]
        counts[lbl] += 1

    result: dict[str, int] = {"mat_body_shell": counts.get("mat_body_shell", 0)}
    for mz in rig_schema["muscle_zones"]:
        mid = mz["id"]
        c_val = counts.get(mid, 0)
        result[mid] = c_val
        if c_val < 20:
            raise ValueError(f"Muscle zone '{mid}' received only {c_val} faces (expected >= 20)")

    for mz in rig_schema["muscle_zones"]:
        mid = mz["id"]
        if mid.endswith("_L"):
            rid = f"{mid[:-2]}_R"
            if result[mid] != result[rid]:
                raise ValueError(f"Bilateral asymmetry: {mid}={result[mid]} vs {rid}={result[rid]}")

    return result
