"""Anatomical surface muscle-zone classification & smooth feathered UV mask baking.

Supports:
1. Smooth feathered `1024x1024` RGB8 UV muscle mask baking (`bake_muscle_mask_texture`)
   packing top-2 overlapping muscle zones per texel with 4px UV seam dilation for
   seamless WebGL/Three.js shader highlighting on a single continuous clay material.
2. Legacy per-face material slot assignment (`assign_muscle_zones`) for fallback compatibility.
"""

from __future__ import annotations

import math
import struct
import zlib
from collections import Counter
from pathlib import Path

import numpy as np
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


_TRUNK_PART_BONES = {
    "pelvis",
    "spine_lumbar_lower",
    "spine_lumbar_upper",
    "spine_thoracic_lower",
    "spine_thoracic_mid",
    "spine_thoracic_upper",
    "clavicle_L",
    "clavicle_R",
    "scapula_L",
    "scapula_R",
    "neck_lower",
}
_UA_PART_BONES = {"upper_arm_L", "upper_arm_R", "upper_arm_twist_L", "upper_arm_twist_R"}
_FA_PART_BONES = {"forearm_L", "forearm_R", "forearm_twist_L", "forearm_twist_R"}
_TH_PART_BONES = {"thigh_L", "thigh_R", "thigh_twist_L", "thigh_twist_R"}
_SH_PART_BONES = {"shin_L", "shin_R"}
_FT_PART_BONES = {
    "hindfoot_L",
    "hindfoot_R",
    "midfoot_L",
    "midfoot_R",
    "forefoot_L",
    "forefoot_R",
}
_SCAP_PART_BONES = {"scapula_L", "scapula_R"}


def _sstep(edge0: float, edge1: float, val: np.ndarray) -> np.ndarray:
    t = np.clip((val - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _sstep_arr(edge0: np.ndarray | float, edge1: np.ndarray | float, val: np.ndarray) -> np.ndarray:
    t = np.clip((val - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _band(val: np.ndarray, lo: float, hi: float, feather: float) -> np.ndarray:
    return _sstep(lo - feather, lo + feather, val) * (1.0 - _sstep(hi - feather, hi + feather, val))


def _ellip(
    px: np.ndarray,
    py: np.ndarray,
    pz: np.ndarray,
    cx: float | np.ndarray,
    cy: float | np.ndarray,
    cz: float | np.ndarray,
    rx: float | np.ndarray,
    ry: float | np.ndarray,
    rz: float | np.ndarray,
    feather: float = 0.25,
    p_exp: float = 2.0,
) -> np.ndarray:
    d = (
        np.abs((px - cx) / rx) ** p_exp
        + np.abs((py - cy) / ry) ** p_exp
        + np.abs((pz - cz) / rz) ** p_exp
    ) ** (1.0 / p_exp)
    return 1.0 - _sstep(1.0 - feather, 1.0 + feather, d)


def _write_rgb8_png(path: Path, arr: np.ndarray) -> None:
    """Write an uncompressed/lossless RGB8 PNG directly so color management never alters bit-packed data."""
    height, width, channels = arr.shape
    assert channels == 3 and arr.dtype == np.uint8
    raw_rows = b"".join(b"\x00" + arr[r].tobytes() for r in range(height))

    def _chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + _chunk(b"IHDR", ihdr)
        + _chunk(b"IDAT", zlib.compress(raw_rows, 6))
        + _chunk(b"IEND", b"")
    )
    path.write_bytes(png_bytes)


def bake_muscle_mask_texture(
    bm,
    vert_bone_weights: list[dict[str, float]],
    rig_schema: dict,
    out_path: Path,
    size: int = 1024,
) -> dict[str, int]:
    """Bake a smooth feathered RGB8 UV muscle mask packing top-2 zones + 4px UV seam dilation.

    Channel encoding (exact integer values 0..255 in NoColorSpace WebGL texels):
      R = id1 + 64 * (w1 & 3)
      G = id2 + 64 * (w2 & 3)
      B = ((w1 >> 2) << 4) | (w2 >> 2)
    where id1, id2 are 1-based indices into `rig_schema["muscle_zones"]` (0 = neutral clay)
    and w1, w2 are 6-bit quantized feather strengths (0..63).
    """
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    bm.normal_update()

    uv_layer = bm.loops.layers.uv.active
    assert uv_layer is not None, "Mesh is missing active UVMap required for muscle mask baking"

    n_verts = len(bm.verts)
    assert len(vert_bone_weights) == n_verts, "vert_bone_weights length mismatch"

    v_pos = np.zeros((n_verts, 3), dtype=np.float32)
    v_nrm = np.zeros((n_verts, 3), dtype=np.float32)
    v_pw = np.zeros((n_verts, 7), dtype=np.float32)  # trunk, ua, fa, thigh, shin, foot, scap

    for i, v in enumerate(bm.verts):
        v_pos[i] = (v.co.x, v.co.y, v.co.z)
        v_nrm[i] = (v.normal.x, v.normal.y, v.normal.z)
        for bname, wt in vert_bone_weights[i].items():
            if bname in _TRUNK_PART_BONES:
                v_pw[i, 0] += wt
            if bname in _UA_PART_BONES:
                v_pw[i, 1] += wt
            if bname in _FA_PART_BONES:
                v_pw[i, 2] += wt
            if bname in _TH_PART_BONES:
                v_pw[i, 3] += wt
            if bname in _SH_PART_BONES:
                v_pw[i, 4] += wt
            if bname in _FT_PART_BONES:
                v_pw[i, 5] += wt
            if bname in _SCAP_PART_BONES:
                v_pw[i, 6] += wt

    w_px = h_px = size
    pos_img = np.zeros((h_px, w_px, 3), dtype=np.float32)
    nrm_img = np.zeros((h_px, w_px, 3), dtype=np.float32)
    pw_img = np.zeros((h_px, w_px, 7), dtype=np.float32)
    valid = np.zeros((h_px, w_px), dtype=bool)

    # Rasterize using exact WebGL flipY=false texel-center coordinates: x = u*W - 0.5, y = (1-v)*H - 0.5
    for f in bm.faces:
        loops = list(f.loops)
        for k in range(1, len(loops) - 1):
            l0, l1, l2 = loops[0], loops[k], loops[k + 1]
            uv0, uv1, uv2 = l0[uv_layer].uv, l1[uv_layer].uv, l2[uv_layer].uv
            x0, y0 = uv0.x * w_px - 0.5, (1.0 - uv0.y) * h_px - 0.5
            x1, y1 = uv1.x * w_px - 0.5, (1.0 - uv1.y) * h_px - 0.5
            x2, y2 = uv2.x * w_px - 0.5, (1.0 - uv2.y) * h_px - 0.5
            area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
            if abs(area) < 1e-6:
                continue
            ix0 = max(0, int(math.floor(min(x0, x1, x2))))
            ix1 = min(w_px - 1, int(math.ceil(max(x0, x1, x2))))
            iy0 = max(0, int(math.floor(min(y0, y1, y2))))
            iy1 = min(h_px - 1, int(math.ceil(max(y0, y1, y2))))
            if ix1 < ix0 or iy1 < iy0:
                continue

            xs = np.arange(ix0, ix1 + 1, dtype=np.float32)[None, :]
            ys = np.arange(iy0, iy1 + 1, dtype=np.float32)[:, None]
            inv_a = 1.0 / area
            b0 = ((x1 - xs) * (y2 - ys) - (x2 - xs) * (y1 - ys)) * inv_a
            b1 = ((x2 - xs) * (y0 - ys) - (x0 - xs) * (y2 - ys)) * inv_a
            b2 = 1.0 - b0 - b1
            inside = (b0 >= -1e-3) & (b1 >= -1e-3) & (b2 >= -1e-3)
            if not np.any(inside):
                continue

            i0, i1, i2 = l0.vert.index, l1.vert.index, l2.vert.index
            py_i, px_i = np.nonzero(inside)
            py_g, px_g = py_i + iy0, px_i + ix0
            bw0 = b0[py_i, px_i][:, None]
            bw1 = b1[py_i, px_i][:, None]
            bw2 = b2[py_i, px_i][:, None]
            pos_img[py_g, px_g] = bw0 * v_pos[i0] + bw1 * v_pos[i1] + bw2 * v_pos[i2]
            nrm_img[py_g, px_g] = bw0 * v_nrm[i0] + bw1 * v_nrm[i1] + bw2 * v_nrm[i2]
            pw_img[py_g, px_g] = bw0 * v_pw[i0] + bw1 * v_pw[i1] + bw2 * v_pw[i2]
            valid[py_g, px_g] = True

    nlen = np.linalg.norm(nrm_img[valid], axis=1, keepdims=True)
    nrm_img[valid] /= np.maximum(nlen, 1e-6)

    pts = pos_img[valid]
    nrms = nrm_img[valid]
    pws = pw_img[valid]

    x, y, z = pts[:, 0], pts[:, 1], pts[:, 2]
    nx, ny, nz = nrms[:, 0], nrms[:, 1], nrms[:, 2]
    is_right = x < 0.0
    mx = np.abs(x)
    mnx = np.where(is_right, -nx, nx)
    w_tr, w_ua, w_fa, w_th, w_sh, w_ft, w_sc = (
        pws[:, 0],
        pws[:, 1],
        pws[:, 2],
        pws[:, 3],
        pws[:, 4],
        pws[:, 5],
        pws[:, 6],
    )

    zone_ids = [mz["id"] for mz in rig_schema["muscle_zones"]]
    zone_to_idx = {zid: idx + 1 for idx, zid in enumerate(zone_ids)}
    scores = np.zeros((len(zone_ids), pts.shape[0]), dtype=np.float32)

    def set_bilateral(base_name: str, field: np.ndarray) -> None:
        l_idx = zone_to_idx[f"{base_name}_L"] - 1
        r_idx = zone_to_idx[f"{base_name}_R"] - 1
        side_fade = _sstep(0.0, 0.012, mx)
        scores[l_idx] = np.where(~is_right, field * side_fade, 0.0)
        scores[r_idx] = np.where(is_right, field * side_fade, 0.0)

    def set_midline(name: str, field: np.ndarray) -> None:
        scores[zone_to_idx[name] - 1] = field

    # Smooth bone-part gates prevent bleed across adjacent limb/trunk boundaries
    g_tr = _sstep(0.25, 0.70, w_tr)
    g_arm = _sstep(0.20, 0.65, w_ua + 0.45 * w_sc)
    g_ua_strict = _sstep(0.35, 0.75, w_ua)
    g_fa = _sstep(0.35, 0.75, w_fa)
    g_th = _sstep(0.30, 0.70, w_th)
    g_th_gl = _sstep(0.30, 0.70, w_th + w_tr)
    g_sh = _sstep(0.35, 0.75, w_sh)
    g_ft = _sstep(0.35, 0.75, w_ft)

    # Full shoulder-capping deltoid teardrop
    delt = (
        g_arm
        * _ellip(mx, y, z, 0.198, -0.008, 1.402, 0.072, 0.078, 0.076, feather=0.24, p_exp=2.2)
        * _sstep(0.142, 0.168, mx)
    )
    set_bilateral("deltoid", delt)

    # Biceps & triceps bellies
    bic = g_ua_strict * _ellip(mx, y, z, 0.215, -0.045, 1.262, 0.060, 0.055, 0.072, feather=0.24, p_exp=2.2) * _sstep(0.15, -0.25, ny)
    set_bilateral("biceps", bic)

    tri = g_ua_strict * _ellip(mx, y, z, 0.215, 0.025, 1.268, 0.060, 0.058, 0.076, feather=0.24, p_exp=2.2) * _sstep(-0.05, 0.35, ny)
    set_bilateral("triceps", tri)

    # Forearm flexor/extensor belly sleeve
    fa_m = g_fa * _band(z, 0.995, 1.150, 0.024) * _sstep(0.42, -0.05, ny)
    set_bilateral("forearm_flexors", fa_m)

    # Rounded triangular upper trapezius fading gently onto neck_lower without peeking anteriorly onto clavicle notch
    trap_z_hi = 1.508 - 0.52 * np.clip(mx - 0.042, 0.0, 0.14)
    trap_z_lo = 1.335 + 0.55 * np.clip(mx - 0.025, 0.0, 0.14)
    trap = (
        g_tr
        * _sstep(0.015, 0.036, mx)
        * (1.0 - _sstep(0.145, 0.175, mx))
        * _sstep_arr(trap_z_lo - 0.022, trap_z_lo + 0.022, z)
        * (1.0 - _sstep_arr(trap_z_hi - 0.024, trap_z_hi + 0.024, z))
        * np.maximum(_sstep(0.10, 0.42, ny), _sstep(0.35, 0.65, nz) * _sstep(-0.045, -0.010, y))
        * _sstep(-0.045, -0.012, y)
    )
    set_bilateral("trapezius_upper", trap)

    # Tapered pectoralis major fan rising slightly laterally toward humeral insertion
    pec_cz = 1.344 + 0.22 * np.clip(mx - 0.045, 0.0, 0.11)
    pec_rz = 0.082 * (1.0 - 0.32 * np.clip((mx - 0.040) / 0.115, 0.0, 1.0))
    pec = (
        g_tr
        * _ellip(mx, y, z, 0.080, -0.115, pec_cz, 0.078, 0.085, pec_rz, feather=0.24, p_exp=2.2)
        * _sstep(0.008, 0.026, mx)
        * _sstep(-0.20, -0.58, ny)
    )
    set_bilateral("pectoralis", pec)

    # Serratus anterior along lateral ribcage below axilla
    serr = (
        g_tr
        * _ellip(mx, y, z, 0.135, -0.045, 1.242, 0.055, 0.068, 0.068, feather=0.25, p_exp=2.2)
        * _sstep(0.35, 0.68, mnx)
        * _sstep(0.30, -0.05, ny)
    )
    set_bilateral("serratus", serr)

    # Broad V-shaped posterior latissimus dorsi
    lat_x_lo = 0.028 + 0.35 * np.clip(1.30 - z, 0.0, 0.18)
    lat = (
        g_tr
        * _sstep_arr(lat_x_lo - 0.020, lat_x_lo + 0.020, mx)
        * _band(z, 1.155, 1.372, 0.026)
        * _sstep(0.12, 0.45, ny)
        * _sstep(-0.02, 0.025, y)
    )
    set_bilateral("latissimus", lat)

    # Rounded super-ellipsoid paraspinal erector spinae columns flanking spinal groove
    erect = (
        g_tr
        * _ellip(mx, y, z, 0.046, 0.068, 1.125, 0.028, 0.065, 0.132, feather=0.26, p_exp=2.3)
        * _sstep(0.012, 0.024, mx)
        * _sstep(0.32, 0.65, ny)
        * _sstep(0.01, 0.04, y)
    )
    set_midline("erector_spinae", erect)

    # Softened organic rectus abdominis plaque
    ab = (
        g_tr
        * _ellip(mx, y, z, 0.0, -0.115, 1.102, 0.072, 0.085, 0.140, feather=0.22, p_exp=2.3)
        * _sstep(-0.32, -0.68, ny)
    )
    set_midline("abdominals", ab)

    # Anterolateral obliques
    obl = (
        g_tr
        * _ellip(mx, y, z, 0.118, -0.050, 1.095, 0.062, 0.085, 0.095, feather=0.24, p_exp=2.2)
        * _sstep(0.068, 0.092, mx)
        * _sstep(0.40, 0.05, ny)
        * _sstep(0.15, 0.50, mnx)
    )
    set_bilateral("obliques", obl)

    # Gluteus maximus & medius
    gmax = (
        g_th_gl
        * _ellip(mx, y, z, 0.078, 0.095, 0.905, 0.078, 0.085, 0.088, feather=0.22, p_exp=2.2)
        * _sstep(0.010, 0.028, mx)
        * _sstep(0.15, 0.48, ny)
    )
    set_bilateral("gluteus_maximus", gmax)

    gmed = (
        g_th_gl
        * _ellip(mx, y, z, 0.148, 0.008, 0.978, 0.052, 0.082, 0.068, feather=0.25, p_exp=2.2)
        * _sstep(0.32, 0.65, mnx)
        * _sstep(0.68, 0.35, ny)
    )
    set_bilateral("gluteus_medius", gmed)

    # Thigh: quadriceps & hamstrings
    quad = (
        g_th
        * _ellip(mx, y, z, 0.105, -0.055, 0.695, 0.088, 0.095, 0.168, feather=0.22, p_exp=2.4)
        * _sstep(0.15, -0.25, ny)
        * _sstep(0.505, 0.540, z)
    )
    set_bilateral("quadriceps", quad)

    ham = (
        g_th
        * _ellip(mx, y, z, 0.095, 0.055, 0.670, 0.080, 0.085, 0.142, feather=0.22, p_exp=2.3)
        * _sstep(0.05, 0.42, ny)
        * _sstep(0.505, 0.540, z)
    )
    set_bilateral("hamstrings", ham)

    # Lower leg: calves & tibialis anterior
    calf = (
        g_sh
        * _ellip(mx, y, z, 0.095, 0.050, 0.315, 0.068, 0.075, 0.135, feather=0.24, p_exp=2.2)
        * _sstep(0.05, 0.40, ny)
    )
    set_bilateral("calves", calf)

    tib = (
        g_sh
        * _ellip(mx, y, z, 0.118, -0.025, 0.285, 0.048, 0.058, 0.125, feather=0.25, p_exp=2.2)
        * _sstep(0.18, -0.20, ny)
        * _sstep(-0.15, 0.25, mnx)
    )
    set_bilateral("tibialis_anterior", tib)

    # Dorsal foot arch intrinsics
    foot = g_ft * _band(y, -0.155, -0.035, 0.022) * _band(z, 0.012, 0.085, 0.016) * _sstep(-0.10, 0.25, nz)
    set_bilateral("foot_intrinsics", foot)

    # Extract top-2 muscles per valid texel
    n_pts = pts.shape[0]
    top2_idx = np.argpartition(scores, -2, axis=0)[-2:, :]
    v0_i, v1_i = top2_idx[0], top2_idx[1]
    s0 = scores[v0_i, np.arange(n_pts)]
    s1 = scores[v1_i, np.arange(n_pts)]
    swap = s1 > s0
    best1_idx = np.where(swap, v1_i, v0_i)
    best1_w = np.where(swap, s1, s0)
    best2_idx = np.where(swap, v0_i, v1_i)
    best2_w = np.where(swap, s0, s1)

    id1_v = np.where(best1_w > 0.015, best1_idx + 1, 0).astype(np.uint8)
    w1_v = np.where(best1_w > 0.015, np.clip(np.round(best1_w * 63.0), 0, 63), 0).astype(np.uint8)
    id2_v = np.where(best2_w > 0.015, best2_idx + 1, 0).astype(np.uint8)
    w2_v = np.where(best2_w > 0.015, np.clip(np.round(best2_w * 63.0), 0, 63), 0).astype(np.uint8)

    texel_counts: dict[str, int] = {}
    for i, zid in enumerate(zone_ids):
        cnt = int(np.sum(id1_v == (i + 1)))
        texel_counts[zid] = cnt
        if cnt < 1000:
            raise ValueError(f"Muscle zone '{zid}' received only {cnt} UV texels (expected >= 1000)")

    # Bit-pack into opaque RGB8 (avoids alpha premultiplication loss in WebGL/PNG) and dilate 4px across UV gutters
    rgb = np.zeros((h_px, w_px, 3), dtype=np.uint8)
    rgb[valid, 0] = id1_v + 64 * (w1_v & 3)
    rgb[valid, 1] = id2_v + 64 * (w2_v & 3)
    rgb[valid, 2] = ((w1_v >> 2) << 4) | (w2_v >> 2)

    dil_valid = valid.copy()
    for _ in range(4):
        unfilled = ~dil_valid
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            src_v = np.roll(dil_valid, (dy, dx), axis=(0, 1))
            take = unfilled & src_v
            if np.any(take):
                rgb[take] = np.roll(rgb, (dy, dx), axis=(0, 1))[take]
                dil_valid[take] = True
                unfilled[take] = False

    out_path.parent.mkdir(parents=True, exist_ok=True)
    _write_rgb8_png(out_path, rgb)
    return texel_counts
