"""Rebuild skinned portrait and hand pieces from the original CC BY scans and CC0 hands."""

import json, base64
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[2] / "public/models"


def model(name, ix=0):
    doc = json.loads((ROOT / (name + ".json")).read_text())
    buf = base64.b64decode(doc["buffers"][0]["uri"].split(",")[1])

    def read(id):
        acc = doc["accessors"][id]
        v = doc["bufferViews"][acc["bufferView"]]
        d = {5126: "f", 5121: "B", 5123: "H", 5125: "I", 5120: "b", 5122: "h"}[acc["componentType"]]
        n = {"VEC2": 2, "VEC3": 3, "VEC4": 4, "SCALAR": 1, "MAT4": 16}[acc["type"]]
        item = np.dtype(d).itemsize
        a = np.ndarray(
            (acc["count"], n),
            d,
            buffer=buf,
            offset=v.get("byteOffset", 0) + acc.get("byteOffset", 0),
            strides=(v.get("byteStride", n * item), item),
        )
        return a / np.iinfo(d).max if acc.get("normalized") else a.copy()

    p = doc["meshes"][ix]["primitives"][0]
    bones = {}
    if "skins" in doc:
        s = doc["skins"][0]
        for node, inv in zip(s["joints"], read(s["inverseBindMatrices"])):
            bones[doc["nodes"][node]["name"].split(":")[-1]] = np.linalg.inv(inv.reshape(4, 4).T)[:3, 3]
    return {k: read(x) for k, x in p["attributes"].items()}, read(p["indices"]).reshape(-1, 3), bones


# Keep the scan UVs and tangential detail. Never transfer face colour onto
# different topology. Coordinates are metres relative to the cranial pivot.
def pack(label, pos, normal, uv, tri, images, delta, beard=None, normal_shift=None, join=None, pinch=None):
    data = bytearray()
    views = []
    acc = []

    def add(array, typ="f"):
        while len(data) % 4:
            data.append(0)
        arr = np.ascontiguousarray(array, dtype="<" + typ)
        views.append(dict(buffer=0, byteOffset=len(data), byteLength=arr.nbytes))
        data.extend(arr.tobytes())
        n = arr.shape[1] if arr.ndim > 1 else 1
        acc.append(
            dict(
                bufferView=len(views) - 1,
                componentType=5123 if typ == "H" else 5126,
                count=len(arr),
                type={1: "SCALAR", 2: "VEC2", 3: "VEC3"}[n],
                min=arr.reshape(-1, n).min(0).tolist(),
                max=arr.reshape(-1, n).max(0).tolist(),
            )
        )
        return len(acc) - 1

    attributes = dict(POSITION=add(pos), NORMAL=add(normal), TEXCOORD_0=add(uv))
    if beard is not None:
        attributes["_BEARD"] = add(beard)
        attributes["_NAPE"] = add(join)
    prim = dict(
        attributes=attributes, indices=add(tri.ravel(), "H"), material=0, targets=[dict(POSITION=add(delta))]
    )
    if normal_shift is not None:
        prim["targets"][0]["NORMAL"] = add(normal_shift)
    if pinch is not None:
        target = dict(POSITION=add(pinch[0]))
        if pinch[1] is not None:
            target["NORMAL"] = add(pinch[1])
        prim["targets"].append(target)
    pbr = dict(metallicFactor=0, roughnessFactor=0.88, baseColorTexture=dict(index=0))
    mat = dict(pbrMetallicRoughness=pbr)
    if len(images) > 1:
        mat["normalTexture"] = dict(index=1)
    gltf = dict(
        asset=dict(version="2.0"),
        scene=0,
        scenes=[dict(nodes=[0])],
        nodes=[dict(mesh=0, name=label)],
        meshes=[dict(primitives=[prim], weights=[0] * len(prim["targets"]))],
        materials=[mat],
        bufferViews=views,
        accessors=acc,
        buffers=[
            dict(
                byteLength=len(data),
                uri="data:application/octet-stream;base64," + base64.b64encode(data).decode(),
            )
        ],
        textures=[dict(source=i) for i in range(len(images))],
        images=[dict(uri="../" + i) for i in images],
    )
    out = ROOT / "people"
    out.mkdir(exist_ok=True)
    (out / (label + ".json")).write_text(json.dumps(gltf, separators=(",", ":")))
    print(label, len(tri), pos.min(0).round(3), pos.max(0).round(3))


def neckline(name, pos, normal, uv, tri, delta, beard):
    """Bridge the open lower scan boundary down to the tunic.

    Follow the actual edge loop, welded by position across texture charts.
    Preserve the mouth and eyes, which have their own interior loops.
    """
    unique, first, weld = np.unique(pos.round(6), axis=0, return_index=True, return_inverse=True)
    weld = weld.ravel()
    t = weld[tri]
    edges = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    _, index, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True, return_index=True)
    boundary = dict(edges[index[counts == 1]])
    start = min(boundary, key=lambda i: unique[i, 1])
    loop = [start]
    while boundary[loop[-1]] != start:
        loop.append(boundary.pop(loop[-1]))
    assert 20 < len(loop) < 44
    if name == "claudia":
        # Cutting the tied hair also leaves a small, separate opening at
        # the knot. Close that loop only, before fairing the nape.
        anchor = min(boundary, key=lambda i: unique[i, 2])
        knot = [anchor]
        while boundary[knot[-1]] != anchor:
            knot.append(boundary.pop(knot[-1]))
        assert len(knot) == 12 and unique[knot, 2].max() < -0.055
        rim = first[knot]
        tri = np.vstack([tri, np.column_stack([np.roll(rim, -1), rim, np.full(len(rim), len(pos))])])
        pos = np.vstack([pos, pos[rim].mean(0)])
        first = np.append(first, len(pos) - 1)
        weld = np.append(weld, len(unique))
        unique = np.vstack([unique, pos[-1]])
        uv = np.vstack([uv, uv[rim].mean(0)])
        normal = np.vstack([normal, [0, 0, -1]])
        beard = np.append(beard, 0.0)
        delta = np.vstack([delta, [0, 0, 0]])
    k = len(loop)
    ring = unique[loop].copy()
    # Register the scan on the MakeHuman hm08 neck. The eight contiguous
    # loops run from below the mandible to the clavicles (CC0, see credits).
    female = name in ("sophia", "claudia")
    neck = np.array(json.loads(Path(__file__).with_name("hm08-neck.json").read_text())) * 0.001
    x, y, z = neck.transpose(2, 0, 1).copy()
    # Align the skull base and C7. Tilt the nape forward and bury the
    # shoulder fan inside the shirt. Keep the donor's transverse contours.
    neck[:, :, 0] = x * (0.88 if female else 1.01)
    neck[:, :, 1] = y + (0.181 if female else 0.171) - 0.014 * np.clip((0.085 - z) / 0.096, 0, 1)
    neck[:, :, 2] = (z - 0.033) * (0.91 if female else 1.04) - 0.013
    neck[4:, :, 1] -= np.linspace(0, 0.018, 4)[:, None]
    neck[4:, :, 2] += np.linspace(0, 0.009, 4)[:, None]

    # Match by azimuth, not vertex count. Scan boundaries contain folds
    # from cropped hair, which can double back. Regularise their ordering
    # before stitching the two open loops.
    def theta(points):
        return np.arctan2(points[:, 0], points[:, 2] + 0.013)

    tau = 2 * np.pi
    polar = theta(ring)
    assert np.sin(np.roll(polar, -1) - polar).sum() > 0
    steps = np.angle(np.exp(1j * (np.roll(polar, -1) - polar)))
    for _ in range(2):
        steps = (np.roll(steps, 1) + 2 * steps + np.roll(steps, -1)) / 4
    steps = np.maximum(steps, 0.38 * tau / k)
    angle = np.r_[0, steps.cumsum()[:-1]] * tau / steps.sum()
    angle += np.angle(np.exp(1j * (polar - angle)).sum())
    donor = theta(neck[0])
    assert np.all(np.diff(np.unwrap(donor)) > 0)
    seam = np.column_stack([np.interp(angle, donor, c, period=tau) for c in neck[0].T])
    seam[:, 1] += 0.010
    seam[:, 2] += 0.007 * np.cos(angle)
    seam[:, 0] += 0.003 * np.sin(angle)
    pos = pos.copy()
    normal = normal.copy()
    join = np.zeros(len(pos))
    for i, idx in enumerate(loop):
        pos[weld == idx] = seam[i]
        join[weld == idx] = 0.5
        delta[weld == idx] = 0
        beard[weld == idx] = 0

    # Keep a single spatial vertex across UV charts.
    from scipy.sparse import coo_matrix

    pos = pos[first][weld]

    # Zip the nonuniform boundary to the first anatomical loop. Each
    # step consumes one edge of the original scan or one of the donor.
    m = len(donor)
    start = np.argmin(np.abs(np.angle(np.exp(1j * (donor - angle[0])))))
    previous = first[loop]

    def a(i):
        return previous[i % k]

    def b(j):
        return len(pos) + (start + j) % m

    faces = []
    i = j = 0
    while i < k or j < m:
        if j == m or (
            i < k
            and np.linalg.norm(pos[a(i + 1)] - neck[0, (start + j) % m])
            < np.linalg.norm(pos[a(i)] - neck[0, (start + j + 1) % m])
        ):
            faces.append([a(i + 1), a(i), b(j)])
            i += 1
        else:
            faces.append([a(i), b(j), b(j + 1)])
            j += 1
    for row in range(len(neck) - 1):
        lo = len(pos) + row * m
        for i in range(m):
            left, right = lo + i, lo + (i + 1) % m
            faces.extend([[right, left, left + m], [right, left + m, right + m]])
    tri = np.vstack([tri, faces])
    patch = neck.reshape(-1, 3)
    pos = np.vstack([pos, patch])
    join = np.r_[join, np.repeat(np.linspace(0.6, 1, len(neck)), m)]
    delta = np.vstack([delta, np.zeros_like(patch)])
    beard = np.r_[beard, np.zeros(len(patch))]
    # Planar detail coordinates. The neck uses its own skin pigment.
    uv = np.vstack([uv, patch[:, :2] * 3 + 0.5])
    # Area weighted normals across both sides of the graft. The original
    # scan normals below the ears included folds of modern shirt fabric.
    ids = np.r_[weld, np.arange(len(patch)) + len(unique)]
    # Fair both sides of the seam together. The cropped hair and shirt
    # can fold back inside the donor neck. Restrict diffusion to the
    # undercut below the ears, with fixed landmarks at the jaw and chest.
    faces = ids[tri]
    edges = np.vstack([faces[:, [i, (i + 1) % 3]] for i in range(3)])
    controls = np.vstack([pos[first], patch])
    graph = coo_matrix((np.ones(len(edges)), edges.T), shape=(len(controls),) * 2).tocsr()
    graph = graph + graph.T
    graph.data.fill(1)
    graph = graph.multiply(1 / graph.sum(axis=1).A).tocsr()
    x, y, z = controls.T
    amt = np.clip((0.012 - y) / 0.036, 0, 1) * np.clip((0.073 - z) / 0.034, 0, 1)
    amt *= np.clip((0.113 + y) / 0.044, 0, 1)
    amt[loop] = 1
    amt[len(unique) :] = np.repeat([0.82, 0.46, 0.14, 0, 0, 0, 0, 0], m)
    if name == "claudia":
        # Gather the ponytail against the skull above the source cut.
        back = np.clip((0.045 - y) / 0.061, 0, 1) * np.clip((-0.038 - z) / 0.032, 0, 1)
        controls[:, 2] = np.maximum(z, -0.101 + 0.038 * np.clip((0.042 - y) / 0.064, 0, 1))
        amt[: len(unique)] = np.maximum(amt[: len(unique)], back[: len(unique)])
    mask = amt[:, None]
    for _ in range(13):
        controls += 0.57 * mask * (graph @ controls - controls)
    pos = controls[ids]
    # Diffuse the join over the first few connected rows of the scan.
    smooth = join[first]
    smooth = np.r_[smooth, join[len(weld) :]]
    for _ in range(5):
        smooth = np.maximum(smooth, 0.88 * (graph @ smooth))
    join = smooth[ids]
    normals = np.zeros((len(unique) + len(patch), 3))
    u, v, w = pos[tri].transpose(1, 0, 2)
    area = np.cross(v - u, w - u)
    for column in tri.T:
        np.add.at(normals, ids[column], area)
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-12)
    blend = np.clip(amt[weld] * 3 + join[: len(weld)] * 6, 0, 1)[:, None]
    normal += blend * (normals[weld] - normal)
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-12)
    # The graft must face outwards all the way around, including behind
    # the hair. Folded faces otherwise disappear with backface culling.
    seam = (join[tri].max(1) >= 0.5) & (join[tri].min(1) < 0.61)
    outward = area[:, 0] * u[:, 0] + area[:, 2] * (u[:, 2] + 0.013)
    assert (outward[seam] > 0).all(), name
    normal = np.vstack([normal, normals[len(unique) :]])
    return pos, normal, uv, tri, delta, beard, join


def head(name, x, z, s, yaw, chin):
    a, t, _ = model("npc/" + name)
    v = a["POSITION"].copy()
    v -= [x, v[:, 1].max(), z]
    r = Rotation.from_euler("y", yaw, degrees=True).as_matrix()
    v = (v @ r.T) * s
    # Terminate on the neck and inside the gorget, clear of the scan's clothes.
    # The tied hair extends behind the neck. Cut below its knot so the
    # slice has one convex rim instead of doubled rows inside the nape.
    depth = v[:, 1].copy()
    if name == "claudia":
        depth -= 0.85 * np.maximum(0, -v[:, 2] - 0.041)
    t = t[(depth[t].min(1) > -chin) & (np.abs(v[t, 0]).max(1) < 0.116)]
    ix, rev = np.unique(t.flatten(), return_inverse=True)
    v = v[ix]
    n = a["NORMAL"][ix] @ r.T
    X, Y, Z = v.T
    jaw = np.clip((-Y - 0.158) / 0.058, 0, 1) * np.clip((Z - 0.005) / 0.055, 0, 1)
    beard = (
        np.clip((-Y - 0.144) / 0.033, 0, 1)
        * np.clip((Y + 0.25) / 0.04, 0, 1)
        * np.clip((Z - 0.005) / 0.04, 0, 1)
    )
    beard *= np.clip((np.abs(X) + np.abs(Y + 0.184) - 0.023) / 0.018, 0, 1)
    shift = np.array([X * 0, -0.0048 * jaw, -0.002 * jaw]).T
    v[:, 1] += 0.182
    v, n, uv, tri, shift, beard, join = neckline(
        name, v, n, a["TEXCOORD_0"][ix], rev.reshape(-1, 3), shift, beard
    )
    pack(
        name,
        v,
        n,
        uv,
        tri,
        ["npc/" + name + "_" + str(i) + ".webp" for i in range(2)],
        shift,
        beard,
        join=join,
    )


def hand_normals(pos, t):
    _, ix = np.unique(pos.round(7), axis=0, return_inverse=True)
    ix = ix.ravel()
    x, y, z = pos[t].transpose(1, 0, 2)
    acc = np.zeros_like(pos)
    for k in t.T:
        np.add.at(acc, ix[k], np.cross(y - x, z - x))
    n = acc[ix]
    return n / np.maximum(np.linalg.norm(n, axis=1)[:, None], 1e-12)


def fit_wrist(v, bent):
    """Restore the forearm cut on the scan. Local +Y runs towards the elbow."""
    # Blend through the heel of the open palm. Use this same displacement
    # on the closed pose so curled fingertips never inherit a wrist offset.
    x, y, z = v.T * 940  # millimetres at the exported scale
    t = np.clip((y + 37) / 43, 0, 1)
    t = t * t * (3 - 2 * t)
    u = np.clip(y / 45, 0, 1)
    centre = 3.5 * np.clip(y / 18, 0, 1)
    # The source narrows in both axes and drifts towards the thumb
    # before the cut. Retain the elliptical section into the cuff.
    dx = (x + 1.3) * (1.43 + 0.26 * u + 0.10 * u**2)
    dz = (z - centre) * (1.37 + 0.77 * u + 0.23 * u**2) + 1.3 * u
    for pose in (v, bent):
        pose[:, 0] += t * (dx - 1.3 - x) / 940
        pose[:, 2] += t * (dz - z) / 940


def smooth_hand(v, bent, uv, faces):
    # One Loop subdivision step. Keep UV seams split, but use shared spatial
    # neighbours for both poses so a knuckle cannot tear along an atlas seam.
    _, unique, ids = np.unique(v.round(6), axis=0, return_index=True, return_inverse=True)
    ids = ids.ravel()
    pts = np.column_stack([v[unique], bent[unique]])
    edges = {}
    adj = [set() for _ in pts]

    def key(i, j):
        return (min(i, j), max(i, j))

    for a, b, c in ids[faces]:
        for i, j, k in ((a, b, c), (b, c, a), (c, a, b)):
            edges.setdefault(key(i, j), []).append(k)
            adj[i].add(j)
            adj[j].add(i)
    sm = pts.copy()
    for i, near in enumerate(adj):
        if len(near) < 3 or any(len(edges[key(i, x)]) != 2 for x in near):
            continue
        beta = 0.1875 if len(near) == 3 else 0.375 / len(near)
        sm[i] += beta * (pts[list(near)] - pts[i]).sum(0)
    vertices = list(sm[ids])
    tex = list(uv)
    cache = {}
    out = []

    def split(a, b):
        if key(a, b) in cache:
            return cache[key(a, b)]
        i, j = ids[a], ids[b]
        opp = edges[key(i, j)]
        p = (pts[i] + pts[j]) * 0.5
        if len(opp) == 2:
            p = 0.75 * p + 0.125 * pts[opp].sum(0)
        cache[key(a, b)] = len(vertices)
        vertices.append(p)
        tex.append(0.5 * (uv[a] + uv[b]))
        return len(vertices) - 1

    for a, b, c in faces:
        l, r, m = split(a, b), split(b, c), split(c, a)
        out.extend(((a, l, m), (l, b, r), (m, r, c), (l, r, m)))
    v, bent = np.split(np.asarray(vertices), 2, axis=1)
    t = np.asarray(out)

    n = hand_normals(v, t)
    return v, bent, np.asarray(tex), t, n, hand_normals(bent, t) - n


def hand():
    a, t, b = model("npc2/m_young", 12)
    origin = b["LeftHand"]
    down = b["LeftHandMiddle1"] - origin
    down /= np.linalg.norm(down)
    out = np.cross(b["LeftHandIndex1"] - b["LeftHandPinky1"], down)
    out /= np.linalg.norm(out)
    basis = np.array([out, -down, np.cross(down, out)]).T
    v = (a["POSITION"] - origin) @ basis
    keep = (np.linalg.norm(v, axis=1) < 0.215) & (v[:, 1] < 0.066)
    t = t[keep[t].all(1)]
    ix, rev = np.unique(t.ravel(), return_inverse=True)
    v = v[ix]

    # Rotate each finger along its own joint chain using the scan's weights.
    def pose(fingers, thumb):
        bent = np.zeros_like(v)
        trans = {}
        for i, name in enumerate(b):
            if not name.startswith("LeftHand") or name == "LeftHand":
                continue
            if name.endswith("1"):
                mat = np.eye(3)
                off = np.zeros(3)
            p = (b[name] - origin) @ basis
            angle = int(name[-1]) - 1
            if "Thumb" in name:
                euler = thumb[angle]
            else:
                # Fan from the first knuckle before bending the individual joints.
                shift_mm, fan, *flex = fingers[name[8:-1]]
                if not angle:
                    off[2] = shift_mm * 0.001
                    off[1] = -0.24 * off[2]
                euler = [0, fan if not angle else 0, flex[angle]]
            rot = Rotation.from_euler("xyz", euler, degrees=True).as_matrix()
            off = off + mat @ (p - rot @ p)
            mat = mat @ rot
            trans[i] = (mat, off)
        for i in range(4):
            ids = a["JOINTS_0"][ix, i]
            for k in np.unique(ids):
                mask = ids == k
                mat, off = trans.get(k, (np.eye(3), np.zeros(3)))
                bent[mask] += (v[mask] @ mat.T + off) * a["WEIGHTS_0"][ix[mask], i, None]
        # Bring the fingertips together.
        bent[:, 2] *= 1 - 0.035 * np.clip((-bent[:, 1] - 0.046) / 0.047, 0, 1)
        return bent

    # Full curl around a 20 mm handle (see src/people/grip.ts).
    bent = pose({
        "Index": (-3, -9, -35, -59, -33),
        "Middle": (3.5, 13, -44, -68, -36),
        "Ring": (8, 19, -43, -61, -33),
        "Pinky": (11, 24, -27, -52, -35),
    }, ([18, -14, -7], [17, -10, -12], [18, 0, 7]))
    # Precision grip. Flex at the base, leaving the last two joints
    # nearly straight. Thumb and index oppose on a plane at +0.34 rad
    # around X, through (-63, -94.7, 17) mm in the exported model.
    pinch = pose({
        "Index": (-3, -9, -47, -18, -8),
        "Middle": (3.5, 13, -48, -19, -10),
        "Ring": (8, 19, -44, -26, -16),
        "Pinky": (11, 24, -28, -30, -19),
    }, ([18, -14, -5], [17, -10, -12], [18, 0, 7]))
    v[:, 2] *= 1 - 0.15 * np.clip((-v[:, 1] - 0.064) / 0.075, 0, 1)
    fit_wrist(v.copy(), pinch)
    fit_wrist(v, bent)
    pack(
        "hand_far",
        v * 0.94,
        hand_normals(v, rev.reshape(-1, 3)),
        a["TEXCOORD_0"][ix],
        rev.reshape(-1, 3),
        ["npc2/m_young_7.webp"],
        (bent - v) * 0.94,
        pinch=((pinch - v) * 0.94, None),
    )
    _, pinch, _, _, _, dp = smooth_hand(v, pinch, a["TEXCOORD_0"][ix], rev.reshape(-1, 3))
    v, bent, uv, tri, n, dn = smooth_hand(v, bent, a["TEXCOORD_0"][ix], rev.reshape(-1, 3))
    pack("hand", v * 0.94, n, uv, tri, ["npc2/m_young_7.webp"], (bent - v) * 0.94,
         normal_shift=dn, pinch=((pinch - v) * 0.94, dp))


if __name__ == "__main__":
    head("nathan", 0.003, 0.008, 0.92, 0, 0.242)
    head("manuel", -0.081, 0.016, 0.91, 0, 0.259)
    head("eric", -0.012, 0.02, 0.94, 0, 0.236)
    head("claudia", 0, 0.024, 0.94, 0, 0.244)
    head("sophia", -0.035, -0.045, 0.92, 0, 0.232)
    hand()
