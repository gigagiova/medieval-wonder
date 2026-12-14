"""Portrait sculpts for Benevento's lane animals.

Run with numpy, scipy, vtk, xatlas and Pillow. All commands below work in
sculpt units (1 mm on the hound). Y is up and Z points toward the nose.
"""

import base64
import json
from pathlib import Path

import numpy as np
from scipy import ndimage
from scipy.interpolate import PchipInterpolator
import vtk
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy
from anso.groom import Groom

OUT = Path(__file__).parents[1] / "public/models/animals"
OUT.mkdir(exist_ok=True)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


class Wax:
    def __init__(self):
        self.origin = np.array([-205, -28, -806])
        self.step = 2.5
        self.field = np.full((580, 380, 166), 180, dtype="f")

    def stroke(self, a, b, blend=18, scale=(1, 1, 1), cut=False):
        a, b = np.asarray(a), np.asarray(b)
        scale = np.asarray(scale)
        pad = (max(a[3], b[3]) + blend + 6) * scale
        low = np.maximum(0, np.floor((np.minimum(a[:3], b[:3]) - self.origin - pad) / self.step).astype(int))
        high = np.minimum(
            self.field.shape[::-1],
            np.ceil((np.maximum(a[:3], b[:3]) - self.origin + pad) / self.step).astype(int),
        )
        box = tuple(slice(l, h) for l, h in zip(low[::-1], high[::-1]))
        view = self.field[box]
        z, y, x = np.ogrid[box]
        p = [(axis * self.step + o - i) / s for axis, o, i, s in zip([x, y, z], self.origin, a, scale)]
        d = (b[:3] - a[:3]) / scale
        t = np.clip(sum(i * j for i, j in zip(p, d)) / max(1, d @ d), 0, 1)
        sdf = np.sqrt(sum((i - j * t) ** 2 for i, j in zip(p, d))) - a[3] - (b[3] - a[3]) * t
        signed = -view if cut else view
        merged = np.minimum(signed, sdf) - np.maximum(blend - np.abs(signed - sdf), 0) ** 2 / (4 * blend)
        view[:] = -merged if cut else merged

    def mass(self, x, y, z, w, h, d, k=20, cut=False):
        p = (x, y, z, w)
        self.stroke(p, p, k, (1, h / w, d / w), cut)

    def sweep(self, knots, k=12, scale=(1, 1, 1), cut=False):
        for a, b in zip(knots, knots[1:]):
            self.stroke(a, b, k, scale, cut)

    def pinna(self, side, cat):
        # One continuous sheet in the distance field. The lateral axis
        # describes the width of the leaf and the other its cup or fold.
        box = np.s_[432:505, 221:350, 6:159]
        z, y, x = np.ogrid[box]
        x = (self.origin[0] + x * self.step) * side
        z = self.origin[2] + z * self.step
        y = self.origin[1] + y * self.step
        if cat:
            # Root behind the orbit, wide at the base, sloping out from
            # the temple. The margin rolls forward on either side.
            t = np.clip((y - 657) / (147 + side * 6), 0, 1)
            u = x - (62 + 54 * t + side * t * 7 + 9 * np.sin(3.5 * t))
            span = 50 * np.sqrt(1 - t**1.9) * (1 - 0.59 * t) + 3
            v = np.clip(u / span, -1, 1)
            back = 353 - 8 * t + 19 * t * t - 0.52 * u
            cup = (44 * v * v - 14) * (1 - t**1.55)
            rim = 6 * smooth(abs(v), 0.76, 1) * (1 - t * t)
            depth = z - back - cup - rim
            sdf = np.maximum.reduce(
                np.broadcast_arrays(
                    abs(u) - span, abs(depth) - (9 + rim * 0.62 - 5 * t), 657 - y, y - 804 - side * 6
                )
            )
            # Fade into the skull only at the root.
            blend = 5 + 18 * (1 - t) ** 3
        else:
            # Short, forward-breaking ear. Sweep a tapered leaf down
            # over the temple from a high curved fold to a rounded point.
            t = np.clip((722 - y) / (136 + 10 * side), 0, 1)
            v = z - (354 + 65 * t - 16 * np.sin(3 * t))
            span = 48 * np.sqrt(1 - t**1.46) + 4
            u = np.clip(v / span, -1, 1)
            arc = 106 + 3 * t + 21 * np.sin(t * 3.08) + side * 4 * t
            depth = x - arc + v * 0.37 + 14 * u * u * (1 - t)
            sdf = np.maximum.reduce(
                np.broadcast_arrays(abs(v) - span, abs(depth) - (12 - 6 * t), 586 - 10 * side - y, y - 722)
            )
            blend = 11
            self.sweep(
                [(side * 65, 687, 352, 34), (side * 91, 720, 356, 26), (side * 112, 712, 360, 19)],
                14,
                (1, 0.86, 1.52),
            )
        view = self.field[box]
        view[:] = np.minimum(view, sdf) - np.maximum(blend - np.abs(view - sdf), 0) ** 2 / (4 * blend)

    def sculpt(self, cat):
        m, s = self.mass, self.sweep
        # Different lines of action. The hound's deep breast turns up into
        # a tucked loin, the cat carries its long spine lower in front.
        m(0, 419, -220, 98 if cat else 103, 120, 136)
        m(0, 425, -40, 79 if cat else 84, 98 if cat else 97, 230, 58)
        m(0, 392, 116, 92 if cat else 109, 121 if cat else 164, 171, 45)
        m(0, 405, 212, 83, 122, 99, 42)
        s([(0, 454, 183, 109), (0, 514, 255, 91), (0, 596, 333, 81)], 51, (0.83, 1, 1))
        # Change the shape of the feathering down the tail.
        if cat:
            rail = [
                (0, 471, -288, 35),
                (0, 506, -374, 35),
                (0, 605, -437, 39),
                (4, 735, -455, 41),
                (25, 810, -498, 37),
                (38, 829, -561, 34),
                (34, 799, -612, 27),
                (29, 772, -620, 13),
            ]
        else:
            rail = [
                (0, 469, -300, 44),
                (0, 442, -389, 38),
                (5, 370, -466, 37),
                (9, 300, -531, 35),
                (8, 268, -624, 30),
                (1, 279, -677, 19),
                (-4, 316, -720, 5),
            ]
            for j in range(5):
                s(
                    [
                        (5, 438 - 41 * j, -378 - 54 * j, 24 - j * 2),
                        (3, 367 - 35 * j, -410 - 54 * j, 21 - j * 2),
                        (2, 335 - 29 * j, -446 - 53 * j, 4),
                    ],
                    12,
                    (0.72, 1, 1),
                )
        q = np.linspace(0, len(rail) - 1, 26)
        s(PchipInterpolator(np.arange(len(rail)), rail)(q), 11)
        for d in [-1, 1]:
            x = d * (56 if cat else 66)
            if cat:
                # Sliding blade, rounded elbow, soft wrist and short pads.
                s([(d*62,473,114,39),(d*72,390,193,48),(x,343,213,46),
                   (x,263,151,41),(x,212,164,34),(x,119,196,26),
                   (x,79,206,24),(x,36,225,27)],21,(1,1,1.19))
                s([(d*73,391,130,42),(x,298,127,39),(x,213,139,22),
                   (x,136,179,15)],21)
                m(x,378,-217,61,122,102,34)
                s([(d*67,364,-214,61),(d*68,280,-140,51),
                   (x,231,-178,42),(x,154,-251,29),(x,124,-257,24),
                   (x,59,-237,22),(x,34,-220,24)],16)
                s([(x,341,-244,42),(x,271,-218,41),
                   (x,213,-241,28),(x,150,-266,16)],17)
            else:
                # The shoulder wraps around the brisket. Brachial muscle
                # behind the elbow and a long taper down the radius.
                s([(d*60,474,106,41),(d*80,408,184,52),(x,360,221,50),
                   (x,278,151,46),(x,228,159,41),(x,166,192,32),
                   (x,105,203,26),(x,78,208,28),(x,33,226,28)],22,(1,1,1.18))
                s([(d*86,392,129,44),(d*79,309,122,43),
                   (x,250,127,36),(x,156,174,17)],20)
                s([(x,283,188,31),(x,227,201,27),(x,149,212,17)],14)
                m(x,384,-217,69,123,110,31)
                s([(d*74,376,-222,69),(d*82,303,-156,61),
                   (x,259,-163,52),(x,205,-224,40),(x,155,-268,29),
                   (x,112,-265,25),(x,64,-239,24),(x,36,-221,28)],19)
                s([(x,354,-257,55),(x,284,-243,44),
                   (x,224,-253,32),(x,159,-279,16)],17)
            for z in (233, -211):
                m(x, 29, z, 37 if cat else 39, 29, 42 if cat else 48, 11)
                for dx in (-25, -9, 9, 25):
                    m(x+dx,19,z+(28 if cat else 36)-abs(dx)*.43,
                      13 if cat else 15,20,21 if cat else 25,5)
        # A single sweeping line from breastbone to throat.
        s([(0, 520, 239, 65), (0, 433, 263, 49), (0, 341, 262, 35)], 33, (1.33, 1, 1))
        # Occiput and frontal plane. Leave a step between the brow and
        # the nose bridge. The jaw recedes under the whisker pads.
        m(0, 642, 369, 110 if cat else 94, 96 if cat else 93, 112, 27)
        m(0, 587, 415, 72 if cat else 69, 56, 65 if cat else 87, 34)
        m(0, 559, 453 if cat else 491, 41 if cat else 46, 30, 48 if cat else 70, 15)
        if cat:
            s([(0, 642, 449, 31), (0, 622, 480, 22), (0, 603, 507, 18)], 14, (1, 1, 1))
        else:
            s([(0, 635, 440, 44), (0, 604, 501, 38), (0, 602, 552, 35)], 19, (1.14, 0.89, 1))
        for d in [-1, 1]:
            m(56 * d, 609, 418, 45 if cat else 38, 48, 55, 27)
            s(
                [
                    (d * 54, 604, 422, 40),
                    (d * 31, 588, 477, 29),
                    (d * 19, 590, 492 if cat else 546, 30 if cat else 33),
                ],
                14,
                (1, 0.91, 1),
            )
            s(
                [(d * 24, 667, 451, 18), (d * 54, 678 + (d + 1) * 2, 446, 17), (d * 86, 668, 416, 19)],
                16,
                (1, 0.86, 1),
            )
            # Broad zygomatic arch, narrowing under the ear.
            if cat:
                m(d * 78, 618, 376, 39, 54, 73, 26)
            # A cheek ruff, the hollow behind the jaw, separate locks
            # of guard hair on the breast, and the paired scapular ridges.
            for j in range(4):
                s([(d*(78-j*4),638-j*16,402,32-j),
                   (d*(105-j*4),622-j*19,359,17),
                   (d*(113-j*6),591-j*19,325-j*3,6)], 17, (1,.76,1.26))
                s([(d*(20+j*9),498-j*21,289,31-j*2),
                   (d*(23+j*11),442-j*22,305-j*4,13),
                   (d*(21+j*12),410-j*23,302-j*4,2)], 12)
            s([(d*54,511,98,24),(d*82,455,156,33),(d*85,378,204,28)],29)
            s([(d*84,430,-246,33),(d*91,368,-197,34),(d*72,298,-148,23)],21)
            self.pinna(d, cat)
            # Malar arch and supraorbital pad close around the globe.
            m(d*73,622,428,34,34,37,15)
            s([(d*32,664,457,11),(d*54,672,450,17),(d*79,665,438,15),
               (d*89,647,413,10)],10)
            m(d*55,645,464,24 if cat else 21,18,19,8,True)
            # Weight in the paired whisker pads and a softer lower jaw.
            if cat:
                m(d*25,590,497,32,26,35,11)
                m(d*14,558,473,23,22,29,14)
            else:
                m(d*32,590,544,33,34,35,21)
                m(d*19,555,519,26,22,42,19)
            # Guard locks break the outline at the jaw and throat.
            for j in range(6):
                x = 90-4*j
                y = 614-11*j
                s([(d*x,y,383,17),(d*(x+14),y-15,365,14),
                   (d*(x+17+j%3*2),y-42,342-j%2*8,4)],11)
        m(0,582 if cat else 581,528 if cat else 587,3,16,9,4,True)
        self.field = ndimage.gaussian_filter(self.field, 0.91)

    def extract(self):
        grid = vtk.vtkImageData()
        grid.SetOrigin(*self.origin)
        grid.SetDimensions(*self.field.shape[::-1])
        grid.SetSpacing(*([self.step] * 3))
        grid.GetPointData().SetScalars(numpy_to_vtk(self.field.ravel()))
        surface = vtk.vtkFlyingEdges3D()
        surface.SetInputData(grid)
        surface.ComputeNormalsOff()
        surface.SetValue(0, 0)
        largest = vtk.vtkPolyDataConnectivityFilter()
        largest.SetInputConnection(surface.GetOutputPort())
        largest.SetExtractionModeToLargestRegion()
        largest.Update()
        self.surface = largest.GetOutput()

    def reduce(self, budget):
        reducer = vtk.vtkQuadricDecimation()
        reducer.SetInputData(self.surface)
        reducer.SetTargetReduction(1 - budget / self.surface.GetNumberOfCells())
        reducer.Update()
        poly = reducer.GetOutput()
        normal = vtk.vtkPolyDataNormals()
        normal.SetInputData(poly)
        normal.SplittingOff()
        normal.ConsistencyOn()
        normal.AutoOrientNormalsOn()
        normal.Update()
        surf = normal.GetOutput()
        points = vtk_to_numpy(surf.GetPoints().GetData()).copy()
        points[:, 1] = np.maximum(points[:, 1], 0.5)
        tri = vtk_to_numpy(surf.GetPolys().GetConnectivityArray()).reshape(-1, 3).copy()
        normals = vtk_to_numpy(surf.GetPointData().GetNormals()).copy()
        # Decimation leaves occasional thin triangles across the bending
        # surfaces. Redistribute those vertices along the tangent plane,
        # keeping sole heights, facial detail and the outline intact.
        idx, adj = tri.ravel(), np.roll(tri, 1, axis=1).ravel()
        degree = np.bincount(idx, minlength=len(points))[:, None]
        for _ in range(3):
            a, b, c = points[tri].transpose(1, 0, 2)
            cross = np.cross(b-a, c-a)
            area = (cross * normals[tri].mean(axis=1)).sum(axis=1)
            edges = np.square(points[idx]-points[adj]).sum(axis=1).reshape(-1,3)
            weak = area < .125 * edges.max(axis=1)
            jj = np.unique(tri[weak])
            jj = jj[(points[jj,1] > 36) & (points[jj,2] < 319)]
            if not len(jj):
                break
            centre = np.zeros_like(points)
            np.add.at(centre, idx, points[adj])
            delta = centre[jj] / degree[jj] - points[jj]
            delta -= normals[jj] * (delta * normals[jj]).sum(axis=1, keepdims=True)
            points[jj] += .35 * delta
        return points, tri, normals


def markings(points, cat, rough=0):
    x, y, z = points.T
    a = np.abs(x)
    # Darkness, main coat and milk-white are the three palette stops.
    cheek = smooth(z, 360, 463) * smooth(y, 535, 605)
    muzzle = smooth(z, 447, 487) * smooth(y, 626, 594)
    breast = smooth(z, 238, 312) * smooth(y, 570, 480) * smooth(y, 238, 323)
    bib = smooth(a + rough * 4, 87 - 14 * np.sin(0.036 * y), 35)
    socks = smooth(y, 109 + 20 * np.sin(0.036 * x) + rough * 8, 62)
    if cat:
        # Unequal tapered markings flowing back from the shoulders.
        paint = 0.02 + 0.10 * np.cos(z * 0.022 + y * 0.009)
        for k, (start, end, bow, w) in enumerate(
            [
                (-271, 371, 28, 21),
                (-205, 306, 41, 28),
                (-131, 352, 32, 20),
                (-56, 300, 27, 24),
                (-2, 391, 22, 14),
                (67, 370, 44, 30),
                (158, 302, 66, 23),
                (210, 421, 34, 15),
            ]
        ):
            t = smooth(y, end - 20, 516)
            curve = start - bow * (1 - t) ** 1.55 + 16 * np.sin(0.02 * y + k * 0.74) + rough * 4
            paint -= 0.87 * smooth(abs(z - curve), w * t + 7, 2) * t * smooth(z, -360, -304)
        paint = np.minimum(paint, -0.4 * smooth(y, 459, 537) * smooth(z, 250, 174))
        # Rings turn around the curved tail and break at its dark tip.
        tail = smooth(-z, 327, 407)
        paint = (1 - tail) * paint + tail * (
            -0.16
            - 0.62 * smooth(np.sin(0.053 * (0.75 * y - 0.87 * z) + 0.014 * x), -0.16, 0.71)
            - 0.6 * smooth(-z, 575, 622)
        )
        # A forked M on the forehead. Shadows follow each zygomatic arch.
        brow = smooth(y, 648, 691) * smooth(z, 356, 440)
        marks = smooth(abs(a - 0.35 * (y - 650) - 7 + rough * 1.9), 15, 2) + smooth(
            abs(a + 0.21 * (y - 673) - 45 + rough * 2), 14, 1
        )
        paint -= 0.85 * brow * marks
        for k in range(2):
            line = 642 - 23 * k - 0.53 * (a - 58) + 0.010 * (a - 74) ** 2
            paint -= 0.81 * smooth(abs(y - line + rough * 2), 12, 2) * smooth(a, 53, 79) * cheek
        paint -= 0.75 * smooth(y, 730, 793) * smooth(a, 58, 96)
        paint += 0.34 * smooth(abs(y - 624 + 0.22 * (a - 55)), 14, 5) * cheek
    else:
        saddle = smooth(y + 44 * np.cos(0.014 * z) + 0.26 * z + rough * 6, 347, 410) * smooth(z, 243, 88)
        saddle = np.maximum(saddle, smooth(-z, 335, 430) * smooth(-z, 689, 584) * smooth(y, 293, 355))
        paint = 0.10 - 0.91 * saddle
        paint -= 0.82 * smooth(a, 95, 124) * smooth(z, 238, 341) * smooth(z, 458, 391) * smooth(y, 470, 552)
        paint -= 0.63 * smooth(y, 728, 687) * smooth(y, 589, 635) * smooth(z, 413, 452) * smooth(a, 30, 50)
        paint += (
            0.51 * smooth(np.hypot((a - 56) * 0.68, y - 676 + 0.07 * (a - 56) + 2 * rough), 18, 6) * cheek
        )
        paint += 0.86 * smooth(-z, 619, 669)
        paint -= 0.77*smooth(z,474,555)*smooth(y,562,611)
        paint -= 0.61*smooth(a,76,121)*smooth(y,583,650)*smooth(z,249,332)
    white = np.maximum.reduce(
        [
            socks,
            breast * bib,
            muzzle * (0.93 if cat else 0.24),
            smooth(a + rough * 3, (12 if cat else 6) + 4 * np.cos(0.05 * y), 1) * smooth(z, 413, 461) * smooth(y, 735, 652),
        ]
    )
    return np.clip(paint * (1 - white) + white, -1, 1)


class Coat(Groom):
    def __init__(self, cat, v):
        super().__init__()
        self.cat = cat
        x, y, z = v.T
        head = smooth(z + 0.48 * y, 535, 640)
        # Bend the hair flow around the eyes, brisket and flanks.
        dx = np.sign(x) * head * (0.31 + 0.58 * smooth(z, 403, 480))
        dy = -0.62 - 0.72 * smooth(y, 324, 130) + head * 0.55 * np.tanh((y - 641) / 27)
        dy += head * 1.49 * smooth(y, 668, 749)
        dy += smooth(-z, 327, 423) * (1.72 if cat else -0.16)
        dz = -0.92 + 0.76 * smooth(y, 345, 120) + 0.47 * head
        self.guides.append(np.column_stack([dx, dy, dz]))
        self.distance.append(np.zeros(len(v)))

    def finish(self, tex, mask, coords):
        rough = tex[:, :, 0][mask] * 0.53 + tex[:, :, 1][mask] * 0.54
        tex[:, :, 2][mask] = markings(coords, self.cat, rough) * 2.94


def fabric(name, v, f, n, cat):
    atlas = Coat(cat, v)
    return atlas.unwrap(OUT / (name + ".webp"), v / 1000, n, f, 0)


class Front:
    """Project the sculpted lids and lip line onto the final reduced face."""

    def __init__(self, v, f):
        tri = v[f][np.min(v[f, 1], axis=1) > 439]
        a, b, c = tri.transpose(1, 0, 2).astype(float)
        self.a = a
        self.u = b - a
        self.w = c - a
        u, w = self.u, self.w
        self.det = u[:, 0] * w[:, 1] - u[:, 1] * w[:, 0]
        self.det[np.abs(self.det) < 1.0e-6] = np.nan

    def __call__(self, x, y):
        a, u, w, d = self.a, self.u, self.w, self.det
        dx = x - a[:, 0]
        dy = y - a[:, 1]
        i = (dx * w[:, 1] - dy * w[:, 0]) / d
        j = (dy * u[:, 0] - dx * u[:, 1]) / d
        z = a[:, 2] + i * u[:, 2] + j * w[:, 2]
        return np.max(z[(i >= 0) & (j >= 0) & (i + j <= 1)])


def ambient(wax, v, n):
    # Cone sampling of the same distance volume that produced the mesh.
    side = unit(np.cross(n, np.where(abs(n[:, 1:2]) < 0.85, [0, 1, 0], [1, 0, 0])))
    up = np.cross(n, side)
    shadow = np.zeros(len(v))
    for k in range(18):
        q = (k + 0.5) / 18
        direction = n * np.sqrt(1 - q) + np.sqrt(q) * (np.sin(k * 2.4) * side + np.cos(k * 2.4) * up)
        shade = np.zeros(len(v))
        for dist in (7, 18, 38, 68):
            grid = (v + n * 1.5 + direction * dist - wax.origin) / wax.step
            d = ndimage.map_coordinates(wax.field, grid.T[::-1], order=1, mode="constant", cval=128)
            shade = np.maximum(shade, smooth(d, dist * 0.33, -1) * (1 - dist / 104))
        shadow += shade / 18
    return np.clip(shadow, 0, 1)


class Portrait:
    def __init__(self, v, f, n, shadow, cat, atlas):
        self.skin = Front(v, f)
        self.cat = cat
        self.near = atlas is not None
        if self.near:
            order, f, uv = atlas
            v, n, shadow = v[order], n[order], shadow[order]
        else:
            uv = np.stack([-np.ones(len(v)), markings(v, cat)], 1)
        x, y, z = v.T
        ear = (
            smooth(y, 692, 737)
            * smooth(abs(x), 39, 66)
            * smooth(z + 0.39 * (abs(x) - 77), 332, 349)
            * smooth(abs(x - np.sign(x) * (75 + 0.42 * (y - 686))), 44, 17)
            if cat
            else np.zeros(len(v))
        )
        self.v = v.tolist()
        self.f = f.tolist()
        self.n = n.tolist()
        self.uv = uv.tolist()
        self.ink = np.column_stack([shadow, np.zeros(len(v)), ear]).tolist()

    def strip(self, rings, region, flip=False, closed=True):
        # The first ring sinks into the sculpt. Each subsequent loop turns
        # over the lip or lid so the highlight follows the actual contour.
        segments = len(rings[0])
        start = len(self.v)
        for j, ring in enumerate(rings):
            for i, (p, uv, tone) in enumerate(ring):
                self.v.append(p)
                self.uv.append(uv)
                self.ink.append([0, region, tone])
                if j and (i or closed):
                    d = start + j * segments + i
                    c = start + j * segments + (i - 1) % segments
                    self.f.extend(
                        [[c - segments, d - segments, d], [c - segments, d, c]]
                        if not flip
                        else [[c - segments, d, d - segments], [c - segments, c, d]]
                    )
        v = np.array(self.v[start:])
        faces = np.array(self.f[-(len(rings) - 1) * (segments - int(not closed)) * 2 :]) - start
        a, b, c = v[faces].transpose(1, 0, 2)
        normals = np.zeros_like(v)
        np.add.at(normals, faces.ravel(), np.repeat(unit(np.cross(b - a, c - a)), 3, axis=0))
        self.n.extend(unit(normals).tolist())

    def feather(self, name):
        # Sparse guard hairs in the silhouette. Root each small tapered
        # wedge on the welded skin and borrow its colour, UV and shading.
        if not self.near:
            return
        count, length, width = {
            'cat': (180,15,1.9), 'dog': (240,15,2.1),
            'horse': (115,6,.8), 'sheep': (550,14,3.7),
            'pig': (160,7,.65), 'boar': (630,18,1.45),
        }[name]
        points, normals = np.asarray(self.v), np.asarray(self.n)
        x,y,z = points.T
        face = z > (300 if name in ('horse','sheep','pig','boar') else 346)
        if name in ('cat','dog'):
            mask = (face & (abs(x)>77) & (y<638) & (z<430)) | ((z>238)&(z<333)&(y>278)&(y<534))
        elif name == 'horse':
            mask = (y>588)&(z>301)&(z<380)&(y<712)
        elif name == 'sheep':
            mask = (y>203)&(z<300)
        else:
            mask = (y>255)&(z<381)&((y>357)|(abs(x)>75))
        valid = np.flatnonzero(mask & (np.asarray(self.ink)[:,1]==0))
        rng = np.random.default_rng(173)
        for i in rng.choice(valid, count):
            n, p = normals[i], points[i]
            comb = np.array([0.,-.83,-.53]) + rng.normal(0,.22,3)
            if name == 'boar' and n[1]>.55:
                comb[1] = .12
            tangent = unit(comb-n*np.dot(comb,n))
            cross = unit(np.cross(tangent,n))
            size = length*rng.uniform(.5,1.24)
            if name in ('pig','boar') and face[i]:
                size *= .45
            root = p-n*size*.11
            tip = p+size*(tangent+n*rng.uniform(.25,.61))
            base = root+size*.33*(tangent+n*.95)
            start = len(self.v)
            for q in [root-width*cross,root+width*cross,base,tip]:
                self.v.append(q.tolist())
                self.n.append(n.tolist())
                self.ink.append([self.ink[i][0],8,0])
                self.uv.append(self.uv[i])
            for a,b,c in [(0,1,2),(0,2,3),(2,1,3)]:
                self.f.append([start+a,start+b,start+c])

    def orbit(self, side, cy, cz, w, h, base, slope, tilt, pupil):
        # Tangent frame on the front of a pet's skull or the side of a
        # grazer's. Parameterize from tear duct to temple on both sides.
        lateral = hasattr(self, "kind")
        def point(u, v, d):
            if lateral:
                return [side*d, cy+v, cz-u]
            return [side*(cz+u), cy+v, d]

        def surface(u, v):
            if lateral:
                return self.project(side, cy+v, cz-u)
            return self.skin(side*(cz+u), cy+v)

        def dome(u, v):
            return base + slope*u - .12*v + h*(.44-.54*(u/w)**2-.24*(v/h)**2)

        # Columns along a curved palpebral fissure. The upper lid is a
        # hood, the lower a shallow shelf. They join at two narrow canthi.
        steps = 22 if self.near else 8
        span = np.linspace(-1,1,steps+1)
        if self.near:
            span[1:-1] = np.linspace(-.94,.94,steps-1)
        def opening(a):
            width = max(.004,1-abs(a)**1.94)**.68
            seam = tilt*w*a - h*.17*width
            return seam, width*h*(.94-.09*a), width*h*(.54+.1*a)

        # The pupil boundary is a contour in the mesh. Vary its aspect
        # ratio across species without distorting the eyelids or eyeball.
        cornea = [[] for _ in range(9)]
        for a in span:
            u = w*a
            seam, up, down = opening(a)
            bottom, top = seam-down, seam+up
            radius = h*pupil[1]*np.sqrt(max(0,1-(a/pupil[0])**2))
            centre = np.clip(-.02*h,bottom+.07*down,top-.07*up)
            lo = max(bottom+.06*down,centre-radius)
            hi = min(top-.06*up,centre+radius)
            black = 0 if radius else .82
            for row,(v,tone) in zip(cornea,[
                (bottom,.06),(.74*bottom+.26*lo,.84),(.88*lo+.12*bottom,1.),
                (lo,black),(centre,black),(hi,black),
                (.88*hi+.12*top,.75),(.74*top+.26*hi,.37),(top,0)]):
                row.append((point(u,v,dome(u,v)),[side*a,v/h],tone*(1-.98*abs(a)**4)))
        start = len(self.v)
        self.strip(cornea if self.near else cornea[::2],2,side<0,False)
        # Give even the narrow pupil edges the analytic corneal normal.
        for i in range(start,len(self.v)):
            a,b = self.uv[i]
            x = 1.08*h/w*a - side*slope
            y = .48*b + .12
            self.n[i] = unit(np.array([side,y,-side*x] if lateral else [x,y,1.])).tolist()

        for upper in [True,False]:
            folds = []
            # Static folds follow the globe and merge into the brow.
            for j,(k,tone) in enumerate([(0,.025),(.07,.08),(.26,.35),(.56,.58),(1,.79)]):
                if not self.near and j in (1,3):
                    continue
                ring = []
                for a in span:
                    seam, up, down = opening(a)
                    sign = 1 if upper else -1
                    u = a*w*(1+.56*k)
                    v = seam + (up if upper else -down)
                    taper = (1-a**4)**.5
                    v += sign*k*h*(.89 if upper else .76)*taper + tilt*(u-a*w)
                    skin = surface(u,v)
                    lift = (.018,.095,.115,.046,-.16)[j]*h*taper
                    # Gradually lay the outer skin back on the skull.
                    d = skin + max(0,dome(u,v)-skin)*(1-k**1.45) + lift
                    # Bury the corners where the two folds narrow into
                    # the canthi. The outer edge blends into the skull.
                    d -= k*(1-taper)*h
                    if j==4:
                        d = skin+lift
                    ring.append((point(u,v,d),[0,0],tone))
                folds.append(ring)
            self.strip(folds,1,(side<0)==upper,False)

    def nares(self, side, cy, cz, w, h, surface, lateral=False):
        # Flaring alar cartilage turns inward into a recessed dark cup.
        rings = []
        for j,(r,rise,tone) in enumerate([(1.52,-.24,.82),(1.25,.22,.7),
                                           (1.04,.38,.38),(.9,.31,.05),(.68,.14,0),(.01,.08,0)]):
            if not self.near and j in (1,4):
                continue
            ring = []
            for t in np.linspace(0,2*np.pi,16 if self.near else 8,endpoint=False):
                a,b = np.cos(t)*r, np.sin(t)*r
                u = w*a*(1-.11*b)
                v = h*(b-.28*a)
                d = surface(u,v) + rise*h
                p = [side*d,cy+v,cz-u] if lateral else [side*(cz+u),cy+v,d]
                ring.append((p,[0,0],tone))
            rings.append(ring)
        self.strip(rings,4,side<0)

    def lips(self, side, curve, size, lateral=False):
        # Open section through two soft lip rolls and their contact crease.
        rings = []
        for j,(height,depth,tone) in enumerate([(1,-.27,1),(.59,.18,.88),(.21,.23,.73),
                                               (0,.085,.02),(-.18,.18,.5),(-.54,.19,.73),(-1,-.2,.9)]):
            if not self.near and j in (2,4):
                continue
            row = []
            for i,(y,z) in enumerate(curve):
                scale = size*(1-.97*(i/(len(curve)-1))**2)
                yy = y + height*scale
                if lateral:
                    d = self.project(side,yy,z)
                    p = [side*(d+depth*scale),yy,z]
                else:
                    d = self.skin(side*z,yy)
                    p = [side*z,yy,d+depth*scale]
                row.append((p,[0,0],tone))
            rings.append(row)
        self.strip(rings,7,side>0,False)

    def nose(self):
        cat = self.cat
        width, height, cy = (17, 10.8, 604) if cat else (31, 19, 607)
        rings = []
        for k, h in [(1.22, -4), (1.08, 0.6), (1, 3), (0.82, 7), (0.62, 11), (0.3, 13), (0.01, 14)]:
            ring = []
            for t in np.linspace(0, np.pi * 2, 26 if self.near else 12, endpoint=False):
                a, b = k * np.cos(t), k * np.sin(t)
                x = width * a * (1 + (0.42 if cat else 0.18) * b)
                y = cy + height * (b + (0.15 if cat else 0.08) * abs(a) - 0.12 * np.exp(-a * a * 11))
                hollow = np.exp(-((abs(a) - 0.69) ** 2 * 30 + (b - 0.05) ** 2 * 22))
                if cat:
                    z = self.skin(x, y) + h - hollow * 4
                else:
                    # The bridge turns nearly vertical here. A smooth convex
                    # cap sunk into it avoids folding over the nostrils.
                    z = 539 + 64 * np.sqrt(max(0, 1 - (k / 1.21) ** 2)) - hollow * 5
                    if k > 1.2:
                        z = min(z, self.skin(x, y) - 4)
                z -= 2.8*np.exp(-a*a*83)*max(0,-b)
                ring.append(([x, y, z], [a, b], .52+.29*b))
            rings.append(ring)
        self.strip(rings, 3)
        front = Front(np.array(self.v), np.array(self.f))
        x = 10 if cat else 19
        for side in (-1,1):
            self.nares(side,cy+1,x,4.1 if cat else 7,2.3 if cat else 4.2,
                       lambda u,v: front(side*(x+u), cy+1+v))

    def stroke(self, pts, width, region, tone):
        rings = []
        for i, p in enumerate(pts):
            d = unit(pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)])
            axis = unit(np.array([d[1], -d[0], 0.0]))
            q = np.cross(axis, d)
            radius = width * (0.1 + 0.9 * np.sin(np.pi * (i + 0.18) / (len(pts) - 0.64)) ** 0.64)
            if region == 5:
                radius = width * (1 - 0.97 * i / (len(pts) - 1))
            rings.append(
                [
                    (p + radius * (axis * np.cos(t) + q * np.sin(t)), [0, 0], tone)
                    for t in np.linspace(0, 2 * np.pi, 4, endpoint=False)
                ]
            )
        self.strip(rings, region, True)

    def muzzle(self):
        cat = self.cat
        chin = 570 if cat else 565

        for side in (-1, 1):
            t = np.linspace(0, 1, 15 if self.near else 6)
            x = (42 if cat else 44) * t
            y = chin - (4 if cat else 6)*np.sin(t*np.pi) - (4 if cat else 7)*t**2
            self.lips(side, list(zip(y,x)), 3.6 if cat else 4.5)
            if not self.near:
                continue
            for j in range(4 if cat else 1):
                y0 = 596 - 4.3 * j
                x0 = (31 + j % 2 * 9) * side
                z0 = self.skin(x0, y0)
                line = []
                for t in np.linspace(0, 1, 10):
                    length = 103 if cat else 32
                    line.append(
                        [
                            x0 + side * t * length,
                            y0 + (42 - 13 * j) * t - 29 * t * t,
                            z0 - 1 + t * 39 - t * t * (66 if cat else 34),
                        ]
                    )
                self.stroke(np.array(line), 0.55 if cat else 0.39, 5, 0.68)

    def build(self):
        self.feather("cat" if self.cat else "dog")
        for side in (-1, 1):
            if self.cat:
                self.orbit(side,646,54,18,13.5,463,-.35,.16,(.28,.74))
            else:
                self.orbit(side,648,57,15,10.3,465,-.4,.04,(.49,.69))
        self.nose()
        self.muzzle()
        return self


def save(name, models):
    # Two single-draw levels. Coats and facial detail share the same shader.
    binary = bytearray()
    views, access, meshes = [], [], []

    def add(a, dtype, code, kind):
        v = np.asarray(a, dtype)
        while len(binary) % 4:
            binary.append(0)
        views.append(dict(buffer=0, byteOffset=len(binary), byteLength=v.nbytes))
        binary.extend(v.tobytes())
        spec = dict(bufferView=len(views) - 1, componentType=code, count=len(v), type=kind)
        if kind == "VEC3":
            spec.update(min=v.min(0).tolist(), max=v.max(0).tolist())
        access.append(spec)
        return len(access) - 1

    for model in models:
        attrib = dict(
            POSITION=add(model.v, "<f4", 5126, "VEC3"),
            NORMAL=add(model.n, "<f4", 5126, "VEC3"),
            TEXCOORD_0=add(model.uv, "<f4", 5126, "VEC2"),
            _INK=add(model.ink, "<f4", 5126, "VEC3"),
        )
        # Decimation can leave coincident points on the limb seams.
        # Cull sub-micron edges before the skin deforms, at either LOD.
        tri = np.asarray(model.f).reshape(-1,3)
        corners = np.asarray(model.v, dtype="<f4")[tri]
        edges = corners - np.roll(corners, 1, axis=1)
        tri = tri[(np.sum(edges*edges,axis=2) > 1e-6).all(axis=1)]
        idx = add(np.ravel(tri), "<u2", 5123, "SCALAR")
        meshes.append(dict(primitives=[dict(attributes=attrib, indices=idx)]))
        print(name, len(model.v), len(tri))
    uri = "data:application/octet-stream;base64," + base64.b64encode(binary).decode()
    result = dict(
        asset=dict(version="2.0"),
        scene=0,
        scenes=[dict(nodes=[0, 1])],
        nodes=[dict(mesh=0, name="Figure"), dict(mesh=1, name="Far")],
        meshes=meshes,
        buffers=[dict(uri=uri, byteLength=len(binary))],
        bufferViews=views,
        accessors=access,
    )
    (OUT / (name + ".json")).write_text(json.dumps(result, separators=(",", ":")) + "\n")


def bake(cat):
    name = "cat" if cat else "dog"
    wax = Wax()
    wax.sculpt(cat)
    wax.extract()
    levels = []
    for near in [True, False]:
        v, f, n = wax.reduce(10400 if near else 2050)
        atlas = fabric(name, v, f, n, cat) if near else None
        figure = Portrait(v, f, n, ambient(wax, v, n), cat, atlas).build()
        v = np.array(figure.v)
        x, y, z = v.T
        head = smooth(z + .56*y, 462, 625)
        y -= head*(82 if cat else 34)
        z += head*(39 if cat else 12)
        x *= 1-.09*head
        if cat:
            y -= 23*smooth(z,-174,165)*smooth(y,139,352)
            z -= 29*smooth(-z,60,180)
        else:
            y -= 13*smooth(abs(x),98,129)*smooth(z,288,346)
        figure.v = v
        levels.append(figure)
    save(name, levels)


if __name__ == "__main__":
    bake(True)
    bake(False)
