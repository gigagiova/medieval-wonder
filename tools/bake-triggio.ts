// Offline, after bake-west. Courts are fitted to the walkable network,
// away from monuments, the earlier circuit and the cloister terrace.
import { writeFileSync } from 'node:fs';
import { rng } from '../src/builder';
import { WALL700, baseHeight, inPoly, type P2 } from '../src/benevento/geo';
import { ROADS, SITES, modestoFrame, siteToWorld } from '../src/benevento/sites';
import { triggioPaths } from '../src/benevento/triggio';
import { westPaths, type WestSite } from '../src/benevento/west-plan';
import old from '../src/benevento/west-sites.json';
import { gap, protect } from './west-fit';

type Box = Pick<WestSite, 'x' | 'z' | 'w' | 'd' | 'ry'>;
const random = rng(70139),
  range = (a: number, b: number) => a + (b - a) * random();
const barrier: Box[] = old.map(([, x, z, ry, w, d]) => ({ x: +x, z: +z, ry: +ry, w: +w, d: +d }));
const [x, z] = siteToWorld(modestoFrame, 6, 9);
barrier.push({ x, z, w: 33, d: 37, ry: modestoFrame.rot });
const lanes: Box[] = [];
for (const path of westPaths) protect(lanes, path, 2.04);
for (const road of ROADS) protect(lanes, road.pts, road.w / 2 + 2.1);
protect(lanes, [...WALL700, WALL700[0]], 11);
const added: WestSite[] = [];
function fits(p: WestSite) {
  if (inPoly(p.x, p.z, WALL700) || p.x > 35 || p.x < -262 || p.z > 110 || p.z < -46) return false;
  if (lanes.some((b) => gap(b, p) <= 0) || barrier.some((b) => gap(b, p) < 1.89)) return false;
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  const t = SITES.theatrum,
    dx = t.x - p.x,
    dz = t.z - p.z;
  if (Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - p.w / 2), Math.max(0, Math.abs(s * dx + c * dz) - p.d / 2)) < 54)
    return false;
  let low = Infinity,
    high = -Infinity;
  for (const u of [-0.5, 0, 0.5])
    for (const v of [-0.5, 0, 0.5]) {
      const h = baseHeight(p.x + c * u * p.w + s * v * p.d, p.z - s * u * p.w + c * v * p.d);
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
  return high - low < (p.kind === 'trace' ? 1.85 : 1.58);
}
function frontage(path: P2[], hand: number, small: boolean) {
  const lengths = path.slice(1).map(([x, z], i) => Math.hypot(x - path[i][0], z - path[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const point = (t: number) => {
    let i = 0;
    while (i < lengths.length - 1 && t > lengths[i]) t -= lengths[i++];
    const [x, z] = path[i],
      [u, v] = path[i + 1];
    return [x + ((u - x) * t) / lengths[i], z + ((v - z) * t) / lengths[i]];
  };
  for (let t = range(1, 5); t < total - 5;) {
    const w = small ? range(7.1, 10.5) : range(13.1, 17.5),
      d = small ? range(5.8, 8.2) : range(10.2, 12.4);
    const [x, z] = point(t + w / 2),
      [x0, z0] = point(t),
      [x1, z1] = point(t + w);
    const ry = Math.atan2(z0 - z1, x1 - x0) + (hand === 1 ? Math.PI : 0) + range(-0.063, 0.063);
    let placed = false;
    for (const set of [0, 2.3, 5.7]) {
      const back = range(2.54, 4.4) + d / 2 + set;
      const p: WestSite = {
        x: x - Math.sin(ry) * back,
        z: z - Math.cos(ry) * back,
        ry,
        w,
        d,
        seed: Math.floor(random() * 1e8),
        kind: small ? 'trace' : 'house',
      };
      if (!fits(p)) continue;
      added.push(p);
      barrier.push(p);
      placed = true;
      break;
    }
    t += placed ? w + range(2.6, 7.3) : range(2.2, 4.1);
  }
}
for (const small of [false, true]) for (const path of triggioPaths) for (const hand of [-1, 1]) frontage(path, hand, small);
// Rank by proximity to a few plausible household clusters. A patch on
// one bay of roughly half the courtyards is a scenario, not census data.
const centres = [
  [-129, -5],
  [-157, 49],
  [-89, 67],
  [-51, 40],
  [-232, 55],
];
const score = (p: WestSite) => Math.min(...centres.map(([x, z]) => Math.hypot(x - p.x, z - p.z))) + (p.seed % 13);
const houses = added.filter((p) => p.kind === 'house').sort((a, b) => score(a) - score(b));
for (const p of houses.slice(0, Math.round(houses.length / 2))) p.inhabited = true;
console.log({
  courts: houses.length,
  patched: houses.filter((p) => p.inhabited).length,
  footings: added.length - houses.length,
});
const rows = added.map(({ kind, x, z, ry, w, d, seed, inhabited }) => [
  kind,
  +x.toFixed(2),
  +z.toFixed(2),
  +ry.toFixed(4),
  +w.toFixed(2),
  +d.toFixed(2),
  seed,
  !!inhabited,
]);
writeFileSync('src/benevento/triggio-sites.json', '[\n' + rows.map((p) => JSON.stringify(p)).join(',\n') + '\n]\n');
