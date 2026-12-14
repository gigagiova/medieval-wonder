// Each baseline is a straight run between bends or
// junctions of the mapped lanes. Divide a whole frontage in one operation.
// Never place a freestanding building by random position or orientation.
import { writeFileSync } from 'node:fs';
import { WALL700, RIVERS, baseHeight, inPoly, type P2 } from '../src/benevento/geo';
import { ROADS, SITES, modestoFrame, siteToWorld } from '../src/benevento/sites';
import { courtGaps, mainLanes, triggioPaths as paths } from '../src/benevento/triggio';
import { westernRows, westFrontages, type WestSite } from '../src/benevento/west-plan';
import old from '../src/benevento/west-sites.json';
import { gap, protect } from './west-fit';
import { enclosure, outerEdge } from './benevento/western-extent';

type Box = Pick<WestSite, 'x' | 'z' | 'w' | 'd' | 'ry'>;
const occupied: Box[] = old.map(([, x, z, ry, w, d]) => ({ x: +x, z: +z, ry: +ry, w: +w, d: +d }));
const [x, z] = siteToWorld(modestoFrame, 6, 9);
occupied.push({ x, z, w: 33, d: 37, ry: modestoFrame.rot });
const lanes: Box[] = [];
for (const path of westFrontages) protect(lanes, path, mainLanes.has(path) ? 2.02 : 1.57);
for (const road of ROADS) protect(lanes, road.pts, road.w / 2 + 1.75);
protect(lanes, [...WALL700, WALL700[0]], 11);
const added: WestSite[] = [];
// Reserve the monument precincts, including the stairs and shops which
// project beyond their main halls. All coordinates are registered metres.
const voids: [number, number, number][] = [
  [SITES.theatrum.x, SITES.theatrum.z, 54],
  [SITES.thermae.x, SITES.thermae.z, 32],
  [SITES.amphitheatrum.x, SITES.amphitheatrum.z, 61],
  [-517, -27, 20],
  [-639.37, -305.71, 18],
  [-692, 2, 22],
  [-715, -165, 19],
];
const porticus = SITES.quadraginta;
const [px,pz] = siteToWorld(porticus,9,-5);
occupied.push({ x:px, z:pz, w:119, d:32, ry:porticus.rot });
const [tx,tz] = siteToWorld(porticus,8,0);
occupied.push({ x:tx, z:tz, w:178, d:6, ry:porticus.rot });
for (const river of RIVERS) protect(lanes, river.pts, river.w / 2 + 10);
// The study boundary is a limit on dense rows to the south, not a wall in 700.
// Continue the same fabric towards the amphitheatre and the Roman galleries.
const limit: Box[] = [];
protect(limit, outerEdge, 0.13);
function fits(p: Box, barriers: Box[]) {
  if (p.x < -698 || p.z < -455 || p.z > 146 || p.x > 138 || inPoly(p.x, p.z, WALL700)) return false;
  if (!inPoly(p.x, p.z, enclosure) && (p.x > -398 || p.z > 35)) return false;
  if (limit.some((b) => gap(b, p) <= 0.02)) return false;
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  for (const [x, z, r] of voids) {
    const dx = x - p.x,
      dz = z - p.z;
    if (Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - p.w / 2), Math.max(0, Math.abs(s * dx + c * dz) - p.d / 2)) < r)
      return false;
  }
  if (barriers.some((b) => gap(b, p) <= 0.015) || occupied.some((b) => gap(b, p) < 1.78)) return false;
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
// Principal routes take precedence at corners. Group short
// collinear links so the cadastral divisions continue across them.
const runs: [P2, P2, number][] = [];
// Preserve the long bearing of a street across small kinks in the
// proposed centreline. Split a building line only at meaningful bends.
function frontage(path: P2[], setback = 2.12) {
  let i = 0;
  while (i + 1 < path.length) {
    const [x, z] = path[i];
    let j = i + 1;
    while (j + 1 < path.length) {
      const dx = path[j + 1][0] - x,
        dz = path[j + 1][1] - z;
      const length = Math.hypot(dx, dz);
      if (length < 1 || path.slice(i + 1, j + 1).some(([u, v]) => Math.abs((u - x) * dz - (v - z) * dx) > 0.65 * length))
        break;
      j++;
    }
    if (Math.hypot(x - path[j][0], z - path[j][1]) >= 8) runs.push([path[i], path[j], setback]);
    i = j;
  }
}
// Reserve the prime frontages first. Side lanes take the remainder
// between corners. Split the road to the bridge at the theatre turn.
for (const path of mainLanes) frontage(path, 2.25);
for (const path of paths) if (!mainLanes.has(path)) frontage(path, 1.87);
frontage(ROADS[1].pts.slice(1, 4), 3.45);
frontage(ROADS[2].pts.slice(0, 4), 3.1);
for (const path of westernRows) frontage(path);
// Take contiguous stretches. Filtering vertices by a bounding box
// can bridge a bend with an invented chord at the edge of the area.
for (const road of ROADS) {
  if (road.name === 'Via Appia') frontage(road.pts.slice(6), road.w / 2 + 2.05);
  if (road.name === 'Via ad Pontem Leprosum') frontage(road.pts.slice(3), road.w / 2 + 2.05);
  if (road.name === 'Semita Porticus') frontage(road.pts, road.w / 2 + 2.05);
}

for (const path of courtGaps) frontage(path, 1.78);

// A row spans up to four adjoining plots. A regular parcel subdivision
// follows the front even where the backs have been quarried down.
function fill(a: P2, b: P2, side: number, offset: number, pass: number) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz);
  const ry = Math.atan2(-dz, dx) + (side === 1 ? Math.PI : 0);
  const s = Math.sin(ry),
    c = Math.cos(ry);
  // The longest perpendicular to the run is under 20 m. Include
  // protection rectangles crossing that strip even near their ends.
  const barriers = lanes.filter((b) => Math.hypot(b.x - a[0], b.z - a[1]) < L + 32 + Math.hypot(b.w, b.d) / 2);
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
      if (!fits(candidate(8), barriers)) continue;
      for (let i = 0; i < 8; i++) {
        const m = (lo + hi) / 2;
        if (fits(candidate(m), barriers)) lo = m;
        else hi = m;
      }
      const box = candidate(lo);
      if (lo * (d + 12) > score && fits(box, barriers)) {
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
for (const [i, pad] of [0, 0.45, 0.97, 1.46, 0, 0.44, 1.05, 1.62].entries()) {
  for (const [a, b, setback] of runs)
    for (const side of [-1, 1]) fill(a, b, side, setback + pad - (i === 4 ? 0.26 : 0), +(i >= 4));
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
// Small pockets of reuse at the western junctions and approaching the bridge.
for (const [x, z, count] of [
  [-326, -94, 3],
  [-423, -49, 3],
  [-527, -153, 2],
  [-598, -97, 2],
]) {
  const distance = (p: WestSite) => Math.hypot(x - p.x, z - p.z);
  for (const p of added
    .filter((p) => p.d >= 9 && p.lots! >= 2 && !p.inhabited && distance(p) < 75)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, count))
    p.inhabited = true;
}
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
