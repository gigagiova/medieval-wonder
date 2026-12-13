"""Original study of the worn San Lorenzo bull. See docs/benevento/VOTUM.md.
Run with NumPy, scikit-image and fast-simplification. No scans are embedded.
"""

import base64
import json
from pathlib import Path
import numpy as np
from skimage.measure import marching_cubes
from fast_simplification import simplify
from scipy.ndimage import binary_fill_holes, gaussian_filter

# Metres in a side elevation. Carve the animal, belly web and sole together.
x, y, z = np.ogrid[-1.2:1.21:0.012, -0.12:1.65:0.012, -0.45:0.46:0.012]
v = np.abs(z + 0.008 * np.sin(6 * x + y))
field = 5.0


def cut(d, k=0.04, remove=False):
    global field
    a = -field if remove else field
    h = np.clip(0.5 + 0.5 * (a - d) / k, 0, 1)
    new = a + (d - a) * h - k * h * (1 - h)
    field = -new if remove else new


def oval(X, Y, Z, a, b, c, angle=0.0, blend=0.05, remove=False):
    u = (x - X) * np.cos(angle) + (y - Y) * np.sin(angle)
    t = (y - Y) * np.cos(angle) - (x - X) * np.sin(angle)
    cut(
        (np.sqrt((u / a) ** 2 + (t / b) ** 2 + ((v - Z) / c) ** 2) - 1) * min(a, b, c),
        blend,
        remove,
    )


def plinth(X, Y, a, b, c, r):
    u, t, w = abs(x - X) - a + r, abs(y - Y) - b + r, v - c + r
    cut(
        np.sqrt(np.maximum(u, 0) ** 2 + np.maximum(t, 0) ** 2 + np.maximum(w, 0) ** 2)
        + np.minimum(0, np.maximum(np.maximum(u, t), w))
        - r,
        0.024,
    )


plinth(-0.15, 0.089, 0.868, 0.089, 0.255, 0.065)
plinth(-0.16, 0.50, 0.693, 0.402, 0.095, 0.052)
# Barrel, rump, hump, folded dewlap, brow and worn muzzle.
oval(-0.13, 0.956, 0, 0.706, 0.314, 0.265, 0.02, 0.105)
oval(-0.636, 1.01, 0, 0.316, 0.258, 0.262, -0.04, 0.098)
oval(0.39, 1.054, 0, 0.326, 0.332, 0.243, 0.27, 0.102)
oval(0.626, 1.177, 0, 0.363, 0.264, 0.201, 0.435, 0.104)
oval(0.82, 1.285, 0, 0.232, 0.214, 0.18, -0.13, 0.071)
oval(0.972, 1.22, 0, 0.185, 0.125, 0.143, -0.53, 0.047)
oval(1.044, 1.164, 0, 0.103, 0.09, 0.141, -0.46)
oval(0.548, 0.91, 0, 0.137, 0.23, 0.121, -0.19)
for X, Y in [(0.58, 1.04), (0.649, 1.067), (0.71, 1.098)]:
    oval(X, Y, 0.229, 0.021, 0.128, 0.039, 0.55, 0.012, True)
# Receded eyes, eye ridges, shallow nostrils and a rubbed lip.
oval(0.821, 1.334, 0.157, 0.102, 0.042, 0.032, -0.08, 0.026)
oval(0.854, 1.301, 0.204, 0.057, 0.028, 0.042, 0.10, 0.013, True)
oval(0.853, 1.297, 0.157, 0.028, 0.016, 0.013, 0, 0.006)
oval(1.102, 1.189, 0.115, 0.026, 0.022, 0.048, 0.22, 0.012, True)
oval(1.081, 1.131, 0.132, 0.079, 0.012, 0.042, -0.075, 0.01, True)
# Haunches, hocks, knees and split hoof tips, still held in the parent stone.
oval(-0.721, 0.867, 0.13, 0.202, 0.346, 0.136, -0.07, 0.062)
oval(-0.765, 0.573, 0.142, 0.081, 0.219, 0.078, 0.21)
oval(-0.768, 0.336, 0.142, 0.067, 0.192, 0.073, -0.15)
oval(-0.904, 0.671, 0, 0.061, 0.45, 0.083, 0.098)
oval(-0.936, 0.328, 0, 0.069, 0.19, 0.076)
oval(0.389, 0.88, 0.152, 0.166, 0.315, 0.125, 0.228, 0.081)
oval(0.463, 0.623, 0.14, 0.081, 0.175, 0.088, 0.11)
oval(0.484, 0.508, 0.143, 0.079, 0.097, 0.092)
oval(0.477, 0.357, 0.14, 0.064, 0.158, 0.073)
for X in [-0.747, 0.494]:
    oval(X, 0.21, 0.14, 0.113, 0.091, 0.095, -0.16, 0.025)
    oval(X + 0.107, 0.208, 0.14, 0.045, 0.051, 0.014, 0.17, 0.006, True)
# A chipped corner and shallow, correlated stone wear.
cut((x + 0.26 * y - 1.493) * -1, 0.028, True)
field += 0.004 * np.sin(19 * x + 8 * y) * np.cos(29 * y + 21 * z) + 0.002 * np.cos(
    42 * x - 25 * z
) * np.sin(52 * y + 16 * x)
field[binary_fill_holes(field < 0) & (field > 0)] = -0.005
field = gaussian_filter(field, 0.66)
p, t, *_ = marching_cubes(
    field, 0, spacing=(0.012,) * 3, gradient_direction="ascent", allow_degenerate=False
)
p, t = simplify(p, t, target_count=5400, agg=6)
# Ease needle tips before quantising and soften the worn arrises.
ring = np.roll(t, 1, axis=1).ravel()
for _ in range(2):
    avg = (
        np.column_stack([np.bincount(t.ravel(), p[ring, i]) for i in range(3)])
        / np.bincount(t.ravel())[:, None]
    )
    p = p * 0.82 + avg * 0.18
p = np.rint((p - [1.2, 0.12, 0.45]) * 20000).astype("<i2")
t = t.astype("<u2")
a, b, c = p.astype(float)[t].transpose(1, 0, 2)
if (np.cross(b - a, c - a) * a).sum() < 0:
    t = t[:, ::-1]
edges, counts = np.unique(
    np.sort(np.stack((t, t[:, [1, 2, 0]]), axis=2).reshape(-1, 2), axis=1),
    axis=0,
    return_counts=True,
)
assert np.all(counts == 2) and np.all(
    np.linalg.norm(np.cross(b - a, c - a), axis=1) > 0
)
assert len(p) - len(edges) + len(t) == 2


def pack(a):
    return base64.b64encode(a.tobytes()).decode("ascii")


dst = Path(__file__).resolve().parents[1] / "src/benevento/votum-bull.json"
dst.write_text(json.dumps(dict(vertices=pack(p), indices=pack(t))) + "\n")
print(len(p), len(t), p.min(0), p.max(0))
