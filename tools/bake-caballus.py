"""Bake the Ad Caballum carving with NumPy, SciPy, scikit-image and fast-simplification.

Dimensions in mm above the crown of the pedestal. +X points east.
Use one continuous field as in bake-votum.py, extracted with marching
cubes (Lewiner et al., JGT 2003). Only the indexed surface ships.
"""

import base64
import json
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import binary_fill_holes, gaussian_filter, grey_opening, label, map_coordinates
from skimage.measure import marching_cubes
from fast_simplification import simplify

step = 9
origin = np.array([-1600, -120, -700])
field = np.full((156, 318, 404), 500, dtype="f")


def region(lo, hi):
    i = np.maximum(0, np.floor((np.array(lo) - origin) / step).astype(int))
    j = np.ceil((np.array(hi) - origin) / step).astype(int)
    box = tuple(slice(a, b) for a, b in zip(i[::-1], j[::-1]))
    xyz = [o + step * np.arange(s.start, s.stop, dtype="f") for s, o in zip(box[::-1], origin)]
    return field[box], (xyz[0][None, None, :], xyz[1][None, :, None], xyz[2][:, None, None])


def carve(view, d, blend, cut=False):
    a = -view if cut else view
    v = np.minimum(a, d) - np.maximum(0, blend - abs(a - d)) ** 2 / (4 * blend)
    view[:] = -v if cut else v


def oval(x, y, z, a, b, c, angle=0, k=26, cut=False):
    co, si = np.cos(angle), np.sin(angle)
    center = np.array([x, y, z])
    pad = np.array([np.hypot(a * co, b * si), np.hypot(b * co, a * si), c]) + k + 18
    view, (X, Y, Z) = region(center - pad, center + pad)
    u, v = co * (X - x) + si * (Y - y), co * (Y - y) - si * (X - x)
    d = (np.sqrt((u / a) ** 2 + (v / b) ** 2 + ((Z - z) / c) ** 2) - 1) * min(a, b, c)
    carve(view, d, k, cut)


def stroke(knots, k=12, cut=False, scale=(1, 1, 1)):
    for p, q in zip(knots, knots[1:]):
        a, b = np.array(p[:3]), np.array(q[:3])
        pad = (max(p[3], q[3]) + k + 12) * np.array(scale)
        view, xyz = region(np.minimum(a, b) - pad, np.maximum(a, b) + pad)
        v = [(x - i) / s for x, i, s in zip(xyz, a, scale)]
        axis = (b - a) / scale
        t = np.clip(sum(x * i for x, i in zip(v, axis)) / (axis @ axis), 0, 1)
        d = np.sqrt(sum((x - i * t) ** 2 for x, i in zip(v, axis))) - p[3] - (q[3] - p[3]) * t
        carve(view, d, k, cut)


def sections(rows, k, vertical=False):
    # Station, lower and upper profile, half-breadth and lateral offset.
    r = np.array(rows)
    lo = [r[0, 0], min(r[:, 1]), min(r[:, 4] - r[:, 3])]
    hi = [r[-1, 0], max(r[:, 2]), max(r[:, 4] + r[:, 3])]
    if vertical:
        lo[:2], hi[:2] = lo[1::-1], hi[1::-1]
    view, (x, y, z) = region(np.array(lo) - k - 20, np.array(hi) + k + 20)
    if vertical:
        x, y = y, x
    l, h, w, off = (
        PchipInterpolator(r[:, 0], r[:, 1:])(np.clip(x, r[0, 0], r[-1, 0])).astype("f").transpose(3, 0, 1, 2)
    )
    d = (np.sqrt(((2 * y - h - l) / (h - l)) ** 2 + ((z - off) / w) ** 2) - 1) * np.minimum((h - l) * 0.5, w)
    carve(view, np.maximum(d, np.maximum(r[0, 0] - x, x - r[-1, 0])), k)


# The underside sweeps up into the flank. The breast drops lower on the
# planted side. The croup, loin, withers and crest share the same topline.
sections(
    [
        (-1245, 1370, 1540, 92, 0),
        (-1160, 1170, 1730, 260, 0),
        (-930, 1100, 1875, 385, 0),
        (-740, 1110, 1895, 398, 0),
        (-500, 1080, 1855, 362, 0),
        (-160, 940, 1822, 415, 0),
        (150, 920, 1835, 426, 0),
        (520, 952, 1940, 385, 0),
        (800, 983, 1900, 369, 0),
        (1030, 1060, 1750, 326, 0),
        (1175, 1190, 1610, 204, 0),
        (1220, 1320, 1470, 75, 0),
    ],
    65,
)
sections(
    [
        (1310, 520, 1130, 242, 0),
        (1630, 540, 1190, 333, 0),
        (1860, 580, 1265, 276, 0),
        (2050, 782, 1310, 216, 0),
        (2220, 946, 1370, 179, 0),
        (2380, 1125, 1440, 147, 0),
        (2450, 1230, 1425, 116, 0),
        (2485, 1310, 1390, 52, 0),
    ],
    115,
    True,
)
for s in (-1, 1):
    oval(796, 1445, s * 235, 202, 420, 166, 0.46, 82)
    oval(965, 1255, s * 174, 220, 223, 179, 0.3, 65)
    oval(944, 1820, s * 185, 450, 100, 97, 0.99, 52)
    oval(-891, 1400, s * 209, 332, 440, 213, -0.25, 88)
    oval(-1060, 1310, s * 183, 178, 344, 162, -0.43, 65)
    # Stifle, gaskin, point of hock, cannon and fetlock. Stagger the support.
    dx = 105 * s
    z = s * 218
    sections(
        [
            (140, -985 + dx, -838 + dx, 73, z),
            (249, -1008 + dx, -861 + dx, 68, z),
            (430, -1042 + dx, -910 + dx, 59, z),
            (590, -1095 + dx, -902 + dx, 86, z),
            (653, -1110 + dx, -865 + dx, 95, z),
            (845, -1048 + dx * 0.7, -708 + dx * 0.7, 127, z),
            (1080, -1070 + dx * 0.3, -567 + dx * 0.3, 171, z),
            (1250, -1140, -620, 180, z),
            (1420, -1080, -720, 162, z),
        ],
        73,
        True,
    )
    oval(-760 + dx * 0.4, 1130, z * 1.20, 164, 286, 133, 0.31, 48)
    oval(-957 + dx, 215, z, 95, 98, 83, 0, 24)
    if s < 0:
        sections(
            [
                (137, 816, 960, 68, z),
                (237, 797, 935, 66, z),
                (414, 824, 937, 58, z),
                (604, 816, 975, 79, z),
                (660, 812, 985, 88, z),
                (803, 786, 974, 90, z),
                (1040, 701, 992, 128, z),
                (1230, 652, 1054, 164, z),
                (1390, 732, 1048, 143, z),
            ],
            66,
            True,
        )
        oval(857, 212, z, 91, 90, 80, 0, 22)
    for x in ([-937 + dx, 865] if s < 0 else [-937 + dx]):
        # A slanted pastern and a hoof flaring at the bearing edge.
        sections(
            [
                (-40, x - 86, x + 178, 112, z),
                (16, x - 83, x + 170, 109, z),
                (95, x - 66, x + 112, 91, z),
                (118, x - 62, x + 85, 76, z),
                (195, x - 72, x + 40, 61, z),
                (238, x - 57, x + 29, 55, z),
            ],
            21,
            True,
        )
        oval(x + 14, 104, z, 89, 33, 94, -0.035, 13)

# Bent forearm, fractured just short of the raised knee.
stroke(
    [(815, 1290, 203, 164), (952, 1065, 219, 144), (1162, 827, 211, 96), (1240, 713, 213, 104)],
    42,
    scale=(1, 0.96, 0.9),
)
oval(1001, 1054, 281, 218, 105, 78, -0.89, 36)
# Tail with a missing lower end. Leave two curving flutes in the stone.
stroke(
    [
        (-1090, 1650, 0, 111),
        (-1258, 1518, 0, 105),
        (-1329, 1250, 18, 91),
        (-1337, 996, 42, 111),
        (-1391, 727, 90, 85),
    ],
    30,
    scale=(0.92, 1, 1.27),
)
for s in (-1, 1):
    stroke(
        [
            (-1242, 1522, s * 118, 14),
            (-1317, 1251, 18 + s * 117, 17),
            (-1307, 997, 42 + s * 131, 20),
            (-1387, 779, 76 + s * 113, 14),
        ],
        11,
        True,
    )

# Cranium, jaw, bridge, soft muzzle. An undercut separates the chin and
# throat. Leave a roll of marble above each socket and the flare of the nose.
oval(1395, 2323, 0, 215, 163, 162, -0.54, 55)
oval(1573, 2179, 0, 321, 127, 130, -0.84, 55)
oval(1709, 1967, 0, 121, 100, 134, -0.89, 26)
oval(1755, 1978, 0, 115, 86, 138, -0.90, 22)
oval(1652, 1922, 0, 89, 69, 108, -0.62, 17)
for s in (-1, 1):
    oval(1415, 2206, s * 76, 165, 127, 109, -0.97, 44)
    oval(1502, 2304, s * 139, 101, 47, 45, -0.45, 23)
    oval(1537, 2268, s * 170, 76, 48, 65, -0.29, 12, True)
    oval(1540, 2261, s * 121, 46, 25, 31, -0.25, 10)
    oval(1747, 2012, s * 108, 74, 53, 47, -0.8, 20)
    oval(1770, 2011, s * 137, 53, 33, 69, -0.94, 10, True)
    stroke(
        [(1612, 2046, s * 103, 10), (1664, 1966, s * 115, 17), (1716, 1897, s * 83, 19), (1739, 1870, 0, 14)],
        7,
        True,
    )
    # One ear has lost its tip.
    stroke(
        [(1347, 2412, s * 79, 64), (1334, 2515, s * 112, 50), (1340 + s * 24, 2617 + 31 * s, s * 121, 12)],
        15,
        scale=(0.79, 1, 1.04),
    )
    oval(1374, 2532, s * 112, 34, 67, 32, 0.02, 9, True)
# Forelock, crest and a succession of worn, swept locks down the neck.
stroke([(1395, 2463, 0, 61), (1510, 2428, 0, 49), (1582, 2366, 0, 26)], 16)
locks = [
    (1302, 2444, 1298, 2337, 1249, 2267, 130, 176),
    (1218, 2414, 1215, 2282, 1147, 2209, 145, 185),
    (1134, 2367, 1113, 2230, 1037, 2161, 147, 191),
    (1050, 2304, 1017, 2164, 934, 2092, 145, 197),
    (961, 2233, 921, 2094, 837, 2023, 156, 216),
    (874, 2151, 832, 2021, 750, 1955, 168, 216),
    (782, 2068, 740, 1942, 647, 1891, 172, 241),
    (695, 1993, 640, 1891, 550, 1827, 187, 272),
]
for x, y, u, v, a, b, h, w in locks:
    for s in (-1, 1):
        stroke(
            [
                (x, y, 0, 65),
                (x - 22, y - 24, s * (h - 50), 64),
                (u, v, s * (w - 22), 43),
                (a, b, s * (w - 14), 18),
            ],
            20,
            scale=(1.06, 1, 0.9),
        )
        stroke(
            [
                (x + 26, y + 29, 0, 11),
                (x + 14, y - 9, s * (h - 33), 15),
                (u + 14, v + 10, s * (w + 13), 13),
                (a + 30, b + 9, s * (w + 15), 8),
            ],
            9,
            True,
        )

# The rider's mantle bunches behind the hips, then falls in deep folds.
oval(-309, 1847, 0, 411, 133, 333, 0.04, 43)
oval(-87, 1990, 0, 273, 250, 282, -0.12, 36)
oval(-66, 2225, 0, 212, 278, 254, -0.05, 35)
for s in (-1, 1):
    oval(-322, 1760, s * 277, 374, 146, 115, 0.41, 36)
    for i in range(3):
        stroke(
            [
                (-163, 1982 - 62 * i, s * (226 + 58 * i), 54),
                (-375, 1923 - 77 * i, s * (287 + 50 * i), 51),
                (-550, 1799 - 76 * i, s * (316 + 30 * i), 44),
                (-648 + 28 * i, 1653 - 66 * i, s * (311 + 24 * i), 21),
            ],
            17,
            scale=(1, 1, 0.71),
        )
    # Hem of the tunic over the upper thigh, worn knee and broken shin.
    stroke(
        [(-61, 1970, s * 201, 182), (141, 1804, s * 357, 149), (340, 1590, s * 439, 109)],
        35,
        scale=(1, 1, 0.91),
    )
    oval(334, 1571, s * 438, 108, 120, 104, 0.16, 24)

    for i in range(3):
        stroke(
            [
                (-191 + 82 * i, 2004, s * (222 - 20 * i), 43),
                (-112 + 99 * i, 1904, s * (321 + 28 * i), 54),
                (-21 + 114 * i, 1773, s * (423 + 24 * i), 44),
                (61 + 97 * i, 1653, s * (450 + 25 * i), 21),
            ],
            17,
        )
    stroke([(-194, 1944, s * 313, 12), (-99, 1779, s * 435, 22), (27, 1623, s * 447, 12)], 12, True)
    stroke([(-161, 2070, s * 261, 14), (5, 1989, s * 345, 19), (204, 1780, s * 495, 12)], 10, True)


# Shear planes against uneven bedding. Remove more of one side of the
# waist, the outer corner of the knee and the tip of the tail.
def fracture(lo, hi, plane, amp):
    view, (x, y, z) = region(lo, hi)
    wave = (
        np.sin(0.032 * x + 0.023 * z) * np.cos(0.029 * y - 0.038 * z)
        + 0.50 * np.sin(0.075 * x + 0.061 * y - 0.083 * z)
        + 0.24 * np.sin(0.134 * x - 0.115 * y + 0.114 * z)
    )
    carve(view, -plane(x, y, z) + amp * wave, 10, True)


fracture(
    (-325, 2090, -403),
    (224, 2580, 403),
    lambda x, y, z: y - 2332 + 0.15 * z - 0.17 * x + np.maximum(0, -0.53 * x - 0.42 * z - 70),
    29,
)
fracture(
    (1030, 510, 10), (1440, 952, 410), lambda x, y, z: 768 - y + 0.45 * (x - 1195) + 0.22 * (z - 210), 23
)
fracture((-1510, 506, -170), (-1170, 914, 296), lambda x, y, z: 806 - y - 0.42 * (x + 1385) + 0.11 * z, 17)
for s in (-1, 1):
    # Break the shin before joining it to the horse so the shear cannot
    # extend into the unbroken marble of the ribs behind it.
    lo, hi = (40, 990, 442 * s - 176), (490, 1700, 442 * s + 176)
    view, _ = region(lo, hi)
    saved = view.copy()
    view.fill(500)
    stroke([(331, 1551, s * 432, 97), (265, 1317, s * 454, 84), (217, 1196, s * 450, 73)], 17)
    fracture(lo, hi, lambda x, y, z: 1310 + s * 47 - y + 0.32 * (x - 244) + 0.22 * (s * z - 450), 19)
    carve(view, saved, 17)

# Lost flakes at exposed edges and a few large, shallow spalls.
for chip in [
    (-183, 2274, -211, 91, 76, 70, 0.41),
    (106, 2318, 161, 85, 65, 96, -0.5),
    (-132, 2183, 207, 61, 87, 52, 0.35),
    (1194, 815, 294, 62, 52, 40, 0.64),
    (1785, 1888, -85, 58, 48, 58, -0.56),
    (-1267, 1470, -151, 81, 116, 68, 0.17),
    (1119, 1358, -329, 152, 40, 63, 1.11),
    (-1030, 1502, -422, 124, 54, 49, -0.91),
    (830, 1592, 397, 142, 42, 40, 0.87),
    (-367, 1721, -433, 84, 61, 60, 0.62),
    (-825, 606, 295, 51, 42, 50, 0.15),
    (949, 65, -308, 65, 67, 48, 0.4),
]:
    oval(*chip, k=10, cut=True)

# Close deep slits before cutting the finer relief.
grey_opening(field, size=5, output=field)


def flute(path, width, depth, threshold=0):
    # Raised ridges and narrow chisel cuts follow the existing outline
    # on both flanks. Fade each brush stroke near the sagittal plane.
    path = np.array(path)
    lo = np.min(path, axis=0) - width * 3
    hi = np.max(path, axis=0) + width * 3
    view, (x, y, z) = region([*lo, -700], [*hi, 700])
    distance = np.full_like(x + y, 1e6)
    for (a, b), (u, v) in zip(path, path[1:]):
        dx, dy = u - a, v - b
        t = np.clip(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), 0, 1)
        distance = np.minimum(distance, (x - a - dx * t) ** 2 + (y - b - dy * t) ** 2)
    offset = depth * np.exp(-distance / (width * width))
    index = np.arange(len(view), dtype="f")[:, None, None]
    sample = index - np.sign(z) * offset * np.clip((abs(z) - threshold) / 68, 0, 1) / step
    base = np.clip(sample.astype(int), 0, len(view) - 2)
    f = np.clip(sample - base, 0, 1)
    view[:] = (1 - f) * np.take_along_axis(view, base, axis=0) + f * np.take_along_axis(
        view, base + 1, axis=0
    )


for x, y, u, v, a, b, _, _ in locks:
    flute([(x, y - 6), (u + 27, v + 8), (a + 31, b - 15)], 32, 45, 64)
    flute([(x - 32, y - 19), (u - 8, v + 13), (a - 1, b - 3)], 20, -28, 66)
for i in range(3):
    flute(
        [(-183, 1991 - 75 * i), (-387, 1934 - 73 * i), (-574, 1824 - 76 * i), (-661 + 34 * i, 1690 - 77 * i)],
        37,
        36,
        165,
    )
    flute(
        [(-186, 1955 - 75 * i), (-396, 1898 - 73 * i), (-579, 1781 - 76 * i), (-663 + 34 * i, 1651 - 77 * i)],
        21,
        -26,
        205,
    )
    flute([(-141 + 80 * i, 1954), (-51 + 103 * i, 1792), (49 + 109 * i, 1642)], 38, 32, 222)
    flute([(-97 + 80 * i, 1950), (-6 + 103 * i, 1797), (96 + 109 * i, 1655)], 19, -26, 245)
# A worn line of the bridle passes below the eye, ending in a boss.
flute([(1334, 2412), (1403, 2294), (1547, 2151), (1640, 2028)], 24, 30, 58)
flute([(1612, 2057), (1676, 2090), (1741, 2149)], 26, 30, 35)
flute([(1641, 2029), (1645, 2031)], 34, 32, 55)
flute([(1481, 2279), (1523, 2294), (1587, 2272)], 19, 21, 67)
flute([(1598, 2043), (1655, 1968), (1715, 1904)], 15, -24, 49)
flute([(1338, 2263), (1350, 2160), (1418, 2090)], 24, -16, 75)
flute([(655, 1738), (810, 1464), (830, 1323), (765, 1116)], 38, -27, 213)
flute([(1172, 1519), (1067, 1468), (980, 1328)], 34, -18, 173)
flute([(-703, 1690), (-602, 1369), (-645, 1172)], 43, -26, 238)
flute([(-1287, 1477), (-1326, 1204), (-1350, 945), (-1388, 824)], 23, -25, 40)
# Recess the nostril and lid after the wide stone fillets. The cheek
# strap and the swept mane remain visible from the foot of the pedestal.
for s in (-1, 1):
    oval(1773, 2014, 139 * s, 58, 30, 65, -0.97, 9, True)
    oval(1539, 2261, 168 * s, 64, 38, 64, -0.29, 9, True)
    oval(1534, 2258, 116 * s, 45, 22, 28, -0.22, 7)
    oval(1364, 2520, 114 * s, 29, 60, 28, 0.12, 10, True)
flute([(1511, 2266), (1540, 2279), (1584, 2264)], 12, 14, 51)
flute([(1706, 2023), (1748, 2064), (1797, 2054)], 22, 16, 45)
flute([(1470, 2117), (1580, 2003), (1650, 1939), (1703, 1892)], 18, -17, 24)
flute([(1253, 2355), (1216, 2231), (1185, 2190)], 18, -19, 64)
flute([(1148, 2288), (1116, 2166), (1056, 2123)], 21, -14, 77)
flute([(1053, 2220), (1011, 2084), (949, 2057)], 20, -17, 84)
flute([(956, 2122), (906, 2018), (837, 1977)], 19, -15, 91)
flute([(837, 2027), (785, 1957), (722, 1906)], 21, -19, 103)

# Correlated weathering wears away long smooth edges without turning the
# entire surface into gravel. Only sample within the surface band.
rng = np.random.default_rng(742)
for size, depth in [(138, 5.6), (56, 3.1), (23, 1.65)]:
    scale = step / size
    lattice = rng.standard_normal(np.ceil(np.array(field.shape) * scale).astype(int) + 2, dtype="f")
    for start in range(0, len(field), 16):
        slab = field[start : start + 16]
        band = np.nonzero(abs(slab) < 35)
        coords = np.array(band, dtype="f")
        coords[0] += start
        slab[band] += depth * map_coordinates(lattice, coords * scale, order=1)

# Discard any chips completely shed by the carving.
gaussian_filter(field, 0.79, output=field)
solid = binary_fill_holes(field < 0)
islands, _ = label(solid)
main = np.argmax(np.bincount(islands.ravel())[1:]) + 1
field[(islands == main) & (field > 0)] = -5
field[(islands != main) & (field < 0)] = 5
del islands, solid
points, faces, *_ = marching_cubes(field, 0, spacing=(step,) * 3, allow_degenerate=False)
points, faces = simplify(points[:, ::-1].copy() + origin, faces, target_count=13500, agg=7)
assert len(points) < 65536 and faces.max() < len(points)
faces = faces.astype("<u2")
# Soften the thinnest edges left by reduction, then quantise to tenths of a mm.
ring = np.roll(faces, 1, axis=1).ravel()
for _ in range(2):
    near = np.column_stack([np.bincount(faces.ravel(), points[ring, i]) for i in range(3)])
    points += 0.115 * (near / np.bincount(faces.ravel())[:, None] - points)
points[:, 1] = np.maximum(points[:, 1], -22)
p = np.rint(points * 10).astype("<i2")
a, b, c = p.astype(float)[faces].transpose(1, 0, 2)
normals = np.cross(b - a, c - a)
if (normals * a).sum() < 0:
    faces = faces[:, ::-1]
edges = np.stack([faces, np.roll(faces, 1, axis=1)], axis=-1).reshape(-1, 2)
# Each directed edge must occur exactly once, paired with its reverse.
# Euler characteristic two rules out through-holes in this one carving.
assert np.all(np.linalg.norm(normals, axis=1) > 0)
assert len(np.unique(edges, axis=0)) == len(edges)
assert np.all(np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)[1] == 2)
assert len(p) - len(edges) // 2 + len(faces) == 2


def pack(x):
    return base64.b64encode(x.tobytes()).decode("ascii")


dest = Path(__file__).resolve().parents[1] / "src/benevento/caballus.json"
dest.write_text(json.dumps(dict(vertices=pack(p), indices=pack(faces))) + "\n")
print(len(p), len(faces), p.min(0), p.max(0))
