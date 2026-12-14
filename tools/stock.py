"""Small working horses, ewes, domestic pigs and wild boar.
Use the same extraction, lighting, brush bake and export as tools/animals.py.
Coordinates are in sculpt units, scaled by the species at runtime.
"""
import sys
from anso.groom import volume
from scipy.spatial import cKDTree
import numpy as np
from scipy import ndimage
from animals import Wax, Groom, Portrait, ambient, smooth, save, OUT


def horse_limbs(w):
    m,s=w.mass,w.sweep
    for side in (-1,1):
        x=side*59
        # Sloping blade, point of shoulder and elbow. Let the triceps
        # taper into a broader forearm and a distinct carpus.
        s([(side*69,477,104,34),(side*73,427,150,45),
           (side*65,375,188,41),(x,295,131,39)],25)
        m(side*73,355,133,51,107,65,26)
        # Long oblique plane from the blade to the elbow and the two
        # rounded lobes of pectoral muscle between the forearms.
        s([(side*84,446,110,27),(side*92,396,122,35),
           (side*82,333,100,34),(x,284,112,26)],19)
        s([(side*42,387,210,44),(side*42,315,195,43),
           (side*36,279,149,31)],21)
        # Forearm muscles run well below the barrel. Shape the elbow
        # behind the radius and carry the extensor down to the carpus.
        s([(x,325,139,42),(x,274,143,39),(x,239,149,37),
           (x,206,158,29),(x,174,161,21)],12,(.95,1,1.08))
        s([(x,304,119,27),(x,263,119,22),(x,220,135,14),
           (x,183,147,11)],11)
        s([(side*68,278,159,22),(side*68,243,166,19),
           (side*64,196,171,11)],10)
        m(x,167,163,24,28,26,7)
        # A straight cannon with a narrow line of tendon behind it.
        s([(x,166,161,20),(x,133,161,18),(x,83,158,17),
           (x,55,155,17)],7)
        s([(x,165,144,12),(x,129,145,8),(x,65,142,8)],7)
        # The stifle sits forward of the hip. A distinct gaskin
        # runs back to the point of the hock above the rear cannon.
        m(side*62,397,-206,64,106,92,28)
        s([(side*63,412,-224,60),(side*62,352,-195,65),
           (x,303,-121,54),(x,244,-159,43),(x,173,-221,22),
           (x,146,-222,20),(x,56,-216,18)],14)
        m(x,169,-224,23,27,27,8)
        s([(side*92,384,-192,38),(side*89,337,-148,43),
           (side*75,293,-124,33),(x,238,-165,26)],17)
        s([(side*73,323,-223,39),(side*69,251,-191,32),
           (x,200,-202,25),(x,163,-225,17)],16)
        s([(side*76,398,-258,36),(side*70,318,-220,32),
           (x,230,-207,19),(x,176,-231,9)],14)
        # Slender pastern above a flared hoof with a flat sole.
        for z in (156,-216):
            m(x,55,z,21,20,23,5)
            s([(x,57,z,16),(x,29,z+16,17)],5)
            s([(x,29,z+16,19),(x,8,z+23,26)],3,(1,.59,1.19))


def legs(w, kind):
    if kind == "horse":
        return horse_limbs(w)
    sheep, boar = kind == "sheep", kind == "boar"
    m, s = w.mass, w.sweep
    # Compact swine carry a deep, heavy shoulder shield and a large
    # haunch. The ewe has more daylight below the fleece. The centres
    # of the front and rear hooves stay under their respective joints.
    for side in (-1,1):
        x = side * (73 if sheep else 81)
        if sheep:
            # Fleece hangs over the elbows and breeches, leaving a slim
            # clean shank below the tuft of wool over the joint.
            r = 24
            m(side*83,309,148,74,125,86,42)
            s([(side*95,327,121,54),(x,240,138,55),
               (x,188,151,40),(x,138,165,24)],24,(1,1,1.22))
            m(side*82,316,-186,76,133,116,38)
            s([(side*85,307,-198,69),(x,235,-145,55),
               (x,179,-176,42),(x,141,-215,25)],20)
            s([(x,278,-238,50),(x,207,-233,37),(x,148,-226,17)],18)
        elif boar:
            # Shield above the elbow and a high ridge on the shoulder.
            # The narrower rump reveals the line of the hamstring.
            r = 28
            s([(side*64,442,86,53),(side*93,365,165,70),
               (side*94,293,184,64),(x,235,139,54),
               (x,174,153,38),(x,126,161,26)],26,(1,1,1.19))
            s([(side*108,349,116,48),(side*100,262,103,44),
               (x,189,112,26),(x,127,150,15)],19)
            s([(x,237,191,36),(x,189,187,28),(x,128,179,16)],13)
            m(side*72,342,-195,69,107,104,34)
            s([(side*83,354,-222,55),(side*95,292,-176,61),
               (x,241,-138,50),(x,186,-164,40),(x,132,-214,27)],22,(1,1,1.23))
            s([(side*79,340,-244,47),(x,265,-241,41),
               (x,190,-218,30),(x,136,-230,16)],20)
        else:
            # A low belly between rounded shoulders and full hams. Keep
            # the weight inside a short, nearly vertical pair of shanks.
            r = 29
            m(side*80,306,134,75,130,104,44)
            s([(side*86,348,180,63),(side*81,269,170,61),
               (x,207,139,51),(x,159,156,40),(x,120,162,28)],27,(1,1,1.24))
            m(side*78,307,-190,80,132,115,39)
            s([(side*84,305,-184,71),(x,222,-166,61),
               (x,174,-184,43),(x,127,-215,27)],23,(1,1,1.22))
            s([(x,303,-241,52),(x,212,-236,38),(x,137,-226,22)],22)
        # Distinct joint, short cannon, fetlock and two weight-bearing toes.
        for z, bend in ((162,5),(-217,-4)):
            m(x,128,z+bend,r+1,r+9,r+3,8)
            s([(x,126,z,r-2),(x,81,z,r-5),(x,51,z-2,r-4)],8,(1,1,1.12))
            m(x,48,z-2,r,r-1,r+3,6)
            s([(x,49,z,r-5),(x,23,z+14,r-4)],7)
            for toe in (-1,1):
                s([(x+toe*9,26,z+14,14),(x+toe*13,7,z+24,16)],4,(1,.89,1.63))
            m(x,7,z+45,4,19,18,2,True)


def horse(w):
    m,s = w.mass,w.sweep
    # Croup, slight dip in the loin, long rib cage, high withers.
    m(0,416,-192,104,113,130,30)
    m(0,403,-68,93,101,168,38)
    m(0,383,48,113,130,171,37)
    m(0,365,164,88,112,88,30)
    s([(0,475,26,44),(0,511,136,36),(0,491,192,44)],27)
    s([(0,431,160,102),(0,531,237,77),(0,620,295,53),(0,656,335,43)],34,(.72,1,1))
    s([(0,390,209,56),(0,507,267,42),(0,601,332,29)],23,(.92,1,1))
    # Long nasal bridge with a convex jaw, projecting upper lip.
    m(0,626,350,51,72,66,20)
    s([(0,662,372,39),(0,604,413,32),(0,523,472,28)],14,(1.06,1,1))
    s([(0,596,353,39),(0,554,396,26),(0,504,451,20)],12)
    m(0,515,467,36,32,36,10)
    m(0,495,476,31,19,28,7)
    for d in [-1,1]:
        m(d*25,603,356,32,48,44,14)
        m(d*37,639,388,20,17,25,9)
        m(d*24,526,479,14,18,18,8)
        s([(d*24,675,333,17),(d*35,716,326+d*9,14),(d*44,753,332+d*15,4)],7,(.78,1,1.18))
        m(d*36,722,340+d*10,7,21,9,3,True)
        # Sweep the facial crest from the orbit down the cheek. Set a
        # depression into the bridge for the folded wing of the nostril.
        m(d*29,605,354,30,53,40,18)
        s([(d*40,616,367,14),(d*35,603,394,9),(d*27,561,435,5)],20)
        s([(d*37,650,370,14),(d*41,651,389,15),(d*35,641,405,10)],9)
        m(d*57,633,394,12,14,19,6,True)
        m(d*36,526,481,12,14,14,4,True)
        m(d*15,498,478,22,18,22,7)
    # The dock grows out of the croup and curves away from the hock.
    # A short fall of overlapping, unequal locks separates at the ends.
    s([(0,474,-276,26),(0,467,-311,27),(1,444,-338,24),
       (4,401,-354,21),(6,354,-359,22),(5,300,-374,19),
       (1,253,-397,13),(-3,217,-405,4)],10)
    for j,(tip,z) in enumerate([(228,-393),(196,-409),(207,-392),
                                (165,-425),(185,-408),(204,-421),(229,-380)]):
        x=(j-3)*7.4
        off=8*np.cos(3.6*j)
        s([(x*.56,434,-342,10),(x+5,370,-357+off,10),
           (x*1.18+6,311,-368+off,11),
           (x*1.17+3,265,-391+off,9),
           (x*.98-1,tip+28,z+3,6),(x*.83-8,tip,z,2.8)],4)


def groom_mane(w, budget):
    """Use the portrait groom's lock lofts, welded volume and comb field.
    Distances are measured in the unscaled sculpt, before the leg extension.
    """
    groom=Groom()

    def tuft(path,r):
        # Same cubic spine and fluted sections as portrait.tendrils.
        p=np.array(path,dtype=float)
        points,faces=[],[]
        k=8
        for i,t in enumerate(np.linspace(0,1,13)):
            u=1-t
            q=u**3*p[0]+3*u*u*t*p[1]+3*u*t*t*p[2]+t**3*p[3]
            d=u*u*(p[1]-p[0])+2*u*t*(p[2]-p[1])+t*t*(p[3]-p[2])
            d/=np.linalg.norm(d)
            a=np.cross(d,[0,0,1])
            a/=np.linalg.norm(a)
            b=np.cross(d,a)
            radius=r*(.64+.57*np.sin(np.pi*t))*(1-.98*t*t)
            for j in range(k):
                angle=2*np.pi*j/k
                radius_j=radius*(1+.075*np.cos(4*angle+1.9*t))
                points.append(q+radius_j*(a*np.cos(angle)+.83*b*np.sin(angle)))
                if i:
                    m=(i-1)*k+j
                    l=(i-1)*k+(j+1)%k
                    faces.append([m,l,l+k,m+k])
        groom.collect(points,faces,np.tile([.7,0,3],(len(points),1)),{})

    # Stagger the parting. Most hair falls on the left, while shorter
    # locks fold to the right. Bury the roots along the measured crest.
    for j,z in enumerate(range(128,334,8)):
        i=round((z-w.origin[2])/w.step)
        y=w.origin[1]+w.step*np.where(w.field[i,:,70]<0)[0][-1]
        wave=np.sin(j*1.65)
        fall=87+13*np.cos(j*.76)+9*np.sin(j*.27)
        side=-1
        width=67-16*smooth(z,178,305)
        sweep=17+5*np.cos(j*.83)
        tuft([(side*2,y-11,z),(side*14,y+29+wave*5,z-6),
              (side*(width+15),y-2,z-sweep-8),
              (side*(width-3+wave*3),y-fall,z-sweep+wave*6)],15+2*np.cos(j*2.9))
        tuft([(0,y-8,z),(13,y+17,z-7),(43,y+4,z-17),
              (width-13,y-38-7*wave,z-20)],12)
        if j%3==0 and j>2:
            tuft([(-7,y+5,z),(-39,y+26,z-6),(-width-19,y-6,z-25),
                  (-width+2,y-fall+3,z-20+wave*5)],9)

    # Carry the crest between the ears into a small swept forelock.
    for j in range(-2,3):
        x=j*6
        tuft([(x,693,318),(x-5,719,346),(x+9,713,393),
              (x+18,659+abs(j)*10,416-5*abs(j))],11)
    pieces=groom.groups[3]
    v,f=volume(pieces,1.52,2.65,budget) if budget>1000 else volume(pieces,2.45,4.85,budget)
    edges=v[f]
    normals=np.zeros_like(v)
    face=np.cross(edges[:,1]-edges[:,0],edges[:,2]-edges[:,0])
    np.add.at(normals,f.ravel(),np.repeat(face,3,axis=0))
    normals/=np.maximum(1.e-9,np.linalg.norm(normals,axis=1,keepdims=True))
    # Transfer the combing guides before xatlas splits the strands at seams.
    xyz=np.vstack([part[0] for part in pieces])
    guides=np.vstack([part[4] for part in pieces])
    guides/=np.maximum(np.linalg.norm(guides,axis=1,keepdims=True),1.e-6)
    dist,ix=cKDTree(xyz).query(v,24)
    weights=(20+dist**2)**-1.5
    weights/=weights.sum(axis=1,keepdims=True)
    dirs=guides[ix]
    signs=np.where((dirs*dirs[:,:1]).sum(2)<0,-1.,1.)
    flow=np.sum(dirs*(weights*signs)[:,:,None],axis=1)
    depth=ndimage.map_coordinates(w.field,((v-w.origin)/w.step).T[::-1],order=1)
    return v,f,normals,flow,np.clip(depth/9,0,1)


def ewe(w):
    m,s=w.mass,w.sweep
    m(0,355,-183,131,149,137,40)
    m(0,349,1,141,145,245,48)
    m(0,355,149,125,148,137,34)
    s([(0,368,187,109),(0,458,260,85),(0,524,301,65)],26)
    m(0,524,334,71,78,86)
    s([(0,543,366,59),(0,499,413,44),(0,447,466,30)],16)
    s([(0,496,362,47),(0,438,445,26)],11)
    m(0,449,466,37,25,28,7)
    for d in [-1,1]:
        m(d*44,526,383,25,28,31,8)
        s([(d*52,544,332,25),(d*102,541+d*4,336,32),
           (d*146,521+d*9,340,26),(d*180,512+d*11,348,9)],8,(1,.8,.4))
        m(d*115,535+d*5,351,38,14,12,6,True)
        s([(d*46,552,358,25),(d*50,549,382,21),(d*45,538,400,15)],10)
        m(d*69,527,390,14,16,23,6,True)
        m(d*46,495,362,24,31,39,14)
        m(d*15,446,461,21,20,29,9)
        m(d*31,456,478,10,10,11,4,True)
    m(0,440,487,4,16,8,5,True)
    s([(0,412,-284,38),(0,324,-322,27),(0,242,-327,15)],17)
    # Crimp the surface itself in three bands so that the fleece reads
    # against the sky as well as against the shaded side of a fold.
    rng=np.random.default_rng(42)
    noise=rng.normal(size=(40,40,40)).astype('f')
    for k in range(0,len(w.field),16):
        f=w.field[k:k+16]
        i,j,l=np.where(abs(f)<30)
        xyz=np.array([l,j,i+k])*w.step+w.origin[:,None]
        _,y,z=xyz
        fleece=smooth(y,141,224)*smooth(z-.23*y,236,167)*smooth(y,535,480)
        displacement=sum(a*ndimage.map_coordinates(noise,xyz/q,order=1,mode='grid-wrap')
                         for q,a in [(37,8),(16,4),(8,2)])
        f[i,j,l]-=fleece*np.clip(displacement,-18,18)


def swine(w,wild):
    m,s=w.mass,w.sweep
    m(0,341,-181,121,119,145,30)
    m(0,339,0,118 if wild else 145,119 if wild else 166,238,41)
    m(0,369,137,137,162 if wild else 127,144,32)
    s([(0,381,185,120),(0,371,280,91),(0,339,352,77)],36,(1.05,1,1))
    s([(0,331,300,80),(0,299,383,55),(0,260,464 if wild else 439,38)],20)
    s([(0,285,293,52),(0,237,432 if wild else 401,30)],14)
    end=489 if wild else 460
    m(0,259,end-9,54,45,24,7)
    # Flatten the end of the snout before cutting the nares.
    z=w.origin[2]+np.arange(len(w.field))*w.step
    np.maximum(w.field,z[:,None,None]-end-5,out=w.field)
    for d in [-1,1]:
        m(d*21,262,end+4,9,14,12,3,True)
    for d in [-1,1]:
        m(d*61,359,340,35,25,43,14)
        # Brow overhang, orbital hollow, jaw, snout and chin.
        s([(d*73,363,318,27),(d*77,371,346,22),(d*62,365,375,20)],11)
        m(d*91,347,354,13,15,21,6,True)
        m(d*65,302,334,32,44,45,14)
        m(d*21,239,end-49,22,20,42,9)
        s([(d*46,289,end-59,12),(d*33,292,end-32,9),(d*26,294,end-18,8)],8)
        m(d*52,295,318,42,53,65,18)
        if wild:
            s([(d*58,405,290,38),(d*87,465,261,31),(d*111,514,225,6)],13,(1,1,.53))
            m(d*85,468,274,22,37,17,7,True)
            for j in range(4):
                s([(d*88,354-j*21,268,37),(d*113,313-j*18,233,21),
                   (d*117,280-j*16,193,3)],12)
        else:
            s([(d*54,420,306,33),(d*96,459,336,39),(d*133,457+d*6,359,28),
               (d*155,412+d*8,374,7)],11,(1,1,.49))
            m(d*106,444,355,30,23,17,7,True)
    if wild:
        for j in range(31):
            z=256-j*13.6+3*np.sin(j*3.6)
            y=478+61*np.cos((z-119)*.009)
            x=9*np.sin(4.3*j)
            s([(x,y-36,z,30),(x,y+3,z-28,19),
               (1.5*x,y+18+6*np.sin(j*7),z-55,4)],10,(.8,1,1))
        s([(0,404,-289,14),(0,354,-349,11),(0,223,-370,8),(0,185,-384,15),(0,146,-396,3)],7)
    else:
        t=np.linspace(-.35,7.9,23)
        s([(a*2,393+28*np.sin(a),-339+38*np.cos(a)-a*2,11-a*.53) for a in t],4)


def pigment(v,kind,grain=0):
    x,y,z=v.T
    a=abs(x)
    noise=.018*grain+.017*np.sin(.08*z+.034*y)
    if kind=='horse':
        y=y-54*smooth(y,56,347)
        tail=smooth(-z,296,331)
        mark=np.maximum.reduce([tail,smooth(y,205,76),smooth(z,425,493)*.92])
        p=-.01-.99*mark+.067*smooth(y,322,480)
        p+=tail*(.12*np.sin(.59*x+.19*z-.031*y)+.07*grain+.09)
        blaze=smooth(a+grain*1.5,10+4*np.sin(y*.11),4)*smooth(z+.63*y,790,808)
        sock=smooth(y,93+grain*4,71)*(x>0)*(z<0)
        p+=np.maximum(blaze,sock)*(1-p)
    elif kind=='sheep':
        wool=smooth(z-.23*y,230,192)*smooth(y,162,222)*smooth(y,568,500)
        p=-.79+.19*smooth(y,321,482)+1.48*wool
        p-=.35*smooth(z,433,468)
        p+=.09*np.sin(.17*z+np.cos(.11*y))*wool
    elif kind=='boar':
        p=-.16-.73*smooth(y,416,537)-.55*smooth(y,279,149)
        p+=.45*smooth(z,285,370)*smooth(y,335,266)
        p-=.53*smooth(z,392,473)
    else:
        patch=np.sin(.037*y+.011*x)+np.cos(.026*z+.019*y)+np.sin(.028*x+.015*z)
        p=.26-.96*smooth(patch+.16*grain,1.06,1.48)*smooth(z,339,208)
        p+=.24*smooth(z,355,437)
        p-=.64*smooth(z,443,459)
    return np.clip((p+noise)*(1-smooth(y,36,24))-smooth(y,36,24),-1,1)


class Hide(Groom):
    def __init__(self,v,kind):
        super().__init__()
        self.kind=kind
        x,y,z=v.T
        down=smooth(y,339,205)+smooth(-z,297,351)
        self.guides.append(np.stack([x*.003,-.71-down,-1+.94*down],1))
        self.distance.append(np.zeros(len(v)))

    def finish(self,tex,mask,coords):
        tex[:,:,2][mask]=pigment(coords,self.kind,tex[:,:,1][mask])*2.94


# Eye, nostril and lip placed on the final triangulated skin. The eyes
# face laterally, so cast from the side for each section of the lid.
class Detail(Portrait):
    def __init__(self,v,f,n,ao,kind,atlas,coat,depth):
        self.near=atlas is not None
        self.kind=kind
        self.tri=v[f[f[:,0]<coat]]
        if self.near:
            order,f,uv=atlas
            v,n,ao=v[order],n[order],ao[order]
        else:
            uv=np.stack([-np.ones(len(v)),pigment(v,kind)],1)
        self.v,self.f,self.n,self.uv=v.tolist(),f.tolist(),n.tolist(),uv.tolist()
        # Region six is the mane. Its third component feathers the hair
        # into the skin at the roots, like the portrait groom's depth map.
        ink=np.stack([ao,np.zeros(len(v)),np.zeros(len(v))],1)
        if depth is not None:
            source=order if self.near else np.arange(len(v))
            mane=source>=coat
            ink[mane,1]=6
            ink[mane,2]=depth[source[mane]-coat]
        self.ink=ink.tolist()

    def project(self,side,y,z):
        t=self.tri
        mask=(t[:,:,1].min(1)<=y)&(t[:,:,1].max(1)>=y)&(t[:,:,2].min(1)<=z)&(t[:,:,2].max(1)>=z)
        a,b,c=t[mask].transpose(1,0,2)
        u=b-a
        v=c-a
        det=u[:,1]*v[:,2]-u[:,2]*v[:,1]+1e-12
        i=((y-a[:,1])*v[:,2]-(z-a[:,2])*v[:,1])/det
        j=((z-a[:,2])*u[:,1]-(y-a[:,1])*u[:,2])/det
        return np.max((side*(a[:,0]+i*u[:,0]+j*v[:,0]))[(i>=0)&(j>=0)&(i+j<=1)],initial=0)

    def build(self):
        k=self.kind
        self.feather(k)
        for d in [-1,1]:
            if k=='horse':
                self.orbit(d,687,394,12,8,53,.32,.12,(.59,.28))
                self.nares(d,580,481,11,8,lambda u,v: self.project(d,580+v,481-u),True)
                line=[(548,491),(549,474),(558,453),(571,437)]
            elif k=='sheep':
                self.orbit(d,527,390,14,9,66,.25,.09,(.61,.28))
                self.nares(d,456,477,6,4,lambda u,v: self.project(d,456+v,477-u),True)
                line=[(442,483),(437,469),(440,449),(449,430)]
            else:
                self.orbit(d,347,354,11.5,7.4,91,.4,.15,(.44,.56))
                end=489 if k=='boar' else 460
                line=[(231,end-28),(230,end-52),(237,end-84),(249,end-103)]
                self.nares(d,262,21,9,13,lambda u,v: end+3-.01*u*u-.006*v*v)
                if k=='boar':
                    rings=[]
                    for x,y,z,r in [(30,242,399,13),(51,251,412,10),(63,265,413,7),(67,283,410,4),(66,299,405,.35)]:
                        rings.append([([d*x+r*np.cos(t),y,z+r*np.sin(t)],[0,0],0)
                                      for t in np.linspace(0,2*np.pi,8,endpoint=False)])
                    self.strip(rings,5,True)
            pts=np.vstack([np.linspace(a,b,5 if self.near else 2,endpoint=False) for a,b in zip(line,line[1:])])
            self.lips(d,pts,3.6,True)
        return self


def bake(kind):
    w=Wax()
    w.step=3
    w.origin=np.array([-210,-30,-510])
    w.field=np.full((354,276,141),180,dtype='f')
    legs(w,kind)
    if kind=='horse':
        horse(w)
    elif kind=='sheep':
        ewe(w)
    else:
        swine(w,kind=='boar')
    w.field=ndimage.gaussian_filter(w.field,.77)
    w.extract()
    levels=[]
    for budget in [9010,1740]:
        v,f,n=w.reduce(budget)
        ao=ambient(w,v,n)
        coat,depth=len(v),None
        hide=Hide(v,kind)
        if kind=='horse':
            hair,tri,normal,flow,depth=groom_mane(w,2380 if budget>2000 else 510)
            hide.guides.append(flow)
            hide.distance.append(depth*7)
            f=np.vstack([f,tri+len(v)])
            v=np.vstack([v,hair])
            n=np.vstack([n,normal])
            ao=np.r_[ao,.43*(1-depth)]
            # Lengthen the cannon and forearm while retaining the hoof angle.
            v[:,1]+=54*smooth(v[:,1],56,293)
        atlas=hide.unwrap(OUT/(kind+'.webp'),v/1000,n,f,0) if budget>2000 else None
        levels.append(Detail(v,f,n,ao,kind,atlas,coat,depth).build())
    save(kind,levels)


if __name__=='__main__':
    for kind in sys.argv[1:] or ['horse','pig','boar','sheep']:
        bake(kind)
