"""Fit reusable Roman rooms to existing street edges. From repo root, Shapely 2."""
from collections import Counter, defaultdict
import base64
import json
import math
from pathlib import Path
import random
import subprocess
from shapely import LineString, Polygon, Point, STRtree, prepare
from shapely.ops import linemerge

query = """
import {layoutTown} from './src/benevento/layout.ts';
import {WALL700} from './src/benevento/geo.ts';
import {SITES,GATES,siteToWorld} from './src/benevento/sites.ts';
import {ranges} from './src/benevento/plotfill.ts';
const {lots,streets,plots,wells,r}=layoutTown(700,false,false);
console.log(JSON.stringify({
 wall:WALL700, wells, grid:Buffer.from(r.grid).toString("base64"),origin:[r.x0,r.z0,r.nx],
 houses:lots.map(l=>[l.c.map(p=>p.toArray()),!!l.explore]),
 lanes:streets.filter(s=>s.kind==='lane').map(s=>[s.reference,s.w,s.pts.map(p=>p.toArray())]),
 yards:plots.filter(p=>p.farm||ranges.some(a=>p.seed===a[0])||
 ['vinea','stabulum','cortis','hortulus','calcaria','coemeterium'].includes(p.kind)).map(p=>p.pts),
 gates:GATES.map(g=>g.at),
 sites:Object.values(SITES).filter(s=>s.reserve||s.clear).map(s=>s.reserve?s.reserve.map(p=>siteToWorld(s,...p)):[s.x,s.z,s.clear]),
}));
"""
data = json.loads(subprocess.check_output(['node','--import','tsx','--input-type=module','-e',query]))
town = Polygon(data['wall']).buffer(0).buffer(-10)
prepare(town)
fixed = [Polygon(p).buffer(4.5 if door else 1.57) for p,door in data['houses']]
fixed += [Polygon(p).buffer(1.25) for p in data['yards'] if len(p)>=3]
fixed += [Point(p).buffer(13) for p in data['gates']]
# The layout's 'squares' include every wide street midpoint considered for
# a well. Only the actual wells and the monument precincts need a plaza.
fixed += [Point(p['x'],p['z']).buffer(3.5) for p in data['wells']]
fixed += [Point(201.6,-125.1).buffer(4)]
for p in data['sites']:
    fixed.append(Polygon(p).buffer(3) if isinstance(p[0],list) else Point(p[:2]).buffer(p[2]+3))
lanes, minor = [], []
for ref,w,p in data['lanes']:
    if len(p)<2:
        continue
    line = LineString(p)
    fixed.append(line.buffer(3.65 if ref==0 else 2.05 if ref else max(1.20,min(1.77,w/2))))
    if ref is None:
        minor.append(line)
    else:
        lanes.append((ref,line))
lanes.sort(key=lambda p:p[0])
axis = lanes[0][1]
lanes += [(None,l) for l in sorted(linemerge(minor).geoms,key=lambda l:-l.length) if l.length>8]
obstacles = STRtree(fixed)
local = defaultdict(list)
rng = random.Random(700)
rows = []


def attempt(lane, ref, t, side, deep, size, aligned):
    a,b = lane.interpolate(t-3), lane.interpolate(t+3)
    angle = math.atan2(b.y-a.y,b.x-a.x)
    p = lane.interpolate(t)
    if not town.contains(p) or (p.x>370 and p.y < .31*(p.x-508)-33):
        return 0
    station = axis.project(p)
    foot = axis.interpolate(station)
    forum = math.hypot(p.x+55,p.y+145)<86
    north = p.y<foot.y
    # The ridge bends. Use the direction along a stretch of the Appia,
    # not a new angle at each kink in a lane. Before trying a residual
    # oblique plot, try the local longitudinal and transverse divisions.
    A,B = axis.interpolate(max(0,station-70)),axis.interpolate(station+70)
    delta = math.remainder(math.atan2(B.y-A.y,B.x-A.x)-angle,math.pi/2)
    if ref is None:
        if aligned:
            angle += delta*.98
        elif abs(delta)<.21:
            return 0
    elif not aligned:
        return 0
    elif ref and abs(delta)<.25:
        angle += delta*.77
    u,v = math.cos(angle)*side,math.sin(angle)*side
    ry = math.atan2(-v,u)
    offsets = [3.86,5.7,8.3] if ref==0 else [2.18,3.94,6.85] if ref is None else [2.54,4.9,7.4]
    if size>=3:
        offsets=offsets[:2]
    # Give complete court ranges first choice of the street edge. A
    # shallower range still fits above the terrace or behind a side lane.
    depths = [10.58,9.46,7.9] if deep else [4.58] if size>1 else [5.3,4.23]
    for offset in offsets:
        for d in depths:
            n = size
            bay = 6.69 if size==4 else 6.58 if size==3 else 6.88 if size==2 else 5.39
            half = n*bay/2
            if half>min(t,lane.length-t)+(10 if size>=3 else 5):
                continue
            x,z = p.x+v*(offset+d/2), p.y-u*(offset+d/2)
            if x>370 and z<.31*(x-508)-33:
                continue
            k = int(x//48), int(z//48)
            near = local[k]
            if any((x-X)**2+(z-Z)**2<(d/2+D/2+1.72)**2 for X,Z,D,_ in near):
                continue
            box = Polygon([(x+u*i-v*j,z+v*i+u*j) for i,j in
                           [(-half,-d/2),(half,-d/2),(half,d/2),(-half,d/2)]])
            if not town.contains(box) or len(obstacles.query(box,predicate='intersects')):
                continue
            if any(bound.intersects(box) for _,_,_,bound in near):
                continue
            # Extend to neighbouring properties, leaving a passage. A long
            # shopfront need not break up just because the lane bends.
            left,right = -half,half
            for sign in (-1,1):
                while right-left<32.9:
                    a,b = (left-.81,right) if sign<0 else (left,right+.81)
                    more = Polygon([(x+u*i-v*j,z+v*i+u*j) for i,j in
                                    [(a,-d/2),(b,-d/2),(b,d/2),(a,d/2)]])
                    if not town.contains(more) or len(obstacles.query(more,predicate='intersects')):
                        break
                    if any(bound.intersects(more) for _,_,_,bound in near):
                        break
                    left,right,box = a,b,more
            # Deepen the rear court until the adjacent range or a protected
            # yard intervenes. Keep the threshold line fixed at the street.
            while d+.65<=10.61:
                more = Polygon([(x+u*i-v*j,z+v*i+u*j) for i,j in
                                [(left,-d/2-.65),(right,-d/2-.65),(right,d/2),(left,d/2)]])
                if not town.contains(more) or len(obstacles.query(more,predicate='intersects')):
                    break
                if any(bound.intersects(more) for _,_,_,bound in near):
                    break
                x,z,d,box=x+v*.325,z-u*.325,d+.65,more
            x,z = x+u*(left+right)/2,z+v*(left+right)/2
            k = int(x//48), int(z//48)
            n = max(n,round((right-left)/8.25))
            bay = (right-left)/n
            district = 'corso' if ref==0 else 'forum' if forum else 'calore' if north else 'yards'
            occupied = {'corso':.93,'forum':.73,'calore':.58,'yards':.55}[district]
            if ref is not None:
                occupied = max(.78,occupied)
            lived = min(n,int(n*occupied+rng.uniform(-.5,1.5)))
            if n==1:
                lived=1
            row = [round(x,3),round(z,3),round(ry,6),round(bay,3),round(d,3),n,
                   max(0,lived)*rng.choice([-1,1]),district]
            rows.append(row)
            boundary = box.buffer(1.67)
            for i in range(k[0]-1,k[0]+2):
                for j in range(k[1]-1,k[1]+2):
                    local[i,j].append((x,z,d,boundary))
            return half+5.95
    return 0


# Prioritise the full street blocks, then place the small infill.
for size,deep,aligned in [
    (4,True,True),(3,True,True),(4,False,True),(3,False,True),(2,True,True),
    (4,True,False),(3,True,False),(2,True,False),(2,False,True),
    (4,False,False),(3,False,False),(2,False,False),(1,False,True),(1,False,False)
]:
    for ref,line in lanes:
        if size==1 and ref is None and line.length<20:
            continue
        if size>=3 and line.length<10:
            continue
        for side in (-1,1):
            t = min(line.length*.5,size*3.94)
            while t<line.length-2:
                t += attempt(line,ref,t,side,deep,size,aligned) or (1.04 if ref is not None else 1.73)
# Some precincts and stairs exist only in the half-metre occupancy raster.
# Check across the fronts, including each approach, before writing the plan.
grid = base64.b64decode(data['grid'])
x0,z0,nx = data['origin']
def unreserved(row):
    x,z,ry,w,d,n,*_ = row
    c,s = math.cos(ry),math.sin(ry)
    for i in range(-math.ceil(n*w*2),math.ceil(n*w*2)+1):
        for j in range(-math.ceil(2*d),math.ceil(2*d)+6):
            X = int((x-x0)*2+(i*c+j*s)*.5)
            Z = int((z-z0)*2+(j*c-i*s)*.5)
            if grid[Z*nx+X] in [2,3,4]:
                return False
    return True
rows = list(filter(unreserved,rows))
counts = Counter()
for row in rows:
    counts[row[-1]]+=row[5]
print(len(rows),'ranges',counts,sum(abs(r[6]) for r in rows),'repaired bays')
Path('src/benevento/frontages.json').write_text('[\n'+',\n'.join(json.dumps(r) for r in rows)+'\n]\n')
