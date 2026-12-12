"""Build the resident heads with Blender 4.3. Run from the repository root."""

import bpy, json, base64
import numpy as np
from mathutils.kdtree import KDTree
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, exp


from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "public/models/anso"


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


# Sculpt in millimetres around the midpoint of the eyes. Apply the same
# mapping to the native shape keys, eye shells and mandible.
def sculpt(v):
    x, y, z = v.T
    a = np.abs(x)
    temple = smooth((y + 145) / 69)
    lower = smooth((-y - 38) / 62) * smooth((y + 141) / 36)
    socket = np.exp(-(((a - eyeX) / 27) ** 2) - ((y + 2) / 25) ** 2) * smooth((z + 30) / 24)
    plane = smooth((z + 34) / 28)
    nose = np.exp(-((x / 16) ** 2) - ((y + 35) / 24) ** 2) * plane
    corner = np.exp(-(((a - 23) / 11) ** 2) - ((y + 65) / 16) ** 2) * plane
    smile = (2.5 + np.sign(x) * 1.0) * corner
    extension = lower * plane * smooth((-y - 73) / 32) * 6
    X = (
        (x + (x - np.sign(x) * eyeX) * smooth(a / 15) * 0.23 * socket)
        * (1 + 0.05 * temple)
        * (1 + 0.088 * lower)
    )
    Y = y + 0.58 * (y + 2) * socket + smile - extension
    Z = z + 93 + nose * 16 + extension * 1.72
    # Lift the outer cheek planes, sweep back the jaw and tip the nose.
    cheek = plane * np.exp(-(((a - 44) / 17) ** 2) - ((y + 22) / 14) ** 2)
    X += np.sign(x) * (5 * cheek - 7 * lower * plane) * smooth(a / 30) + nose * 1.5
    Y += cheek * 2.5 - nose * 4 + socket * np.sign(x) * smooth(a / 15) * 1.8
    Z += cheek * 4
    # Shared eye and oral topology. Vary the bony planes before fitting hair.
    if not guard:
        length, hook, jaw, cheekbone, breadth = {
            "m_young": (0, 3, 1, 2, 0.97),
            "m_mid": (5, 10, 8, 1, 1.03),
            "m_elder": (4, 14, -1, 4, 0.97),
            "w_mid": (0, 4, 0, 2, 1.02),
            "w_young": (0, -1, -2, 1, 0.99),
        }[profile]
        extension = lower * plane * smooth((-y - 73) / 32) * length
        X = x * breadth + (x - np.sign(x) * eyeX) * smooth(a / 15) * 0.29 * socket
        X += np.sign(x) * (cheekbone * cheek + jaw * lower * plane) * smooth(a / 34)
        Y = (
            y
            + (0.4 if female else 0.52) * (y + 2) * socket
            + smile * 0.46
            - extension
            + cheek * 2
            - nose * hook * 0.17
        )
        Y += 0.82 * socket * np.sign(x) * smooth(a / 15)
        Z = z + 93 + nose * hook + extension * 0.69 + cheek * 2
        if female:
            Y *= 1.045
            Z -= 4 * plane
            if profile == "w_mid":
                X *= 1 + 0.036 * temple
                Z += 4 * nose
            else:
                Y += 4 * lower * plane
                X += np.sign(x) * 2.5 * cheek
            Y -= 7
    # Model the two sternomastoid planes and the hollow above the
    # sternum. Blend towards the shirt opening only below the mandible.
    back = smooth((45 - Z) / 52)
    join = np.maximum(smooth((-Y - 112) / 39), back * smooth((-Y - 47) / 68))
    flare = smooth((-Y - 124) / 61)
    width = (43 if female else 49) + 10 * flare + back * 2
    depth = (41 if female else 46) + 9 * flare
    center = -6 + flare * 8
    angle = np.arctan2(abs(X), Z - center)
    tendon = np.exp(-(((angle - (1.47 - 1.05 * smooth((-Y - 72) / 104))) / 0.22) ** 2))
    throat = np.exp(-((angle / 0.3) ** 2) - ((Y + 142) / 14) ** 2)
    relief = 3.4 * tendon + 2.8 * throat - 2.3 * np.exp(-((angle / 0.31) ** 2)) * flare
    r = np.hypot(X / (width + relief), (Z - center) / (depth + relief))
    scale = 1 + join * (1 / np.maximum(r, 0.83) - 1)
    X *= scale
    Z = (Z - center) * scale + center
    Y -= 4 * flare
    return np.column_stack([X, Y, Z])


def coords(o):
    return np.array([p.co[:] for p in o]) * [1000, 1000, 1000]


def relative(p):
    return np.column_stack([p[:, 0], p[:, 2] - eye[2], eye[1] - p[:, 1]])


def add(pos, faces, brush, keys=None, tex=None):
    if brush[0][2] >= 2 and not merged:
        groom.collect(pos, faces, brush, keys)
        return
    n = len(pos)
    offset = len(points)
    points.extend(pos)
    polygons.extend([[offset + i for i in f] for f in faces])
    masks.extend(brush)
    uvs.extend(np.zeros((n, 2)) if tex is None else tex)
    for name in changes:
        changes[name].extend(keys[name] if keys and name in keys else np.zeros((n, 3)))


def anatomy(body, eyes):
    key = body.data.shape_keys.key_blocks
    v = relative(coords(key["Basis"].data))
    form = sculpt(v)
    blink = (
        relative(
            coords(key["BlinkLeft"].data) + coords(key["BlinkRight"].data) - coords(key["Basis"].data)
        )
        - v
    )
    delta = {
        n: sculpt(relative(coords(key[n].data))) - form for n in ["JawOpen", "BlinkLeft", "BlinkRight"]
    }
    # A half smile and two independently mobile brows.
    x, y, z = v.T
    front = smooth((z + 42) / 34)
    for side, label in [(-1, "BrowR"), (1, "BrowL")]:
        w = front * np.exp(-(((x - side * 30) / 23) ** 4) - ((y - 17) / 13) ** 2)
        delta[label] = w[:, None] * [0, 5, 1]
    w = front * np.exp(-(((np.abs(x) - 21) / 12) ** 2) - ((y + (55 if female else 65)) / 15) ** 2)
    delta["Smile"] = np.column_stack([np.sign(x) * 3 * w, w * 4.1, w * -2])
    # MPFB oral cavity on one side plus its mirror.
    inner = np.r_[
        420:422,
        434:438,
        444:447,
        469:476,
        481,
        487,
        493,
        497:500,
        514:711,
        3707:3732,
        5349:5351,
        5359:5361,
        5362,
    ]
    mirror = KDTree(len(v))
    for i, p in enumerate(v):
        mirror.insert(p, i)
    mirror.balance()
    inside = np.r_[inner, [mirror.find((-xx, yy, zz))[1] for xx, yy, zz in v[inner]]]
    stain = np.zeros(len(v))
    stain[inside] = 1
    rim = smooth((-blink[:, 1] - 4) / 6)
    # Remove only regions occluded beneath the tunic.
    keep = (form[:, 1] > -234) & (abs(form[:, 0]) < 114)
    faces = [list(f.vertices) for f in body.data.polygons if all(keep[i] for i in f.vertices)]
    ids = np.unique([i for row in faces for i in row])
    remap = np.zeros(len(v), int)
    remap[ids] = np.arange(len(ids))
    # Cranial and thoracic influences overlap along the native neck.
    nape = smooth((-form[:, 1] - 68) / 112) * smooth((90 - form[:, 2]) / 50)
    nape = np.maximum(nape, smooth((-form[:, 1] - 119) / 59))
    add(
        form[ids],
        [remap[f] for f in faces],
        np.stack([stain[ids], nape[ids], ids * 0], axis=1),
        {k: d[ids] for k, d in delta.items()},
        np.stack([np.zeros(len(ids)), rim[ids]], axis=1),
    )
    # Fitted sclerae are separate physical surfaces behind the eyelids.
    ev = relative(coords(eyes.data.vertices))
    eyePos = sculpt(ev)
    iris = ev[:, 0:2].copy()
    iris[:, 0] -= np.sign(iris[:, 0]) * eyeX
    iris[:, 1] += 1.78
    add(
        eyePos,
        [list(f.vertices) for f in eyes.data.polygons],
        np.tile([0, 0, 1], (len(ev), 1)),
        tex=iris,
    )

    features(form, ids, delta, faces)


def features(form, ids, delta, faces):
    tree = BVHTree.FromPolygons(form.tolist(), faces)
    # Attach the cross-sections to the skin, so the tip of a whisker
    # follows the motion of its root even where it curls away from the face.
    skin = KDTree(len(ids))
    for i in ids:
        skin.insert(form[i], i)
    skin.balance()

    def sweep(path, width, depth, tag, tone, end=1, n=16, k=10):
        control = np.asarray(path, float)
        pts, faces, tex = [], [], []
        keys = {name: [] for name in changes}
        for i in range(n + 1):
            t = i / n

            def curve(t):
                u = 1 - t
                return np.array([u**3, 3 * u * u * t, 3 * u * t * t, t**3]) @ control

            q = curve(t)
            d = curve(t + 0.001) - curve(t - 0.001)
            d /= np.linalg.norm(d)
            v = np.cross([0, 0, 1], d)
            v /= np.linalg.norm(v)
            w = np.cross(d, v)
            # Pick the adjacent skin, behind the hair volume.
            near = skin.find_n(curve(min(t, end)) - [0, 0, depth * 0.65], 6)
            ii = [h[1] for h in near]
            weights = 1 / (np.square([h[2] for h in near]) + 6)
            for name in keys:
                move = np.average(delta[name][ii], axis=0, weights=weights)
                keys[name].extend([move] * k)
            size = 0.018 + sin(pi * t) ** 0.62 * (1.33 - 0.85 * t)
            for j in range(k):
                a = j * 2 * pi / k
                ridge = cos(4 * a - 2 * t)
                p = q + (v * width * cos(a) + w * depth * sin(a)) * size * (1 + 0.08 * ridge)
                pts.append(p)
                tex.append([t, cos(a + 0.45 * t)])
                if i:
                    m = (i - 1) * k + j
                    l = (i - 1) * k + (j + 1) % k
                    faces.append([m, l, l + k, m + k])
        add(pts, faces, np.tile([tone, 0, tag], (len(pts), 1)), keys, tex)

    for s in [-1, 1]:

        def stroke(path, *args, **kw):
            sweep(np.array(path) * [s, 1, 1], *args, **kw)

        if not guard:
            # Sample the actual brow ridge in this face, independently
            # on each side. The tip sits just clear of the outer orbit.
            rise = 1.5 * s if female else -2 * s
            y0 = -7 if female else 0

            def fitted(path):
                result = []
                for x, y, offset in path:
                    y += y0
                    hit = tree.ray_cast((s * x, y, 180), (0, 0, -1))[0]
                    result.append([x, y, (hit.z if hit else 92) + offset])
                return result

            size = 3.15 if female else 5.3 if profile == "m_elder" else 4.5
            stroke(
                fitted([[8, 14 + rise, 0], [18, 16 + rise, 4], [34, 25 - rise, 4], [50, 10, 3]]),
                size,
                3.4,
                4,
                0.85,
                1,
                13,
                8,
            )
            if not female and actor != "monk":
                # Separate regions allow a clean chin, a moustache or a
                # short full beard without a second draw call.
                lip = form[468, 1]
                dz = form[468, 2]
                arch = -2 if profile == "m_elder" else 5 if profile == "m_young" else 1
                stroke(
                    [
                        [-5, lip + 7, dz + 1],
                        [9, lip + 13, dz + 6],
                        [28, lip + 3, dz - 3],
                        [33, lip + arch, dz - 14],
                    ],
                    4.7,
                    6.7,
                    5,
                    1,
                    0.83,
                    14,
                    8,
                )
                stroke(
                    [
                        [-4, lip + 7, dz],
                        [14, lip + 5, dz + 5],
                        [25, lip + 2, dz - 5],
                        [31, lip - 4, dz - 12],
                    ],
                    3.4,
                    5,
                    5,
                    0.87,
                    0.78,
                    12,
                    8,
                )
                if s == 1:
                    sweep(
                        [[0, -81, dz - 5], [-3, -100, dz + 6], [4, -108, dz + 3], [1, -118, dz - 5]],
                        15,
                        10,
                        6,
                        0.89,
                        0.66,
                        13,
                        10,
                    )
                for i in range(4):
                    x = 7 + 10 * i
                    end = -119 + 3.6 * i + (4 if profile == "m_young" else 0)
                    root = fitted(
                        [[x + 5, -82 + 5 * i, 0], [x + 6, -96 + 5 * i, 6], [x, -104 + 4 * i, 9]]
                    )
                    stroke(
                        [*root, [x * 0.64, end, root[2][2] + 1]],
                        12 - i * 0.62,
                        10.4,
                        6,
                        0.84 + 0.04 * i,
                        0.61,
                        11,
                        8,
                    )
                # Follow the cheek in profile. Sink the roots in the skin and
                # blend into the chin underneath the jaw, across the angle.
                for j in range(4):
                    path = []
                    for y, z, extra in [
                        (4 - 17 * j, 46 + 10 * j, -3),
                        (-43 - 9 * j, 42 + 11 * j, 4),
                        (-75 - 5 * j, 59 + 10 * j, 5),
                        (-92 - 4 * j, 85 + 6 * j, 2),
                    ]:
                        hit = tree.ray_cast((s * 150, y, z), (-s, 0, 0))[0]
                        path.append([abs(hit.x) + extra if hit else 46 - j * 6, y, z])
                    stroke(path, 12, 10 + j, 6, 0.83 + 0.04 * j, 0.83, 14, 10)
            continue
        # One cocked brow, the other drawn in over the bridge.
        rise = 7 if s > 0 else 0
        stroke([[5, 17, 111], [13, 2, 111], [39, 34 + rise, 111], [56, 9, 98]], 5.6, 5.3, 4, 0.91)
        stroke([[9, 14, 109], [22, 4, 114], [40, 29 + rise, 111], [54, 11, 99]], 3, 4.1, 4, 0.73)
        # Forked moustache with a turned-up tip above the smile crease.
        stroke(
            [[-1, -62, 116], [8, -48, 124], [35, -70, 105], [36, -46 + s * 2, 99]],
            6.2,
            7.6,
            5,
            1,
            0.74,
            20,
        )
        stroke([[-1, -64, 117], [14, -54, 121], [27, -71, 108], [35, -52, 101]], 3.6, 5.1, 5, 0.82, 0.78)
        stroke(
            [[0, -98, 112], [s + 17, -97, 112], [14, -109, 116], [0, -119, 123]], 6, 5.6, 6, 0.85, 0.64
        )
        # Short sideburns join the curls to the cheek.
        stroke([[71, 46, 41], [75, 13, 45], [66, -19, 61], [60, -33, 64]], 10, 8, 3, 0.62)
    if guard:
        sweep([[0, -88, 106], [-6, -101, 118], [5, -108, 121], [1, -121, 125]], 8.2, 7.8, 6, 1.15, 0.67)


def ambient(mesh):
    # Cosine-weighted hemisphere visibility, baked once in Blender.
    # A short radius keeps the creases under the nose, ears and curls.
    # Optional whiskers cannot cast a permanent shadow on a shaven face.
    fixed = [f for f in polygons if guard or masks[f[0]][2] < 5]
    tree = BVHTree.FromPolygons(points, fixed)
    all_hair = BVHTree.FromPolygons(points, polygons)
    count = 48
    rays = []
    for i in range(count):
        t = (i + 0.5) / count
        angle = i * 2.39996323
        rays.append(Vector((t**0.5 * cos(angle), t**0.5 * sin(angle), (1 - t) ** 0.5)))
    occlusion = np.zeros(len(points))
    for i, vertex in enumerate(mesh.vertices):
        if masks[i][2] == 1:
            continue
        x, y, z = vertex.normal
        normal = Vector((x, z, -y))
        if normal.length < 0.01:
            continue
        orient = normal.to_track_quat("Z", "Y")
        origin = Vector(points[i]) + normal * 0.35
        shade = 0
        caster = all_hair if masks[i][2] >= 5 else tree
        for ray in rays:
            hit = caster.ray_cast(origin, orient @ ray, 42)[3]
            if hit is not None:
                shade += 1 - hit / 42
        occlusion[i] = shade / count

    # Diffuse sampling noise along connected edges, keeping sharp cavities.
    edges = np.array([e.vertices[:] for e in mesh.edges])
    a, b = np.concatenate([edges, edges[:, ::-1]]).T
    mean = np.bincount(a, weights=occlusion[b]) / np.maximum(1, np.bincount(a))
    for i, region in enumerate(masks):
        if region[2] == 0:
            uvs[i][0] = occlusion[i] * 0.42 + mean[i] * 0.58
        elif region[2] > 1:
            # Fold strand tone into the same attribute as cavity shadow.
            tone = region[0] if region[2] > 2 else 1
            visibility = 1 - (occlusion[i] * 0.72 + mean[i] * 0.28)
            region[0] = max(0, 1 - visibility * tone**0.85)


def curls():
    # Curl the hairline forward into a widow’s peak.
    skull = BVHTree.FromPolygons(points, [f for f in polygons if masks[f[0]][2] == 0])
    rows, cols = (24, 56) if guard else (20, 48)
    pts, faces, tex = [], [], []
    for j in range(rows + 1):
        t = j / rows
        for i in range(cols):
            a = 2 * pi * i / cols
            f = cos(a)
            bang = max(0, f)
            end = 2.06 - 0.78 * f - 0.26 * bang**2 + 0.056 * sin(a * 6 + 0.18)
            end += 0.27 * bang**32 + 0.11 * bang**5
            if not guard:
                end = 2.03 - 0.77 * f - 0.19 * bang**2 + 0.037 * sin(a * 6 + 0.6)
                if profile == "m_elder":
                    end -= 0.22 * bang**3
                if female:
                    end += 0.05 * bang + 0.07 * bang**18
                if actor == "monk":
                    end += 0.2 * bang
                if profile == "m_mid":
                    end += 0.14 * bang
            start = 0.57 if actor == "monk" else 0.001
            phi = start + t * (end - start)
            theta = a + 0.08 * sin(4 * phi + 2 * a)
            fly = (
                sin(8 * theta - 3 * phi)
                + 0.61 * cos(17 * theta + 7 * phi)
                + 0.42 * sin(26 * theta - 8 * phi)
            )
            wave = 1 + (0.048 * fly + 0.036 * cos(7 * phi + theta * 2)) * sin(phi)
            dx = sin(theta) * sin(phi)
            dz = cos(theta) * sin(phi)
            if not guard:
                wave = 1 + 0.027 * fly * sin(phi)
            wave += 0.017 * sin(13 * a + 2 * phi + sin(phi * 3)) * sin(phi)
            x = (99 if guard else 89) * wave * dx
            z = 3 + (109 if dz > 0 else 112) * wave * dz
            y = 7 + 121 * cos(phi) + 5 * fly * sin(phi) ** 2 + 6 * sin(8 * phi) * cos(theta * 4)
            if not guard:
                y = (0 if female else 5) + 117 * cos(phi) + 2 * fly * sin(phi) ** 2
                z = 1 + (110 if dz > 0 else 115) * wave * dz
            if actor == "monk" and j == 0:
                y -= 25
            # Compress just above the ears, then turn under at the hairline.
            ear = exp(-(((z + 8) / 39) ** 2) - ((y + 18) / 36) ** 2)
            x *= 1 - 0.5 * ear
            if not guard:
                # Probe the cranium in the direction of each root, then
                # turn the very last ring into the scalp. Keep ears clear.
                direction = Vector((x, y, z)).normalized()
                hit = skull.ray_cast(direction * 220, -direction)[0]
                if hit and (y > 12 or z > 50 or z < -40):
                    push = max(0, hit.length + 6 - Vector((x, y, z)).length)
                    if actor == "monk" and j == 0:
                        push = 0
                    x, y, z = Vector((x, y, z)) + direction * push
            tuck = t**10 if guard else t**42
            x *= 1 - 0.18 * tuck
            z *= 1 - 0.23 * tuck
            y -= tuck * 15
            pts.append([x, y, z])
            tex.append([phi, a])
            if j:
                k = (j - 1) * cols + i
                l = (j - 1) * cols + (i + 1) % cols
                faces.append([k, k + cols, l + cols, l])
    add(pts, faces, np.tile([0, 0, 2], (len(pts), 1)), tex=tex)


def tendrils():
    # Swept locks with a curved spine and a ridged cross section. Roots
    # overlap the cap, each tapered tip throws a different silhouette.
    def tuft(path, r, axis, tone):
        pts, faces, tex = [], [], []
        p = np.asarray(path, float)
        n, k = (14, 10) if guard else (10, 8)
        for i in range(n + 1):
            t = i / n
            u = 1 - t
            q = u**3 * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t**3 * p[3]
            d = u * u * (p[1] - p[0]) + 2 * u * t * (p[2] - p[1]) + t * t * (p[3] - p[2])
            d /= np.linalg.norm(d)
            v = np.cross(d, axis)
            v /= np.linalg.norm(v)
            w = np.cross(d, v)
            radius = r * (0.64 + 0.57 * sin(pi * t)) * (1 - 0.98 * t**2)
            for j in range(k):
                a = j * 2 * pi / k
                offset = radius * (1 + 0.075 * cos(4 * a + 1.9 * t)) * (v * cos(a) + 0.83 * w * sin(a))
                pts.append((q + offset) * [0.88, 0.84, 0.96])
                tex.append([t, cos(a + 0.73 * t)])
                if i:
                    m = (i - 1) * k + j
                    l = (i - 1) * k + (j + 1) % k
                    faces.append([m, l, l + k, m + k])
        add(pts, faces, np.tile([tone, 0, 3], (len(pts), 1)), tex=tex)

    # Follow the dome in overlapping sections, all the way to the nape.
    for i in range(-3, 4):
        if actor == "monk" and abs(i) < 2:
            continue
        x = 26 * i
        h = abs(i) ** 2
        tuft(
            [
                [x * 0.66, 112 - h * 3, 4],
                [x + 19, 158 - h * 5, -57],
                [x - 19, 58 - h * 3, -131 + h * 4],
                [x * 0.86 + 8, -23 + h * 2, -108 + h * 4],
            ],
            18 if guard else 14,
            [1, 0, 0],
            0.68 + 0.16 * cos(i * 5),
        )
        tuft(
            [
                [x * 0.94, 42, -85 + h * 4],
                [x + 16, -5, -130 + h * 4],
                [x - 21, -64, -99 + h * 3],
                [x * 0.68 + 9, -84 + h, -58],
            ],
            16,
            [1, 0, 0],
            0.61 + 0.11 * sin(i * 4),
        )
    if not guard:
        for s in [-1, 1]:

            def curl(path, r, tone, axis=[0, 0, 1]):
                tuft(np.array(path) * [s, 1, 1], r, axis, tone)

            if female:
                # Centre part swept back to a low coil.
                for i in range(3):
                    shift = 13 * s if profile == "w_young" else 0
                    curl(
                        [
                            [-8 + shift, 60 + 16 * i, 84 - 12 * i],
                            [24 + shift, 89 + 18 * i, 127 - 20 * i],
                            [96, 27 + 19 * i, 77 - 20 * i],
                            [89, 7 + 10 * i, 14 - 16 * i],
                        ],
                        17,
                        0.91 - 0.09 * i,
                    )
                if profile == "w_young":
                    curl([[37, 54, 79], [102, 64, 96], [74, -17, 78], [93, -40, 55]], 12, 0.92)
                for i in range(3):
                    curl(
                        [
                            [56, 48 + 13 * i, 41],
                            [107, 15 + 14 * i, 51],
                            [111, 8 + 10 * i, -46],
                            [38, -46 + 9 * i, -98],
                        ],
                        16,
                        0.83 - 0.06 * i,
                        [0, 1, 0],
                    )
                curl([[70, 32, 55], [106, 10, 69], [54, -39, 80], [82, -51, 53]], 8, 0.85)
                for i in range(3):
                    z = -107 - 10 * i
                    curl(
                        [
                            [0, -9 + i * 5, z],
                            [70, -6, z - 3],
                            [68, -94 + i * 6, z - 10],
                            [0, -93 + i * 7, z - 6],
                        ],
                        18,
                        0.74 + i * 0.08,
                    )
                if profile == "w_mid":
                    curl([[70, 32, 32], [108, -48, 45], [54, -58, 20], [54, -72, -24]], 13, 0.74)
            else:
                for i in range(3):
                    curl(
                        [
                            [47, 76 + i * 6, 39 - i * 27],
                            [98, 75, 69 - 34 * i],
                            [111, 19 + 9 * i, 44 - 41 * i],
                            [84, -6 + i * 8, 54 - 50 * i],
                        ],
                        15,
                        0.72 + 0.04 * i,
                    )
                curl([[65, 41, 43], [98, 17, 62], [68, -22, 73], [75, -31, 56]], 9, 0.69)
                curl([[70, 49, -32], [108, 7, -39], [93, -49, -50], [75, -68, -36]], 17, 0.77)
                if profile == "m_elder":
                    curl([[16, 77, 35], [52, 111, 90], [91, 57, 68], [84, 43, 25]], 14, 0.8)
        if profile == "w_young":
            tuft([[37, 70, 61], [36, 113, 114], [-53, 52, 119], [-81, 33, 48]], 18, [0, 0, 1], 0.93)
        if profile == "m_young":
            for i in range(4):
                tuft(
                    [
                        [51 - i * 7, 66 + i * 8, 39],
                        [30 - i * 6, 114 + i * 11, 99 - i * 12],
                        [-21 - i * 26, 107, 132 - i * 12],
                        [-3 - i * 23, 31 + i * 11, 116 - i * 12],
                    ],
                    17,
                    [0, 0, 1],
                    0.92 - i * 0.07,
                )
            tuft([[34, 81, 43], [72, 124, 81], [86, 61, 79], [65, 47, 90]], 16, [0, 0, 1], 0.83)
        if profile == "m_mid":
            for i in range(5):
                x = 32 * (i - 2)
                tuft(
                    [
                        [x * 0.55, 81, 33],
                        [x - 19, 137, 92],
                        [x + 10, 85, 126 - abs(x) * 0.28],
                        [x + 44, 54 + 8 * sin(i), 101 - abs(x + 34) * 0.48],
                    ],
                    19,
                    [1, 0, 0],
                    0.84 + 0.1 * sin(i),
                )
        return
    tuft([[-50, 59, 42], [-122, 116, 39], [-42, 161, 64], [18, 130, 61]], 29, [0, 0, 1], 0.85)
    tuft([[12, 108, 43], [84, 114, 45], [79, 153, 4], [39, 139, 23]], 28, [0, 0, 1], 0.68)
    tuft([[14, 61, 76], [20, 166, 108], [-84, 102, 126], [-3, 53, 117]], 28, [0, 0, 1], 0.92)
    tuft([[-38, 60, 64], [-15, 105, 106], [-22, 79, 111], [-7, 53, 113]], 18, [0, 0, 1], 0.71)
    tuft([[71, 64, 68], [50, 126, 76], [5, 118, 125], [-7, 50, 112]], 20, [0, 0, 1], 0.96)
    tuft([[-47, 51, 60], [-70, 113, 82], [4, 147, 95], [34, 114, 81]], 23, [0, 0, 1], 0.73)
    for side in [-1, 1]:
        tuft(
            [[side * 39, 57, 78], [side * 77, 93, 86], [side * 92, 21, 49], [side * 117, 61, 23]],
            23,
            [0, 1, 0],
            0.85,
        )
        tuft(
            [[side * 45, 33, 43], [side * 73, 79, 87], [side * 115, 6, 35], [side * 124, 40, 6]],
            19,
            [0, 1, 0],
            0.74,
        )
        for z, dy, size in [(14, 13, 29), (-29, 5, 29)]:
            top = 65 + dy + 9 * side
            tuft(
                [
                    [side * 50, top, z],
                    [side * 101, top - 39, z + 7],
                    [side * 153, top - 9, z - 5],
                    [side * 85, top + 40, z - 21],
                ],
                size,
                [0, 0, 1],
                0.78,
            )
        tuft(
            [[side * 57, 46, -48], [side * 116, 10, -59], [side * 97, -36, -73], [side * 78, -9, -88]],
            26,
            [0, 0, 1],
            0.58,
        )
        tuft(
            [[side * 41, 6, -75], [side * 72, -65, -53], [side * 116, -70, -84], [side * 99, -31, -46]],
            24,
            [0, 0, 1],
            0.59,
        )
        tuft(
            [[side * 32, 49, -92], [side * 101, 5, -105], [side * 17, -15, -122], [side * 48, -44, -98]],
            21,
            [0, 0, 1],
            0.73,
        )


def geometry():
    # Convert the authoring space to Blender metres.
    v = (np.array(points) + [0, 1627, 0]) * 0.001
    v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], axis=1)
    mesh = bpy.data.meshes.new("Ink")
    mesh.from_pydata(v.tolist(), [], polygons)
    mesh.update()
    obj = bpy.data.objects.new("Figure", mesh)
    bpy.context.collection.objects.link(obj)
    for p in mesh.polygons:
        p.use_smooth = True
    ambient(mesh)
    for field, values in [("Brush", masks), ("Eye", np.pad(uvs, ((0, 0), (0, 1))))]:
        attr = mesh.attributes.new(field, "FLOAT_VECTOR", "POINT")
        attr.data.foreach_set("vector", np.array(values, dtype=np.float32).ravel())
    return obj


def write(name, obj):
    # A single material and draw, including eyes, brows and hair. The mobile
    # version stores only nonzero shape displacements in glTF sparse accessors.
    data = bytearray()
    views = []
    acc = []
    parts = []
    nodes = []

    def view(a):
        while len(data) % 4:
            data.append(0)
        b = a.tobytes()
        views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(b)))
        data.extend(b)
        return len(views) - 1

    def store(arr, typ="f", sparse=False):
        a = np.ascontiguousarray(arr, dtype="<" + typ).reshape(len(arr), -1)
        info = dict(
            componentType={"f": 5126, "H": 5123}[typ],
            type=["", "SCALAR", "VEC2", "VEC3", "VEC4"][a.shape[1]],
            count=len(a),
            min=a.min(0).tolist(),
            max=a.max(0).tolist(),
        )
        if sparse:
            ids = np.where(np.abs(a).max(1) > 0)[0].astype("<H")
            info["sparse"] = dict(
                count=len(ids),
                indices=dict(bufferView=view(ids), componentType=5123),
                values=dict(bufferView=view(a[ids])),
            )
        else:
            info["bufferView"] = view(a)
        acc.append(info)
        return len(acc) - 1

    def part(m, label, keys):
        m.calc_loop_triangles()

        def field(name):
            a = np.empty(len(m.vertices) * 3, "f")
            m.attributes[name].data.foreach_get("vector", a)
            return a.reshape(-1, 3)

        def axes(v):
            return np.array([(p.x, p.z, -p.y) for p in v])

        tri = np.array([list(f.vertices) for f in m.loop_triangles])
        pos = axes(p.co for p in m.vertices)
        base = axes(p.normal for p in m.vertices)
        uv = field("Eye")[:, :2]
        order = np.arange(len(pos))
        if keys:
            order, tri, st = groom.unwrap(OUT / (name + ".webp"), pos, base, tri, first)
            uv = np.vstack([uv[:first], st])
        else:
            uv[field("Brush")[:, 2] > 1.5] = -1
        attrs = dict(
            POSITION=store(pos[order]),
            NORMAL=store(base[order]),
            _BRUSH=store(field("Brush")[order]),
            TEXCOORD_0=store(uv),
        )
        primitive = dict(indices=store(tri.ravel(), "H"), attributes=attrs)
        spec = dict(primitives=[primitive])
        if keys:
            # Bake the changed normals as well as positions. Without these
            # the open eye leaves a fixed shadow on the closed lid.
            base = axes(p.normal for p in m.vertices)
            rest = np.array([p.co[:] for p in m.vertices])
            posed = m.copy()
            primitive["targets"] = []
            for change in changes.values():
                move = np.asarray(change) * 0.001
                coords = rest + move[:, [0, 2, 1]] * [1, -1, 1]
                posed.vertices.foreach_set("co", coords.astype("f").ravel())
                posed.update()
                normals = axes(p.normal for p in posed.vertices) - base
                normals[np.max(np.abs(normals), axis=1) < 0.0001] = 0
                primitive["targets"].append(
                    dict(
                        POSITION=store(move[order], sparse=True),
                        NORMAL=store(normals[order], sparse=True),
                    )
                )
            bpy.data.meshes.remove(posed)
            spec.update(weights=[0] * len(changes), extras=dict(targetNames=list(changes)))
        nodes.append(dict(mesh=len(parts), name=label))
        parts.append(spec)
        print(name, label, len(m.vertices), len(tri), flush=True)

    part(obj.data, "Figure", True)
    mod = obj.modifiers.new("Street distance", "DECIMATE")
    mod.ratio = (2500 if guard else 1580) / len(obj.data.loop_triangles)
    dg = bpy.context.evaluated_depsgraph_get()
    part(obj.evaluated_get(dg).data, "Far", False)
    obj.modifiers.remove(mod)
    doc = dict(
        asset=dict(version="2.0"),
        scene=0,
        scenes=[dict(nodes=list(range(len(nodes))))],
        nodes=nodes,
        meshes=parts,
        accessors=acc,
        bufferViews=views,
        buffers=[
            dict(
                byteLength=len(data),
                uri="data:application/octet-stream;base64," + base64.b64encode(data).decode(),
            )
        ],
    )
    (OUT / (name + ".json")).write_text(json.dumps(doc, separators=(",", ":")))


# Variants share the original MPFB topology. The compact source archive
# stores basis offsets and unposed expression displacements in 0.01 mm.
import sys

sys.path.insert(0, str(HERE))
from groom import Groom

variants = ["ansprand", "m_young", "m_mid", "m_elder", "w_mid", "w_young", "monk"]
selection = (
    sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv and sys.argv[-1] != "--" else variants
)
profiles = np.load(HERE / "profiles.npz")
for actor in selection:
    guard = actor == "ansprand"
    profile = "m_old" if guard else "m_elder" if actor == "monk" else actor
    female = profile.startswith("w_")
    bpy.ops.wm.open_mainfile(filepath=str(HERE / "m_old.blend"))
    body, eyes = [bpy.data.objects["m_old." + k] for k in ["body", "eyes"]]
    if not guard:
        key = body.data.shape_keys.key_blocks
        rest = coords(key["Basis"].data) + profiles[profile] * 0.01
        for name, values in zip(
            ["Basis", "BlinkLeft", "BlinkRight", "JawOpen"], [0, *profiles[profile + "_lids"]]
        ):
            key[name].data.foreach_set("co", ((rest + values * 0.01) * 0.001).astype("f").ravel())
        eyes.data.vertices.foreach_set("co", profiles[profile + "_eyes"].ravel())
    ev = coords(eyes.data.vertices)
    eye = ev[ev[:, 0] > 0].mean(0)
    eyeX = eye[0]
    points, polygons, masks, uvs = [], [], [], []
    changes = {n: [] for n in ["JawOpen", "BlinkLeft", "BlinkRight", "BrowL", "BrowR", "Smile"]}
    groom = Groom()
    merged = False
    anatomy(body, eyes)
    curls()
    tendrils()
    merged = True
    first = len(points)
    groom.sculpt(add, changes, guard)
    write(actor, geometry())
