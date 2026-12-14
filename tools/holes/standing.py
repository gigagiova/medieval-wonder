import numpy as np
import json


def outside(points, root):
    x, z = points[:, 0], points[:, 2]
    mask = np.ones(len(points), bool)
    for c in json.loads((root / "lots.json").read_text()):
        p = np.array(c)
        i = np.flatnonzero(
            (x >= p[:, 0].min())
            & (z >= p[:, 1].min())
            & (x <= p[:, 0].max())
            & (z <= p[:, 1].max())
        )
        if len(i):
            ax, az = c[-1]
            inside = np.zeros(len(i), bool)
            for bx, bz in c:
                if az != bz:
                    inside ^= ((az > z[i]) != (bz > z[i])) & (
                        x[i] < ax + (bx - ax) * (z[i] - az) / (bz - az)
                    )
                ax, az = bx, bz
            mask[i[inside]] = False
    return mask
