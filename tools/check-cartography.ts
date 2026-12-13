// node --import tsx tools/check-cartography.ts
import assert from 'node:assert/strict';
import { fitSheet, mapRivers, sheet } from '../src/cartography';
import { distPolyline, RIVERS } from '../src/benevento/geo';
import { ROADS } from '../src/benevento/sites';
import { westSites } from '../src/benevento/west';
import { fringeInk } from '../src/benevento/fringe-plan';

let views = 0;
for (const [w, h] of [
  [390, 844],
  [844, 390],
  [1536, 942],
  [3440, 1440],
  [5120, 2880],
]) {
  for (const max of [5, 32])
    for (const x of [-1e5, 0, 1e5])
      for (const z of [-1e5, 0, 1e5])
        for (const zoom of [0, 0.01, 0.5529, 1.2, 100]) {
          const v = fitSheet(x, z, zoom, w, h, max);
          assert(v.x - w / (2 * v.k) >= sheet.x0 && v.x + w / (2 * v.k) <= sheet.x1);
          assert(v.z - h / (2 * v.k) >= sheet.z0 && v.z + h / (2 * v.k) <= sheet.z1);
          assert.deepEqual(fitSheet(v.x, v.z, v.k, w, h, max), v);
          views++;
        }
}

const rivers = mapRivers(RIVERS);
for (const r of rivers) {
  for (const end of [r.pts[0], r.pts.at(-1)!]) {
    const [x, z] = end;
    const edge = Math.max(sheet.x0 - x, x - sheet.x1, sheet.z0 - z, z - sheet.z1);
    const joins = rivers.some((q) => q !== r && distPolyline(x, z, q.pts) + r.w / 2 < q.w / 2);
    assert(joins || edge > r.w * 0.6, r.name + ' ends inside sheet at ' + end);
  }
}

const road = ROADS.find((r) => r.name === 'Via Traiana')!;
let clearance = Infinity;
for (let i = 1; i < road.pts.length; i++) {
  const [x, z] = road.pts[i - 1],
    [u, v] = road.pts[i];
  const n = Math.ceil(Math.hypot(u - x, v - z));
  for (let j = 0; j <= n; j++)
    for (const r of rivers) {
      const d = distPolyline(x + ((u - x) * j) / n, z + ((v - z) * j) / n, r.pts);
      clearance = Math.min(clearance, d - r.w * 0.6 - road.w / 2);
    }
}
assert(Number.isFinite(clearance) && clearance > 1, 'Via Traiana encroaches on the bank');
const fringe = westSites.filter((p) => p.fringe);
assert(fringe.length > 0);
for (const p of fringe) {
  assert(!p.inhabited);
  const lines = fringeInk(p);
  assert(lines.length && lines.flat(2).every(Number.isFinite));
  const radius = Math.hypot(p.w, p.d) / 2;
  for (const r of [...rivers, ...ROADS])
    assert(distPolyline(p.x, p.z, r.pts) > radius + r.w / 2, 'Blocked route at ' + p.seed);
}
console.log({ views, fringe: fringe.length, traianaBankClearance: clearance });
