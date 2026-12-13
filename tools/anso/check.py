"""Check the delivered facial profiles and grooms, including UV seams in all six facial poses."""

from pathlib import Path
import json, base64
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


def check(path):
    doc = json.loads(path.read_text())
    buf = base64.b64decode(doc["buffers"][0]["uri"].split(",")[1])

    def read(i, dtype):
        v = doc["bufferViews"][i]
        return np.frombuffer(
            buf, dtype, v["byteLength"] // np.dtype(dtype).itemsize, v.get("byteOffset", 0)
        )

    def attr(i):
        a = doc["accessors"][i]
        if "sparse" in a:
            data = np.zeros((a["count"], 3), "f")
            s = a["sparse"]
            data[read(s["indices"]["bufferView"], "<u2")] = read(
                s["values"]["bufferView"], "<f4"
            ).reshape(-1, 3)
            return data
        return read(a["bufferView"], "<u2" if a["componentType"] == 5123 else "<f4").reshape(
            a["count"], -1
        )

    prim = doc["meshes"][0]["primitives"][0]
    attrs = prim["attributes"]
    tag = attr(attrs["_BRUSH"])[:, 2]
    # Centreline vertices in the shared near-head topology, before the
    # groom is appended. Values are regression limits for these sculpts
    # in millimetres, measured before the per-resident shader adjustments.
    if path.stem != "ansprand":
        landmarks = [297, 317, 455, 496, 733]
        face = attr(attrs["POSITION"])[landmarks] * 1000
        jaw = attr(prim["targets"][0]["POSITION"])[landmarks] * 1000
        rest = face - 0.075 * jaw
        assert (tag[landmarks] == 0).all() and np.max(abs(rest[:, 0])) < 1, (path, "profile indices")
        tip, base, upper, lower, chin = rest
        assert 10 < tip[2] - upper[2] < 23, (path, "nose projection")
        assert base[1] - upper[1] > 8, (path, "compressed philtrum")
        assert upper[1] > lower[1] > chin[1] and lower[1] - chin[1] > 13, (path, "short jaw")
        assert -3 < lower[2] - chin[2] < 6, (path, "chin projection")
        opened = face + 0.2 * jaw
        travel = rest[:, 1] - opened[:, 1]
        assert abs(travel[2]) < 1 and 5 < travel[4] < travel[3] < 11, (path, "jaw motion")
    hair = tag >= 3
    tri = attr(prim["indices"]).reshape(-1, 3)
    tri = tri[hair[tri[:, 0]]]
    assert (tag[tri] == tag[tri[:, 0:1]]).all()
    points = attr(attrs["POSITION"])[hair]
    uniq, first, inv = np.unique(points, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    # Collapse only chart splits. Lighting and animation must agree exactly.
    for ref in [attrs, *prim["targets"]]:
        for name in ("POSITION", "NORMAL"):
            values = attr(ref[name])[hair]
            assert np.array_equal(values, values[first][inv]), (path, ref, name)
    ix = np.zeros(len(tag), int)
    ix[hair] = inv
    faces = ix[tri]
    edges = np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    graph = coo_matrix((np.ones(len(edges)), edges.T), shape=(len(uniq),) * 2)
    _, labels = connected_components(graph, directed=False)
    material = tag[hair][first]
    counts = {i: len(set(labels[material == i])) for i in range(3, 7)}
    print(path.stem, counts, len(points) - len(first), "chart splits")
    assert (
        counts[3] == 1
        and counts[4] == 2
        and counts[5] == counts[6] == int(path.stem.startswith(("m_", "ansprand")))
    )
    if path.stem != "ansprand":
        # Check the swept hair on each side independently. A lock above
        # the ear must not substitute for a root in front or behind it.
        x, y, z = (uniq[material == 3] * 1000 - [0, 1627, 0]).T
        if path.stem == "monk":
            # Overlapping guide curls must leave the shaved crown clear.
            crown = y > 80
            assert np.hypot(x[crown], z[crown]).min() > 40, (path, "lock across tonsure")
        back, rim = (-12, -2) if path.stem.startswith("w_") else (-23, -9)
        for side in (-1, 1):
            temple = (side * x > 64) & (-26 < y) & (y < -12) & (32 < z) & (z < 44)
            behind = (side * x > 63) & (-43 < y) & (y < -20) & (back < z) & (z < rim)
            assert temple.any() and behind.any(), (path, side, "hairline displaced from ear")
        # On the outer locks behind the pinna the contact channel should
        # be clear. A false root here produces a skin-coloured patch.
        x, y, z = (attr(attrs["POSITION"]) * 1000 - [0, 1627, 0]).T
        locks = (tag == 3) & (abs(x) > 87) & (-40 < y) & (y < 6) & (-40 < z) & (z < -9)
        with Image.open(path.with_suffix(".webp")) as texture:
            u, v = (attr(attrs["TEXCOORD_0"])[locks] * texture.size).astype(int).T
            assert len(u) and np.min(np.asarray(texture)[v, u, 2]) > 200, (path, "false hair root")
    if path.stem.startswith("m_"):
        # Compare physical regions, independent of UV duplication. The
        # origin is midway between the eyes, units here are millimetres.
        x, y, z = (uniq[material == 6] * 1000 - [0, 1627, 0]).T
        assert np.any((y < -110) & (z > 56) & (z < 88)), (path, "bare underside")
        assert np.any((y > -88) & (abs(x) < 9) & (z > 105)), (path, "missing centre tuft")
        for side in (-1, 1):
            assert np.any((side * x > 52) & (y > -44) & (z > 55)), (path, side, "bare cheek")
            assert np.any((side * x > 55) & (y > -22)), (path, side, "missing sideburn")
        skin = attr(attrs["TEXCOORD_0"])[tag == 0, 1]
        assert (skin < -2).any() and ((skin < 0) & (skin >= -1)).any(), (path, "contact masks")
    _, n = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    assert (n == 2).all(), (path, np.unique(n, return_counts=True))


if __name__ == "__main__":
    for path in sorted((Path(__file__).resolve().parents[2] / "public/models/anso").glob("*.json")):
        check(path)
