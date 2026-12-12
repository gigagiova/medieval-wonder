"""Bake missing backs into a sidecar of original vertex indices (NumPy/SciPy).
Run from the repo root after fetch-spolia.ts. No GLTF or credit data is lost.
"""
import base64
from collections import defaultdict
import json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree


def scan(path):
    doc = json.loads(path.read_text())
    data = base64.b64decode(doc['buffers'][0]['uri'].split(',')[1])

    def attr(i):
        a = doc['accessors'][i]
        view = doc['bufferViews'][a['bufferView']]
        dtype = np.dtype({5123:'<u2', 5121:'u1', 5122:'<i2', 5125:'<u4'}[a['componentType']])
        n = {'SCALAR':1, 'VEC3':3}[a['type']]
        return np.ndarray((a['count'], n), dtype=dtype, buffer=data,
                          offset=view.get('byteOffset',0) + a.get('byteOffset',0),
                          strides=(view.get('byteStride', n*dtype.itemsize), dtype.itemsize))

    points, faces = [], []
    for i in doc['scenes'][0]['nodes']:
        node = doc['nodes'][i]
        assert 'rotation' not in node and 'children' not in node
        for pr in doc['meshes'][node['mesh']]['primitives']:
            pos = attr(pr['attributes']['POSITION']).astype(float)/32767
            faces.append(attr(pr['indices']).astype(int).reshape(-1,3) + sum(map(len,points)))
            points.append(pos*node['scale'] + node['translation'])

    # Identify coincident UV seams across independently quantized material islands.
    p = np.vstack(points)
    ids = np.arange(len(p))
    for i,j in cKDTree(p).query_pairs(.00028):
        while ids[i] != i:
            i = ids[i]
        while ids[j] != j:
            j = ids[j]
        ids[max(i,j)] = min(i,j)
    while np.any(ids != ids[ids]):
        ids = ids[ids]
    return p, ids[np.vstack(faces)]


def rims(faces):
    # Cancel opposite halfedges, retaining a balanced directed boundary even
    # at non-manifold junctions. Split at every revisited vertex.
    links = defaultdict(list)
    for a,b,c in faces:
        for u,v in ((a,b),(b,c),(c,a)):
            if u == v:
                continue
            if u in links[v]:
                links[v].remove(u)
            else:
                links[u].append(v)
    for k in links:
        while links[k]:
            trail = [k]
            while trail:
                u = links[trail[-1]].pop()
                if u in trail:
                    i = trail.index(u)
                    yield trail[i:][::-1]
                    trail = trail[:i+1] if i else []
                else:
                    trail.append(u)


def span(points, rim, pedestal=False):
    # Minimum-area disk (Liepa 2003, Filling Holes in Meshes). A short-chord
    # penalty keeps long flat base seams from propagating into needle fans.
    n = len(rim)
    if n == 3:
        return [rim]
    p = points[rim]
    cost = np.zeros((n,n))
    split = np.zeros((n,n),dtype=int)
    for w in range(2,n):
        i = np.arange(n-w)[:,None]
        j = i+w
        k = i+np.arange(1,w)
        a, b = p[k]-p[i], p[j]-p[i]
        area = np.linalg.norm(np.cross(a,b),axis=-1)
        if pedestal:
            # The king's scan has ragged edges extending up inside the seat.
            # Prefer spans along the basal plane over deep, folded infill.
            horizontal = np.abs(a[:,:,0]*b[:,:,2] - a[:,:,2]*b[:,:,0])
            area += 15 * horizontal * (p[k,1]+p[i,1]+p[j,1])
        score = cost[i,k]+cost[k,j]+area+.012*(b*b).sum(axis=-1)
        cost[i[:,0], j[:,0]] = score.min(axis=1)
        split[i[:,0], j[:,0]] = i[:,0]+1+score.argmin(axis=1)
    todo = [(0,n-1)]
    out = []
    while todo:
        i,j = todo.pop()
        if j > i+1:
            k = split[i,j]
            out.append([rim[i],rim[k],rim[j]])
            todo.extend([(i,k),(k,j)])
    return out


def check_foot(triangles):
    # Cast 275 rays through the actual rotated footprint of the plinth.
    a,b,c = triangles.transpose(1,0,2)
    u,v = b-a,c-a
    det = u[:,0]*v[:,2]-u[:,2]*v[:,0]
    det[det == 0] = np.nan
    for i in range(-5,6):
        for j in range(-12,13):
            x,z = i*.021-j*.012-a[:,0], j*.021+i*.012-a[:,2]
            s = (x*v[:,2]-z*v[:,0])/det
            t = (u[:,0]*z-u[:,2]*x)/det
            y = a[:,1]+u[:,1]*s+v[:,1]*t
            assert np.any((s>=0)&(t>=0)&(s+t<=1)&(y<.03)), (i,j)


if __name__ == '__main__':
    data = {}
    files = sorted(Path('public/models/spolia').glob('*.json'))
    for path in files:
        p,f = scan(path)
        rings = list(rims(f))
        foot = max(rings,key=len) if path.stem in ('pharaoh','pharaoh_lo') else None
        patch = []
        for ring in rings:
            tris = span(p,ring,ring is foot)
            if ring is foot:
                check_foot(p[tris])
            patch.extend(tris)
        if not patch:
            continue
        assert not list(rims(np.vstack([f,patch]))), path
        data[path.stem] = np.asarray(patch).ravel().tolist()
        print(path.stem,len(rings),'boundaries,',len(patch),'triangles')
    print(len(files),'models checked,',len(data),'repaired')
    Path('src/benevento/spolia-backs.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
