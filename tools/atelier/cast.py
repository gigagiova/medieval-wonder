"""Build the six illustrated figures with Blender 4.3. Run from the repository root."""

import bpy, json, sys, os, base64
import numpy as np
from mathutils.kdtree import KDTree
from math import sin, cos, pi, exp
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "public/models/atelier"
# source, head breadth, length, bridge, jaw, whiskers, curls, pigment
STUDIES = {
    "lupo": ("m_young", 1.11, 0.98, 1.0, 0.91, 0, 0, "d98756"),
    "orsa": ("m_mid", 1.15, 1.01, 1.26, 1.09, 1, 1, "cb7950"),
    "leone": ("m_old", 1.05, 1.05, 1.19, 0.98, 2, 2, "c57a50"),
    "pietro": ("m_elder", 1.12, 1.0, 1.1, 1.04, 0, 3, "d48c5e"),
    "alba": ("w_young", 1.16, 1.03, 0.92, 0.89, 0, 4, "eb996b"),
    "livia": ("w_mid", 1.1, 1.07, 1.05, 0.97, 0, 5, "d5885b"),
}


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def rgb(c):
    return (np.array(list(bytes.fromhex(c))) / 255.0) ** 2.2


def unit(v):
    return v / max(1e-10, np.linalg.norm(v))


# Sculpt in millimetres around the midpoint of the eyes. Apply the same
# mapping to the native shape keys, eye shells and mandible.
def sculpt(v):
    x, y, z = v.T
    a = np.abs(x)
    temple = smooth((y + 145) / 69)
    lower = smooth((-y - 38) / 62) * smooth((y + 141) / 36)
    socket = np.exp(-(((a - eyeX) / 22) ** 4) - ((y + 2) / 17) ** 4) * smooth((z + 30) / 24)
    plane = smooth((z + 34) / 28)
    nose = np.exp(-((x / 16) ** 2) - ((y + 35) / 24) ** 2) * plane
    corner = np.exp(-(((a - 23) / 11) ** 2) - ((y + 65) / 16) ** 2) * plane
    smile = (2.7 + np.sign(x) * 1.65) * corner
    extension = lower * plane * smooth((-y - 73) / 32) * [0, 8, 11][beard]
    X = (x + (x - np.sign(x) * eyeX) * 0.115 * socket) * ((width - 1) * temple + 1) * (1 + (jaw - 1) * lower)
    Y = y * (1 + (length - 1) * temple) + 0.235 * (y + 2) * socket + smile - extension
    Z = z + 93 + (bridge - 1) * nose * 36 + extension * 0.52
    # Carry the trunk under the opening. Preserve the donor's continuous
    # mandible, throat, nape and shoulder topology.
    shirt = smooth((-y - 105) / 73)
    Z += shirt * (12 if woman else 13)
    Z += smooth((y + 111) / 68) * smooth((-Z + 42) / 98) * 10
    X *= 1 - 0.17 * shirt
    Z *= 1 - 0.26 * shirt
    Y -= shirt * (10 if woman else 4)
    # The shoulder is hidden inside the separately draped garment. Keep
    # the neck within its opening and flare below the facing.
    r = np.hypot(X / 54, Z / 51)
    margin = smooth((-Y - 110) / 57)
    margin = np.maximum(margin, smooth((-Y - 37) / 89) * smooth((28 - Z) / 49))
    scale = 1 + margin * (np.minimum(1.25, 1 / np.maximum(r, 0.01)) - 1)
    X *= scale
    Z *= scale
    return np.column_stack([X, Y, Z])


def pigment(v, blink):
    x, y, z = v.T
    a = np.abs(x)
    light = smooth((z + 52) / 47)

    def mark(cx, cy, rx, ry):
        return np.exp(-(((a - cx) / rx) ** 2) - ((y - cy) / ry) ** 2) * light

    c = np.tile(rgb(tone), (len(v), 1))

    def wash(color, m):
        nonlocal c
        c += (rgb(color) - c) * np.clip(m, 0, 1)[:, None]

    wash("ffbf83", 0.67 * mark(18, 29, 49, 51) + 0.43 * mark(27, -24, 38, 17) + 0.35 * mark(0, -97, 26, 14))
    wash("b24336", 0.65 * mark(44, -34, 22, 18) + 0.68 * mark(0, -42, 15, 12))
    wash("8f4234", 0.72 * mark(eyeX, 5, 22, 14) + 0.38 * mark(eyeX, -6, 22, 9))
    wash("733731", 0.89 * mark(11, -48, 9, 4))
    fold = smooth((a - 66) / 11) * smooth((y + 109) / 49)
    wash("b04d37", fold * 0.74)
    # Warm vermilion at the lips. Dark line follows the actual mobile rim.
    my = v[474, 1]
    lip = smooth((26 - a) / 13) * smooth((11 - abs(y - my)) / 6) * light
    wash("923939" if woman else "8c3c2e", lip * (0.72 + 0.28 * smooth((y - my + 3) / 4)))
    wash("f0805f", lip * 0.68 * np.exp(-(((y - my + 5) / 3) ** 2)))
    wash("421e24", 0.94 * np.exp(-(((y - my + 0.2) / 1.95) ** 2)) * smooth((26 - a) / 8) * light)
    # Lip return and inside of the shared mouth topology. Reflect vertex
    # coordinates to find the homologous loop on the opposite side.
    ids = np.r_[469:476, 481, 487, 493, 497:500, 514:711]
    mirror = KDTree(len(v))
    for i, p in enumerate(v):
        mirror.insert(p, i)
    mirror.balance()
    other = [mirror.find((-x, y, z))[1] for x, y, z in v[ids]]
    inside = np.r_[ids, other]
    c[inside] = rgb("3b1121")
    lash = smooth((-blink[:, 1] - 1.5) / 5) * smooth((z + 8) / 7)
    wash("2b151a", lash)
    wash("703023", smooth((y - 29) / 48) * 0.46)
    # Tint hair on the same moving skin. Beard depth comes from the sculpt.
    side = smooth((a - 32) / 17) * smooth((66 - a) / 11) * smooth((z + 76) / 35)
    fringe = smooth((-y - 48 + side * 22) / 14) * smooth((y + 127) / 13) * smooth((z + 48) / 37)
    clean = smooth((a - 18) / 8) + smooth((-y + my - 8) / 9)
    moustache = (
        smooth((y - my - 2 + (0.22 * a)) / 5)
        * smooth((my + 19 - y - a * 0.35) / 6)
        * smooth((31 - a) / 7)
        * light
    )
    hair = fringe * np.clip(clean, 0, 1)
    if beard:
        hair = np.maximum(hair, moustache) * (0.99 if beard == 2 else 0.93)
    else:
        hair *= 0 if woman else 0.17
    wash("552626", hair)
    # Shadow under the mandible. Ease it towards the tunic.
    c *= (1 - 0.54 * smooth((-y - 91) / 35) * smooth((10 - z) / 45))[:, None]
    return c, hair


def coords(o):
    return np.array([p.co[:] for p in o]) * [1000, 1000, 1000]


def relative(p):
    return np.column_stack([p[:, 0], p[:, 2] - eye[2], eye[1] - p[:, 1]])


def add(pos, faces, colour, brush, keys=None, tex=None):
    n = len(pos)
    offset = len(points)
    points.extend(pos)
    polygons.extend([[offset + i for i in f] for f in faces])
    colours.extend(colour)
    masks.extend(brush)
    uvs.extend(np.zeros((n, 2)) if tex is None else tex)
    for name in changes:
        changes[name].extend(keys[name] if keys and name in keys else np.zeros((n, 3)))


def anatomy(body, eyes):
    key = body.data.shape_keys.key_blocks
    v = relative(coords(key["Basis"].data))
    form = sculpt(v)
    blink = (
        relative(coords(key["BlinkLeft"].data) + coords(key["BlinkRight"].data) - coords(key["Basis"].data))
        - v
    )
    delta = {n: sculpt(relative(coords(key[n].data))) - form for n in ["JawOpen", "BlinkLeft", "BlinkRight"]}
    # A half smile and two independently mobile brows.
    x, y, z = v.T
    front = smooth((z + 42) / 34)
    for side, label in [(-1, "BrowR"), (1, "BrowL")]:
        w = front * np.exp(-(((x - side * 30) / 23) ** 4) - ((y - 17) / 13) ** 2)
        delta[label] = w[:, None] * [0, 5, 1]
    w = front * np.exp(-(((np.abs(x) - 21) / 12) ** 2) - ((y + 65) / 15) ** 2)
    delta["Smile"] = np.column_stack([np.sign(x) * 3 * w, w * 4.1, w * -2])
    c, hair = pigment(v, blink)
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
        c[ids],
        np.stack([hair[ids], nape[ids], ids * 0], axis=1),
        {k: d[ids] for k, d in delta.items()},
    )
    # Fitted sclerae are separate physical surfaces behind the eyelids.
    ev = relative(coords(eyes.data.vertices))
    eyePos = sculpt(ev)
    iris = ev[:, 0:2].copy()
    iris[:, 0] -= np.sign(iris[:, 0]) * eyeX
    iris[:, 1] += 1.7
    add(
        eyePos,
        [list(f.vertices) for f in eyes.data.polygons],
        np.tile(rgb("ffe0ae"), (len(ev), 1)),
        np.tile([0, 0, 1], (len(ev), 1)),
        tex=iris,
    )
    return BVHTree.FromPolygons(form.tolist(), faces)


def ribbon(rows, cols, fn, closed=False, brow=None):
    pts = []
    col = []
    faces = []
    ink = []
    delta = []
    for j in range(rows + 1):
        t = j / rows
        for i in range(cols if closed else cols + 1):
            p, value = fn(t, i / cols)
            pts.append(p)
            col.append(rgb("492719") * value)
            ink.append([value, 0, 2])
            delta.append([0, 5, 1])
            if j and (closed or i):
                n = len(pts) - 1
                stride = cols if closed else cols + 1
                a = n - 1 if i else n + cols - 1
                faces.append([a - stride, n - stride, n, a])
    add(pts, faces, col, ink, {brow: delta} if brow else None)


def groom(tree):
    # The brow strokes sit on the individual orbital ridges.
    for side in [-1, 1]:

        def brow(t, s):
            d = 9 + 44 * t
            x = side * d * width
            y = 12 + 6.5 * sin(pi * t) - 3 * t + side * 1.9 + (0.7 if woman else 0)
            y += (s - 0.5) * (6 if woman else 10) * (1 - t**2) ** 0.84 * (0.33 + 0.67 * min(1, 8 * t))
            hit = tree.ray_cast(Vector((x, y, 180)), Vector((0, 0, -1)))[0]
            return np.array([x, y, hit.z + 1.4 + sin(pi * s) * 1.9]), 0.47 + 0.32 * s

        ribbon(13, 3, brow, brow="BrowL" if side == 1 else "BrowR")

    # One continuous silhouette, with a whorl offset toward the parting.
    # Each lock follows the underlying skull then lifts clear at its tip.
    centre = np.array([0, 9, 1])

    def scalp(t, a):
        front = max(0, cos(a))
        hairline = 1.81 - 0.55 * cos(a) - 0.14 * front**2 + 0.07 * sin(a * 3 + 0.1) + 0.033 * cos(a * 7 + 0.4)
        if style == 2:
            hairline -= 0.22 * front + 0.035
        if style == 3:
            hairline -= 0.35 * front + 0.12
        if style == 1:
            hairline += 0.135 * sin(a * 2) + 0.05
        if style == 0:
            hairline += 0.05 * sin(a * 3) + 0.045
        if style == 5:
            hairline -= 0.11 * front + 0.08 * sin(2 * a)
        if style == 4:
            hairline += 0.095 * sin(2 * a)
        phase = a + ([0.62, -0.89, 0.46, 0.2, 0.66, -0.91][style]) * (1 - t) + 0.097 * sin(2 * t * pi + a * 2)
        phi = 0.002 + t * hairline
        normal = unit(np.array([sin(phase) * sin(phi) * 0.82, cos(phi), cos(phase) * sin(phi) * 1.02]))
        hit = tree.ray_cast(Vector(centre), Vector(normal))[0]
        pt = np.array(hit) if hit is not None else centre + normal * 88
        # Ignore the outer ear when combing over the temple.
        pt[0] = np.clip(pt[0], -75 * width, 75 * width)
        height = (11 + 4 * sin(a * 4 + t * 4) * sin(pi * t) ** 2) * (
            0.44 if style == 3 else 1.32 if style in [0, 4] else 1
        )
        height += 5 * front * sin(pi * t)
        return pt + normal * height, normal

    def ground(t, s):
        a = s * 2 * pi
        p, n = scalp(t, a)
        return p - n * max(0, (t - 0.90) * 157) - n * 4 * (1 - t) ** 2, 0.59 + 0.23 * sin(
            s * 16 * pi + t
        ) + 0.18 * cos(5 * t)

    ribbon(12, 44, ground, True)
    count = [15, 12, 17, 20, 18, 15][style]
    for k in range(count):
        a = k * 2 * pi / count
        fall = 0.05 * cos(7 * a + 0.3) + 0.042 * sin(4 * a + 2)
        fore = max(0, cos(a))

        def lock(t, s):
            curve = a + (s - 0.5) * 2 * pi / count * (1.43 - 1.41 * t**4) + 0.088 * sin(a * 3 + 4 * t) * t
            p, n = scalp(0.005 + 0.955 * t, curve)
            lift = sin(pi * t) ** 0.6
            p += n * (
                -4 * (1 - t) ** 7
                + 0.8
                + lift * (5 + 4 * fore + 1.5 * sin(6 * a)) * sin(s * pi) ** 0.63
                - 1.9 * t**9
            )
            sweep = [1.0, -1.32, -0.57, 0.22, 0.94, -0.8][style]
            # Turn over the forehead in an S, following the curvature of
            # the temples. Taper to a point in the direction of the parting.
            p[1] -= (fall * 127 + fore * [20, 11, 7, 0, 10, 6][style] + 6) * t**5
            turn = (0.45 * t**3 - 0.15 * sin(pi * t)) * sweep * fore
            if style == 4 and fore > 0.3:
                turn += 0.39 * (t**3 - 0.38 * sin(pi * t))
                p[1] -= 13 * t**3 * sin(2 * a)
                p += n * 6 * fore * t * t
            x, z = p[0], p[2]
            p[0] = cos(turn) * x + sin(turn) * z
            p[2] = cos(turn) * z - sin(turn) * x
            p += n * (4 * fore + 3) * t**2
            p += n * max(0, 0.7 - abs(t - 0.5)) * 2.5
            p[0] -= 14 * sin(a) ** 5 * t**5
            if style == 4:
                p[0] -= max(0, p[0] - 78) * 0.68 * t**3
            p[1] -= max(0, fore - 0.52) * 9 * sin(2 * pi * t + 0.5)
            if style == 3:
                p -= n * (5 + 2 * fore)
            if style == 1:
                p += n * 8 * sin(t * 4 + a) ** 2
                p[1] -= 25 * (1 - fore) * t**5
            return p, (0.32 + 0.89 * sin(pi * s) ** 0.68 + 0.84 * exp(-(((s - 0.37) / 0.09) ** 2))) * (
                0.93 + 0.32 * sin(a + 2 * t) - 0.42 * t**7
            )

        ribbon(12, 5, lock)
    # Extend the locks along the cheek in front of the ear. Approach
    # from the front to avoid tracing the inside of the ear.
    for side in [-1, 1]:

        def temple(t, s):
            depth = [52, 63, 61, 43, 68, 57][style]
            angle = side * (0.84 + 0.32 * t + 0.11 * sin(pi * t) + (s - 0.5) * 0.29 * (1 - t**4))
            y = 51 - depth * t
            n = np.array([sin(angle), 0, cos(angle)])
            hit = tree.ray_cast(Vector((0, y, 0)), Vector(n))[0]
            p = np.array(hit)
            p += n * (4 + 7 * sin(s * pi) + 6 * sin(t * pi)) * (1 - 0.58 * t**4)
            return p, 0.32 + 0.72 * sin(pi * s) * sin(pi * t) ** 0.5

        if style in [1, 4, 5]:
            ribbon(10, 4, temple)
    if woman:
        # Looped chignon with a broad, ochre-lit coiled outside edge.
        def coil(t, s):
            theta = s * pi * 2 + 0.68 * cos(t * pi)
            phi = t * pi
            w = sin(phi)
            radius = 1 + 0.044 * sin(10 * theta + 4 * phi)
            return np.array(
                [
                    w * sin(theta) * 47 * radius - 6,
                    cos(phi) * 47 + (22 if style == 4 else -33),
                    -87 + w * cos(theta) * 46 * radius,
                ]
            ), 0.82 + 0.36 * sin(10 * theta + 4 * phi)

        first = len(polygons)
        ribbon(16, 40, coil, True)
        for f in polygons[first:]:
            f.reverse()


def geometry():
    # Convert the authoring space to Blender metres.
    v = (np.array(points) + [0, 1627, 0]) * 0.001
    v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], axis=1)
    mesh = bpy.data.meshes.new("Ink")
    mesh.from_pydata(v.tolist(), [], polygons)
    mesh.update()
    obj = bpy.data.objects.new("Figure", mesh)
    bpy.context.collection.objects.link(obj)
    # Align the hair strokes outwards. Keep the original body winding.
    for p in mesh.polygons:
        if masks[p.vertices[0]][2] != 2:
            continue
        if woman and p.index >= len(polygons) - 640:
            continue
        c = p.center
        direction = Vector((c.x, c.y, c.z - 1.635))
        if c.y < -0.06:
            direction = Vector((0, -1, 0))
        if p.normal.dot(direction) < 0:
            p.flip()
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    for field, values in [("Dye", colours), ("Brush", masks), ("Eye", np.pad(uvs, ((0, 0), (0, 1))))]:
        attr = mesh.attributes.new(field, "FLOAT_VECTOR", "POINT")
        attr.data.foreach_set("vector", np.array(values, dtype=np.float32).ravel())
    return obj, v


def write(name, obj, v):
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

        attrs = dict(
            POSITION=store(axes(p.co for p in m.vertices)),
            NORMAL=store(axes(p.normal for p in m.vertices)),
            COLOR_0=store(field("Dye")),
            _BRUSH=store(field("Brush")),
            TEXCOORD_0=store(field("Eye")[:, :2]),
        )
        tri = np.array([list(f.vertices) for f in m.loop_triangles])
        primitive = dict(indices=store(tri.ravel(), "H"), attributes=attrs)
        spec = dict(primitives=[primitive])
        if keys:
            primitive["targets"] = [
                dict(POSITION=store(np.asarray(change) * 0.001, sparse=True)) for change in changes.values()
            ]
            spec.update(weights=[0] * len(changes), extras=dict(targetNames=list(changes)))
        nodes.append(dict(mesh=len(parts), name=label))
        parts.append(spec)
        print(name, label, len(m.vertices), len(tri), flush=True)

    part(obj.data, "Figure", True)
    mod = obj.modifiers.new("Street distance", "DECIMATE")
    mod.ratio = 0.19
    dg = bpy.context.evaluated_depsgraph_get()
    part(obj.evaluated_get(dg).data, "Far", False)
    obj.modifiers.remove(mod)
    obj.shape_key_add(name="Basis")
    for key, delta in changes.items():
        arr = np.array(delta)
        shape = obj.shape_key_add(name=key, from_mix=False)
        shape.data.foreach_set(
            "co", np.ascontiguousarray(v + arr[:, [0, 2, 1]] * [0.001, -0.001, 0.001], dtype="f").ravel()
        )
    # Optional editable scene for sculpting and inspecting expressions.
    if target := os.environ.get("ATELIER_OUT"):
        folder = Path(target)
        folder.mkdir(parents=True, exist_ok=True)
        obj.name = name.title()
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        for space in bpy.context.screen.areas:
            if space.type == "VIEW_3D":
                view = space.spaces.active
                view.region_3d.view_location = (0, 0, 1.59)
                view.region_3d.view_distance = 0.49
                view.region_3d.view_rotation = (0.707107, 0.707107, 0, 0)
                view.overlay.show_overlays = False
                view.shading.color_type = "VERTEX"
        colors = obj.data.color_attributes.new(name="Palette", type="FLOAT_COLOR", domain="POINT")
        # Static swatches for solid view. The WebGL version evaluates the
        # iris and catchlight per pixel so they can follow the actor's gaze.
        palette = np.array(colours)
        strength, _, region = np.asarray(masks).T
        dye = rgb(["58281a", "402124", "613924", "766458", "76391e", "452428"][style])
        hair = region == 2
        palette[hair] = dye * strength[hair, None]
        iris = (region == 1) & (np.linalg.norm(uvs, axis=1) < 6.8)
        palette[iris] = rgb("2b160e")
        colors.data.foreach_set(
            "color", np.column_stack([palette, np.ones(len(palette))]).astype("f").ravel()
        )
        obj.data.color_attributes.active_color = colors
        material = bpy.data.materials.new("Paint")
        material.use_nodes = True
        shader_nodes = material.node_tree.nodes
        links = material.node_tree.links
        base = shader_nodes.get("Principled BSDF")
        base.inputs["Roughness"].default_value = 0.92

        def attribute(label, y):
            attr = shader_nodes.new("ShaderNodeAttribute")
            attr.attribute_name = label
            attr.location = (-910, y)
            return attr

        def ramp(attr, y, stops):
            length = shader_nodes.new("ShaderNodeVectorMath")
            if attr.attribute_name == "Brush":
                # Select by region, independent of tint and skinning.
                length.operation = "DOT_PRODUCT"
                length.inputs[1].default_value = (0, 0, 1)
            else:
                length.operation = "LENGTH"
            length.location = (-690, y)
            links.new(attr.outputs["Vector"], length.inputs[0])
            scale = shader_nodes.new("ShaderNodeMath")
            scale.operation = "DIVIDE"
            scale.location = (-500, y)
            scale.inputs[1].default_value = 10
            links.new(length.outputs["Value"], scale.inputs[0])
            node = shader_nodes.new("ShaderNodeValToRGB")
            node.location = (-300, y)
            links.new(scale.outputs[0], node.inputs[0])
            points = node.color_ramp.elements
            points.remove(points[1])
            for i, (pos, c) in enumerate(stops):
                point = points.new(pos) if i else points[0]
                point.position = pos
                point.color = (*rgb(c), 1)
            return node

        eye = ramp(
            attribute("Eye", 20), 20, [(0.29, "15090b"), (0.33, "864627"), (0.60, "331c19"), (0.67, "f6ddb2")]
        )
        select = ramp(attribute("Brush", -280), -280, [(0.099, "000000"), (0.1, "ffffff"), (0.101, "000000")])
        paint = attribute("Palette", 300)
        mix = shader_nodes.new("ShaderNodeMixRGB")
        mix.location = (10, 150)
        links.new(select.outputs[0], mix.inputs[0])
        links.new(paint.outputs[0], mix.inputs[1])
        links.new(eye.outputs[0], mix.inputs[2])
        base.location = (260, 220)
        shader_nodes.get("Material Output").location = (565, 220)
        links.new(mix.outputs[0], base.inputs["Base Color"])
        obj.data.materials.append(material)
        bpy.ops.outliner.orphans_purge(do_recursive=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(folder / (name + ".blend")), compress=True)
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


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
for name in args or STUDIES:
    src, width, length, bridge, jaw, beard, style, tone = STUDIES[name]
    woman = src.startswith("w")
    bpy.ops.wm.open_mainfile(filepath=str(HERE / (src + ".blend")))
    body, eyes = [bpy.data.objects[src + "." + k] for k in ["body", "eyes"]]
    v = coords(eyes.data.vertices)
    eye = v[v[:, 0] > 0].mean(0)
    eyeX = eye[0]
    points = []
    polygons = []
    masks = []
    colours = []
    uvs = []
    changes = {n: [] for n in ["JawOpen", "BlinkLeft", "BlinkRight", "BrowL", "BrowR", "Smile"]}
    tree = anatomy(body, eyes)
    groom(tree)
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    write(name, *geometry())
