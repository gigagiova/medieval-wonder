"""Bake the lane animals. Python with numpy and vtk. Units here are mm for the dog,
half mm for the cat. +Y up, +Z nose. Output quantised rest meshes, one draw each."""
from pathlib import Path
import json
import numpy as np
import vtk
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy

def bake(cat):
    step = 3
    origin = np.array([-190, -24, -830])
    field = np.ones((528, 320, 128), np.float32)*200

    # Compact smooth union. Only evaluate the small box around each stroke.
    def stroke(a, b, ra, rb, blend=22, scale=(1,1,1)):
        a,b=np.array(a),np.array(b)
        pad = max(ra,rb)*np.array(scale)+blend+8
        low = np.maximum(0, ((np.minimum(a,b)-origin-pad)/step).astype(int))
        high = np.minimum(field.shape[::-1], ((np.maximum(a,b)-origin+pad)/step).astype(int))
        box = tuple(slice(l,h) for l,h in zip(low[::-1], high[::-1]))
        view = field[box]
        z,y,x = np.ogrid[box]
        p=[(axis*step+o-i)/s for axis,o,i,s in zip([x,y,z],origin,a,scale)]
        d=(b-a)/scale
        t=np.clip(sum(i*j for i,j in zip(p,d))/max(1,d@d),0,1)
        dist=np.sqrt(sum((i-j*t)**2 for i,j in zip(p,d)))-ra-(rb-ra)*t
        view[:] = np.minimum(view,dist)-np.maximum(blend-np.abs(view-dist),0)**2/(4*blend)

    def ball(x,y,z,w,h,d,k=24):
        stroke((x,y,z),(x,y,z),w,w,k,(1,h/w,d/w))

    def path(knots,k=15,s=(1,1,1)):
        for a,b in zip(knots,knots[1:]):
            stroke(a[:3],b[:3],a[3],b[3],k,s)

    # Pelvis, tucked waist, rib cage, breast, taper up into the nape.
    ball(0,417,-221,105,121,137)
    ball(0,421,-29,93,104,224,54)
    ball(0,397,134,108,143,167,53)
    ball(0,400,224,84,112,99,44)
    path([(0,466,203,99),(0,535,277,83),(0,611,338,70)],52,(.88,1,1))
    for side in [-1,1]:
        x=side*64
        ball(x,382,193,57,134,77,31)
        path([(x,326,184,47),(x,255,161,34),(x,115,210,21),(x,65,210,22),(x,31,228,23)],14)
        # rear leg: stifle forward, heel back, short metatarsus
        ball(x,387,-213,64,126,104,29)
        path([(x,377,-219,76),(x,284,-151,52),(x,144,-252,25),(x,46,-232,19),(x,32,-215,23)],18,(.8,1,1))
        for z in [239,-207]:
            ball(x,28,z,36,29,53,10)
            for dx in [-19,0,19]: ball(x+dx,19,z+32-abs(dx)*.43,16,20,23,5)
    path(([(0,465,-295,36),(0,518,-389,29),(0,630,-436,26),(6,752,-454,25),(18,793,-482,23),(27,798,-518,22),(31,780,-542,17)]
          if cat else [(0,469,-293,42),(0,434,-396,35),(0,313,-484,29),(0,246,-570,23),(0,238,-661,15),(0,269,-708,7)]),16)
    # Cranial dome, cheeks, jaw and whisker pads.
    ball(0,635,372,105 if cat else 85,97,103,25)
    ball(0,582,418,74 if cat else 62,50,65 if cat else 98,25)
    stroke((0,646,420),(0,614,484 if cat else 546),45,29 if cat else 42,18)
    for d in [-1,1]:
        ball(d*51,608,401,51 if cat else 35,54,54)
        ball(d*22,594,472 if cat else 534,30,29 if cat else 37,32,13)
        if cat:
            path([(d*63,682,359,50),(d*100,799,334,4)],12,(1,1,.56))
        else:
            path([(d*64,680,351,44),(d*103,651,328,39),(d*117,554,310,14)],9,(.59,1,1.3))
        if not cat: stroke((d*26,660,456),(d*65,665,424),13,14,16)

        # Feathered jowls, a broken ruff on the throat and shoulder,
        # brow ridges tapering toward the bridge of the nose.
        for k in range(3):
            stroke((d*61,622-17*k,389),(d*(112-6*k if cat else 89-6*k),606-k*19,355-13*k),24,3,10)
            stroke((d*62,483-27*k,224),(d*(101-8*k),406-32*k,279),31,3,11)
        if cat:
            path([(d*24,661,451,10),(d*49,670,439,13),(d*72,664,419,9)],13)
            path([(d*44,698,381,11),(d*79,745,361,8),(d*100,800,332,2)],9)
            path([(d*103,684,360,10),(d*104,728,348,8),(d*100,796,332,3)],8)
            ball(d*24,587,480,29,26,34,10)
        else:
            path([(d*64,683,355,27),(d*118,666,349,20),(d*137,604,338,12),(d*118,539,282,5)],12)
            for k in range(4):
                stroke((d*9,395-k*42,-412-32*k),(d*5,269-k*36,-457-32*k),36-k*5,3,11)
            ball(d*26,589,539,34,30,33,14)
        for k in range(4):
            stroke((d*26,493-32*k,292),(d*(36-6*k),412-36*k,336-4*k),22,3,12)

    grid=vtk.vtkImageData()
    grid.SetOrigin(*origin)
    grid.SetDimensions(*field.shape[::-1])
    grid.SetSpacing(*([step]*3))
    grid.GetPointData().SetScalars(numpy_to_vtk(field.ravel()))
    surface=vtk.vtkFlyingEdges3D()
    surface.SetInputData(grid)
    surface.ComputeNormalsOff()
    surface.SetValue(0,0)
    surface.Update()
    reduce=vtk.vtkQuadricDecimation()
    reduce.SetInputConnection(surface.GetOutputPort())
    reduce.SetTargetReduction(1-3980/surface.GetOutput().GetNumberOfCells())
    reduce.Update()
    poly=reduce.GetOutput()
    v=vtk_to_numpy(poly.GetPoints().GetData())
    # VTK gradients point into the negative volume. Reverse winding.
    faces=vtk_to_numpy(poly.GetPolys().GetConnectivityArray()).reshape(-1,3)[:,::-1]
    x,y,z=v.T
    a=abs(x)
    # Palette indices. Blaze, bib, stockings, muzzle, saddle, bars.
    col=np.zeros(len(x),int)
    col[(y<90+18*np.sin(x*.06))|((z>258)&(y<425+np.cos(x*.026)*87))]=1
    col[(z>444)&(y<615)]=1
    col[(z>429)&(y<690)&(a<(y-604)*.24+6)]=1
    if cat:
        col[(y>701)&(z>240)&(z>383-a*.32)&(a>56)]=3
        col[(y>690)&(z<410)&(z>250)&(a>98)]=2
    else:
        col[((y>398+np.sin(z*.016)*31)&(z<170)&(z>-375))|((a>79)&(y>500)&(z>242)&(z<386))]=2
        col[(z<-633)]=1
        col[(y>620)&(y<669)&(a>32)&(z>408)]=2
    # +Z ray / triangle intersections. Fit the lines and eyelids to the
    # actual simplified cheek, including its change of slope at the muzzle.
    tri=v[faces][np.min(v[faces,1],axis=1)>470]
    a,b,c=tri.transpose(1,0,2).astype(float)
    u=b-a
    w=c-a
    det=u[:,0]*w[:,1]-u[:,1]*w[:,0]
    det[np.abs(det)<1.e-6]=np.nan
    def skin(x,y,limit=700):
        dx=x-a[:,0]
        dy=y-a[:,1]
        i=(dx*w[:,1]-dy*w[:,0])/det
        j=(dy*u[:,0]-dx*u[:,1])/det
        z=a[:,2]+i*u[:,2]+j*w[:,2]
        return np.max(z[(i>=0)&(j>=0)&(i+j<=1)&(z<limit)])
    v=v.tolist()
    col=col.tolist()
    faces=faces.tolist()
    def sheet(rows,flip=False):
        n=len(rows[0])
        for j,row in enumerate(rows):
            for i,(x,y,z,ink) in enumerate(row):
                v.append([x,y,z])
                col.append(ink)
                if j and i:
                    d=len(v)-1
                    r=[d-n-1,d-n,d]
                    q=[d-n-1,d,d-1]
                    faces.extend([r[::-1],q[::-1]] if flip else [r,q])
    def oval(x,y,w,h,profiles,tilt=0,pinch=0,delta=0):
        loops=[]
        for scale,depth,ink in profiles:
            loop=[]
            for t in np.linspace(0,2*np.pi,17):
                dx=w*np.cos(t)*scale
                px=x+dx*(1-.36*pinch*max(0,-np.sin(t)))
                py=y+h*np.sin(t)*scale*(1-pinch*abs(np.cos(t))*.45)+tilt*dx
                loop.append((px,py,skin(px,py,700 if cat or y<627 else 514)+depth+delta,ink))
            loops.append(loop)
        sheet(loops)
    def line(points,width,ink,lift=3):
        rows=[]
        for i,(x,y) in enumerate(points):
            dx,dy=np.subtract(points[min(i+1,len(points)-1)],points[max(i-1,0)])
            d=width*(.28+np.sin(np.pi*i/(len(points)-1))*.78)/np.hypot(dx,dy)
            rows.append([(x+k*dy*d,y-k*dx*d,skin(x+k*dy*d,y-k*dx*d)+lift,ink) for k in [-1,1]])
        sheet(rows)
    eye_start=len(v)
    for d in [-1,1]:
        x,y=(48*d,641) if cat else (54*d,646)
        oval(x,y,19 if cat else 15,13 if cat else 11,
             [(1.25,1,2),(1.05,5,4),(.91,7,4),(.78,10,5),(.49,12,5),(.01,13,5)],.14*d,.76)
        oval(x-d*1,y,5 if cat else 9,11 if cat else 9,[(1,13,4),(.08,16,4)])
        oval(x-4,y+5,3.4,3.1,[(1,18,6),(.05,18,6)])
        line([(d*(27+7*k),(656 if cat else 667)+np.sin(k*.64)*4) for k in range(7)],2,2)
    eye_end=len(v)
    ny=609 if cat else 617
    oval(0,ny,17 if cat else 28,11 if cat else 16,[(1.18,1,4),(.92,7,3 if cat else 4),(.69,10,3 if cat else 4),(.01,11,3 if cat else 4)],0,1)
    for d in [-1,1]:
        oval(d*(10 if cat else 18),ny,3 if cat else 7,2 if cat else 5,[(1,12,4),(.03,12,4)],.18*d)
        line([(d*i*6,(581 if cat else 573)-5*np.sin(i*.56)+.72*i) for i in range(9)],1.8 if cat else 2.5,4,3)
        if cat:
            for x,y in [(20,592),(33,595),(28,586)]:
                oval(x*d,y,1.65,1.35,[(1,2,2),(.1,3,2)])
            for k in range(4):
                rows=[]
                for t in np.linspace(0,1,9):
                    x=d*(30+(104+12*np.sin(k*3.6))*t)
                    y=591-4*k+t*(34-14*k)-24*t*t
                    z=skin(30*d,591-4*k)+2+t*36-63*t*t
                    rows.append([(x,y+side*(1.31-1.2*t),z,1) for side in [-1,1]])
                sheet(rows,d>0)
    line([(0,ny-7),(0,595),(0,581 if cat else 573)],1.8,4,4)
    points=np.rint(v).astype(int)
    points[:,1]=np.maximum(1,points[:,1])
    path=Path(__file__).parents[1]/'src'/'animals'/('cat.json' if cat else 'dog.json')
    path.write_text(json.dumps(dict(eyes=[eye_start,eye_end],points=points.flatten().tolist(), coat=col, faces=np.ravel(faces).tolist()),separators=(',',':'))+'\n')
    print(path, len(faces))
if __name__=='__main__':
    bake(True)
    bake(False)
