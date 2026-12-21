"""Bake both relief maps and their matching meshes offline. See docs/trajan-relief.md."""
from pathlib import Path
import json
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, zoom

SRC = Path(__file__).resolve().parent / 'trajan'
CACHE = SRC.parent / '.cache'
OUT = SRC.parents[1] / 'public/models/trajan'


def modelled_height(session, tile):
    """Remove the camera's slope and pool independent estimates of projecting forms."""
    w, h = tile.size
    size = (518, 518) if w < 500 else (770, 420) if w < 1000 else (980, 252)
    a = np.asarray(tile.resize(size), dtype='f') / 255
    a = np.clip(.55 + 2.7 * (a - a.mean()), 0, 1)
    a = (a[..., None] - [.485, .456, .406]) / [.229, .224, .225]
    y, x = np.mgrid[:h, :w]
    plane = np.stack([y.ravel(), x.ravel(), np.ones(w*h)], 1)
    estimates = []
    # Camera perspective and the model's upright-scene prior are strong enough
    # to make the foot of the panel swell towards us more than any of the heads.
    for turn in [0, 2, 1, 3]:
        tensor = np.rot90(a, turn).transpose(2, 0, 1)[None].astype('float32')
        d = session.run(None, {session.get_inputs()[0].name: tensor})[0].squeeze()
        d = np.asarray(Image.fromarray(np.rot90(d, -turn)).resize((w, h)))
        fit = np.linalg.lstsq(plane, d.ravel(), rcond=None)[0]
        d = d - (plane @ fit).reshape(h, w)
        d -= blur(d, 20)
        estimates.append(np.clip(d / np.std(d), -3, 3))
    return np.mean(estimates, axis=0)


def round_forms(z, projection, framed):
    # Round the coarse silhouette without blurring the fine tool marks in
    # the lighting atlas. Attic panels have half as many samples per metre.
    rows, cols = np.subtract(z.shape, 1)
    span = 255 / (projection * 1000)  # encoded steps per millimetre
    soft = blur(z.astype(float), .74 if framed else .68)
    if not framed:
        return np.rint(soft).astype('uint8')
    soft[[0, -1], :] = soft[:, [0, -1]] = 0
    # Enforce a slope limit along the actual mesh edges. Move neighbouring
    # samples together around their mean, preserving mass in the broad forms.
    dx, dy = (4500/cols, 2800/rows) if cols == 52 else (2200/cols, 2580/rows)
    for _ in range(24):
        for grid, step in ((soft, dx), (soft.T, dy)):
            jump = np.diff(grid, axis=1)
            cap = span * min(86, .93 * step)
            shift = (jump - np.clip(jump, -cap, cap)) * .5
            grid[:, :-1] += shift
            grid[:, 1:] -= shift
            grid[:, [0, -1]] = 0
    return np.rint(soft).astype('uint8')


def carve(tile, estimate, columns, rows, projection, framed):
    h, w = estimate.shape
    depth = np.clip(.44 + .24 * estimate, 0, 1)
    # Worn ridges and small grooves from high frequencies only. Limit this
    # contribution to 18 mm even in the strongest photographic shadows.
    lum = np.asarray(tile, dtype='f') / 255
    incisions = blur(lum, .5) - blur(lum, 5)
    cut = .018 * np.tanh(incisions * (18 if framed else 8))
    stone = blur(depth, 1.45) * projection
    if framed:
        y, x = np.mgrid[:h, :w]
        edge = np.minimum(np.minimum(y, h-1-y), np.minimum(x, w-1-x))
        t = np.clip((edge-6) / 14, 0, 1)
        stone *= t*t*(3-2*t)
    # Approximately one centimetre per pixel. Bake slopes in the original
    # plane of the slab so the same lighting detail survives mesh reduction.
    dy, dx = np.gradient(blur(stone, .85) + blur(cut,.53), .011, .010)
    lengths = np.sqrt(1 + dx*dx + dy*dy)
    # Relative height at three radii distinguishes rubbed ridges from recesses.
    # Keep the intermediate values linear through WebP and KTX2.
    cavity = .70 + (stone - blur(stone, 11)) * 1.6 + (stone - blur(stone, 3)) * 3
    cavity += incisions * (4.25 if framed else 1.4)
    pack = np.stack([.5-.5*dx/lengths, .5+.5*dy/lengths, cavity], axis=2)
    # Filter before sampling the coarser mesh. Seat the rim under the frame.
    z = zoom(blur(stone, 2.45), ((rows+1)/h, (columns+1)/w), order=1)
    z = np.rint(np.clip(z / projection, 0, 1)*255).astype('uint8')
    if framed:
        z[[0, -1], :] = z[:, [0, -1]] = 0
    z = round_forms(z, projection, framed)
    return np.rint(np.clip(pack, 0, 1)*255).astype('uint8'), z.ravel().tolist()


def bake(model):
    CACHE.mkdir(exist_ok=True)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 3
    opts.inter_op_num_threads = 1
    session = ort.InferenceSession(model, opts, providers=['CPUExecutionProvider'])
    for name in ['reliefs', 'order']:
        fields = []
        atlas = Image.open(SRC / (name+'.webp')).convert('L')
        packed = Image.new('RGB', atlas.size)
        panels = name == 'reliefs'
        slots = [f['slot'] for f in json.loads((OUT/'sources.json').read_text())] if panels else ['city', 'country']
        for i, slot in enumerate(slots):
            print(slot, flush=True)
            passage = slot.startswith('passage')
            x, y, w, h = (i % 4)*256+4, (i//4)*256+4, 248, 248
            cols, rows = (40, 40) if 'lower' in slot else (20, 20)
            if passage:
                x, w = (i-12)*512+4, 504
                cols, rows = 52, 32
            if not panels:
                x, y, w, h = 0, i*256, 1024, 256
                cols, rows = 112, 26
            tile = atlas.crop((x, y, x+w, y+h))
            estimate = modelled_height(session, tile)
            data, heights = carve(tile, estimate, cols, rows, .31 if panels else .175, panels)
            if panels:
                data = np.pad(data, ((4, 4), (4, 4), (0, 0)), mode='edge')
                fields.append(dict(slot=slot, rect=[x,y,w,h], cols=cols, rows=rows, depth=heights))
            else:
                fields.append(heights)
            packed.paste(Image.fromarray(data), (x-4, y-4) if panels else (x, y))
        # Feed UASTC from the original linear RGB. WebP chroma subsampling
        # is acceptable for the fallback but must not be applied twice.
        packed.save(CACHE/('trajan-'+name+'.png'))
        packed.save(OUT/(name+'.webp'), quality=95, method=6)
        (OUT/('panels.json' if panels else 'order.json')).write_text(json.dumps(fields, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    bake(sys.argv[1])
