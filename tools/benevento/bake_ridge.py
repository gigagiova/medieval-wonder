"""Sample the Regione Campania DTM in the game frame. Python 3, GDAL, NumPy.

See docs/benevento/TERRAIN.md for the 2020 survey source and native sheet.
No terrain filters, vertical adjustments, river carving or boundary blending.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import math

import numpy as np
from osgeo import gdal, osr

gdal.UseExceptions()
ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / 'docs/benevento/terrain-audit'
MAP = ROOT / 'src/benevento/geo.json'
STEP = 5
SCALE = 100
SHEET = AUDIT / 'ridge/campania.tif'


def raster(path, lon, lat):
    dataset = gdal.Open(str(path))
    assert dataset.GetSpatialRef().GetAuthorityCode(None) == "7792"
    assert dataset.GetGeoTransform()[1::4] == (STEP, -STEP)
    src = osr.SpatialReference()
    src.ImportFromEPSG(4326)
    dst = dataset.GetSpatialRef()
    for crs in [src,dst]:
        crs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    transform = osr.CoordinateTransformation(src,dst)
    xy = np.asarray(transform.TransformPoints(np.column_stack((lon.ravel(),lat.ravel()))))
    a,b,c,d,e,f = gdal.InvGeoTransform(dataset.GetGeoTransform())
    # GDAL returns coordinates of pixel corners. Samples are at centres.
    i = a + b*xy[:,0] + c*xy[:,1] - .5
    j = d + e*xy[:,0] + f*xy[:,1] - .5
    image = dataset.ReadAsArray().astype(float)
    assert np.isfinite(image).all() and (image!=dataset.GetRasterBand(1).GetNoDataValue()).all()
    assert 0 <= i.min() and i.max() < image.shape[1]-1
    assert 0 <= j.min() and j.max() < image.shape[0]-1
    p = i.astype(int)
    q = j.astype(int)
    u,v = i-p,j-q
    interp = ((1-u)*(1-v)*image[q,p] + u*(1-v)*image[q,p+1] +
              (1-u)*v*image[q+1,p] + u*v*image[q+1,p+1])
    return interp.reshape(lon.shape)


def build(frame):
    # Include Cellarulo and both mapped rivers in the surveyed area.
    x,z = np.meshgrid(np.arange(-1620,1081,STEP), np.arange(-1120,771,STEP))
    lon = frame['lon0'] + x/(111320*math.cos(math.radians(frame['lat0'])))
    lat = frame['lat0'] - z/110574
    heights = raster(SHEET,lon,lat)
    cm = np.rint(heights*SCALE)
    assert np.isfinite(cm).all() and cm.min() > 0 and cm.max() < 32768
    packed = cm.astype('<i2').tobytes()
    print('shape',cm.shape,'range',cm.min()/SCALE,cm.max()/SCALE,'m')
    print('height SHA-256',hashlib.sha256(packed).hexdigest())
    return dict(x0=int(x.min()),z0=int(z.min()),step=STEP,nx=x.shape[1],nz=x.shape[0],
                unitsPerMetre=SCALE,dm=base64.b64encode(packed).decode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply',action='store_true')
    args = parser.parse_args()
    source = MAP.read_text()
    geo = json.loads(source)
    grid = build(geo['frame'])
    if args.apply:
        old = json.dumps(geo['terrain'],separators=(',',':'))
        assert source.count(old)==1
        result = source.replace(old,json.dumps(grid,separators=(',',':')))
        assert json.loads(result)==dict(geo,terrain=grid)
        assert MAP.read_text()==source
        MAP.write_text(result)
    elif geo['terrain']!=grid:
        raise SystemExit('Baked grid differs from source. Run with --apply to update.')
    else:
        print('All elevation samples match the working grid.')
