// node --import tsx tools/bake-fringe.ts > /tmp/fringe.json
// First lay out the lanes. Subdivide each block edge, then lose whole
// runs of properties to salvage. No house can be placed off a street.
import { rng } from '../src/builder';
import { baseHeight, distPolyline, RIVERS, inPoly, type P2 } from '../src/benevento/geo';
import { ROADS } from '../src/benevento/sites';
import { pottersWay, cellarulo } from '../src/benevento/cellarulo-plan';
import { crossBeds, longBeds } from '../src/benevento/cellarulo-streets';
import { attrition } from '../src/benevento/fringe-wear';
import { westFrontages, type WestSite } from '../src/benevento/west-plan';
import rows from '../src/benevento/west-sites.json';
import courts from '../src/benevento/triggio-sites.json';

type Rect = Pick<WestSite, 'x' | 'z' | 'w' | 'd' | 'ry'>;
type Use = 'insula' | 'house' | 'trace' | 'range' | 'villa';
type Site = [Use, number, number, number, number, number, number, number];
const result: Site[] = [];
const occupied: Rect[] = [...rows, ...courts].map(([, x, z, ry, w, d]) => ({
  x: +x,
  z: +z,
  ry: +ry,
  w: +w,
  d: +d,
}));
const reserves = [
  [-639, -306, 21],
  [cellarulo.x, cellarulo.z, 38],
  [-548, -392, 69],
  [-593, -214, 77],
  [-748, -123, 62],
];
const terrace: P2[] = [...RIVERS[0].pts, ...RIVERS[2].pts, ...RIVERS[1].pts.slice().reverse()];
const lanes = westFrontages.flatMap((line) =>
  line.slice(1).map((b, i) => {
    const [x, z] = line[i],
      dx = b[0] - x,
      dz = b[1] - z;
    return { x: x + dx / 2, z: z + dz / 2, w: Math.hypot(dx, dz), d: 0, ry: Math.atan2(-dz, dx) };
  }),
);
function gap(a: Rect, b: Rect) {
  const c = Math.cos(a.ry),
    s = Math.sin(a.ry),
    u = Math.abs(Math.cos(a.ry - b.ry)),
    v = Math.abs(Math.sin(a.ry - b.ry));
  const x = b.x - a.x,
    z = b.z - a.z;
  return Math.max(
    Math.abs(x * c - z * s) - (a.w + u * b.w + v * b.d) / 2,
    Math.abs(x * s + z * c) - (a.d + u * b.d + v * b.w) / 2,
  );
}
function touches(p: Rect, q: Rect, margin: number) {
  if (Math.abs(p.x - q.x) + Math.abs(p.z - q.z) > p.w + p.d + q.w + q.d + 2 * margin) return false;
  return gap(p, q) < margin && gap(q, p) < margin;
}
function place(p: Rect, kind: Use, seed: number, lots: number) {
  const { x, z, ry, w, d } = p,
    r = Math.hypot(w, d) / 2;
  if (z - r < -790 || !inPoly(x, z, terrace)) return;
  if (reserves.some(([a, b, m]) => Math.hypot(x - a, z - b) < r + m)) return;
  if (RIVERS.some((q) => distPolyline(x, z, q.pts) < r + q.w / 2 + 21)) return;
  if (
    ROADS.some((q) => distPolyline(x, z, q.pts) < r + q.w / 2 + 2.2) ||
    distPolyline(x, z, pottersWay) < r + 3.1
  )
    return;
  if (lanes.some((q) => touches(p, q, 2.15)) || occupied.some((q) => touches(p, q, 1.9))) return;
  const levels: number[] = [],
    c = Math.cos(ry),
    s = Math.sin(ry);
  for (const u of [-w / 2, 0, w / 2])
    for (const v of [-d / 2, 0, d / 2]) levels.push(baseHeight(x + c * u + s * v, z - s * u + c * v));
  if (
    Math.min(...levels) < 11.5 ||
    Math.max(...levels) - Math.min(...levels) > (kind === 'trace' || kind === 'range' ? 1.94 : 1.5)
  )
    return;
  occupied.push(p);
  result.push([kind, x, z, ry, w, d, seed, lots]);
}
// The open end of every yard faces its own road. A continuous run uses
// party walls. Breaks in it are lost plots rather than tiny alleys.
const cm = (n: number) => +n.toFixed(2);
function subdivide(line: P2[], street: number, cross: boolean) {
  for (let j = 1; j < line.length; j++)
    for (const side of [-1, 1]) {
      const [x, z] = line[j - 1],
        dx = line[j][0] - x,
        dz = line[j][1] - z,
        L = Math.hypot(dx, dz);
      const c = dx / L,
        s = dz / L;
      const base = 741000000 + street * 10000 + j * 100 + (side > 0 ? 50 : 0);
      const random = rng(base ^ 23573);
      const loss = attrition(x + dx / 2, z + dz / 2);
      if (random() < (cross ? 0.24 : 0.03) + loss * 0.16) continue;
      const gate = Math.hypot(x + dx / 2 - cellarulo.x, z + dz / 2 - cellarulo.z) < 184;
      const frontage = 2.54 + random() * 0.81;
      let t = 4.7 + random() * 3,
        i = 0;
      while (t < L - 11) {
        const seed = base + i++;
        const roll = random();
        const streetRow = !cross && line !== pottersWay && roll < 0.55 - 0.3 * loss;
        const lots = streetRow ? (random() < 0.55 ? 3 : 2) : 0;
        const kind: Use = streetRow
          ? 'insula'
          : roll < 0.54 && !cross
            ? 'house'
            : random() < (gate ? 0.66 : 0.53) - loss * 0.26
              ? 'range'
              : 'trace';
        const w = cm(
          lots
            ? 2.42 + lots * (7.1 + random() * 1.25)
            : kind === 'range'
              ? 14.7 + random() * 4
              : kind === 'house'
                ? 13 + random() * 3.5
                : 8 + random() * 4.4,
        );
        const d = cm(
          lots ? 11.4 + random() * 2.5 : kind === 'house' ? 11 + random() * 3 : 8 + random() * 3.5,
        );
        if (t + w > L - 3) break;
        const offset = side * (line === pottersWay ? Math.hypot(w, d) / 2 + 3.59 : frontage + d / 2);
        const u = t + w / 2;
        if (random() > (cross ? 0.28 : 0.04) + loss * (gate ? 0.06 : 0.21))
          place(
            {
              x: cm(x + c * u - s * offset),
              z: cm(z + s * u + c * offset),
              ry: +(Math.atan2(-s, c) + (side > 0 ? Math.PI : 0)).toFixed(5),
              w,
              d,
            },
            kind,
            seed,
            lots,
          );
        t += w + 2.02 + random() * 1.4;
      }
    }
}
// A small number of productive yards occupy double plots on the
// outside of the last streets. Test both the street and plot depth.
function farm(lane: number, edge: number, side: number, t: number, id: number) {
  const [a, b] = longBeds[lane].slice(edge, edge + 2);
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz);
  const offset = side * 13.24;
  place(
    {
      x: cm(a[0] + dx * t - (dz * offset) / L),
      z: cm(a[1] + dz * t + (dx * offset) / L),
      ry: +(Math.atan2(-dz, dx) + (side > 0 ? Math.PI : 0)).toFixed(5),
      w: 24,
      d: 19.6,
    },
    'villa',
    742000000 + id,
    0,
  );
}

farm(0, 2, -1, 0.5, 1);
farm(7, 2, 1, 0.52, 2);
farm(8, 0, -1, 0.45, 3);
farm(13, 0, 1, 0.5, 4);
subdivide(pottersWay, 0, false);
longBeds.forEach((p, i) => subdivide(p, i + 1, false));
crossBeds.forEach((p, i) => subdivide(p, i + 1 + longBeds.length, true));
console.log('[\n' + result.map((p) => JSON.stringify(p)).join(',\n') + '\n]');
