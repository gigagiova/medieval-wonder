"""Turn temporary lofts into one continuous volume per moving hair region."""

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
from vtkmodules.util.numpy_support import numpy_to_vtk, vtk_to_numpy
from vtkmodules.vtkCommonDataModel import vtkImageData
from vtk import (
    vtkFlyingEdges3D,
    vtkQuadricDecimation,
    vtkPolyDataNormals,
    vtkCleanPolyData,
    vtkPolyDataConnectivityFilter,
)
from PIL import Image
import xatlas


def volume(pieces, stride, radius, budget):
    bound = np.vstack([p[0] for p in pieces])
    lo = bound.min(0) - 10
    dims = np.ceil((bound.max(0) + 10 - lo) / stride).astype(int)
    solid = np.zeros(dims[::-1], np.uint8)
    # Scan-convert each closed guide independently so intersecting pieces
    # add material instead of cutting holes under the overlapping surfaces.
    for points, faces, *_ in pieces:
        low = np.maximum(0, np.floor((points.min(0) - lo) / stride).astype(int) - 1)
        high = np.minimum(dims - 1, np.ceil((points.max(0) - lo) / stride).astype(int) + 1)
        view = solid[tuple(slice(a, b + 1) for a, b in zip(low[::-1], high[::-1]))]
        crossings = np.zeros_like(view)
        xyz = (points - lo) / stride - low
        for q in faces:
            for ids in ((q[0], q[1], q[2]), (q[0], q[2], q[3])):
                a, b, c = xyz[list(ids)]
                ab = b - a
                ac = c - a
                det = ab[0] * ac[1] - ab[1] * ac[0]
                if abs(det) < 1.0e-10:
                    continue
                x0, y0 = np.ceil(np.minimum(a, np.minimum(b, c))[:2]).astype(int)
                x1, y1 = np.ceil(np.maximum(a, np.maximum(b, c))[:2]).astype(int)
                if x0 >= x1 or y0 >= y1:
                    continue
                dx = np.arange(x0, x1) - a[0]
                dy = np.arange(y0, y1)[:, None] - a[1]
                u = (dx * ac[1] - dy * ac[0]) / det
                v = (dy * ab[0] - dx * ab[1]) / det
                y, x = np.where((u >= 0) & (v >= 0) & (u + v < 1))
                z = np.ceil(a[2] + u[y, x] * ab[2] + v[y, x] * ac[2]).astype(int)
                crossings[z, y + y0, x + x0] ^= 1
        view |= np.cumsum(crossings, axis=0, dtype=np.uint8) & 1
    # Blend over a few millimetres before extracting a single isosurface.
    field = ndimage.gaussian_filter(solid.astype("f"), radius / stride)
    grid = vtkImageData()
    grid.SetDimensions(*dims)
    grid.SetSpacing(stride, stride, stride)
    grid.SetOrigin(*lo)
    grid.GetPointData().SetScalars(numpy_to_vtk(field.ravel(), deep=True))
    # At a narrow curl a quadric collapse can pinch two edges together.
    # Move the contour a fraction of one voxel before accepting that mesh.
    for level in (0.415, 0.394, 0.431, 0.379, 0.448, 0.36, 0.344):
        verts, faces = contour(grid, level, budget)
        # The export moves the head to eye height and rounds to float32
        # metres. Two distinct points on a tight curl can coincide there.
        exported = ((verts + [0, 1627, 0]) * 0.001).astype("f")
        if len(np.unique(exported, axis=0)) != len(verts):
            continue
        edges = np.vstack((faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]))
        _, count = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
        if (count == 2).all():
            return verts, faces
    raise ValueError("Hair surface has open or pinched edges")


def contour(grid, level, budget):
    iso = vtkFlyingEdges3D()
    iso.SetInputData(grid)
    iso.SetValue(0, level)
    iso.ComputeNormalsOff()
    connected = vtkPolyDataConnectivityFilter()
    connected.SetInputConnection(iso.GetOutputPort())
    connected.SetExtractionModeToLargestRegion()
    dec = vtkQuadricDecimation()
    dec.SetInputConnection(connected.GetOutputPort())
    connected.Update()
    dec.SetTargetReduction(max(0.0, 1 - budget / max(connected.GetOutput().GetNumberOfCells(), 1)))
    clean = vtkCleanPolyData()
    clean.SetInputConnection(dec.GetOutputPort())
    clean.ConvertPolysToLinesOff()
    normals = vtkPolyDataNormals()
    normals.SetInputConnection(clean.GetOutputPort())
    normals.SplittingOff()
    normals.AutoOrientNormalsOn()
    normals.Update()
    surface = normals.GetOutput()
    verts = vtk_to_numpy(surface.GetPoints().GetData()).copy()
    faces = vtk_to_numpy(surface.GetPolys().GetConnectivityArray()).reshape(-1, 3).copy()
    assert len(faces) > budget * 0.75
    return verts, faces


class Groom:
    def __init__(self):
        self.groups = {}
        self.guides = []
        self.distance = []

    def beard(self, surface, inner, tone, keys):
        """Seal a cheek-to-cheek sheet and retain the skin anchors for animation."""
        rows, cols = surface.shape[:2]
        n = rows * cols
        grid = np.arange(n).reshape(rows, cols)
        faces = []
        for i in grid[:-1, :-1].flat:
            faces.append([i, i + 1, i + 1 + cols, i + cols])
        faces.extend([[i + n for i in reversed(f)] for f in faces.copy()])
        rim = np.r_[grid[0, :-1], grid[:-1, -1], grid[-1, :0:-1], grid[:0:-1, 0]]
        for a, b in zip(rim, np.roll(rim, -1)):
            faces.append([a, b, b + n, a + n])
        # Stroke directions run down the cheeks and back under the chin.
        flow = np.gradient(surface, axis=0).reshape(n, 3)
        xyz = np.vstack([surface.reshape(n, 3), inner.reshape(n, 3)])
        masks = np.column_stack([tone.ravel(), np.zeros(n), np.full(n, 6)])
        self.groups[6] = [(xyz, faces, masks, keys, flow)]

    def collect(self, points, faces, masks, keys):
        tag = int(masks[0][2])
        # The two eyebrows move independently.
        group = tag if tag != 4 else (4 if points[0][0] > 0 else -4)
        if tag == 2:
            group = 3
        xyz = np.array(points, dtype=float)
        faces = list(faces)
        if tag == 2:
            k = faces[0][1]
            n = len(xyz)
            # A thick shell enclosing the scalp, open across a tonsure.
            inner = xyz * 0.73
            xyz = np.vstack([xyz, inner])
            faces.extend([[i + n for i in reversed(f)] for f in faces.copy()])
            for start in [0, n - k]:
                for i in range(k):
                    a, b = start + i, start + (i + 1) % k
                    faces.append([a, b, b + n, a + n])
            # The shell sets direction only where no locks cover it.
            kvec = np.gradient(xyz[:n].reshape(-1, k, 3), axis=0).reshape(-1, 3)
        else:
            k = faces[0][-1]
            tube = xyz.reshape(-1, k, 3)
            # Close both ends. All guide cells are quads.
            for i in range(1, k - 1):
                faces.extend(
                    [[0, i, i + 1, 0], [len(xyz) - 1, len(xyz) - 1 - i, len(xyz) - 2 - i, len(xyz) - 1]]
                )
            kvec = np.gradient(tube, axis=0).reshape(-1, 3)
        self.groups.setdefault(group, []).append((xyz, faces, masks, keys, kvec))

    def sculpt(self, add, changes, guard, skin):
        for group, pieces in self.groups.items():
            tag = abs(group)
            dims = {
                3: (1.55, 3.45, 8700 if guard else 5100),
                4: (0.49, 1.05, 300),
                5: (0.56, 1.27, 620),
                6: (0.86, 2.55, 1260) if guard else (1.0, 1.84, 2420),
            }
            verts, faces = volume(pieces, *dims[tag])
            refs = np.vstack([p[: len(m)] for p, f, m, k, v in pieces])
            directions = np.vstack([v for p, f, m, k, v in pieces])
            directions /= np.maximum(np.linalg.norm(directions, axis=1, keepdims=True), 0.0001)
            src = np.vstack([m for p, f, m, k, v in pieces])
            dist, ii = cKDTree(refs).query(verts, 32)
            w = 1 / (dist**2 + (20 if tag == 3 else 4)) ** 1.5
            w /= w.sum(1, keepdims=True)
            tone = np.where(src[:, 2] == 2, 0.79, src[:, 0])
            shade = (tone[ii] * w).sum(1)
            # Sign-independent average of nearby guides for flowing strands.
            vectors = directions[ii]
            dot = np.sum(vectors * vectors[:, :1], axis=-1)
            flow = (vectors * (np.sign(dot) * w)[:, :, None]).sum(1)
            self.guides.append(flow)
            # Keep skin proximity separate from the strand field. The
            # hairline needs a fine transition even on a dark silhouette.
            distances = []
            for vertex in verts:
                point, normal, _, distance = skin.find_nearest(vertex)
                inside = normal.dot(vertex - point) < 0
                if tag == 3 and inside and not guard:
                    # At a fold behind the ear the nearest triangle can face
                    # inward. An unobstructed ray away from the skull proves
                    # the lock is outside, so it must not pick up skin colour.
                    inside = skin.ray_cast(vertex, vertex)[0] is not None
                distances.append(-distance if inside else distance)
            self.distance.append(np.array(distances))
            morph = {}
            for name in changes:
                delta = np.vstack([k[name] if k else np.zeros((len(m), 3)) for p, f, m, k, v in pieces])
                morph[name] = np.einsum("ij,ijk->ik", w, delta[ii])
            add(
                verts,
                faces,
                np.column_stack([shade, np.zeros(len(shade)), np.full(len(shade), tag)]),
                morph,
            )

    def unwrap(self, path, vertices, normals, faces, first):
        # Split only UV vertices. Normals and displacement are copied from
        # the welded surface after the lighting and expressions are baked.
        tri = faces[faces[:, 0] >= first] - first
        v = vertices[first:] * 1000
        atlas = xatlas.Atlas()
        atlas.add_mesh(v.astype("f"), tri.astype("uint32"))
        opts = xatlas.PackOptions()
        opts.resolution = 512
        opts.padding = 4
        opts.bilinear = True
        atlas.generate(pack_options=opts)
        mapping, indices, uv = atlas[0]
        assert np.array_equal(mapping[indices], tri)
        flow = np.vstack(self.guides)
        normal = normals[first:]
        flow -= normal * (normal * flow).sum(1, keepdims=True)
        flow /= np.maximum(np.linalg.norm(flow, axis=1, keepdims=True), 0.001)
        # Diffuse the line field on welded edges, aligning signs locally.
        # Reproject after each pass to keep strands against the curl.
        edges = np.vstack((tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]))
        a, b = np.vstack((edges, edges[:, ::-1])).T
        for _ in range(6):
            sign = np.where((flow[a] * flow[b]).sum(1) < 0, -1.0, 1.0)
            sums = np.stack([np.bincount(a, weights=sign * f[b], minlength=len(flow)) for f in flow.T], 1)
            flow += sums * 0.085
            flow -= normal * (normal * flow).sum(1, keepdims=True)
            flow /= np.maximum(np.linalg.norm(flow, axis=1, keepdims=True), 0.001)
        self.bake(path, uv, indices, v[mapping], flow[mapping], np.concatenate(self.distance)[mapping])
        order = np.r_[np.arange(first), mapping + first]
        indices = np.vstack([faces[faces[:, 0] < first], indices + first])
        return order, indices, uv

    def bake(self, path, uv, tri, v, flow, distance):
        # Evaluate a directional convolution in object space. Neighbouring
        # charts therefore sample the same fibres on each side of a UV seam.
        size = 512
        tex = np.zeros((size, size, 3), np.float32)
        pos = np.zeros_like(tex)
        direction = np.zeros_like(tex)
        mask = np.zeros((size, size), bool)
        for f in tri:
            q = uv[f] * size - 0.5
            lo = np.maximum(0, np.floor(q.min(0)).astype(int))
            hi = np.minimum(size - 1, np.ceil(q.max(0)).astype(int))
            y, x = np.mgrid[lo[1] : hi[1] + 1, lo[0] : hi[0] + 1]
            mat = np.column_stack([q, np.ones(3)])
            if abs(np.linalg.det(mat)) < 1.0e-7:
                continue
            m = np.stack([x, y, np.ones_like(x)], -1) @ np.linalg.inv(mat)
            ok = m.min(-1) >= -0.001
            y, x = y[ok], x[ok]
            mask[y, x] = True
            pos[y, x] = m[ok] @ v[f]
            tex[y, x, 2] = (np.clip(m[ok] @ distance[f] / 7.0, 0, 1) * 255 - 128) / 43
            d = flow[f]
            direction[y, x] = m[ok] @ (d * np.sign(d @ d[0])[:, None])
        rng = np.random.default_rng(930)
        noise = rng.normal(size=(96, 96, 96)).astype("f")
        coords = pos[mask]
        tangent = direction[mask]
        tangent /= np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 0.001)
        for channel, (freq, extent) in enumerate([(0.70, 9.0), (0.25, 14.0)]):
            val = 0
            for t in np.linspace(-extent, extent, 25):
                val += ndimage.map_coordinates(
                    noise, ((coords + t * tangent) * freq).T, order=1, mode="grid-wrap"
                )
            tex[:, :, channel][mask] = (val - val.mean()) / max(0.001, val.std())
        self.finish(tex, mask, coords)
        nearest = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True)
        pixels = tex[tuple(nearest)]
        Image.fromarray(np.clip(128 + pixels * 43, 0, 255).astype(np.uint8)).save(path, lossless=True)

    def finish(self, tex, mask, coords):
        """Portraits keep the skin distance in blue. Other coats can paint this channel."""
