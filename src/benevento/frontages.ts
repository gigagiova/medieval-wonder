import type { WestSite } from './west-plan';
import { inset } from './triggio';
import { Vector2 } from 'three';
import rows from './frontages.json';
import type { P2 } from './geo';
import { HOUSE, PLOT, STREET, type Layout } from './layout';

export type Frontage = [
  x: number,
  z: number,
  ry: number,
  bay: number,
  depth: number,
  bays: number,
  repairs: number,
  district: 'corso' | 'forum' | 'calore' | 'yards',
];
export const frontages = rows as Frontage[];

// A deep range uses the very same courtyard module as the western
// quarter. The padding belongs to the original Triggio packing algorithm.
export function innerCourt(row?: Frontage, seed = 0): WestSite | undefined {
  if (!row) return;
  const [x, z, ry, w, d, n, repairs] = row;
  if (d < 7.4 || n < 2) return;
  return {
    x,
    z,
    ry,
    w: w * n + 2 * inset,
    d: d + 2 * inset,
    kind: 'insula',
    seed,
    lots: n,
    repairs,
    inhabited: !!repairs,
  };
}

// Clip the existing workyard clearance samples against the same footprints
// the chunk worker will build. No per-frame polygon searches.
export function fitFrontages(lay: Layout) {
  const { r } = lay;
  const index = new Map<number, number[]>();
  const key = (i: number, j: number) => i * 4096 + j;
  const cell = (v: number) => Math.floor(v / 48);
  const frames = frontages.map(([x, z, ry, w, d, n], i) => {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      W = (w * n) / 2,
      D = d / 2;
    for (let a = cell(x) - 1; a <= cell(x) + 1; a++)
      for (let b = cell(z) - 1; b <= cell(z) + 1; b++) {
        const k = key(a, b);
        if (!index.has(k)) index.set(k, []);
        index.get(k)!.push(i);
      }
    const at = (u: number, v: number): P2 => [x + c * u + s * v, z - s * u + c * v];
    return { x, z, c, s, W, D, pts: [at(-W, -D), at(W, -D), at(W, D), at(-W, D)] };
  });
  const clearance = (x: number, z: number, radius: number) => {
    for (const i of index.get(key(cell(x), cell(z))) ?? []) {
      const f = frames[i],
        u = x - f.x,
        v = z - f.z;
      radius = Math.min(radius, Math.max(Math.abs(u * f.c - v * f.s) - f.W, Math.abs(u * f.s + v * f.c) - f.D) - 1.65);
    }
    return radius;
  };
  lay.plots = lay.plots.filter((p) => {
    const a = p.free;
    if (!a || p.farm) return true;
    if (p.kind === 'verge') return clearance(a[0], a[1], a[2]) >= a[2];
    if (!['orto', 'pratum', 'ruina', 'pomarium', 'casalinum', 'area'].includes(p.kind)) return true;
    let k = 0;
    for (let j = 0; j < a.length; j += 3) {
      const x = a[j],
        z = a[j + 1],
        radius = clearance(x, z, a[j + 2]);
      if (radius > 0) {
        a[k++] = x;
        a[k++] = z;
        a[k++] = radius;
      }
    }
    a.length = k;
    return true;
  });
  frames.forEach(({ x, z, pts }, i) => {
    // Some intact ranges have grown a storey, often consolidating two
    // narrow rooms under one roof. These use the ordinary house renderer.
    const [, , ry, , depth, n, restored, zone] = frontages[i];
    if (n === 1 || (depth < 7.4 && Math.abs(restored) === n && i % 5 < 2)) {
      const { W, D, c, s } = frames[i];
      const sides = n >= 3 ? [-W, W * ((i % 7) - 3) * 0.075, W] : [-W, W];
      const at = (u: number, v: number) => new Vector2(x + c * u + s * v, z - s * u + c * v);
      for (let j = 1; j < sides.length; j++) {
        const a = sides[j - 1],
          b = sides[j],
          ring = [at(a, D), at(b, D), at(b, -D), at(a, -D)];
        const id = 20000 + i * 2 + j,
          parcel = 30000 + i;
        const storey = depth > 5 && (zone === 'corso' || id % 3 !== 1);
        lay.lots.push({
          id,
          parcel,
          c: ring,
          h: (storey ? 5.86 : 3.76) + 0.19 * (id % 8),
          front: { a: ring[0], b: ring[1], out: new Vector2(s, c) },
          street: zone === 'corso' ? 5.2 : 2.6,
        });
        r.fill(
          ring.map((v) => [v.x, v.y]),
          (k) => {
            r.grid[k] = HOUSE;
            r.parcel[k] = parcel;
            r.trod[k] = 0;
          },
        );
      }
      return;
    }
    r.fill(pts, (k) => {
      if (r.grid[k] === STREET || r.grid[k] === PLOT) {
        r.grid[k] = PLOT;
        r.trod[k] = 0;
      }
    });
    lay.plots.push({ pts, cx: x, cz: z, kind: 'ruina', open: true, seed: 820000000 + i, frontage: frontages[i] });
  });
}
