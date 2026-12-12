"""Rebuild rigid portrait and hand pieces from the original CC BY scans and CC0 hands."""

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
def pack(label, pos, normal, uv, tri, images, delta, beard=None, normal_shift=None, join=None):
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
    pbr = dict(metallicFactor=0, roughnessFactor=0.88, baseColorTexture=dict(index=0))
    mat = dict(pbrMetallicRoughness=pbr)
    if len(images) > 1:
        mat["normalTexture"] = dict(index=1)
    gltf = dict(
        asset=dict(version="2.0"),
        scene=0,
        scenes=[dict(nodes=[0])],
        nodes=[dict(mesh=0, name=label)],
        meshes=[dict(primitives=[prim], weights=[0])],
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


def neckline(pos, normal, uv, tri, delta, beard):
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
    k = len(loop)
    ring = unique[loop].copy()
    # The first row sits behind the chin. Parameterise the collar by
    # cumulative boundary length to distribute the skin without a twist.
    centre = np.array([0, -0.054, -0.016])
    lengths = np.linalg.norm(np.roll(ring, -1, axis=0) - ring, axis=1)
    phase = (lengths.cumsum() - lengths) * (2 * np.pi / lengths.sum())
    direction = np.sign(np.cross(ring - centre, np.roll(ring, -1, axis=0) - centre)[:, 1].sum())
    angle = phase * direction
    angle += np.angle(np.sum((ring[:, 2] - centre[2] + 1j * ring[:, 0]) * np.exp(-1j * angle)))
    radial = np.stack([np.sin(angle), np.zeros(k), np.cos(angle)], axis=1)
    base = radial * [0.054, 0, 0.051] + [0, -0.133, -0.014]
    # Fair the boundary alone, leaving the eyes, mouth and nose unchanged.
    for _ in range(3):
        ring = (np.roll(ring, 1, axis=0) + np.roll(ring, -1, axis=0) + 2 * ring) / 4
    # At the neck opening the lower scan may include long hair or
    # shirt fabric. Fit the boundary inside the collar, preserving jaw
    # depth in front. Fade the fit into the original surface above it.
    ring = ring * 0.24 + 0.76 * (radial * 0.045 + centre)
    pos = pos.copy()
    normal = normal.copy()
    join = np.zeros(len(pos))
    for i, idx in enumerate(loop):
        pos[weld == idx] = ring[i]
        normal[weld == idx] = radial[i]
        join[weld == idx] = 0.5
    centreline = pos[:, 2] + 0.016
    distance = np.hypot(pos[:, 0], centreline)
    shoulder = np.clip((-pos[:, 1] - 0.001) / 0.041, 0, 1)
    shoulder *= np.clip((0.070 - pos[:, 2]) / 0.034, 0, 1)
    scale = 1.0 - shoulder * shoulder * (3 - 2 * shoulder) * np.maximum(
        0, 1 - 0.049 / np.maximum(0.049, distance)
    )
    pos[:, 0] *= scale
    pos[:, 2] = centreline * scale - 0.016
    # The tied hairstyle in one full-length source extends down the
    # original back. Contain its cropped end at the nape of the new rig.
    gather = np.clip((0.031 - pos[:, 1]) / 0.056, 0, 1)
    end = -0.095 + 0.037 * gather
    pos[:, 2] = np.maximum(pos[:, 2], end)

    previous = first[loop]
    for step in range(1, 6):
        f = step / 5
        row = (1 - f) * ring + f * base
        current = len(pos) + np.arange(k)
        face = np.stack([np.roll(previous, -1), previous, current], axis=1)
        other = np.stack([np.roll(previous, -1), current, np.roll(current, -1)], axis=1)
        tri = np.vstack([tri, face, other])
        pos = np.vstack([pos, row])
        normal = np.vstack([normal, radial])
        uv = np.vstack([uv, uv[first[loop]]])
        delta = np.vstack([delta, np.zeros((k, 3))])
        beard = np.append(beard, np.zeros(k))
        join = np.append(join, np.full(k, 0.5 + f * 0.5))
        previous = current
    return pos, normal, uv, tri, delta, beard, join


def head(name, x, z, s, yaw, chin):
    a, t, _ = model("npc/" + name)
    v = a["POSITION"].copy()
    v -= [x, v[:, 1].max(), z]
    r = Rotation.from_euler("y", yaw, degrees=True).as_matrix()
    v = (v @ r.T) * s
    # Terminate on the neck and inside the gorget, clear of the scan's clothes.
    t = t[(v[t, 1].min(1) > -chin) & (np.abs(v[t, 0]).max(1) < 0.116)]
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
    v, n, uv, tri, shift, beard, join = neckline(v, n, a["TEXCOORD_0"][ix], rev.reshape(-1, 3), shift, beard)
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

    def normals(pos):
        _, ix = np.unique(pos.round(7), axis=0, return_inverse=True)
        ix = ix.ravel()
        x, y, z = pos[t].transpose(1, 0, 2)
        acc = np.zeros_like(pos)
        for k in t.T:
            np.add.at(acc, ix[k], np.cross(y - x, z - x))
        n = acc[ix]
        return n / np.maximum(np.linalg.norm(n, axis=1)[:, None], 1e-12)

    n = normals(v)
    return v, bent, np.asarray(tex), t, n, normals(bent) - n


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
    # Bake a second pose via hierarchical local knuckle rotations. The
    # original four weights only ever participate in this offline operation.
    bent = np.zeros_like(v)
    mat = np.eye(3)
    off = np.zeros(3)
    trans = {}
    for i, name in enumerate(b):
        if not name.startswith("LeftHand") or name == "LeftHand":
            continue
        if name.endswith("1"):
            mat = np.eye(3)
            off = np.zeros(3)
        p = (b[name] - origin) @ basis
        angle = int(name[-1]) - 1
        # Each digit converges towards the centre of the palm.
        if not angle:
            off[2] = dict(Index=-0.008, Middle=-0.001, Pinky=0.010, Ring=0.005, Thumb=0)[name[8:-1]]
        euler = ([0, 0, -52], [0, 0, -74], [0, 0, -41])[angle]
        if "Thumb" in name:
            euler = ([20, -22, -7], [28, -8, 15], [22, 0, 8])[angle]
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
    # Bring the fingertips together, retaining space for the handle.
    bent[:, 2] *= 1 - 0.035 * np.clip((-bent[:, 1] - 0.046) / 0.047, 0, 1)
    v[:, 2] *= 1 - 0.15 * np.clip((-v[:, 1] - 0.064) / 0.075, 0, 1)
    pack(
        "hand_far",
        v * 0.94,
        a["NORMAL"][ix] @ basis,
        a["TEXCOORD_0"][ix],
        rev.reshape(-1, 3),
        ["npc2/m_young_7.webp"],
        (bent - v) * 0.94,
    )
    v, bent, uv, tri, n, dn = smooth_hand(v, bent, a["TEXCOORD_0"][ix], rev.reshape(-1, 3))
    pack("hand", v * 0.94, n, uv, tri, ["npc2/m_young_7.webp"], (bent - v) * 0.94, normal_shift=dn)


if __name__ == "__main__":
    head("nathan", 0.003, 0.008, 0.92, 0, 0.242)
    head("manuel", -0.081, 0.016, 0.91, 0, 0.259)
    head("eric", -0.012, 0.02, 0.94, 0, 0.236)
    head("claudia", 0, 0.024, 0.94, 0, 0.244)
    head("sophia", -0.035, -0.045, 0.92, 0, 0.232)
    hand()
