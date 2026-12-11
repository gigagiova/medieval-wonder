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
def pack(label, pos, normal, uv, tri, images, delta, beard=None, normal_shift=None):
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
                byteLength=len(data), uri="data:application/octet-stream;base64," + base64.b64encode(data).decode()
            )
        ],
        textures=[dict(source=i) for i in range(len(images))],
        images=[dict(uri="../" + i) for i in images],
    )
    out = ROOT / "people"
    out.mkdir(exist_ok=True)
    (out / (label + ".json")).write_text(json.dumps(gltf, separators=(",", ":")))
    print(label, len(tri), pos.min(0).round(3), pos.max(0).round(3))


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
        np.clip((-Y - 0.144) / 0.033, 0, 1) * np.clip((Y + 0.25) / 0.04, 0, 1) * np.clip((Z - 0.005) / 0.04, 0, 1)
    )
    beard *= np.clip((np.abs(X) + np.abs(Y + 0.184) - 0.023) / 0.018, 0, 1)
    shift = np.array([X * 0, -0.0048 * jaw, -0.002 * jaw]).T
    v[:, 1] += 0.182
    pack(
        name,
        v,
        n,
        a["TEXCOORD_0"][ix],
        rev.reshape(-1, 3),
        ["npc/" + name + "_" + str(i) + ".webp" for i in range(2)],
        shift,
        beard,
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
