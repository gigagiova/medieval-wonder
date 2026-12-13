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
        length, bridge, jaw, cheekbone, breadth = {
            "m_young": (1, 2, 1, 1, 0.98),
            "m_mid": (3, 5, 4, 1, 1.02),
            "m_elder": (3, 7, 0, 2, 0.99),
            "w_mid": (0, 2, -1, 1, 0.99),
            "w_young": (0, 1, -2, 1, 0.98),
        }[profile]
        # Keep the eye shells and lids together. Preserve the depth of the
        # inner canthus and the bony support under the outside of the orbit.
        X = x * breadth + (x - np.sign(x) * eyeX) * smooth(a / 15) * 0.12 * socket
        Y = y + 0.23 * (y + 2) * socket + 0.25 * smile + 0.45 * socket * np.sign(x)
        Z = z + 93 + cheek * 1.4
        X += np.sign(x) * cheekbone * cheek
        # Shape the dorsum separately from the nasal wings. A long falloff
        # through the root avoids a hard wedge where the tip meets the cheek.
        ridge = np.exp(-((x / 12) ** 2) - ((y + 27) / 24) ** 2) * plane
        Z += bridge * ridge
        Y -= 0.28 * bridge * nose
        if female:
            Y = Y * 1.045 - 7
            Z -= 4 * plane
            # Set the tip just below the wings in profile. Shorten the
            # projection of the upper dental arch and keep a philtrum.
            tip = np.exp(-((x / 10) ** 2) - ((y + 30) / 12) ** 2) * plane
            Y -= (2.6 if profile == "w_young" else 1.3) * tip
            Z += (2.1 if profile == "w_young" else 0.7) * tip
            X *= 1 - 0.085 * nose
            # Round the cheek into the mouth corner and support the
            # lower lip, keeping the deepest crease below its centre.
            pad = np.exp(-((a - 31) / 19) ** 2 - ((y + 42) / 20) ** 2) * plane
            Z += 2.8 * pad
            X += np.sign(x) * 1.5 * pad
            Z += 1.25 * np.exp(-(x / 17) ** 2 - ((y + 64) / 6) ** 2) * plane
        # Taper from zygoma to mandibular angle, then carry the chin
        # forwards below the lower lip. Fade back into the native neck.
        mandible = smooth((-y - 27) / 49) * smooth((y + 126) / 31) * smooth((z + 86) / 69)
        X += np.sign(x) * jaw * mandible * smooth(a / 38)
        chin = smooth((-y - (61 if female else 72)) / 27) * smooth((y + 127) / 27) * smooth((z + 39) / 34)
        Y -= length * chin
        Z += (2.35 if female else 2.3) * chin
        # The oral rim, cavity and corners must deform as a unit.
        oral = np.exp(-((x / 31) ** 4) - ((y + (56 if female else 68)) / 17) ** 2) * plane
        X *= 1 - (0.067 if female else 0.07) * oral
        Z -= (1.55 if female else 1.8) * oral
        if female:
            bow = np.exp(-((a - 4.4) / 3.8) ** 2 - ((y + 51) / 4.6) ** 2) * plane
            Y += 0.65 * bow
            Z += 0.65 * bow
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

            size = 2.65 if female else 4.8 if profile == "m_elder" else 4.2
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
                        [25, lip + 5, dz - 4],
                        [36, lip + arch - 3, dz - 21],
                    ],
                    5.4,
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
                        [14, lip + 4, dz + 5],
                        [25, lip + 2, dz - 5],
                        [30, lip - 5, dz - 16],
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
                    beard(tree, skin, delta, lip)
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
        # Blend the sideburn into the temple, clear of the ear.
        stroke([[71, 46, 41], [78, 17, 36], [73, -9, 39], [68, -26, 31]], 9, 7, 3, 0.72)
    if guard:
        beard(tree, skin, delta, form[468, 1])


def beard(tree, skin, delta, lip):
    """Sample the actual cheek, chin and underside of this actor's mandible."""
    from scipy.interpolate import PchipInterpolator

    rows, cols = (18, 23) if guard else (26, 81)
    v, u = np.mgrid[0 : 1 : complex(rows), -1 : 1 : complex(cols)]
    # Horizontal angle from the philtrum, about a point inside the jaw.
    # A small tuft below the lip, two bare notches, connectors beside the
    # mouth, then a curved line towards the sideburn in front of the ear.
    span = 11 if guard else 80
    angle = abs(u) * span

    def outline(xs, ys):
        return PchipInterpolator(xs, ys)(angle)

    start = outline(
        [0, 4, 10, 14, 18, 22, 35, 48, 56, 65, 73, 80],
        [lip - 8, lip - 9, lip - 14, lip - 10, lip + 6, lip + 7, -43, -32, -24, 8, 5, -24],
    )
    end = outline([0, 20, 40, 60, 80], [-129, -126, -118, -105, -76])
    if guard:
        # Anchor the tapered tuft to the labiomental fold and carry its
        # underside around the centre of the chin.
        start = outline([0, 4, 8, 11], [lip - 13, lip - 16, lip - 22, lip - 31])
        end = outline([0, 6, 11], [-120, -117, -108])
    elif profile == "m_young":
        start -= 6 * smooth((angle - 19) / 12) * smooth((62 - angle) / 11)
    start += 1.35 * np.sin(u * 12 + 0.7) + 0.85 * np.sin(32 * u + 1.2)
    # Lower edge recedes towards the throat. Follow the jaw in profile
    # to prevent the diagonal from ear to chin cutting across the skin.
    a = (u * span + np.sin(pi * v) * u * (1 - abs(u)) * (2 if guard else 12)) * pi / 180
    y = start + (end - start) * v
    out = np.stack([np.sin(a), np.zeros_like(a), np.cos(a)], axis=-1)
    roots = np.empty_like(out)
    keys = {name: [] for name in changes}
    for j, i in np.ndindex(y.shape):
        d = Vector(out[j, i])
        hit = tree.ray_cast(Vector((0, y[j, i], 15)) + d * 160, -d)[0]
        if hit is None:
            raise ValueError("Beard guide missed skin")
        roots[j, i] = hit
        near = skin.find_n(hit, 8)
        ii = [h[1] for h in near]
        weights = 1 / (np.square([h[2] for h in near]) + 9)
        for name in keys:
            keys[name].append(np.average(delta[name][ii], axis=0, weights=weights))

    jaw = smooth((v - 0.19) / 0.55)
    chin = np.exp(-((angle / 29) ** 2))
    fall = smooth((v - 0.45) / 0.38)
    wave = (3 if guard else 18) * u + 1.1 * np.sin(v * 4 + 3 * u) + 0.33 * np.sin(41 * u)
    relief = 1.22 * np.sin(3 * wave) + 0.56 * np.cos(5 * wave) + 0.84 * np.cos(wave)
    taper = smooth((y * -1 + start + 1) / 12) * smooth((1 - v) / 0.22) * smooth((1 - abs(u)) / 0.13)
    length = {"m_old": 0.75, "m_young": 0.65, "m_mid": 1.02, "m_elder": 0.9}[profile]
    depth = (4.8 + 4 * jaw + 5 * chin * jaw + relief) * length
    surface = roots + out * (taper * (depth + 3) - 3)[:, :, None]
    surface[:, :, 1] -= taper * (1.7 + jaw * 6 + fall * chin * 6 + relief * 0.8) * length
    # The tips of the chin hair hang vertically as the skin turns underneath.
    surface[:, :, 2] += chin * fall * taper * length * np.maximum(0, 103 - roots[:, :, 2]) * 0.73
    tone = 0.92 + 0.076 * np.cos(wave * 3) + 0.038 * np.sin(wave * 5) - 0.10 * fall
    if guard:
        surface[:, :, 1] += fall * abs(u) * 6 - 3 * taper * fall
        surface[:, :, 2] += taper * chin * 1.8
    groom.beard(surface, roots - out * 9, tone, keys)


def scalp_normals(mesh):
    # A thin triangle between two swept locks can subtend almost 180
    # degrees at a vertex and dominate its angle-weighted normal. Blend
    # outliers towards the area-weighted surface before baking shadows
    # and splitting UVs. Scalp hair stays rigid through all expressions.
    tri = np.array([list(f.vertices) for f in mesh.loop_triangles])
    a, b, c = np.asarray(points)[tri].transpose(1, 0, 2)
    area = np.cross(b - a, c - a)
    base = np.array([(p.normal.x, p.normal.z, -p.normal.y) for p in mesh.vertices])
    broad = np.zeros_like(base)
    for corners in tri.T:
        np.add.at(broad, corners, area)
    broad /= np.maximum(1e-12, np.linalg.norm(broad, axis=1, keepdims=True))
    mismatch = 1 - (base * broad).sum(1)
    weight = smooth((mismatch - 0.035) / 0.15) * (np.array(masks)[:, 2] == 3)
    base += (broad - base) * weight[:, None]
    return base / np.maximum(1e-12, np.linalg.norm(base, axis=1, keepdims=True)), weight


def ambient(mesh):
    # Cosine-weighted hemisphere visibility, baked once in Blender.
    # A short radius keeps the creases under the nose, ears and curls.
    # Optional whiskers cannot cast a permanent shadow on a shaven face.
    fixed = [f for f in polygons if guard or masks[f[0]][2] < 5]
    tree = BVHTree.FromPolygons(points, fixed)
    all_hair = BVHTree.FromPolygons(points, polygons)
    scalp = BVHTree.FromPolygons(points, [f for f in polygons if masks[f[0]][2] == 3])
    beard_faces = [f for f in polygons if masks[f[0]][2] == 6]
    chin = BVHTree.FromPolygons(points, beard_faces) if beard_faces else None
    count = 48
    rays = []
    for i in range(count):
        t = (i + 0.5) / count
        angle = i * 2.39996323
        rays.append(Vector((t**0.5 * cos(angle), t**0.5 * sin(angle), (1 - t) ** 0.5)))
    if not guard:
        shading, blend = scalp_normals(mesh)
    occlusion = np.zeros(len(points))
    for i, vertex in enumerate(mesh.vertices):
        if masks[i][2] == 1:
            continue
        x, y, z = vertex.normal
        normal = Vector(shading[i]) if not guard and masks[i][2] == 3 else Vector((x, z, -y))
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
            # Positive UV.y holds the lid margin. Encode the skin just
            # beyond the hairline in the unused negative range. Whisker
            # contact is conditional on the character growing a beard.
            if uvs[i][1] == 0:
                root = scalp.find_nearest(points[i])[3]
                whisker = chin.find_nearest(points[i])[3] if chin else 100
                if root < 8:
                    uvs[i][1] = -((1 - root / 8) ** 2)
                elif whisker < 7:
                    uvs[i][1] = -2 - (1 - whisker / 7) ** 2
        elif region[2] > 1:
            # Fold strand tone into the same attribute as cavity shadow.
            tone = region[0] if region[2] > 2 else 1
            # A ray from a pinched corner can hit the same thin triangle.
            local = 0.72 * (1 - blend[i]) if not guard else 0.72
            visibility = 1 - (occlusion[i] * local + mean[i] * (1 - local))
            region[0] = max(0, 1 - visibility * tone**0.85)


def curls():
    """Fit the hairline independently of the overhanging locks."""
    from scipy.interpolate import PchipInterpolator

    skull = BVHTree.FromPolygons(points, [f for f in polygons if masks[f[0]][2] == 0])
    # Elevation in mm relative to the eye centres, around the forehead,
    # temporal recess, temple point, sideburn, ear arch and nape.
    front = {
        "ansprand": [56, 66, 68, 63, 49, 31, 24],
        "m_young": [54, 57, 57, 48, 33, 16, 6],
        "m_mid": [62, 63, 64, 56, 45, 33, 23],
        "m_elder": [71, 76, 84, 78, 64, 43, 28],
        "monk": [64, 69, 73, 67, 51, 36, 26],
        "w_mid": [55, 58, 61, 56, 43, 27],
        "w_young": [54, 56, 58, 53, 40, 24],
    }[actor]
    if female:
        # The helix sits forward of the origin (z = 3 to 30 mm). Keep the
        # temporal point ahead of it, brush the upper rim, then descend
        # behind the ear to the mastoid before gathering into the coil.
        edge = PchipInterpolator(
            [0, 12, 26, 35, 42, 48, 52, 56, 60, 63, 68, 73, 80, 84, 88, 94, 105, 125, 145, 164, 180],
            [*front, 15, -2, -22, -23, -10, -6, -6, -11, -30, -46, -55, -61, -65, -72, -69],
        )
    elif not guard:
        # The men's ears extend further back, with the top of the
        # helix above the eye line. Sweep over that rim from the temple.
        edge = PchipInterpolator(
            [0, 12, 26, 35, 42, 48, 53, 57, 63, 67, 72, 78, 85, 91, 96, 101, 109, 125, 145, 164, 180],
            [*front, -10, -25, -21, -7, 3, 6, 2, -18, -44, -57, -64, -68, -72, -69],
        )
    else:
        edge = PchipInterpolator(
            [0, 12, 26, 35, 42, 48, 54, 59, 64, 71, 76, 82, 91, 100, 106, 113, 125, 145, 164, 180],
            [*front, 12, -15, -20, -9, -3, -1, -4, -8, -24, -49, -62, -72, -69],
        )
    rows, cols = 31, 112
    pts, faces = [], []
    start = 0.55 if actor == "monk" else 0.003
    for j in range(rows + 1):
        t = j / rows
        for i in range(cols):
            a = 2 * pi * i / cols
            b = min(i, cols - i) * 360 / cols
            y_edge = (
                float(edge(b))
                + 2.35 * sin(a * 4 + 0.21)
                + 1.56 * sin(13 * a + 0.6)
                + 0.97 * sin(28 * a + 0.52)
            )
            if not guard and 60 < b < 100:
                # Keep the small waves below the upper rim on both sides.
                y_edge = float(edge(b)) + (y_edge - float(edge(b))) * (1 - 0.7 * sin(pi * (b - 60) / 40))
            ray = Vector((sin(a), 0, cos(a)))
            root = skull.ray_cast(Vector((0, y_edge, 0)) + ray * 180, -ray)[0]
            # Aim the last loop through the scalp at the measured height.
            end = np.arctan2(root.dot(ray), y_edge) if root else 1.57
            phi = start + (end - start) * t
            theta = a + (0.14 * sin(2 * phi + 2 * a) + 0.07) * sin(pi * t)
            d = Vector((sin(theta) * sin(phi), cos(phi), cos(theta) * sin(phi)))
            hit = skull.ray_cast(d * 210, -d)[0]
            radius = hit.length if hit else 81
            if female and 58 < b < 100 and d.y < 0.35:
                # Fit the cranium inside the pinna. A ray cast from the
                # outside would otherwise put a lock across the ear.
                radius = min(radius, (65 - 0.08 * max(0, -y_edge - 10)) / abs(d.x))
            elif not guard and 61 < b < 103 and d.y < 0.35:
                radius = min(radius, (69 - 0.06 * max(0, -y_edge - 10)) / abs(d.x))
            elif 74 < b < 106 and d.y < 0.35:
                # Tuck the root behind the helix without following the outer
                # ear on the ray back out. Leave the lobe and concha clear.
                radius = min(radius, 74)
            wave = (
                sin(9 * theta - 3 * phi)
                + 0.51 * sin(17 * theta + 5 * phi)
                + 0.32 * sin(28 * theta - 8 * phi)
            )
            # Narrow parallel root rows feather the volume into the skin.
            depth = (
                (16 if guard else 11) + 3.2 * wave * sin(phi) + 2.6 * cos(6 * phi + theta * 2) * sin(phi)
            )
            if female:
                depth += 2.4
            elif not guard:
                # Leave room for the sweep behind the outer rim. In the
                # short cut the nape is raised again in the vertex shader.
                depth += 5.5 * exp(-(((b - 104) / 10) ** 2)) * sin(phi)
            # Parting groove follows a slightly off-centre line to the crown.
            if female and d.z > 0:
                part = (0.13 if actor == "w_young" else -0.03) + 0.075 * sin(phi * 3)
                depth -= 5 * exp(-(((sin(theta) - part) / 0.092) ** 2)) * sin(phi)
            if actor == "monk":
                depth *= min(1, t * 12)
                if j == 0:
                    depth = -7
            if female:
                depth -= 3.4 * max(0, d.y)
            depth = depth * (1 - t**11) - 4.1 * t**32
            # The hair gathered at the occiput stands well off the
            # cranium. Round the mass back in at the nape, behind the ears.
            rear = float(smooth((b - 100) / 32))
            back_phi = start + t * (2.15 + (0.22 if female else 0.32) * rear + 0.04 * sin(a * 5) - start)
            wave = 1 + 0.018 * sin(10 * a - 3 * back_phi) + 0.012 * sin(17 * a + 2 * back_phi)
            bulge = sin(back_phi) * wave * (1 - 0.29 * t**13)
            back = Vector((89 * sin(theta) * bulge, 114 * cos(back_phi), 114 * cos(theta) * bulge))
            if actor == "monk":
                # Follow the actual skull all around the tonsure before
                # the longer hair starts to stand away from the nape.
                rear *= float(smooth(t / 0.34))
            pts.append(list((d * (radius + depth)).lerp(back, rear)))
            if j:
                k = (j - 1) * cols + i
                l = (j - 1) * cols + (i + 1) % cols
                faces.append([k, k + cols, l + cols, l])
    add(pts, faces, np.tile([0, 0, 2], (len(pts), 1)))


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
        # The two inner sweeps would cross the shaved crown even
        # though their roots start inside the scalp.
        if actor == "monk" and abs(i) < 3:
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
    if female:
        tuft([[-33, -53, -107], [-15, -19, -130], [31, -37, -115], [24, -73, -94]], 33, [0, 0, 1], 0.76)
        tuft([[41, -65, -111], [22, -97, -123], [-32, -95, -115], [-40, -51, -92]], 22, [0, 0, 1], 0.87)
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
                    curl([[37, 54, 79], [102, 64, 96], [86, 22, 50], [80, 5, 29]], 10, 0.92)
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
                curl([[70, 32, 55], [92, 15, 50], [80, -9, 44], [73, -24, 40]], 7, 0.85)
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

            else:
                for i in range(3):
                    curl(
                        [
                            [47, 76 + i * 6, 39 - i * 27],
                            [98, 75, 69 - 34 * i],
                            [111, 19 + 9 * i, 44 - 41 * i],
                            [81, 9 + i * 8, 50 - 50 * i],
                        ],
                        15,
                        0.72 + 0.04 * i,
                    )
                curl([[65, 41, 49], [92, 19, 60], [82, -8, 46], [75, -28, 34]], 9, 0.69)
                curl([[70, 49, -24], [106, 7, -25], [91, -49, -23], [70, -68, -32]], 16, 0.77)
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
                        [-24 - i * 19, 93, 130 - i * 12],
                        [-35 - i * 13, 48 + i * 6, 96 - i * 12],
                    ],
                    17,
                    [0, 0, 1],
                    0.92 - i * 0.07,
                )
            tuft([[34, 81, 43], [72, 124, 81], [86, 61, 79], [71, 43, 76]], 16, [0, 0, 1], 0.83)
        if profile == "m_mid":
            # A high, offset part. The foremost wave turns back into
            # the mass above the temple rather than ending in a row of points.
            tuft([[-43, 76, 68], [-23, 126, 136], [54, 77, 116], [78, 57, 33]], 22, [0, 0, 1], 0.94)
            tuft([[-36, 81, 75], [10, 141, 115], [66, 89, 93], [75, 42, 44]], 21, [0, 0, 1], 0.84)
            tuft([[6, 87, 72], [36, 98, 111], [72, 71, 74], [77, 26, 36]], 16, [0, 0, 1], 0.85)
            tuft([[-32, 101, 44], [19, 153, 69], [61, 110, 58], [77, 55, 24]], 18, [0, 0, 1], 0.8)
            tuft([[-26, 82, 67], [-56, 118, 99], [-85, 68, 79], [-79, 36, 23]], 18, [0, 0, 1], 0.89)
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
        if not guard and keys:
            scalp = field("Brush")[:, 2] == 3
            base[scalp] = scalp_normals(m)[0][scalp]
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
    groom.sculpt(
        add, changes, guard, BVHTree.FromPolygons(points, [f for f in polygons if masks[f[0]][2] == 0])
    )
    write(actor, geometry())
