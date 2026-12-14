"""Locate views of bearing warnings from standing height. Run after bearings.mjs."""
from pathlib import Path
import json, sys
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from standing import outside

root = Path(sys.argv[1])
rows = json.loads((root / 'bearings.json').read_text())
tri = np.memmap(root/'pos','f',mode='r').reshape(-1,3,3)
grid = np.fromfile(root/'grid','f').reshape(-1,3)
# The exported grid gives ground height, including where a house masks the terrain.
grid = grid[outside(grid,root)]
grid[:,1] += 1.62
# Partition by x to keep the BVH under the same memory ceiling as surfaces.py.
for lo, hi in zip([-2000,-320,-64,128,256,384,512],[-320,-64,128,256,384,512,2000]):
    batch = [r for r in rows if lo <= r['tip'][0] < hi]
    if not batch:
        continue
    scene=EmbreeScene()
    meshes=[]
    for start in range(0,len(tri),500000):
        x=tri[start:start+500000,:,0]
        ids=np.flatnonzero((x.max(1)>=lo-20)&(x.min(1)<hi+20))+start
        if len(ids):
            meshes.append(TriangleMesh(scene,tri[ids]))
    local=grid[(grid[:,0]>=lo-16)&(grid[:,0]<hi+16)]
    for row in batch:
        # Aim at the actual triangle near the free end. Move slightly in
        # from its edge to avoid accepting a ray which just missed the lip.
        face=tri[row['face']]
        target=.85*np.array(row['tip'])+.15*face.mean(axis=0)
        normal=np.cross(face[1]-face[0],face[2]-face[0])
        eyes=local[np.all(np.abs(local-target)<15,axis=1)]
        delta=target-eyes
        dist=np.linalg.norm(delta,axis=1)
        good=(dist>1)&(dist<16)&(delta@normal<0)
        origins,delta,dist=eyes[good],delta[good],dist[good]
        if not len(dist):
            continue
        hits=scene.run(np.ascontiguousarray(origins,'f'),np.ascontiguousarray(delta/dist[:,None],'f'),output=1)
        valid=np.flatnonzero((np.abs(hits['tfar']-dist)<.032)&(hits['primID']>=0))
        if not len(valid):
            continue
        # Prefer three-quarter views with room to see the rest of the span.
        theta=row['direction']
        towards=np.array([np.cos(theta),0,np.sin(theta)])
        score=np.abs(dist-np.clip(row['projection']*2,3,9))+2*np.abs(delta@towards/dist+.45)
        k=valid[score[valid].argmin()]
        x,y,z=delta[k]
        row['eyes']=len(valid)
        row['shot']=np.round([*origins[k],np.arctan2(-x,-z),np.arctan2(y,np.hypot(x,z))],5).tolist()
        row['target']=target.tolist()
    print(lo,len(batch),sum('shot' in r for r in batch),flush=True)
    del meshes,scene
(root/'bearing-views.json').write_text(json.dumps(rows,indent=1))
with (root/'bearing-cameras.txt').open('w') as out:
    for i,r in enumerate(rows):
        if 'shot' in r:
            print(i,*r['shot'][:3],*r['target'],file=out)
