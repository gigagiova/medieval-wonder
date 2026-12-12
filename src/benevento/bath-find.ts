import * as T from 'three';
import { rng, type Builder } from '../builder';
import { displacePositions } from '../displace';
import { lucerna } from '../lights';
import { withAtmos } from '../npc/rig';
import { markReadable } from './readables';

const x = -23.1,
  z = 28.7;
const tau = 2 * Math.PI;
const charcoal = '#211d26',
  shell = '#f3deb7',
  oxblood = '#903d2c',
  ochre = '#e2934e';

// A polychrome marine emblema. Draw the cartoon just once, then cut the
// stones in concentric courses round the border and bent rows in the field.
function pavement() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.translate(256, 256);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const disc = (u: number, v: number, w: number, h: number, colour: string, tilt = 0) => {
    c.beginPath();
    c.ellipse(u, v, w, h, tilt, 0, tau);
    c.fillStyle = colour;
    c.fill();
  };
  const line = (d: string, colour: string, w: number) => {
    c.strokeStyle = colour;
    c.lineWidth = w;
    c.stroke(new Path2D(d));
  };
  const rand = rng(9284);
  disc(0, 0, 249, 249, charcoal);
  disc(0, 0, 242, 242, shell);
  disc(0, 0, 235, 235, oxblood);
  disc(0, 0, 229, 229, charcoal);
  // Interlocking waves, with a pale spiral cut into each crest.
  for (let j = 0; j < 24; j++) {
    line('M-31 -210 Q-22 -229 1 -224 C29 -219 13 -194 -1 -204 Q-9 -210 1 -214', shell, 8);
    c.rotate(tau / 24);
  }
  disc(0, 0, 196, 196, ochre);
  disc(0, 0, 191, 191, charcoal);
  disc(0, 0, 184, 184, '#d3c69e');
  for (let j = 0; j < 92; j++) {
    const u = 340 * rand() - 170,
      v = 340 * rand() - 170;
    if (Math.hypot(u, v) < 165) disc(u, v, 5 + rand() * 13, 1.9, j % 3 ? '#9c9477' : shell);
  }
  // Two darting mullets with forked tails.
  for (const side of [-1, 1]) {
    c.save();
    c.translate(105 * side, -96 + side * 6);
    c.scale(side, 1);
    c.rotate(0.59);
    c.fillStyle = charcoal;
    c.fill(new Path2D('M-39 0 Q-13 -28 21 -4 L41 -19 L35 0 L42 16 L21 4 Q-13 26 -39 0'));
    disc(-7, 0, 23, 9, '#507475');
    disc(-11, -3, 18, 3, shell);
    disc(-22, -1, 5, 5, charcoal);
    line('M-10 -8 Q-5 0 -11 8', charcoal, 3);
    c.restore();
  }
  // Each arm has its own taper and curl. Lighter stones mark suckers.
  const arms = [
    'M-20 -8 C-49 -6 -56 -53 -94 -57 C-155 -63 -127 2 -109 -24 Q-106 -35 -118 -32',
    'M20 -7 C67 -10 62 -67 121 -50 C166 -35 98 11 110 -27',
    'M-38 3 C-74 -12 -65 40 -122 21 C-178 1 -153 -79 -143 -42',
    'M35 3 C64 15 86 30 121 11 C161 -16 174 26 146 36 Q129 38 129 27',
    'M-27 15 C-81 21 -56 100 -108 89 C-153 77 -113 41 -98 61',
    'M27 15 C103 6 62 123 111 89 C147 65 98 42 107 70',
    'M-14 15 C-2 85 -92 97 -62 138 C-34 174 2 115 -33 128',
    'M14 17 C3 55 81 84 61 129 C38 170 0 100 35 102 Q53 104 37 114',
  ];
  for (const d of arms) {
    line(d, charcoal, 23);
    line(d, oxblood, 15);
    c.save();
    c.translate(0, -4);
    line(d, ochre, 5);
    c.restore();
    c.save();
    c.translate(0, 4);
    c.setLineDash([1, 10]);
    line(d, shell, 5);
    c.restore();
  }
  disc(-7, -64, 45, 74, charcoal, -0.19);
  disc(-7, -64, 39, 68, oxblood, -0.19);
  disc(-13, -79, 30, 49, '#bd5332', -0.24);
  line('M-35 -75 Q-45 -118 -10 -120', ochre, 9);
  disc(3, 0, 50, 33, charcoal);
  disc(3, -1, 44, 28, oxblood);
  for (const side of [-1, 1]) {
    disc(29 * side, -12, 21, 22, charcoal);
    disc(29 * side, -12, 16, 16, ochre);
    disc(29 * side, -12, 12, 10, shell);
    disc(28 * side, -11, 11, 6, charcoal);
    for (let j = 0; j < 12; j++) disc(side * (4 + rand() * 21), -38 - rand() * 57, 2.9, 3.8, ochre);
  }
  const ink = c.getImageData(0, 0, size, size).data;
  const out = c.createImageData(size, size);
  const missing = [
    [-174, 146, 53],
    [164, 164, 38],
    [204, 127, 27],
    [158, 102, 17],
    [-154, -190, 39],
    [222, -52, 32],
    [188, -44, 18],
    [-67, 103, 9],
    [-102, 140, 13],
    [24, -180, 11],
  ];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i - 256,
        v = j - 256,
        r = Math.hypot(u, v);
      if (r > 251) continue;
      // Unwrap the border into courses. Round the number of tesserae
      // per course so that the last stone meets the first.
      const ring = r > 184;
      const row = ring ? r / 5 : (v + 2 * Math.sin(u * 0.047) + 4 * Math.sin(v * 0.05 + u * 0.019)) / 4;
      const iy = Math.floor(row),
        count = Math.round(tau * (iy + 0.5));
      const col = ring ? (Math.atan2(v, u) / tau + 0.5) * count : u / 4 + 0.33 * Math.sin(iy * 7.32);
      const ix = Math.floor(col),
        tx = col - ix,
        ty = row - iy;
      const cx = Math.round(ring ? 5 * (iy + 0.5) * Math.cos(tau * ((ix + 0.5) / count - 0.5)) : u + (0.5 - tx) * 4);
      const cy = Math.round(ring ? 5 * (iy + 0.5) * Math.sin(tau * ((ix + 0.5) / count - 0.5)) : v + (0.5 - ty) * 4);
      const grain = Math.sin(ix * 33.13 + iy * 219.2) * 11453.91;
      const t = grain - Math.floor(grain);
      const dist = Math.hypot(cx, cy);
      const ragged = 4 * Math.sin(cx * 0.13 + cy * 0.09) + 3 * Math.cos(cy * 0.17) + 7 * (t - 0.5);
      if (dist > 247 + ragged) continue;
      const lost =
        t < 0.008 || missing.some(([a, b, radius]) => (cx - a) ** 2 + (cy - b) ** 2 < (radius + ragged) ** 2);
      const p = 4 * (j * size + i),
        q = 4 * ((256 + cy) * size + 256 + cx);
      const light = 0.86 + 0.22 * t + 0.08 * rand();
      const edge = Math.min(tx, 1 - tx, ty, 1 - ty);
      for (let k = 0; k < 3; k++) {
        const pigment = lost ? 104 - 18 * k : ink[q + k];
        out.data[p + k] = light * (edge < 0.081 ? pigment * 0.54 + 24 : pigment);
      }
      out.data[p + 3] = 255;
    }
  c.putImageData(out, 0, 0);
  const tile = new T.CanvasTexture(canvas);
  tile.colorSpace = T.SRGBColorSpace;
  tile.anisotropy = 4;
  return tile;
}

export function bathFind(b: Builder, site: T.Group) {
  if (b.mode === 'collide') return;
  markReadable('bathOctopus', x, 1.45, z);
  lucerna(b, x + 0.09, 1.45, z + 1.38, -2.1);
  if (typeof document === 'undefined') return;
  // Copy the exact half-metre grid and winding of the vestibule in
  // baths.ts. The insertion sits 7 mm above its bed at each corner.
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (let j = 0; j <= 6; j++)
    for (let i = 0; i <= 6; i++) {
      const u = -24.5 + 0.5 * i,
        v = 27.1 + 0.5 * j;
      pos.push(u, 1.42, v);
      uv.push(0.5 - (v - z) / 2.75, 0.5 - (u - x) / 2.75);
      if (i < 6 && j < 6) {
        const k = 7 * j + i;
        idx.push(k, k + 7, k + 1, k + 1, k + 7, k + 8);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  displacePositions(g, 'slab');
  g.translate(0, 0.007, 0);
  g.computeVertexNormals();
  const mat = withAtmos(new T.MeshStandardMaterial({ map: pavement(), roughness: 0.89, alphaTest: 0.48 }));
  const panel = new T.Mesh(g, mat);
  panel.receiveShadow = true;
  site.add(panel);
}
