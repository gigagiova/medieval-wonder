// After bake-west. Each baseline is a straight run between bends or
// junctions of the mapped lanes. Divide a whole frontage in one operation.
// Never place a freestanding building by random position or orientation.
import { writeFileSync } from 'node:fs';
import { WALL700, baseHeight, inPoly, type P2 } from '../src/benevento/geo';
import { ROADS, SITES, modestoFrame, siteToWorld } from '../src/benevento/sites';
import { triggioPaths as paths } from '../src/benevento/triggio';
import { westPaths, type WestSite } from '../src/benevento/west-plan';
import old from '../src/benevento/west-sites.json';
import { gap, protect } from './west-fit';

type Box = Pick<WestSite, 'x' | 'z' | 'w' | 'd' | 'ry'>;
const occupied: Box[] = old.map(([, x, z, ry, w, d]) => ({ x: +x, z: +z, ry: +ry, w: +w, d: +d }));
const [x, z] = siteToWorld(modestoFrame, 6, 9);
occupied.push({ x, z, w: 33, d: 37, ry: modestoFrame.rot });
const lanes: Box[] = [];
for (const path of westPaths) protect(lanes, path, path === paths[0] || path === paths[1] ? 2.02 : 1.57);
for (const road of ROADS) protect(lanes, road.pts, road.w / 2 + 2.1);
protect(lanes, [...WALL700, WALL700[0]], 11);
const added: WestSite[] = [];
const theatre = SITES.theatrum;
function fits(p: Box) {
  if (p.x > 36 || p.z > 107 || p.x < -267 || p.z < -47 || inPoly(p.x, p.z, WALL700)) return false;
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry),
    dx = theatre.x - p.x,
    dz = theatre.z - p.z;
  if (Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - p.w / 2), Math.max(0, Math.abs(s * dx + c * dz) - p.d / 2)) < 54)
    return false;
  if (lanes.some((b) => gap(b, p) <= 0.015) || occupied.some((b) => gap(b, p) < 1.78)) return false;
  // Long rows can descend the hill. Check the fall within each room.
  const n = Math.ceil(p.w / 8);
  for (let i = 0; i < n; i++) {
    let low = Infinity,
      high = -Infinity;
    for (const u of [i / n - 0.5, (i + 1) / n - 0.5])
      for (const v of [-0.5, 0, 0.5]) {
        const h = baseHeight(p.x + c * u * p.w + s * v * p.d, p.z - s * u * p.w + c * v * p.d);
        low = Math.min(low, h);
        high = Math.max(high, h);
      }
    if (high - low > 2.35) return false;
  }
  return true;
}
// The two principal routes take precedence at corners. Group short
// collinear links so the cadastral divisions continue across them.
const runs: [P2, P2][] = [];
function run(path: P2[], ...indices: number[]) {
  for (let i = 1; i < indices.length; i++) runs.push([path[indices[i - 1]], path[indices[i]]]);
}
run(paths[0], 0, 3, 5, 8, 9);
run(paths[1], 0, 2, 5, 10, 12, 13, 15);
run(paths[2], 0, 1);
run(paths[3], 0, 2, 5);
run(paths[4], 0, 1, 3, 4, 7, 8);
run(paths[5], 0, 1);
run(paths[6], 0, 1, 5, 6);
for (const p of paths.slice(7, 11)) run(p, 0, p.length - 1);
run(paths[11], 0, 2, 3, 4, 5);
run(paths[12], 0, 2, 4);
run(ROADS[1].pts, 1, 3, 4);
run(ROADS[2].pts, 0, 3);

// A row spans up to four adjoining plots. A regular parcel subdivision
// follows the front even where the backs have been quarried down.
function fill(a: P2, b: P2, side: number, offset: number, pass: number) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz);
  const ry = Math.atan2(-dz, dx) + (side === 1 ? Math.PI : 0);
  const s = Math.sin(ry),
    c = Math.cos(ry);
  let start = 0;
  while (start + 8 <= L) {
    let best: Box | undefined,
      score = 0;
    for (const d of [13, 11, 9, 7]) {
      // A prefix of a free street edge remains free when shortened.
      let lo = 7.99,
        hi = Math.min(36, L - start);
      const candidate = (w: number) => ({
        x: a[0] + (dx * (start + w / 2)) / L - s * (offset + d / 2),
        z: a[1] + (dz * (start + w / 2)) / L - c * (offset + d / 2),
        w,
        d,
        ry,
      });
      if (!fits(candidate(8))) continue;
      for (let i = 0; i < 8; i++) {
        const m = (lo + hi) / 2;
        if (fits(candidate(m))) lo = m;
        else hi = m;
      }
      const box = candidate(lo);
      if (lo * (d + 12) > score && fits(box)) {
        score = lo * (d + 12);
        best = box;
      }
    }
    if (!best || best.w < (pass === 0 ? 15 : 8)) {
      start += 0.5;
      continue;
    }
    const seed = Math.abs(Math.imul(Math.round(best.x * 100), 7013) + Math.round(best.z * 100));
    added.push({ ...best, kind: 'insula', seed, lots: Math.max(1, Math.round((best.w - 1.6) / 8.4)) });
    occupied.push(best);
    start += best.w + 1.82;
  }
}
for (const [i, pad] of [0, 0.6, 1.35, 2.3, 0, 4.5, 9, 15].entries()) {
  for (const [a, b] of runs) for (const side of [-1, 1]) fill(a, b, side, (i === 4 ? 1.68 : 2.12) + pad, +(i >= 4));
}
// Keep the sixteen inhabited rooms, concentrated near five junctions.
// A greater density of party walls need not imply a larger population.
const focus = [
  [-129, -5],
  [-157, 49],
  [-89, 67],
  [-51, 40],
  [-232, 55],
];
const rank = (p: WestSite) => Math.min(...focus.map(([x, z]) => Math.hypot(x - p.x, z - p.z)));
for (const p of added
  .filter((p) => p.d >= 9 && p.lots! >= 2)
  .sort((a, b) => rank(a) - rank(b))
  .slice(0, 16))
  p.inhabited = true;
const rows = added.map(({ kind, x, z, ry, w, d, seed, inhabited, lots }) => [
  kind,
  +x.toFixed(2),
  +z.toFixed(2),
  +ry.toFixed(5),
  +w.toFixed(2),
  d,
  seed,
  !!inhabited,
  lots,
]);
console.log({
  blocks: rows.length,
  courts: added.reduce((n, p) => n + p.lots!, 0),
  hearths: added.filter((p) => p.inhabited).length,
});
writeFileSync('src/benevento/triggio-sites.json', '[\n' + rows.map((p) => JSON.stringify(p)).join(',\n') + '\n]\n');
