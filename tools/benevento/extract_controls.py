"""Extract map controls from OSM API 0.6 tiles (REGISTRATION.md). Run from repo root."""
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

import numpy as np

HERE = Path(__file__).resolve().parent
LANDMARKS = {
    122652341: 'arcusTraiani', 188278621: 'sanctusHilarius', 192771155: 'hortusSophiae',
    248001579: 'panaro', 480370253: 'castellumAquae', 481681527: 'necropolis',
    228398604: 'episcopium', 228486757: 'arcusSacramenti', 249341737: 'turrisCatenae',
    373759270: 'amphitheatrum', 423501738: 'sanctusModestus', 249341735: 'pontesLeprosus',
    59431415: 'pontesOnuphrii', 373734810: 'quadraginta',
}
WALLS = [189132723,249018907,249335995,249335996,249341727,249341731,
         423814392,423877328,373759266,373786220,423710852,544725663]
THEATRE = 373842941

def project(lon, lat):
    return ((lon-14.7745)*111320*math.cos(math.radians(41.1305)), (41.1305-lat)*110574)

def circle(p):
    # Linear least squares of (x-cx)^2 + (z-cz)^2 = R^2.
    x, z, k = np.linalg.lstsq(np.c_[2*p,np.ones(len(p))],np.sum(p*p,axis=1),rcond=None)[0]
    axis = np.arctan2(p[[0,-1],1]-z,p[[0,-1],0]-x).mean()
    print(f'orchestra ({x:.2f}, {z:.2f}) m, radius {math.sqrt(k+x*x+z*z):.2f} m, rot {-axis:.3f}')

ways = {}
for path in [*sys.argv[1:], 'docs/benevento/towers/source.osm']:
    root = ET.parse(path).getroot()
    nodes = {n.get('id'):(float(n.get('lon')),float(n.get('lat'))) for n in root.findall('node')}
    for n in root.findall('way'):
        key = int(n.get('id'))
        if key in LANDMARKS or key in WALLS or key == THEATRE:
            ways[key] = [nodes[q.get('ref')] for q in n.findall('nd')]

cavea = np.array([project(*p) for p in ways[THEATRE]])
circle(cavea[30:46])
circle(cavea[:12])

survey = {key:[[round(y,3) for y in project(*point)] for point in ways[key]] for key in WALLS}
controls = {}
for key, name in LANDMARKS.items():
    v = ways[key]
    if v[0] == v[-1]:
        v = v[:-1]
    lon, lat = (round(sum(axis)/len(v),8) for axis in zip(*v))
    controls[name] = dict(way=key,lon=lon,lat=lat)
(HERE/'curtain-survey.json').write_text(json.dumps(survey,separators=(',',':'))+'\n')
(HERE/'landmark-controls.json').write_text(json.dumps(controls,indent=2)+'\n')
