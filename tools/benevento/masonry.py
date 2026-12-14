"""Rebuild the three seamless relief maps. Run with NumPy, SciPy and Pillow.
R,G = tangent normal xy, B = kiln/stone colour index, A = relief.
The dimensions and pigments are art direction. See docs/benevento/MASONRY.md.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parents[2] / 'public/textures'


def bake(name, seed, rows, cols, joint, radius, lift):
    rng = np.random.default_rng(seed)
    ashlar = name == 'socle'
    diamond = name == 'tufelli'
    h, w = (256 if ashlar else 512), 512
    y, x = np.mgrid[:h, :w].astype(float)

    def blur(z, sigma):
        return gaussian_filter(z, sigma, mode='wrap')

    def noise(sigma):
        z = blur(rng.normal(size=x.shape), sigma)
        return z / z.std()

    # All noise and distances wrap at the tile boundaries. Shifts shared
    # by neighbours bend a whole bed before individual pieces are dressed.
    def drift():
        return .44*noise(16) + .3*noise(4) + .22*noise(1.2) + .09*noise(.42)
    if ashlar or diamond:
        x += drift() * (3.8 if ashlar else 1.5)
        y += drift() * (2.4 if ashlar else 1.1)
    if diamond:
        # Both diagonals advance an integer number of cells over one tile.
        x, y = (x+y)*.5, (y-x)*.5
        h_period = w_period = w*.5
    else:
        h_period, w_period = h, w
    r = (y / h_period * rows)
    row = np.floor(r).astype(int) % rows
    v = (r % 1 - .5) * (h_period / rows)
    face = np.zeros_like(x)
    hue = np.zeros_like(x)
    for j in range(rows):
        mask = row == j
        n = cols if diamond else cols + rng.integers(-1, 2)
        widths = rng.uniform(.60 if ashlar else .76, 1.31, n) if not diamond else rng.uniform(.96, 1.04, n)
        widths *= w_period / widths.sum()
        ends = np.cumsum(widths)
        offset = rng.uniform(-1, 1) * (.65 if diamond else w*.35)
        u = (x[mask] + offset) % w_period
        k = np.searchsorted(ends, u)
        a = widths[k] * .5
        b = h_period / (2*rows)
        u -= ends[k] - a
        t = v[mask]
        def rand(low, high):
            return rng.uniform(low, high, n)[k]
        # Oblique cuts, rounded knocks, occasional missing arrises.
        u += t * rand(-.18, .18)
        # Brick beds stay horizontal. Only vary their joint width and wear.
        if ashlar or diamond:
            t = t + u/a * rand(-.8,.8)
        du, dv = a - abs(u), b - abs(t)
        rad = radius * rand(.22, 1.65)
        dist = np.minimum(du+dv-rad, np.minimum(du,dv))
        dist -= joint*rand(.58,1.22)
        crown = np.clip(dist/(2*joint+.9), 0, 1)
        crown = 1 - (1-crown)**2
        face[mask] = crown * (rand(.72,1.05) + .11*dist/b + u/a*rand(-.084,.084))
        hue[mask] = rand(.06,.95)
    # Lime in the joints lies below the weathered arrises. Broad scours
    # knock out patches across several units without introducing gaps.
    grain = .029*noise(.62)+.037*noise(2)+.036*noise(7)
    pits = np.clip(noise(2.2)-1.65,0,1)
    face = blur(face,.54)
    z = blur(.17 + .62*face + grain - .14*pits,.36)
    pigment = .5 + (hue-.5)*np.minimum(1,face*2) + 1.15*grain + .066*noise(11)
    dx = (np.roll(z,1,1)-np.roll(z,-1,1))*lift
    dy = (np.roll(z,-1,0)-np.roll(z,1,0))*lift
    inv = .5/np.sqrt(1+dx*dx+dy*dy)
    rgba = np.stack([.5+dx*inv,.5+dy*inv,pigment,z],axis=-1)
    data = np.rint(255*np.clip(rgba,.04,.98)).astype(np.uint8)
    Image.fromarray(data).save(OUT/(name+'.png'),optimize=True)


if __name__ == '__main__':
    bake('lateres', 903, 32, 9, 1.36, 2.2, 1.67)
    bake('tufelli', 294, 14, 14, 1.05, 3.4, 1.94)
    bake('socle', 514, 5, 6, 1.2, 10.8, 2.38)
