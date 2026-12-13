"""Bake reconstructed inner frontages. Run from repo root with Shapely 2.x."""
import json, subprocess
from pathlib import Path
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union
from shapely import get_parts

# Reproduce the traced occupancy, including the fixed doors and landmark courts.
query = """
import {layoutTown} from './src/benevento/layout.ts';
import {WALL700} from './src/benevento/geo.ts';
import {SITES,GATES,siteToWorld} from './src/benevento/sites.ts';
const {lots,streets,plots}=layoutTown(700,true);
console.log(JSON.stringify({
 wall:WALL700,
 houses:lots.map(l=>[l.id,l.c.map(p=>p.toArray()),!!l.explore]),
 streets:streets.map(s=>s.kind==='lane'?s.pts.map(p=>p.toArray()):null),
 yards:plots.map(p=>p.kind==='verge'?null:p.pts),
 gates:Object.fromEntries(GATES.map(g=>[g.id,g.at])),
 sites:Object.values(SITES).filter(s=>s.reserve||s.clear).map(s=>s.reserve?s.reserve.map(p=>siteToWorld(s,...p)):[s.x,s.z,s.clear]),
}));
"""
data = json.loads(subprocess.check_output(['node','--import','tsx','--input-type=module','-e',query]))
from shapely.ops import substring, nearest_points
roads=json.loads(Path('tools/benevento/corso.json').read_text())
def trace(i):
    return next(r['pts'] for r in roads if r['osm']==i)

# The modern carriageway meets the perimeter north of the game gate.
# Join it at Mazzella. Ease past the chapel and market stalls on the
# north side of the same street. The last approach returns to Summa.
axis=[data['gates']['laurentii'],[-359,-311.5],[-344,-315.5]]
axis.extend(trace(59337622)[1:])
for r in roads[1:]:
    if r['axis']: axis.extend(r['pts'][1:])
offset={-147.61:-3,-142.32:-4,-138.89:-4,-119.86:-5,-48.2:-6.5,-25.77:-6.5,-3.48:-2,603.62:4.8}
axis=[[x,z+offset.get(x,0)] for x,z in axis[:-2]]+[data['gates']['summa']]
spine=LineString(axis).simplify(.55)
wall=Polygon(data['wall']).buffer(0)
protected=[]
for s in data['sites']:
    protected.append(Point(*s[:2]).buffer(s[2]+1) if isinstance(s[0],float|int) else Polygon(s).buffer(2))
for i,pts,door in data['houses']:
    if door: protected.append(Polygon(pts).buffer(4.8))
court = Polygon([(381,-250),(670,-250),(670,9),(381,-82)])
interior=wall.buffer(-8).difference(court).difference(unary_union(protected))
# Choose the parts of side streets which reach the corso, preserving
# old junctions wherever possible. No through routes across precincts.
old=[LineString(p) for p in data['streets'][1:] if p and len(p)>1]
network=unary_union(old)
# Follow the inherited spaces between buildings. At roughly 11 m
# intervals, score paths through the original lots and along existing
# lanes. Changing direction abruptly costs more than a gradual bend.
solid = unary_union([Polygon(pts).buffer(0) for _,pts,_ in data['houses']])
from shapely.strtree import STRtree
lanes = STRtree(old)
edges = [Polygon(pts).boundary for pts in data['yards'] if pts]
boundaries = STRtree(edges)
def follow_frontages(line):
    n = max(2, round(line.length/11))
    pitch = line.length/n
    def sample(i, offset):
        s = i*pitch
        p = line.interpolate(s)
        a = line.interpolate(max(0,s-4))
        b = line.interpolate(s+4)
        length = a.distance(b)
        return (p.x - (b.y-a.y)*offset/length, p.y + (b.x-a.x)*offset/length)
    def cost(pt, offset):
        p = Point(pt)
        if not interior.covers(p): return 1e6
        gap = max(0, 2.5-p.distance(solid))
        nearest = old[lanes.nearest(p)]
        edge = edges[boundaries.nearest(p)]
        # Yards often preserve a long party line even where a room has fallen.
        return (1.3*gap**2 + .86*min(p.distance(nearest),10)
                + .55*min(p.distance(edge),9) + .044*offset**2)
    states = {(0,0):(0,[0])}
    for i in range(1,n+1):
        options = {}
        for off in (range(-6,7) if i<n else [0]):
            score = cost(sample(i,off),off) if i<n else 0
            for (a,b),(v,path) in states.items():
                if abs(off-b)>pitch*.38: continue
                value = v + score + .048*(off-b)**2 + .11*(a-2*b+off)**2
                if (b,off) not in options or value < options[b,off][0]:
                    options[b,off] = (value,path+[off])
        states=options
    offsets=min(states.values())[1]
    # Soften the shoulder of each bend but keep the two junctions exact.
    controls=[sample(i,o) for i,o in enumerate(offsets)]
    result=[controls[0]]
    for a,b,c in zip(controls,controls[1:],controls[2:]):
        result.extend([tuple(.23*u+.77*v for u,v in zip(a,b)),tuple(.77*u+.23*v for u,v in zip(b,c))])
    result.append(controls[-1])
    curved=LineString(result).simplify(.27)
    return curved if curved.is_simple and interior.buffer(.02).covers(curved) else line

branches=[]
for r in roads:
    if r['axis'] or r['osm'] in [373866357,59535317,4260545,107417371,107417376]:continue
    line=LineString(r['pts'])
    if spine.distance(Point(line.coords[-1]))<spine.distance(Point(line.coords[0])):line=line.reverse()
    start=nearest_points(spine,Point(line.coords[0]))[0]
    if start.distance(Point(line.coords[0]))>9:continue
    line=LineString([start,*line.coords[1:]]).simplify(1.3)
    parts=[l for l in get_parts(line.intersection(interior)) if l.distance(start)<.1 and l.length>18]
    if not parts:continue
    line=parts[0]
    if line.coords[0]!=start.coords[0]:line=line.reverse()
    options=[line.project(p) for p in get_parts(line.intersection(network)) if p.geom_type=='Point' and line.project(p)>20]
    if options:line=substring(line,0,max(options))
    elif line.length<31:continue
    branches.append([r['osm'],follow_frontages(line)])
# Clip only the parcels touched by these corridors. Preserve their bends,
# oblique party walls, depths and yards. Skip unusable slivers.
ways=unary_union([a for _,a in branches])
cut=spine.buffer(3.9,join_style='mitre').union(ways.buffer(2.12,join_style='mitre'))
edits=[]
for i,pts in enumerate(data['streets']):
    if not i or not pts:continue
    line=LineString(pts)
    if line.intersects(cut):
        parts=[]
        for seg in get_parts(line.difference(cut)):
            if seg.length<4:continue
            ps=list(seg.coords)
            for k in (0,-1):
                if Point(ps[k]).distance(cut.boundary)<.01:
                    ps[k]=nearest_points(Point(ps[k]),unary_union([ways,spine]))[1].coords[0]
            parts.append(ps)
        edits.append([i,parts])
def pieces(p):
    for q in get_parts(p.difference(cut)):
        if q.geom_type!='Polygon' or q.is_empty or q.interiors: continue
        yield q.simplify(.22)
lots=[]
for i,pts,door in data['houses']:
    p=Polygon(pts).buffer(0)
    if door or not cut.intersects(p):continue
    keep=[]
    for q in pieces(p):
        if q.area<26 or q.buffer(-1.9).is_empty:continue
        # A new street edge can serve as a door if there is room behind it.
        pts=list(q.exterior.coords)[:-1]
        if q.exterior.is_ccw:pts.reverse()
        best=0
        front=None
        for j,a in enumerate(pts):
            edge=LineString([a,pts[(j+1)%len(pts)]])
            mid=edge.centroid
            score=edge.length
            if score<3.7 or mid.distance(cut.boundary)>.28:continue
            if score>best:best,front=score,j
        if front!=None:pts=pts[front:]+pts[:front]
        keep.append([pts,front!=None])
    lots.append([i,keep])
yards=[]
for i,pts in enumerate(data['yards']):
    if not pts:continue
    p=Polygon(pts).buffer(0)
    if cut.intersects(p):
        yards.append([i,[list(q.exterior.coords)[:-1] for q in pieces(p) if q.area>35 and not q.buffer(-1.75).is_empty]])
def compact(x):
    if isinstance(x,float):return round(x,3)
    if isinstance(x,(list,tuple)):return [compact(i) for i in x]
    return x
out=dict(spine=list(spine.coords),branches=[[k,list(l.coords)] for k,l in branches],lanes=edits,lots=lots,yards=yards)
print({k:len(v) for k,v in out.items()},'retained',sum(len(k) for _,k in lots),sum(len(k) for _,k in yards))
print('Spine',spine.length,'side streets',ways.length)
Path('src/benevento/blocks.json').write_text('{\n'+',\n'.join('"'+k+'":'+json.dumps(compact(v),separators=(',',':')) for k,v in out.items())+'\n}\n')
