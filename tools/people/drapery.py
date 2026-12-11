"""Run with Python, numpy, scipy, Pillow and a C++17 compiler to rebake the garments."""

from pathlib import Path
import base64
import ctypes
import json
import subprocess
import tempfile

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import PchipInterpolator
from PIL import Image

root = Path(__file__).resolve().parents[2]
rng = np.random.default_rng(700)
atlas = np.full((512, 256, 3), [128, 128, 255], dtype=np.uint8)
panels = {}
cursor = 0


def fade(v):
    t = np.clip(v, 0, 1)
    return t * t * (3 - 2 * t)


def smooth(v, blur):
    return gaussian_filter(v, (blur, blur, 0), mode=("nearest", "wrap", "nearest"))


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-10)


def dot(a, b):
    return (a * b).sum(-1)


def frame(grid):
    u = unit(np.roll(grid, -1, 1) - np.roll(grid, 1, 1))
    n = unit(np.cross(u, np.gradient(grid, axis=0)))
    return u, np.cross(n, u), n


def dress(solve, name, size, profile, ease, looseness):
    global cursor
    w, h = size
    t, angle = np.mgrid[0 : 1 : h * 1j, 0:w]
    a = angle * 2 * np.pi / w
    # Cross sections of the body in the neutral pose, from hem to neck.
    rx, y, rz = PchipInterpolator(np.linspace(0, 1, len(profile)), profile)(t).transpose(2, 0, 1)
    form = np.stack([rx * np.sin(a), y, rz * np.cos(a)], axis=-1)
    u, v, n = frame(form)
    # Nonuniform ease at the belt, underarm, elbow and gathering points.
    # Start with tiny imperfections to break the symmetry of the weave.
    warp, weft, pins = ease(t, a)
    noise = gaussian_filter(rng.normal(size=(h, w)), (4, 4), mode=("nearest", "wrap"))
    noise /= noise.std()
    seed = n * (noise * 0.0028)[..., None]
    # Broad uneven gathers distribute the slack along the bias.
    gathers = gaussian_filter(rng.normal(size=(h, w)), (9, 9), mode=("nearest", "wrap"))
    gathers /= gathers.std()
    width = warp * np.clip(0.85 + 0.32 * noise + 0.58 * gathers, 0.06, 2)
    length = weft * np.clip(0.83 - 0.41 * noise - 0.52 * gathers, 0.04, 2.3)
    # A rotated cuff and an off-centre fastening put the diagonal
    # threads under unequal tension as fabric draws up around the body.
    shear = {"body": 0.056, "skirt": 0.011, "sleeve": 0.064, "mantle": 0.063, "veil": 0.026}[name]
    bias = shear * (np.cos(a - 0.74) + 0.34 * gathers)
    args = np.ascontiguousarray(
        np.concatenate(
            [
                form,
                n,
                seed,
                np.stack(np.broadcast_arrays(width, length, bias, looseness * 0.33, pins, looseness), -1),
            ],
            axis=-1,
        )
    )
    settled = np.zeros_like(form)
    solve(w, h, ctypes.c_void_p(args.ctypes.data), ctypes.c_void_p(settled.ctypes.data))
    assert np.isfinite(settled).all()
    delta = settled - form
    # Retain the larger wrinkles in the silhouette. Store the residual
    # normal in tangent space and integrate occlusion on the dense sheet.
    low = smooth(delta, 1.03)
    dense = form + smooth(delta, 0.55)
    du, dv, dn = frame(form + smooth(delta, 2.3))
    normal = frame(dense)[2]
    slopes = np.stack([dot(normal, du), dot(normal, dv)], -1)
    shadow = np.zeros((h, w))
    for sy, sx in [(0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)]:
        horizon = np.zeros((h, w))
        for step in [1, 2, 4, 6, 9]:
            offset = np.roll(dense, (sy * step, sx * step), (0, 1)) - dense
            occlusion = dot(unit(offset), normal)
            if sy > 0:
                occlusion[:step] = 0
            if sy < 0:
                occlusion[-step:] = 0
            horizon = np.maximum(occlusion * (1 - 0.035 * step), horizon)
        shadow += horizon / 8
    # Resample around the entire circumference so horizontal repeat
    # filtering works at the seam. Give each panel a mipmap gutter.
    detail = np.dstack([128 + slopes * 126, 255 * np.exp(-2.4 * shadow)])
    coords = np.mgrid[0:h, 0:256].astype(float)
    coords[1] *= w / 256
    detail = np.stack(
        [map_coordinates(ch, coords, order=1, mode="grid-wrap") for ch in detail.transpose(2, 0, 1)], -1
    )
    offset = cursor + 6
    atlas[cursor : cursor + h + 12] = np.pad(detail, ((6, 6), (0, 0), (0, 0)), mode="edge").clip(0, 255)
    cursor += h + 12
    # Signed half-millimetre steps. Coordinates stay in pattern space so
    # the same sample drives a seam, both sides of its lip and the apron.
    data = np.rint(low[::2, ::2] * 2000).astype(np.int16)
    assert abs(data).max() < 128
    panels[name] = dict(
        cols=w // 2, rows=(h + 1) // 2, start=offset, data=base64.b64encode(data.astype("i1")).decode()
    )
    print(
        name,
        "mm",
        np.percentile(np.linalg.norm(low, axis=-1) * 1e3, [5, 50, 95]).round(2),
        "slope",
        slopes.std().round(3),
        "occlusion",
        shadow.mean().round(3),
    )


def build(solve):
    dress(
        solve,
        "body",
        (156, 67),
        [
            (0.152, 1.033, 0.113),
            (0.168, 1.081, 0.127),
            (0.162, 1.13, 0.122),
            (0.173, 1.18, 0.126),
            (0.181, 1.23, 0.133),
            (0.184, 1.28, 0.134),
            (0.191, 1.33, 0.124),
            (0.211, 1.38, 0.11),
            (0.167, 1.43, 0.089),
        ],
        lambda t, a: (
            0.048 + 0.19 * (1 - t) ** 4,
            0.014 + 0.114 * (1 - t) ** 3 + 0.125 * np.sin(a) ** 4,
            fade(t / 0.055) * fade((1 - t) / 0.08),
        ),
        0.034,
    )
    dress(
        solve,
        "skirt",
        (156, 111),
        [
            (0.248, 0.128, 0.217),
            (0.239, 0.303, 0.194),
            (0.227, 0.478, 0.177),
            (0.21, 0.654, 0.165),
            (0.192, 0.83, 0.146),
            (0.157, 1.005, 0.113),
        ],
        lambda t, a: (0.12 + 0.11 * t**3, 0.001, fade((1 - t) / 0.044)),
        0.052,
    )
    dress(
        solve,
        "sleeve",
        (80, 89),
        [
            (0.046, 0.829, 0.046),
            (0.054, 0.92, 0.054),
            (0.06, 1.012, 0.06),
            (0.064, 1.103, 0.064),
            (0.064, 1.194, 0.064),
            (0.07, 1.286, 0.07),
            (0.07, 1.377, 0.07),
        ],
        lambda t, a: (
            0.052,
            0.03 + 0.136 * np.exp(-(((t - 0.43) / 0.195) ** 2)) * (1 + 0.64 * np.cos(a)),
            fade(t / 0.06) * fade((1 - t) / 0.07),
        ),
        0.021,
    )
    dress(
        solve,
        "mantle",
        (156, 61),
        [
            (0.273, 1.136, 0.174),
            (0.271, 1.214, 0.171),
            (0.267, 1.292, 0.167),
            (0.25, 1.371, 0.156),
            (0.176, 1.439, 0.109),
            (0.077, 1.51, 0.083),
        ],
        lambda t, a: (0.082, 0.023 + 0.068 * np.cos(a) ** 2, fade((1 - t) / 0.16)),
        0.037,
    )
    dress(
        solve,
        "veil",
        (144, 63),
        [
            (0.249, 1.265, 0.189),
            (0.242, 1.35, 0.173),
            (0.196, 1.43, 0.15),
            (0.135, 1.52, 0.125),
            (0.108, 1.613, 0.11),
        ],
        lambda t, a: (0.148, 0.009, fade((1 - t) / 0.1)),
        0.026,
    )


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        lib = Path(tmp) / "settle.so"
        subprocess.run(
            [
                "c++",
                "-std=c++17",
                "-O3",
                "-shared",
                "-fPIC",
                Path(__file__).with_name("settle.cpp"),
                "-o",
                lib,
            ],
            check=True,
        )
        solve = ctypes.CDLL(str(lib)).settle
        solve.restype = None
        build(solve)
    print("atlas rows", cursor)
    (root / "src/people/cuts.json").write_text(json.dumps(panels, separators=(",", ":")) + "\n")
    Image.fromarray(atlas).save(root / "public/models/people/folds.webp", lossless=True)
