"""Refine the traced historic plan using extant wall surveys in the same metric frame.
Run from the project root with Python 3 and NumPy. Source IDs are OpenStreetMap ways.
See docs/benevento/REGISTRATION.md for the accepted, rejected and withheld controls.
"""
import json, math
import numpy as np
w=json.load(open('src/benevento/geo.json'))['wall']
ways={int(k):v for k,v in json.load(open('tools/benevento/curtain-survey.json')).items()}
# Resample the OSM linework over consistent intervals. Exclude the later
# expansion, isolated fragments and the modern perimeter of the public gardens.
accepted=[189132723,249018907,249335995,249335996,249341727,249341731,423814392,423877328,373759266,373786220,423710852,544725663]
def line(v,spacing):
 d=np.cumsum([0]+[math.dist(a,b) for a,b in zip(v,v[1:])]);p=np.linspace(0,d[-1],int(d[-1]/spacing)+2)
 return np.stack([np.interp(p,d,u) for u in zip(*v)],axis=1)
s=np.vstack([line(ways[k],6) for k in accepted])
def project(v,ring):
 a=np.array(ring); d=np.roll(a,-1,axis=0)-a
 v0=v[:,None,:]-a
 t=np.clip(np.sum(d*v0,axis=2)/np.maximum(1e-6,np.sum(d*d,axis=1)),0,1)
 delta=d*t[:,:,None]-v0
 j=(delta**2).sum(axis=2).argmin(axis=1)
 return v+delta[np.arange(len(v)),j]
def kernel(v,c):
 t=np.minimum(1,np.linalg.norm(v[:,None,:]-c,axis=2)/91)
 return (1-t)**4*(1+4*t)
ctrl=json.load(open('tools/benevento/registration.json'))['controls']
pin=[x['world_m'] for x in ctrl]+[[-107,-124],[429,-285],[-14,-98]]
def solve(samples):
 p=project(samples,w)
 c=np.vstack([p,pin])
 target=np.vstack([samples-p,np.zeros((len(pin),2))])
 weights=np.linalg.solve(kernel(c,c)+np.diag([.49]*len(p)+[.0001]*len(pin)),target)
 def fn(v):
  v=np.array(v)
  dv=kernel(v,c)@weights
  # Supported monument footprints and entrances already carry world coordinates.
  t=np.clip((np.min(np.linalg.norm(v[:,None,:]-pin,axis=2),axis=1)-12)/36,0,1)
  # The fitted church at Pacca is a rigid block with an underground
  # floor. Protect the entire surveyed parcel and its interpolation halo.
  u=np.clip((np.linalg.norm(v-[-115,-135],axis=1)-32)/35,0,1)
  return v+dv*(t*t*(3-2*t)*u*u*(3-2*u))[:,None]
 return fn
fit=solve(s)
xx,zz=np.meshgrid(np.arange(-550,711,10),np.arange(-420,271,10))
grid=np.stack([xx,zz],axis=-1);v=grid.reshape(-1,2)
ds=np.round((np.vstack([fit(batch) for batch in np.array_split(v,20)])-v)*100).reshape(grid.shape)
# The old control at triangle 4 fixes a paper marker. Its protection
# radius used to suppress even the surviving curtain against the arch.
# Register that short line explicitly and transfer the same offsets to
# every feature on the sheet. See REGISTRATION.md for the tie points.
def portal(ds):
 raw=np.array(w)
 # Closest three traced vertices on the west and the covered gateway.
 start,end=np.array(ways[423710852])
 pts=np.array([[-95.88,-79.91],[-90.85,-74.38],[-87.36,-72.41],[-74.24,-61.34]])
 assert all(np.any(np.all(raw==p,axis=1)) for p in pts)
 targets=np.array([start,start+.6*(end-start),end,[-74.85,-59.54]])
 # Fit at the actual bilinear samples, not the nearest grid nodes.
 def basis(p):
  d=np.minimum(1,np.linalg.norm(p[:,None,:]-pts,axis=2)/36)
  return (1-d)**4*(1+4*d)
 def sample(f):
  u=(pts-[-550,-420])/10
  ij=np.floor(u).astype(int)
  i,j=ij.T
  x,z=(u-ij).T
  return sum(f[(j+b)*127+i+a]*((x if a else 1-x)*(z if b else 1-z))[:,None]
             for a in range(2) for b in range(2))
 m=basis(v)
 residual=targets-pts-sample(ds.reshape(-1,2))/100
 return np.round(100*m@np.linalg.solve(sample(m)+.04*np.eye(4),residual)).reshape(ds.shape)
ds+=portal(ds)
# Meet the identity transform continuously at the edge of the sheet.
ds[[0,-1],:]=0
ds[:,[0,-1]]=0
D=np.stack([np.gradient(ds/100,10,axis=k) for k in (1,0)],axis=3)
print('max displacement/stretch, min det',np.linalg.norm(ds,axis=2).max()/100,np.linalg.norm(D,axis=(2,3)).max(),np.linalg.det(D+np.eye(2)).min())
def stat(s,w):
 a=np.linalg.norm(s-project(s,w),axis=1)
 return np.round([a.mean(),np.percentile(a,90),a.max()],2)
def registered(pts):
 # Same quantised bilinear map as planPoint in the client.
 a=np.array(pts)
 uv=(a-[-550,-420])/10
 ij=np.floor(uv).astype(int)
 i,j=ij.T
 x,z=(uv-ij).T
 return a+sum(ds[j+b,i+c]*((x if c else 1-x)*(z if b else 1-z))[:,None]
              for b in range(2) for c in range(2))/100
out_wall=registered(w)
print('baseline',stat(s,w),'registered',stat(s,out_wall),'broad fit held-out',stat(s[1::2],solve(s[::2])(w)))
for k in accepted:
 t=line(ways[k],3)
 print(k,stat(t,w),stat(t,out_wall))
print('length',np.linalg.norm(out_wall-np.roll(out_wall,-1,axis=0),axis=1).sum())
patch={i:[int(x),int(z)] for i,(x,z) in enumerate(ds.reshape(-1,2)) if x or z}
with open('src/benevento/plan-offsets.json','w') as out:
 json.dump(patch,out,separators=(',',':'))
 out.write('\n')
