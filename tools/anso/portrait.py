"""Build the Porta Aurea guard with Blender 4.3. Run from the repository root."""

import bpy, json, base64
import numpy as np
from mathutils.kdtree import KDTree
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
    socket = np.exp(-(((a - eyeX) / 22) ** 4) - ((y + 2) / 17) ** 4) * smooth((z + 30) / 24)
    plane = smooth((z + 34) / 28)
    nose = np.exp(-((x / 16) ** 2) - ((y + 35) / 24) ** 2) * plane
    corner = np.exp(-(((a - 23) / 11) ** 2) - ((y + 65) / 16) ** 2) * plane
    smile = (2.5 + np.sign(x) * 1.0) * corner
    extension = lower * plane * smooth((-y - 73) / 32) * 6
    X = (x + (x - np.sign(x) * eyeX) * 0.36 * socket) * (1 + 0.05 * temple) * (1 + 0.088 * lower)
    Y = y + 0.84 * (y + 2) * socket + smile - extension
    Z = z + 93 + nose * 21 + extension * 1.72
    # Lift the outer cheek planes, sweep back the jaw and tip the nose.
    cheek = plane * np.exp(-((a - 44)/17)**2 - ((y + 22)/14)**2)
    X += np.sign(x) * (5 * cheek - 7 * lower * plane) + nose * 1.5
    Y += cheek * 4 - nose * 6 + socket * np.sign(x) * 1.8
    Z += cheek * 6
    # Carry the trunk under the opening. Preserve the donor's continuous
    # mandible, throat, nape and shoulder topology.
    shirt = smooth((-y - 105) / 73)
    Z += shirt * (13)
    Z += smooth((y + 111) / 68) * smooth((-Z + 42) / 98) * 10
    X *= 1 - 0.17 * shirt
    Z *= 1 - 0.26 * shirt
    Y -= shirt * (4)
    # The shoulder is hidden inside the separately draped garment. Keep
    # the neck within its opening and flare below the facing.
    r = np.hypot(X / 54, Z / 51)
    margin = smooth((-Y - 110) / 57)
    margin = np.maximum(margin, smooth((-Y - 37) / 89) * smooth((28 - Z) / 49))
    scale = 1 + margin * (np.minimum(1.25, 1 / np.maximum(r, 0.01)) - 1)
    X *= scale
    Z *= scale
    return np.column_stack([X, Y, Z])


def coords(o):
    return np.array([p.co[:] for p in o]) * [1000, 1000, 1000]


def relative(p):
    return np.column_stack([p[:, 0], p[:, 2] - eye[2], eye[1] - p[:, 1]])


def add(pos, faces, brush, keys=None, tex=None):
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
    # Register the two pupils, eye rims, central nose and lip seam to the
    # painted front study. Keep the native expression surface under the UVs.
    a = np.abs(x)
    orbit = np.exp(-(((a - eyeX) / 21) ** 4) - ((y + 2) / 13) ** 4)
    u = 257 + x * 2.10 + (x - np.sign(x)*eyeX)*.55*orbit + smooth((-y-10)/44)*6
    u += x * .53 * smooth((-y-19)/29) * (1-.48*smooth((-y-73)/29))
    h = np.interp(y, [-220,-130,-106,-78,-65,-51,-38,-19,0,24,62,115],
                     [772,692,636,546,506,483,452,420,361,293,213,92])
    h -= 5 * np.sign(x) * smooth((y+43)/30)
    # Project the skin progressively around the eyeball. Keep the vertical
    # coordinate monotone across both lids to avoid a second eyebrow.
    sockets = np.interp(y, [-42,-29,-17,-10,-5,-2,2,6,15,24,45],
                         [465,432,405,394,383,369,343,329,309,293,249])
    h += (sockets - 6*np.sign(x) - h) * np.exp(-((a-eyeX)/21)**4) * smooth((y+45)/16) * smooth((53-y)/19)
    # Keep the dark contour hugging the eyelids. No iris paint on the skin.
    inner = np.r_[469:476, 481, 487, 493, 497:500, 514:711]
    mirror = KDTree(len(v))
    for i, p in enumerate(v):
        mirror.insert(p, i)
    mirror.balance()
    inside = np.r_[inner, [mirror.find((-xx, yy, zz))[1] for xx, yy, zz in v[inner]]]
    stain = np.zeros(len(v))
    stain[inside] = 1
    stain = np.maximum(stain, smooth((-blink[:, 1] - 3) / 7) * 0.65)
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
        np.stack([u, h], axis=1)[ids],
    )
    # Fitted sclerae are separate physical surfaces behind the eyelids.
    ev = relative(coords(eyes.data.vertices))
    eyePos = sculpt(ev)
    iris = ev[:, 0:2].copy()
    iris[:, 0] -= np.sign(iris[:, 0]) * eyeX
    iris[:, 1] += 2.45
    add(
        eyePos,
        [list(f.vertices) for f in eyes.data.polygons],
        np.tile([0, 0, 1], (len(ev), 1)),
        tex=iris,
    )


def curls():
    # An uneven continuous volume with a high forehead, temples and low
    # nape. Contour detail comes from the three silhouette studies.
    rows, cols = 27, 64
    pts = []
    faces = []
    for j in range(rows + 1):
        t = j / rows
        for i in range(cols):
            a = 2 * pi * i / cols
            f = cos(a)
            bang = max(0, f)
            end = 2.06 - 0.78 * f - 0.26 * bang**2 + 0.056 * sin(a * 6 + 0.18)
            phi = 0.003 + t * end
            theta = a + 0.08 * sin(4 * phi + 2 * a)
            fly = (
                sin(8 * theta - 3 * phi) + 0.61 * cos(17 * theta + 7 * phi) + 0.42 * sin(26 * theta - 8 * phi)
            )
            wave = 1 + (0.048 * fly + 0.036 * cos(7 * phi + theta * 2)) * sin(phi)
            dx = sin(theta) * sin(phi)
            dz = cos(theta) * sin(phi)
            x = 99 * wave * dx
            z = 3 + (109 if dz > 0 else 112) * wave * dz
            y = 7 + 121 * cos(phi) + 5 * fly * sin(phi) ** 2 + 6 * sin(8 * phi) * cos(theta * 4)
            # Compress just above the ears, then turn under at the hairline.
            ear = exp(-(((z + 8) / 39) ** 2) - ((y + 18) / 36) ** 2)
            x *= 1 - 0.5 * ear
            tuck = t**10
            x *= 1 - 0.18 * tuck
            z *= 1 - 0.23 * tuck
            y -= tuck * 15
            pts.append([x, y, z])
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
        n, k = 12, 10
        for i in range(n + 1):
            t = i/n
            u = 1-t
            q = u**3*p[0]+3*u*u*t*p[1]+3*u*t*t*p[2]+t**3*p[3]
            d = u*u*(p[1]-p[0])+2*u*t*(p[2]-p[1])+t*t*(p[3]-p[2])
            d /= np.linalg.norm(d)
            v = np.cross(d, axis)
            v /= np.linalg.norm(v)
            w = np.cross(d, v)
            radius = r * (.64+.57*sin(pi*t)) * (1-.98*t**2)
            for j in range(k):
                a = j*2*pi/k
                offset = radius * (v*cos(a)+.83*w*sin(a))
                pts.append((q+offset)*[.88,.84,.96])
                tex.append([t,tone+.23*sin(2*a+1.5*t)+.12*cos(a*3-2*t)])
                if i:
                    m = (i-1)*k+j
                    l = (i-1)*k+(j+1)%k
                    faces.append([m,l,l+k,m+k])
        add(pts,faces,np.tile([0,0,3],(len(pts),1)),tex=tex)
    tuft([[-50,59,42],[-122,116,39],[-42,161,64],[18,130,61]],29,[0,0,1],.85)
    tuft([[12,108,43],[84,114,45],[79,153,4],[39,139,23]],28,[0,0,1],.68)
    tuft([[17,75,71],[19,136,103],[-67,115,118],[-26,60,104]],29,[0,0,1],.92)
    for side in [-1,1]:
        for z,dy,size in [(42,-4,28),(-2,24,32),(-47,-3,27)]:
            top = 65 + dy + 9 * side
            tuft([[side*50,top,z],[side*101,top-39,z+7],[side*119,top-9,z],[side*100,top+23,z]],size,[0,0,1],.78)
        tuft([[side*57,46,-48],[side*116,10,-59],[side*97,-36,-73],[side*78,-9,-88]],26,[0,0,1],.58)
        tuft([[side*41,6,-75],[side*72,-65,-53],[side*102,-61,-62],[side*90,-39,-50]],24,[0,0,1],.59)
        tuft([[side*32,49,-92],[side*101,5,-105],[side*17,-15,-122],[side*48,-44,-98]],21,[0,0,1],.73)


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

        attrs = dict(
            POSITION=store(axes(p.co for p in m.vertices)),
            NORMAL=store(axes(p.normal for p in m.vertices)),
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
    mod.ratio = 0.155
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


bpy.ops.wm.open_mainfile(filepath=str(HERE / "m_old.blend"))
body, eyes = [bpy.data.objects["m_old." + k] for k in ["body", "eyes"]]
ev = coords(eyes.data.vertices)
eye = ev[ev[:, 0] > 0].mean(0)
eyeX = eye[0]
points = []
polygons = []
masks = []
uvs = []
changes = {n: [] for n in ["JawOpen", "BlinkLeft", "BlinkRight", "BrowL", "BrowR", "Smile"]}
anatomy(body, eyes)
curls()
tendrils()
write("ansprand", geometry())
